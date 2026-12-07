import React, {useState} from 'react'
import {AbsoluteFill, Audio, Img, Html5Video, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion'
import cues from './captions.json'
import timing from './timing.json'
import release from './release.json'
import './film.css'

export const fps=30
export const durationInFrames=timing.at(-1).end*fps
const pitch='Stop losing money on services you have already paid for but cannot use.'
const tagline='Make prepaid service credits portable before they become worthless.'
const sale=release.receipts.find(row=>row.name==='accept')
const gift=release.receipts.find(row=>row.name==='gift-2')
const short=value=>value.slice(0,8)+'…'+value.slice(-6)
const seconds=frame=>frame/fps
const at=(second,phase,length)=>Math.max(0,Math.min(1,(second-phase)/length))
const smooth=n=>n*n*(3-2*n)

function Header({section,detail}){
 return <header className="film-header"><div className="word"><img src={staticFile('logo.svg')} alt=""/>LastDrop</div><span>{section}</span><span>{detail}</span></header>
}
function Picture({asset,children,fit='cover'}){
 return <figure className="film-picture"><Img src={staticFile(asset+'.png')} style={{objectFit:fit}}/>{children&&<figcaption>{children}</figcaption>}</figure>
}
function Clip({asset,trim=0,children}){
 const [playing,setPlaying]=useState(false)
 const poster=staticFile(asset+'-poster.png')
 return <figure className="film-picture">
  <Img src={poster}/>
  <Html5Video pauseWhenBuffering={false} muted poster={poster} src={staticFile(asset+'.mp4')} trimBefore={trim}
    onTimeUpdate={event=>setPlaying(!event.currentTarget.paused && event.currentTarget.currentTime>=.45)}
    onPause={()=>setPlaying(false)} onWaiting={()=>setPlaying(false)} onError={()=>setPlaying(false)}
    style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:playing?1:0}}/>
  {children&&<figcaption>{children}</figcaption>}
 </figure>
}
function Copy({heading,children,className=''}){
 return <div className={'film-copy '+className}><h1>{heading}</h1>{children}</div>
}
function Badge({children}){return <span className="film-badge">{children}</span>}
function Instrument({stage,t=0,gifting=false}){
 const from=gifting?[5,3,3][stage]:[10,6,3,3,3,0,0,0][stage]
 const to=gifting?[0,2,1][stage]:[0,0,3,2,2,5,5,4][stage]
 const paid=!gifting&&stage>=6
 const motion=gifting?(stage===1?'move':stage===2?'redeem':'issue'):['issue','spend','move','redeem','check','move','pay','redeem'][stage]
 const rects=[[36,169,'Original holder',from+' days'],[512,169,'Recipient',to+' days'],[36,35,'Issuing merchant','Workspace'],[512,35,'Merchant rules',gifting?'Gift only':'Expiry carried'],[36,345,'Seller receives',paid?release.settlement.holder+' USDC':'—'],[512,345,'Merchant receives',paid?release.settlement.merchant+' USDC':'—']]
 const routes={
  issue:[[114,93],[114,169],10],spend:[[114,169],[114,93],4],move:[[198,198],[512,198],gifting?2:3],
  redeem:[[588,169],[588,93],1],check:[[588,93],[346,198],1],
  pay:[[588,227],[350,290],1],seller:[[350,312],[114,345],1],merchant:[[350,312],[588,345],1],
 }
 const active=paid&&stage===6?['pay','seller','merchant']:[motion]
 return <svg viewBox="0 0 708 422" className="film-instrument" aria-label="Animated LastDrop credit and payment movements">
  <defs><pattern id="film-dot" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#c4a8db" opacity=".18"/></pattern></defs>
  <rect width="708" height="422" fill="#39234b"/><rect width="708" height="422" fill="url(#film-dot)"/>
  {Object.entries(routes).filter(([r])=>r!=='spend').map(([r,[a,b]])=><path key={r} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={active.includes(r)?'#ffc28d':'#876a9a'} strokeWidth={active.includes(r)?2:1} strokeDasharray={active.includes(r)?undefined:'4 6'}/>)}
  {active.map(route=>{
   const [a,b,count]=routes[route]
   return Array.from({length:count},(_,i)=>{
    const start=(route==='seller'||route==='merchant' ? .42 : 0)+i*.06
    const time=at(t%2.2,start,route==='issue' ? .85 : .92)
    const p=smooth(time)
    const x=a[0]+(b[0]-a[0])*p, y=a[1]+(b[1]-a[1])*p
    return <g key={route+i} opacity={time>0&&time<1?1:0} transform={`translate(${x} ${y})`}>
      {route==='pay'||route==='seller'||route==='merchant'?<circle r="6" fill="#ffc28d"/>:<rect x="-8" y="-6" width="16" height="12" rx="3" fill="#e3caf0"/>}
    </g>
   })
  })}
  {rects.map(([x,y,label,value])=><g key={label} transform={`translate(${x} ${y})`}>
    <rect width="162" height="58" rx="5" fill="#241b2d" stroke="#876a9a"/><text x="11" y="20" fill="#dac6e5" fontSize="12">{label}</text><text x="11" y="43" fill="#fffaf1" fontSize="18" fontWeight="700">{value}</text>
  </g>)}
  <g transform="translate(283 270)"><rect width="140" height="46" rx="5" fill="#241b2d" stroke="#876a9a"/><text x="70" y="18" textAnchor="middle" fill="#dac6e5" fontSize="12">Buyer payment</text><text x="70" y="36" textAnchor="middle" fill="#ffc28d" fontSize="16">{paid?release.settlement.buyer+' USDC':gifting?'No payment':'—'}</text></g>
 </svg>
}
const journey=[
 [0,'Issue ten prepaid days','The provider issues ten usable days.'],
 [4,'Redeem four','Six unused days remain.'],
 [8,'Transfer three','Three stay with the original holder.'],
 [12,'Recipient uses one','Two directly transferred days remain.'],
 [16,'List the last three','The offer names the permitted buyer.'],
 [20,'Buyer accepts','Three days move to the recipient.'],
 [23,'Split the settlement','0.405 USDC to the seller and 0.045 USDC to the merchant.'],
 [29,'Redeem one purchased day','Four days remain at the verified checkpoint.'],
]
function Open({t}){
 return <div className="film-grid opening"><Copy heading={pitch}><p>Move eligible prepaid credits to another customer. The issuing business’s rules stay attached.</p></Copy><div className="film-flow"><Badge>Verified coworking replay</Badge><Instrument stage={2} t={t}/><div className="film-strip"><span>6 unused days</span><span>3 days moving</span><span>Original terms stay attached</span></div></div></div>
}
function Research({t}){
 const phase=t<5?0:t<17.5?1:2
 return <div className="film-grid research"><Copy heading={['When plans change, value expires.','Unused prepaid value adds up.','Expiry terms apply to real packages.'][phase]}>
  {phase===0?<p>A prepaid service credit represents access to a service. Time can run out before the customer needs the rest.</p>:phase===1?<p>Bankrate’s September 2024 U.S. survey covered outstanding gift cards, vouchers and store credits.</p>:<p>alt.f’s public On-The-Go terms say unused credits lapse at plan expiry, cannot roll forward and cannot be transferred to another company.</p>}
 </Copy>
 <div className="research-board" key={phase}>{phase===0?<>
  <div className="instrument-list">{['Coworking day bundles','Software usage packages','Other prepaid services'].map((name,i)=><div key={name}><span>{name}</span><small>{i===0?'Verified implementation':'Illustrative opportunity'}</small></div>)}</div>
  <div className="expiry-meter"><i style={{width:Math.max(0,100-t*19)+'%'}}/></div><p>{t<5?'Unused units approach expiry':'Unused units become unavailable'}</p>
 </>:phase===1?<><strong className="metric-jumbo">$27 billion</strong><p>Estimated outstanding unused balances</p><div className="stat-rule"/><strong className="metric-large">43%</strong><p>of U.S. adults reported at least one unused balance</p><small>Bankrate survey, September 23, 2024</small></>:<><div className="source-title">alt.f Coworking</div><div className="source-rule">Fixed validity <strong>Expires at plan end</strong></div><div className="source-rule">Unused credits <strong>No rollover</strong></div><div className="source-rule">Company transfer <strong>Restricted</strong></div><small>Public merchant terms. Independent policy example.</small></>}</div>
 </div>
}
function Solution({t}){
 return <div className="film-grid"><Copy heading="A new holder. The same merchant rules."><p>Participating issuers decide which credits can move. The recipient inherits the original expiry and conditions.</p><ol className="film-steps"><li>Issue an eligible package</li><li>Use what you need</li><li>Gift or resell the remainder</li></ol></Copy>
 <div className="right-stack">{t<9?<Clip asset="home" trim={32}>Actual LastDrop homepage · mainnet-connected review build</Clip>:<Picture asset="customer">Customer workspace · historical preview</Picture>}<div className="film-strip"><span>Issuer authorization</span><span>Original expiry</span><span>Transfer eligibility</span></div></div></div>
}
function Journey({t}){
 const index=journey.findLastIndex(([start])=>t>=start)
 const [start,title,description]=journey[index]
 return <div className="journey-body"><div className="scene-head"><Badge>Controlled mainnet replay</Badge><h1>{title}</h1><p>{description}</p></div>
 <div className="journey-grid">
  <div className="film-flow"><Instrument stage={index} t={t-start}/></div>
  {t<23?<Clip asset="walkthrough" trim={0}>Actual interactive resale walkthrough</Clip>:t<29?<div className="settlement-card"><small>Exact native USDC settlement</small><strong className="metric-large">0.45 USDC</strong><div className="distribution"><i/><i/></div><dl><div><dt>Seller · 90%</dt><dd>{release.settlement.holder} USDC</dd></div><div><dt>Merchant · 10%</dt><dd>{release.settlement.merchant} USDC</dd></div></dl><p>Recipient balance immediately after sale · 5 days</p></div>:<Picture asset="receipt" fit="contain">LastDrop receipt · verified sale {short(sale.hash)} · block {sale.block}</Picture>}
 </div><div className="scene-progress">{journey.map((row,i)=><i key={row[0]} className={i<=index?'done':''}/>)}</div>
 </div>
}
function Protection({t}){
 const phase=t<8?0:t<13?1:2
 const stage=t<2?0:t<5?1:2
 return <div className="film-grid">
  {phase===0?<><Copy heading="Give someone two days."><p>Five issued. Two gifted. Three retained. The recipient uses one and retains one, with the original expiry and merchant conditions.</p><small>Gift receipt {short(gift.hash)} · no resale payment</small></Copy>{t<5.5?<Instrument stage={stage} t={t} gifting/>:<Picture asset="gift">Actual gifting walkthrough · three days retained, recipient redemption follows</Picture>}</>:
   <><Copy heading={phase===1?'The merchant sets the boundaries.':'Overdraw rejected.'}>{phase===1?<p>Transferability, balance, per-transfer cap, allowance, buyer restrictions, resale permission, expiry and merchant fee.</p>:<><div className="policy-list">{release.policyChecks.map(check=><span key={check.label}>{check.label==='Transfer budget exhausted'?'Exhausted transfer allowance':check.label==='Transfer cap'?'Transfer quantity cap':check.label}</span>)}</div><small>Six mainnet read-only rejections. Expiry denial verified on a fork. The interactive replay sends no transactions.</small></>}</Copy><Picture asset={phase===1?'merchant':'policy'}>{phase===1?'Actual merchant workspace':'Policy replay · four requested from a three-day balance'}</Picture></>}
 </div>
}
function Architecture({t}){
 const steps=['Customer and merchant apps','LastDrop ledger','Policy adapter','TapeOut processor','Circuit 24 · 495 gates']
 const p=smooth((t%7)/7)
 return <div className="architecture"><div className="scene-head"><Badge>X Layer mainnet · chain 196</Badge><h1>Ownership and settlement. Policy before transfer.</h1></div>
 <div className="architecture-path">{steps.map((step,i)=><div className={i<=Math.floor(p*5)?'architecture-node reached':'architecture-node'} key={step}><small>{String(i+1).padStart(2,'0')}</small>{step}</div>)}<span style={{left:(4+p*92)+'%'}}/></div>
 <div className="architecture-body">
  <div><h2>{t>=8?'TapeOut authorizes the move':'Solidity applies the ledger rules'}</h2><p>{t>=8?'Checks eligibility, requested units, available balance, per-transfer cap and transfer allowance. The deployed adapter requires circuit approval.':'Enforces ownership, expiry, buyer eligibility, redemption and native USDC settlement. X Layer records issuance, transfers, redemptions and inspectable receipts.'}</p><div className="film-strip"><span>Allow · 0x01</span><span>Deny · 0x00</span><span>Registered circuit 24</span></div><small>Ledger {short(release.ledger)} · Adapter {short(release.adapter)}<br/>Processor {short(release.processor)} · Native USDC {short(release.settlement.token)}</small></div>
  <Picture asset="proof">Deployed integration · actual proof page</Picture>
 </div>
 </div>
}
const rows=release.receipts.map((r,i)=>({...r,group:i<3?'Infrastructure':'Customer journey'}))
function Proof({t}){
 const phase=t<11?0:1
 const index=Math.floor(t*1.5)%rows.length
 return <div className="film-grid">
  <Copy heading={phase===0?'22 successful mainnet transactions.':'Start with participating workspaces.'}>{phase===0?<>
   <div className="film-tallies"><div><strong>{Math.round(at(t,0,2)*22)}</strong><small>successful transactions</small></div><div><strong>19 / 3</strong><small>customer journey / infrastructure</small></div><div><strong>15 / 7</strong><small>issued / redeemed</small></div><div><strong>5 / 3</strong><small>direct transfers / resold</small></div></div>
   <p>0.45 USDC settled · 0.405 to seller · 0.045 to merchant</p><small>Circuit 24 · 495 gates · deployment {release.deploymentBlock}<br/>Final journey block 77800872 · {release.cumulativeOkb} OKB total</small>
  </>:<><p>Customers recover eligible value. Operators preserve control, offer more flexible packages and can collect configured resale fees.</p><div className="commercial"><div><strong>Acquire</strong>Direct outreach, coworking communities, operator associations and small pilots.</div><div><strong>Retain</strong>Repeat purchases, transfer, gift, resale, redemption and entitlement management.</div><div><strong>Proposed revenue</strong>Merchant subscriptions and platform transaction fees. The demonstrated fee went to the merchant.</div></div></>}</Copy>
  {phase===0?<div className="proof-stream"><Badge>Historical · controlled wallets</Badge><Picture asset={t<6?'activity':'cases'}>{t<6?'Verified mainnet ledger · chronological receipt history':'Actual verified cases · original package rules and expiry'}</Picture><div className="receipt-stream">{Array.from({length:4},(_,i)=>rows[(index+i)%rows.length]).map(row=><div key={row.hash}><span>{row.name.replaceAll('-',' ')}</span><small>{row.group} · {row.block}</small><strong>{short(row.hash)}</strong></div>)}</div></div>:<Picture asset="merchant">Merchant workspace · initial coworking operator use case</Picture>}
 </div>
}
function Close(){return <div className="film-grid closing"><Copy heading={tagline}><p>Visit LastDrop. Try the interactive demo and explore the verified transactions.</p><div className="ending-links"><strong>lastdrop-eosin.vercel.app</strong><span>github.com/julianahonour/lastdrop</span></div><Badge>X Layer + TapeOut circuit 24</Badge></Copy><Picture asset="public">Public deployment · redesigned product shown throughout this film</Picture></div>}
const scenes=[
 [0,5,'Prepaid service credits','Product explainer',Open],
 [5,25,'Problem and evidence','Independent research',Research],
 [25,42,'The LastDrop solution','Issuer-authorized portability',Solution],
 [42,75,'Recovery journey','Verified controlled transaction replay',Journey],
 [75,95,'Gifting and merchant protection','Verified cases and read-only checks',Protection],
 [95,118,'X Layer and TapeOut','Deployed architecture',Architecture],
 [118,140,'Mainnet proof and commercial model','Controlled verification activity',Proof],
 [140,150,'Explore LastDrop','Public product and proof',Close],
]
export function Film({includeAudio=true,includeCaptions=true}){
 const frame=useCurrentFrame()
 const time=seconds(frame)
 const sceneIndex=timing.findLastIndex(({start})=>time>=start)
 const {start,end,nominal}=timing[sceneIndex]
 const [,,label,detail,Visual]=scenes[sceneIndex]
 const cue=cues.find(line=>time>=line.start&&time<line.end)
 return <AbsoluteFill className="film">
  <Header section={label} detail={detail}/>
  <main key={start} style={{opacity:interpolate(frame-start*fps,[0,8],[.88,1],{extrapolateRight:'clamp'})}}>
   <Sequence from={start*fps} durationInFrames={(end-start)*fps} layout="none"><Visual t={(time-start)*nominal/(end-start)}/></Sequence>
  </main>
  {includeAudio&&<Audio src={staticFile('narration.wav')}/>}
  <div className="film-captions">{includeCaptions&&cue&&<span>{cue.text}</span>}</div>
  <div className="film-progress" style={{transform:`scaleX(${frame/durationInFrames})`}}/>
 </AbsoluteFill>
}
