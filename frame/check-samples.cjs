// node frame/check-samples.cjs http://127.0.0.1:8797/
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {tracks,branches}=require('./tour.cjs')
const base=new URL(process.argv[2]||'http://127.0.0.1:8797/')
async function check(browser,client){
 const p=await browser.newPage({viewport:{width:1440,height:945}})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const screen=p.locator('#walkScreen')
 const tap=name=>screen.getByRole('button',{name,exact:true}).first().click()
 const picker=p.locator('#walkTools .samplePicker')
 const modal=p.locator('.sampleDialog[open]')
 const select=async key=>{
  await picker.click()
  await modal.locator('[data-sample="'+key+'"]').click()
 }
 const list=async()=>{
  assert.equal(await screen.locator('.shareRow').count(),5)
  const text=await screen.innerText()
  for(const author of ['女儿小敏','儿子小刚','女婿建国','小明'])assert(text.includes(author))
  assert(!text.includes('等待家人分享'))
 }
 const album=async()=>{
  const cards=screen.locator('.albumButton')
  assert.equal(await cards.locator('img').count(),4)
  assert.doesNotMatch(await screen.innerText(),/待整理|还没有照片/)
 }
 await p.goto(new URL(client+'/index.html#v1.6/待机相框/T02',base).href)
 await p.locator('#flowSteps button').nth(10).click()
 await list()
 await tap('时光相册')
 await album()
 for(const [label,board] of [['一周的故事','T13'],['月度记忆','T29'],['季度记忆','T30'],['年度记忆','T31']]){
  await tap(label)
  assert.equal(await screen.getAttribute('data-board'),board)
  await screen.locator('.walkBack').click()
  await album()
 }
 await tap('分享记录')
 await list()
 await select('one-week')
 assert.equal(await screen.locator('.albumButton').filter({hasText:'待整理'}).count(),3)
 await tap('分享记录')
 assert.match(await screen.innerText(),/女儿小敏/)
 assert.doesNotMatch(await screen.innerText(),/女婿建国/)
 await tap('时光相册')
 await p.reload()
 await picker.waitFor()
 assert.match(await screen.innerText(),/1 组分享/)
 await select('no-shares')
 await tap('分享记录')
 assert.match(await screen.innerText(),/等待家人分享/)
 await select('private')
 assert.match(await screen.innerText(),/未使用家人分享/)
 await tap('分享记录')
 await list()
 await select('favorites')
 assert.equal(await screen.locator('.likedPhoto').count(),4)
 await select('no-likes')
 assert.match(await screen.innerText(),/还没有喜欢/)
 await tap('全部')
 await list()
 await select('inbox')
 assert.match(await screen.innerText(),/待看 3 组/)
 await select('album')
 await album()
 await p.setViewportSize({width:390,height:844})
 await picker.click()
 await modal.getByRole('searchbox').fill('T29')
 assert.equal(await modal.locator('[data-sample]').count(),1)
 assert(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth))
 await modal.locator('[data-sample="month"]').click()
 assert.equal(await screen.getAttribute('data-board'),'T29')
 await p.setViewportSize({width:1440,height:945})
 // Verify every named fixture and every individual page, including side trips.
 const counts=[]
 for(const mode of ['按情况','按页面']){
  await picker.click()
  await modal.getByText(mode,{exact:true}).click()
  const rows=await modal.locator('[data-sample]').evaluateAll(list=>list.map(b=>[b.dataset.sample,b.querySelector('small').textContent.split(' · ')[1]]))
  counts.push(rows.length)
  if(mode==='按页面')assert.equal(rows.length,tracks.reduce((n,t)=>n+t.ids.length,0)+Object.values(branches).flat().length)
  assert.equal(new Set(rows.map(([key])=>key)).size,rows.length)
  for(const [key,code] of rows){
   if(!await modal.count()){
    await picker.evaluate(b=>b.click())
    if(mode==='按页面')await modal.getByText(mode,{exact:true}).evaluate(b=>b.click())
   }
   await modal.locator('[data-sample="'+key+'"]').evaluate(b=>b.click())
   const status=await screen.evaluate(async el=>{
    await Promise.all([...el.querySelectorAll('img')].map(i=>i.decode()))
    return [el.dataset.board,el.querySelectorAll('button').length,el.innerText]
   })
   assert.equal(status[0],code,key)
   assert(status[1]>0,key)
   assert.doesNotMatch(status[2],/undefined|NaN|\[object Object\]/,key)
  }
 }
 await p.goto(new URL(client+'/index.html?full=1#v1.6/待机相框/11',base).href)
 await picker.waitFor()
 await list()
 await select('album')
 await album()
 assert.deepEqual(errors,[])
 console.log(client,counts[0]+' 个示例、'+counts[1]+' 个页面入口、四个周期、空态、刷新、窄屏及全量相框通过')
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH})
 try{for(const client of ['tablet','app'])await check(b,client)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
