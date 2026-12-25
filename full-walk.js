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
   find('#allScenes footer a').href=host==='admin'?'index.html':location.pathname+'#v'+latest.id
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
   const title=names[s.end]+' · '+groupName(s.group)
   if(![title,s.group,s.name,s.keywords].join(' ').toLowerCase().includes(query))return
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
 // The sidebar and the searchable walkthrough use the same generated routes.
 // Keep the active client first, with the other clients accessible below.
 let sideSearch,sideList,selected
 function setupSidebar(){
  sideList=find('#catalog nav')
  sideList.className='featureIndex'
  sideList.setAttribute('aria-label','全部功能')
  if(!sideSearch){
   const tools=document.createElement('div')
   tools.id='featureTools'
   tools.innerHTML='<input type="search" placeholder="搜索三端功能" aria-label="搜索三端功能"><button type="button" id="allOverview"><b></b><span></span></button>'
   find('#catalog .catalogBar').append(tools)
   sideSearch=tools.querySelector('input')
   sideSearch.oninput=drawSidebar
   tools.querySelector('button').onclick=open
  }
  drawSidebar()
 }
 const groupName=group=>group==='硬件绑定'?'添加设备':group
 function drawSidebar(){
  const query=sideSearch.value.trim().toLowerCase()
  selected=null
  sideList.replaceChildren()
  const order=[host,'photo',host==='app'?'tablet':'app','admin']
  for(const end of order){
   const sections=new Map()
   scenes.forEach((s,i)=>{
    if(s.end!==end||![names[end],groupName(s.group),s.group,s.name,s.keywords].join(' ').toLowerCase().includes(query))return
    if(!sections.has(s.group))sections.set(s.group,[])
    sections.get(s.group).push(i)
   })
   if(!sections.size)continue
   const heading=document.createElement('h3')
   heading.textContent=names[end]
   sideList.append(heading)
   for(const [group,indices] of sections){
    const part=document.createElement('details')
    const title=document.createElement('summary')
    title.textContent=groupName(group)
    const count=document.createElement('span')
    count.textContent=indices.length
    title.append(count)
    part.append(title)
    part.open=!!query||indices.includes(cursor)
    for(const i of indices){
     const b=button(scenes[i].name,()=>{dismiss();go(i)})
     b.dataset.scene=i
     part.append(b)
    }
    sideList.append(part)
   }
  }
  if(!sideList.childElementCount)sideList.textContent='没有匹配的功能'
  find('#catalog').scrollTop=0
  highlightScene()
 }
 function highlightScene(){
  if(!sideList||cursor<0)return
  const current=sideList.querySelector('[data-scene="'+cursor+'"]')
  if(selected===current)return
  selected?.removeAttribute('aria-current')
  selected=current
  if(!selected)return
  selected.setAttribute('aria-current','step')
  selected.parentElement.open=true
  if(sideSearch.value)return
  const menu=find('#catalog')
  const pos=selected.getBoundingClientRect()
  const top=find('#catalog .catalogBar').getBoundingClientRect().bottom
  const bottom=menu.getBoundingClientRect().bottom
  if(pos.top<top||pos.bottom>bottom)menu.scrollTop+=pos.top-top-48
 }
 function go(i,back=false,at=0){
  const scene=scenes[i]
  if(!scene)return
  const end=scene.end==='photo'?(host==='admin'?'app':host):scene.end
  if(end!==host||host==='admin'){
   const root=end===host?new URL('./',location.href):new URL(bar.querySelector('[data-to="'+end+'"]').href)
   const url=new URL(scene.href||'index.html',root)
   url.searchParams.set('full','1')
   if(scene.tab)url.searchParams.set('tab',scene.tab)
   if(end!=='admin')url.searchParams.set('scene',scene.key||scene.name)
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
 function reveal(row){
  const active=row.querySelector('[aria-current]')
  if(active)row.scrollLeft=active.offsetLeft-(row.clientWidth-active.offsetWidth)/2
 }
 function showFeature(title,row){
  const current=scenes[cursor]
  title.textContent=groupName(current.group)
  row.hidden=false
  row.replaceChildren()
  scenes.forEach((scene,i)=>{
   if(scene.end!==current.end||scene.group!==current.group)return
   const b=button(scene.name,()=>{if(i!==cursor)go(i)})
   if(i===cursor)b.setAttribute('aria-current','true')
   b.setAttribute('aria-controls',host==='admin'?'adminSteps':'flowSteps')
   row.append(b)
  })
  reveal(row)
 }
 function progress(i,pos,size,blocked=false,detour=false){
  if(i>=0)cursor=i
  if(cursor<0)return
  const s=scenes[cursor]
  picker.textContent='选择功能 ⌃'
  find('#fullPosition').textContent='全量 '+(cursor+1)+' / '+scenes.length
  const overview=find('#allOverview')
  if(overview){
   overview.querySelector('b').textContent='全部功能'
   overview.querySelector('span').textContent=(cursor+1)+' / '+scenes.length+' ›'
   overview.title=names[s.end]+' · '+s.name+'，查看全部场景'
   highlightScene()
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
    url.searchParams.set('scene',s.key||s.name)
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
  if(i<0)return
  const blocked=!!message&&travel
  progress(i,pos,f.nodes.length,blocked)
  showFeature(find('#flowTitle'),find('#chapters'))
  find('#flowSteps').setAttribute('aria-label',scenes[i].name+'的操作步骤')
  reveal(find('#flowSteps'))
 }
 function photo(lane,pos,size,detour){
  if(ready)progress(scenes.findIndex(s=>s.lane===lane),pos,size,false,detour)
 }
 function start(){
  picker=find('#flowPick');prev=find('#flowPrev');next=find('#flowNext')
  document.body.classList.add('fullTour')
  if(!find('#fullPosition')){
   const count=document.createElement('small')
   count.id='fullPosition'
   find('#dock .featureLine').append(count)
   const center=new ResizeObserver(entries=>{
    if(!frameGuide.active())for(const {target} of entries)reveal(target)
   })
   center.observe(find('#chapters'))
   center.observe(find('#flowSteps'))
  }
  picker.onclick=open
  picker.setAttribute('aria-haspopup','dialog')
  picker.removeAttribute('aria-controls')
  picker.removeAttribute('aria-expanded')
  for(const scene of scenes)if(scene.end===host){
   const f=flows[scene.route]
   scene.key??=scene.name
   scene.name=f.displayName||f.name
   scene.keywords=f.nodes.map(n=>n.label).join(' ')
  }
  setupSidebar()
  ready=true
  const q=new URLSearchParams(location.search)
  if(location.hash.split('/')[1])return false
  // Prefer the native tablet route. Older cross-device links used the same name.
  const name=q.get('scene')
  let i=scenes.findIndex(s=>s.end===host&&(s.name===name||s.key===name))
  if(i<0&&['回看与新消息','回看家人照片'].includes(name))return frameGuide.enter(name,q.get('step')==='last'?'T21':q.get('step'))
  if(i<0)i=scenes.findIndex(s=>s.end==='photo'&&s.name===name)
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
  const steps=find('#adminSteps')
  find('#adminCount').textContent='步骤 '+(pos+1)+' / '+actions.length
  for(const [i,b] of Array.from(steps.children).entries()){
   if(i===pos)b.setAttribute('aria-current','step')
   else b.removeAttribute('aria-current')
  }
  reveal(steps)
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
  find('#allAdmin').classList.toggle('atHome',cursor<0)
  if(cursor<0){
   picker.textContent='全量目录'
   find('#allAdmin .allCaption').textContent='后台功能'
   prev.onclick=()=>go(scenes.findIndex(s=>s.end==='admin')-1,true)
   next.onclick=()=>go(scenes.findIndex(s=>s.end==='admin'))
   prev.disabled=next.disabled=false
   next.textContent='下一步'
   return
  }
  showFeature(find('#allAdmin .allCaption'),find('#adminScenes'))
  actions=[{label:'概览'}]
  const seen=new Set()
  for(const target of document.querySelectorAll('input,select,button,.btn-text,[role="button"]')){
   if(!target.offsetWidth||target.disabled||target.closest('.sidebar,.archive-box,#allAdmin,#allScenes,.pagination,.pager'))continue
   const label=target.matches('input,select')?'筛选与查询':target.innerText.trim().replace(/\s+/g,' ').replace(/\s*\d+$/,'')
   if(!label||seen.has(label)||target.matches('.chip:not(:first-child)'))continue
   seen.add(label)
   actions.push({target,label})
  }
  find('#adminSteps').replaceChildren(...actions.map(({label},i)=>button((i+1)+'　'+label,()=>showAction(i))))
  showAction(params.get('step')==='last'?actions.length-1:Math.min(actions.length-1,Math.max(0,parseInt(params.get('step'))-1||0)))
 }
 if(host==='admin')addEventListener('DOMContentLoaded',()=>{
  const dock=document.createElement('div')
  dock.id='allAdmin'
  picker=button('全量目录',open)
  prev=button('上一步');next=button('下一步')
  dock.innerHTML='<div class="adminFeature"><strong class="allCaption"></strong><span id="fullPosition"></span></div><div class="adminChapters">场景<div id="adminScenes" role="group" aria-label="当前功能的场景"></div></div><div class="adminActions"><span id="adminCount"></span><div id="adminSteps" role="group" aria-label="操作步骤"></div></div>'
  dock.firstElementChild.prepend(picker)
  dock.lastElementChild.append(prev,next)
  document.body.append(dock)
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
 return {start,open,suspend(){ready=false},native,photo,familyExamples:()=>frameGuide.familyExamples()}
})()
