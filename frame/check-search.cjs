// With Playwright installed, run against a local preview or a standalone file directory.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=new URL(process.argv[2]||'http://127.0.0.1:8797/')

async function check(browser,client){
 const p=await browser.newPage({viewport:{width:1450,height:930}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(4500)
 await p.addInitScript(()=>{
  window.clips=[]
  window.Audio=class extends window.Audio{
   constructor(...args){super(...args);window.clips.push(this)}
  }
 })
 const s=p.locator('#walkScreen')
 const tap=label=>s.getByRole('button',{name:label,exact:true}).first().click()
 const back=()=>s.locator('.walkBack').click()
 const verify=async (id,text)=>{
  await p.locator('#walkScreen[data-board="'+id+'"]').waitFor()
  assert((await s.innerText()).includes(text),id+' '+text)
  assert.equal(await s.locator('.walkShade').count(),0)
 }
 const clip=async seconds=>{
  await p.waitForFunction(()=>window.clips.at(-1)?.currentTime>0.15&&Number.isFinite(window.clips.at(-1).duration)&&!window.clips.at(-1).paused)
  const audio=await p.evaluate(()=>{
   const a=window.clips.at(-1)
   return {duration:Math.ceil(a.duration),src:a.src,playing:window.clips.filter(c=>!c.paused).length}
  })
  assert.equal(audio.duration,seconds)
  assert.equal(audio.playing,1)
  return audio.src
 }
 const visit=async(full=false)=>{
  const path=client+'/index.html'+(full?'?full=1':'')+'#v1.6/语音与触控/T25'
  await p.goto(new URL(path,base).href)
  await p.locator('#walkScreen[data-board=T25]').waitFor()
 }
 // A successful reply must not replace the photo with a blocking receipt.
 await p.goto(new URL(client+'/index.html#v1.6/首次分享与回复/T04',base).href)
 await tap('下一张')
 const photo=await s.locator('.receivedImage').getAttribute('src')
 await tap('回一句')
 await tap('结束录音')
 await tap('发给小敏')
 await verify('T08','2 / 2')
 const status=s.locator('.replyToast[role=status]')
 assert.equal(await status.innerText(),'已发给小敏')
 assert.equal(await status.evaluate(el=>getComputedStyle(el).pointerEvents),'none')
 assert.equal(await s.getByRole('button',{name:'查看聊天记录'}).count(),0)
 await p.waitForTimeout(2500)
 assert(await status.isVisible())
 await status.waitFor({state:'detached',timeout:1100})
 await verify('T08','2 / 2')
 assert.equal(await s.locator('.receivedImage').getAttribute('src'),photo)
 await tap('聊天记录')
 await verify('TE','小敏')
 assert.equal(await s.locator('.threadMessage').count(),2)
 await back()
 await verify('T04','2 / 2')
 assert.equal(await status.count(),0)
 await visit()
 await tap('6 月 20 日')
 await verify('T04','这次妈妈也来啦')
 const caption=await clip(3)
 assert.equal(await s.locator('.turn').count(),0)
 await tap('暂停播放')
 await tap('喜欢')
 await tap('查看原图')
 assert.equal(await s.getByText('恢复',{exact:true}).count(),0)
 await tap('关闭')
 await back()
 await tap('6 月 14 日')
 await verify('T04','6 月 14 日')
 assert((await clip(6))!==caption)
 assert.equal(await s.locator('.heart').getAttribute('aria-pressed'),'false')
 await tap('下一张')
 await verify('T04','2 / 2')
 await back()
 await tap('听最近的')
 await verify('T04','6 月 20 日')
 assert((await clip(3))===caption)
 assert.equal(await s.locator('.heart').getAttribute('aria-pressed'),'true')
 await tap('回一句')
 await verify('T06','6 月 20 日')
 await tap('取消')
 await verify('T04','6 月 20 日')
 await tap('回一句')
 await tap('结束录音')
 await verify('T07','6 月 20 日')
 await tap('试听回复')
 const reply=await clip(5)
 await tap('发给小敏')
 await verify('T08','6 月 20 日')
 assert.equal(await s.locator('.replyToast').innerText(),'已发给小敏')
 assert.equal(await s.getByRole('button',{name:'查看聊天记录'}).count(),0)
 await tap('聊天记录')
 await verify('TE','6 月 20 日')
 assert.doesNotMatch(await s.innerText(),/6 月 14 日|下回带上我|周六见/)
 await tap('妈妈的回复')
 assert((await clip(5))===reply)
 await back()
 await verify('T04','6 月 20 日')
 await p.reload()
 await verify('T04','6 月 20 日')
 await back()
 await tap('取消')
 await verify('T09','家人时光')
 await visit(true)
 await tap('听最近的')
 await verify('T04','6 月 20 日')
 await p.locator('#flowNext').click()
 await verify('T05','6 月 20 日')
 await p.locator('.pmPlay:visible').click()
 await p.waitForFunction(()=>document.querySelector('.pmProgress').value>0.01)
 assert.doesNotMatch(await p.locator('.pmCaption').innerText(),/原声/)
 assert.deepEqual(errors,[])
 await p.close()
 console.log(client,'选日期、听最近的、播放、回复、返回、刷新、全量与阿程讲解通过')
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{for(const client of ['tablet','app'])await check(browser,client)}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
