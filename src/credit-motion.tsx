import {useEffect,useId,useState} from 'react'
import release from '../evidence/tapeout/mainnet-release.json'

export const saleReceipt='https://www.oklink.com/x-layer/evm/tx/'+release.receipts.find(row=>row.name==='accept')!.hash
const settlement=release.settlement
const frames=[
 ['Issued','Ten prepaid days enter the customer’s balance.',10,0],
 ['Redeemed','Four days used. Six remain before expiry.',6,0],
 ['Gifted','Three days move to the recipient.',3,3],
 ['Listed','The recipient uses one day. The holder lists their last three.',3,2],
 ['Policy checked','The named buyer and transfer rules are checked.',3,2],
 ['Transferred','Three more days move to the buyer.',0,5],
 ['Settled','The buyer pays and the proceeds split automatically.',0,5],
 ['Confirmed','The transferred days retain their original terms.',0,5],
] as const
const paths={
 issue:'M96 114 C96 152 96 166 96 194', use:'M96 194 C96 151 96 143 96 114',
 move:'M166 226 C218 226 254 226 307 226', pay:'M375 258 C375 292 351 303 287 303',
 policy:'M375 114 C375 166 260 166 236 226', seller:'M187 303 C138 303 96 312 96 348', merchant:'M287 303 C341 303 375 317 375 348',
}
type Route=keyof typeof paths
function Track({route,active,tone,paused,count=1}:{route:Route;active:boolean;tone:'credit'|'money';paused:boolean;count?:number}){
 return <g>
  <path d={paths[route]} className={active?'motion-track active':'motion-track'}/>
  {active&&Array.from({length:count},(_,i)=><g key={i} className={'travel '+tone} style={{offsetPath:`path('${paths[route]}')`,animationDelay:`${i*65+(route==='seller'||route==='merchant'?800:0)}ms`,animationPlayState:paused?'paused':'running'}}>
   {tone==='credit'?<rect x="-6" y="-5" width="12" height="10" rx="2"/>:<circle r="5"/>}
  </g>)}
 </g>
}
function Node({x,y,label,value,detail}:{x:number;y:number;label:string;value:string;detail?:string}){
 return <g transform={`translate(${x} ${y})`} className="map-node">
  <rect width="140" height="64" rx="7"/><text x="12" y="21" className="map-kicker">{label}</text><text x="12" y="43" className="map-value">{value}</text>
  {detail&&<text x="12" y="56" className="map-detail">{detail}</text>}
 </g>
}
export function CreditMap({stage,paused=false,gift=false}:{stage:number;paused?:boolean;gift?:boolean}){
 const gridId=useId()
 const display=frames[stage]
 const from=gift?[5,3,3][stage]:display[2]
 const to=gift?[0,2,1][stage]:display[3]
 const payment=!gift&&stage>=6
 return <svg className="credit-map" viewBox="0 0 472 424" role="img" aria-label={`${from} days with original holder, ${to} days with recipient.${payment?' Buyer paid 0.45 USDC, seller received 0.405 and merchant received 0.045.':''}`}>
  <defs><pattern id={gridId} width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" className="map-dot"/></pattern></defs>
  <rect width="472" height="424" fill={`url(#${gridId})`}/>
  <Track route={stage===1?'use':'issue'} active={!gift&&stage<2} tone="credit" paused={paused} count={stage===0?10:4} key={'issue'+stage}/>
  <Track route="policy" active={!gift&&stage===4} tone="credit" paused={paused} key={'policy'+stage}/>
  <Track route="move" active={gift?stage===1:stage===2||stage===5||stage===6} tone="credit" paused={paused} count={gift?2:3} key={'move'+stage}/>
  {(['pay','seller','merchant'] as const).map(route=><Track route={route} active={payment&&stage===6} tone="money" paused={paused} key={route+stage}/>)}
  <Node x={26} y={50} label="Service provider" value="Workspace" detail="Original expiry · Dec 9 UTC"/>
  <Node x={307} y={50} label="Transfer policy" value={!gift&&stage>=4?'Rules checked':'Rules attached'} detail={gift?'Up to 2 days per gift':'Balance and transfer limits'}/>
  <Node x={26} y={194} label="Original holder" value={from+' days'}/>
  <Node x={307} y={194} label="Recipient" value={to+' days'}/>
  <g className="map-settlement"><rect x="187" y="280" width="100" height="46" rx="6"/><text x="237" y="298">Buyer pays</text><text x="237" y="315">{payment?settlement.buyer+' USDC':'—'}</text></g>
  <Node x={26} y={348} label="Seller receives" value={payment?settlement.holder+' USDC':'—'}/>
  <Node x={307} y={348} label="Merchant receives" value={payment?settlement.merchant+' USDC':'—'}/>
 </svg>
}
export function CreditReplay(){
 const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [stage,setStage]=useState(reduced?7:0)
 const [paused,setPaused]=useState(reduced)
 const [cycle,setCycle]=useState(0)
 useEffect(()=>{
  if(paused||stage===7)return
  const timer=setTimeout(()=>setStage(stage+1),stage===6?2300:1950)
  return ()=>clearTimeout(timer)
 },[stage,paused,cycle])
 return <figure className="replay-console">
  <figcaption><span>Verified X Layer replay</span><span>10 coworking days</span></figcaption>
  <CreditMap key={cycle} stage={stage} paused={paused}/>
  <div className="replay-status"><div><strong>{frames[stage][0]}</strong><p>{frames[stage][1]}</p></div><a href={saleReceipt}>Sale receipt</a></div>
  <div className="replay-controls"><div className="replay-steps" role="group" aria-label="Replay stages">{frames.map(([name],i)=><button key={name} type="button" aria-label={name} aria-current={stage===i?'step':undefined} onClick={()=>{setPaused(true);setStage(i)}}/>)}</div>
  {stage!==7&&<button type="button" onClick={()=>setPaused(!paused)}>{paused?'Play':'Pause'}</button>}<button type="button" onClick={()=>{setStage(0);setPaused(reduced);setCycle(cycle+1)}}>Replay</button></div>
 </figure>
}
