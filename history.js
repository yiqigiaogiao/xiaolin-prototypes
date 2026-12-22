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
  const [,encoded,index]=location.hash.split('/')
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
 function menu(){
  const q=$('.flowHead input').value.trim().toLowerCase(),box=$('#flowList')
  box.replaceChildren()
  if(current.id==='1.5'&&!fullMode)return menu15(q,box)
  for(const g of new Set(releaseItems().map(f=>f.group))){
   const row=make('div')
   for(const f of releaseItems().filter(f=>f.group===g)){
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
  if(!f.walk)silence()
  const scenes=$('#chapters')
  scenes.hidden=false
  const siblings=releaseItems().filter(x=>x.group===f.group)
  if(!siblings.includes(f))siblings.unshift(f)
  scenes.replaceChildren(...siblings.map(x=>button(x.name,()=>navigateFlow(x,0),x===f)))
  scenes.scrollLeft=Math.max(0,scenes.querySelector('[aria-current]').offsetLeft-80)
  $('#flowTitle').textContent=f.group||f.name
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
  const next=options?options.map(([label,to])=>label+' → '+(typeof to==='string'?to:to.flow.nodes[to.i].label)).join('；'):f.nodes[position+1]?.label
  const route=make('div','','historyRoute')
  route.append(make('b','入口　'),f.nodes[position-1]?.label||n.label,make('br'),make('b','去向　'),next||'本场景结束')
  const panel=[...root.querySelectorAll('[role=dialog],#panel,[data-login-step],.artboard')].filter(x=>x.getBoundingClientRect().width).at(-1)||root
  const rows=[]
  const focus15=f.walk&&target15(f.nodes[position+1]?.control)
  if(focus15)rows.push({anchor:focus15,label:f.nodes[position+1].label,rule:$('#flowHint').textContent})
  if(n.client!=='后台')for(const anchor of panel.querySelectorAll('button:not([disabled]),input')){
   const label=(anchor.getAttribute('aria-label')||anchor.title||anchor.placeholder||anchor.textContent).trim()
   const rect=anchor.getBoundingClientRect()
   if(!label||label.length>24||!rect.width||!rect.height||rows.some(r=>r.label===label||r.anchor===anchor))continue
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
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fallback()
  const text=[activeFlow?.walk?activeFlow.name:'',$('#details strong')?.textContent,$('#details p')?.textContent,$('.historyRoute')?.innerText].filter(Boolean).join('。')
  const voice=new SpeechSynthesisUtterance(text)
  voice.lang='zh-CN'
  voice15=voice
  voice.onend=()=>{
   if(voice15!==voice)return
   const scope=scope15.selectedIndex
   if(!scope||!activeFlow?.walk)return silence()
   let f=activeFlow,i=position+1
   if(i>=f.nodes.length){
    f=list[list.findIndex(x=>x.name===f.name)+1];i=0
    if(!f||scope===1||scope===2&&f.group!==activeFlow.group)return silence()
   }
   playing15=true
   try{walk(f,i)}finally{playing15=false}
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
  if(f.walk){
   const fork={'多人视频通话':'视频通话','多人语音通话':'语音通话','取消呼叫':'语音通话','呼叫中邀请':'视频通话','取消绑定':'添加智能手表','取消解绑':'解绑智能硬件'}
   for(const x of list.filter(x=>fork[x.name]===f.name)){
    const i=x.nodes.findIndex((n,j)=>n.control!==f.nodes[j]?.control)
    if(i>0)sets.push([i-1,[[f.nodes[i].label,{flow:f,i}],[x.name,{flow:x,i}]]])
   }
   return sets
  }
  const at=(key,...paths)=>{
   const i=f.nodes.findIndex(n=>n.key===key||n.step===key)
   if(i>=0)sets.push([i,paths])
  }
  const link=(flow,i)=>({flow,i})
  const here=i=>link(f,i)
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
   if(f.name==='添加并连接硬件'&&f.nodes[2]?.key==='蓝牙添加'){
    at('附近的设备',['App 绑定匹配',here(5)],['未绑定或归属不符','不可配对，请在家人 App 核对绑定'],['重新搜索',here(3)])
    at('确认配对',['确认配对',here(6)],['取消',here(4)])
    at('正在配对',['连接成功',here(7)],['取消配对',here(4)],['绑定已失效','配对失败，可重新搜索'])
   }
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
   at('健康监测',['当日无记录','显示空状态，可切换日期'],['当日有记录','查看所选指标和测量明细'])
   if(tabletFlow){
    at('设备管理',['已绑定待连接','点击连接设备，确认后连接，取消返回列表'],['添加新硬件',find('添加并连接硬件','添加智能硬件')||'填写设备编号并添加连接'],['已连接','查看详情或同步数据'])
    at('添加智能硬件',['编号有效','添加并连接，记录归当前用户'],['重复或无效','保留表单，修改编号后重试'])
   }else{
    at('告警记录',['有告警',find('告警记录与详情','告警详情')||'查看告警详情'],['无告警','显示暂无告警'],['呼救通话','查看呼救记录'])
    at('告警详情',['健康监测','打开当前用户的健康数据'],['联系家人','有通话权限时打开通话聊天'])
    at('切换用户',['选中家人','首页切换至所选家人的数据'],['管理设备',find('管理小林机器人','管理设备')||'打开设备列表'])
    at('用户管理',['有管理权限','可设置默认用户或移除用户'],['联系人','按授权查看，不能移除用户'])
    at('智能硬件管理',['有设备',find('智能硬件管理','设备详情')||'查看设备详情'],['添加硬件',find('添加智能硬件','添加智能硬件')||'选择硬件类型'])
    at('设备详情',['已连接','查看指标或同步数据'],['待连接','在小林平板连接后再同步'])
    at('确认绑定',['确定','绑定成功，等待平板连接'],['取消','返回添加智能硬件'])
    at('管理设备',['我管理的','可编辑名称、移除设备'],['我看护的','仅查看，无法编辑或移除'])
    at('联系人详情',['管理员','编辑权限与关联用户'],['联系人','按授权范围查看'])
    at('自定义音色克隆',['导入音频','导入示例音频并试听'],['录制音频',find('导入或录制音频','录制音频')||'添加录制并试听'])
   }
   if(f.group==='硬件绑定'&&!tabletFlow&&current.id==='1.4'){
    at(f.nodes.at(-1).key,['编号未绑定','完成绑定，等待平板连接'],['编号重复','更换设备编号后重试'])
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
   if(revised)at('邀请成员',['未选择','发送按钮不可用'],['发送邀请','加入所选成员并返回通话'],['取消','返回原通话'])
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
 function drawScene(x,open){
  const card=make('section','','mapCard')
  const node=(flow,i)=>{
   const n=flow.nodes[i]
   const b=button(n.label,()=>open(flow,i),(flow===activeFlow||flow===onboarding&&activeFlow===phoneOnly)&&i===position)
   b.className='mapPage'
   b.dataset.client=n.client||(tabletFlow?'平板':'App')
   b.prepend(make('span',b.dataset.client+' · '+(i+1)))
   return b
  }
  const chain=()=>make('div','','mapChain')
  const paths=decisions(x)
  card.append(make('h4',x.name))
  // Break the preview sequence at every decision. Do not imply that optional
  // actions (e.g. inviting a caller) must follow a successful connection.
  let start=0
  function segment(end){
   if(end<start)return
   const row=chain()
   for(let i=start;i<=end;i++)row.append(node(x,i))
   const wrap=make('div','','mapChart historyLine')
   wrap.append(row)
   card.append(wrap)
   start=end+1
  }
  for(const [i,choices] of paths.sort((a,b)=>a[0]-b[0])){
   if(i-start>2)segment(i-1)
   const graph=make('div','','mapChart'),source=chain(),fork=make('div','','mapFork')
   for(let j=start;j<=i;j++)source.append(node(x,j))
   for(const [condition,target] of choices){
    const lane=make('div','','mapBranch'),edge=make('div','','mapCondition'),end=chain()
    edge.append(make('span',condition))
    end.append(typeof target==='string'?make('div',target,'historyOutcome'):node(target.flow,target.i))
    lane.append(edge,end)
    fork.append(lane)
   }
   graph.append(source,fork)
   card.append(graph)
   start=i+1
  }
  const last=x.nodes.length-1
  if(start!==last||!paths.some(([,options])=>options.some(([,t])=>t.flow===x&&t.i===last)))segment(last)
  if(x.hint)card.append(make('p',x.hint))
  return card
 }
 function map(narrate=false){
  const dialog=$('#frameMap'),index=$('.mapIndex'),panel=$('.mapPanel'),select=$('#frameMap select')
  if(!doc)return
  const focus=activeFlow===phoneOnly?onboarding:activeFlow
  const items=releaseItems()
  index.replaceChildren();select.replaceChildren()
  $('#frameMap header span').textContent='V'+current.id+' · '+nameOfProduct+(narrate===true?' · 选择节点朗读':'')
  function show(f){
   panel.replaceChildren()
   select.value=items.indexOf(f)
   for(const b of index.querySelectorAll('button'))b.removeAttribute('aria-current')
   const selected=index.querySelectorAll('button')[items.indexOf(f)]
   selected.setAttribute('aria-current','true')
   selected.scrollIntoView({block:'nearest'})
   const related=items.filter(a=>a!==f&&(a.group===f.group||
    tabletFlow&&f.name==='视频代入'&&['原视频播放','视频播放'].includes(a.name)))
   for(const x of [f,...related]){
    panel.append(drawScene(x,(flow,i)=>{
     dialog.close()
     navigateFlow(flow,i)
     if(narrate===true)requestAnimationFrame(()=>requestAnimationFrame(play))
    }))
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
  if(items.length)show(items.includes(focus)?focus:items[0])
 }
 return {walk,reset,start,stop,jump,menu,refresh,note,map}
})()
