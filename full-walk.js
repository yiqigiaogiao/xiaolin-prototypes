// Inserted inside switch.html only when ?full=1. Each product retains its own renderer.
window.fullWalk=(()=>{
 const scenes=FULL_INDEX
 const host=bar.dataset.end
 const names={app:'App',photo:'跨端相框',tablet:'平板',admin:'后台'}
 const find=s=>document.querySelector(s)
 const button=(text,fn)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=text;b.onclick=fn
  return b
 }
 let cursor=-1,ready=false,dialog,picker,prev,next,filter='',step=0,actions=[]
 function open(){
  if(host!=='admin')dismiss()
  if(!dialog){
   dialog=document.createElement('dialog')
   dialog.id='allScenes'
   dialog.setAttribute('aria-label','全量场景目录')
   dialog.innerHTML='<header><strong>全量走查</strong><input type="search" aria-label="搜索全部场景" placeholder="搜索功能、场景或操作"><button aria-label="关闭">×</button></header><div class="allTabs"></div><div class="allList"></div><footer><span></span><a>退出全量</a></footer>'
   document.body.append(dialog)
   find('#allScenes header button').onclick=()=>dialog.close()
   find('#allScenes input').oninput=list
   find('#allScenes footer a').href=host==='admin'?'./':location.pathname+'#v'+latest.id
   for(const [key,name] of Object.entries({'':'全部',...names})){
    const b=button(name+' '+scenes.filter(s=>!key||s.end===key).length,()=>{filter=key;list()})
    b.dataset.end=key
    find('#allScenes .allTabs').append(b)
   }
   dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  }
  find('#allScenes input').value=''
  filter=''
  list()
  dialog.showModal()
  find('#allScenes [aria-current]')?.scrollIntoView({block:'center'})
 }
 function list(){
  const query=find('#allScenes input').value.trim().toLowerCase()
  const target=find('#allScenes .allList')
  target.replaceChildren()
  for(const b of find('#allScenes .allTabs').children)b.setAttribute('aria-pressed',b.dataset.end===filter)
  let section,grid
  scenes.forEach((s,i)=>{
   if(filter&&s.end!==filter)return
   const title=names[s.end]+' · '+s.group
   if(![title,s.name,s.keywords].join(' ').toLowerCase().includes(query))return
   if(section!==title){
    const h=document.createElement('h3')
    section=h.textContent=title
    grid=document.createElement('div')
    target.append(h,grid)
   }
   const b=button(s.name,()=>{dialog.close();go(i)})
   if(cursor===i)b.setAttribute('aria-current','step')
   grid.append(b)
  })
  if(!target.childElementCount)target.textContent='没有匹配的场景'
  target.scrollTop=0
  find('#allScenes footer span').textContent=cursor<0?'选择起始场景':'当前 '+(cursor+1)+' / '+scenes.length+' · '+scenes[cursor].name
 }
 function go(i,back=false,at=0){
  const scene=scenes[i]
  if(!scene)return
  const end=scene.end==='photo'?'app':scene.end
  if(end!==host||host==='admin'){
   const root=end===host?new URL('./',location.href):new URL(bar.querySelector('[data-to="'+end+'"]').href)
   const url=new URL(scene.href||'./',root)
   url.searchParams.set('full','1')
   if(scene.tab)url.searchParams.set('tab',scene.tab)
   if(end!=='admin')url.searchParams.set('scene',scene.name)
   if(back)url.searchParams.set('step','last')
   location.assign(url.href)
   return
  }
  cursor=i
  if(scene.end==='photo'){
   frameGuide.startTrack(scene.lane,back?scene.size-1:at)
  }else{
   const f=flows[scene.route]
   if(activeFlow===f)activeFlow=null
   navigateFlow(f,back?f.nodes.length-1:Math.min(at,f.nodes.length-1))
  }
 }
 function progress(i,pos,size,blocked=false,detour=false){
  if(i>=0)cursor=i
  if(cursor<0)return
  const s=scenes[cursor]
  picker.textContent='全量 '+(cursor+1)+'/'+scenes.length+' ⌃'
  const overview=find('#allOverview')
  if(overview){
   overview.querySelector('b').textContent=names[s.end]+' · '+s.name
   overview.querySelector('progress').value=cursor+1
   overview.querySelector('span').textContent='场景 '+(cursor+1)+' / '+scenes.length+'　查看全部 ›'
  }
  picker.title=names[s.end]+' · '+s.group+' · '+s.name+'，打开全量目录'
  const first=pos===0&&!detour,last=pos===size-1&&!detour
  prev.disabled=first&&cursor===0
  next.disabled=false
  prev.onclick=first?()=>go(cursor-1,true):()=>move(-1)
  next.onclick=last||blocked?()=>go((cursor+1)%scenes.length):()=>move(1)
  if(!detour)next.textContent=blocked?'跳过本场景':last&&cursor===scenes.length-1?'从头走查':'下一步'
  prev.title=first&&cursor>0?'上一场景 · '+scenes[cursor-1].name:'上一步'
  next.title=last||blocked?'接下来 · '+scenes[(cursor+1)%scenes.length].name:'下一步'
  const url=new URL(location.href)
  if(host!=='admin'){
   if(s.end==='photo'){
    url.searchParams.delete('scene')
    url.searchParams.delete('step')
   }else{
    url.hash=''
    url.searchParams.set('scene',s.name)
    url.searchParams.set('step',pos+1)
   }
  }else url.searchParams.set('step',pos+1)
  if(url.href!==location.href)history.replaceState(history.state,'',url)
 }
 function move(dir){
  if(host==='admin')return showAction(step+dir)
  if(frameGuide.active())return frameGuide.move(dir)
  if(activeFlow&&!activeFlow.contextOnly)navigateFlow(activeFlow,position+dir)
 }
 function native(f,pos,message){
  if(!ready||frameGuide.active())return
  const i=scenes.findIndex(s=>s.end===host&&flows[s.route]===(f===phoneOnly?onboarding:f))
  const blocked=!!message&&travel
  progress(i,pos,f.nodes.length,blocked)
 }
 function photo(lane,pos,size,detour){
  if(ready)progress(scenes.findIndex(s=>s.lane===lane),pos,size,false,detour)
 }
 function start(){
  picker=find('#flowPick');prev=find('#flowPrev');next=find('#flowNext')
  picker.onclick=open
  picker.setAttribute('aria-haspopup','dialog')
  picker.removeAttribute('aria-controls')
  picker.removeAttribute('aria-expanded')
  find('.allEntry').onclick=e=>{e.preventDefault();open()}
  if(!find('#allOverview')){
   const summary=button('',open)
   summary.id='allOverview'
   summary.innerHTML='<b></b><progress aria-label="三端走查进度"></progress><span></span>'
   summary.querySelector('progress').max=scenes.length
   find('#catalog h2').after(summary)
  }
  for(const scene of scenes)if(scene.end===host){
   const f=flows[scene.route]
   scene.key??=scene.name
   scene.name=f.displayName||f.name
   scene.keywords=f.nodes.map(n=>n.label).join(' ')
  }
  ready=true
  const q=new URLSearchParams(location.search)
  if(location.hash.split('/')[1])return false
  const i=scenes.findIndex(s=>(s.end===host||host==='app'&&s.end==='photo')&&(s.name===q.get('scene')||s.key===q.get('scene')))
  go(i<0?scenes.findIndex(s=>s.end===host):i,q.get('step')==='last',Math.max(0,parseInt(q.get('step'))-1||0))
  return true
 }
 // Admin actions are real page controls. Navigation can point to a destructive action,
 // but may never submit, approve or delete on behalf of a reviewer.
 function showAction(pos){
  if(!actions[pos])return
  step=pos
  for(const el of document.querySelectorAll('.allFocus'))el.classList.remove('allFocus')
  const {target,label}=actions[step]
  if(target){
   target.classList.add('allFocus')
   target.scrollIntoView({block:'center',inline:'nearest'})
  }
  find('#allAdmin .allCaption').textContent=(cursor<0?'后台':scenes[cursor].name)+' · '+label+'　'+(pos+1)+' / '+actions.length
  if(cursor>=0)progress(cursor,pos,actions.length)
 }
 function adminPage(){
  const params=new URLSearchParams(location.search)
  const tab=params.get('tab')
  const tabs=[...document.querySelectorAll('.tabs [data-tab]')].filter(el=>el.offsetWidth)
  if(!location.hash&&tab)tabs.find(t=>t.dataset.tab===tab&&!t.classList.contains('active'))?.click()
  const active=tabs.find(el=>el.classList.contains('active'))?.dataset.tab
  const hash=location.hash||find('.tabs a.active')?.hash||''
  cursor=scenes.findIndex(s=>{
   if(s.end!=='admin')return false
   const u=new URL(s.href,location.href)
   return u.pathname===location.pathname&&u.searchParams.get('registry')===params.get('registry')&&u.hash===hash&&(!s.tab||s.tab===active)
  })
  if(cursor<0){
   picker.textContent='全量目录'
   find('#allAdmin .allCaption').textContent='后台功能'
   prev.onclick=()=>go(scenes.findIndex(s=>s.end==='admin')-1,true)
   next.onclick=()=>go(scenes.findIndex(s=>s.end==='admin'))
   return
  }
  actions=[{label:'概览'}]
  const seen=new Set()
  for(const target of document.querySelectorAll('input,select,button,.btn-text,[role="button"]')){
   if(!target.offsetWidth||target.disabled||target.closest('.sidebar,.archive-box,#allAdmin,#allScenes,.pagination,.pager'))continue
   const label=target.matches('input,select')?'筛选与查询':target.innerText.trim().replace(/\s+/g,' ').replace(/\s*\d+$/,'')
   if(!label||seen.has(label)||target.matches('.chip:not(:first-child)'))continue
   seen.add(label)
   actions.push({target,label})
  }
  showAction(params.get('step')==='last'?actions.length-1:Math.min(actions.length-1,Math.max(0,parseInt(params.get('step'))-1||0)))
 }
 if(host==='admin')addEventListener('DOMContentLoaded',()=>{
  const dock=document.createElement('div')
  dock.id='allAdmin'
  picker=button('全量目录',open)
  prev=button('上一步');next=button('下一步')
  const caption=document.createElement('span')
  caption.className='allCaption'
  dock.append(picker,caption,prev,next)
  document.body.append(dock)
  find('.adminFull').onclick=e=>{e.preventDefault();open()}
  const refresh=()=>{
   const u=new URL(location.href)
   u.searchParams.delete('step')
   u.searchParams.delete('tab')
   const active=find('.tabs [data-tab].active')
   if(active&&!u.hash)u.searchParams.set('tab',active.dataset.tab)
   history.replaceState(history.state,'',u)
   adminPage()
  }
  addEventListener('hashchange',()=>requestAnimationFrame(refresh))
  document.addEventListener('click',e=>{
   if(e.isTrusted&&e.target.closest('.tabs [data-tab]'))requestAnimationFrame(refresh)
  })
  adminPage()
 })
 return {start,suspend(){ready=false},native,photo}
})()
