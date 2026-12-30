function fullModeEnabled(){return fullMode}
function currentNotificationRelease(){return ['1.8','1.9'].includes(current?.id)||fullMode}
function guardSpeaking(){return historyGuide.speaking()}
function guardOnHome(){return current.id==='1.9'&&activeFlow?.nodes[position]?.view==='home'}
function guardReturn(){
 const restore=captureNotes()
 return ()=>{
  restore()
  $('#details').querySelectorAll('.numberedNotes,.historyMeta,.historyRoute').forEach(n=>n.remove())
  historyGuide.refresh()
 }
}
function showGuardStep(view,title,tip){
 const f=flows.find(f=>f.guard&&f.nodes.some(n=>n.view===view))
 if(!f)return
 activeFlow=f;position=f.nodes.findIndex(n=>n.view===view)
 const old=travel
 travel=true
 tip=tip||f.nodes[position].tip;try{describe(0,title,tip);drawFlow(fullMode?'':tip)}finally{travel=old}
}
// The full tour also runs V1.6. Its family scenes must not trigger the timed V1.8 demo.
function inFamilyFrameTour(){return fullMode&&activeFlow?.group==='电子相框'}
function opensHealthScene(){return current.id==='1.7'}
function currentHealthRelease(){return opensHealthScene()||currentNotificationRelease()}
const tabletFlow=data.product==='tablet',pages=tabletFlow?tabletPages:appPages
const {flows,homeKey,homeFlow,onboarding,faceLogin,phoneOnly}=makeFlows(data,pages)
let activeFlow,position=0,travel=false
function phoneBranch(known){
 if(travel||!tabletFlow)return
 activeFlow=known?phoneOnly:onboarding
 position=2
 drawFlow(known?'验证码登录后直接进入首页，无需刷脸。':'登录后可跳过面容录入，直接进入首页。')
}
function drawFlow(message){
 historyGuide.refresh()
 if(!activeFlow)return
 $('#flowHint').hidden=tabletFlow&&activeFlow.nodes[0]?.step===0
 const {nodes,name,hint}=activeFlow
 const first=Math.min(position,historyGuide.start17(activeFlow))
 const stepNumber=position-first+1
 $('#flowTitle').textContent=activeFlow.displayName||name;tagVersion($('#flowTitle'),activeFlow)
 $('#flowCount').textContent=stepNumber+' / '+(nodes.length-first)
 const tour=historyGuide.tour(activeFlow)
 const end=position===nodes.length-1
 $('#flowPrev').disabled=position<=first&&!tour?.prev
 $('#flowNext').disabled=end&&!tour?.next&&activeFlow!==phoneOnly
 $('#flowNext').textContent=activeFlow===phoneOnly?'登录':end&&tour&&!tour.next?'已完成':'下一步'
 $('#flowNext').title=end&&tour?.next?'下一场景 · '+tour.next.name:''
 const bar=$('#flowBar')
 bar.max=nodes.length-first;bar.value=stepNumber
 const row=$('#flowSteps')
 row.replaceChildren()
 nodes.forEach(({label,step},i)=>{
  if(i<first)return
  const button=document.createElement('button')
  button.innerHTML='<i>'+(i-first+1)+'</i>'
  const text=label==='本人记录'?'更多记录':label
  if(fullMode){
   const client=document.createElement('span'),stepName=document.createElement('span')
   client.className=tabletFlow?'elder':'family'
   client.textContent=tabletFlow?'平板':'App'
   stepName.className='stepLabel'
   stepName.textContent=text
   button.append(client,stepName)
  }else button.append(text)
  if(activeFlow.contextOnly)button.disabled=true
  if(i===position)button.setAttribute('aria-current','step')
  if(i<position)button.className='past'
  button.onclick=()=>navigateFlow(activeFlow,i)
  row.append(button)
 })
 const focus=row.children[position-first]
 const left=focus.getBoundingClientRect().left-row.getBoundingClientRect().left
 row.scrollLeft+=left-(row.clientWidth-focus.clientWidth)/2
 const atShares=fullMode&&tabletFlow&&nodes[position]?.key==='电子相框'
 const shareHint=atShares?'点照片看原图和聊天，或切换到「我的喜欢」「时光相册」。':''
 $('#flowHint').textContent=message||shareHint||hint||nodes[position]?.tip||'点击步骤可预览页面，具体操作在设备内完成。'
 if(fullMode)fullWalk.native(activeFlow,position,message)
}
function followFlow(step,title){
 if(!travel&&current.id==='1.9'){
  if(title===pages[homeKey]||title===(tabletFlow?'健康管理':'健康监测')||title.startsWith('健康监测 · ')){
   activeFlow=flows.find(f=>f.guard);position=title===pages[homeKey]?0:1;drawFlow()
   return
  }
 }
 if(travel||!hasGuide()||(current.id==='1.5'&&activeFlow?.walk))return
 if(current.id==='1.7'){
  const items=current.features[data.product].map(name=>flows.find(f=>f.name===name))
  const report=$('iframe').contentDocument.querySelector('.report17')
  let f,i
  if(report){
   const [days,offset]=report.dataset.period.split(':').map(Number)
   const name=title==='健康报表'?(offset?'历史对比':'周期概览'):title.replace(/详情$/,'').replace(/^(正在解读|完整报告)$/,'综合解读')
   f=items.find(x=>x.name===name)
   if(f)i=title==='健康报表'?(offset||days===30?3:2):f.nodes.findIndex(n=>n.label===title)
  }else if(title.startsWith('健康监测 · ')){
   f=items.find(x=>x.name==='指标趋势')
   i=Math.max(tabletFlow?2:1,f.nodes.findIndex(n=>n.label===title.split(' · ')[1]))
  }else{
   f=items.find(x=>x.name===title)||items.find(x=>x.nodes.some(n=>n.label===title))
   if(f)i=f.nodes.findIndex(n=>n.label===title)
  }
  if(f&&i>=0){activeFlow=f;position=i;drawFlow()}
  return
 }
 if(current.id==='1.8'&&!step){
  const scenes=flows.filter(f=>f.group==='消息通知')
  const scene=title===pages[homeKey]?(scenes.includes(activeFlow)&&position===0?activeFlow:scenes[0]):scenes.find(f=>f===activeFlow&&f.nodes.some(n=>n.label===title))||scenes.find(f=>f.nodes.some(n=>n.label===title))
  if(scene){
   activeFlow=scene
   position=scene.nodes.findIndex(n=>n.label===title)
   drawFlow()
   return
  }
 }
 if(step||title==='扫码绑定小林'){
  activeFlow=step===8||step===9?faceLogin:onboarding;position=Math.max(0,activeFlow.nodes.findIndex(n=>n.step===step))
  drawFlow()
  return
 }


 const match=n=>n.label===title||title.startsWith(n.label+' · ')
 if(title===pages[homeKey])activeFlow=homeFlow
 const exact=flows.filter(f=>f.nodes.some(n=>n.label===title))
 const choices=exact.length?exact:flows.filter(f=>f.nodes.some(match))
 // Stay on the parent step while previewing a photo, a chat or a period.
 if(fullMode&&activeFlow?.group==='电子相框'&&!choices.length&&$('iframe').contentDocument.querySelector('#frame16'))return
 if(!choices.includes(activeFlow)){
  activeFlow=choices.find(f=>f.name===title)||choices.find(f=>match(f.nodes.at(-1)))||choices[0]
 }
 if(!activeFlow){
  activeFlow={name:title,nodes:[{label:title,key:title}],contextOnly:true}
 }
 position=activeFlow.nodes.findIndex(n=>n.label===title)
 if(position<0)position=activeFlow.nodes.findIndex(match)
 drawFlow()
}
// Resolve navigation using the same labels as the live controls. Only timed
// transitions and prepared media previews can advance without a click.
const entries=tabletFlow?{
 74:'切换首页',273:'切换首页',29:'机器人 Wi-Fi 连接',41:'主动关怀设置',61:'语音唤醒',
 86:'体征阈值',87:'心率',88:'血氧',89:'保存',98:'历史记录',100:'照片清晰化',
 109:'原视频',110:'角色替换后',113:'小林，帮我拍张照',120:'生成音乐',122:'历史记录',
 137:'如何保持血压稳定',141:'摔倒呼救',163:'干锅土豆片',166:'视频',208:'舌诊',
 216:'切换对照',218:'换一组 1/5',219:'换一组 2/5',220:'换一组 3/5',221:'换一组 4/5'
}:{11:'切换功能',77:'消息',84:'语言切换',42:'血氧记录'}
const timedBoards=new Set(['96','117','121','209','210','214'])
function parentHardwareNote(type){
 describe(0,'添加'+type,'选择设备类型，搜索附近设备，核对设备编号和被看护人后在小林平板确认配对。')
}
function previewBluetooth(){return travel}
function navigateFlow(flow,index){
 if(current.id==='1.5'&&flow?.walk)return historyGuide.walk(flow,index)
 if(frameGuide.active())frameGuide.leave()
 if(!flow?.nodes[index]||flow.contextOnly)return
 const win=$('iframe').contentWindow
 hideMenu();dismiss()
 if(flow.guard){
  const n=flow.nodes[index]
  travel=true
  try{(flow.points?win.points:win.guard19).walk(n)}finally{travel=false}
  return
 }
 if(!hasGuide())return historyGuide.jump(flow,index)
 if(typeof win.visitStep!=='function')return
 if(flow===onboarding||flow===faceLogin||flow===phoneOnly){
  activeFlow=flow;position=index;drawFlow()
  // The first screens are shared by phone and face login. Keep the selected route.
  travel=true
  try{win.visitStep(flow.nodes[index].step)}finally{travel=false}
  return
 }
 const panel=win.document.querySelector('.report17')
 if(current.id==='1.7'&&panel&&flow.group==='健康报表'&&index>=2&&
    (index===2&&flow!==activeFlow||flow===activeFlow&&index===position-1&&!['周期概览','历史对比'].includes(flow.name))){
  travel=true
  try{
   if(flow===activeFlow&&flow.name==='综合解读'&&index===3)panel.restartReport()
   else if(flow===activeFlow)panel.querySelector('header button').click()
   else panel.overview()
   activeFlow=flow;position=index;drawFlow()
  }finally{travel=false}
  return
 }
 const prior=activeFlow
 // A detail or chat may have replaced the controls on the current frame step.
 const inFrame=fullMode&&flow.group==='电子相框'&&win.document.querySelector('#frame16')
 const reportStep=current.id==='1.7'&&panel&&flow.group==='健康报表'&&prior!==flow&&index>=3
 const start=reportStep?3:prior===flow&&index===position+1&&!inFrame?index:0
 travel=true
 try{
  if(reportStep)panel.overview(prior?.name==='历史对比'||flow.name==='历史对比')
  // Leave the simulated contact preview when switching tasks. Real permissions still apply.
  if(!start&&prior!==flow&&!tabletFlow)win.document.querySelector('.previewExit')?.click()
  activeFlow=flow
  if((fullMode||current.id!=='1.6')&&!start)position=0
  for(let i=start;i<=index;i++){
   const from=flow.nodes[i-1]?.key
   const {key,label,control=key==='100'&&from==='117'?'照片优化':key==='12'&&from==='17'?'查看监控':entries[key]||label}=flow.nodes[i]
   const doc=win.document
   if(tabletFlow&&flow.name==='多方通话'&&key==='视频通话'&&from==='选择联系人'){
    const options=[...doc.querySelectorAll('.pick17[aria-pressed=false]')]
    if(!doc.querySelector('.pick17[aria-pressed=true]'))options.slice(0,2).forEach(b=>b.click())
   }
   if(control.startsWith('pair:'))doc.querySelector('.pairShade')?.preview(control.slice(5));else if(control==='noticeIdle')win.previewStandby();else if(control==='noticePop')win.previewNotice();else if(control==='reportReady'){doc.querySelector('.report17')?.finishReport?.()}else if(control==='btResult'){doc.querySelector('#care')?.onfound?.()}else if(pages[key]&&(!i||tabletFlow&&(timedBoards.has(key)||['106','107','108'].includes(key)))){
    win.previewBoard(Number(key),i===0)
   }else if(control==='pickHardware'&&(fullMode||current.id==='1.5')&&!tabletFlow){
    const item=doc.querySelector('button[aria-label="'+key+'"]')
    if(!item){drawFlow('请选择支持的设备。');return}
    item.click()
   }else if(control==='pickHardware'){
    if(!tabletFlow){
     const devices=[...doc.querySelectorAll('.artboard button[aria-label]')]
     const pick=name=>devices.find(b=>b.getAttribute('aria-label')===name)
     const tile=pick(key)||pick('智能手表')
     if(!tile){drawFlow('请先打开添加智能硬件页面。');return}
     tile.click()
    }
    const kind=doc.querySelector('#kind')
    if(!kind){drawFlow('请先选择有硬件管理权限的用户。');return}
    kind.value=key
    parentHardwareNote(key)
    kind.onchange=()=>parentHardwareNote(kind.value)
   }else{
    if(key==='自定义音色克隆'){
     const select=doc.querySelector('select[aria-label="IP音色选择"]')
     if(select){select.value='自定义音色';select.dispatchEvent(new win.Event('change'))}
    }
    const buttons=[...doc.querySelectorAll('main button,main input[type=range]')].filter(b=>b.getClientRects().length&&!b.disabled)
    const named=btn=>[btn.title,btn.getAttribute('aria-label'),btn.textContent.trim()].includes(control)
    let target
    if(!tabletFlow&&key==='11'&&doc.querySelector('.basicPager'))target=doc.querySelector('.basicPager [aria-label="基本功能第2页"]')
    else if(control==='frameVoice')target=[...$('#flowActions').querySelectorAll('button')].find(b=>b.textContent==='模拟语音指令')
    else if(control==='触发紧急来电')target=$('#flowActions .action')
    else if(control.startsWith('.'))target=doc.querySelector(control)
    else if(control==='查看详情'&&doc.querySelector('.report17'))target=buttons.find(named)
    else if(current.id==='1.7'&&['查看数据','蓝牙连接'].includes(control))target=buttons.find(b=>named(b)&&b.closest('article')?.querySelector('[aria-label^=智能手表]'))||buttons.find(named)
    else if(flow.group==='消息通知')target=buttons.find(named)
    else target=buttons.reverse().find(named)||[...document.querySelectorAll('#details .frameCommands button')].find(named)
    if(!target||target.getAttribute('aria-disabled')==='true'){
     drawFlow('请在当前页面操作「'+label+'」，部分步骤需要相应权限或已有记录。')
     return
    }
    if(flow.group==='平板首页与设置'&&['音量','人脸追踪','AI水印','跌倒检测'].includes(key)){
     target.scrollIntoView({block:'center'});target.focus()
    }else target.click()
    if(['版本与更新','检查更新','音量','人脸追踪','AI水印','跌倒检测'].includes(key))describe(0,label,flow.hint||'检查当前版本，查看是否有可用更新。')
   }
   position=i
  }
  drawFlow()
 }finally{travel=false}
}

function enterFeature(f){
 if(f.guard)return navigateFlow(f,0)
 if(current.id==='1.6'&&f.group==='电子相框'&&frameGuide.enter(f.name))return
   let at=f.nodes.findIndex(n=>n.label===f.name||n.label===f.name.replace(' SOS',''))
   if(at<0&&f.group!=='硬件绑定')at=f.nodes.findIndex((n,i)=>i>0&&!['11','74','273','63','52','83','77'].includes(n.key)&&f.name.includes(n.label))
   const entry={'舌诊':'208','舌形与舌质对照':'215','健康关注与调理建议':'223','照片预览与优化':'117','个人资料与体征阈值':'用户信息','体征阈值':'86','用户管理':'用户信息','音色管理':'音色管理','设置默认用户':'用户管理','添加联系人':'添加紧急联系人','切换登录用户':'手机号登录','编辑与删除提醒':'编辑提醒','提醒确认状态':'待确认','录制声音':'录制声音','管理自定义音色':'管理','导入或录制音频':'自定义音色克隆','日常与呼救通话':'呼叫记录','联系人权限与关联':'编辑联系人','联系人关联管理':'编辑联系人','原视频播放':'109'}
   const key=entry[f.name]
   if(key&&f.nodes.some(n=>n.key===key))at=f.nodes.findIndex(n=>n.key===key)
   if(f.name==='添加并连接硬件'&&f.nodes[2]?.key==='蓝牙添加')at=2
   if(at<0)at=f.nodes.length-1
   if(['联系人视角','多方通话','语音通话','视频通话'].includes(f.name))at=Math.max(0,f.nodes.findIndex(n=>['联系人详情','选择通话方式','选择联系人',f.name].includes(n.label)))
   if((fullMode||current.id==='1.5')&&['视频通话','语音通话'].includes(f.name))at=f.nodes.findIndex(n=>n.label===f.name)
   navigateFlow(f,f===onboarding?0:at)
}

// 最近一次功能变更。版本号取自各端发布记录，历史画板保留首版标记。
const updated=new Map()
const releaseOrder=data.versions.map(v=>v.id)
for(const v of data.versions){
 for(const name of v.features[data.product]){
  if(!updated.has(name))updated.set(name,v.id)
 }
}
for(const f of flows)f.version=updated.get(f.name)||latest.id
function selectReleaseFlows(){
 for(const f of flows){
  const releases=data.versions.slice(releaseOrder.indexOf(current.id))
  f.version=releases.find(v=>v.features[data.product].includes(f.name))?.id||updated.get(f.name)||latest.id
  f.originalGroup??=f.group
  f.group=current.id==='1.7'&&current.features[data.product].includes(f.name)&&f.originalGroup!=='健康报表'?'健康管理':f.originalGroup
  f.originalNodes??=f.nodes
  f.nodes=f.originalNodes
  // Keep the original flow key for old links and the family App.
  if(tabletFlow&&f.group==='电子相框'){
   const label=current.id==='1.6'?photoViews.title:'电子相框'
   if(f.name==='电子相框')f.displayName=label
   f.nodes=f.nodes.map(n=>n.key==='电子相框'?{...n,label}:n)
  }
  if(tabletFlow&&f.nodes.at(-1)?.key==='167')f.name=current.id==='1.6'?'我的照片':'照片'
  if(tabletFlow&&current.id==='1.6'&&f.nodes.some(n=>n.key==='167')){
   f.nodes=f.nodes.map(n=>n.key==='167'?{...n,label:'我的照片',control:'我的照片'}:n)
  }
  f.originalHint??=f.hint
  f.hint=f.originalHint
  if(tabletFlow&&f.group==='硬件绑定')f.hint='在平板搜索附近的设备，核对编号后确认配对。'
  if(['1.4','1.6','1.7','1.8','1.9'].includes(current.id)&&tabletFlow&&f.name==='添加并连接硬件'){
   f.nodes=[...flows.find(x=>x.name==='健康管理').nodes,
    {key:'蓝牙添加',label:'蓝牙添加',control:'＋ 添加设备'},
    {key:'设备分类',label:'设备分类',control:'pair:menu'},
    {key:'蓝牙搜索结果',label:'蓝牙搜索结果',control:'pair:found'},
    {key:'添加成功',label:'添加成功',control:'pair:success'}]
   f.hint='选择分类并搜索蓝牙设备，未找到时可重新搜索。确认添加后点完成返回健康管理。'
  }
  if(['1.4','1.6','1.7','1.8','1.9'].includes(current.id)&&tabletFlow&&['健康监测','健康数据与同步','设备管理','解绑设备','连接已绑定设备'].includes(f.name)){
   f.nodes=flows.find(item=>item.name==='健康管理').nodes.slice()
   if(['健康监测','健康数据与同步'].includes(f.name))f.nodes.push({key:'健康监测',label:'健康监测',control:'查看数据'})
   if(['设备管理','解绑设备'].includes(f.name)){
    f.nodes.push({key:'设备详情',label:'设备详情',control:'.healthDevice'})
    if(f.name==='解绑设备')f.nodes.push({key:'解绑设备',label:'解绑设备'})
    f.hint='点击要管理的设备卡片，进入详情后可解绑。确认后返回健康管理，取消则回到详情。'
   }
  }
  if(fullMode&&tabletFlow&&f.name==='可信知识'){
   f.nodes=[f.nodes[0],{key:'74',label:pages[74]},{key:'273',label:pages[273]},...f.nodes.slice(1)]
  }
  if(current.id!=='1.5'&&current.id!=='1.8'&&(!fullMode||f.group==='电子相框'))continue
  if(f.group==='电子相框'){
   if(current.id==='1.8')continue
   if(!tabletFlow&&f.name!=='相框互动'){
    f.nodes=f.nodes.filter(n=>!['11','基本功能第三页'].includes(n.key)).map(n=>n.key==='选择照片'?{...n,control:'选择照片'}:n)
    f.hint='在首页打开电子相框，点击「选择照片」后可添加配文或原声。'
   }
   if(tabletFlow){
    f.nodes=f.nodes.map(n=>n.control==='frameVoice'?{...n,control:'模拟语音指令'}:n)
    if(['待机相框','回看与新消息'].includes(f.name))f.hint='已有分享时可停在当前照片、继续轮播或查看聊天。新照片送达后可打开查看。'
    if(f.name==='时光相册')f.hint='打开时光相册，选择想重温的故事。'
   }
  }
  if(!tabletFlow){
   if(f.group==='硬件绑定'){
    const radar=f.nodes.at(-1).key==='毫米波雷达'
    f.nodes=[...f.nodes,{key:'确认绑定',label:'确认绑定',control:radar?'确定':'识别设备码'}]
   }
   continue
  }
  if(f.name==='通话聊天')f.nodes=f.nodes.slice(0,3)
  if(f.name==='语音通话')f.nodes=f.nodes.filter(n=>n.label!=='选择通话方式')
  if(f.name==='多方通话')f.nodes=[...f.nodes.slice(0,3),{key:'选择联系人',label:'选择联系人',control:'多人通话'},{key:'视频通话',label:'视频通话'}]
 }
}
function tagVersion(el,f){
 delete el.dataset.version
 if((current.id==='1.5'&&f.walk)||current.features[data.product].includes(f.name)){
  el.dataset.version='V'+current.id
  if(el.tagName==='BUTTON')el.setAttribute('aria-label',el.textContent)
 }
}
function watchWalkthrough(){
 const box=document.createElement('section')
 box.className='watchGuide'
 const peer=tabletFlow?'app':'tablet'
 const target='健康管理'
 const steps=['平板 · 健康管理 → 添加设备 → 搜索附近设备','核对设备和被看护人 → 确认配对','手表通过蓝牙传输测量记录 → 小林平板接收','App · 小林外设设备管理 → 同步数据 → 查看记录']
 for(const [i,text] of steps.entries()){
  const row=document.createElement('p')
  row.textContent=(i+1)+'　'+text
  box.append(row)
 }
 const link=document.createElement('a')
 link.href='../'+peer+'/#v1.7/'+encodeURIComponent(target)
 link.target='_blank';link.rel='noopener'
 link.textContent='打开'+(tabletFlow?' App ':'平板')+target+' ↗'
 box.append(link)
 const details=$('#details')
 details.querySelector('.watchGuide')?.remove()
 details.append(box)
 box.scrollIntoView({block:'nearest'})
}
function menuItems(){
 if(current.id==='1.7')return historyGuide.menu()
 if(current.id==='1.5'&&!fullMode)return historyGuide.menu()
 if(!hasGuide())return historyGuide.menu()
 const list=$('#flowList'),query=$('.flowHead input').value.trim().toLowerCase()
 list.replaceChildren()
 // Use the selected release's catalogue order for both walkthroughs and live entries.
 const features=current.features[data.product],featured=new Map()
 if(current.id==='1.6')frameGuide.menu(featured,query)
 let section,buttons
 function appendToGroup(name,button){
  if(section!==name){
   section=name
   const title=document.createElement('h3');title.textContent=name
   buttons=document.createElement('div');list.append(title,buttons)
  }
  buttons.append(button)
 }
 for(const f of flows){
  if(current.id==='1.6'&&f.group==='电子相框')continue
  if(!fullMode&&!features.includes(f.name))continue

  if(![features.includes(f.name)?'V'+current.id:'',f.name,f.group,f.hint,...f.nodes.map(n=>n.label)].join(' ').toLowerCase().includes(query))continue
  const b=document.createElement('button')
  b.textContent=f.name;tagVersion(b,f)
  if(!frameGuide.active()&&f===activeFlow)b.setAttribute('aria-current','true')
  b.title=(features.includes(f.name)?'V'+current.id+' · ':'')+f.nodes.map(n=>n.label).join(' → ')
  b.onclick=()=>{
   enterFeature(f)
  }
  if(features.includes(f.name))featured.set(f.name,b)
  else appendToGroup(f.group,b)
  if((fullMode||current.id!=='1.6')&&(f===onboarding||f===faceLogin))f.nodes.forEach(({label},i)=>{
   if(f===faceLogin&&i<2)return
   if(query&&!('v'+f.version).includes(query)&&!f.name.includes(query)&&!label.includes(query))return
   const jump=document.createElement('button')
   jump.textContent=(i+1)+' · '+label
   jump.onclick=()=>navigateFlow(f,i)
   appendToGroup(f.group,jump)
  })
 }
 if(featured.size){
  const title=document.createElement('h3'),grid=document.createElement('div')
  title.textContent=(fullMode?'最新功能 · ':'V'+current.id+' 本次更新 · ')+featured.size+(current.id==='1.6'?' 个功能':' 项')
  grid.className='releaseFeatures'
  for(const name of features)if(featured.has(name))grid.append(featured.get(name))
  list.prepend(title,grid)
 }
 if(!list.childElementCount)list.textContent='没有匹配的功能'
 list.scrollTop=0
 $('#flowMenu').scrollTop=0
}
function hideMenu(){
 $('#flowMenu').hidden=true
 $('#flowPick').setAttribute('aria-expanded','false')
}
$('#flowPick').onclick=()=>{
 if(!$('#flowMenu').hidden)return hideMenu()
 $('#flowMenu').hidden=false
 $('#flowPick').setAttribute('aria-expanded','true')
 $('.flowHead input').value=''
 menuItems()
 if(matchMedia('(pointer:fine)').matches)$('.flowHead input').focus({preventScroll:true})
}
$('.flowHead input').oninput=menuItems
$('#flowClose').onclick=hideMenu
$('#flowPrev').onclick=()=>{
 if(frameGuide.active())return frameGuide.move(-1)
 if((position===historyGuide.firstStep(activeFlow)||position===0)&&historyGuide.crossScene(-1))return
 navigateFlow(activeFlow,position-1)
}
$('#flowNext').onclick=()=>{
 if(position===activeFlow.nodes.length-1&&historyGuide.crossScene(1))return
 if(frameGuide.active())return frameGuide.move(1)
 const doc=$('iframe').contentDocument
 const layer=doc.querySelector('[data-login-step]')
 const step=activeFlow.nodes[position]?.step
 if(tabletFlow&&layer&&Number(layer.dataset.loginStep)===step){
  const label={0:'下一步',6:'下一步',7:'登录',8:'开始面容 ID 登录',10:'去录入',11:'开始添加',12:'拍照'}[step]
  const next=layer.querySelector('button[aria-label="'+label+'"]')
  if(next){next.click();return}
 }
 navigateFlow(activeFlow,position+1)
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#dock'))hideMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideMenu()})
