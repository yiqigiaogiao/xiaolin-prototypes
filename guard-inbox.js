// App only. Keep read receipts separate from the shared watch event log.
function guardInbox({snapshot,describe,dismiss}){
 const kinds=new Set(['alert','wear','away','return'])
 const localReads=new Map()
 const idFor=e=>e.id||[e.at,e.kind,e.text].join(':')
 const glyphs={
  health:'M12 21S2 15 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13ZM5 11h4l2-4 3 8 1.5-4H19',
  alert:'M10.2 4a2 2 0 0 1 3.6 0l8 14a2 2 0 0 1-1.8 3H4a2 2 0 0 1-1.8-3Z M12 9v5m0 3v.1',
  wear:'M7 6l1-4h8l1 4M7 18l1 4h8l1-4M8 6h8q3 0 3 3v6q0 3-3 3H8q-3 0-3-3V9q0-3 3-3ZM12 9v3l2 1',
  away:'M4 20h16M6 17V4h9v4M12 12h9m-3-3 3 3-3 3',
  return:'M8 9H6a4 4 0 0 0 0 8h4M16 9h2a4 4 0 0 1 0 8h-4M7 13h10'
 }
 let board,layer,opened,previous,context,scroll=0
 const el=(tag,cls,text)=>{
  const node=document.createElement(tag)
  node.className=cls
  if(text!=null)node.textContent=text
  return node
 }
 function icon(kind){
  const mark=el('span','g19MsgIcon '+kind)
  mark.setAttribute('aria-hidden','true')
  mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[kind]+'"/></svg>'
  return mark
 }
 function button(key,label,run){
  const b=el('button','g19MsgButton')
  b.type='button'
  b.dataset.g=key
  b.setAttribute('aria-label',label)
  b.onclick=run
  return b
 }
 function readState(){
  const s=snapshot()
  if(!s)return null
  const events=s.events.filter(e=>kinds.has(e.kind)).sort((a,b)=>b.at-a.at)
  const key='xl-guard-read:'+(s.preview?'preview:':'')+(accountFor(current())??'admin')+':'+s.key
  let ids=localReads.get(key)||[]
  if(!s.preview){
   try{
    const stored=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(stored))ids=stored
   }catch{}
  }
  const seen=new Set(ids)
  const unread=events.filter(e=>!seen.has(idFor(e))).length
  return {...s,key,seen,events,unread}
 }
 function markRead(s,event){
  if(!event||s.seen.has(idFor(event)))return
  s.seen.add(idFor(event))
  s.unread--
  const ids=s.events.map(idFor).filter(id=>s.seen.has(id))
  localReads.set(s.key,ids)
  if(!s.preview){
   try{localStorage.setItem(s.key,JSON.stringify(ids))}catch{}
  }
 }
 const two=n=>String(n).padStart(2,'0')
 function timestamp(e,long=false){
  const d=new Date(e.at)
  return (long?d.getFullYear()+'-':'')+two(d.getMonth()+1)+'-'+two(d.getDate())+' '+two(d.getHours())+':'+two(d.getMinutes())
 }
 function decorateBoard(s){
  const nav=root.querySelector('button[aria-label="消息"]')
  if(nav){
   // Board 77 already includes a red tab badge in the artwork.
   nav.classList.toggle('g19MessagesTab',board===77)
   if(s?.unread)nav.dataset.guardUnread=s.unread
   else delete nav.dataset.guardUnread
  }
  let entry=root.querySelector('[data-guard-inbox]')
  if(board!==77||!s){entry?.remove();return}
  if(!entry){
   entry=button('guardInbox','看护消息',()=>show())
   entry.setAttribute('data-guard-inbox','')
   entry.dataset.note='看护消息|查看当前用户的异常告警、佩戴提醒及外出状态，点开单条消息后标记已读。'
   root.append(entry)
  }
  const latest=s.events[0]
  entry.dataset.unread=s.unread
  const lines=el('span','g19MsgLines')
  lines.append(el('strong','','看护消息'),el('span','',latest?.text||'暂无看护消息'))
  const meta=el('span','g19MsgMeta')
  meta.append(el('time','',latest?timestamp(latest):''),el('span','g19MsgBadge',s.unread>99?'99+':s.unread))
  entry.replaceChildren(icon('health'),lines,meta,el('span','g19MsgArrow','›'))
 }
 function close(){
  if(route===back)route=previous
  layer?.remove()
  layer=null;opened=null;context=null;scroll=0
 }
 function back(){
  if(opened){show();return}
  close()
  dismiss()
 }
 function render(s,event){
  if(!layer?.isConnected){
   previous=route
   layer=el('section','artboard g19Inbox')
   layer.onpointerdown=layer.onpointerup=e=>e.stopPropagation()
   root.append(layer)
   route=back
   scroll=0
  }else if(!opened)scroll=layer.querySelector('.g19MsgBody').scrollTop
  context=s.key
  opened=event
  const title=event?'消息详情':'看护消息'
  layer.dataset.view=event?'detail':'list'
  const header=el('header','')
  const exit=button('messageBack','返回',back)
  exit.textContent='‹'
  header.append(exit,el('strong','',title))
  const body=el('div','g19MsgBody')
  if(event){
   const card=el('article','g19MsgDetail')
   card.dataset.kind=event.kind
   card.dataset.note='消息详情|按通知原文核对时间、家人和来源手表。查看本条不影响其他未读消息。'
   card.append(icon(event.kind),el('strong','',event.title),el('time','',timestamp(event,true)),el('p','',event.text))
   const fields=el('dl','')
   fields.append(el('dt','','被看护人'),el('dd','',s.name),el('dt','','来源设备'),el('dd','',s.watch))
   card.append(fields)
   body.append(card)
  }else{
   body.append(el('p','g19MsgWho',s.name+' · '+s.watch))
   if(!s.events.length)body.append(el('p','g19MsgEmpty','暂无看护消息'))
   for(const item of s.events){
    const read=s.seen.has(idFor(item))
    const row=button('message',(read?'已读':'未读')+'，'+item.title+'，'+item.text,()=>show(item))
    row.dataset.kind=item.kind
    row.dataset.read=read
    if(item===s.events[0])row.dataset.note='最新消息|按接收时间从新到旧排列，红点标记未读消息。点击查看详情。'
    const lines=el('span','g19MsgLines')
    lines.append(el('strong','',item.title),el('span','',item.text))
    row.append(icon(item.kind),lines,el('time','',timestamp(item)),el('span','g19MsgArrow','›'))
    body.append(row)
   }
  }
  layer.replaceChildren(header,body)
  if(!event)body.scrollTop=scroll
 }
 function show(event=null){
  const s=readState()
  if(!s)return close()
  const item=event&&s.events.find(e=>idFor(e)===idFor(event))
  markRead(s,item)
  decorateBoard(s)
  render(s,item)
  if(item)describe('消息详情','查看'+item.title+'的内容、时间和来源设备。点击返回继续查看看护消息。')
  else describe('看护消息','异常告警、佩戴提醒和外出消息按接收时间倒序显示，打开单条即可标为已读。')
 }
 function refresh(){
  const s=readState()
  decorateBoard(s)
  if(!layer?.isConnected)return
  if(s?.key!==context){close();return}
  if(!opened||!s.events.some(event=>idFor(event)===idFor(opened)))render(s,null)
 }
 function mount(n){
  board=n
  if(layer&&!layer.isConnected)close()
  refresh()
 }
 window.addEventListener('storage',e=>{
  if(e.key?.startsWith('xl-guard-read:'))refresh()
 })
 function resetExample(){
  for(const key of localReads.keys())if(key.startsWith('xl-guard-read:preview:'))localReads.delete(key)
 }
 function readExample(event){
  const s=readState()
  if(s?.preview)markRead(s,event)
  refresh()
 }
 return {show,close,mount,refresh,readExample,resetExample}
}
