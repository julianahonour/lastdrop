import {useEffect,useState} from 'react'
import release from '../evidence/tapeout/mainnet-release.json'
import './fintech.css'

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

function HeroFlow(){
 const [stage,setStage]=useState(2)
 const [replay,setReplay]=useState(1)
 useEffect(()=>{
  if(!replay) return
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  if(reduced){setStage(2);return}
  setStage(0)
  const transfer=setTimeout(()=>setStage(1),850)
  const settled=setTimeout(()=>setStage(2),1800)
  return ()=>{clearTimeout(transfer);clearTimeout(settled)}
 },[replay])
 return <div className="flow-stage">
   <div className="flow-main">
    <div className="flow-heading"><div><p>Coworking day passes</p><h2>Three days, passed on.</h2></div><span className="state-chip">{['Offer ready','Allocating days','Resale settled'][stage]}</span></div>
    <div className="flow-ownership">
     <div><small>Original holder</small><strong>{stage===0?3:0} days</strong><Credits count={stage===0?3:0} total={3}/></div>
     <div className={'flow-connector stage-'+stage} aria-hidden="true"><span/><b>→</b></div>
     <div><small>Buyer</small><strong>{stage===0?0:3} days</strong><Credits count={stage===0?0:3} total={3}/></div>
    </div>
    <p className="flow-policy">Original expiry and operator rules preserved</p>
   </div>
   <div className={'flow-finance stage-'+stage}><Settlement/></div>
   <div className="flow-caption"><a href={explorer+receipt('accept').hash}>Verified mainnet sale replay</a><button type="button" onClick={()=>setReplay(value=>value+1)}>Replay settlement</button></div>
 </div>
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
     <div className="demo-balances"><div><small>Original holder</small><strong>{units} days</strong><Credits count={units} total={selected===0?10:5}/></div><div><small>Recipient</small><strong>{received} days</strong><Credits count={received} total={selected===0?6:2}/></div></div>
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
   <div className="fintech-copy"><h1>Sell or gift unused coworking days.</h1><p>Already paid for a coworking bundle? Pass the days you can’t use to someone who can. The workspace’s original rules stay in place.</p>
    <div className="actions"><a className="button primary" href="#demo">Try interactive demo</a><a className="button secondary" href="#watch">Watch demo</a></div>
   </div><HeroFlow/>
  </section></div>
  <section className="wrap evidence-band" aria-label="Controlled mainnet release">
   <div><strong>{release.receipts.length-3}</strong><span>customer-journey transactions</span></div><div><strong>{release.lots.reduce((sum,lot)=>sum+lot.issued,0)}</strong><span>coworking days issued</span></div><div><strong>{settlement.buyer} <small>USDC</small></strong><span>verified resale payment</span></div>
   <a href="/activity?through=77800872">See controlled mainnet activity</a>
  </section>
  <section className="wrap guide-section" id="how"><div><h2>Prepay once. Keep your options.</h2><p>LastDrop connects the person who bought the days, the person who can use them, and the business that issued them.</p><div className="guide-list">{stages.map(([title],i)=><button type="button" key={title} aria-pressed={guide===i} onClick={()=>setGuide(i)}><span>{i+1}</span>{title}</button>)}</div></div>
   <div className="guide-detail" key={guide}><h3>{stages[guide][0]}</h3><p>{stages[guide][1]}</p><strong>{[10,6,3,3][guide]} days</strong><Credits total={10} count={[10,6,3,3][guide]}/><a href={explorer+receipt(['issue-10','redeem-4','accept','gift-2'][guide]).hash}>View the recorded step</a></div>
  </section>
  <div className="demo-band"><div className="wrap"><Demo embedded/></div></div>
  <section className="wrap operator-section" id="operators"><div><h2>Your workspace, your rules.</h2><p>Decide which packages can move, how many days can change hands, and whether you collect a resale fee. LastDrop preserves the original expiry.</p><a className="button secondary" href="/merchant">Open merchant workspace</a></div>
  <div className="merchant-preview"><h3>Recorded coworking package</h3><dl>{[['Package size','10 days'],['Transfer cap','6 days per move'],['Transfer allowance','2 moves per issue'],['Resale fee','10%'],['Resale eligibility','Named buyer on the recorded offer']].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><a href="/cases#protection">See how rules are enforced</a></div></section>
  <section className="wrap watch-section" id="watch"><div><h2>See LastDrop in action.</h2><p>Follow the verified resale, gift and policy checks in the guided replay.</p></div><div className="actions"><a className="button primary" href="/demo">Play the interactive demo</a><a className="button secondary" href="/wallet">Launch app</a></div></section>
 </div>
}
