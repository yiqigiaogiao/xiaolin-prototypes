// V1.7 only. The host supplies identity, permissions, history and the artboard router.
function view17(id,name,tip,back,height=100){
 close()
 const a=art('u'+id,back,height)
 a.layer.classList.add('ui17')
 parent.describe(0,name,tip)
 return a
}
function action17(host,label,run,cls=''){
 const el=document.createElement('button')
 el.textContent=label
 el.className=cls
 el.onclick=run
 host.append(el)
 return el
}
function family17(p){
 return pad?eligible(p):D.people.filter(x=>x.dev&&allowed('call',x))
}
function phoneBook17(mode,back,session){
 const p=person()
 if(!p||!allowed('call',p))return denied()
 const history=mode==='通话记录',choose=mode==='选择联系人',invite=!!session
 const chosen=new Set()
 const a=view17(history?78:invite?(session.video?91:84):choose?79:77,mode,
  history?'搜索通话记录，点击右侧按钮回拨。':choose||invite?'勾选联系人后发起通话或发送邀请。含本人最多九方。':'可直接呼叫家人，或选择多人通话。下滑可管理联系人和紧急呼叫。',back)
 a.arrow()
 const input=a.field('搜索联系人','',12,12,82,5.5,32)
 input.placeholder='搜索联系人'
 const top=choose||history||invite?19:26
 const list=a.place('div',0,top,100,(choose||invite?79:97.5)-top)
 list.className='family17'
 if(choose||invite)a.text('',0,85,100,12,'count17')
 const people=family17(p)
 const refresh=()=>phoneBook17(mode,back,session)
 const selected=()=>people.filter(c=>chosen.has(c))
 let submit,count
 if(choose||invite){
  a.hit('取消',77,3,23,8,back)
  count=a.text('',0,79,100,6,'count17')
  if(invite)submit=[a.hit('发送邀请',5,85,90,9,()=>{
   session.members.push(...selected())
   renderCall17(session)
  },'发送邀请')]
  else submit=['语音','视频'].map((t,i)=>a.hit(t+'通话',5+i*46,85,44,9,()=>startCall(selected(),t),t+'通话'))
  submit.forEach((b,i)=>{b.className='submit17 '+(!invite&&!i?'green17':'')})
 }else if(!history){
  a.hit('通话记录',69,3,31,8,()=>phoneBook17('通话记录',refresh))
  a.hit('多人通话',62,18,36,8,()=>phoneBook17('选择联系人',refresh))
 }
 function draw(){
  list.replaceChildren()
  const logs=history?p.logs.filter(l=>!l.sos):[]
  if(history&&!logs.length)people.forEach(c=>logs.push({text:'视频通话 · '+c.name,time:'示例记录',phone:c.phone}))
  const rows=history?logs.map(l=>({c:people.find(c=>l.phone===c.phone||l.text.includes(c.name)),l})):people.map(c=>({c}))
  for(const {c,l} of rows){
   if(![c?.name,c?.phone,l?.text].join(' ').includes(input.value.trim()))continue
   const row=document.createElement('article')
   list.append(row)
   const title=document.createElement('strong')
   title.textContent=c?.name||l?.text
   const sub=document.createElement('small')
   sub.textContent=l?l.text+' · '+l.time:c.phone
   row.append(title,sub)
   if(c&&!history){
    const portrait=document.createElement('i')
    portrait.className='portrait17'
    portrait.style.backgroundImage='url("'+pics.u79+'")'
    portrait.style.backgroundPosition='8.2% '+[25.3,41.6,58,74.2][c.id%4]+'%'
    row.prepend(portrait)
   }
   if(!c)continue
   if(choose||invite){
    const busy=session?.members.some(m=>m.phone===c.phone)
    const check=action17(row,busy?'通话中':chosen.has(c)?'✓':'○',()=>{
     if(chosen.has(c))chosen.delete(c)
     else if(chosen.size+(session?.members.length||0)<8)chosen.add(c)
     draw()
    },'pick17')
    check.disabled=busy
    check.setAttribute('aria-label',c.name)
    check.setAttribute('aria-pressed',!!busy||chosen.has(c))
    row.onclick=e=>{if(e.target!==check)check.click()}
   }else{
    const actions=document.createElement('div')
    row.append(actions)
    for(const t of history?[l?.text.includes('视频')?'视频':'语音']:['语音','视频']){
     action17(actions,t+'通话',()=>startCall(c,t),t==='语音'?'green17':'')
    }
    if(!history&&D.people.some(v=>v.phone===c.phone&&v.dev!==p.dev))action17(actions,'设备通话',()=>dial(c))
   }
  }
  if(!list.children.length)list.textContent=history?'暂无通话记录':'暂无匹配的联系人'
  if(count){
   count.textContent='已选择 '+chosen.size+' 人'
   submit.forEach(b=>b.disabled=!chosen.size)
  }
  if(!choose&&!invite&&!history){
   action17(list,'紧急呼叫',emergency)
   action17(list,'切换对话角色',persona)
   action17(list,'管理本人联系人',()=>contacts(false,refresh))
  }
 }
 input.oninput=draw
 draw()
}
if(pad)calls=(back=caller('通话聊天'))=>phoneBook17('通话聊天',back)
startCall=(target,type)=>{
 if(!allowed('call'))return denied()
 const members=Array.isArray(target)?target:[target]
 if(!members.length||members.length>8||members.length>1&&!allowed('group'))return
 renderCall17({p:person(),members,type,video:type.includes('视频'),connected:0,mic:true,speaker:true,camera:true})
}
function renderCall17(x){
 const group=x.members.length>1,video=x.video,live=!!x.connected
 const id=pad?(live?(video?(group?93:92):(group?87:86)):group?(video?80:85):video?90:83)
  :(live?(video?(group?26:24):(group?13:11)):video?22:9)
 function hang(){
  if(document.fullscreenElement)document.exitFullscreen()
  log(x.p,x.type+'通话 · '+x.members.map(c=>c.name).join('、')+' · '+(live?Math.floor((Date.now()-x.connected)/1000)+' 秒':'已取消'))
  if(pad)phoneBook17('通话记录',()=>calls(repaint))
  else records(false,repaint)
 }
 const a=view17(id,video?'视频通话':'语音通话',live?'右上角可邀请成员，底部可开关麦克风、扬声器及视频画面。':'正在模拟呼叫，即将接通。可在接通前邀请成员或取消。',hang)
 const again=()=>renderCall17(x)
 const dark='#242f3d'
 function label17(text,l,t,w,h){
  const el=a.text(text,l,t,w,h,'callLabel17')
  el.style.background=dark
  return el
 }
 const who=x.members.map(c=>c.name).join('、')
 if(!live&&group&&pad){
  const strip=a.place('div',6,video?25:13,88,video?29:50)
  strip.className='tiles17'
  for(const c of x.members){
   const tile=document.createElement('div')
   tile.style.backgroundImage='url("'+pics.u85+'")'
   tile.style.backgroundPosition=c.id===1?'83% 18%':c.id===2?'50% 50.5%':'17% 18%'
   const caption=document.createElement('span')
   caption.textContent=c.name;tile.append(caption);strip.append(tile)
  }
 }else if(!pad&&group&&live&&!video){
  label17(who,4,39,92,7)
 }else if(!pad&&group&&!live||!group||video){
  label17(who,15,video&&live?4:pad?44:42,70,video&&live?5:6)
 }
 if(live&&group&&pad&&!video)label17(who,4,45,92,6)
 if(video&&live&&!x.camera)label17('摄像头已关闭',0,pad?12:14,100,pad?63:64)
 if(live){
  const clock=label17('',32,video?8:pad?51:group?46:48,36,video?(pad?4:5):5)
  function tick(){
   if(!a.layer.isConnected)return
   const secs=Math.floor((Date.now()-x.connected)/1000)
   clock.textContent=[Math.floor(secs/60),secs%60].map(n=>String(n).padStart(2,'0')).join(':')
   callTimer=setTimeout(tick,1000)
  }
  tick()
 }else callTimer=setTimeout(()=>{if(a.layer.isConnected){x.connected=Date.now();again()}},3500)
 const expand=a.place('button',1,3,13,10)
 expand.setAttribute('aria-label','全屏')
 expand.onclick=()=>document.fullscreenElement?document.exitFullscreen():root.requestFullscreen?.().catch(()=>{})
 if(allowed('group')&&x.members.length<8){
  a.hit('邀请成员',84,3,16,10,()=>pad?phoneBook17('邀请成员',again,x):invite17(x))
 }else label17('',84,4,16,9)
 const controls=video?['麦克风','挂断','扬声器','摄像头']:['麦克风','挂断','扬声器']
 controls.forEach((text,i)=>{
  const key=['mic',null,'speaker','camera'][i]
  const left=(100-(controls.length-1)* (video?20:29))/2+i*(video?20:29)-9
  const button=a.place('button',left,pad?73:video||live?80:76,18,16)
  button.setAttribute('aria-label',text)
  if(key){
   button.setAttribute('aria-pressed',x[key])
   if(!x[key]){button.className='muted17';button.textContent=text+'已关'}
  }
  button.onclick=()=>{if(!key)return hang();x[key]=!x[key];again()}
 })
}
function invite17(x){
 const back=()=>renderCall17(x)
 const a=view17((x.video?23:10)+(x.connected?2:0),'邀请成员','按机器人选择可通话的被看护人，已在通话中的成员不可重复邀请。',back)
 a.hit('关闭',83,49,16,10,back)
 const list=a.place('div',0,57,100,32)
 list.className='family17'
 const chosen=new Set()
 const send=a.place('button',5,90,90,6)
 send.className='submit17';send.textContent='发送邀请';send.disabled=true
 send.onclick=()=>{x.members.push(...chosen);back()}
 for(const d of D.devs){
  const people=members(d).filter(p=>allowed('call',p))
  if(!people.length)continue
  const label=document.createElement('small')
  label.textContent=d.name;list.append(label)
  for(const p of people){
   const busy=x.members.some(c=>c.phone===p.phone)
   const b=action17(list,'',()=>{
    if(chosen.has(p))chosen.delete(p)
    else if(chosen.size+x.members.length<8)chosen.add(p)
    send.disabled=!chosen.size;draw()
   })
   function draw(){b.textContent=p.name+'　'+(busy?x.connected?'通话中':'呼叫中':chosen.has(p)?'✓':'○');b.setAttribute('aria-pressed',chosen.has(p))}
   b.disabled=busy;draw()
  }
 }
}

records=(sos=false,prev=caller('呼叫记录'))=>{
 const p=person()
 if(!p)return users()
 if(!allowed(sos?'sos':'call',p))return denied()
 const a=view17(pad?82:91,sos?'呼救通话':'呼叫记录','按联系人或日期搜索，切换日常和呼救记录。选择联系人可发起通话。',prev)
 a.arrow()
 const search=a.field('搜索记录','',13,pad?12:13,51,5,35)
 search.placeholder='搜索'
 const stampLabel=a.text('选择日期',67,pad?11.5:12.9,29,6,'dayDate17')
 const date=a.place('input',67,pad?11.5:12.9,29,6)
 date.type='date';date.setAttribute('aria-label','筛选日期');date.style.opacity=0;date.onclick=()=>date.showPicker?.()
 const y=pad?20:21
 a.text('',3,y-.6,94,6.8,'count17')
 const tabs=['日常通话','呼救通话'].map((t,i)=>a.hit(t,4+i*46,y,46,5.6,()=>records(!!i,prev),t))
 tabs.forEach((b,i)=>{b.className=!!i===sos?'submit17':'recordTab17';b.style.margin='0'})
 const list=a.place('div',0,y+6,100,91-y)
 list.className='family17'
 function draw(){
  list.replaceChildren()
  const rows=p.logs.filter(l=>!!l.sos===sos)
  if(!rows.length&&!sos)rows.push({text:'视频通话 · '+p.name,time:'示例记录'},{text:'语音通话 · '+p.name,time:'示例记录'})
  for(const l of rows){
   if(![l.text,l.time,p.name].join(' ').includes(search.value.trim()))continue
   const stamp=l.time.startsWith('昨天')?new Date(Date.now()-86400000):new Date(l.time)
   if(date.value&&stamp.toDateString()!==new Date(date.value+'T00:00:00').toDateString())continue
   const c=pad?eligible(p).find(c=>l.text.includes(c.name)):p
   const row=document.createElement('article')
   row.innerHTML='<strong>'+esc(c?.name||p.name)+'</strong><small>'+esc(l.text)+'</small><small>'+esc(l.time)+'</small>'
   if(c&&allowed('call'))action17(row,l.text.includes('视频')?'视频通话':'语音通话',()=>startCall(c,l.text.includes('视频')?'视频':'语音'))
   list.append(row)
  }
  if(!list.children.length)list.textContent='暂无匹配的记录'
  if(allowed('call'))action17(list,'发起通话',()=>pad?calls(()=>records(sos,prev)):homeCall())
  action17(list,'紧急呼叫',emergency)
 }
 search.oninput=draw;date.onchange=()=>{stampLabel.textContent=date.value.slice(5)||'选择日期';draw()};draw()
}
