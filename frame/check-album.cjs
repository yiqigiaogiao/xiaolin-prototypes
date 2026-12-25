// Optional browser regression. Serve docs/ and run with Playwright installed:
// node frame/check-album.cjs http://127.0.0.1:8797/
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=new URL(process.argv[2]||'http://127.0.0.1:8797/')

async function verify(browser,client){
 const page=await browser.newPage({viewport:{width:1440,height:920}})
 page.setDefaultTimeout(5000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 // Observe real media elements, including the original playback position.
 await page.addInitScript(()=>{
  window.clips=[]
  window.Audio=class extends window.Audio{
   constructor(...args){super(...args);window.clips.push(this)}
  }
 })
 const screen=page.locator('#walkScreen')
 const board=async expected=>{
  await page.waitForFunction(code=>document.querySelector('#walkScreen')?.dataset.board===code,expected)
 }
 const go=async code=>{
  await page.goto(new URL(client+'/index.html#v1.6/时光相册/'+code,base).href)
  await board(code)
 }
 const hit=async label=>{
  const current=screen.locator('.ftPage').getByLabel(label,{exact:true})
  await (await current.count()?current:screen.getByLabel(label,{exact:true})).first().click()
 }
 const more=async label=>{
  await page.locator('#walkTools').getByText('更多操作',{exact:true}).click()
  await modal(label)
 }
 const modal=label=>screen.locator('.walkShade').getByRole('button',{name:label,exact:true}).click()
 const control=label=>screen.locator('.storyRow').getByRole('button',{name:label,exact:true}).click()
 const heard=t=>page.waitForFunction(time=>{
  const clip=window.clips.at(-1)
  return clip&&!clip.paused&&clip.currentTime>time
 },t)
 const silent=async()=>assert.ok(await page.evaluate(()=>window.clips.every(c=>c.paused)))
 await go('T31')
 const steps=await page.locator('#flowSteps button').evaluateAll(rows=>rows.map(row=>row.title.split(' ')[0]))
 assert.deepEqual(steps,['T28','T13','T26','T27','T29','A15','T30','T31'])
 assert.doesNotMatch(await screen.innerText(),/原声与出处|不用于记忆/)
 await hit('下一张')
 await hit('全年照片')
 await screen.locator('[data-view="year-list"]').waitFor()
 await hit('返回上一步')
 await board('T31')
 assert.match(await screen.locator('.ftPage').innerText(),/2 \/ 3/)
 await hit('小林讲讲')
 await heard(.4)
 await hit('点此暂停')
 await silent()
 await hit('继续讲述')
 await heard(.5)
 await page.locator('#flowNext').click()
 await board('A01')
 await silent()
 await go('T13')
 await hit('本周分享')
 await board('T27')
 await more('阳台的绣球')
 await modal('听这一幕')
 await heard(.55)
 await control('查看出处')
 await silent()
 const [count,offset]=await page.evaluate(()=>[clips.length,clips.at(-1).currentTime])
 assert.equal(await screen.getByText('听这一幕',{exact:true}).count(),0)
 await modal('关闭')
 await silent()
 await screen.locator('.storyPicture').click()
 await modal('继续听')
 await heard(offset+.1)
 assert.equal(await page.evaluate(()=>clips.length),count,'续播不应创建新音频')
 await control('返回列表')
 await more('听完整故事')
 await board('T26')
 await hit('返回上一步')
 await board('T27')
 await silent()
 await go('T29')
 const link=screen.locator('.walkHit[aria-label="查看风筝对话"]')
 assert.match(await link.innerText(),/6 月 14 日.*小敏/)
 await more('查看风筝对话')
 await board('TE')
 await silent()
 assert.equal(await screen.locator('.threadMessage').count(),3)
 await hit('全部播放')
 await board('TE')
 await heard(.2)
 await screen.locator('.sequenceToggle').click()
 await board('TE')
 await silent()
 await hit('再回一句')
 await hit('结束录音')
 await page.locator('#flowPrev').click()
 await board('TE')
 assert.equal(await screen.locator('.threadMessage').count(),3,'返回不应恢复录音或发送')
 await hit('再回一句')
 await hit('结束录音')
 await hit('发给小敏')
 await board('TE')
 assert.equal(await screen.locator('.replyToast').innerText(),'已发给小敏')
 assert.equal(await screen.getByRole('button',{name:'查看聊天记录'}).count(),0)
 assert.equal(await screen.locator('.threadMessage').count(),4,'新回复应追加到原组')
 await hit('返回上一步')
 await board('T29')
 await page.getByText('看女儿的分享',{exact:true}).first().click()
 await board('A15')
 await hit('我的语音')
 await hit('妈妈的语音')
 await silent()
 assert.equal(await screen.locator('.reunionVoice[aria-pressed=true]').count(),1)
 await hit('发语音')
 await modal('发给妈妈')
 await page.getByText('回平板选相册',{exact:true}).first().click()
 await hit('月度记忆')
 await more('查看风筝对话')
 assert.equal(await screen.locator('.threadMessage').count(),4,'合照下的回复不应进入风筝对话')
 assert.deepEqual(errors,[])
 await page.close()
 console.log(client,'相册来源、暂停续播、回复与返回验证通过')
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{
  for(const client of ['app','tablet'])await verify(browser,client)
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
