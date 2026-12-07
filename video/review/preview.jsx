import React from 'react'
import {AbsoluteFill,Audio,Composition,OffthreadVideo,Sequence,registerRoot,staticFile} from 'remotion'

const captions=[
 [0,143,"Stop losing money on services you’ve already paid for but cannot use."],
 [151,258,"LastDrop makes eligible prepaid service credits portable."],
 [258,391,"Use what you need, then gift or resell the rest."],
]
function Review(){
 return <AbsoluteFill style={{background:'#fffaf1',fontFamily:'Arial,sans-serif'}}>
  <OffthreadVideo src={staticFile('replay.webm')} trimBefore={20} muted style={{width:'100%',height:'100%',objectFit:'contain'}}/>
  <Audio src={staticFile('narration.wav')}/>
  {captions.map(([start,end,text])=><Sequence key={start} from={start} durationInFrames={end-start} layout="none">
   <div style={{position:'absolute',left:100,right:100,bottom:22,textAlign:'center'}}>
    <span style={{display:'inline-block',padding:'12px 20px',background:'#241b2d',color:'#fffaf1',fontSize:34,fontWeight:650,borderRadius:5}}>{text}</span>
   </div>
  </Sequence>)}
 </AbsoluteFill>
}
registerRoot(()=> <Composition id="LastDrop-Creative-Review" component={Review} width={1920} height={1080} fps={30} durationInFrames={402}/>)
