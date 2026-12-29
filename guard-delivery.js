// This controller lives inside the original device frame. Events overlay the
// current board; neither a notification nor its dismissal remounts that board.
let popup=null,restoreInbox=null,inboxStep=null,utterance=null,automated=false
let lastBoard=0
const canReceive=p=>p&&allowed('health',p)&&(pad||allowed('notify',p))
function currentWatch(){
 const p=person()
 return p&&p.hw.includes(watch)&&key===keyFor(p,watch)?watch:p?.hw.find(isWatch)
}
function snapshot(){
 const p=person(),s=currentWatch()
 if(!s||!canReceive(p))return null
 const ref=keyFor(p,s)
 const example=ref===key&&preview
 return {key:ref,watch:s,name:p.name,events:messages(example||load(ref)),preview:!!example}
}
const inbox=pad?null:guardInbox({
 snapshot,
 describe(title,tip){
  if(!restoreInbox)restoreInbox=parent.guardReturn()
  const detail=title==='消息详情'
  parent.showGuardStep(inboxStep?.view||(detail?'messageDetail':'inbox'),inboxStep?.label||title,inboxStep?.tip||tip)
  inboxStep=null
 },
 dismiss(){
  const restore=restoreInbox
  restoreInbox=null
  if(restore)restore()
 }
})
function stopSpeech(){
 if(!utterance)return
 if(!parent.guardSpeaking())window.speechSynthesis?.cancel()
 utterance=null
}
function voice(text){
 if(!pad||!window.speechSynthesis||!window.SpeechSynthesisUtterance||parent.guardSpeaking())return
 stopSpeech()
 const utter=new SpeechSynthesisUtterance(text)
 utter.lang='zh-CN'
 utter.rate=.94
 utter.onend=()=>{if(utterance===utter)utterance=null}
 utter.onerror=utter.onend
 utterance=utter
 try{speechSynthesis.speak(utter)}catch{utterance=null}
}
function speechText(e){
 if(e.kind==='wear')return wearText
 if(e.kind==='alert')return '请注意，您的'+e.text.replace('mmHg','毫米汞柱').replace('次/分','次每分钟').replace('/','，')+'，超出设定范围，已通知家人。'
 return e.text
}
function hidePopup(restore=true){
 const old=popup
 if(!old)return
 popup=null
 stopSpeech()
 old.host.remove()
 for(const el of old.locked)el.inert=false
 if(restore){
  old.restore()
  if(old.focus?.isConnected)old.focus.focus({preventScroll:true})
 }
}
function resetPresentation(){
 hidePopup(false)
 inbox?.close()
 restoreInbox=null;inboxStep=null
 root.querySelector('.g19Banner')?.remove()
}
function afterPopup(){
 const old=popup
 hidePopup()
 // An urgent vital alert may temporarily cover the ongoing wear check.
 if(old?.kind==='alert'&&pad&&!old.example){
  const state=load(old.key)
  if(state.enabled&&state.wear)notify('wear',state,null,{speak:false})
 }
}
function showInbox(event,node){
 if(!inbox)return
 inboxStep=node||null
 inbox.show(event)
}
function notify(kind,state,event,{node,example=false,speak=true,check=false}={}){
 const p=person()
 if(!state.enabled||!canReceive(p)||!p.hw.includes(watch))return
 if(kind==='wear'&&!state.wear)return
 const e=event||state.events.find(x=>x.kind===kind)||{}
 const description=kind==='bp'?'before':kind
 const at=kind==='wear'?state.wear.at:e.at
 const id=node?.view||description
 const text=kind==='wear'?(pad?wearText:state.wear.reason+'，请确认用户状态'):e.text
 const host=document.createElement('section')
 const previous=popup
 const restore=previous?.restore||parent.guardReturn()
 const focus=previous?.focus||document.activeElement
 hidePopup(false)
 const locked=[]
 if(pad||kind!=='wear')for(const child of root.children){
  if(!child.inert){locked.push(child);child.inert=true}
 }
 host.dataset.step=id
 host.onpointerdown=host.onpointerup=ev=>ev.stopPropagation()
 root.append(host)
 const layer=popup={kind,host,restore,locked,focus,key,example,state,event:e}
 const say=()=>voice(speechText({...e,kind,text}))
 const onAction=action=>{
  if(popup!==layer)return
  if(action==='replay')return say()
  if(action==='ack')return afterPopup()
  if(action==='inbox'){hidePopup();return showInbox(e)}
  if(!pad||kind!=='wear')return
  const currentState=example?state:load(key)
  if(action==='check'){
   if(!currentState.wear)return hidePopup()
   if(!example)send('confirm')
   if(popup===layer)notify('wear',currentState,e,{node:example?{view:'retry',label:'确认未恢复',tip:'仍未收到有效体征。请检查佩戴和蓝牙连接，数据恢复后弹窗自动消失。'}:null,example,speak:false,check:true})
  }
  if(action==='ignore'){
   if(!example)return send('ignore')
   preview=guardRules.reduce(state,{type:'ignore'},state.wear.at+60000)
   hidePopup()
   explainDismissed('ignored','忽略今日','今天不再发出佩戴提醒。体征超限仍会告警，次日重新判断。')
  }
 }
 guardPopup(host,{pad,kind,name:p.name,watch,text,title:e.title,time:stamp(at||Date.now()),
  second:state.wear?.count===2,checking:check,onAction})
 if(pad||kind!=='wear'){host.tabIndex=-1;host.focus({preventScroll:true})}
 const [title,tip]=views[description]
 parent.showGuardStep(id,node?.label||title,node?.tip||tip)
 if(pad&&speak)say()
 if(pad&&kind==='alert')alerts.forEach(value=>parent.scenario(value.split(' ')[0]+'超限',()=>send('alert',value)))
 if(pad&&kind==='wear'){
  if(state.wear.count===1)parent.scenario('快进 5 分钟',()=>{
   const time=state.wear.at+300000
   if(!example)return send('tick',null,time)
   preview=guardRules.reduce(state,{type:'tick'},time)
   if(!preview.wear)return hidePopup()
   notify('wear',preview,e,{node:{view:'second',label:'五分钟后',tip:'仍未收到有效数据，小林再次播报。家人不会重复收到消息。'},example:true})
  })
  parent.scenario('佩戴及数据恢复',()=>{
   if(!example)return send('recover')
   preview=guardRules.reduce(state,{type:'recover'})
   hidePopup()
   explainDismissed('recovered','恢复同步','手表已恢复有效体征，提醒自动消失，原来的页面保留。')
  })
 }
 if(pad&&kind==='bp')parent.scenario('快进 2 分钟',()=>{
  if(!example)return send('tick',null,e.at+120000)
  hidePopup()
  preview=guardRules.reduce(state,{type:'tick'},e.at+120000)
  render('result')
 })
}
function explainDismissed(id,title,tip){
 parent.showGuardStep(id,title,tip)
 parent.scenario('返回看护设置',()=>open('hub',watch))
}
function banner(event){
 root.querySelector('.g19Banner')?.remove()
 const el=document.createElement('button')
 el.className='g19Banner'
 el.dataset.note='状态消息|点击查看此条通知，返回后可继续原来的操作。'
 el.textContent=event.text
 el.onclick=()=>{el.remove();showInbox(event)}
 root.append(el)
 if(!preview)setTimeout(()=>el.remove(),5500)
}
function onMount(n){
 lastBoard=n
 if(!automated){
  resetPresentation()
  if(pad||![10,77].includes(n))preview=null
 }
 inbox?.mount(n)
 if(!pad&&n===77&&!automated&&snapshot())parent.showGuardStep('messageBoard','消息入口','点开「看护消息」，查看异常指标、佩戴提醒与外出状态。')
 if(pad&&[73,74,273].includes(n))queueMicrotask(()=>{
  if(lastBoard!==n||popup||active()||!currentWatch()||!parent.guardOnHome())return
  watch=currentWatch();key=keyFor(person(),watch)
  homeControls()
 })
}
function homeControls(s=load(key)){
 parent.scenario(s.enabled?'语音关闭看护':'语音开启看护',()=>send('enable',!s.enabled))
 if(!s.enabled)return
 parent.scenario(s.away?'语音关闭外出':'语音「小林小林，我要外出」',()=>send('away',!s.away))
 if(s.away)parent.scenario('模拟蓝牙重连',()=>send('reconnect'))
 parent.scenario('模拟体征异常',()=>send('alert',alerts[0]))
 parent.scenario('连续 1 小时无数据',()=>missing())
}
function backdrop(board=pad?73:10){
 automated=true
 try{window.previewBoard(board,true)}finally{automated=false}
 if(!pad)inbox.refresh()
}
function backFromAlert(){
 if(!popup)return false
 if(popup.kind!=='wear'||!pad)afterPopup()
 return true
}
