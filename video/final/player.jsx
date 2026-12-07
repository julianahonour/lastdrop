import React,{useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Player} from '@remotion/player'
import {Film,durationInFrames,fps} from './film'
import timing from './timing.json'
function Capture(){
 const player=useRef(null)
 useEffect(()=>{
  window.film={
   duration:durationInFrames/fps, timing,
   seek:seconds=>player.current.seekTo(Math.min(durationInFrames-1,Math.round(seconds*fps))),
   frame:()=>player.current.getCurrentFrame(),
   play:()=>{document.body.classList.add('visible');player.current.play()},
   show:()=>document.body.classList.add('visible'),
   hide:()=>document.body.classList.remove('visible'),
  }
 },[])
 return <Player ref={player} component={Film} inputProps={{includeAudio:false,includeCaptions:new URLSearchParams(location.search).get('captions')!=='off'}} durationInFrames={durationInFrames} compositionWidth={1920} compositionHeight={1080} fps={fps} style={{width:'100vw',height:'100vh'}} acknowledgeRemotionLicense showPosterWhenUnplayed={false}/>
}
createRoot(document.getElementById('root')).render(<Capture/>)
