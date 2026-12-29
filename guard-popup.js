// One layer per event. Attach it directly to main so the current page stays mounted.
function guardPopup(host,{pad,kind,name,watch,text,title,time,second,checking,onAction}){
 const wear=kind==='wear',alert=kind==='alert',bannerOnly=!pad&&wear
 const titleText=title||(alert?'体征异常告警':wear?'手表佩戴提醒':'血压测量提醒')
 const value=String(text||'')
 const identity=[name,watch].filter(Boolean).join(' · ')
 const doc=host.ownerDocument
 host.replaceChildren()
 host.classList.add('g19Overlay')
 host.classList.toggle('g19Tablet',!!pad)
 host.classList.toggle('g19Floating',bannerOnly)
 host.dataset.kind=kind
 host.setAttribute('role',bannerOnly?'region':'alertdialog')
 host.setAttribute('aria-label',titleText)
 if(!bannerOnly)host.setAttribute('aria-modal','true')
 else host.removeAttribute('aria-modal')
 host.onkeydown=e=>{
  if(e.key==='Escape'){
   e.preventDefault()
   e.stopPropagation()
   if(!pad||!wear)onAction('ack')
  }
  if(e.key!=='Tab'||bannerOnly)return
  const controls=host.querySelectorAll('button:not(:disabled)')
  const first=controls[0],last=controls[controls.length-1]
  if(doc.activeElement===(e.shiftKey?first:last)){
   e.preventDefault()
   const target=e.shiftKey?last:first
   target.focus()
  }
 }
 function add(parent,tag,cls,label){
  const el=doc.createElement(tag)
  if(cls)el.className=cls
  if(label!=null)el.textContent=label
  parent.append(el)
  return el
 }
 function action(parent,id,label,cls,note){
  const button=add(parent,'button',cls,label)
  button.type='button'
  button.dataset.g=id
  if(note)button.dataset.note=note
  button.onclick=e=>{
   e.stopPropagation()
   onAction(id)
  }
  return button
 }
 // SVG markup is static. Names, event text, values and times use textContent.
 function art(parent,cls,markup){
  const icon=add(parent,'span',cls)
  icon.setAttribute('aria-hidden','true')
  icon.innerHTML=markup
  return icon
 }
 const face='<svg viewBox="0 0 56 56"><defs><linearGradient id="g19Face" x2="0" y2="1"><stop stop-color="#80ceff"/><stop offset="1" stop-color="#3176ff"/></linearGradient></defs>'+
  '<circle cx="28" cy="28" r="28" fill="url(#g19Face)"/><path d="M28 16v-5" stroke="white" stroke-width="2"/><circle cx="28" cy="10" r="2.6" fill="white"/>'+
  '<rect x="5" y="24" width="46" height="13" rx="6" fill="#d8ebff"/><rect x="9" y="15" width="38" height="29" rx="14" fill="white"/>'+
  '<rect x="13.2" y="20" width="29.6" height="19" rx="9" fill="#103079"/><path d="M18 30q2.6-6 6 0m8 0q3.4-6 6 0" fill="none" stroke="#a7f3ff" stroke-width="2.5" stroke-linecap="round"/></svg>'
 function watchArt(parent){
  const pulse='<path d="M72 44c-13-10-13-17-6-18 3 0 5 1 6 4 2-3 4-4 7-4 6 1 6 8-7 18Z" fill="#ff5262"/>'+
   '<path d="M52 55h9l3-6 4 14 6-22 4 18 4-7 3 3h7" fill="none" stroke="#ff6673" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>'
  const waves='<g class="g19Waves" fill="none" stroke="#ff5949" stroke-width="3.4" stroke-linecap="round">'+
   '<path d="M29 32q-9 14 0 28m86-28q9 14 0 28"/><path d="M20 25q-14 21 0 42m104-42q14 21 0 42" opacity=".68"/><path d="M11 19q-18 27 0 54m122-54q18 27 0 54" opacity=".37"/></g>'
  const loose='<path d="M63 45q9-13 18 0M63 51q9 13 18 0" fill="none" stroke="#7ddaff" stroke-width="2.7" stroke-linecap="round"/>'+
   '<circle cx="72" cy="32" r="4.2" fill="#7ddaff"/><circle cx="95" cy="62" r="14" fill="#ffad2b" stroke="white" stroke-width="3"/><path d="M95 55v8m0 5h.01" stroke="white" stroke-width="3.4" stroke-linecap="round"/>'
  const icon=art(parent,'g19Wrist'+(alert?' vibrating':''),'<svg viewBox="0 0 144 96">'+
   '<defs><linearGradient id="g19Band"><stop stop-color="#31405b"/><stop offset=".5" stop-color="#57647a"/><stop offset="1" stop-color="#24344f"/></linearGradient>'+
   '<linearGradient id="g19Case" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#c5d2e6"/><stop offset=".3" stop-color="#667385"/><stop offset=".56" stop-color="#b6c5d8"/><stop offset="1" stop-color="#495a71"/></linearGradient></defs>'+
   '<ellipse cx="72" cy="92" rx="34" ry="3.5" fill="#172a54" opacity=".1"/>'+(alert?waves:'')+
   '<g class="g19WatchCase"><path d="M48 22 53 6q1-4 6-4h26q5 0 6 4l5 16v49l-5 15q-1 4-6 4H59q-5 0-6-4l-5-15Z" fill="url(#g19Band)"/>'+
   '<rect x="101" y="31" width="5" height="13" rx="2.5" fill="#778da8"/><rect x="42" y="14" width="60" height="64" rx="17" fill="url(#g19Case)"/>'+
   '<rect x="45" y="17" width="54" height="58" rx="14" fill="#0c1529"/><path d="M49 46V32q0-11 11-11h25Z" fill="#fff" opacity=".09"/>'+
   (alert?pulse:loose)+'</g></svg>')
  icon.removeAttribute('aria-hidden')
  icon.setAttribute('role','img')
  icon.setAttribute('aria-label',alert?'手表振动':'请检查手表佩戴状态')
  icon.dataset.note=alert?'手表振动|体征超限时，手表与小林同时提醒本人。':'佩戴检查|连续一小时没有有效体征数据时，请检查手表佩戴、连接和电量。'
 }
 function speech(parent,phrase){
  const button=action(parent,'replay',null,'g19Speak','小林播报|轻点气泡再听一遍，不会重复通知家人。')
  button.setAttribute('aria-label','再听一遍，'+phrase)
  art(button,'g19Face',face)
  const bubble=add(button,'span','g19Bubble')
  const copy=add(bubble,'span','g19Phrase')
  for(const clause of phrase.split(/(?<=，)/))add(copy,'span','g19Clause',clause)
  art(bubble,'g19Wave','<i></i><i></i><i></i><i></i><i></i>')
 }
 function reading(parent){
  const parsed=value.match(/^(心率|呼吸频率|血氧|血压)\s*([\d.]+(?:\/[\d.]+)?)\s*(.*)$/)
  const metric=add(parent,'div','g19Reading')
  metric.dataset.note='异常指标|查看本次超限的指标、数值和单位。'
  if(!parsed){metric.textContent=value;return '体征'}
  add(metric,'span','g19Metric',parsed[1]+' ')
  add(metric,'strong','g19Value',parsed[2])
  add(metric,'span','g19Unit',(parsed[3]==='%'?'':' ')+parsed[3])
  return parsed[1]
 }
 if(!pad){
  const push=add(host,'div','g19Push'+(bannerOnly?' g19Notice':''))
  push.dataset.kind=kind
  const jump=action(push,'inbox',null,'g19PushBody','消息通知|打开同一条消息。稍后仍可在消息列表中查看。')
  art(jump,'g19Face',face)
  const content=add(jump,'span','g19PushContent')
  const line=add(content,'span','g19PushHeading')
  add(line,'b','',titleText)
  add(line,'small','',time||'刚刚')
  add(content,'span','g19PushDetail',[name,value].filter(Boolean).join(' · '))
  if(bannerOnly){
   const close=action(push,'ack','×','g19PushClose')
   close.setAttribute('aria-label','关闭通知')
   return
  }
 }
 const card=add(host,'div','g19Notice g19Dialog')
 card.dataset.kind=kind
 if(pad&&kind!=='bp')watchArt(card)
 else if(alert)art(card,'g19Symbol','<svg viewBox="0 0 64 64"><path fill="#ff584b" d="M32 56C15 43 5 34 5 22 5 6 25 3 32 17 40 3 59 6 59 22c0 12-10 21-27 34Z"/><path fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" d="M16 30h8l4-8 6 17 4-9h10"/></svg>')
 else art(card,'g19Symbol','<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#247cff"/><path fill="none" stroke="white" stroke-width="4" stroke-linecap="round" d="M32 16v17l10 6"/></svg>')
 add(card,'div','g19DialogTitle',titleText)
 if(identity)add(card,'div','g19Owner',identity)
 if(alert){
  const metric=reading(card)
  if(pad)speech(card,'您的'+metric+'异常，已通知家人。')
  else add(card,'div','g19Prompt','请及时确认家人状态。')
 }else if(wear){
  speech(card,value||'检测到手表未佩戴，请佩戴好后点击确认')
  if(checking||second)add(card,'div','g19Prompt',checking?'暂未收到有效体征，请检查佩戴和蓝牙连接。':'5 分钟后仍未收到手表数据。')
 }else{
  const match=value.match(/测量时间\s*([\d:：]+)$/)
  if(match)add(card,'div','g19Due',match[0])
  speech(card,match?value.slice(0,match.index).trim():value)
 }
 const controls=add(card,'div','g19Actions')
 if(wear){
  action(controls,'check','我已佩戴','g19Btn','我已佩戴|重新检查有效体征。数据恢复同步后，弹窗自动关闭。')
  action(controls,'ignore','忽略今日提醒','g19Btn g19Quiet','忽略今日提醒|仅暂停今天的佩戴提醒，次日重新判断。')
 }else{
  action(controls,'ack','我知道了','g19Btn'+(pad?'':' g19Quiet'),'我知道了|关闭弹窗，返回原来的页面。')
  if(!pad)action(controls,'inbox','查看消息','g19Btn','查看消息|进入对应消息，核对告警详情。')
 }
}
