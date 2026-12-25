// Shared by the tablet dashboard and the standby album. Only store read markers.
const noticeTypes=['安全告警','智能提醒','通话消息','家人分享','健康报表']
const noticeIcons=[
 'M12 3 2 20h20L12 3ZM12 9v5m0 3v.2',
 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l4 2',
 'M5 3h4l2 5-3 2q2 5 6 6l2-3 5 2v4q0 3-4 2Q5 18 3 7 2 3 5 3Z',
 'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.1',
 'M4 3h16v18H4ZM8 16v-3m4 3V8m4 8v-6',
 'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5l-2 3ZM10 20q2 2 4 0M12 2v1'
]
const noticeIcon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+noticeIcons[i]+'"/></svg>'
const noticeEnabled=()=>parent.currentNotificationRelease?.()
let noticeIdle,noticeTimer,noticeScreen,noticeLast,noticePopup,noticeFilter=-1
function noticeScope(){return 'xl-notices:'+current()?.id+':'+person()?.id}
function noticeRows(){
 const p=person(),task=(p?.tasks??(p?.id===1?[{name:'早餐',time:'08:00',on:true}]:[])).find(t=>t.on),share=PhotoFrame.latestShare()
 const log=p?.logs?.find(x=>!x.sos)
 const day=new Date().toLocaleDateString()
 const rows=[
  [p?.alert||'安全告警记录','查看告警记录与处理入口',p?.alert||'none'],
  [task?task.time+'　'+task.name:p?.tasks?'查看今天的提醒':'今日智能提醒','查看待确认和已确认事项',day+(task?.time||'')],
  ['家人通话记录',log?.text||'查看最近通话，轻点即可回拨',log?.time||'calls'],
  [share?'家人发来了新照片':'家人时光','查看家人分享的照片和留言',share?.id||'album'],
  ['本周健康报表','查看近 7 天的健康变化',day]
 ]
 return rows.map(([title,desc,id],i)=>{
  const key=noticeScope()+':'+i,stamp=localStorage.getItem(key+':at')
  const token=String(id)+'/'+(stamp||'')
  return {title,desc,key,token,i,stamp:Number(stamp),read:localStorage.getItem(key)===token}
 }).sort((a,b)=>b.stamp-a.stamp||a.i-b.i)
}
function noticeButton(label,action,cls=''){
 const b=document.createElement('button')
 b.className=cls;b.type='button';b.setAttribute('aria-label',label);b.textContent=label
 b.onclick=e=>{e.stopPropagation();action()}
 return b
}
function noticeHomeVisible(){
 return sheet.querySelector('.notifyBell')&&!root.querySelector('#care,.artboard,#frame16')&&panel.hidden
}
function noticeReset(){
 clearTimeout(noticeIdle)
 if(noticeEnabled()&&sheet.querySelector('.notifyBell'))noticeIdle=setTimeout(()=>{
  if(!noticeHomeVisible())return
  if(document.hidden||parent.document.querySelector('dialog[open]'))return noticeReset()
  window.previewStandby()
 },30000)
}
function notificationHome(b){
 if(!noticeEnabled())return
 noticeScreen=null;noticePopup=null;clearTimeout(noticeTimer)
 const bell=b(149,19,15,16,'消息通知',()=>noticeCenter())
 bell.className='notifyBell'
 bell.innerHTML=noticeIcon(5)
 queueMicrotask(()=>{
  if(!bell.isConnected)return
  noticeDot()
  if(!noticeHomeVisible())return
  noticeReset()
  if(!parent.location.search.includes('full=1'))parent.describe(0,'平板首页','右上角的铃铛汇总当前用户的通知。有未读时显示红点。首页闲置 30 秒后进入待机相框，也可在底部点击「进入屏保」。')
  parent.scenario('进入屏保',window.previewStandby)
 })
}
function noticeDot(){
 const bell=sheet.querySelector('.notifyBell')
 if(bell)bell.classList.toggle('unread',noticeRows().some(x=>!x.read))
}
function markNotice(r){localStorage.setItem(r.key,r.token)}
function noticeOpen(r,fromIdle=false){
 if(r.key!==noticeScope()+':'+r.i)return home()
 clearTimeout(noticeTimer)
 markNotice(r)
 const back=fromIdle?()=>home():()=>noticeCenter(noticeFilter)
 PhotoFrame.stop();close();noticeDot()
 switch(r.i){
  case 0:{
   const p=person()
   if(!p?.alert)return alarms()
   show('告警详情',()=>scope()+box(info(p.alert,p.name+' · '+current().name))+wide('健康监测',()=>health(p))+btn('联系家人',calls,'wide'),back)
   break
  }
  case 1:go(65);break
  case 2:phoneBook17('通话记录',back);break
  case 3:{
   const share=PhotoFrame.latestShare()
   if(share)PhotoFrame.openShare(share.id)
   else PhotoFrame.open()
   break
  }
  case 4:openReport(back)
 }
}
function noticeCenter(filter=-1){
 clearTimeout(noticeIdle)
 PhotoFrame.stop();close()
 noticeFilter=filter
 const rows=noticeRows(),unread=rows.filter(x=>!x.read).length
 const el=document.createElement('section')
 el.className='artboard noticeCenter'
 el.onpointerup=el.onpointerdown=e=>e.stopPropagation()
 route=()=>home()
 const header=document.createElement('header')
 const back=noticeButton('返回上级',route)
 back.textContent='‹'
 const clear=noticeButton('全部已读',()=>{rows.forEach(markNotice);noticeDot();noticeCenter(filter)})
 clear.disabled=!unread
 header.append(back,'消息中心',clear)
 const sub=document.createElement('p')
 sub.textContent=person().name+'　·　'+(unread?unread+' 条未读':'消息已全部读完')
 const nav=document.createElement('nav')
 ;['全部',...noticeTypes].forEach((name,k)=>{
  const b=noticeButton(name,()=>noticeCenter(k-1))
  b.setAttribute('aria-pressed',filter===k-1)
  nav.append(b)
 })
 el.append(header,sub,nav)
 for(const r of rows){
  if(filter>=0&&r.i!==filter)continue
  const b=noticeButton('打开'+noticeTypes[r.i],()=>noticeOpen(r),'noticeRow type'+r.i+(r.read?'':' unread'))
  b.innerHTML=noticeIcon(r.i)+'<span><small></small><strong></strong><span></span></span><i>›</i>'
  b.querySelector('small').textContent=noticeTypes[r.i]+'　·　'+(r.read?'已读':'未读')
  b.querySelector('strong').textContent=r.title
  b.querySelector('span span').textContent=r.desc
  el.append(b)
 }
 root.append(el)
 parent.describe(0,filter<0?'消息中心':noticeTypes[filter].replace(/消息$/,'')+'消息列表','按当前登录用户汇总五类服务通知。点击卡片直接进入对应服务，只将该条标为已读。全部已读会清除所有分类的红点，不删除消息。')
 parent.scenario('进入屏保',window.previewStandby)
}
function noticeControls(){
 const select=parent.document.createElement('select')
 select.className='action'
 select.setAttribute('aria-label','模拟通知分类')
 noticeTypes.forEach((t,i)=>select.append(new Option(t,i)))
 select.value=noticePopup?.dataset.type||'4'
 parent.document.querySelector('#flowActions').append(select)
 parent.scenario('模拟收到通知',()=>window.previewNotice(Number(select.value)))
}
function notificationStandby(screen){
 if(!noticeEnabled())return
 const start=!noticeScreen||Date.now()-noticeLast>1500
 if(start)noticePopup=null
 noticeScreen=screen
 noticeLast=Date.now()
 if(noticePopup)screen.append(noticePopup)
 queueMicrotask(()=>{
  if(!screen.isConnected)return
  if(screen.isConnected&&!parent.document.querySelector('#flowActions select'))noticeControls()
 })
 if(start){
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>{if(noticeScreen?.isConnected)window.previewNotice()},1800)
 }
}
function noticeBanner(i){
 const screen=noticeScreen
 if(!screen?.isConnected)return
 clearTimeout(noticeTimer)
 noticePopup?.remove()
 const r=noticeRows().find(x=>x.i===i)
 const bar=document.createElement('div')
 bar.className='noticeBanner type'+i;bar.dataset.type=i
 bar.setAttribute('role','status')
 const open=noticeButton('查看屏保通知',()=>{noticePopup=null;noticeOpen(r,true)})
 open.innerHTML=noticeIcon(i)+'<span><strong>'+noticeTypes[i]+'</strong><small>收到一条新通知，点击查看</small></span>'
 const dismiss=noticeButton('关闭通知',()=>{bar.remove();noticePopup=null;parent.describe(0,'待机相框','通知仍然未读，回到首页点击铃铛即可查看。');noticeControls()})
 dismiss.textContent='×'
 bar.append(open,dismiss)
 noticePopup=bar
 screen.append(bar)
 parent.describe(0,'屏保通知','屏保仅显示消息类别。点击通知直接进入对应服务，关闭卡片不会标记已读。')
 noticeControls()
}
if(noticeEnabled()){
 window.previewStandby=()=>{noticeScreen=null;noticePopup=null;PhotoFrame.standby()}
 window.previewNotice=(i=4)=>{
  if(!noticeScreen?.isConnected)return
  localStorage.setItem(noticeScope()+':'+i+':at',String(Date.now()))
  noticeDot();noticeBanner(i)
 }
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,noticeReset,true)
 window.addEventListener('storage',e=>{
  if(e.key?.startsWith('xl-frame16:')&&PhotoFrame.latestShare()){
   noticeDot()
   if(noticeScreen?.isConnected)noticeBanner(3)
  }
 })
}
