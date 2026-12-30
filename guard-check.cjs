// Run against a local Pages build or pass the deployed repository URL as argv[2].
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const versions=require('./versions.json')
const release=versions.find(v=>v.id==='1.9')
const base=(process.argv[2]||'http://127.0.0.1:8899/').replace(/\/?$/,'/')
const screen=page=>page.frameLocator('iframe[title="交互模拟器"]')
const control=(page,name)=>screen(page).locator('[data-g="'+name+'"]')
const errors=[]

const routes=end=>require('./flow-model.cjs')({product:end,loginSteps:[]}).flows.filter(f=>f.guard&&!f.points)
const planned=end=>routes(end).flatMap(f=>f.nodes)
async function expectStep(page,end,node){
 const frame=screen(page)
 if(end==='app'){
  assert.equal(await frame.locator('.g19Settings,[data-g="pressure"],[data-g="sleep"],[data-g="check"],[data-g="ignore"],.g19Measure').count(),0)
  assert.doesNotMatch(await page.locator('#chapters').innerText(),/动态血压监测|夜间睡眠/)
 }
 if(node.view==='wear')assert.match(await page.locator('#details').innerText(),/8 小时内最多提醒 3 次/)
 if(node.view==='home')return frame.locator('[title="'+(end==='app'?'健康监测':'健康管理')+'"]').first().waitFor()
 if(node.view==='health')return frame.locator('.g19Entry').waitFor()
 const pad=end==='tablet'
 assert.doesNotMatch(await page.locator('#details').innerText(),/语音提醒/)
 if(['wear','alert','before'].includes(node.screen)){
  const kind=node.screen==='before'?'bp':node.screen
  const layer=frame.locator('.g19Overlay[data-kind="'+kind+'"]')
  await layer.waitFor()
  assert.equal(await layer.getAttribute('data-step'),node.view)
  const flat=(await layer.textContent()).replace(/\s+/g,'')
  assert.doesNotMatch(flat,/语音提醒/)
  assert.equal(await frame.locator('.g19').count(),0)
  await frame.locator('[title="'+(pad?'健康管理':'健康监测')+'"]').first().waitFor()
  if(kind==='alert'){
   const expected={alert:'心率128次/分',respiration:'呼吸频率30次/分',oxygen:'血氧89%',hypertension:'血压162/98mmHg'}[node.view]
   assert.ok((await layer.locator('.g19Reading').textContent()).replace(/\s+/g,'').includes(expected),flat)
   if(pad)await layer.locator('.g19Wrist.vibrating svg').waitFor()
   else assert.ok((await layer.locator('.g19Push').textContent()).replace(/\s+/g,'').includes(expected))
  }
  if(pad){
   await layer.locator('.g19Speak .g19Bubble').waitFor()
   if(kind==='bp')assert.ok(flat.includes('还有2分钟')&&flat.includes('08:00'))
   if(kind==='wear'){
    assert.ok(flat.includes('检测到手表未佩戴，请佩戴好后点击确认')&&flat.includes('我已佩戴')&&flat.includes('忽略今日提醒'))
    if(node.view==='retry')assert.ok(flat.includes('暂未收到有效体征'))
    if(node.view==='second')assert.ok(flat.includes('5分钟后'))
   }
  }else if(kind==='wear'){
   assert.equal(await layer.locator('.g19Dialog').count(),0)
   assert.ok(flat.includes(node.label+'，请确认用户状态'),flat)
  }
  return
 }
 if(pad&&['ignored','recovered'].includes(node.view)){
  assert.equal(await frame.locator('.g19Overlay').count(),0)
  return frame.locator('[title="健康管理"]').first().waitFor()
 }
 if(!pad){
  if(node.screen==='away'||node.screen==='return')return frame.locator('.g19Banner').filter({hasText:node.screen==='away'?'老人开启了外出模式，请留意':'老人手表已连接，关闭外出模式'}).waitFor()
  if(node.view==='messageHome')return frame.locator('[aria-label="消息"][data-guard-unread="4"]').waitFor()
  if(node.view==='messageBoard')return frame.locator('[data-guard-inbox][data-unread="4"]').waitFor()
  if(node.view==='messageDetail')return frame.locator('.g19Inbox[data-view=detail]').getByText('血压 162/98 mmHg').waitFor()
  if(node.screen==='inbox'){
   await frame.locator('.g19Inbox[data-view=list]').waitFor()
   assert.equal(await control(page,'message').count(),node.view==='finish'?2:4)
   if(node.view==='messageRead')assert.equal(await frame.locator('[data-g="message"][data-read="true"]').count(),1)
   return
  }
 }
 const panel=frame.locator('.g19')
 assert.equal(await panel.getAttribute('data-view'),node.screen,node.view)
 assert.equal(await panel.getAttribute('data-step'),node.view,node.view)
 const text=await panel.innerText()
 const visible={manual:'手动测量中',manualResult:'123/79',autoMeasure:'08:00 定时',result:'123/79',saved:'每天 4 次',night:'23:00',morning:'07:00',return:'手表蓝牙已连接',away:'小林已开启外出模式'}
 if(visible[node.view])assert.ok(text.includes(visible[node.view]),node.view+' '+text)
 if(node.view==='disabled'){
  assert.equal(await control(page,'enable').getAttribute('aria-checked'),'false')
  assert.equal(await control(page,'away').count(),0)
 }
 if(node.view==='enabled')assert.equal(await control(page,'enable').getAttribute('aria-checked'),'true')
 if(['awayOn','awayOff'].includes(node.view))assert.equal(await control(page,'away').getAttribute('aria-checked'),String(node.view==='awayOn'))
 if(node.screen==='pressure'){
  assert.ok(await frame.locator('.g19Measure').isVisible())
  assert.ok(await frame.locator('.g19Save').isVisible())
  assert.ok(await frame.locator('.g19Add').isVisible())
  assert.ok(await frame.locator('.g19Times input').count()>=1)
 }
 if(node.view==='duplicate')assert.ok(await frame.locator('.g19Save').isDisabled())
 if(node.view==='edited')assert.equal(await frame.locator('.g19Times input').count(),4)
 if(node.view==='sleepEdit')assert.equal(await frame.locator('.g19Times input').first().inputValue(),'23:00')
}
async function open(page,end,id='1.9',home=false){
 await page.goto('about:blank')
 await page.goto(base+end+'/#v'+id,{waitUntil:'domcontentloaded'})
 if(id==='1.9'){
  await page.waitForFunction(()=>location.hash.endsWith('/0'))
  if(!home){
   await page.locator('#flowSteps button').nth(2).click()
   await control(page,'enable').waitFor()
  }
  await page.locator('#flowTitle[data-version="V1.9"]').waitFor()
 }else if(end==='app'&&id==='1.8'){
  await screen(page).getByText('无内容',{exact:true}).waitFor()
  assert.equal(await page.locator('#dock').isVisible(),false)
 }else{
  await page.locator('#flowTitle[data-version="V'+id+'"]').waitFor()
  assert.equal(await screen(page).locator('.g19').count(),0)
 }
}

async function watchCards(context){
 const p=await context.newPage()
 const issues=[]
 p.on('pageerror',e=>issues.push(e.message))
 try{
  await p.addInitScript(()=>{
   if(!/^https?:$/.test(location.protocol))return
   const hw=['智能手表 S5','智能手表 S6','血压计 B1']
   const person={id:5,name:'林奶奶',dev:4,hw,logs:[],contacts:[],reports:[],limits:{},instruments:Object.fromEntries(hw.map(s=>[s,{robot:4,rows:[]}]))}
   if(!localStorage.getItem('xiaolin-v14-demo-2'))localStorage.setItem('xiaolin-v14-demo-2',JSON.stringify({devs:[{id:4,name:'小林 4',admin:true,def:5}],people:[person],pad:4,app:4,view:{4:5},login:{4:5},contacts:[],removed:[],persona:{},hardwareRevision:1}))
  })
  await open(p,'tablet','1.9',true)
  const f=screen(p),cards=f.locator('.healthDevices article')
  await p.locator('#flowNext').click()
  await cards.nth(2).waitFor()
  assert.equal(await f.locator('.healthDevices>.g19Entry').count(),0)
  assert.equal(await f.locator('.g19Entry').count(),2)
  assert.equal(await cards.nth(2).locator('.g19Entry').count(),0)
  for(const i of [1,0,1]){
   const card=cards.nth(i)
   await card.locator('.g19Entry').click()
   assert.ok((await f.locator('.g19Summary').innerText()).includes(i?'智能手表 S6':'智能手表 S5'))
   const enabled=control(p,'enable')
   if(i===1&&await enabled.getAttribute('aria-checked')==='true')await enabled.click()
   assert.equal(await enabled.getAttribute('aria-checked'),i?'false':'true')
   await f.locator('.g19 header button').click()
   await card.waitFor()
  }
  await cards.nth(1).locator('button.healthDevice').click()
  await f.getByText('解绑设备',{exact:true}).waitFor()
  assert.deepEqual(issues,[])
  console.log('S5 / S6 independent settings, details, non-watch cards passed')
 }finally{await p.close()}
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
  if(!i){
   assert.equal(await control(page,'pressure').count(),0)
   assert.equal(await control(page,'sleep').count(),0)
   continue
  }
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
 const dismissed=async p=>screen(p).locator('.g19Overlay').waitFor({state:'hidden'})
 // A modal sits above the unmodified settings page, not a new destination.
 for(const p of pages)await screen(p).locator('.g19').evaluate(el=>{el.dataset.keep='yes'})
 await scenario(tablet,'模拟体征异常')
 for(const p of pages)await screen(p).locator('.g19Dialog .g19Value').filter({hasText:'128'}).waitFor()
 await screen(tablet).locator('.g19Wrist.vibrating').waitFor()
 await screen(app).locator('.g19Push').getByText(/心率 128/).waitFor()
 await scenario(tablet,'呼吸频率超限')
 await screen(app).locator('.g19Push').getByText(/呼吸频率 30/).waitFor()
 for(const p of pages){
  await control(p,'ack').click()
  await dismissed(p)
  assert.equal(await screen(p).locator('.g19[data-keep=yes]').count(),1)
 }
 await scenario(tablet,'语音「小林小林')
 await screen(app).locator('.g19Banner').filter({hasText:'老人开启了外出模式，请留意'}).waitFor()
 await scenario(tablet,'模拟蓝牙重连')
 await screen(app).locator('.g19Banner').filter({hasText:'老人手表已连接，关闭外出模式'}).waitFor()
 assert.equal(await control(tablet,'away').getAttribute('aria-checked'),'false')
 for(const p of pages)await p.locator('#chapters button').first().click()
 await screen(app).locator('[aria-label="消息"][data-guard-unread]').waitFor()
 await scenario(tablet,'模拟体征异常')
 for(const p of pages)await screen(p).locator('.g19Overlay').waitFor()
 const counts=async kind=>tablet.evaluate(k=>JSON.parse(localStorage[Object.keys(localStorage).find(key=>key.startsWith('xl-guard19:'))]).events.filter(e=>e.kind===k).length,kind)
 await control(tablet,'replay').click()
 assert.equal(await counts('alert'),3)
 for(const p of pages)await control(p,'ack').click()
 const msg=screen(app).locator('[aria-label="消息"]')
 const unread=Number(await msg.getAttribute('data-guard-unread'))
 assert.ok(unread>=3)
 await msg.click()
 const entry=screen(app).locator('[data-guard-inbox]')
 await entry.click()
 await control(app,'message').first().click()
 await screen(app).locator('.g19MsgDetail').getByText('心率 128 次/分').waitFor()
 await control(app,'messageBack').click()
 assert.equal(await control(app,'message').first().getAttribute('data-read'),'true')
 await control(app,'messageBack').click()
 assert.equal(await entry.getAttribute('data-unread'),String(unread-1))
 await scenario(tablet,'连续 1 小时无数据')
 await screen(app).locator('.g19Push').getByText(/手表未佩戴\/设备离线\/电量不足，请确认用户状态/).waitFor()
 await control(app,'ack').click()
 await control(tablet,'check').click()
 await screen(tablet).getByText(/暂未收到有效体征/).waitFor()
 await scenario(tablet,'快进 5 分钟')
 await screen(tablet).getByText(/5 分钟后/).waitFor()
 assert.equal(await counts('wear'),1)
 await dismissed(app)
 await scenario(tablet,'佩戴及数据恢复')
 await dismissed(tablet)
 // Simulate new incidents after recovery. At the fourth, neither end should show a notification.
 for(const h of [12,14]){
  await tablet.clock.setFixedTime(new Date(2026,11,29,h,25))
  await scenario(tablet,'连续 1 小时无数据')
  await control(app,'ack').click()
  await scenario(tablet,'佩戴及数据恢复')
  await dismissed(tablet)
 }
 await tablet.clock.setFixedTime(new Date(2026,11,29,18,24))
 await scenario(tablet,'连续 1 小时无数据')
 await tablet.locator('#details').getByText(/8 小时内已提醒 3 次/).waitFor()
 await dismissed(app)
 await dismissed(tablet)
 assert.equal(await counts('wear'),3)
 await tablet.clock.setFixedTime(new Date(2026,11,29,18,25))
 await scenario(tablet,'连续 1 小时无数据')
 await control(app,'ack').click()
 await control(tablet,'ignore').click()
 await dismissed(tablet)
 await scenario(tablet,'连续 1 小时无数据')
 assert.equal(await control(tablet,'ignore').count(),0)
 assert.equal(await counts('wear'),4)
 await scenario(tablet,'模拟体征异常')
 await screen(app).locator('.g19Dialog [data-g=inbox]').click()
 await screen(app).locator('.g19MsgDetail').getByText('心率 128 次/分').waitFor()
 await control(tablet,'ack').click()
 await tablet.evaluate(()=>{
  for(const k of Object.keys(localStorage))if(k.startsWith('xl-guard19:'))localStorage.removeItem(k)
 })
 for(const [i,p] of pages.entries())await open(p,i?'tablet':'app')
 console.log('home entries, manual measurement, alerts, reconnection and recovery passed')
}

async function settings(page,end){
 if(end==='app'){
  assert.equal(await control(page,'pressure').count(),0)
  assert.equal(await control(page,'sleep').count(),0)
  return
 }
 const view=screen(page)
 const times=view.locator('.g19Times input')
 const values=()=>times.evaluateAll(inputs=>inputs.map(input=>input.value))
 await control(page,'pressure').click()
 const pressure=view.locator('.g19[data-view="pressure"] .g19Body')
 await pressure.waitFor()
 assert.match(await pressure.innerText(),/动态血压监测/)
 const toggle=view.locator('.g19Auto')
 const expectPlan=async (on,plan)=>{
  await times.first().waitFor()
  assert.equal(await toggle.getAttribute('aria-checked'),String(on))
  assert.deepEqual(await values(),plan)
  assert.equal(await view.locator('.g19Times button').count(),plan.length)
  for(const id of ['.g19Add','.g19Measure','.g19Save'])assert.ok(await view.locator(id).isVisible())
 }
 const initial=['08:00','12:00','18:00']
 const draft=['07:33','12:00','18:00']
 const readAndReturn=async()=>{
  await view.locator('.g19Measure').click()
  await view.locator('.g19[data-step="manualResult"] .g19Btn').click()
 }
 await expectPlan(false,initial)
 await times.first().fill('07:33')
 await readAndReturn()
 await expectPlan(false,draft)
 await toggle.click()
 await expectPlan(true,draft)
 await readAndReturn()
 await expectPlan(true,draft)
 await toggle.click()
 await view.locator('.g19Save').click()
 await control(page,'pressure').click()
 await expectPlan(false,draft)
 await toggle.click()
 await page.locator('#chapters button').filter({hasText:'动态血压监测'}).click()
 await expectPlan(true,draft)
 for(const index of [2,9]){
  await page.locator('#flowSteps button').nth(index).click()
  await view.locator('.g19Notice .g19Btn').click()
  await expectPlan(true,draft)
 }
 await times.first().fill('08:00')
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

async function narration(page,end){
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
 await page.waitForFunction(count=>testTalk.length===count&&document.querySelector('.historyPM button').textContent==='开始讲解',planned(end).length,{timeout:20000})
 const lines=await page.evaluate(()=>testTalk)
 assert.match(lines[0],/健康管理|健康监测/)
 assert.match(lines.at(-1),/消息记录|恢复看护/)
}
async function walkthrough(page,end){
 await open(page,end,'1.9',true)
 const before=await page.evaluate(()=>JSON.stringify(localStorage))
 const seen=new Set(),scenes=new Set()
 const next=page.locator('#flowNext')
 const plan=planned(end)
 for(;;){
  await page.waitForFunction(()=>location.hash.startsWith('#v1.9/')&&document.querySelector('#flowSteps [aria-current="step"]'))
  const hash=await page.evaluate(()=>decodeURIComponent(location.hash))
  assert.ok(!seen.has(hash)&&seen.size<100,'步骤循环 '+hash)
  await expectStep(page,end,plan[seen.size])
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
 assert.equal(seen.size,plan.length)
 assert.deepEqual([...scenes],release.features[end])
 assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before)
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
   await narration(page,end)
   await open(page,end,'1.8')
   await open(page,end,'1.7')
   await page.setViewportSize({width:390,height:844})
   await open(page,end)
   await settings(page,end)
   await page.locator('#flowPick').click()
   await page.locator('#flowMenu [data-version="V1.9"]').first().click()
   await page.locator('#flowMenu').waitFor({state:'hidden'})
  }
  const separate=await browser.newContext({viewport:{width:1440,height:960}})
  try{await watchCards(separate)}finally{await separate.close()}
  assert.deepEqual(errors,[])
  console.log('Watch care switches, settings, map, markers, releases and mobile passed')
 }catch(error){
  console.error(pages.map(p=>decodeURIComponent(p.url())),errors.slice(0,4))
  throw error
 }finally{await browser.close()}
})().catch(error=>{console.error(error.stack.slice(0,1200));process.exitCode=1})
