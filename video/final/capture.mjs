import assert from 'node:assert/strict'
import {mkdirSync,renameSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
const [url,out]=process.argv.slice(2)
assert(url&&out)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch()
const context=await browser.newContext({viewport:{width:1920,height:1080},recordVideo:{dir:out,size:{width:1920,height:1080}}})
const page=await context.newPage()
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
try {
 await page.goto(url)
 await page.waitForFunction(()=>!!window.film)
 const {duration,timing}=await page.evaluate(()=>({duration:window.film.duration,timing:window.film.timing}))
 await page.evaluate(()=>window.film.show())
 for(const [i,scene] of timing.entries()){
  const position=scene.start+(i===3?24:(scene.end-scene.start)*.42)
  await page.evaluate(position=>window.film.seek(position),position)
  await page.waitForTimeout(380)
  await page.screenshot({path:out+'/scene-'+(i+1)+'.png'})
 }
 await context.close()
 const preflight=await page.video().path()
 renameSync(preflight,out+'/frame-check.webm')
 assert.deepEqual(errors,[])
 if(process.env.LASTDROP_STILLS_ONLY!=='1'){
  const session=await browser.newContext({viewport:{width:1920,height:1080},recordVideo:{dir:out,size:{width:1920,height:1080}}})
  const view=await session.newPage()
  view.on('pageerror',error=>errors.push(error.message))
  await view.goto(url+(process.env.LASTDROP_CLEAN_CAPTURE==='1'?'?captions=off':''))
  await view.waitForFunction(()=>!!window.film)
  await view.waitForTimeout(950)
  await view.evaluate(()=>window.film.play())
  await view.waitForFunction(end=>window.film.frame()>=end-2,duration*30,{timeout:(duration+12)*1000})
  await view.waitForTimeout(450)
  await session.close()
  renameSync(await view.video().path(),out+'/film-visual.webm')
  assert.deepEqual(errors,[])
 }
 writeFileSync(out+'/duration.txt',String(duration))
 console.log('All eight motion frames checked. Duration '+duration+' seconds.')
}finally{await browser.close()}
