import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const base=process.argv[2]
const out=process.argv[3]
assert(base)
const browser=await chromium.launch()
try {
 for(const [label,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  assert((await page.goto(base)).ok())
  await page.getByRole('heading',{name:'Stop losing money on services you have already paid for but cannot use.'}).waitFor()
  await page.getByRole('link',{name:'Watch demo',exact:true}).click()
  const player=page.getByLabel('Narrated LastDrop product demonstration')
  await player.waitFor()
  await page.waitForFunction(()=>document.querySelector('video')?.readyState>=1)
  const meta=await player.evaluate(node=>({width:node.videoWidth,duration:node.duration,controls:node.controls,paused:node.paused,autoplay:node.autoplay,inline:node.playsInline,tracks:node.textTracks.length}))
  assert(meta.paused&&meta.controls&&!meta.autoplay&&meta.inline&&meta.tracks===1)
  assert(meta.width===1600&&Math.abs(meta.duration-153)<.2)
  await player.focus()
  assert(await player.evaluate(node=>document.activeElement===node))
  await player.evaluate(async node=>{node.volume=.5;node.currentTime=66;await node.play()})
  await page.waitForFunction(()=>document.querySelector('video')?.currentTime>66.2)
  await player.evaluate(node=>node.pause())
  assert(await player.evaluate(node=>node.paused&&node.volume===.5))
  const captions=await page.request.get(base+'/demo-captions.vtt')
  assert(captions.ok()&&(await captions.text()).startsWith('WEBVTT'))
  assert((await page.request.get(base+'/demo-poster.webp')).ok())
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(out&&(label==='desktop'||label==='mobile')){
   await player.scrollIntoViewIfNeeded()
   await page.screenshot({path:out+'/'+label+'-player.png'})
  }
  assert((await page.goto(base+'/demo')).ok())
  await page.getByRole('button',{name:'Start demo',exact:true}).click()
  await page.getByRole('button',{name:'Use four days',exact:true}).waitFor()
  assert.equal(await page.locator('video').count(),0)
  assert.deepEqual(errors,[])
  console.log(label+' '+width+'px: metadata, controls, focus, captions, seek, play/pause and separate interactive demo passed')
  await page.close()
 }
}finally{await browser.close()}
