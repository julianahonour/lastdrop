import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const [base,commit,ledger] = process.argv.slice(2)
if (!(base?.startsWith('https://') || /^http:\/\/127\.0\.0\.1:[0-9]+$/.test(base || '')) || !/^[a-f0-9]{40}$/.test(commit || '') || !/^0x[a-fA-F0-9]{40}$/.test(ledger || '')) {
  throw Error('Usage: node scripts/production-smoke.mjs HTTPS_URL GIT_COMMIT LEDGER_ADDRESS')
}
const artifact = await fetch(new URL('/build-info.json',base),{cache:'no-store'})
assert.ok(artifact.ok)
const metadata = await artifact.json()
assert.equal(metadata.commit,commit)
assert.equal(metadata.ledger.toLowerCase(),ledger.toLowerCase())
assert.equal(metadata.chainId,196)
const browser = await chromium.launch()
try {
  for (const [width,height] of [[1440,900],[1280,800],[768,1024],[390,844]]) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
    page.setDefaultTimeout(30_000)
    const failures = []
    page.on('pageerror',error=>failures.push(error.message))
    for (const [route,title] of [
      ['/','Stop losing money'],['/demo','Try the interactive demo'],['/merchant','Merchant workspace'],['/wallet','My day passes'],['/activity','Live activity'],
      ['/cases','Verified cases'],['/proof','Proof of authorization'],['/redeem','Redeem day passes'],
      ...(process.env.LASTDROP_PASS_ID ? [['/passes/'+process.env.LASTDROP_PASS_ID,'Day pass']] : []),
      ...(process.env.LASTDROP_OFFER_ID ? [['/claim/'+process.env.LASTDROP_OFFER_ID,'Resale offer']] : []),
    ]) {
      const response = await page.goto(new URL(route,base).href)
      assert.ok(response?.ok(),route)
      await page.getByRole('heading',{level:1,name:new RegExp(title,'i')}).waitFor()
      if(route==='/demo') {
        await page.getByRole('button',{name:'Start demo'}).click()
        for(const name of ['Use four days','Transfer three days','Redeem one transferred day','List the remaining days','Review buyer checkout','Replay purchase','Review final ownership','Finish replay']){
          await page.getByRole('button',{name,exact:true}).click()
          if(name==='Replay purchase') await page.getByRole('img',{name:'5 of 6 days available'}).waitFor()
        }
        await page.getByRole('link',{name:'Open full verified case'}).waitFor()
        await page.getByRole('button',{name:'Test merchant protections'}).click()
        await page.getByRole('button',{name:'Start demo'}).click()
        await page.getByRole('button',{name:'Transfer zero days'}).click()
        await page.getByText('Request rejected',{exact:true}).waitFor()
      }
      if (route==='/activity') {
        await page.getByRole('heading',{name:'Recent receipts'}).waitFor()
        assert.equal(await page.getByRole('alert').count(),0,'Activity RPC error')
        if(process.env.LASTDROP_REQUIRE_CASES === '1') {
          await page.getByRole('link',{name:'Controlled release receipts'}).click()
          await page.getByRole('heading',{name:'Resale settled'}).waitFor()
          await page.getByRole('heading',{name:'Merchant registered'}).waitFor()
          await page.getByRole('heading',{name:'Days transferred'}).first().waitFor()
          await page.getByRole('heading',{name:'Controlled release totals'}).waitFor()
          for(const [label,value] of [['Days issued','15'],['Days redeemed','7'],['Days outstanding','8'],['Days gifted','5'],['Days resold','3'],['Resale volume','0.45 USDC'],['Seller proceeds','0.405 USDC'],['Merchant fees','0.045 USDC']]){
            const metric=page.locator('.protocol-totals dl > div').filter({has:page.getByText(label,{exact:true})})
            assert.equal(await metric.locator('dd').textContent(),value)
          }
        }
      }
      if (route==='/proof') await page.getByText('Production adapter',{exact:true}).waitFor()
      if (route==='/cases') {
        await page.getByRole('heading',{name:'Recover unused prepaid value'}).waitFor()
        if (process.env.LASTDROP_REQUIRE_CASES === '1') {
          for(const id of ['recovery','gift','protection']) await page.locator('#'+id).getByText(/Confirmed X Layer activity/).waitFor()
          const settlement = page.locator('#recovery').getByText(/Buyer paid 0\.45 USDC. Seller received 0\.405 and merchant received 0\.045/)
          await settlement.waitFor()
          const receipts=await page.locator('a.receipt-hash').evaluateAll(links=>links.map(link=>link.getAttribute('href')))
          assert.ok(receipts.length>=18)
          assert.ok(receipts.every(url=>/^https:\/\/www\.oklink\.com\/x-layer\/evm\/tx\/0x[a-f0-9]{64}$/i.test(url)))
        }
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),route+' layout overflow')
    }
    assert.deepEqual(failures,[])
    if(process.env.LASTDROP_SCREENSHOTS) {
      for(const route of ['/','/demo','/cases','/activity','/proof']) {
        await page.goto(new URL(route,base).href)
        if(route==='/cases') await page.locator('#protection').getByText(/Confirmed X Layer activity/).waitFor()
        if(route==='/activity') {
          await page.getByRole('link',{name:'Controlled release receipts'}).click()
          await page.getByRole('heading',{name:'Controlled release totals'}).waitFor()
        }
        if(route==='/proof') await page.getByText('Production adapter',{exact:true}).waitFor()
        await page.screenshot({path:process.env.LASTDROP_SCREENSHOTS+'/'+width+(route==='/'?'-home':route.replace('/','-'))+'.png',fullPage:false})
      }
    }
    await page.close()
  }
} finally { await browser.close() }
console.log('Production navigation, commit, ledger and public read checks passed.')
