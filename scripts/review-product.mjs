import assert from 'node:assert/strict'
import {mkdirSync,renameSync} from 'node:fs'
import {chromium} from 'playwright'

const [base,out]=process.argv.slice(2)
assert(base && out)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch()
const screen=async(page,name)=>page.screenshot({path:out+'/'+name+'.png'})
try {
 for(const [name,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]]) {
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
  page.setDefaultTimeout(20_000)
  for(const [route,heading] of [['/','Stop losing money'],['/demo','Try the interactive demo'],['/merchant','Merchant workspace'],['/wallet','My day passes'],['/cases','Verified cases'],['/activity','Live activity'],['/proof','Proof of authorization']]){
   assert((await page.goto(base+route)).ok(),route)
   await page.getByRole('heading',{level:1,name:new RegExp(heading,'i')}).waitFor()
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow on '+route)
   if(route==='/') {
    await page.getByRole('img',{name:/Buyer paid 0.45 USDC/}).waitFor()
    await screen(page,name+'-home')
   }
   if(route==='/demo') {
    await page.getByRole('button',{name:'Start demo'}).click()
    for(const step of ['Use four days','Transfer three days','Redeem one transferred day','List the remaining days','Review buyer checkout','Replay purchase']){
     await page.getByRole('button',{name:step,exact:true}).click()
    }
    await page.getByRole('img',{name:'5 of 6 days available'}).waitFor()
    await page.locator('.demo-transaction').scrollIntoViewIfNeeded()
    await screen(page,name+'-demo')
   }
  }
  await page.close()
  console.log(name+' passed seven review routes')
 }
 for(const [name,record] of [
  ['homepage-scroll',async page=>{
   await page.goto(base)
   await page.getByRole('button',{name:'Replay',exact:true}).waitFor()
   await page.waitForTimeout(16_500)
   const depth=await page.evaluate(()=>document.documentElement.scrollHeight)
   for(let y=620;y<depth+620;y+=620){
    await page.evaluate(y=>scrollTo({top:y,behavior:'smooth'}),y)
    await page.waitForTimeout(410)
   }
  }],
  ['interactive-transactions',async page=>{
   await page.goto(base+'/demo')
   const click=(name)=>page.getByRole('button',{name,exact:true}).click()
   await click('Start demo')
   for(const step of ['Use four days','Transfer three days','Redeem one transferred day','List the remaining days','Review buyer checkout','Replay purchase','Review final ownership']){
    await click(step)
    await page.waitForTimeout(900)
   }
   await click('Gift unused credits')
   await click('Start demo');await click('Gift two days')
   await page.waitForTimeout(1450)
   await click('Redeem one received day')
   await page.waitForTimeout(900)
   await page.goto(base+'/activity?through=77800872')
   await page.getByRole('heading',{name:'Resale settled'}).waitFor({timeout:25_000})
   await page.locator('.protocol-totals').scrollIntoViewIfNeeded()
   await page.waitForTimeout(1200)
   await page.goto(base+'/proof')
   await page.getByText('Production adapter',{exact:true}).waitFor({timeout:25_000})
   await page.waitForTimeout(1200)
  }],
 ]){
  const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:out,size:{width:1440,height:900}}})
  const page=await context.newPage()
  try{await record(page)}finally{
   await context.close()
   renameSync(await page.video().path(),out+'/'+name+'.webm')
  }
 }
}finally{await browser.close()}
