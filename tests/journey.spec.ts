import { expect, test, type Page } from '@playwright/test'

const rpc = 'http://127.0.0.1:18545'

async function accounts(): Promise<string[]> {
  const response = await fetch(rpc, {method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',method:'eth_accounts',params:[],id:1})})
  return (await response.json()).result
}

async function useWallet(page:Page, account:string) {
  await page.addInitScript(({account,rpc}) => {
    Object.defineProperty(window,'ethereum',{value:{
      on() {}, removeListener() {},
      async request({method,params=[]}:{method:string;params:unknown[]}) {
        if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [account]
        const response=await fetch(rpc,{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({jsonrpc:'2.0',method,params,id:1})})
        const result=await response.json()
        if (result.error) throw Object.assign(Error(result.error.message),{code:result.error.code})
        return result.result
      },
    }})
  },{account,rpc})
}

function localDate(offsetDays:number) {
  return new Date(Date.now()+offsetDays*86400000).toISOString().slice(0,16)
}

test('local merchant, customer and recipient complete the 3-of-6 journey',async ({browser})=>{
  const [merchant,seller,buyer]=await accounts()
  const operator=await browser.newPage({timezoneId:'UTC'})
  const holder=await browser.newPage({timezoneId:'UTC'})
  const recipient=await browser.newPage({timezoneId:'UTC'})
  await Promise.all([useWallet(operator,merchant),useWallet(holder,seller),useWallet(recipient,buyer)])
  await operator.goto('/merchant')
  await operator.getByLabel('Public merchant name').fill('Desk House')
  await operator.getByRole('button',{name:'Register merchant'}).click()
  await expect(operator.getByText('Signed in as')).toBeVisible()
  await operator.getByLabel('Public service name').fill('Desk day')
  await operator.getByRole('button',{name:'Define service'}).click()
  await expect(operator.getByText('Service #1 created.')).toBeVisible()
  await operator.getByLabel('Service ID').fill('1')
  await operator.getByLabel('Original expiry').fill(localDate(10))
  await operator.getByRole('button',{name:'Create package'}).click()
  await expect(operator.getByText('Package #1 created.')).toBeVisible()
  await operator.getByLabel('Package ID',{exact:true}).fill('1')
  await operator.getByLabel('Customer wallet').fill(seller)
  await operator.getByRole('button',{name:'Issue package'}).click()
  await expect(operator.getByRole('link',{name:'Open confirmed record'})).toHaveAttribute('href','/passes/1')
  await holder.goto('/wallet')
  await holder.getByRole('link',{name:'View pass #1'}).click()
  await holder.getByRole('spinbutton',{name:'Days to redeem'}).fill('4')
  await holder.getByRole('button',{name:'Request redemption'}).click()
  await expect(holder.getByRole('link',{name:'Open confirmed record'})).toHaveAttribute('href','/redeem?request=1')
  await operator.goto('/redeem?request=1')
  await operator.getByRole('button',{name:'Confirm redemption'}).click()
  await expect(operator.getByText('Transaction confirmed.')).toBeVisible()
  await holder.reload()
  await expect(holder.getByRole('img',{name:'4 used or moved, 5 retained, 1 selected'})).toBeVisible()
  await holder.getByRole('slider',{name:'Days to transfer'}).focus()
  await holder.keyboard.press('ArrowRight')
  await holder.keyboard.press('ArrowRight')
  await expect(holder.getByText('You keep 3. The recipient gets 3.')).toBeVisible()
  await holder.getByLabel('Recipient wallet').fill(buyer)
  await holder.getByRole('button',{name:'Transfer days'}).click()
  await expect(holder.getByRole('link',{name:'Open confirmed record'})).toHaveAttribute('href','/passes/2')
  await expect(holder.getByRole('img',{name:'7 used or moved, 0 retained, 3 selected'})).toBeVisible()
  await recipient.goto('/passes/2')
  await expect(recipient.getByText('Root #1, split from #1')).toBeVisible()
  await recipient.getByRole('spinbutton',{name:'Days to redeem'}).fill('1')
  await recipient.getByRole('button',{name:'Request redemption'}).click()
  await expect(recipient.getByRole('link',{name:'Open confirmed record'})).toHaveAttribute('href','/redeem?request=2')
  await operator.goto('/redeem?request=2')
  await operator.getByRole('button',{name:'Confirm redemption'}).click()
  await expect(operator.getByText('Transaction confirmed.')).toBeVisible()
  await recipient.reload()
  await expect(recipient.locator('.balance strong')).toHaveText('2')
  await operator.goto('/activity')
  await expect(operator.getByRole('listitem').filter({hasText:'Days transferred'})).toHaveCount(1)
  await expect(operator.getByRole('listitem').filter({hasText:'Days redeemed'})).toHaveCount(2)
  await expect(operator.locator('.protocol-totals dl div').filter({hasText:'Days outstanding'})).toContainText('5')
  await expect(operator.locator('.evidence-list time').first()).toContainText('UTC')
  for (const [label,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]] as const) {
    await operator.setViewportSize({width,height})
    expect(await operator.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await operator.screenshot({path:`evidence/visual/activity-${label}.png`,fullPage:true})
  }
})

for (const [label,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]] as const) {
  test(`public experience is usable on ${label}`, async({page})=>{
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('/')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(page.getByRole('heading',{name:'Stop losing money on services you have already paid for but cannot use.'})).toBeVisible()
    await page.locator('main').focus()
    await page.screenshot({path:`/tmp/lastdrop-browser-${label}.png`})
    await page.getByRole('link',{name:'Try LastDrop'}).click()
    await page.getByRole('button',{name:'Start demo'}).click()
    for(const name of ['Use four days','Transfer three days','Redeem one transferred day','List the remaining days','Review buyer checkout','Replay purchase']) {
      await page.getByRole('button',{name,exact:true}).click()
    }
    await expect(page.getByRole('heading',{name:'Purchase confirmed in the original run'})).toBeVisible()
    await expect(page.getByRole('img',{name:'5 of 6 days available'})).toBeVisible()
    await expect(page.locator('.demo-body .payment-split')).toContainText('0.405 USDC')
    await expect(page.getByRole('link',{name:'Open verified receipt'})).toHaveAttribute('href',/oklink.*0x/)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(await page.locator('html').evaluate(element=>getComputedStyle(element).scrollBehavior)).toBe('auto')
    await page.getByRole('link',{name:'Proof',exact:true}).click()
    await expect(page.getByRole('heading',{name:'Public X Layer read'})).toBeVisible()
    await page.getByRole('link',{name:'Cases',exact:true}).click()
    await expect(page.getByText('X Layer fork rehearsal · no mainnet case published')).toHaveCount(3)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({path:`/tmp/lastdrop-browser-cases-${label}.png`,fullPage:true})
  })
}

test('restricted buyer can accept a fixed-price sale and receive the original pass policy',async ({browser})=>{
  const [, , , merchant, seller, buyer]=await accounts()
  const operator=await browser.newPage({timezoneId:'UTC'})
  const holder=await browser.newPage({timezoneId:'UTC'})
  const recipient=await browser.newPage({timezoneId:'UTC'})
  await Promise.all([useWallet(operator,merchant),useWallet(holder,seller),useWallet(recipient,buyer)])
  await operator.goto('/merchant')
  await operator.getByLabel('Public merchant name').fill('Sale rehearsal operator')
  await operator.getByRole('button',{name:'Register merchant'}).click()
  await operator.getByLabel('Public service name').fill('Resale day')
  await operator.getByRole('button',{name:'Define service'}).click()
  const serviceStatus=operator.getByText(/Service #\d+ created/)
  await expect(serviceStatus).toBeVisible()
  const serviceId=(await serviceStatus.innerText()).match(/#(\d+)/)![1]
  await operator.getByLabel('Service ID').fill(serviceId)
  await operator.getByLabel('Original expiry').fill(localDate(14))
  await operator.getByLabel('Merchant fee in basis points').fill('1000')
  await operator.getByLabel('Allow resale').check()
  await operator.getByRole('button',{name:'Create package'}).click()
  const packageStatus=operator.getByText(/Package #\d+ created/)
  await expect(packageStatus).toBeVisible()
  const packageId=(await packageStatus.innerText()).match(/#(\d+)/)![1]
  await operator.getByLabel('Package ID',{exact:true}).fill(packageId)
  await operator.getByLabel('Customer wallet').fill(seller)
  await operator.getByRole('button',{name:'Issue package'}).click()
  await expect(operator.getByRole('link',{name:'Open confirmed record'})).toBeVisible()
  const pass=await operator.getByRole('link',{name:'Open confirmed record'}).getAttribute('href')
  await holder.goto(pass!)
  await holder.getByLabel('Days to sell').fill('6')
  await holder.getByLabel('Total price').fill('0.45')
  await expect(holder.getByLabel('Offer settlement preview')).toContainText('0.405 USDC')
  await holder.getByLabel('Offer deadline').fill(localDate(1))
  await holder.getByLabel('Restricted buyer wallet').fill(buyer)
  await holder.getByRole('button',{name:'Create resale offer'}).click()
  const offerLink=holder.getByRole('link',{name:'Open confirmed record'})
  await expect(offerLink).toBeVisible()
  const offer=await offerLink.getAttribute('href')
  await recipient.goto(offer!)
  await expect(recipient.getByText('0.045 test USDC')).toBeVisible()
  await expect(recipient.getByText('0.405 test USDC')).toBeVisible()
  await recipient.getByRole('button',{name:'Approve and buy'}).click()
  await recipient.getByRole('link',{name:'Open confirmed record'}).click()
  await expect(recipient.locator('.balance strong')).toHaveText('6')
  await expect(recipient.getByText('Package #'+packageId,{exact:true})).toBeVisible()
  await recipient.goto(offer!)
  await expect(recipient.getByRole('button',{name:'Approve and buy'})).toBeDisabled()
  await operator.goto('/activity')
  await expect(operator.getByRole('heading',{name:'Resale settled'})).toHaveCount(1)
  await expect(operator.getByText(/Buyer paid 0.45 test USDC/)).toContainText('merchant received 0.045')
  await expect(operator.locator('.protocol-totals dl div').filter({hasText:'Days issued'})).toContainText('20')
  await expect(operator.locator('.protocol-totals dl div').filter({hasText:'Days gifted'})).toContainText('3')
  await expect(operator.locator('.protocol-totals dl div').filter({hasText:'Days resold'})).toContainText('6')
  for (const [label,width,height] of [['desktop',1440,900],['laptop',1280,800],['tablet',768,1024],['mobile',390,844]] as const) {
    await operator.setViewportSize({width,height})
    expect(await operator.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await operator.screenshot({path:`evidence/visual/activity-${label}.png`,fullPage:true})
  }
})
