import { decodeEventLog, formatUnits, type Hash } from 'viem'
import { chain, contract, reader, short } from './chain'
import { abi } from './ledger-abi'

const ledgerEvents = abi.filter(item => item.type === 'event')
type LedgerEvent = ReturnType<typeof decodeEventLog<typeof ledgerEvents>>
type ReceiptEntry = { blockNumber: bigint; blockHash: Hash; transactionHash: Hash; logIndex: number; event: LedgerEvent }
export type ActivityItem = {
  title:string; description:string; related:bigint[]; hash:Hash; block:bigint; blockHash:Hash; timestamp?:bigint; key:string
  metric?:'issued'|'redeemed'|'transferred'|'resold'
  units?:bigint; gross?:bigint; fee?:bigint
}
const WINDOW = 100n
const MAX_HISTORY = 2_000n
const rawStart = import.meta.env.VITE_LEDGER_DEPLOYMENT_BLOCK || ''
const start = /^\d{1,18}$/.test(rawStart) ? BigInt(rawStart) : chain.id === 196 ? undefined : 0n
export const confirmations = chain.id === 196 ? 12n : 1n

export async function activityAnchor() {
  if (await reader.getChainId() !== chain.id) throw Error('The RPC returned a different network.')
  if (start === undefined) throw Error('A verified ledger deployment block is required.')
  const head = await reader.getBlockNumber({cacheTime:0})
  const confirmed = head >= confirmations - 1n ? head-confirmations+1n : 0n
  return {head, confirmed, start, hash:(await reader.getBlock({blockNumber:confirmed})).hash}
}

function describe(row:ReceiptEntry, group:ReceiptEntry[]):ActivityItem | undefined {
  const event = row.event
  const base = {related:[] as bigint[], hash:row.transactionHash, block:row.blockNumber, blockHash:row.blockHash, key:row.transactionHash+':'+row.logIndex}
  switch (event.eventName) {
    case 'MerchantRegistered':
      return {...base,title:'Merchant registered',description:`${event.args.name} registered wallet ${short(event.args.merchant)}.`}
    case 'ServiceCreated':
      return {...base,title:'Service created',description:`Merchant ${short(event.args.merchant)} created service #${event.args.serviceId}.`}
    case 'PackageCreated':
      return {...base,title:'Package created',description:`Package #${event.args.packageId} set terms for service #${event.args.serviceId}.`}
    case 'Issued':
      return {...base,title:'Days issued',description:`${event.args.units} days issued to ${short(event.args.owner)} as pass #${event.args.lotId} under package #${event.args.packageId}.`,
        related:[event.args.lotId],metric:'issued',units:BigInt(event.args.units)}
    case 'Moved': {
      const {source,destination,units,recipient} = event.args
      if (group.some(item=>item.event.eventName==='Sold' && item.event.args.lotId===destination)) return
      return {...base,title:'Days transferred',description:`${units} days moved from pass #${source} to #${destination} for ${short(recipient)}. The ledger requires policy authorization for this move.`,
        related:[source,destination],metric:'transferred',units:BigInt(units)}
    }
    case 'Sold': {
      const {offerId,lotId,price,merchantFee} = event.args
      const movement = group.find(item=>item.event.eventName==='Moved' && item.event.args.destination===lotId)?.event
      if (movement?.eventName !== 'Moved') throw Error('A sale is missing its corresponding ledger move.')
      const {source,units} = movement.args
      const asset = chain.id === 196 ? 'USDC' : 'test USDC'
      return {...base,title:'Resale settled',related:[source,lotId],
        description:`Offer #${offerId} moved ${units} days from pass #${source} to #${lotId}. Buyer paid ${formatUnits(price,6)} ${asset}. Seller received ${formatUnits(price-merchantFee,6)} and merchant received ${formatUnits(merchantFee,6)}.`,
        metric:'resold',units:BigInt(units),gross:price,fee:merchantFee}
    }
    case 'OfferCreated':
      return {...base,title:'Resale offered',description:`Offer #${event.args.offerId} opened for pass #${event.args.lotId}.`,related:[event.args.lotId]}
    case 'OfferClosed':
      return {...base,title:'Offer canceled',description:`Offer #${event.args.offerId} was canceled.`}
    case 'RedemptionRequested':
      return {...base,title:'Redemption requested',description:`The holder authorized request #${event.args.requestId} for pass #${event.args.lotId}.`,related:[event.args.lotId]}
    case 'RedemptionCancelled':
      return {...base,title:'Redemption canceled',description:`Request #${event.args.requestId} was canceled.`}
    case 'Redeemed':
      return {...base,title:'Days redeemed',description:`Merchant ${short(event.args.merchant)} redeemed ${event.args.units} days from pass #${event.args.lotId} via request #${event.args.requestId}.`,
        related:[event.args.lotId],metric:'redeemed',units:BigInt(event.args.units)}
  }
}

function summarize(rows:ReceiptEntry[]) {
  const groups = new Map<Hash, ReceiptEntry[]>()
  const seen = new Set<string>()
  for (const row of rows) {
    const key = row.transactionHash+':'+row.logIndex
    if (seen.has(key)) continue
    seen.add(key)
    const group = groups.get(row.transactionHash) ?? []
    group.push(row)
    groups.set(row.transactionHash,group)
  }
  return [...groups.values()].flatMap(group=>group.flatMap(row=>describe(row,group) ?? []))
}

async function logs(fromBlock:bigint,toBlock:bigint) {
  const events = await reader.getLogs({address:contract().address,events:ledgerEvents,fromBlock,toBlock,strict:true})
  return summarize(events.flatMap(row=>row.transactionHash && row.blockHash && row.blockNumber !== null && row.logIndex !== null
    ? [{...row,event:row}] : []))
}

async function timestamps(items:ActivityItem[]) {
  const blocks = new Map<Hash,bigint>()
  for (let offset=0; offset<items.length; offset+=8) {
    const unique = [...new Set(items.slice(offset,offset+8).map(item=>item.blockHash))].filter(hash=>!blocks.has(hash))
    await Promise.all(unique.map(async hash=>blocks.set(hash,(await reader.getBlock({blockHash:hash})).timestamp)))
  }
  return items.map(item=>({...item,timestamp:blocks.get(item.blockHash)}))
}

async function canonical(blockNumber:bigint,hash:Hash) {
  if ((await reader.getBlock({blockNumber})).hash !== hash) throw Error('The chain reorganized while loading. Refresh to try again.')
}

export async function activityPage(through:string, lot:string, releaseStart?:bigint) {
  const anchor = await activityAnchor()
  if (anchor.confirmed < anchor.start) return {items:[],head:anchor.head}
  const requested = /^\d{1,18}$/.test(through) ? BigInt(through) : anchor.confirmed
  const to = requested < anchor.confirmed ? requested : anchor.confirmed
  if (to < anchor.start) return {items:[],head:anchor.head}
  const from = releaseStart !== undefined && releaseStart >= anchor.start && releaseStart <= to && to-releaseStart<2n*WINDOW
    ? releaseStart : to-anchor.start < WINDOW ? anchor.start : to-WINDOW+1n
  const hash=(await reader.getBlock({blockNumber:to})).hash
  const firstEnd = from+WINDOW-1n < to ? from+WINDOW-1n : to
  const rows = await logs(from,firstEnd)
  if(firstEnd<to) rows.push(...await logs(firstEnd+1n,to))
  const items = await timestamps(rows.filter(row=>!lot || row.related.some(id=>String(id)===lot)).reverse())
  await canonical(to,hash)
  return {items,from,to,head:anchor.head,earlier:from>anchor.start ? from-1n : undefined}
}

async function rootBalances(blockNumber:bigint) {
  const ledger = contract()
  const count = await reader.readContract({...ledger,functionName:'lotCount',blockNumber})
  if(count>250n) return null
  let issued=0n
  let redeemed=0n
  for(let start=1n; start<=count; start+=12n) {
    const ids=Array.from({length:Number(count-start+1n<12n ? count-start+1n : 12n)},(_,i)=>start+BigInt(i))
    const lots=await Promise.all(ids.map(id=>reader.readContract({...ledger,functionName:'lots',args:[id],blockNumber})))
    const roots=lots.flatMap((lot,i)=>lot[2]===ids[i] ? [{id:ids[i],units:lot[4]}] : [])
    const tallies=await Promise.all(roots.map(root=>reader.readContract({...ledger,functionName:'roots',args:[root.id],blockNumber})))
    issued+=roots.reduce((total,root)=>total+BigInt(root.units),0n)
    redeemed+=tallies.reduce((total,root)=>total+BigInt(root[0]),0n)
  }
  return {issued,redeemed}
}

export async function activityMetrics(release?:{from:bigint; through:bigint}) {
  const anchor = await activityAnchor()
  if (anchor.confirmed < anchor.start) return null
  const historical = !!release && release.from >= anchor.start && release.through <= anchor.confirmed
    && release.through >= release.from && release.through-release.from<2n*WINDOW
  const through = historical ? release.through : anchor.confirmed
  const fullHistory = !historical && through-anchor.start+1n<=MAX_HISTORY
  const from = historical ? release.from : fullHistory ? anchor.start : through-WINDOW+1n
  const hash = historical ? (await reader.getBlock({blockNumber:through})).hash : anchor.hash
  const rows:ActivityItem[] = []
  for(let block=from; block<=through; block+=WINDOW) {
    rows.push(...await logs(block,block+WINDOW-1n<through ? block+WINDOW-1n : through))
  }
  const total = {issued:0n,redeemed:0n,transferred:0n,resold:0n,gross:0n,fee:0n}
  for(const row of rows) {
    if(row.metric) total[row.metric]+=row.units ?? 0n
    total.gross+=row.gross ?? 0n
    total.fee+=row.fee ?? 0n
  }
  const balances=fullHistory ? {issued:total.issued,redeemed:total.redeemed} : await rootBalances(through)
  await canonical(through,hash)
  const customer = rows.filter(row=>row.metric || ['Resale offered','Offer canceled','Redemption requested','Redemption canceled'].includes(row.title))
  return {...total,balances,fullHistory,historical,from,through,customerTransactions:new Set(customer.map(row=>row.hash)).size}
}

export async function caseReceipts(hashes:Hash[]) {
  const anchor = await activityAnchor()
  const ledger = contract().address.toLowerCase()
  const rows = await Promise.all(hashes.map(async hash=>{
    const receipt=await reader.getTransactionReceipt({hash})
    if(receipt.status!=='success' || receipt.blockNumber<anchor.start || receipt.blockNumber>anchor.confirmed) throw Error('A case receipt is unsuccessful or has not reached the confirmation threshold.')
    await canonical(receipt.blockNumber,receipt.blockHash)
    const decoded = receipt.logs.filter(log=>log.address.toLowerCase()===ledger).map(log=>({
      ...log, event:decodeEventLog({abi:ledgerEvents,data:log.data,topics:log.topics}),
    }))
    if (!decoded.length) throw Error('A case receipt has no LastDrop ledger events.')
    return decoded
  }))
  return timestamps(summarize(rows.flat()))
}
