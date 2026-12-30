window.points=(()=>{
 const host=()=>document.querySelector('main')
 const node=()=>host().querySelector('.pClient')||host().appendChild(document.createElement('div'))
 const show=(view,title,tip)=>parent.showGuardStep(view,title,tip)
 const client=pointsClient({pad,root:node,change:(view,title)=>show(view,title),back:entry})
 function entry(){
  host().querySelector('.pClient')?.remove()
  window.previewBoard(pad?74:83,true)
  mount(pad?74:83)
 }
 function mount(n){
  if(pad?n!==74:n!==83)return
  const b=pad?host().querySelector('[aria-label="任务大厅"],[title="任务大厅"]'):host().querySelector('.pointsEntry')||host().appendChild(document.createElement('button'))
  if(!b)return
  if(!pad){b.textContent='积分中心';b.className='pointsEntry'}
  b.dataset.note=pad?'任务大厅|完成问卷可获得任务积分。':'积分中心|查看活动、登录和任务奖励。'
  b.onclick=()=>client.show(pad?'ptTasks':'ptHome')
  show('ptEntry',pad?'首页第二屏':'我的')
 }
 return {mount,login:()=>pointsStore(false).login(),walk(n){
  if(n.view==='ptEntry')return entry()
  if(!host().querySelector('.pClient'))entry()
  client.walk(n.view)
 },back(){
  const button=host().querySelector('.pClient .pBack')
  if(button)button.click()
  return !!button
 }}
})()
