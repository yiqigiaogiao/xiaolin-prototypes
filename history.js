// Reuse the current release's iframe. Historical pages never render photo-tour fixtures.
const historyGuide=(()=>{
 const make=(tag,text='',cls='')=>Object.assign(document.createElement(tag),{textContent:text,className:cls})
 function button(text,onclick,on=false){
  const b=make('button',text)
  b.onclick=onclick
  if(on)b.setAttribute('aria-current','true')
  return b
 }
 let list=[],doc,observer,tick,title='',talking=false
 const pm=make('section','','historyPM')
 const avatar=make('img'),who=make('strong','阿程')
 who.append(make('small','高级产品经理'))
 const speak=button('开始讲解',play),pick=button('选讲 ›',()=>map(true))
 pm.append(avatar,who,speak,pick)
 $('#notes').prepend(pm)
 function stop(){
  doc=null
  observer?.disconnect()
  cancelAnimationFrame(tick)
  silence()
 }
 function silence(){
  if(talking)window.speechSynthesis?.cancel()
  talking=false
  speak.textContent='开始讲解'
 }
 function reset(){
  const old=current.id!=='1.6'
  document.body.classList.toggle('archive',old)
  $('#chapters').replaceChildren()
  $('#chapters').hidden=!old
  if(!old)return
  avatar.src=data.guide.presenter
  activeFlow=null
  position=0
  title=''
  list=[]
 }
 // Only expose source boards present in this product. Before 1.4 there is no live router.
 function boards(){
  const routes=new Map()
  function add(name,path,group,hint=''){
   const keys=path.map(String)
   if(keys.some(k=>!data.pics[k]))return
   routes.set(name,{name,group,hint,version:current.id,nodes:keys.map(key=>({key,label:pages[key]||name}))})
  }
  add(tabletFlow?'平板首页':'首页',[tabletFlow?73:10],'首页')
  const releases=data.versions.slice(releaseOrder.indexOf(current.id))
  for(const f of flows){
   if(!releases.some(v=>v.features[data.product].includes(f.name)))continue
   if(f.nodes.every(n=>/^\d+$/.test(n.key)))add(f.name,f.nodes.map(n=>n.key),f.group,f.hint)
  }
  if(tabletFlow){
   add('照片预览与优化',[73,61,113,117,100],'智能陪护')
   add('语音唤醒与指令',[73,61],'智能陪护')
   if(['1.2','1.3'].includes(current.id)){
    add('视频播放',[73,63,104,106,107,108,110],'智能陪护')
    add('原视频播放',[73,63,104,106,108,109],'智能陪护')
   }
  }else{
   add('关怀记录',[10,83,90,94],'主动关怀')
   add('系统设置',[10,83,96],'我的')
   add('关于我们',[10,83,102],'我的')
   add('告警记录与详情',[10,15,17],'首页')
   for(const id of [41,44,45,50,53,54])add(pages[id],id===41?[10,41]:[10,41,id],'健康监测')
  }
  for(const [name,id] of Object.entries(current.entries[data.product])){
   const path=tabletFlow?({73:[73],119:[73,63,119],113:[73,61,113],104:[73,63,104]})[id]:({10:[10],83:[10,83],96:[10,83,96]})[id]
   add(name,path||[tabletFlow?73:10,id],'本次更新',({
    '设置 · 版本与更新':'打开机器人设置，选择「版本与更新」查看版本说明。',
    '检查更新':'在「我的」中点击「检查更新」查看版本信息。',
    '视频代入':'先选择视频，再分析人物、选择角色并添加照片。',
    '系统设置':'可更改账号和隐私设置，或开启消息推送。「关于我们」位于「我的」。',
    '记录查询':'选择要查看的记录类型，再打开具体记录。'
   })[name]||'')
  }
  return [...routes.values()].reverse()
 }
 function start(win){
  if(current.id==='1.6')return false
  doc=win.document
  list=hasGuide()?flows.filter(f=>releaseOrder.indexOf(f.version)>=releaseOrder.indexOf(current.id)||current.id==='1.5'&&f.group==='电子相框'):boards()
  const [,encoded,index]=location.hash.split('/')
  const f=list.find(x=>encodeURIComponent(x.name)===encoded)
  if(!hasGuide()){
   observer=new MutationObserver(sync)
   observer.observe(doc.querySelector('main'),{attributes:true,attributeFilter:['data-board']})
   if(f)jump(f,f.nodes[index]?Number(index):f.nodes.length-1)
   else sync()
  }else if(f&&f.nodes[index])navigateFlow(f,Number(index))
  else if(f)enterFeature(f)
  refresh()
  return true
 }
 function jump(f,i){
  if(!doc||!f.nodes[i])return
  activeFlow=f
  position=i
  const key=Number(f.nodes[i].key)
  if(tabletFlow&&key>=106&&key<=110&&['1.2','1.3'].includes(current.id)){
   doc.defaultView.go(104)
   doc.querySelector('#sheet button[aria-pressed]')?.click()
   doc.defaultView.go(106)
   doc.querySelector('[aria-label="角色1"]')?.click()
   if(key===110)doc.defaultView.go(107)
  }
  doc.defaultView.go(key)
  if(tabletFlow&&f.name==='设置 · 版本与更新')doc.querySelector('[aria-label="设置"]')?.click()
  sync()
 }
 function sync(){
  const key=doc.querySelector('main').dataset.board
  if(!key)return
  let f=activeFlow
  if(!f)f=list.find(x=>x.name===(tabletFlow?'平板首页':'首页')&&x.nodes[0].key===key)
  if(!f?.nodes.some(n=>n.key===key))f=list.find(x=>x.nodes.at(-1).key===key)||list.find(x=>x.nodes.some(n=>n.key===key))
  const name=f?.name==='设置 · 版本与更新'?f.name:pages[key]||'画板 '+key
  activeFlow=f||{name,group:'当前页面',nodes:[{key,label:name}]}
  position=activeFlow.nodes.findIndex(n=>n.key===key)
  describe(0,name,position===activeFlow.nodes.length-1&&f?.hint||(!['首页','平板首页','我的','健康监测','设置'].includes(name)&&descriptions[name])||'查看'+name+'，可打开编号了解操作位置。')
  drawFlow()
 }
 function menu(){
  const q=$('.flowHead input').value.trim().toLowerCase(),box=$('#flowList')
  box.replaceChildren()
  for(const g of new Set(list.map(f=>f.group))){
   const row=make('div')
   for(const f of list.filter(f=>f.group===g)){
    if(![g,f.name,'v'+current.id,...f.nodes.map(n=>n.label)].join(' ').toLowerCase().includes(q))continue
    const b=button(f.name,()=>navigateFlow(f,f.nodes.length-1),f===activeFlow)
    tagVersion(b,f)
    row.append(b)
   }
   if(row.childElementCount)box.append(make('h3',g),row)
  }
 }
 function note(t){title=t;refresh()}
 function refresh(){
  if(!doc)return
  cancelAnimationFrame(tick)
  tick=requestAnimationFrame(update)
 }
 function update(){
  const f=activeFlow,n=f?.nodes[position]
  if(!doc||!n)return
  silence()
  const scenes=$('#chapters')
  scenes.hidden=false
  const siblings=list.filter(x=>x.group===f.group)
  if(!siblings.includes(f))siblings.unshift(f)
  scenes.replaceChildren(...siblings.map(x=>button(x.name,()=>navigateFlow(x,0),x===f)))
  scenes.scrollLeft=Math.max(0,scenes.querySelector('[aria-current]').offsetLeft-80)
  $('#flowTitle').textContent=f.group||f.name
  if(list.includes(f)&&!f.contextOnly)history.replaceState(null,'','#v'+current.id+'/'+encodeURIComponent(f.name)+'/'+position)
  const detail=$('#details')
  detail.querySelectorAll('.historyMeta,.historyRoute').forEach(x=>x.remove())
  const root=doc.querySelector('main'),img=root.querySelector('#sheet>img,main>img')
  if(img&&!img.complete)img.addEventListener('load',refresh,{once:true})
  const meta=make('small','','historyMeta')
  meta.textContent=(tabletFlow?'平板':'家人 App')+' · V'+current.id+' · '+(/^\d+$/.test(n.key)?'画板 '+n.key:n.label)
  if(img&&img.naturalWidth&&img.getBoundingClientRect().width&&/^\d+$/.test(n.key))meta.textContent+=' · '+img.naturalWidth+' × '+img.naturalHeight+' px'
  detail.prepend(meta)
  const next=f.nodes[position+1]?.label
  const route=make('div','','historyRoute')
  route.append(make('b','入口　'),f.nodes[position-1]?.label||n.label,make('br'),make('b','去向　'),next||'本场景结束')
  const panel=[...root.querySelectorAll('[role=dialog],#panel,[data-login-step],.artboard')].filter(x=>x.getBoundingClientRect().width).at(-1)||root
  const rows=[]
  for(const anchor of panel.querySelectorAll('button:not([disabled]),input')){
   const label=(anchor.getAttribute('aria-label')||anchor.title||anchor.placeholder||anchor.textContent).trim()
   const rect=anchor.getBoundingClientRect()
   if(!label||label.length>24||!rect.width||!rect.height||rows.some(r=>r.label===label))continue
   if(rect.top>=0&&rect.bottom<=doc.documentElement.clientHeight&&!anchor.contains(doc.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))continue
   const rule=({
    '全屏':'切换通话画面的显示大小。','麦克风':'关闭后对方听不到本端声音，再次点击恢复。','扬声器':'切换声音外放状态。','摄像头':'开启或关闭本端视频。','挂断':'结束当前通话，返回通话前的页面。','邀请成员':'选择其他家人并发送邀请，当前通话保持连接。',
    '我的':'打开个人资料和常用功能。','消息':'查看系统消息、紧急消息和消息记录。','检查更新':'查看当前版本的更新说明。','设置':'打开平板设置。','返回':'回到上一页。','取消':'关闭当前操作。'
   })[label]||(label===next?'进入下一步，查看'+next+'。':({返回:'回到上一页。',首页:'返回本端首页。',取消:'关闭当前操作。'})[label]||descriptions[label]?.split('|')[0]||'在「'+title+'」中点选「'+label+'」。')
   rows.push({anchor,label,rule})
   if(rows.length===6)break
  }
  pageMarkers.bind(root,rows)
  detail.append(route)
 }
 function play(){
  if(talking)return silence()
  const fallback=()=>{silence();speak.textContent='朗读失败 · 重试'}
  if(!window.speechSynthesis)return fallback()
  const text=[$('#details strong')?.textContent,$('#details p')?.textContent,$('.historyRoute')?.innerText].filter(Boolean).join('。')
  const voice=new SpeechSynthesisUtterance(text)
  voice.lang='zh-CN'
  voice.onend=silence
  voice.onerror=e=>{if(e.error!=='canceled'&&e.error!=='interrupted')fallback()}
  talking=true
  speak.textContent='停止朗读'
  speechSynthesis.speak(voice)
 }
 speak.title='浏览器朗读当前页说明'
 function map(narrate=false){
  const dialog=$('#frameMap'),index=$('.mapIndex'),panel=$('.mapPanel'),select=$('#frameMap select')
  if(!doc)return
  const items=list.includes(activeFlow)||!activeFlow?list:[activeFlow,...list]
  index.replaceChildren();select.replaceChildren()
  $('#frameMap header span').textContent='V'+current.id+' · '+nameOfProduct+(narrate===true?' · 选择节点朗读':'')
  function show(f){
   panel.replaceChildren()
   select.value=items.indexOf(f)
   for(const b of index.querySelectorAll('button'))b.removeAttribute('aria-current')
   const selected=index.querySelectorAll('button')[items.indexOf(f)]
   selected.setAttribute('aria-current','true')
   selected.scrollIntoView({block:'nearest'})
   for(const x of [f,...items.filter(a=>a!==f&&a.group===f.group)]){
    const card=make('section','','mapCard'),row=make('div','','historyPath')
    x.nodes.forEach((n,i)=>{
     if(i)row.append('→')
     const b=button(n.label,()=>{
      dialog.close()
      navigateFlow(x,i)
      if(narrate===true)requestAnimationFrame(()=>requestAnimationFrame(play))
     },x===activeFlow&&i===position)
     b.prepend(make('small',(tabletFlow?'平板':'App')+' · '+(i+1)))
     row.append(b)
    })
    card.append(make('h4',x.name),row,make('p',x.hint||''))
    panel.append(card)
   }
   panel.scrollTop=0
  }
  let group
  items.forEach((x,i)=>{
   if(group!==x.group)index.append(make('h3',group=x.group||'当前页'))
   const b=button(x.name,()=>show(x))
   b.append(make('span',x.nodes.length))
   index.append(b)
   select.append(new Option(x.name,i))
  })
  select.addEventListener('change',change,true)
  function change(e){e.stopImmediatePropagation();show(items[select.value])}
  dialog.addEventListener('close',()=>select.removeEventListener('change',change,true),{once:true})
  dialog.showModal()
  show(activeFlow||items[0])
 }
 return {reset,start,stop,jump,menu,refresh,note,map}
})()
