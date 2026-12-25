// Run against a local docs/ preview or the local dist/ directory.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=new URL(process.argv[2]||'http://127.0.0.1:8797/')

async function check(browser,client){
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5500)
 const screen=page.locator('#walkScreen')
 const view=screen.locator('.ftPage')
 const open=async id=>{
  await page.goto(new URL(client+'/index.html#v1.6/首次分享与回复/'+id,base).href)
  await page.locator('#walkScreen[data-board="'+id+'"]').waitFor()
 }
 async function hit(...labels){
  for(const name of labels)await screen.getByRole('button',{name,exact:true}).first().click()
 }
 const tap=name=>view.getByLabel(name,{exact:true}).first().click()
 const act=label=>page.locator('#flowActions').getByText(label,{exact:true}).click()
 const fill=value=>screen.locator('textarea').fill(value)
 const replies=()=>view.locator('[data-part="我的回复 / 录音留言"] [role=button]').count()
 const reply=async()=>{
  await tap('语音回复')
  await hit('结束录音','发给小敏')
  await view.waitFor()
 }
 const phone=async title=>{
  await act('看手机通知')
  await hit('打开消息','相框互动','妈妈 · '+title)
 }
 const reopen=async()=>{
  await act('看平板回听')
  await hit('首页第三屏','家人时光')
  await tap('女儿小敏')
 }

 // Opening Messages before a reply is sent must not manufacture a reply.
 await open('A01')
 await hit('消息入口','相框互动')
 assert.doesNotMatch(await screen.innerText(),/公园放风筝|妈妈.*5 秒/)

 // Use non-default images and wording to catch hardcoded fallbacks.
 await open('A01')
 await hit('基本功能第2页','基本功能第3页','电子相框','分享新鲜事','绣球花','银杏','下一步')
 await fill('妈妈，今天分享两张新照片。')
 await hit('录制留言','完成录音','发给妈妈','预览银杏')
 assert.match(await screen.innerText(),/2 \/ 2/)
 await hit('上一张','关闭')
 await act('看平板收图')
 await act('模拟收到新分享')
 assert.match(await view.innerText(),/今天分享两张新照片/)
 assert.doesNotMatch(await view.innerText(),/1 \/ 2/)
 await tap('查看照片')
 await tap('下一张')
 assert.doesNotMatch(await view.innerText(),/回复记录|听回复/)
 await reply()
 assert.equal(await replies(),1)
 assert.match(await view.innerText(),/15:26/)
 await phone('银杏')
 await fill('妈妈，明天和您一起去看花！')
 await hit('发送回复')
 await reopen()
 assert.match(await view.innerText(),/15:26[\s\S]*15:28[\s\S]*妈妈，明天和您一起去看花！/)
 assert.doesNotMatch(await view.innerText(),/周六见|放风筝/)
 await tap('聊天记录')
 assert.match(await screen.innerText(),/妈妈，明天和您一起去看花！/)

 // A photo-only share has no original voice. Subsequent recordings stay distinct.
 await open('A03')
 await hit('绣球花','下一步','只发照片或图文')
 await tap('查看照片')
 assert.doesNotMatch(await view.innerText(),/风筝|听留言|回复记录/)
 await reply()
 await phone('绣球花')
 assert.equal(await screen.getByLabel('女儿的原声',{exact:true}).count(),0)
 await hit('发语音','发送给妈妈')
 await reopen()
 assert.equal(await replies(),2)
 assert.match(await view.innerText(),/5 秒[\s\S]*3 秒/)
 await reply()
 assert.equal(await replies(),3)
 await tap('听回复')
 await view.getByLabel('暂停',{exact:true}).first().waitFor()
 assert.equal(await view.getByLabel('暂停',{exact:true}).count(),1)
 await phone('绣球花')
 await fill('妈妈，刚听到您第二次回复。')
 await hit('发送回复')
 await reopen()
 assert.equal(await replies(),3)
 assert.match(await view.innerText(),/5 秒[\s\S]*3 秒[\s\S]*5 秒[\s\S]*第二次回复/)
 await tap('聊天记录')
 assert.match(await screen.innerText(),/第二次回复/)

 // Sending a photo reply cannot trigger the separate face-to-face care scene.
 await open('A09')
 await hit('发送回复')
 assert.doesNotMatch(await page.locator('#flowActions').innerText(),/主动关怀/)
 await reopen()
 await tap('聊天记录')
 const rows=screen.locator('.threadRows')
 assert.match(await rows.innerText(),/好呀，那就周六见。/)
 assert.doesNotMatch(await page.locator('#flowActions').innerText(),/主动关怀/)

 // A voice follow-up stays playable, including when accessed from the tablet chat.
 await open('A09')
 await hit('发语音','发送给妈妈')
 await reopen()
 await tap('聊天记录')
 assert.match(await rows.innerText(),/6 秒[\s\S]*5 秒[\s\S]*3 秒/)
 await hit('妈妈的回复')
 await rows.locator('.threadVoice[data-mode="playing"]').waitFor()
 await hit('妈妈的回复')
 await rows.locator('.threadVoice[data-mode="paused"]').waitFor()
 await hit('小敏的语音回复')
 await rows.locator('.threadVoice[data-mode="playing"]').waitFor()
 assert.equal(await rows.locator('.threadVoice[data-mode="paused"]').count(),0)
 await hit('返回上一步')
 await view.waitFor()
 assert.match(await view.innerText(),/3 秒/)

 // Optional retry must return to the sender's actual flow, preserving this draft.
 await open('A03')
 await hit('银杏','下一步','录制留言','完成录音')
 await act('模拟失败')
 assert.match(await screen.innerText(),/第 1 张上传中断/)
 await hit('重试上传')
 await act('看平板收图')
 await act('模拟收到新分享')
 await tap('查看照片')
 assert.doesNotMatch(await view.innerText(),/风筝|回复记录/)
 assert.deepEqual(errors,[])
 await page.close()
 console.log(client+' 首次分享、收件人、录音、续聊、纯照片与重试通过')
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  for(const client of ['tablet','app'])await check(browser,client)
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
