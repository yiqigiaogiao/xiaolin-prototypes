// Run against a local Pages build or pass the deployed repository URL as argv[2].
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const versions=require('./versions.json')
const release=versions.find(v=>v.id==='1.9')
const base=(process.argv[2]||'http://127.0.0.1:8899/').replace(/\/?$/,'/')
const screen=page=>page.frameLocator('iframe[title="交互模拟器"]')
const control=(page,name)=>screen(page).locator('[data-g="'+name+'"]')
const errors=[]

async function open(page,end,id='1.9'){
 await page.goto('about:blank')
 await page.goto(base+end+'/#v'+id,{waitUntil:'domcontentloaded'})
 if(id==='1.9'){
  await control(page,'enable').waitFor()
  await page.locator('#flowTitle[data-version="V1.9"]').waitFor()
 }else if(end==='app'&&id==='1.8'){
  await screen(page).getByText('无内容',{exact:true}).waitFor()
  assert.equal(await page.locator('#dock').isVisible(),false)
 }else{
  await page.locator('#flowTitle[data-version="V'+id+'"]').waitFor()
  assert.equal(await screen(page).locator('.g19').count(),0)
 }
}

async function switches(pages){
 async function check(enabled,away=false){
  for(const page of pages){
   await screen(page).locator('[data-g="enable"][aria-checked="'+enabled+'"]').waitFor()
   if(enabled)await screen(page).locator('[data-g="away"][aria-checked="'+away+'"]').waitFor()
   else await control(page,'away').waitFor({state:'hidden'})
  }
 }
 await check(true)
 const [app,tablet]=pages
 await control(app,'enable').click()
 await check(false)
 await control(tablet,'enable').click()
 await check(true)
 await control(tablet,'away').click()
 await check(true,true)
 await app.reload({waitUntil:'domcontentloaded'})
 await check(true,true)
 await control(app,'away').click()
 await check(true)
}

async function directRoutes(pages){
 for(const [i,page] of pages.entries()){
  await page.bringToFront()
  await page.locator('#chapters button').first().click()
  await page.locator('#flowSteps button').first().click()
  const f=screen(page),label=i?'健康管理':'健康监测'
  await f.locator('[title="'+label+'"],[aria-label="'+label+'"]').first().click()
  await f.locator('.g19Entry').click()
  await control(page,'pressure').click()
  await f.locator('.g19Measure').click()
  await f.locator('.g19[data-view=result]').waitFor()
  await f.locator('.g19Notice .g19Btn').click()
  await f.locator('.g19[data-view=pressure] header button').click()
  await f.locator('.g19[data-view=hub] header button').click()
  await f.locator('.g19Entry').click()
  await control(page,'enable').waitFor()
 }
 const [app,tablet]=pages
 const scenario=(p,label)=>p.locator('#flowActions button').filter({hasText:label}).first().click()
 await scenario(tablet,'模拟体征异常')
 for(const p of pages)await screen(p).locator('.g19[data-view=alert]').getByText('心率 128 次/分',{exact:true}).waitFor()
 await scenario(tablet,'呼吸频率超限')
 await screen(app).getByText('呼吸频率 30 次/分',{exact:true}).waitFor()
 for(const p of pages)await screen(p).locator('.g19Notice .g19Btn').click()
 await scenario(tablet,'语音「小林小林')
 await screen(app).locator('.g19Banner').filter({hasText:'老人开启了外出模式，请留意'}).waitFor()
 await scenario(tablet,'模拟蓝牙重连')
 for(const p of pages){
  await screen(p).getByText('老人手表已连接，关闭外出模式',{exact:true}).waitFor()
  await screen(p).locator('.g19Notice .g19Btn').click()
 }
 await tablet.locator('#chapters button').filter({hasText:'佩戴异常提醒'}).click()
 await control(tablet,'check').click()
 await screen(tablet).getByText(/暂未收到有效体征/).waitFor()
 await scenario(tablet,'快进 5 分钟')
 await screen(tablet).getByText(/已完成两次语音/).waitFor()
 await scenario(tablet,'佩戴及数据恢复')
 await screen(tablet).locator('.g19[data-view=recovered]').waitFor()
 await screen(tablet).locator('.g19Notice .g19Btn').click()
 await scenario(tablet,'连续 1 小时无数据')
 await screen(app).getByText(/电量不足，请确认用户状态/).waitFor()
 await control(tablet,'ignore').click()
 await screen(tablet).getByText(/今日已忽略佩戴提醒/).waitFor()
 await scenario(tablet,'连续 1 小时无数据')
 assert.equal(await control(tablet,'ignore').count(),0)
 await tablet.evaluate(()=>{
  for(const k of Object.keys(localStorage))if(k.startsWith('xl-guard19:'))localStorage.removeItem(k)
 })
 for(const [i,p] of pages.entries())await open(p,i?'tablet':'app')
 console.log('home entries, manual measurement, alerts, reconnection and recovery passed')
}

async function settings(page,end){
 const view=screen(page)
 const times=view.locator('.g19Times input')
 const values=()=>times.evaluateAll(inputs=>inputs.map(input=>input.value))
 await control(page,'pressure').click()
 const pressure=view.locator('.g19[data-view="pressure"] .g19Body')
 await pressure.waitFor()
 assert.match(await pressure.innerText(),/动态血压监测/)
 const toggle=view.locator('.g19Auto')
 assert.equal(await toggle.getAttribute('aria-checked'),'false')
 await toggle.click()
 await times.nth(2).waitFor()
 assert.deepEqual(await values(),['08:00','12:00','18:00'])
 await view.locator('.g19Add').click()
 await times.last().fill('12:00')
 assert.ok(await view.locator('.g19Save').isDisabled())
 await times.last().fill('15:00')
 await view.locator('.g19Save').click()
 await control(page,'pressure').click()
 await times.nth(3).waitFor()
 assert.deepEqual(await values(),['08:00','12:00','15:00','18:00'])
 await view.locator('.g19Times button').nth(2).click()
 await view.locator('.g19Save').click()
 await control(page,'pressure').click()
 await toggle.click()
 await view.locator('.g19Auto[aria-checked="false"]').waitFor()
 await open(page,end)
 await control(page,'sleep').click()
 await view.locator('.g19[data-view="sleep"] .g19Body').waitFor()
 assert.deepEqual(await values(),['22:00','06:00'])
 await times.first().fill('06:00')
 assert.ok(await view.locator('.g19Save').isDisabled())
 await open(page,end)
}

async function inspect(page,end){
 await page.locator('#noteToggle').click()
 const pin=page.locator('.noteLayer .pin:visible').first()
 await pin.click()
 const index=await pin.getAttribute('data-area')
 await page.locator('.noteItem.target[data-area="'+index+'"]').waitFor()
 await page.locator('.noteItem').last().click()
 await page.locator('.noteLayer .pin.target').waitFor()
 assert.equal(await control(page,'enable').getAttribute('aria-checked'),'true')
 await page.locator('#noteToggle').click()
 await page.locator('#openFrameMap').click()
 const map=page.locator('#frameMap[open]')
 await map.waitFor()
 const options=await map.locator('select option').allTextContents()
 for(const name of release.features[end])assert.ok(options.includes(name),'流程图缺少 '+name)
 const node=map.locator('.mapPage[data-scene]').first()
 const scene=await node.getAttribute('data-scene')
 await node.click()
 await map.waitFor({state:'hidden'})
 await page.waitForFunction(name=>decodeURIComponent(location.hash.split('/')[1])===name,scene)
 await open(page,end)
}

async function narration(page){
 // Replace speech output only in this test. Check the actual next-step handlers.
 await page.evaluate(()=>{
  window.testTalk=[]
  speechSynthesis.speak=utterance=>{
   testTalk.push(utterance.text)
   setTimeout(()=>utterance.onend?.(),70)
  }
 })
 await page.locator('#flowSteps button').first().click()
 await page.locator('.historyPM select').selectOption({index:3})
 await page.locator('.historyPM button').first().click()
 await page.waitForFunction(()=>testTalk.length===13&&document.querySelector('.historyPM button').textContent==='开始讲解')
 const lines=await page.evaluate(()=>testTalk)
 assert.match(lines[0],/健康管理|健康监测/)
 assert.match(lines.at(-1),/蓝牙/)
}
async function walkthrough(page,end){
 const seen=new Set(),scenes=new Set()
 const next=page.locator('#flowNext')
 await page.locator('#flowSteps button').first().click()
 await page.waitForFunction(()=>location.hash.endsWith('/0'))
 for(;;){
  await page.waitForFunction(()=>location.hash.startsWith('#v1.9/')&&document.querySelector('#flowSteps [aria-current="step"]'))
  const hash=await page.evaluate(()=>decodeURIComponent(location.hash))
  assert.ok(!seen.has(hash)&&seen.size<100,'步骤循环 '+hash)
  seen.add(hash)
  scenes.add(hash.split('/')[1])
  const bar=await page.locator('#flowBar').evaluate(el=>[el.value,el.max])
  assert.equal(bar[1],await page.locator('#flowSteps button').count())
  assert.equal(bar[0],Number(await page.locator('#flowSteps [aria-current="step"] i').textContent()))
  if(await next.isDisabled()){
   assert.equal(bar[0],bar[1])
   assert.equal((await next.textContent()).trim(),'已完成')
   break
  }
  await next.click()
  await page.waitForFunction(old=>decodeURIComponent(location.hash)!==old,hash)
 }
 assert.deepEqual([...scenes],release.features[end])
 await page.locator('#flowPrev').click()
 await page.waitForFunction(()=>!document.querySelector('#flowNext').disabled)
 console.log(end,scenes.size+' scenes',seen.size+' steps')
}

;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'})
 const context=await browser.newContext({viewport:{width:1536,height:960}})
 context.setDefaultTimeout(base.includes('127.0.0.1')?5500:20000)
 const ends=['app','tablet']
 const pages=await Promise.all(ends.map(()=>context.newPage()))
 for(const page of pages){
  await page.clock.setFixedTime(new Date(2026,11,29,10,25))
  page.on('pageerror',e=>errors.push(page.url()+' '+e.message))
  page.on('response',r=>{
   if(r.status()>=400&&r.url().startsWith(base))errors.push(r.status()+' '+r.url())
  })
 }
 try{
  for(const [i,end] of ends.entries())await open(pages[i],end)
  await switches(pages)
  await directRoutes(pages)
  for(const [i,end] of ends.entries()){
   const page=pages[i]
   await page.bringToFront()
   await inspect(page,end)
   await settings(page,end)
   await walkthrough(page,end)
   await open(page,end)
   await narration(page)
   await open(page,end,'1.8')
   await open(page,end,'1.7')
   await page.setViewportSize({width:390,height:844})
   await open(page,end)
   await settings(page,end)
   await page.locator('#flowPick').click()
   await page.locator('#flowMenu [data-version="V1.9"]').first().click()
   await page.locator('#flowMenu').waitFor({state:'hidden'})
  }
  assert.deepEqual(errors,[])
  console.log('Watch care switches, settings, map, markers, releases and mobile passed')
 }catch(error){
  console.error(pages.map(p=>decodeURIComponent(p.url())),errors.slice(0,4))
  throw error
 }finally{await browser.close()}
})().catch(error=>{console.error(error.stack.slice(0,1200));process.exitCode=1})
