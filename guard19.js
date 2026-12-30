// State is isolated by the person, robot and watch selected in the existing health UI.
window.guard19=(()=>{
 const views={
  home:[pad?'平板首页':'安卓首页','打开'+(pad?'健康管理':'健康监测')+'，查看本人已绑定的手表。'],
  health:[pad?'健康管理':'健康监测',pad?'在目标手表卡片右侧点击「手表健康看护」。点击手表图片或名称可查看设备详情、解绑。':'打开手表健康看护。切换使用人或设备后，各自的设置和提醒分开保存。'],
  hub:['手表健康看护',pad?'看护默认开启。外出模式仅在开启看护时可见。血压检测单独设置。':'监护人可以开关看护和外出模式，查看家人体征与提醒记录。'],
  measuring:['正在测量血压','测量完成后自动显示本次结果。'],
  pressure:['血压检测设置','开关只控制定时测量。关闭时也能调整测量次数和时间、保存计划，或立即测量一次。'],
  sleep:['夜间睡眠时段','睡眠期间只保留基础体征监测和异常告警，暂停佩戴提醒和定时血压测量。'],
  before:['血压测量提醒','每次计划测量前 2 分钟，小林会提前播报。下方可预览测量完成。'],
  result:['血压检测结果','测量结果同步至机器人本地与云端。超限时同时提醒本人和监护人。'],
  alert:['体征异常告警','任一指标超限立即告警。平板弹窗、小林播报和手表振动同步触发。家人 App 弹窗显示异常指标与数值，并保留一条消息。'],
  inbox:['看护记录','按接收时间从新到旧展示当前用户的看护记录。'],
  wear:['手表佩戴提醒','连续 1 小时没有有效体征时，家人收到 1 条提醒。小林播报 2 次，间隔 5 分钟。8 小时内最多提醒 3 次。'],
  recovered:['恢复同步','检测到正常佩戴且体征数据恢复同步，自动关闭佩戴提醒。'],
  away:['外出模式','外出期间暂停佩戴提醒和失联告警。家人收到开启消息。'],
  return:['手表已连接','蓝牙重新连接，自动关闭外出模式并通知家人。已忽略的今日提醒仍保持静默。']
 }
 const appViews=new Set(['home','health','hub','alert','inbox','wear','away','return'])
 const alerts=['心率 128 次/分','呼吸频率 30 次/分','血氧 89%','血压 162/98 mmHg']
 const wearText='检测到手表未佩戴，请佩戴好后点击确认'
 const keyFor=(p,w)=>'xl-guard19:'+p.dev+':'+p.id+':'+w
 const load=k=>JSON.parse(localStorage.getItem(k)||'null')||guardRules.initial()
 const stamp=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
 const sample=(kind,title,text,at=Date.now())=>({kind,title,text,at})
 let watch='',key='',view='hub',screen,preview=null,selected=null
 const active=()=>screen?.isConnected&&person()&&person().hw.includes(watch)&&key===keyFor(person(),watch)
 let listOffset=0,pressureDraft=null
 // Keep this form's unsaved rows across a switch change or a single reading.
 function rememberPressure(){
  if(!pad||view!=='pressure'||!active())return
  const inputs=screen.querySelectorAll('.g19Times input')
  if(inputs.length)pressureDraft={key,preview,times:Array.from(inputs,input=>input.value),top:screen.scrollTop}
 }
 function entry(host,p,s){
  if(!s||!isWatch(s)||!p.hw.includes(s)||!allowed('health',p))return
  const button=document.createElement('button')
  button.className='g19Entry'
  button.textContent='手表健康看护'
  button.dataset.note='手表健康看护|'+views.hub[1]
  if(pad){
   host.classList.add('g19WatchCard')
   button.dataset.note='手表健康看护|打开'+s+' 的看护设置，其他手表的设置不变。'
   button.setAttribute('aria-label',s+' 手表健康看护')
   host.querySelector('.healthDevice').dataset.note='设备详情|点击手表图片或名称查看 '+s+' 的详情，也可在详情中解绑。'
  }
  button.onclick=()=>{
   if(pad)listOffset=host.parentElement.scrollTop
   open('hub',s)
  }
  host.append(button)
  return true
 }
 // DELIVERY
 function send(type,value,time=Date.now()){
  const p=person()
  if(!watch||!p?.hw.includes(watch)||key!==keyFor(p,watch)||!write()||(!pad&&!['enable','away'].includes(type)))return false
  if(type==='manual'||type==='bp')rememberPressure()
  const prior=load(key)
  const state=guardRules.reduce(prior,{type,value},time)
  const different=JSON.stringify(state)!==JSON.stringify(prior)
  if(!different){
   if(preview&&['enable','away','bp'].includes(type)){
    preview=null;render(state.enabled?view:'hub')
   }
   return false
  }
  localStorage.setItem(key,JSON.stringify(state))
  if(type!=='times'&&type!=='sleep')changed(prior,state,type)
  return true
 }
 function changed(prior,state,type='remote'){
  const fresh=guardRules.added(prior,state)
  const find=kind=>fresh.find(e=>e.kind===kind)
  const alert=find('alert'),wear=find('wear'),bp=find('bp'),result=find('result')
  const status=find('away')||find('return')
  const switches=prior.enabled!==state.enabled||prior.away!==state.away
  const wasWear=prior.wear||prior.pausedWear
  const second=state.wear?.count===2&&wasWear?.count===1
  if(!pad&&!switches&&!alert&&!wear&&!status&&!prior.wear&&!state.wear&&!prior.reason&&!state.reason)return
  preview=null;selected=null
  inbox?.refresh()
  if(popup&&(!state.enabled||popup.kind==='wear'&&!state.wear||popup.kind==='bp'&&(!state.bp||result)))hidePopup()
  // An incoming alarm must leave the current board and unsaved form controls intact.
  if(!popup&&!root.querySelector('.g19Inbox')){
   if(active()){
    if(!state.enabled||switches&&view==='hub')render('hub')
    else if(pad&&type==='bp')render('pressure')
    else if(pad&&result&&type==='manual'){selected=result;render('result',{view:'manualResult',label:'手动结果',tip:'测量已完成。返回后保留原来的开关和正在编辑的时间。'})}
    else if(view==='inbox'&&fresh.length)render('inbox')
    else if(view==='hub'&&(prior.reason!==state.reason||state.ignored!==prior.ignored)){
     const body=screen.querySelector('.g19Body')
     hub(body,state)
    }
   }else if(pad&&switches&&parent.guardOnHome()){
    parent.showGuardStep('home',...views.home)
    homeControls()
   }
  }
  if(!state.enabled)return
  if(!pad&&status&&canReceive(person()))banner(status)
  if(alert)return notify('alert',state,alert)
  if(pad&&popup?.kind==='alert')return
  if(wear||pad&&state.wear&&(second||!prior.wear))return notify('wear',state,wear,{speak:!!wear||second})
  if(pad&&bp&&!state.wear)notify('bp',state,bp)
 }
 // Each guided step rebuilds a local example. Previous, next and deep links never
 // commit the example or deliver a second alert to another browser tab.
 function walk(node){
  const id=node.view
  if(['manual','manualResult'].includes(id))rememberPressure()
  else pressureDraft=null
  resetPresentation();preview=null;inbox?.resetExample()
  if(!pad&&!appViews.has(node.screen))return open('hub')
  if(['home','health'].includes(id))return open(id)
  const p=person()
  if(!p||!allowed('health',p))return users()
  watch=currentWatch()
  if(!watch)return open('hub')
  key=keyFor(p,watch)
  const live=load(key)
  if((id==='hub'||id==='pressure')&&live.enabled&&!live.wear)return open(id,watch)
  let state=guardRules.initial()
  const time=(h,m=0,days=0)=>{
   const date=new Date()
   date.setDate(date.getDate()+days);date.setHours(h,m,0,0)
   return +date
  }
  const act=(type,value,at=time(10))=>state=guardRules.reduce(state,{type,value},at)
  selected=null

  const reasons={wear:'手表未佩戴',offline:'设备离线',low:'电量不足',signal:'信号中断',again:'设备离线'}
  if(id==='disabled')act('enable',false)
  if(id==='manualResult')act('manual')
  if(['scheduled','duplicate','edited','saved','before','autoMeasure','result'].includes(id)){
   act('bp',true)
   if(['edited','saved','before','autoMeasure','result'].includes(id))act('times',['08:00','12:00','15:00','18:00'])
   if(id==='before'||id==='result')act('tick',null,time(7,58))
   if(id==='result')act('tick',null,time(8))
   if(id==='before')selected=state.events[0]
  }
  if(node.screen==='alert'){
   const index=['alert','respiration','oxygen','hypertension'].indexOf(id)
   alerts.slice(0,index+1).forEach((value,i)=>act('alert',value,time(9,i*12)))
  }
  if(node.screen==='inbox'&&id!=='finish')alerts.forEach((value,i)=>act('alert',value,time(9,i*12)))
  if(node.screen==='wear'||id==='ignored'||id==='recovered'){
   act('missing',reasons[id]||'手表未佩戴')
   if(id==='second')act('tick',null,time(10,5))
   if(id==='recovered')act('recover',null,time(10,6))
   if(id==='ignored'||id==='tomorrow')act('ignore',null,time(10,1))
   if(id==='tomorrow')act('tick',null,time(8,0,1))
  }
  if(['sleepEdit','night','morning'].includes(id))act('sleep',['23:00','07:00'])
  if(['awayOn','awayOff','away','return','finish'].includes(id)){
   act('away',true,time(9))
   if(id==='awayOff')act('away',false)
   if(id==='return'||id==='finish')act('reconnect',null,time(10))
  }
  preview=state
  if(['alert','wear','before'].includes(node.screen)){
   backdrop()
   parent.showGuardStep('home',...views.home)
   notify(node.screen==='before'?'bp':node.screen,state,selected,{node,example:true,check:id==='retry',speak:id!=='retry'})
   return
  }
  if(!pad&&node.screen==='inbox'){
   backdrop(id==='messageHome'?10:77)
   parent.showGuardStep(id,node.label,node.tip)
   if(id==='messageHome'||id==='messageBoard')return
   if(id==='messageRead')inbox.readExample(state.events[0])
   return showInbox(id==='messageDetail'?state.events[0]:null,node)
  }
  if(!pad&&['away','return'].includes(id)){
   backdrop()
   banner(state.events[0])
   parent.showGuardStep(id,node.label,node.tip)
   return
  }
  if(pad&&['recovered','ignored'].includes(id)){
   backdrop()
   return explainDismissed(id,node.label,node.tip)
  }
  render(node.screen,node)
 }
 function open(which,s){
  if(!pad&&!appViews.has(which))which='hub'
  if(!pad&&which==='inbox')return showInbox()
  resetPresentation()
  close()
  preview=null;selected=null;pressureDraft=null
  const p=person()
  if(which==='home'||which==='health'){
   window.previewBoard(pad?73:10,true)
   if(which==='health')pad?healthDevices():health(person(),currentWatch(),repaint)
   parent.showGuardStep(which,...views[which])
   return
  }
  if(!p||!allowed('health',p))return users()
  watch=s||p.hw.find(isWatch)
  key=keyFor(p,watch)
  const state=load(key)
  render(which)
  if(pad&&state.enabled&&state.wear)notify('wear',state,null,{speak:false})
 }
 function goBack(){
  if(view==='hub'){
   open('health')
   const list=root.querySelector('.healthDevices')
   if(list)list.scrollTop=listOffset
   return
  }
  if(pad&&['result','before','measuring'].includes(view)){
   selected=null
   if(active()&&pressureDraft?.key===key){
    preview=pressureDraft.preview
    return render('pressure')
   }
   return open('pressure',watch)
  }
  open('hub',watch)
 }
 const icon=(path)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+path+'"/></svg>'
 const icons={
  pressure:'M2 12h5l3-8 4 16 3-8h5',
  sleep:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  inbox:'M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8h8M8 12h8M8 16h5',
  alert:'M12 7v6m0 4h.01M10 3 1.8 18Q1 21 4 21h16q3 0 2-3L14 3q-2-3-4 0Z',
  ok:'m5 12 5 5L20 7'
 }
 const action=(id,label,cls='primary')=>'<button class="g19Btn '+cls+'" data-g="'+id+'">'+label+'</button>'
 const messages=s=>s.events.filter(e=>pad||['alert','wear','away','return'].includes(e.kind))
 function hub(body,s){
  const disabled=!write()?' disabled':''
  const toggle=(id,label,on,hint,rule)=>'<button class="g19Row" role="switch" aria-label="'+label+'" aria-checked="'+on+'" data-g="'+id+'" data-note="'+label+'|'+rule+'"'+disabled+'><span><strong>'+label+'</strong><small>'+hint+'</small></span><i></i></button>'
  const link=(id,title,value,rule)=>'<button class="g19Row" data-g="'+id+'" data-note="'+title+'|'+rule+'"><em>'+icon(icons[id])+'</em><strong>'+title+'</strong><small>'+value+'</small><b>›</b></button>'
  const live=s.enabled&&!s.reason&&!s.away
  const status=!s.enabled?'看护已关闭':s.away?'外出中':s.reason?'等待同步':'持续监测中'
  const metrics=[['心率','76','次/分','#ef566a','0,14 14,14 20,9 25,17 30,1 36,23 41,13 49,13 53,9 60,14 75,14'],['呼吸频率','16','次/分','#139f96','0,13 6,11 12,4 18,5 26,15 33,20 39,16 47,5 53,4 60,12 68,19 75,16'],['血氧','98','%','#2681fa','0,15 8,10 15,12 25,5 35,12 43,10 49,16 59,8 67,11 75,5']]
  body.innerHTML='<article class="g19Summary" data-note="基础体征|心率、呼吸频率和血氧持续监测，同步到机器人本地和云端。数值与波形为示例。"><div><span class="g19Watch"></span><strong>'+short(person())+' · '+esc(watch)+'</strong><small>'+status+'</small></div>'+
   (s.enabled?'<section>'+metrics.map(([name,num,unit,color,line])=>'<div><span>'+name+'</span><strong>'+(live?num:'—')+'</strong> <small>'+unit+'</small><svg viewBox="0 0 75 25"><polyline fill="none" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" points="'+(live?line:'0,13 75,13')+'"/></svg></div>').join('')+'</section>':'')+'</article>'+
   '<article>'+toggle('enable','手表健康看护模式',s.enabled,s.enabled?'监测日常体征，异常时立即提醒':'开启后接收体征和佩戴提醒','默认开启。关闭即停止全部看护逻辑，隐藏外出模式。')+
   (s.enabled?toggle('away','外出模式',s.away,s.away?'手表重新连接后自动关闭':'外出时暂停佩戴和失联提醒','默认关闭。开启与蓝牙重连时分别通知家人。'):'')+'</article>'+
   (s.enabled?'<article>'+(pad?link('pressure','血压检测设置',s.bp?'每天 '+s.times.length+' 次':'手动测量','手动测量或独立设置动态血压计划。')+
   link('sleep','夜间睡眠时段',s.start+' – '+s.end,'夜间不触发佩戴提醒，保留基础体征监测。'):'')+
   (canReceive(person())?link('inbox',pad?'看护记录':'看护消息',messages(s).length?messages(s).length+' 条':'','按时间查看本人看护消息。'):'')+'</article>':'')+
   '<p>'+(pad&&s.ignored?'今日已忽略佩戴提醒，次日重新判断。':s.away?(pad?'已通知家人。外出期间仍保留体征异常告警。':'已暂停佩戴和失联提醒，体征异常仍会通知您。'):s.enabled?'数据同步至机器人本地与云端。':'开启后恢复已保存的测量计划。')+'</p>'
  body.querySelector('.g19Watch').style.backgroundImage='url("'+ (pics.healthDevices||pics[55]) +'")'
 }
 function outcome(body,s){
  const result=selected||s.events.find(item=>item.kind==='result')
  body.innerHTML='<article class="g19Notice"><em>'+icon(icons.ok)+'</em><span>'+short(person())+' · '+esc(watch)+'</span><strong data-note="血压检测结果|测量完成后，结果同步到本地与云端。">'+esc(result?.text||'暂无检测结果')+'</strong><p>已同步至机器人和云端</p>'+action('back','返回血压设置')+'</article>'
 }
 function render(which,node=null){
  if(!pad&&!appViews.has(which))return open('hub')
  close();view=which
  const s=preview||load(key)
  const title=views[view][0]
  const blocked=!watch||(!s.enabled&&view!=='hub')||(!write()&&['pressure','sleep'].includes(view))
  screen=document.createElement('section')
  screen.className='artboard g19'+(pad?' isTablet':'')
  screen.dataset.view=view
  screen.dataset.step=node?.view||view
  screen.onpointerdown=screen.onpointerup=e=>e.stopPropagation()
  route=goBack
  screen.innerHTML='<header><button data-g="back" aria-label="返回">‹</button>'+title+'<span></span></header><div class="g19Body"></div>'
  root.append(screen)
  const body=screen.lastElementChild
  if(blocked)body.innerHTML='<article class="g19Notice"><strong>'+(!watch?'请先绑定智能手表':!s.enabled?'手表健康看护模式已关闭':'请联系监护人设置')+'</strong>'+action('hub','返回')+'</article>'
  else if(view==='hub')hub(body,s)
  else if(view==='measuring'){
   body.innerHTML='<article class="g19Notice"><em>'+icon(icons.pressure)+'</em><strong data-note="测量中|测量完成后展示结果，超限同步告警。">'+(node.view==='manual'?'手动测量中':'08:00 定时测量中')+'</strong><progress aria-label="测量进度"></progress><p>正在读取手表数据</p>'+action('back','取消测量','soft')+'</article>'
  }
  else if(pad&&['pressure','sleep'].includes(view)){
   const draft=view==='pressure'&&pressureDraft?.key===key?pressureDraft:null
   pressureDraft=null
   guardSettings(body,view,s,send,goBack,draft)
   if(draft)screen.scrollTop=draft.top
   if(node?.view==='duplicate'){
    body.querySelector('.g19Add').click()
    const field=body.querySelector('.g19Times div:last-child input')
    field.value='12:00';field.dispatchEvent(new Event('input'));field.blur()
   }
   if(['duplicate','edited'].includes(node?.view))screen.scrollTop=screen.scrollHeight
  }
  else if(view==='inbox'){
   const records=messages(s).length?messages(s):[
    sample('alert','体征异常告警',alerts[0]),sample('return','手表已连接','老人手表已连接，关闭外出模式',Date.now()-3600000),
    sample('away','外出模式已开启','老人开启了外出模式，请留意',Date.now()-5400000)]
   body.innerHTML=records.map(e=>'<article class="g19Log"><small>'+new Date(e.at).toLocaleDateString('zh-CN')+' '+stamp(e.at)+'</small><strong>'+esc(e.title)+'</strong><p>'+esc(e.text)+'</p></article>').join('')
   body.firstChild.dataset.note='看护记录|按时间倒序展示，首次体验使用示例记录。'
  }else outcome(body,s)
  const status={
   enabled:pad?'小林已开启手表健康看护':'已开启手表健康看护',
   saved:'测量计划已保存 · 每天 4 次',recovered:'手表已连接，体征数据已恢复同步',
   ignored:'今日已忽略佩戴提醒',night:'23:00 · 睡眠时段内，佩戴提醒已暂停',
   morning:'07:00 · 睡眠时段结束，恢复日间看护',
   awayOn:'已开启外出模式',awayOff:'已关闭外出模式',
   away:pad?'小林已开启外出模式，已通知家人':'',return:pad?'手表蓝牙已连接，外出模式已关闭':'',
   finish:pad?'已恢复日常看护':''
  }[node?.view]
  if(status&&!blocked){
   const bar=document.createElement('div')
   bar.className='g19Status';bar.textContent=status;bar.dataset.note=node.label+'|'+node.tip
   body.prepend(bar)
  }
  screen.onclick=e=>{
   const id=e.target.closest('[data-g]')?.dataset.g
   if(!id)return
   if(id==='back')return goBack()
   if(id==='hub')return open(watch?'hub':'health',watch)
   if(id==='enable'||id==='away')return send(id,!(id==='enable'?s.enabled:s.away))
   open(id,watch)
  }
  const tip=blocked?body.querySelector('strong').textContent:node?.tip||views[view][1]
   +(preview||view==='before'||view==='result'&&!s.events.includes(selected)?' 当前为场景预览，不改变已保存的设置。':'')
  parent.showGuardStep(node?.view||view,node?.label||title,tip)
  if(!pad||!watch||!write())return
  if(view==='hub')homeControls(s)
  if(view==='pressure'&&s.bp)parent.scenario('预览提前提醒',()=>{
   rememberPressure()
   const time=new Date()
   const [h,m]=s.times[0].split(':')
   time.setHours(+h,+m-2,0,0)
   const demo=guardRules.reduce({...s,prompted:''},{type:'tick'},+time)
   const e=demo.events.find(e=>e.kind==='bp'&&e.at===+time)
   if(e)return notify('bp',demo,e,{example:true})
   parent.showGuardStep('pressure',views.pressure[0],'本次提醒或测量在睡眠时段内，将跳过。')
  })
 }
 function missing(reason){
  const state=load(key)
  if(state.away||state.ignored||guardRules.quiet(state)){
   const page=active()?view:'home'
   parent.showGuardStep(page,'佩戴提醒已暂停',(state.away?'外出中':state.ignored?'今日已忽略':'当前为睡眠时段')+'，未触发佩戴提醒。')
   homeControls()
   return
  }
  if(state.wear)return notify('wear',state,null,{speak:false})
  send('missing',reason)
  if(!load(key).wear){
   const page=active()?view:'home'
   parent.showGuardStep(page,'佩戴提醒已达上限','这块手表在过去 8 小时内已提醒 3 次，本次不再发出佩戴提醒。体征异常仍会立即告警。')
   homeControls()
  }
 }
 window.addEventListener('storage',e=>{
  const p=person(),s=currentWatch()
  if(!s||!e.newValue||!allowed('health',p)||e.key!==keyFor(p,s))return
  key=e.key;watch=s
  const prior=JSON.parse(e.oldValue||'null')||guardRules.initial()
  changed(prior,JSON.parse(e.newValue))
 })
 function link(p,s,connected){
  if(!pad||!isWatch(s)||p?.id!==person()?.id||!p.hw.includes(s))return
  watch=s;key=keyFor(p,s)
  if(!connected)return send('loss','设备离线')
  send('reconnect')
  // This action follows a successful simulated measurement, not just pairing.
  send('sample')
 }
 return {open,walk,entry,mount:onMount,back:backFromAlert,previewing:()=>!!preview,link}
})()
