import React from 'react'
import {Composition,registerRoot} from 'remotion'
import {Film,durationInFrames,fps} from './film'
registerRoot(()=> <Composition id="LastDrop-Final-Demonstration" component={Film} width={1920} height={1080} fps={fps} durationInFrames={durationInFrames}/>)
