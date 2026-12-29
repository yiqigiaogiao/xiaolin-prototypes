// State is isolated by the person, robot and watch selected in the existing health UI.
window.guard19=(()=>{
 const views={
  home:[pad?'平板首页':'安卓首页','打开'+(pad?'健康管理':'健康监测')+'，查看本人已绑定的手表。'],
  health:[pad?'健康管理':'健康监测','打开手表健康看护。切换使用人或设备后，各自的设置和提醒分开保存。'],
  hub:['手表健康看护',pad?'看护默认开启。外出模式仅在开启看护时可见。血压检测单独设置。':'监护人可以开关看护和外出模式，查看家人体征与提醒记录。'],
  measuring:['正在测量血压','测量完成后自动显示本次结果。'],
  pressure:['血压检测设置','动态血压监测默认关闭。可单独手动测量，也可开启定时测量并调整次数和时间。'],
  sleep:['夜间睡眠时段','睡眠期间只保留基础体征监测和异常告警，暂停佩戴提醒和定时血压测量。'],
  before:['血压测量提醒','小林在每次计划测量前 2 分钟语音提醒。下方可预览测量完成。'],
  result:['血压检测结果','测量结果同步至机器人本地与云端。超限时同时提醒本人和监护人。'],
  alert:['体征异常告警','任一指标超限立即告警。机器人语音和手表震动同步触发，家人 App 收到异常指标和数值。'],
  inbox:['看护记录','按接收时间从新到旧展示当前用户的看护记录。'],
  wear:['手表佩戴提醒','连续 1 小时没有有效体征时，家人收到 1 条提醒。小林播报 2 次，间隔 5 分钟。每小时最多触发 3 次。'],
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
 let watch='',key='',view='hub',screen,preview=null,selected=null,checking=false
 const active=()=>screen?.isConnected&&person()&&person().hw.includes(watch)&&key===keyFor(person(),watch)
 function entry(host,p,s){
  if(!isWatch(s)||!p.hw.includes(s)||!allowed('health',p))return
  const button=document.createElement('button')
  button.className='g19Entry'
  button.textContent='手表健康看护'
  button.dataset.note='手表健康看护|'+views.hub[1]
  button.onclick=()=>open('hub',s)
  host.append(button)
 }
 function voice(text){
  if(!pad||!window.speechSynthesis)return
  const utter=new SpeechSynthesisUtterance(text)
  utter.lang='zh-CN'
  speechSynthesis.speak(utter)
 }
 function send(type,value,time=Date.now()){
  if(!active()||!write()||(!pad&&!['enable','away'].includes(type)))return
  const prior=load(key)
  const state=guardRules.reduce(prior,{type,value},time)
  if(JSON.stringify(state)===JSON.stringify(prior)){
   if(preview&&['enable','away','bp'].includes(type)){
    preview=null;render(state.enabled?view:'hub')
   }
   return false
  }
  localStorage.setItem(key,JSON.stringify(state))
  if(type==='times'||type==='sleep')return true
  const fresh=prior.events[0]!==state.events[0]?state.events[0]:null
  changed(prior,state,fresh)
  return true
 }
 function changed(prior,state,fresh){
  if(!active())return
  preview=null;selected=null;checking=false
  if(state.wear&&prior.wear?.count!==state.wear.count)voice(wearText)
  if(!state.enabled)return render('hub')
  if(fresh){
   if(pad&&fresh.kind==='return')return render('hub')
   if(!pad&&fresh.kind==='away'&&view==='hub')banner(fresh)
   if(fresh.kind==='alert'||fresh.kind==='bp')voice(fresh.text)
   if(fresh.kind==='away'&&view==='hub')return render('hub')
   if(fresh.kind==='away'&&pad)return render('hub')
   if(fresh.kind==='bp'&&!pad)return
   selected=fresh
   return render(fresh.kind==='bp'?'before':fresh.kind)
  }
  if(pad&&state.wear)return render('wear')
  if(view==='wear'||view==='away'||view==='return'||view==='hub')return render('hub')
  render(view)
 }
 // Each guided step rebuilds a local example. Previous, next and deep links never
 // commit the example or deliver a second alert to another browser tab.
 function walk(node){
  const id=node.view
  if(!pad&&!appViews.has(node.screen))return open('hub')
  if(['home','health'].includes(id))return open(id)
  const p=person()
  if(!p||!allowed('health',p))return users()
  watch=p.hw.find(isWatch)
  if(!watch)return open('hub')
  key=keyFor(p,watch)
  const live=load(key)
  if(id==='hub'&&live.enabled&&!live.wear)return open('hub',watch)
  let state=guardRules.initial()
  const time=(h,m=0,days=0)=>{
   const date=new Date()
   date.setDate(date.getDate()+days);date.setHours(h,m,0,0)
   return +date
  }
  const act=(type,value,at=time(10))=>state=guardRules.reduce(state,{type,value},at)
  selected=null
  checking=id==='retry'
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
  if(node.screen==='alert')act('alert',alerts[['alert','respiration','oxygen','hypertension'].indexOf(id)])
  if(id==='inbox')alerts.forEach((value,i)=>act('alert',value,time(9,i*12)))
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
  render(node.screen,node)
 }
 function open(which,s){
  if(!pad&&!appViews.has(which))which='hub'
  close()
  const p=person()
  const home=()=>window.previewBoard(pad?73:10,true)
  if(which==='home'){home();parent.showGuardStep(which,...views.home);return}
  if(which==='health'){
   home()
   pad?healthDevices():health(person(),watch||undefined,repaint)
   parent.showGuardStep(which,...views.health)
   return
  }
  if(!p||!allowed('health',p))return users()
  watch=s||p.hw.find(isWatch)
  key=keyFor(p,watch)
  const state=load(key)
  preview=null;selected=null;checking=false
  // Direct links and diagram nodes preview outcomes without writing to the shared watch.
  if(state.enabled&&watch){
   if(which==='wear'&&!state.wear){
    const midday=new Date();midday.setHours(12,0,0,0)
    preview=guardRules.reduce(state,{type:'missing'},+midday)
    if(!preview.wear)preview=null
   }
   if(which==='away'&&!state.away)preview=guardRules.reduce(state,{type:'away',value:true})
   if(which==='return')preview=guardRules.reduce({...state,away:true},{type:'reconnect'})
   if(which==='alert')selected=state.events.find(e=>e.kind==='alert')||sample('alert','体征异常告警',alerts[0])
   if(which==='before')selected=sample('bp','血压测量提醒','还有 2 分钟就要测量血压了，请提前做好准备。测量时间 '+state.times[0])
   if(which==='result')selected=state.events.find(e=>e.kind==='result')||sample('result','血压测量完成','血压 123/79 mmHg')
   if(which==='hub'&&state.wear&&pad)which='wear'
  }
  render(which)
 }
 function goBack(){
  if(view==='hub')return open('health')
  if(pad&&['result','before','measuring'].includes(view))return open('pressure',watch)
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
   link('inbox','看护记录',messages(s).length?messages(s).length+' 条':'','按时间查看本人看护消息。')+'</article>':'')+
   '<p>'+(pad&&s.ignored?'今日已忽略佩戴提醒，次日重新判断。':s.away?(pad?'已通知家人。外出期间仍保留体征异常告警。':'已暂停佩戴和失联提醒，体征异常仍会通知您。'):s.enabled?'数据同步至机器人本地与云端。':'开启后恢复已保存的测量计划。')+'</p>'
  body.querySelector('.g19Watch').style.backgroundImage='url("'+ (pics.healthDevices||pics[55]) +'")'
 }
 function outcome(body,s){
  const e=selected||s.events.find(item=>item.kind===view)
  const wear=view==='wear',warning=wear||view==='alert'
  if(wear&&!s.wear){
   body.innerHTML='<article class="g19Notice"><strong>佩戴提醒已暂停</strong><p>'+(s.away?'外出模式已开启':s.ignored?'今日已忽略佩戴提醒':'当前处于睡眠时段或已达到提醒上限')+'</p>'+action('back','返回看护')+'</article>'
   return
  }
  const message=wear?(pad?wearText:(s.wear.reason+'，请确认用户状态')):view==='recovered'?'手表已正常佩戴，体征数据已同步。':e?.text||views[view][0]
  const note=wear?(pad?(checking?'暂未收到有效体征，请检查佩戴和蓝牙连接。':s.wear.count===2?'小林已完成两次语音提醒':'若未恢复，5 分钟后小林将再次提醒'):'连续 1 小时未收到有效体征数据'):view==='alert'?(pad?'小林语音提醒 · 手表震动 · 已通知家人':'小林已语音提醒，手表已震动'):view==='result'?'已同步至机器人和云端':view==='before'?'小林语音提醒':''
  const popup=pad&&(wear||view==='alert')
  if(popup)hub(body,s)
  const panel=document.createElement('div')
  panel.className=popup?'g19Mask':''
  if(popup){panel.setAttribute('role','dialog');panel.setAttribute('aria-label',views[view][0]);body.querySelectorAll('button').forEach(el=>el.disabled=true);screen.classList.add('g19Locked')}
  panel.innerHTML='<article class="g19Notice '+(warning?'warning':'')+'"><em>'+icon(icons[warning?'alert':'ok'])+'</em>'+
   '<span>'+short(person())+' · '+esc(watch)+'</span><strong data-note="'+views[view][0]+'|'+views[view][1]+'">'+esc(message)+'</strong><p aria-live="polite">'+note+'</p>'+
   (wear&&pad?action('check','我已佩戴')+action('ignore','忽略今日提醒','soft'):action('back',view==='before'||view==='result'?'返回血压设置':'我知道了'))+'</article>'
  body.append(panel)
  if(wear&&pad){
   body.querySelector('[data-g="check"]').dataset.note='我已佩戴|再次检测手表，只有佩戴正常且数据同步成功才会关闭。'
   body.querySelector('[data-g="ignore"]').dataset.note='忽略今日提醒|当日不再触发佩戴提醒，体征超限仍立即告警。'
  }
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
   guardSettings(body,view,s,send,goBack)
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
   if(id==='ignore')return send('ignore')
   if(id==='check'){
    if(!load(key).wear&&!preview)return open('hub',watch)
    checking=true;return render('wear')
   }
   open(id,watch)
  }
  if(node&&pad&&view==='wear'&&!blocked){
   const info=body.querySelector('.g19Notice span')
   if(info)info.textContent+=' · '+({wear:'10:00',retry:'10:01',second:'10:05',again:'另一次中断',tomorrow:'次日 08:00'}[node.view]||'')
  }
  const tip=blocked?body.querySelector('strong').textContent:node?.tip||views[view][1]
   +(preview||view==='before'||view==='result'&&!s.events.includes(selected)?' 当前为场景预览，不改变已保存的设置。':'')
  parent.showGuardStep(node?.view||view,node?.label||title,tip)
  if(!pad||!watch||!write())return
  const demo=parent.scenario
  if(view==='hub'){
   demo(s.enabled?'语音关闭看护':'语音开启看护',()=>send('enable',!s.enabled))
   if(s.enabled)demo(s.away?'语音关闭外出':'语音「小林小林，我要外出」',()=>send('away',!s.away))
  }
  if(!s.enabled)return
  if(view==='hub'||view==='away'||view==='return'){
   if(s.away)demo('模拟蓝牙重连',()=>preview?open('return'):send('reconnect'))
   else demo('模拟外出',()=>send('away',true))
   demo('模拟体征异常',()=>send('alert',alerts[0]))
   demo('连续 1 小时无数据',()=>missing())
  }
  if(view==='alert')alerts.forEach(text=>demo(text.split(' ')[0]+'超限',()=>send('alert',text)))
  if(view==='wear'){
   if(s.wear&&s.wear.count===1)demo('快进 5 分钟',()=>{
    const time=s.wear.at+300000
    if(preview){checking=false;preview=guardRules.reduce(preview,{type:'tick'},time);if(preview.wear)voice(wearText);render('wear')}
    else send('tick',null,time)
   })
   demo('佩戴及数据恢复',()=>{
    if(!preview)send('recover')
    open('recovered',watch)
   })
   for(const reason of ['手表未佩戴','设备离线','电量不足','信号中断'])demo(reason,()=>missing(reason))
  }
  if(view==='before')demo('快进 2 分钟',()=>open('result',watch))
  if(view==='pressure'&&s.bp)demo('预览提前提醒',()=>open('before',watch))
 }
 function missing(reason){
  const state=load(key)
  if(state.away||state.ignored||guardRules.quiet(state)){
   parent.showGuardStep(view,views[view][0],(state.away?'外出中':state.ignored?'今日已忽略':'当前为睡眠时段')+'，未触发佩戴提醒。')
   renderActions()
   return
  }
  if(state.wear){preview=null;return render('wear')}
  send('missing',reason)
 }
 function renderActions(){parent.scenario('返回看护设置',()=>open('hub',watch))}
 function banner(event){
  root.querySelector('.g19Banner')?.remove()
  const el=document.createElement('button')
  el.className='g19Banner'
  el.textContent=event.text
  el.onclick=()=>{el.remove();open('inbox',watch)}
  root.append(el)
  setTimeout(()=>el.remove(),5500)
 }
 window.addEventListener('storage',e=>{
  const p=person()
  if(!p||!e.newValue||!allowed('health',p))return
  const source=p.hw.find(s=>isWatch(s)&&e.key===keyFor(p,s))
  if(!source)return
  if(!active()){
   const state=JSON.parse(e.newValue),fresh=state.events[0]
   if(!fresh||JSON.stringify(fresh)===JSON.stringify(JSON.parse(e.oldValue||'{}').events?.[0]))return
   if(pad&&['wear','alert','bp'].includes(fresh.kind)){
    voice(fresh.kind==='wear'?wearText:fresh.text)
    open(fresh.kind==='bp'?'before':fresh.kind,source)
   }else if(!pad&&['wear','alert','away','return'].includes(fresh.kind)){
    watch=source
    banner(fresh)
   }
   return
  }
  if(e.key!==key)return
  const prior=JSON.parse(e.oldValue||'null')||guardRules.initial(),state=JSON.parse(e.newValue)
  const fresh=JSON.stringify(prior.events[0])!==JSON.stringify(state.events[0])?state.events[0]:null
  if(!pad&&(!fresh?prior.enabled===state.enabled&&prior.away===state.away:['result','bp'].includes(fresh.kind)))return
  if(fresh?.kind==='result'&&view!=='before'&&view!=='inbox')return
  changed(prior,state,fresh)
 })
 setInterval(()=>{
  if(!pad||preview||!active()||!write())return
  const state=load(key)
  if(state.enabled&&(state.bp||state.wear||state.reason||state.ignored))send('tick')
 },15000)
 return {open,walk,entry,reconnect(p,s){
  if(!isWatch(s))return
  const k=keyFor(p,s),state=load(k)
  if(state.away)localStorage.setItem(k,JSON.stringify(guardRules.reduce(state,{type:'reconnect'})))
 }}
})()
