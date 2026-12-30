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
 // WALK_CONTROLS
 function stop(){
  if(activeFlow?.walk){activeFlow=null;position=0;$('.flowHead input').value=''}
  scope15.selectedIndex=0
  scope15.remove()
  admin15.remove()
  doc=null
  observer?.disconnect()
  cancelAnimationFrame(tick)
  silence()
 }
 function silence(){
  voice15=null
  if(talking)window.speechSynthesis?.cancel()
  talking=false
  speak.textContent='开始讲解'
 }
 function reset(){
  document.body.classList.toggle('walk15',current.id==='1.5')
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
  let [,encoded,index]=location.hash.split('/')
  const peripheral='小林外设设备管理'
  if(!tabletFlow&&[peripheral,'数据同步','智能硬件管理'].some(label=>encodeURIComponent(label)===encoded)){
   encoded=encodeURIComponent(current.id==='1.7'?'同步记录':peripheral)
   if(current.id==='1.7'&&(!index||index==='0'))index='1'
   if(current.id==='1.4'&&!list.some(f=>f.name===peripheral)){
    const entry=flows.find(f=>f.name===peripheral)
    if(entry)list.push(entry)
   }
  }
  if(['1.9','2.0'].includes(current.id)){
   pm.append(scope15)
   scope15.onchange=silence
   list=flows.filter(f=>f.guard&&!!f.points===(current.id==="2.0"))
   const f=list.find(x=>encodeURIComponent(x.name)===encoded)||list[0]
   navigateFlow(f,f.nodes[index]?Number(index):entryStep(f))
   return true
  }
  if(current.id==='1.8'){
   list=current.features[data.product].map(name=>flows.find(f=>f.group==='消息通知'&&f.name===name))
   const f=list.find(x=>encodeURIComponent(x.name)===encoded)||list[0]
   navigateFlow(f,f.nodes[index]?Number(index):encoded?entryStep(f):0)
   return true
  }
  if(current.id==='1.7'){
   pm.append(scope15)
   scope15.onchange=silence
   list=current.features[data.product].map(name=>flows.find(f=>f.name===name))
   const f=list.find(x=>encodeURIComponent(x.name)===encoded)||list.find(x=>encodeURIComponent(x.group)===encoded)||list[0]
   navigateFlow(f,f.nodes[index]?Number(index):start17(f))
   refresh()
   return true
  }
  if(current.id==='1.5'&&!fullMode&&init15(win,encoded,index))return true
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
   if(key>=108&&f.nodes.some(n=>n.key==='107'))doc.defaultView.go(107)
   if(key>=109)doc.defaultView.go(108)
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
 function releaseItems(){
  if(current.id==='1.5'&&!fullMode)return list.filter(f=>f.walk)
  const names=Object.keys(current.entries[data.product])
  return list.filter(f=>current.features[data.product].includes(f.name)||names.includes(f.name))
 }
 function start17(f){
  if(current.id!=='1.7'||!list.includes(f))return 0
  if(f.group==='健康报表')return f.name==='周期概览'?2:3
  return tabletFlow&&!['设备与数据','解绑设备'].includes(f.name)?2:1
 }
 // Direct links show the selected feature. Sequential playback skips shared entry screens.
 function entryStep(f){
  if(f.guard)return 0
  if(current.id==='1.8')return f.name==='消息中心'?1:2
  if(current.id==='1.7'||f.walk)return start17(f)
  return f.nodes.length-1
 }
 function tour(f){
  if(fullMode||!doc||!f||current.id==='1.6')return null
  const items=releaseItems().filter(x=>!x.contextOnly&&x.nodes.length)
  const index=items.indexOf(f)
  if(index<0)return null
  return {index,total:items.length,prev:items[index-1],next:items[index+1]}
 }
 function firstStep(f){
  if(current.id==='1.8'&&list.includes(f))return f.name==='消息中心'?0:f.name==='屏保通知'?1:2
  return start17(f)
 }
 function crossScene(dir){
  const route=tour(activeFlow)
  if(!route)return false
  const other=dir>0?route.next:route.prev
  if(!other)return false
  navigateFlow(other,dir>0?firstStep(other):other.nodes.length-1)
  return true
 }
 function menu(){
  const q=$('.flowHead input').value.trim().toLowerCase(),box=$('#flowList')
  box.replaceChildren()
  if(current.id==='1.7'){
   const grid=make('div','','releaseFeatures')
   for(const g of ['健康管理','健康报表']){
    const options=list.filter(f=>f.group===g)
    const match=options.find(f=>[g,f.name,'v1.7',...f.nodes.map(n=>n.label)].join(' ').toLowerCase().includes(q))
    if(!match)continue
    const b=button(g,()=>navigateFlow(match,start17(match)),activeFlow?.group===g)
    tagVersion(b,match)
    grid.append(b)
   }
   if(grid.childElementCount)box.append(make('h3','V1.7 本次更新 · '+grid.childElementCount+' 个功能'),grid)
   else box.textContent='没有匹配的功能'
   return
  }
  if(current.id==='1.5'&&!fullMode)return menu15(q,box)
  for(const g of new Set(releaseItems().map(f=>f.group))){
   const row=make('div')
   for(const f of releaseItems().filter(f=>f.group===g)){
    if(![g,f.name,'v'+current.id,...f.nodes.map(n=>n.label)].join(' ').toLowerCase().includes(q))continue
    const b=button(f.name,()=>navigateFlow(f,current.id==='1.8'?entryStep(f):f.nodes.length-1),f===activeFlow)
    tagVersion(b,f)
    row.append(b)
   }
   if(row.childElementCount)box.append(make('h3',current.id==='1.8'?'V1.8 本次更新 · 消息通知':g),row)
  }
 }
 function note(t){if(activeFlow?.guard&&!playing15&&talking)silence();title=t;refresh()}
 function refresh(){
  if(!doc)return
  cancelAnimationFrame(tick)
  tick=requestAnimationFrame(update)
 }
 function update(){
  const f=activeFlow,n=f?.nodes[position]
  if(!doc||!n)return
  if(!f.guard&&!f.walk&&current.id!=='1.7')silence()
  const scenes=$('#chapters')
  scenes.hidden=false
  const siblings=releaseItems().filter(x=>x.group===f.group)
  if(!siblings.includes(f))siblings.unshift(f)
  scenes.replaceChildren(...siblings.map(x=>button(x.name,()=>navigateFlow(x,entryStep(x)),x===f)))
  scenes.scrollLeft=Math.max(0,scenes.querySelector('[aria-current]').offsetLeft-80)
  const routeInfo=tour(f)
  $('#flowTitle').textContent=f.group||f.name
  const progress=$('#releaseProgress')
  progress.hidden=!routeInfo
  if(f.guard&&routeInfo){
   const count=items=>items.reduce((sum,item)=>sum+item.nodes.length,0)
   progress.textContent='本版 '+(count(list.slice(0,routeInfo.index))+position+1)+' / '+count(list)+' 步'
  }else if(routeInfo)progress.textContent='本版场景 '+(routeInfo.index+1)+' / '+routeInfo.total
  if(list.includes(f)&&!f.contextOnly)history.replaceState(null,'','#v'+current.id+'/'+encodeURIComponent(f.name)+'/'+position+(f.walk?'/walk':''))
  const detail=$('#details')
  detail.querySelectorAll('.historyMeta,.historyRoute').forEach(x=>x.remove())
  const root=doc.querySelector('main'),img=root.querySelector('#sheet>img,main>img')
  if(img&&!img.complete)img.addEventListener('load',refresh,{once:true})
  const meta=make('small','','historyMeta')
  meta.textContent=(n.client||(tabletFlow?'平板':'家人 App'))+' · V'+current.id+' · '+(/^\d+$/.test(n.key)?'画板 '+n.key:n.label)
  if(img&&img.naturalWidth&&img.getBoundingClientRect().width&&/^\d+$/.test(n.key))meta.textContent+=' · '+img.naturalWidth+' × '+img.naturalHeight+' px'
  detail.prepend(meta)
  const options=decisions(f).find(([i])=>i===position)?.[1]
  const next=f.name==='屏保通知'&&position===2?'点击通知进入对应服务，关闭则继续屏保。':options?options.map(([label,to])=>label+' → '+(typeof to==='string'?to:to.flow.nodes[to.i].label)).join('；'):f.nodes[position+1]?.label
  const route=make('div','','historyRoute')
  route.append(make('b',f.guard?'当前角色　':'入口　'),f.points?(tabletFlow?'任务参与者 · 平板':'家庭用户 · 安卓 App'):f.guard?(tabletFlow?'手表佩戴者 · 平板':'监护人 · 安卓 App'):f.nodes[position-1]?.label||n.label,make('br'),make('b',f.guard?'下步演示　':'去向　'),next||(routeInfo?.next?'下一场景 · '+routeInfo.next.name:routeInfo?'本版体验完成':'本场景结束'))
  if(f.guard){
   const area=root.querySelector('.g19Overlay')||root.querySelector('.g19Inbox')||root.querySelector('.g19')||root
   const rows=[...area.querySelectorAll('[data-note]')].filter(a=>a.getBoundingClientRect().width).map(anchor=>{
    const [label,rule]=anchor.dataset.note.split('|')
    return {anchor,label,rule}
   })
   if(n.view==='home'){
    const label=tabletFlow?'健康管理':'健康监测'
    const anchor=root.querySelector('[aria-label="'+label+'"],[title="'+label+'"]')
    if(anchor)rows.push({anchor,label,rule:'从首页进入'+label+'，选择手表健康看护。'})
   }
   pageMarkers.bind(root,rows)
   detail.append(route)
   return
  }
  const panel=[...root.querySelectorAll('[role=dialog],#panel,[data-login-step],.artboard,#frame16,.noticeBanner')].filter(x=>x.getBoundingClientRect().width).at(-1)||root
  const rows=[]
  const focus15=f.walk&&target15(f.nodes[position+1]?.control)
  if(focus15)rows.push({anchor:focus15,label:f.nodes[position+1].label,rule:$('#flowHint').textContent})
  if(n.client!=='后台')for(const anchor of panel.querySelectorAll('button:not([disabled]),input')){
   const label=(anchor.getAttribute('aria-label')||anchor.title||anchor.placeholder||anchor.textContent).trim()
   const rect=anchor.getBoundingClientRect()
   if(!label||label.length>24||!rect.width||!rect.height||rows.some(r=>r.label===label||r.anchor===anchor))continue
   if(rect.top>=0&&rect.bottom<=doc.documentElement.clientHeight&&!anchor.contains(doc.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))continue
   const rule=({
    '消息通知':'查看五类消息，红点表示仍有未读。','全部已读':'清除当前用户的全部未读标记，保留记录。','查看屏保通知':'直接打开对应服务并标记已读。','关闭通知':'继续展示待机相框，保留未读。',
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
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fallback()
  const text=[activeFlow?.walk?activeFlow.name:'',$('#details strong')?.textContent,$('#details p')?.textContent,$('.historyRoute')?.innerText].filter(Boolean).join('。')
  const voice=new SpeechSynthesisUtterance(text)
  voice.lang='zh-CN'
  voice15=voice
  voice.onend=()=>{
   if(voice15!==voice)return
   const scope=scope15.selectedIndex
   if(!scope||!activeFlow?.walk&&!activeFlow?.guard&&current.id!=='1.7')return silence()
   let f=activeFlow,i=position+1
   if(i>=f.nodes.length){
    f=list[list.findIndex(x=>x.name===f.name)+1];i=current.id==='1.7'&&f?start17(f):0
    if(!f||scope===1||scope===2&&f.group!==activeFlow.group)return silence()
   }
   playing15=true
   try{current.id==='1.7'||f.guard?navigateFlow(f,i):walk(f,i)}finally{playing15=false}
   if(activeFlow!==f||position!==i)return fallback()
   talking=false
   requestAnimationFrame(()=>requestAnimationFrame(()=>{if(voice15===voice)play()}))
  }
  voice.onerror=e=>{if(voice15===voice&&e.error!=='canceled'&&e.error!=='interrupted')fallback()}
  talking=true
  speak.textContent='停止朗读'
  try{speechSynthesis.speak(voice)}catch{fallback()}
 }
 speak.title='浏览器朗读当前页说明'
 // Decision edges come from the versioned handlers. A string target is an
 // outcome, never a shortcut that confirms a destructive action or grants access.
 function decisions(f){
  const sets=[]
  const at=(key,...paths)=>{
   const i=f.nodes.findIndex(n=>n.key===key||n.step===key)
   if(i>=0)sets.push([i,paths])
  }
  const link=(flow,i)=>({flow,i})
  const find=(name,key)=>{
   const flow=list.find(x=>x.name===name)
   const i=flow?.nodes.findIndex(n=>n.key===key)
   return i>=0?link(flow,i):null
  }
  if(tabletFlow&&[onboarding,phoneOnly,faceLogin].includes(f)){
   at(6,['手机号',link(onboarding,2)],['面容 ID',link(faceLogin,2)])
   at(7,['已录入','验证通过，直接进入首页'],['未录入',link(onboarding,3)])
   at(10,['取消','进入首页，不录入面容'],['去录入',link(onboarding,4)])
   at(13,['修改照片',link(onboarding,5)],['确定','保存面容并进入首页'])
   at(9,['识别成功','进入首页'],['未匹配',link(onboarding,2)],['取消识别',link(faceLogin,2)])
  }
  if(!tabletFlow&&f===onboarding)at(5,['录入面容','保存资料，平板可用面容登录'],['跳过录入','保存资料，平板可用手机号登录'])
  if(tabletFlow){
   at('139',['摔倒呼救',find('摔倒呼救示例','141')||'查看摔倒呼救'],['姿态异常',find('姿态异常示例','140')||'查看姿态异常'])
   at('119',['生成音乐',find('生成音乐','120')||'开始生成'],['历史记录',find('音乐历史','122')||'查看音乐历史'],['更换音色','选择系统或自定义音色'])
   at('98',['老照片合照',find('图片生成','96')||'查看合照'],['照片清晰化',find('照片优化','100')||'查看优化后的照片'])
   at('117',['再拍一张',find('照片预览与优化','113')||'重新拍摄'],['照片优化',find('照片预览与优化','100')||'查看优化结果'],['查看原图','放大预览本次照片'])
  }else if(!hasGuide()){
   at('77',['系统消息',find('系统消息','79')||'查看系统消息'],['紧急消息',find('紧急消息','80')||'查看紧急消息'],['消息记录',find('消息记录','81')||'查看消息记录'])
   at('90',['分场景开关',find('分场景开关','91')||'按场景设置'],['免打扰时段',find('免打扰时段','92')||'调整午休或夜间设置'],['关怀记录',find('关怀记录','94')||'查看记录'])
   at('96',['隐私设置',find('隐私设置','105')||'调整隐私选项'],['消息推送','开启或关闭消息推送'],...(current.id==='1.3'?[]:[['关于我们','查看应用信息']]))
  }
  if(hasGuide()){
   if(f.nodes.at(-1).key==='健康监测')at('健康监测',['当日无记录','显示空状态，可切换日期'],['当日有记录','查看所选指标和测量明细'])
   if(tabletFlow){
    if(f.nodes.at(-1).key==='设备管理')at('设备管理',['已绑定待连接','点击连接设备，确认后连接，取消返回列表'],['添加新硬件',find('添加并连接硬件','蓝牙添加')||'搜索附近设备并配对'],['已连接','查看详情或同步数据'])
    at('添加智能硬件',['设备可用','选择设备并确认配对'])
   }else{
    at('告警记录',['有告警',find('告警记录与详情','告警详情')||'查看告警详情'],['无告警','显示暂无告警'],['呼救通话','查看呼救记录'])
    at('告警详情',['健康监测','打开当前用户的健康数据'],['联系家人','有通话权限时打开通话聊天'])
    at('切换用户',['选中家人','首页切换至所选家人的数据'],['管理设备',find('管理小林机器人','管理设备')||'打开设备列表'])
    at('用户管理',['有管理权限','可设置默认用户或移除用户'],['联系人','按授权查看，不能移除用户'])
    at('智能硬件管理',['有设备',find('智能硬件管理','设备详情')||'查看设备详情'],['添加硬件',find('添加智能硬件','添加智能硬件')||'选择硬件类型'])
    at('设备详情',['已连接','查看小林同步的指标'],['待连接','在小林平板连接后再同步'])
    at('确认绑定',['确定','绑定成功，等待平板连接'],['取消','返回添加智能硬件'])
    at('管理设备',['我管理的','可编辑名称、移除设备'],['我看护的','仅查看，无法编辑或移除'])
    at('联系人详情',['管理员','编辑权限与关联用户'],['联系人','按授权范围查看'])
    at('自定义音色克隆',['导入音频','导入示例音频并试听'],['录制音频',find('导入或录制音频','录制音频')||'添加录制并试听'])
   }
   for(const key of ['移除设备','移除用户','解绑设备']){
    const result={'移除设备':'移除小林，清空设备侧名单、面容与记录','移除用户':'解除用户与小林的关联，保留历史和硬件','解绑设备':'断开设备，保留历史测量记录'}
    at(key,['取消','返回原页面，保留关联'],['确认',result[key]])
   }
   const revised=current.id==='1.5'
   const voice=find('语音通话','语音通话'),video=find('视频通话','视频通话')||find('多方通话','视频通话')
   if(voice&&video)at(tabletFlow&&revised?'通话聊天':'选择通话方式',['语音通话',voice],['视频通话',video],
     ...(tabletFlow&&revised?[['多人通话',find('多方通话','选择联系人')||'选择联系人']]:[]))
   if(revised)at('选择联系人',['未选联系人','不可发起通话'],['勾选后','发起语音或视频通话'])
   for(const key of ['语音通话','视频通话']){
    const dest=find(key,'邀请成员')||(key==='视频通话'&&find('多方通话','邀请成员'))
    at(key,...(revised?[['自动接通','进入通话，可切换麦克风和扬声器']]:[]),
     [revised?'邀请成员':'有多人权限',dest||'打开邀请列表'],['挂断',tabletFlow&&revised?find('通话记录','通话记录')||'查看通话记录':'查看呼叫记录'])
   }
   if(revised)at('邀请成员',['未选择','发送按钮不可用'],['发送邀请','等待对方接受邀请'],['取消','返回原通话'])
   else at('邀请成员',['受邀人加入','未满九方时加入当前通话'],['受邀人拒绝','保持原通话'])
   if(revised&&tabletFlow)at('待机相框',['暂无照片','显示内置风景'],['已有分享','打开照片聊天或停在这张'],['收到分享','查看新照片，有原声时可收听'])
  }
  if(!tabletFlow)at('15',['摔倒监测',find('摔倒监测示例','17')||'查看摔倒告警'],['体征异常',find('体征异常示例','18')||'查看体征告警'])
  if(tabletFlow&&['1.2','1.3','1.4','1.5'].includes(current.id)){
   at('104',['未选择视频','人物分析按钮不可用'],['选择后分析',find('视频播放','106')||find('原视频播放','106')||'选择视频中的角色'])
   at('107',['未添加照片','添加人脸照片后才能继续'],['已添加照片',find('视频播放','108')||'生成预览'])
   if(f.nodes.some(n=>n.key==='107'))at('108',['原视频',find('原视频播放','109')||'播放原视频'],['角色替换后',find('视频播放','110')||'播放替换预览'])
   at('106',['视频预览',find('原视频播放','108')||'预览原视频'],['选择角色',find('视频播放','107')||'添加面容照片'])
  }
  return sets
 }
 // The guided demo can visit mutually exclusive states. Select the corresponding
 // controls by name, keeping their original indices for previews and narration.
 function businessRows(f){
  if(f.guard){
   const steps=Object.fromEntries(f.nodes.map(({view},i)=>[view,{flow:f,i}]))
   const home={flow:list[0],i:2}
   const g=steps
   if(f.points){
    if(g.ptDetail)return [[[g.ptEntry,g.ptHome],['累计绑定',g.ptBind],['限额活动',g.ptRank],['分享',g.ptShare],['自定义',g.ptCustom]],[[g.ptDetail],['满足条件',g.ptAward],['进度不足','继续参与'],['名额已满或已奖励','不发放']]]
    if(g.ptLogin)return [[[g.ptLogin],['首次登录',g.ptLoginAward],['当日已领',g.ptAgain],['未启用','不发放']]]
    return [[[(g.ptEntry||g.ptTasks),...(g.ptEntry?[g.ptTasks]:[]),g.ptTaskForm],['提交成功',g.ptTaskAward,g.ptLog],['未完成','补充回答'],['已完成',g.ptLog]]]
   }
   switch(f.nodes[0].view){
    case 'home':return [[[g.home,g.health,g.hub],['关闭',g.disabled],['开启',g.enabled]]]
    case 'pressure':return [
     [[home,g.pressure],['立即测量',g.manual,g.manualResult,g.pressure],['先保存时间','定时开关保持原状态'],['开启定时',g.scheduled],['取消','保留原计划']],
     [[g.scheduled],['重复时间',g.duplicate,g.edited],['有效时间',g.edited]],
     [[g.edited,g.saved],['到达测量前两分钟',g.before,g.autoMeasure,g.result],['睡眠时段','跳过此次定时测量']]]
    case 'alert':return [
     [['任一体征超限'],...[g.alert,g.respiration,g.oxygen,g.hypertension].map(step=>[step.flow.nodes[step.i].label,step,tabletFlow?g.inbox:'弹窗与通知同步送达'])],
     ...(tabletFlow?[]:[
      [['手机告警'],['查看消息',g.messageDetail,g.messageRead],['关闭弹窗',g.messageHome,g.messageBoard,g.inbox]],
      [[g.inbox],['点开告警',g.messageDetail,g.messageRead],['直接返回','保留未读']]])
    ]
    case 'wear':return tabletFlow?[
     [['持续一小时无有效数据'],['允许提醒',g.wear],['近 8 小时已提醒 3 次','本次不再提醒'],['夜间、外出或已忽略','暂停佩戴提醒']],
     [[g.wear],['数据恢复',g.recovered],['确认未恢复',g.retry,g.second],['忽略今日',g.ignored]],
     [[g.again],['选择忽略',g.ignored,g.tomorrow],['恢复同步',g.recovered]]
    ]:[[['连续一小时无有效数据'],['近 8 小时已提醒 3 次','本次不再通知'],...f.nodes.map(n=>[n.label,g[n.view],'通知家人确认状态'])]]
    case 'sleep':return [[[home,g.sleep],['保存新时段',g.sleepEdit,g.night,g.morning],['取消','保留原睡眠时段']]]
    case 'away':return [
     [[home],['手动开启',g.awayOn], [tabletFlow?'语音开启':'老人开启',g.away]],
     [[g.awayOn],['手动关闭',g.awayOff],['蓝牙重连',g.return,g.finish]]]
   }
  }
  const {name,nodes}=f
  const at=(control,label)=>{
   const i=nodes.findIndex(n=>n.control===control||n.key===control)
   if(i<0)throw Error(name+' 缺少流程节点 '+control)
   return {flow:f,i,label}
  }
  const first={flow:f,i:0}
  if(!f.walk){
   if(!hasGuide()&&!tabletFlow&&nodes[1]?.key==='41'&&nodes.length>2)
    return [[[first,{flow:f,i:nodes.length-1}],['有记录','查看所选指标的测量记录'],['无记录','保留日期，可查看其他日期']]]
   if(!hasGuide()&&tabletFlow&&name==='生成音乐'&&nodes.some(n=>n.key==='121'))
    return [[[at('119')],['生成新作品',at('121')],['查看历史',at('122')],['更换音色','选择可用音色']]]
   if(!hasGuide()&&tabletFlow&&nodes.some(n=>n.key==='98')&&nodes.some(n=>n.key==='95')){
    const history=at('98')
    if(name==='图片生成')return [[[at('95'),at('96')],['保存作品','保留生成图片'],['查看历史',history]]]
    const restored=at('96','查看合照')
    const other=nodes.some(n=>n.key==='100')?at('100'):'查看优化后的照片'
    return [[[history],['老照片合照',restored],['照片清晰化',other]]]
   }
   if(name==='首页分页'&&tabletFlow)return [[[first],['生活服务',at('74')],['健康服务',at('273')]]]
   if(name==='日常与呼救通话'||name==='呼叫记录'&&nodes.some(n=>n.key==='呼救通话'))
    return [[[first],['日常通话',at('呼叫记录')],['呼救通话',at('呼救通话')]]]
   if(name==='提醒确认状态')return [[[at('65')],['待处理',at('待确认')],['已处理',at('已确认')]]]
   if(name==='体征阈值'&&tabletFlow&&nodes.some(n=>n.key==='89'))return [
    [[at('用户信息')],['血压',at('86')],['心率',at('87')],['血氧',at('88')]],
    [[at('89')],['保存','更新本人设置'],['放弃修改','保留原设置']]
   ]
   if(tabletFlow&&nodes.some(n=>n.control==='.healthDevice')){
    const result=[[[at('健康管理')],['点击卡片',at('设备详情')],['查看数据','直接打开测量记录'],['暂无设备','点击添加设备进行配对']]]
    if(name==='解绑设备')result.push([[at('设备详情'),at('解绑设备')],['确认',at('健康管理')],['取消',at('设备详情')]])
    return result
   }
   if(name==='屏保通知')return [[[at('73'),at('待机相框'),at('屏保通知')],...list.filter(x=>x.group==='消息通知'&&x.nodes.length===4&&x.name!=='屏保通知').map(x=>[x.name,{flow:x,i:3}]),['关闭','保留未读，继续展示相框']]]
   if(name==='消息中心'&&f.group==='消息通知')return [[[at('73'),at('消息中心')],...list.filter(x=>x.group==='消息通知'&&x.nodes.length===4&&x.name!=='屏保通知').map(x=>[x.name,{flow:x,i:2}]),['全部已读','清除红点，保留消息记录']]]
   if(name==='蓝牙连接'&&tabletFlow)return [[[at('健康管理'),at('蓝牙连接')],['待连接','核对手表后确认连接'],['已连接','可断开当前连接'],['取消','状态不变']]]
   if(name==='添加并连接硬件'&&nodes.some(n=>n.key==='蓝牙添加'))return [
    [[at('健康管理'),at('蓝牙添加','添加设备')],['切换类型',at('设备分类')],['搜索蓝牙设备',at('蓝牙搜索结果')],['未找到','检查电源，靠近平板后重新搜索']],
    [[at('蓝牙搜索结果')],['取消',at('健康管理')],['确认添加',at('添加成功')],['重新搜索','重新查找附近设备']]
   ]
   if(f.group==='硬件绑定'){
    const device={flow:f,i:nodes.length-1,label:'选择'+nodes.at(-1).key}
    if(tabletFlow)return [[[at('设备管理'),device],['可用','搜索附近设备，核对后确认配对'],['取消','保留原状态']]]
    return [[[at('智能硬件管理'),at('添加智能硬件'),device],['核对并确认','绑定成功，等待平板配对'],['编号异常','修改编号后重试'],['取消','不添加设备']]]
   }
   if(name==='连接已绑定设备')return [[[at(nodes.some(n=>n.key==='健康管理')?'健康管理':'设备管理')],['归属匹配','在平板确认连接本人已绑定的设备'],['取消','仍为待连接']]]
   if(name==='紧急呼叫 SOS')return [[[at('通话聊天'),at('紧急呼叫')],['确认呼叫','依次呼叫紧急联系人'],['取消','不拨出，返回通话聊天']]]
   if(name==='紧急来电')return [[[at('紧急呼叫')],['接听','进入通话'],['拒绝','结束本次来电']]]
   if(name==='移除联系人')return [[[at('紧急联系人'),'左滑目标联系人，点删除'],['确认删除','移除所选联系人'],['取消','保留联系人']]]
   if(name==='编辑与删除提醒')return [[[at('编辑提醒')],['保存修改','按新设置提醒'],['确认删除','移除这条提醒'],['取消','保留原提醒']]]
   if(name==='小林外设设备管理')return [[[at('小林外设设备管理')],['同步数据',at('同步完成')],['暂无设备','在平板上添加设备']]]
   return
  }
  if(f.group==='健康监测'){
   const overview=name==='健康概览'
   const metric=name.replace(/记录$/,'')
   const entry=[at('健康监测',overview?'查看设备近七天记录':'选择健康设备')]
   if(!overview&&metric!=='血氧')entry.push(at(metric))
   if(metric==='血氧')entry[0].label='查看血氧趋势'
   const result=[at('周日','查看当日趋势')]
   if(!overview)result.push(at('查看测量记录'))
   return [[entry,['有记录',...result],['未上报',at('周二','暂无当日数据'),'可改选日期']]]
  }
  if(name==='后台核查')return [[['管理员按核查目的选择视图'],['查设备',at('@admin-list')],['按机器人查',at('@admin-robot')],['查看配置',at('@admin-config')],['追溯操作',at('@admin-logs')]]]
  if(name==='日常与呼救通话')return [[[first],['日常通话',at('呼叫记录')],['呼救通话',at('呼救通话')]]]
  if(name==='智能硬件管理')return [[[at(name)],['已有硬件',at('.hwName')],['尚未绑定','选择添加智能硬件']]]
  if(name==='小林外设设备管理')return [[[at('小林外设设备管理')],['从小林同步',at('同步数据')],['暂无设备','在平板上添加设备']]]
  if(name==='解绑智能硬件'||name==='取消解绑')return [[[at('.hwName'),at('解绑设备')],
   ['确认解绑','断开设备，保留历史记录'],['取消',name==='取消解绑'?at('取消'):'保留现有连接']]]
  if(f.group==='音视频通话'){
   const call=at('通话聊天')
   const dial=at(name==='通话记录'?'@redial':nodes.some(n=>n.control==='语音通话')?'语音通话':'视频通话')
   const start=[call]
   if(name==='通话记录')start.push(at('通话记录'))
   if(name==='通话聊天')start.push(at('@search'))
   if(name==='多方通话')start.push(at('@pair','选择多位联系人'))
   start.push(dial)
   const canceled=name==='取消呼叫',before=name==='呼叫中邀请'
   const accepted=canceled?'进入通话':at('@answer')
   const hang=at('挂断',canceled?'记录为已取消':'挂断后查看记录')
   const invite=nodes.some(n=>n.control==='邀请成员')
   const rows=[[start,[before?'先接通':'对方接听',accepted],['接通前挂断',canceled?hang:'记录为已取消']]]
   if(canceled)return rows
   if(invite){
    const options=[[before?'接通前邀请':'邀请成员',at('邀请成员','选择要邀请的成员'),at('发送邀请','发出邀请')]]
    if(before)rows[0].push(...options)
    else rows.push([[accepted],...options,['直接挂断',hang]])
    rows.push([[at('发送邀请','发出邀请')],['同意加入',before?accepted:'成员加入当前通话',hang],['无人加入',before?'仍在呼叫，可挂断':'保持原通话']])
   }else rows.push([[accepted],['继续通话','按需切换麦克风或扬声器'],['结束通话',hang]])
   return rows
  }
 }
 function drawScene(x,open,narrate){
  const card=make('section','','mapCard')
  card.append(make('h4',x.name))
  const visible=(f,i)=>narrate||f.name==='首页分页'||i===f.nodes.length-1||!['11','74','基本功能第三页'].includes(f.nodes[i].key)
  function node({flow,i,label}){
   const n=flow.nodes[i]
   const here=(flow===activeFlow||flow===onboarding&&activeFlow===phoneOnly)&&
    (i===position||i<position&&flow.nodes.slice(i+1,position+1).every((_,j)=>!visible(flow,i+1+j)))
   const b=button(label||n.label,()=>open(flow,i),here)
   b.className='mapPage'
   b.dataset.scene=flow.name
   b.dataset.step=i
   b.title='打开演示 · '+flow.name+' · '+n.label
   b.dataset.client=n.client||(tabletFlow?'平板':'App')
   b.prepend(make('span',b.dataset.client+(narrate?' · '+(i+1-start17(flow)):'')))
   return b
  }
  function chain(steps){
   const el=make('div','','mapChain')
   for(const step of steps){
    if(typeof step==='string')el.append(make('div',step,'mapPage historyOutcome'))
    else el.append(node(step))
   }
   return el
  }
  function row([steps,...choices]){
   const graph=make('div','','mapChart')
   const source=chain(steps)
   if(!source.childElementCount)return
   graph.append(source)
   if(choices.length){
    const fork=make('div','','mapFork')
    source.style.flexGrow=source.childElementCount
    fork.style.flexGrow=Math.max(...choices.map(c=>c.length-1))
    for(const [condition,...targets] of choices){
     const branch=make('div','','mapBranch'),edge=make('div','','mapCondition')
     edge.append(make('span',condition))
     branch.append(edge,chain(targets))
     fork.append(branch)
    }
    graph.append(fork)
   }
   card.append(graph)
  }
  const steps=x.nodes.map((_,i)=>({flow:x,i})).slice(start17(x))
  if(narrate){
   // All operations stay selectable, without implying an order between alternatives.
   const options=make('div','','historyChoices')
   options.append(...steps.map(node))
   card.append(options)
  }else{
   const rows=current.id==='1.7'&&x.name!=='解绑设备'?null:businessRows(x)
   if(rows)rows.forEach(row)
   else{
    const paths=(current.id==='1.7'?[]:decisions(x)).sort((a,b)=>a[0]-b[0])
    let start=0
    for(const [i,choices] of paths){
     const source=steps.slice(start,i+1).filter(t=>visible(x,t.i))
     if(source.length>3){row([source.slice()]);source.splice(0,source.length-1)}
     row([source,...choices])
     start=i+1
    }
    const tail=steps.slice(start).filter(t=>visible(x,t.i))
    const linked=paths.at(-1)?.[1].some(([,t])=>t.flow?.nodes[t.i].key===x.nodes[tail[0]?.i]?.key)
    if(tail.length&&(!linked||tail.length>1))row([tail])
   }
  }
  if(x.hint)card.append(make('p',x.hint))
  return card
 }
 function map(narrate=false){
  const dialog=$('#frameMap'),index=$('.mapIndex'),panel=$('.mapPanel'),select=$('#frameMap select')
  if(!doc)return
  const focus=activeFlow===phoneOnly?onboarding:activeFlow
  const items=releaseItems()
  index.replaceChildren();select.replaceChildren()
  dialog.classList.toggle('historyPick',narrate===true)
  dialog.addEventListener('close',()=>dialog.classList.remove('historyPick'),{once:true})
  $('#frameMap header span').textContent='V'+current.id+' · '+nameOfProduct+(narrate===true?' · 选择节点朗读':'')
  const overview=current.id==='1.7'&&narrate!==true
  const title='本次迭代的完整流程'
  if(overview){
   index.append(button(title,()=>show(null)))
   select.append(new Option(title,-1))
  }
  function show(f){
   panel.replaceChildren()
   select.value=items.indexOf(f)
   for(const b of index.querySelectorAll('button'))b.removeAttribute('aria-current')
   const selected=index.querySelectorAll('button')[items.indexOf(f)+Number(overview)]
   selected.setAttribute('aria-current','true')
   selected.scrollIntoView({block:'nearest'})
   if(!f){
    index.scrollTop=0
    const intro=make('section','','mapCard')
    intro.append(make('h4',title),make('p','手表通过蓝牙向小林平板传输数据，家属 App 从小林同步记录。'),
     make('p',tabletFlow?'连接手表 → 查看指标趋势 → 选择报表周期 → 查看健康解读':'同步记录 → 查看指标趋势 → 选择报表周期 → 查看健康解读 → 保存到手机'))
    panel.append(intro)
   }
   const related=f?items.filter(a=>a!==f&&(a.group===f.group||
    tabletFlow&&f.name==='视频代入'&&['原视频播放','视频播放'].includes(a.name))):[]
   let heading
   for(const x of f?[f,...related]:items){
    if(!f&&heading!==x.group)panel.append(make('h3',heading=x.group))
    panel.append(drawScene(x,(flow,i)=>{
     dialog.close()
     navigateFlow(flow,i)
     if(narrate===true)requestAnimationFrame(()=>requestAnimationFrame(play))
    },narrate===true))
   }
   panel.scrollTop=0
  }
  let group
  items.forEach((x,i)=>{
   if(group!==x.group)index.append(make('h3',group=x.group||'当前页'))
   const b=button(x.name,()=>show(x))
   if(narrate===true)b.append(make('span',x.nodes.length-start17(x)))
   index.append(b)
   select.append(new Option(x.name,i))
  })
  select.addEventListener('change',change,true)
  function change(e){e.stopImmediatePropagation();show(items[select.value])}
  dialog.addEventListener('close',()=>select.removeEventListener('change',change,true),{once:true})
  dialog.showModal()
  if(items.length)show(overview?null:items.includes(focus)?focus:items[0])
 }
 return {speaking:()=>talking||playing15,start17,firstStep,tour,crossScene,walk,reset,start,stop,jump,menu,refresh,note,map}
})()
