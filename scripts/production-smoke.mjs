import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const [base,commit,ledger] = process.argv.slice(2)
if (!base?.startsWith('https://') || !/^[a-f0-9]{40}$/.test(commit || '') || !/^0x[a-fA-F0-9]{40}$/.test(ledger || '')) {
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
  for (const [width,height] of [[1440,900],[390,844]]) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
    const failures = []
    page.on('pageerror',error=>failures.push(error.message))
    for (const [route,title] of [
      ['/','Good days'],['/merchant','Merchant workspace'],['/wallet','My day passes'],['/activity','Live activity'],
      ['/cases','Verified cases'],['/proof','Proof of authorization'],['/redeem','Redeem day passes'],
      ...(process.env.LASTDROP_PASS_ID ? [['/passes/'+process.env.LASTDROP_PASS_ID,'Day pass']] : []),
      ...(process.env.LASTDROP_OFFER_ID ? [['/claim/'+process.env.LASTDROP_OFFER_ID,'Resale offer']] : []),
    ]) {
      const response = await page.goto(new URL(route,base).href)
      assert.ok(response?.ok(),route)
      await page.getByRole('heading',{level:1,name:new RegExp(title,'i')}).waitFor()
      if (route==='/activity') {
        await page.getByRole('heading',{name:'Recent receipts'}).waitFor()
        assert.equal(await page.getByRole('alert').count(),0,'Activity RPC error')
      }
      if (route==='/proof') await page.getByText('Production adapter',{exact:true}).waitFor()
      if (route==='/cases') {
        await page.getByRole('heading',{name:'Recover unused prepaid value'}).waitFor()
        if (process.env.LASTDROP_REQUIRE_CASES === '1') await page.getByText(/Confirmed X Layer activity/).first().waitFor()
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),route+' layout overflow')
    }
    assert.deepEqual(failures,[])
    await page.close()
  }
} finally { await browser.close() }
console.log('Production navigation, commit, ledger and public read checks passed.')
