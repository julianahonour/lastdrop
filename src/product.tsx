import {useEffect,useState} from 'react'
import release from '../evidence/tapeout/mainnet-release.json'
import './fintech.css'
import './reset.css'
import {CreditMap,CreditReplay} from './credit-motion'

const explorer='https://www.oklink.com/x-layer/evm/tx/'
const receipt=(name:string)=>release.receipts.find(row=>row.name===name)!
const settlement=release.settlement
const journeys=[
 {title:'Recover prepaid value',steps:[
  ['Your ten-day package','The operator issued ten coworking days with a fixed expiry.','Use four days','issue-10'],
  ['Six days left','Four days were redeemed. The remaining six can move under the original rules.','Transfer three days','redeem-4'],
  ['Three days transferred','The recipient gets three days and the original holder keeps three.','Redeem one transferred day','transfer-3'],
  ['Two transferred days left','The recipient used one day from the direct transfer. The original holder still has three days to list.','List the remaining days','redeem-direct'],
  ['A private offer','Only the named buyer can accept this three-day offer.','Review buyer checkout','offer'],
  ['Review the payment split','Three days cost 0.45 USDC. The buyer approves the exact amount.','Replay purchase','approve'],
  ['Purchase confirmed in the original run','The buyer received three days, and both payments settled in the same transaction.','Review final ownership','accept'],
  ['Four days still outstanding','After one redemption from each recipient pass, two days remained on each. The seller held zero.','Finish replay','redeem-purchased'],
 ]},
 {title:'Gift unused credits',steps:[
  ['Your five-day package','The package allows one transfer of up to two days, with resale disabled.','Gift two days','issue-5'],
  ['Two days received','The original holder kept three days. The recipient received two with the original expiry.','Redeem one received day','gift-2'],
  ['One day used','The recipient kept one day. The original holder still had three. No payment was made.','Finish replay','redeem-gift'],
 ]},
 {title:'Test merchant protections',steps:[]},
]
const policy=[
 ['Transfer four from a balance of three','The pass only had three days available.'],
 ['Buy from the wrong wallet','Only the buyer named on the offer can accept it.'],
 ['Move a pass after two transfers','This issuance has already used both allowed transfers.'],
 ['Redeem the same request again','The original request was already used.'],
 ['Gift three days from a capped package','This package allows up to two days per transfer.'],
 ['Transfer zero days','A transfer must contain at least one day.'],
]
const payouts=[['Buyer paid',settlement.buyer],['Seller received',settlement.holder],['Merchant received',settlement.merchant]]
function Settlement(){return <dl className="payment-split">{payouts.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value} <small>USDC</small></dd></div>)}</dl>}
function Credits({count,total}:{count:number;total:number}){
 return <div className="credit-strip" role="img" aria-label={count+' of '+total+' days available'}>{Array.from({length:total},(_,index)=><i key={index} className={index<count?'available-credit':''}/>)}</div>
}

export function Demo({embedded=false}:{embedded?:boolean}){
 const [selected,setSelected]=useState(0)
 const [step,setStep]=useState(0)
 const [started,setStarted]=useState(false)
 const [finished,setFinished]=useState(false)
 const [playing,setPlaying]=useState(false)
 const [check,setCheck]=useState<number>()
 const current=journeys[selected]
 const item=current.steps[step]
 function reset(start=false){setStep(0);setStarted(start);setFinished(false);setPlaying(false);setCheck(undefined)}
 function next(){
  if(step+1<current.steps.length){setStep(step+1);return}
  setFinished(true);setPlaying(false)
 }
 useEffect(()=>{
  if(!playing || !started || finished || selected===2) return
  const timer=setTimeout(next,2600)
  return ()=>clearTimeout(timer)
 },[step,playing,started,finished,selected])
 const units=selected===0?[10,6,3,3,3,3,0,0][step]:[5,3,3][step]
 const received=selected===0?[0,0,3,2,2,2,5,4][step]:[0,2,1][step]
 return <section className={embedded?'demo-shell':'wrap demo-shell standalone'} id="demo" aria-labelledby="demo-heading">
  <div className="demo-title">{embedded?<h2 id="demo-heading">Try LastDrop yourself.</h2>:<h1 id="demo-heading">Try the interactive demo.</h1>}<p>Replay a controlled mainnet case without a wallet or payment.</p></div>
  <div className="demo-tabs" role="group" aria-label="Choose a case">{journeys.map((journey,index)=><button type="button" key={journey.title} aria-pressed={selected===index} onClick={()=>{setSelected(index);reset()}}>{journey.title}</button>)}</div>
  <div className="demo-body">
    {!started ? <div className="demo-start"><h3>{current.title}</h3><p>{selected===2?'Try six policy checks using a simulation of the recorded outcomes.':'Step through the recorded journey and see how the balance changes.'}</p><button type="button" className="button primary" onClick={()=>reset(true)}>Start demo</button></div>
    : selected===2 ? <div className="policy-demo"><h3>Choose a request to test</h3><div className="policy-options">{policy.map(([label],i)=><button type="button" key={label} aria-pressed={check===i} onClick={()=>setCheck(i)}>{label}</button>)}</div>{check!==undefined && <div className="policy-result" role="status"><strong>Request rejected</strong><p>{policy[check][1]}</p><p>This replay matches a read-only mainnet check. Valid transfers need TapeOut approval, plus the ledger’s buyer, redemption and expiry checks.</p><a href="/cases#protection">Open verified protection case</a></div>}</div>
    : <div className="demo-step" key={selected+'-'+step}>
     <div aria-live="polite"><p className="step-index">{finished?'Replay complete':`Step ${step+1} of ${current.steps.length}`}</p><h3>{item[0]}</h3><p>{item[1]}</p></div>
     <div className="demo-transaction"><CreditMap gift={selected===1} stage={selected===0?[0,1,2,3,4,4,6,7][step]:step}/><div className="demo-balances"><div><small>Original holder</small><strong>{units} days</strong><Credits count={units} total={selected===0?10:5}/></div><div><small>Recipient</small><strong>{received} days</strong><Credits count={received} total={selected===0?6:2}/></div></div></div>
     {selected===0&&step>=5&&<Settlement/>}
     <a className="step-receipt" href={explorer+receipt(item[3]).hash}>Open verified receipt</a>
     {!finished && <button type="button" className="button primary" onClick={next}>{item[2]}</button>}
     {finished&&<a className="button primary" href={selected===0?'/cases#recovery':'/cases#gift'}>Open full verified case</a>}
    </div>}
  </div>
  {started && <div className="demo-controls">
   {selected!==2&&<><button type="button" disabled={step===0} onClick={()=>{setPlaying(false);setFinished(false);setStep(step-1)}}>Back</button><button type="button" disabled={finished} onClick={()=>setPlaying(!playing)}>{playing?'Pause playback':'Auto-play'}</button></>}
   <button type="button" onClick={()=>reset(true)}>Restart</button><button type="button" onClick={()=>reset()}>Exit demo</button>
  </div>}
 </section>
}

export function ProductHome(){
 const [guide,setGuide]=useState(0)
 const stages=[['Receive prepaid days','A workspace issues a package to your wallet with a clear expiry.'],['Use what you need','Authorize only the days you want the operator to redeem.'],['Gift or resell the rest','Move the allowed quantity, with the fee shown before purchase.'],['Keep the original terms','The new holder gets the original expiry and the same restrictions.']]
 return <div className="product-home">
  <div className="hero-band"><section className="wrap fintech-hero">
   <div className="fintech-copy"><p className="product-position">Make prepaid service credits portable</p><h1>Stop losing money on services you have already paid for but cannot use.</h1><p>Gift or resell eligible prepaid service credits before they expire. Businesses keep control over how credits move and how they’re redeemed.</p>
    <div className="actions"><a className="button primary" href="#demo">Try LastDrop</a><a className="button secondary" href="#watch">Watch demo</a><a href="#receipts">Explore verified transactions</a></div>
   </div><CreditReplay/>
  </section></div>
  <section className="wrap evidence-band" aria-label="Controlled mainnet release">
   <div><strong>{release.receipts.length}</strong><span>verified transactions across release setup and customer journeys</span></div><div><strong>{release.lots.reduce((sum,lot)=>sum+lot.issued,0)}</strong><span>coworking days issued</span></div><div><strong>{settlement.buyer} <small>USDC</small></strong><span>verified resale payment</span></div>
   <a href="/activity?through=77800872">See controlled mainnet activity</a>
  </section>
  <section className="wrap value-story"><div><h2>Paid for up front.<br/>Left behind at expiry.</h2><p>Prepaid credits are units of a service, like a workspace day or a software usage allowance. When plans change, unused units can expire even though you already paid for them.</p></div><div className="value-ledger"><dl><div><dt>Coworking day bundles</dt><dd>Verified on mainnet</dd></div><div><dt>Software usage packages</dt><dd>Potential use</dd></div><div><dt>Other prepaid services</dt><dd>Potential use</dd></div></dl><a href="/cases#recovery">Follow the verified coworking example</a></div></section>
  <section className="wrap guide-section" id="how"><div><h2>Prepay once. Keep your options.</h2><p>LastDrop connects the person who bought the days, the person who can use them, and the business that issued them.</p><div className="guide-list">{stages.map(([title],i)=><button type="button" key={title} aria-pressed={guide===i} onClick={()=>setGuide(i)}><span>{i+1}</span>{title}</button>)}</div></div>
   <div className="guide-detail" key={guide}><h3>{stages[guide][0]}</h3><p>{stages[guide][1]}</p><strong>{[10,6,3,3][guide]} days</strong><Credits total={10} count={[10,6,3,3][guide]}/><a href={explorer+receipt(['issue-10','redeem-4','accept','gift-2'][guide]).hash}>View the recorded step</a></div>
  </section>
  <div className="demo-band"><div className="wrap"><Demo embedded/></div></div>
  <section className="wrap operator-section" id="operators"><div><h2>Your workspace, your rules.</h2><p>Decide which packages can move, how many days can change hands, and whether you collect a resale fee. LastDrop preserves the original expiry.</p><a className="button secondary" href="/merchant">Open merchant workspace</a></div>
  <div className="merchant-preview"><h3>Recorded coworking package</h3><dl>{[['Package size','10 days'],['Transfer cap','6 days per move'],['Transfer allowance','2 moves per issue'],['Resale fee','10%'],['Resale eligibility','Named buyer on the recorded offer']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><a href="/cases#protection">See how rules are enforced</a></div></section>
  <section className="wrap value-story"><div><h2>Rules that travel with the credit.</h2><p>X Layer records who holds and redeems credits and settles the resale. TapeOut checks the requested quantity, balance and transfer limits; the ledger enforces expiry, buyer eligibility, redemption and payment.</p><a href="/proof">Inspect circuit 24 and the deployed ledger</a></div><div><h3>Participation starts with the issuer.</h3><p>Eligible packages must be issued by a participating business. Existing third-party balances cannot be moved without issuer authorization. Refunds are outside the current release.</p><a href="/wallet">Launch customer workspace</a></div></section>
  <div className="wrap"><ReleaseReceipts/></div>
  <section className="wrap watch-section" id="watch"><div><h2>See LastDrop in action.</h2>{import.meta.env.VITE_DEMO_VIDEO ? <video controls playsInline tabIndex={0} preload="metadata" poster="/demo-poster.webp" src={import.meta.env.VITE_DEMO_VIDEO} aria-label="Narrated LastDrop product demonstration"><track kind="captions" src="/demo-captions.vtt" srcLang="en" label="English" default/></video> : <p>A narrated demonstration is in production. The guided product walkthrough is available below.</p>}</div><div className="actions"><a className="button primary" href="/demo">Play the interactive demo</a><a className="button secondary" href="/wallet">Launch app</a></div></section>
 </div>
}

export function WorkspacePreview({merchant=false,connect}:{merchant?:boolean;connect:()=>void}){
 const rows=merchant?[['Define services','Set up a prepaid service customers can recognize.'],['Issue packages','Choose expiry, quantity limits and resale fees.'],['Redeem credits','Review customer requests and record service use.']]:[['Manage credits','See remaining units and the original expiry.'],['Gift or resell','Check eligibility and review the payment split.'],['Redeem a service','Authorize a redemption and inspect its receipt.']]
 return <div className="workspace-preview"><div className="workspace-preview-copy"><p>Workspace preview</p><h2>{merchant?'Issue credits with clear rules.':'Keep track of prepaid value.'}</h2><dl>{rows.map(([label,detail])=><div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}</dl><button className="button primary" onClick={connect}>Connect wallet</button></div><div className="workspace-preview-map"><p>Historical coworking example</p><CreditMap stage={merchant?4:7} paused/><a href={merchant?'/cases#protection':'/cases#recovery'}>Inspect the verified case</a></div></div>
}
export function ReleaseReceipts(){
 return <details className="release-receipts" id="receipts"><summary>All 22 release receipts</summary><p>Three infrastructure transactions and nineteen controlled journey transactions, including the native USDC approval.</p><ol>{release.receipts.map((row,index)=><li key={row.hash}><span>{index<3?'Infrastructure':row.name==='approve'?'USDC approval':'Customer journey'}</span><a href={explorer+row.hash}>{row.name.replaceAll('-',' ')}</a><time dateTime={new Date(Number(row.timestamp)*1000).toISOString()}>{new Date(Number(row.timestamp)*1000).toISOString().slice(0,16).replace('T',' ')} UTC</time><span>Confirmed</span></li>)}</ol></details>
}
