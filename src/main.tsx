import mainnetLedger from '../evidence/tapeout/mainnet-ledger.json'
import registration from '../evidence/tapeout/mainnet-registration.json'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { decodeEventLog, formatUnits, getAddress, isHash, parseAbi, parseUnits, zeroAddress, type Address, type Hash, type Abi } from 'viem'
import { chain, contract, date, deployment, message, provider, reader, short, tokenAbi, wallet } from './chain'
import { abi } from './ledger-abi'
import proof from '../evidence/tapeout/xlayer-cerebr-1.json'
import circuit from '../evidence/tapeout/lastdrop-policy.json'
import expandedFork from '../evidence/tapeout/fork-expanded-receipts.json'
import { activityMetrics, activityPage, caseReceipts, type ActivityItem } from './activity-data'
import './styles.css'

type Send = (name: string, args: readonly unknown[], approval?: {value: bigint; token: Address}) => Promise<void>
const path = location.pathname.replace(/\/$/, '') || '/'
const params = new URLSearchParams(location.search)
const casePayload = import.meta.env.VITE_VERIFIED_CASES || ''
const caseWindow = /^\d{1,18}$/.test(import.meta.env.VITE_VERIFIED_CASE_BLOCK || '')
  ? import.meta.env.VITE_VERIFIED_CASE_BLOCK : undefined
const caseStart = /^\d{1,18}$/.test(import.meta.env.VITE_VERIFIED_CASE_START_BLOCK || '')
  ? BigInt(import.meta.env.VITE_VERIFIED_CASE_START_BLOCK) : undefined
const routeId = (prefix: string) => {
  const value = path.slice(prefix.length + 1)
  return /^\d{1,30}$/.test(value) ? BigInt(value) : 0n
}

function Mark() {
  return <a className="wordmark" href="/"><img src="/logo.svg" width="36" height="36" alt=""/>LastDrop</a>
}

function Ticket({title, total, remaining, reserved = 0, detail, label, confirmed = 0}: {
  title: string; total: number; remaining: number; reserved?: number; detail: string; label: string; confirmed?: number
}) {
  const slots = Math.min(total, 20)
  return <article className={confirmed > 0 ? 'ticket confirmed' : 'ticket'} key={confirmed}>
    <div className="ticket-heading"><span>{label}</span><span>{detail}</span></div>
    <div className="ticket-body"><h2>{title}</h2>
      <div className="balance"><strong>{remaining}</strong><span>of {total}<br/>days available</span></div>
      {total <= 20
        ? <div className="stamps" role="img" aria-label={`${total - remaining} used or moved, ${remaining - reserved} retained, ${reserved} selected`}>
            {Array.from({ length: slots }, (_, i) => {
              const state = i < total - remaining ? 'spent' : i >= total - reserved ? 'selected' : 'available'
              return <span key={i} className={state}>{state === 'spent' ? '×' : i + 1}</span>
            })}
          </div>
        : <progress max={total} value={remaining} aria-label="Days remaining"/>}
    </div>
    <div className="ticket-foot"><span><i className="legend spent"/> Used or moved</span><span><i className="legend available"/> Available</span>
      {reserved > 0 && <span><i className="legend selected"/> Selected</span>}</div>
  </article>
}

const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})

function Home() {
  const [quantity, setQuantity] = useState(3)
  const total = quantity * 750
  const fee = total / 10
  return <>
    <section className="hero wrap">
      <div className="hero-copy"><h1>Good days <br/>don’t go to <br/>waste.</h1>
        <p>Pass on prepaid coworking days under the operator’s original rules.</p>
        <div className="actions"><a className="button primary" href="/wallet">Open my wallet</a><a className="button secondary" href="#tour">Explore a pass</a></div>
      </div>
      <div className="hero-pass">
        <div className="hero-photo" role="img" aria-label="Sunlit shared coworking desk"/>
        <Ticket title="Coworking day pass" total={10} remaining={6} reserved={quantity} detail="Illustrative pass" label="Workspace access"/>
        <div className="hero-quantity"><div><strong>{quantity} of 6 days</strong><br/><span>Selected to pass on</span></div>
          <div className="quantity-buttons" role="group" aria-label="Preview quantity">
            <button type="button" aria-label="Select one fewer day" disabled={quantity===1} onClick={()=>setQuantity(quantity-1)}>−</button>
            <button type="button" aria-label="Select one more day" disabled={quantity===6} onClick={()=>setQuantity(quantity+1)}>+</button>
          </div>
        </div>
      </div>
    </section>
    <section className="tour" id="tour">
      <div className="wrap tour-grid"><div>
        <h2>Six days.<br/>Still yours to use.</h2>
        <p>Start with ten days for $100. Use four. If your plans change, pass on the days you have left when your operator allows it.</p>
        <div className="tour-control"><label htmlFor="preview-quantity">Days to pass on <strong>{quantity}</strong></label>
          <input id="preview-quantity" type="range" min="1" max="6" value={quantity} onChange={e => setQuantity(Number(e.target.value))}/>
        </div>
        <p className="preview-result" aria-live="polite">You keep <strong>{6 - quantity}</strong>. The recipient gets <strong>{quantity}</strong> with the same expiry.</p>
        <dl className="preview-policy"><div><dt>Original expiry</dt><dd>30 December 2026</dd></div><div><dt>Example policy</dt><dd>Up to 6 days per transfer</dd></div></dl>
      </div><div>
        <div className="split-preview" role="group" aria-label="Illustrative pass allocation">
          <div><span>Your pass</span><strong>{6 - quantity}</strong><span>days retained</span></div>
          <div><span>Recipient pass</span><strong>{quantity}</strong><span>days received</span></div>
        </div>
        <div className="receipt" aria-label="Illustrative resale estimate"><span>Estimated buyer payment</span><strong>{dollars.format(total/100)}</strong><span>Seller receives</span><strong>{dollars.format((total-fee)/100)}</strong><span>Operator receives at 10%</span><strong>{dollars.format(fee/100)}</strong></div>
        <p className="receipt-note">Illustrative pricing at $7.50 per day, before gas.</p>
      </div></div>
    </section>
    <section className="wrap proof-call proof-home"><div><h2>Good for the space, too.</h2><p>Operators set the transfer limits and expiry, and can earn a share of each resale. A transfer moves existing days between holders.</p><a className="button secondary" href="/merchant">Merchant workspace</a></div>
      <div><h2>Follow the pass.</h2><p>TapeOut checks whether the requested days can move. View the public evaluator reads and the LastDrop fork rehearsal on X Layer.</p><a className="button secondary" href="/proof">View technical proof</a></div></section>
  </>
}

function useQuery<T>(load: () => Promise<T>, dependencies: React.DependencyList) {
  const [state, setState] = useState<{data?: T; error?: string; loading: boolean}>({loading: true})
  useEffect(() => {
    let alive = true
    setState({loading:true})
    load().then(data => { if (alive) setState({data, loading:false}) },
      error => { if (alive) setState({error:message(error), loading:false}) })
    return () => { alive = false }
  }, dependencies)
  return state
}

async function readLot(id: bigint) {
  const lookup = contract()
  const blockNumber = await reader.getBlockNumber({cacheTime: 0})
  const [owner, packageId, root, parent, initial, remaining] = await reader.readContract({...lookup, blockNumber, functionName:'lots', args:[id]})
  if (owner === zeroAddress) throw Error('This pass does not exist.')
  const [serviceId, expiry, units, maximum, feeBps, limit, transferable, resale] = await reader.readContract({...lookup, blockNumber, functionName:'packages', args:[packageId]})
  const [[merchant, service], [redeemed, used], block] = await Promise.all([
    reader.readContract({...lookup, blockNumber, functionName:'services', args:[serviceId]}),
    reader.readContract({...lookup, blockNumber, functionName:'roots', args:[root]}),
    reader.getBlock({blockNumber}),
  ])
  const merchantName = await reader.readContract({...lookup, blockNumber, functionName:'merchants', args:[merchant]})
  return {id, owner, packageId, root, parent, initial, remaining, expiry, units, maximum, feeBps, limit, transferable, resale,
    merchant, merchantName, service, redeemed, used, now:block.timestamp}
}

function Query<T>({state, children}: {state: ReturnType<typeof useQuery<T>>; children: (data: T) => ReactNode}) {
  if (state.loading) return <p role="status">Reading chain state…</p>
  if (state.error) return <p role="alert" className="error">{state.error}</p>
  return state.data === undefined ? null : children(state.data)
}

function Section({title, intro, children}: {title:string; intro?:string; children:ReactNode}) {
  return <section className="wrap workspace"><h1>{title}</h1>{intro && <p className="intro">{intro}</p>}{children}</section>
}

function Form({title, fields, submit, busy}: {title:string; fields:ReactNode; submit:(fields:FormData)=>void; busy:boolean}) {
  const [validation,setValidation] = useState<string>()
  return <form className="form" onSubmit={(event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setValidation(undefined)
    try {submit(new FormData(event.currentTarget))}
    catch (error) {setValidation(message(error))}
  }}><h2>{title}</h2>{fields}{validation && <p className="error" role="alert">{validation}</p>}<button className="button primary" disabled={busy}>{title}</button></form>
}

function Field({name, label, type = 'text', min, max, step, value, optional=false, onValue}: {
  name:string; label:string; type?:string; min?:number; max?:number; step?:string; value?:string; optional?:boolean; onValue?:(value:string)=>void
}) {
  return <label>{label}<input name={name} type={type} min={min} max={max} step={step} defaultValue={value} required={!optional} onChange={onValue ? e=>onValue(e.currentTarget.value) : undefined}/></label>
}

const field = (data:FormData, key:string) => String(data.get(key) ?? '').trim()
const num = (data:FormData, key:string) => Number(field(data,key))
const big = (data:FormData, key:string) => BigInt(field(data,key))
const epoch = (data:FormData, key:string) => BigInt(Math.floor(new Date(field(data,key)).getTime()/1000))
const address = (data:FormData, key:string) => getAddress(field(data,key))
const same = (a?:Address,b?:Address) => !!a && !!b && a.toLowerCase() === b.toLowerCase()

function WalletPage({account, revision, connect}: {account?:Address; revision:number; connect:()=>void}) {
  const [offset, setOffset] = useState(0n)
  const state = useQuery(async () => {
    if (!account) return []
    const ids = await reader.readContract({...contract(), functionName:'lotsOf', args:[account,offset,10n]})
    return Promise.all(ids.map(readLot))
  }, [account, revision, offset])
  return <Section title="My day passes" intro="See what you can still use, transfer or redeem.">
    {!account ? <button className="button primary" onClick={connect}>Connect wallet</button> : <Query state={state}>{lots => <>
      {!lots.length && <p>No passes on this page.</p>}
      <div className="pass-list">{lots.map(lot => <div key={String(lot.id)}>
        <Ticket title={lot.service} total={lot.initial} remaining={lot.remaining} label={lot.merchantName} detail={lot.now >= lot.expiry ? 'Expired' : date(lot.expiry)}/>
        <div className="wallet-pass-actions"><span>{lot.now >= lot.expiry ? 'Expired' : lot.remaining === 0 ? 'No days left'
          : lot.transferable && lot.used < lot.limit ? 'Transfer available' : 'Redemption only'}</span>
          <a className="button secondary" href={'/passes/'+lot.id}>View pass #{String(lot.id)}</a></div>
      </div>)}</div>
      <div className="actions">{offset > 0 && <button className="button secondary" onClick={() => setOffset(offset-10n)}>Previous passes</button>}
      {lots.length === 10 && <button className="button secondary" onClick={() => setOffset(offset+10n)}>More passes</button>}</div>
    </>}</Query>}
  </Section>
}

function PassPage({id, account, revision, send, busy}: {id:bigint; account?:Address; revision:number; send:Send; busy:boolean}) {
  const state = useQuery(() => readLot(id),[id,revision])
  const [quantity, setQuantity] = useState(1)
  const [offerPrice, setOfferPrice] = useState('')
  return <Section title={'Day pass #' + id}><Query state={state}>{lot => {
    const active = lot.now < lot.expiry && lot.remaining > 0
    const movable = active && lot.transferable && lot.used < lot.limit
    const transferStatus = lot.now >= lot.expiry ? 'Expired' : lot.remaining === 0 ? 'No days left'
      : !lot.transferable ? 'Disabled by the original package' : 'Transfer limit reached for this issuance'
    const cap = Math.min(lot.remaining, lot.maximum)
    const selected = Math.min(quantity, cap)
    const owner = same(account,lot.owner)
    const gross = /^\d+(?:\.\d{1,6})?$/.test(offerPrice) ? parseUnits(offerPrice,6) : 0n
    const merchantShare = gross * BigInt(lot.feeBps) / 10000n
    return <div className="workspace-grid"><div>
      <Ticket title={lot.service} total={lot.initial} remaining={lot.remaining} reserved={owner && movable ? selected : 0}
        label={lot.merchantName} detail={lot.now >= lot.expiry ? 'Expired' : date(lot.expiry)} confirmed={revision}/>
      <dl><dt>Holder</dt><dd>{short(lot.owner)}</dd><dt>Merchant wallet</dt><dd>{short(lot.merchant)}</dd>
      <dt>Original package</dt><dd>{lot.units} days</dd><dt>Redeemed across issuance</dt><dd>{lot.redeemed} days</dd><dt>Outstanding across issuance</dt><dd>{lot.units-lot.redeemed} days</dd><dt>Policy version</dt><dd>Package #{String(lot.packageId)}</dd>
      <dt>Issued as</dt><dd>Root #{String(lot.root)}{lot.parent ? `, split from #${lot.parent}` : ''}</dd>
      <dt>Transfers used</dt><dd>{lot.used} of {lot.limit} across this issuance</dd>
      <dt>Transfer eligibility</dt><dd>{movable ? `Up to ${cap} days per transfer` : transferStatus}</dd>
      <dt>Resale</dt><dd>{lot.resale ? `Allowed with a ${lot.feeBps/100}% merchant fee` : 'Disabled'}</dd>
      <dt>Recovery estimate</dt><dd>{lot.resale ? 'Depends on your offer and buyer acceptance' : 'Unavailable'}</dd></dl>
      <a href={'/activity?lot='+lot.id}>View recent pass history</a>
    </div><div className="forms">
      {owner && movable && <Form title="Transfer days" busy={busy} submit={data => { void send('transfer',[id,address(data,'recipient'),selected]) }} fields={<>
        <Field name="recipient" label="Recipient wallet"/>
        <label>Days to transfer <strong>{selected}</strong><input type="range" min="1" max={cap} value={selected} onChange={e=>setQuantity(Number(e.target.value))}/></label>
        <p>You keep {lot.remaining-selected}. The recipient gets {selected}. The original expiry stays in effect.</p></>}/>}
      {owner && movable && lot.resale && <Form title="Create resale offer" busy={busy} submit={data => {
        const buyer = field(data,'buyer')
        void send('createOffer',[id,num(data,'units'),parseUnits(field(data,'price'),6),epoch(data,'deadline'),buyer ? getAddress(buyer) : zeroAddress])
      }} fields={<><Field name="units" label="Days to sell" type="number" min={1} max={cap}/><Field name="price" label="Total price (USDC on X Layer)" type="number" min={0.000001} step="0.000001" onValue={setOfferPrice}/>
      {gross > 0n && <div className="receipt" aria-label="Offer settlement preview"><span>You receive</span><strong>{formatUnits(gross-merchantShare,6)} USDC</strong>
        <span>Merchant receives</span><strong>{formatUnits(merchantShare,6)} USDC</strong></div>}
      <Field name="deadline" label="Offer deadline (your local time)" type="datetime-local"/><Field name="buyer" label="Restricted buyer wallet (optional)" optional/></>}/>}
      {owner && active && <Form title="Request redemption" busy={busy} submit={data => {
        const oneHour = BigInt(Math.floor(Date.now()/1000)+3600)
        void send('requestRedemption',[id,num(data,'units'),oneHour < lot.expiry ? oneHour : lot.expiry])
      }} fields={<><Field name="units" label="Days to redeem" type="number" min={1} max={lot.remaining}/><p>Share the confirmed request link with the issuing merchant. It expires within one hour.</p></>}/>}
      {!owner && <p>Connect the pass holder’s wallet to manage this pass.</p>}
    </div></div>
  }}</Query></Section>
}

function MerchantPage({account, send, busy, revision}: {account?:Address; send:Send; busy:boolean; revision:number}) {
  const state = useQuery(async () => account ? reader.readContract({...contract(),functionName:'merchants',args:[account]}) : '',[account,revision])
  return <Section title="Merchant workspace" intro="Issue prepaid coworking days with fixed rules. Merchant profiles identify the issuing wallet.">
    {!account ? <p>Connect the issuing wallet to continue.</p> : <Query state={state}>{name => <>
      {name && <p>Signed in as <strong>{name}</strong> · {short(account)}</p>}
      <div className="forms work-forms">
        {!name && <Form title="Register merchant" busy={busy} submit={d => {void send('registerMerchant',[field(d,'name')])}} fields={<Field name="name" label="Public merchant name"/>}/>}
        {name && <>
          <Form title="Define service" busy={busy} submit={d => {void send('createService',[field(d,'name')])}} fields={<Field name="name" label="Public service name"/>}/>
          <Form title="Create package" busy={busy} submit={d => {void send('createPackage',[{
            service:big(d,'service'), expiry:epoch(d,'expiry'), units:num(d,'units'), maxPerTransfer:num(d,'maximum'), feeBps:num(d,'fee'),
            transferLimit:num(d,'limit'), transferable:d.has('transferable'), resale:d.has('resale'),
          }])}} fields={<><Field name="service" label="Service ID" type="number" min={1}/><Field name="expiry" label="Original expiry (your local time)" type="datetime-local"/>
          <Field name="units" label="Days per package" type="number" min={1} max={65535} value="10"/>
          <Field name="maximum" label="Maximum days per transfer" type="number" min={0} max={65535} value="6"/>
          <Field name="limit" label="Maximum transfers across the issuance" type="number" min={0} max={255} value="2"/>
          <Field name="fee" label="Merchant fee in basis points (100 = 1%)" type="number" min={0} max={2000} value="0"/>
          <label className="check"><input name="transferable" type="checkbox" defaultChecked/> Allow transfers</label>
          <label className="check"><input name="resale" type="checkbox"/> Allow resale</label></>}/>
          <Form title="Issue package" busy={busy} submit={d => {void send('issue',[big(d,'id'),address(d,'owner')])}} fields={<><Field name="id" label="Package ID" type="number" min={1}/><Field name="owner" label="Customer wallet"/></>}/>
        </>}
      </div><div className="actions"><a className="button secondary" href="/redeem">Review redemption</a><a className="button secondary" href="/activity">View activity</a></div>
    </>}</Query>}
  </Section>
}

function ClaimPage({id, account, revision, send, busy}: {id:bigint; account?:Address; revision:number; send:Send; busy:boolean}) {
  const state = useQuery(async () => {
    const [lotId,seller,buyer,price,deadline,units,closed] = await reader.readContract({...contract(),functionName:'offers',args:[id]})
    if (!lotId) throw Error('This offer does not exist.')
    const lot = await readLot(lotId)
    const token = await reader.readContract({...contract(),functionName:'paymentAsset'})
    return {lot,seller,buyer,price,deadline,units,closed,token}
  },[id,revision])
  return <Section title={'Resale offer #' + id}><Query state={state}>{offer => {
    const {lot,price,units,seller,buyer,deadline,closed,token} = offer
    const fee = price * BigInt(lot.feeBps)/10000n
    const canBuy = !!account && !same(account,seller) && (buyer === zeroAddress || same(account,buyer))
      && (fee === 0n || !same(account,lot.merchant))
    const valid = !closed && lot.now < deadline && lot.now < lot.expiry && units <= lot.remaining && units <= lot.maximum
      && lot.used < lot.limit && lot.transferable && lot.resale && same(lot.owner,seller)
    const asset = chain.id === 196 ? 'USDC' : 'test USDC'
    return <div className="workspace-grid"><Ticket title={lot.service} total={units} remaining={units} label={lot.merchantName} detail={date(lot.expiry)}/>
      <div><dl><dt>Offer status</dt><dd>{valid ? 'Open' : 'Unavailable'}</dd><dt>Buyer</dt><dd>{buyer === zeroAddress ? 'Any eligible wallet' : short(buyer)}</dd>
      <dt>Offer deadline</dt><dd>{date(deadline)}</dd><dt>Buyer pays</dt><dd>{formatUnits(price,6)} {asset}</dd>
      <dt>Seller receives</dt><dd>{formatUnits(price-fee,6)} {asset}</dd><dt>Merchant receives</dt><dd>{formatUnits(fee,6)} {asset}</dd>
      <dt>Inherited conditions</dt><dd>Package #{String(lot.packageId)}, expires {date(lot.expiry)}, {lot.limit} total transfers per issuance, {lot.maximum} days per transfer</dd></dl>
      <button className="button primary" disabled={!valid || !canBuy || busy} onClick={()=>void send('acceptOffer',[id,price],{value:price,token})}>Approve and buy</button>
      {!account && <p>Connect a wallet to accept this offer.</p>}
      {account && valid && !canBuy && !same(account,seller) && <p className="receipt-note">This wallet is ineligible. Check the named buyer and connect the correct wallet.</p>}
      {canBuy && valid && <p className="receipt-note">Your wallet will ask for two confirmations, one for the exact payment allowance and one for the purchase.</p>}
      {same(account,seller) && !closed && <button className="button secondary" disabled={busy} onClick={()=>void send('cancelOffer',[id])}>Cancel offer</button>}
      </div></div>
  }}</Query></Section>
}

function RedeemPage({account, revision, send, busy}: {account?:Address; revision:number; send:Send; busy:boolean}) {
  const raw = params.get('request') || ''
  const id = /^\d{1,30}$/.test(raw) ? BigInt(raw) : 0n
  const state = useQuery(async () => {
    if (!id) return null
    const [lotId, owner, deadline, units, closed] = await reader.readContract({...contract(),functionName:'requests',args:[id]})
    if (!lotId) throw Error('This redemption request does not exist.')
    return {lot:await readLot(lotId), owner, deadline, units, closed}
  },[id,revision])
  return <Section title="Redeem day passes" intro="Review a customer-authorized request before marking a day as used.">
    <form className="form compact" action="/redeem"><Field name="request" label="Request ID" type="number" min={1} value={id ? String(id):undefined}/><button className="button secondary">Look up request</button></form>
    <Query state={state}>{request => {
      if (!request) return null
      const {lot,owner,deadline,units,closed} = request
      const active = !closed && lot.now < deadline && lot.now < lot.expiry && units <= lot.remaining && same(owner,lot.owner)
      return <div><dl><dt>Status</dt><dd>{active ? 'Ready for merchant review' : 'Unavailable'}</dd>
      <dt>Pass</dt><dd><a href={'/passes/'+lot.id}>#{String(lot.id)}</a></dd><dt>Merchant</dt><dd>{lot.merchantName}</dd>
      <dt>Request expires</dt><dd>{date(deadline)}</dd><dt>Days requested</dt><dd>{units}</dd><dt>Customer</dt><dd>{short(owner)}</dd></dl>
      <button className="button primary" disabled={!active || !same(account,lot.merchant) || busy} onClick={()=>void send('redeem',[id])}>Confirm redemption</button>{' '}
      {!closed && same(account,owner) && <button className="button secondary" disabled={busy} onClick={()=>void send('cancelRedemption',[id])}>Cancel request</button>}
      <p>Redemption records consumption of the pass. The merchant handles physical check-in.</p></div>
    }}</Query>
  </Section>
}

function EvidenceRows({items}: {items:ActivityItem[]}) {
  const explorer = chain.blockExplorers?.default.url
  return <ol className="evidence-list">{items.map(item=><li key={item.key}>
    <div className="evidence-time"><time dateTime={item.timestamp === undefined ? undefined : new Date(Number(item.timestamp)*1000).toISOString()}>{item.timestamp === undefined ? 'Timestamp unavailable' : date(item.timestamp)}</time>
      <span>Block {String(item.block)} · {chain.id===196 ? 'Confirmed' : 'Local rehearsal'}</span></div>
    <div><h3>{item.title}</h3><p>{item.description}</p>
    {item.related.length > 0 && <div className="related-passes">{[...new Set(item.related)].map(id=><a key={String(id)} href={'/passes/'+id}>Pass #{String(id)}</a>)}</div>}
    {explorer ? <a className="receipt-hash" href={explorer+'/tx/'+item.hash}>{item.hash}</a> : <code className="receipt-hash">{item.hash}</code>}</div>
  </li>)}</ol>
}

function Activity({revision}: {revision:number}) {
  const [refresh,setRefresh] = useState(0)
  const through = params.get('through') || ''
  const lot = params.get('lot') || ''
  const page = useQuery(()=>activityPage(through,lot,chain.id===196 && through===caseWindow ? caseStart : undefined),[revision,refresh])
  const totals = useQuery(()=>lot ? Promise.resolve(null) : activityMetrics(
    chain.id===196 && through===caseWindow && caseStart!==undefined ? {from:caseStart,through:BigInt(through)} : undefined
  ),[revision,refresh,lot,through])
  const asset = chain.id === 196 ? 'USDC' : 'test USDC'
  return <Section title="Live activity" intro="Inspect the ledger’s issuance, redemption, transfer and resale receipts.">
    {!deployment ? <p className="evidence-note">Mainnet activity will appear after the ledger is deployed and verified. The fork rehearsal is available in Verified cases.</p> : <>
      <div className="evidence-toolbar"><p>{chain.id===196 ? 'X Layer mainnet · 12-block confirmation threshold' : 'Local rehearsal · test wallets and assets'}</p>
        <button className="button secondary" onClick={()=>setRefresh(value=>value+1)}>Refresh activity</button></div>
      {!lot && <Query state={totals}>{data=>data===null
        ? <p className="evidence-note">Lifetime totals are unavailable outside the bounded full-history read. Individual receipts remain available.</p>
        : <section className="protocol-totals" aria-labelledby="protocol-totals"><h2 id="protocol-totals">{data.historical ? 'Controlled release totals' : 'Ledger totals'}</h2>
          <dl>{([
            ['Days issued',data.balances ? String(data.balances.issued) : 'Unavailable'],
            ['Days outstanding',data.balances ? String(data.balances.issued-data.balances.redeemed) : 'Unavailable'],
            ['Days redeemed',data.balances ? String(data.balances.redeemed) : 'Unavailable'], ['Days gifted',String(data.transferred)],
            ['Days resold',String(data.resold)], ['Resale volume',formatUnits(data.gross,6)+' '+asset],
            ['Seller proceeds',formatUnits(data.gross-data.fee,6)+' '+asset], ['Merchant fees',formatUnits(data.fee,6)+' '+asset],
            ['Confirmed application transactions',String(data.customerTransactions)],
          ]).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p>{data.historical ? 'Metrics shown at the controlled release checkpoint' : data.fullHistory ? 'All metrics cover the ledger history' : 'Transfers, resale and transaction counts cover the latest 100 confirmed blocks'}. Blocks {String(data.from)} to {String(data.through)}.
            {' '}Outstanding includes expired, unredeemed days. Gifted and resold count moved units. Resale volume is gross buyer payment.
            {' '}Application transactions count distinct issuance, movement, sale, offer and redemption actions.</p></section>}</Query>}
      <Query state={page}>{data=><>
        <h2>{lot ? `Pass #${lot} activity` : 'Recent receipts'}</h2>
        {chain.id===196 && through===caseWindow && <p className="evidence-label">Controlled verification wallets</p>}
        {data.from!==undefined && <p>Blocks {String(data.from)} to {String(data.to)}. Network head {String(data.head)}.</p>}
        {data.items.length ? <EvidenceRows items={data.items}/> : <p>No matching confirmed receipts in this window. <a href="/cases">Browse the recorded journeys</a>.</p>}
        <div className="actions">
          {data.earlier!==undefined && <a className="button secondary" href={'/activity?'+new URLSearchParams({through:String(data.earlier),...(lot?{lot}:{})})}>Earlier blocks</a>}
          {caseWindow && chain.id===196 && through!==caseWindow && <a className="button secondary" href={'/activity?'+new URLSearchParams({through:caseWindow,...(lot?{lot}:{})})}>Controlled release receipts</a>}
          {through && <a className="button secondary" href={'/activity'+(lot?'?'+new URLSearchParams({lot}):'')}>Latest blocks</a>}
        </div>
      </>}</Query>
    </>}
    <p className="evidence-note">Every successful production move requires the configured TapeOut adapter to allow it. Ledger events record the resulting move. The policy inputs and pinned circuit are available on the proof page.</p>
    <div className="actions"><a className="button secondary" href="/cases">Verified cases</a><a className="button secondary" href="/proof">Technical proof</a></div>
  </Section>
}

const cases = [
  {id:'recovery',title:'Recover unused prepaid value',problem:'A holder redeems four of ten prepaid coworking days and offers part of the remaining balance to a named buyer.',
    fork:'After four redemptions, six days remained. Three moved directly and three sold for 0.45 USDC. The seller received 0.405 USDC and the merchant received 0.045 USDC. The recipient redeemed one purchased day.'},
  {id:'gift',title:'Give two days to another holder',problem:'A five-day package lets a holder share access before it expires.',
    fork:'The original holder kept three days. Two moved under the original expiry, with a two-day transfer cap, a one-transfer budget, and resale disabled. The recipient redeemed one day.'},
  {id:'protection',title:'Keep the merchant’s rules enforceable',problem:'The merchant needs transfers and redemptions to respect the original policy.',
    fork:'Valid moves completed. Read-only fork simulations rejected overdraw, transfer-cap and transfer-budget violations, an expired pass, double redemption, and a wallet outside the offer restriction.'},
] as const

function VerifiedCase({entry}:{entry: typeof cases[number]}) {
  const forkRows = entry.id==='recovery'
    ? [...expandedFork.rows.slice(3),...expandedFork.optionalSale.rows]
    : entry.id==='gift' ? expandedFork.gift.rows : []
  const verification = useQuery(async ()=>{
    if (!casePayload || !deployment || chain.id!==196) return null
    const manifest = JSON.parse(casePayload)
    if(manifest.chainId!==196 || typeof manifest.ledger!=='string' || manifest.ledger.toLowerCase()!==deployment.toLowerCase()) {
      throw Error('The case manifest does not match this deployment.')
    }
    const published = manifest.cases?.[entry.id]
    if (!published) return null
    const hashes:unknown = published.transactions
    if(!Array.isArray(hashes) || !hashes.length || hashes.length>24 || !hashes.every(isHash)) throw Error('Case transaction hashes are invalid.')
    const rows = await caseReceipts([...new Set(hashes)])
    const rootId = published.rootId===undefined ? undefined : BigInt(published.rootId)
    const issued = rows.find(row=>row.metric==='issued' && row.related[0]===rootId)
    if(rootId!==undefined && !issued) throw Error('The case is missing its root issuance receipt.')
    if(!issued || rootId===undefined) return {rows,summary:undefined}
    const approval = entry.id==='recovery' && isHash(manifest.approval || '') ? String(manifest.approval) : undefined
    const blockNumber = rows.reduce((latest,row)=>row.block>latest?row.block:latest,issued.block)
    const related = [...new Set(rows.flatMap(row=>row.related))]
    const lots = await Promise.all(related.map(async id=>({id,lot:await reader.readContract({...contract(),functionName:'lots',args:[id],blockNumber})})))
    const root = lots.find(row=>row.id===rootId)?.lot
    if(!root || lots.some(row=>row.lot[2]!==rootId || row.lot[1]!==root[1])) throw Error('Case lots do not share the original issuance and policy.')
    const terms = await reader.readContract({...contract(),functionName:'packages',args:[root[1]],blockNumber})
    return {rows,summary:{lots,terms,blockNumber,approval}}
  },[entry.id])
  return <section className="verified-case" id={entry.id}><h2>{entry.title}</h2><p>{entry.problem}</p>
    <Query state={verification}>{live=>live ? <>
      <p className="evidence-label">Confirmed X Layer activity · controlled verification wallets</p>
      {live.summary && <p>Original package: {live.summary.terms[2]} days, expires {date(live.summary.terms[1])}. Policy: max {live.summary.terms[3]} days per move, {live.summary.terms[5]} total moves, {live.summary.terms[7] ? `${live.summary.terms[4]/100}% merchant resale fee` : 'resale disabled'}.
        {' '}At the case checkpoint, {live.summary.lots.map(row=>`pass #${row.id} held ${row.lot[5]} days`).join(', ')}. These are historical balances.</p>}
      {live.summary?.approval && <p><a href={chain.blockExplorers?.default.url+'/tx/'+live.summary.approval}>View exact 0.45 USDC approval</a></p>}
      {entry.id==='protection' && <p>These receipts show successful moves. <a href="https://github.com/julianahonour/lastdrop/blob/main/evidence/tapeout/mainnet-release.json">Inspect the separate mainnet read-only rejection tests</a>.</p>}
      <EvidenceRows items={live.rows}/></> : <>
      <p className="evidence-label">X Layer fork rehearsal · no mainnet case published</p><p>{entry.fork}</p>
      <details className="fork-details"><summary>{forkRows.length ? 'Show fork transaction hashes' : 'Show fork rejection checks'}</summary>
        {forkRows.length ? <ol>{forkRows.map(row=><li key={row.forkTransaction}>{row.action}<br/><code className="receipt-hash">{row.forkTransaction}</code></li>)}</ol>
          : <ul>{expandedFork.denials.map(row=><li key={row.label}>{row.label} <code>{row.errorName}</code></li>)}</ul>}
      </details>
      <a href="https://github.com/julianahonour/lastdrop/blob/main/evidence/tapeout/fork-expanded-receipts.json">Fork evidence and checks</a></>}</Query>
  </section>
}

function CasesPage() {
  return <Section title="Verified cases" intro="Follow three controlled verification journeys. Mainnet receipts and fork rehearsals are labeled separately.">
    <nav className="actions" aria-label="Case navigation">{cases.map((entry,index)=><a key={entry.id} className="button secondary" href={'#'+entry.id}>Case {index+1}</a>)}</nav>
    {cases.map(entry=><VerifiedCase key={entry.id} entry={entry}/>)}
    <a href="/activity">View live activity</a>
  </Section>
}

function ProofPage() {
  const state = useQuery(async () => {
    if (!deployment || chain.id !== 196) return null
    const engine = await reader.readContract({...contract(),functionName:'policyEngine'})
    const definition = parseAbi(['function circuitId() view returns (uint256)', 'function processor() view returns (address)', 'function NETLIST_HASH() view returns (bytes32)'])
    const [processor,circuitId,pin] = await Promise.all([
      reader.readContract({address:engine,abi:definition,functionName:'processor'}),
      reader.readContract({address:engine,abi:definition,functionName:'circuitId'}),
      reader.readContract({address:engine,abi:definition,functionName:'NETLIST_HASH'}),
    ])
    if (pin !== circuit.netlistHash) throw Error('The deployed adapter does not report the expected LastDrop policy hash.')
    return {engine,processor,circuitId}
  },[])
  return <Section title="Proof of authorization" intro="A transfer depends on a circuit decision over current pass quantities and the merchant’s transfer limits.">
    <div className="proof-sections">
      <section><h2>Public X Layer read</h2><p>At block {proof.blockNumber}, Cerebr circuit #1 returned allow for <code>0x03</code> and deny for <code>0x01</code>. This AND circuit verifies the deployed evaluator and input format.</p>
      <p><a href={'https://www.oklink.com/x-layer/evm/address/'+proof.address}>{proof.address}</a></p>
      <div className="receipt">{proof.vectors.map(vector=><div className="vector" key={vector.input}><code>{vector.input}</code><code>{vector.output}</code></div>)}</div></section>
      <section><h2>LastDrop entitlement policy</h2><p>{circuit.gateCount} NAND gates evaluate quantity, current balance, the per-transfer cap, and remaining transfer budget. The adapter pins the exact netlist and evaluator implementation. Expiry and accounting are enforced by the ledger.</p>
      <p className="hash"><code>{circuit.netlistHash}</code></p>
      <dl><dt>Mainnet circuit</dt><dd>Processor #180 · circuit #{registration.circuitId} · block {registration.block}</dd>
      <dt>Registration receipt</dt><dd><a href={'https://www.oklink.com/x-layer/evm/tx/'+registration.hash}>View confirmed circuit registration</a></dd>
      <dt>Mainnet policy checks</dt><dd>Request 3 of 6: allow ({registration.allow.output}). Request 7 of 6: deny ({registration.deny.output}). These are direct processor reads.</dd>
      <dt>Production ledger</dt><dd><a href={'https://www.oklink.com/x-layer/evm/address/'+mainnetLedger.ledger}>{mainnetLedger.ledger}</a></dd>
      <dt>Mainnet policy adapter</dt><dd><a href={'https://www.oklink.com/x-layer/evm/address/'+mainnetLedger.adapter}>{mainnetLedger.adapter}</a></dd>
      <dt>Ledger creation receipt</dt><dd><a href={'https://www.oklink.com/x-layer/evm/tx/'+mainnetLedger.hash}>Block {mainnetLedger.deploymentBlock}</a></dd>
      <dt>Fork verification</dt><dd>Processor #180, shangpeng, circuit #21 registered on the fork at block 77680227. The split used the deployed TapeOut evaluator.</dd>
      <dt>Replay evidence</dt><dd><a href="https://github.com/julianahonour/lastdrop/blob/main/evidence/tapeout/fork-release-receipts.json">Inspect fork receipts and USDC settlement</a></dd></dl>
      <Query state={state}>{live => live && <dl><dt>Production adapter</dt><dd>{live.engine}</dd><dt>Processor</dt><dd>{live.processor}</dd>
      <dt>Circuit ID</dt><dd>{String(live.circuitId)}</dd></dl>}</Query></section>
    </div>
  </Section>
}

function App() {
  const [account,setAccount] = useState<Address>()
  const [network,setNetwork] = useState<number>()
  const [status,setStatus] = useState<{text:string; error?:boolean; hash?:Hash; link?:string}>()
  const [busy,setBusy] = useState(false)
  const transactionActive = useRef(false)
  const [revision,setRevision] = useState(0)

  async function connect(switchNetwork = false) {
    try {
      const injected = provider()
      if (!injected) throw Error('Open LastDrop in a browser with an injected wallet.')
      const client = wallet(injected)
      if (switchNetwork) await client.switchChain({id:chain.id})
      const [selected] = await client.requestAddresses()
      setAccount(selected)
      setNetwork(await client.getChainId())
      setStatus(undefined)
    } catch(error) {setStatus({text:message(error),error:true})}
  }

  useEffect(()=>{
    const injected = provider()
    if (!injected) return
    const client = wallet(injected)
    let alive = true
    const sync = () => {
      void Promise.all([client.getAddresses(),client.getChainId()]).then(([[selected],id])=>{
        if (alive) {setAccount(selected);setNetwork(id)}
      }).catch(()=>{})
    }
    sync()
    injected.on('accountsChanged',sync)
    injected.on('chainChanged',sync)
    return () => {alive=false;injected.removeListener('accountsChanged',sync);injected.removeListener('chainChanged',sync)}
  },[])

  const send:Send = async (name,args,approval) => {
    if (transactionActive.current) return
    transactionActive.current = true
    setBusy(true)
    try {
      const injected = provider()
      if (!injected || !account) throw Error('Connect your wallet to continue.')
      const client = wallet(injected)
      const lookup = contract()
      if (await client.getChainId() !== chain.id || await reader.getChainId() !== chain.id) throw Error('Switch to '+chain.name+' to continue.')
      if (approval) {
        setStatus({text:'Confirm the exact token allowance in your wallet.'})
        const allowance = await reader.simulateContract({account,address:approval.token,abi:tokenAbi,functionName:'approve',args:[lookup.address,approval.value]})
        if (!allowance.result) throw Error('The payment token declined the allowance.')
        const hash = await client.writeContract(allowance.request)
        setStatus({text:'Waiting for allowance confirmation…',hash})
        if ((await reader.waitForTransactionReceipt({hash})).status !== 'success') throw Error('The allowance transaction reverted.')
      }
      setStatus({text:'Checking current pass and policy state…'})
      const call = await reader.simulateContract({...lookup,abi: lookup.abi as Abi,account,functionName:name,args})
      setStatus({text:'Confirm the transaction in your wallet.'})
      const hash = await client.writeContract({...call.request,account})
      setStatus({text:'Waiting for transaction confirmation…',hash})
      const receipt = await reader.waitForTransactionReceipt({hash})
      if (receipt.status !== 'success') throw Error('The transaction reverted. Refresh the pass and try again.')
      let text = 'Transaction confirmed.'
      let link: string | undefined
      for (const log of receipt.logs) {
        if (!same(log.address,lookup.address)) continue
        try {
          const decoded = decodeEventLog({abi,data:log.data,topics:log.topics})
          switch (decoded.eventName) {
            case 'Issued': link='/passes/'+decoded.args.lotId; break
            case 'Moved': link='/passes/'+decoded.args.destination; break
            case 'RedemptionRequested': link='/redeem?request='+decoded.args.requestId; break
            case 'OfferCreated': link='/claim/'+decoded.args.offerId; break
            case 'PackageCreated': text='Package #'+decoded.args.packageId+' created.'; break
            case 'ServiceCreated': text='Service #'+decoded.args.serviceId+' created.'; break
          }
        } catch { /* Unrecognized receipt log */ }
      }
      setStatus({text,hash,link})
      setRevision(value=>value+1)
    } catch(error) {setStatus({text:message(error),error:true})}
    finally {transactionActive.current = false; setBusy(false)}
  }

  const wrongNetwork = network !== undefined && network !== chain.id
  const actionBusy = busy || wrongNetwork
  const needsDeployment = !['/','/proof','/activity','/cases'].includes(path)
  let content
  if (needsDeployment && !deployment) content=<Section title="Live workspace unavailable" intro="LastDrop’s ledger address has not been configured."><div className="actions"><a href="/#tour" className="button primary">Explore a pass</a><a href="/proof" className="button secondary">View technical proof</a></div></Section>
  else if (path==='/') content=<Home/>
  else if (path==='/wallet') content=<WalletPage {...{account,revision}} connect={()=>void connect()}/>
  else if (path.startsWith('/passes/')) content=<PassPage id={routeId('/passes')} {...{account,revision,send}} busy={actionBusy}/>
  else if (path==='/merchant') content=<MerchantPage {...{account,revision,send}} busy={actionBusy}/>
  else if (path.startsWith('/claim/')) content=<ClaimPage id={routeId('/claim')} {...{account,revision,send}} busy={actionBusy}/>
  else if (path==='/redeem') content=<RedeemPage {...{account,revision,send}} busy={actionBusy}/>
  else if (path==='/activity') content=<Activity revision={revision}/>
  else if (path==='/proof') content=<ProofPage/>
  else if (path==='/cases') content=<CasesPage/>
  else content=<Section title="Page not found"><a href="/">Return to LastDrop</a></Section>
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="shell"><div className="wrap nav"><Mark/><nav aria-label="Main navigation">
    {[['/wallet','Wallet'],['/merchant','For operators'],['/cases','Cases'],['/proof','Proof']].map(([href,label])=><a aria-current={path===href ? 'page':undefined} key={href} href={href}>{label}</a>)}</nav>
    <button className="button secondary connect" onClick={()=>void connect(wrongNetwork)}>{wrongNetwork ? 'Switch network' : account ? short(account) : 'Connect wallet'}</button></div></header>
    <main id="main" tabIndex={-1}>
      {deployment && chain.id !== 196 && <div className="notice">Local rehearsal · test wallets and assets</div>}
      {status && <div className={'notice status'+(status.error?' error':'')} role={status.error?'alert':'status'}>{status.text}
        {status.hash && chain.blockExplorers && <a href={chain.blockExplorers.default.url+'/tx/'+status.hash}>View receipt</a>}
        {status.link && <a href={status.link}>Open confirmed record</a>}</div>}
      {content}
    </main>
    <footer className="shell"><div className="wrap footer"><Mark/><p>Use it. Transfer it. Don’t lose it.</p><a href="/activity">Live activity</a><a href="/redeem">Redeem</a></div></footer>
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
