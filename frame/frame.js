// Compiled into the V1.6 Care closure. Keep device and person selection on the host.
window.PhotoFrame=(()=>{
 const stories=STORY_DATA
 const labels=['蝴蝶风筝','草地上追风','刚出锅的饺子','阳台的绣球','学包饺子','周六的约定','银杏叶落了','冬日的餐桌']
 const icon='<svg viewBox="0 0 24 24" fill="none" stroke="#2276ef" stroke-width="1.8"><rect x="2" y="3" width="20" height="18" rx="4" fill="white"/><circle cx="8" cy="9" r="1.5"/><path d="m3 18 5-5 3 3 5-6 6 7"/></svg>'
 const asset=file=>pics['frame16/'+file]
 const img=id=>'<img alt="'+labels[id]+'" src="'+asset(id+'.jpg')+'">'
 const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
 const card=html=>'<div class="card col">'+html+'</div>'
 const prefix='xl-frame16:'
 let screen,body,foot,refresh,scope,player,playing,rotate,recordTimer,sendTimer,recallTimer,stay=false
 // Opening a reply never changes the home selection or the tablet login.
 const multiInbox=!pad&&root.hasAttribute('data-family-inbox')
 let threadOwner=null
 const recipient=()=>threadOwner?D.people.find(p=>p.dev===threadOwner.dev&&p.id===threadOwner.id):person()
 const who=(p=recipient())=>p?p.dev+':'+p.id:null
 const actor=(p=recipient())=>pad?'pad':String(accountFor(owner(p))??'admin')
 function eligible(p=recipient()){
  if(pad)return true
  if(!p||!owner(p))return false
  if(actor(p)==='admin')return !!owner(p).admin
  const id=Number(actor(p))
  return p.contacts.includes(id)&&contact(id)?.status==='已通过'
 }
 function inboxPeople(){
  return D.devs.flatMap(d=>members(d).filter(p=>allowed('users',p)&&eligible(p)))
 }
 // The original data format only stored voice replies from the tablet.
 const fromElder=m=>!!m&&(m.from?m.from==='tablet':!!m.voice)
 const replied=item=>item.messages.some(fromElder)
 const canAnswer=item=>fromElder(item.messages.at(-1))
 const recallWindow=120000
 const recallTime=item=>item.at+recallWindow-Date.now()
 const canRecall=item=>!pad&&eligible()&&item&&!item.removed&&item.sender===actor()&&!replied(item)&&recallTime(item)>0
 const identity=(p=recipient())=>who(p)+':'+actor(p)
 const name=()=>esc(recipient()?.name)
 const key=(p=recipient())=>prefix+who(p)+':'
 const received=item=>item.receivedAt??item.at
 // Full-tour fixtures belong to the original living-room profile only.
 // Edits and withdrawal records always win, without writing on first view.
 const examples=parent.fullWalk?.familyExamples?.()||[]
 const exampleFor=item=>who()==='1:1'&&examples.find(row=>row.id===item.id&&row.sender===item.sender)
 const exampleOrder=new Map(examples.map((item,i)=>[item.id,i]))
 function stamp(ms){
  const date=new Date(ms)
  const year=date.getFullYear()===new Date().getFullYear()?undefined:'numeric'
  return date.toLocaleString('zh-CN',{year,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
 }
 // Each share is its own record. A reply or dismissal never changes a different recipient.
 function all(p=recipient()){
  const base=key(p),items=[]
  for(const k of Object.keys(localStorage)){
   if(!k.startsWith(base))continue
   try{
    const item=JSON.parse(localStorage[k])
    if(!item||k!==base+item.id||(!pad&&item.sender!==actor(p)))continue
    if(!item.removed&&(!Array.isArray(item.images)||!item.images.length||!item.images.every(n=>Number.isInteger(n)&&labels[n])))continue
    if(!Array.isArray(item.messages))item.messages=[]
    items.push(item)
   }catch{/* Ignore incomplete demo records without touching other stored data. */}
  }
  if(examples.length&&who(p)==='1:1'){
   for(const sample of examples){
    if(!pad&&sample.sender!==actor(p))continue
    if(!items.some(item=>item.id===sample.id))items.push(structuredClone(sample))
   }
  }
  // Three relatives sent photos in the same minute. Keep T09's order after edits.
  return items.sort((a,b)=>b.at-a.at||(exampleOrder.get(a.id)??-1)-(exampleOrder.get(b.id)??-1))
 }
 const get=id=>all().find(v=>v.id===id)
 function put(item){
  if(scope!==identity()||!person()||!eligible()||(threadOwner&&!allowed('users',recipient())))return exit()
  const frameKey=key()+item.id,value=JSON.stringify(item)
  localStorage.setItem(frameKey,value)
  relay?.contentWindow.postMessage({frameKey,value},peer)
 }
 function change(id,edit){
  const item=get(id)
  if(!item||item.removed)return open()
  edit(item);put(item)
 }
 function share(images,voice,text){
  const at=Date.now()
  const item={id:at+'-'+Math.random().toString(36).slice(2),at,images,voice,text,
   sender:pad?'admin':actor(),messages:[],seen:false,heard:false,received:pad}
  put(item)
  return item
 }
 function syncFrame(k){
  if(!k?.startsWith(prefix))return
  if(multiInbox){
   refreshInbox()
   if(screen?.classList.contains('familyInbox'))return open(true)
  }
  if(!k.startsWith(key())||!person())return
  const item=get(k.slice(key().length))
  if(!item)return
  if(!pad&&!multiInbox)refreshInbox()
  if(hasPhotoTabs&&item.removed){
   localStorage.removeItem(likesKey(item))
   fixedSlide() // Drop a withdrawn standby picture even if the list is closed.
  }
  if(pad&&!item.removed&&!item.received){
   item.received=true
   item.receivedAt??=Date.now()
   const value=JSON.stringify(item)
   localStorage.setItem(k,value)
   relay?.contentWindow.postMessage({frameKey:k,value},peer)
  }
  if(screen?.isConnected&&scope===identity()){
   if(item.removed&&screen.dataset.item===item.id){
    if(screen.classList.contains('dark')){stay=false;return standby()}
    open(!!threadOwner)
    return note('这组照片已撤回')
   }
   refresh?.(item)
  }else if(pad&&[73,74,273].includes(page)&&!route){
   showArrival()
  }
 }
 addEventListener('storage',e=>syncFrame(e.key))
 if(relay){
  const sync=()=>relay.contentWindow.postMessage({syncFrames:true},peer)
  relay.addEventListener('load',sync)
  sync()
  addEventListener('message',e=>{
   if(e.origin!==peer||e.source!==relay.contentWindow)return
   const {frameKey:k,value}=e.data||{}
   if(typeof k!=='string'||!k.startsWith(prefix)||typeof value!=='string'||localStorage.getItem(k)===value)return
   // A late delivery receipt must never resurrect a withdrawn group.
   const local=localStorage.getItem(k)
   if(local){
    try{if(JSON.parse(local).removed)return}catch{/* Replace an incomplete local snapshot. */}
   }
   localStorage.setItem(k,value);syncFrame(k)
  })
 }
 function silence(){
  if(hasPhotoTabs)photoTalk.stop()
  if(player){player.onended=null;player.pause();player=null}
  if(playing){playing.classList.remove('playing');if(!playing.bindVoice)playing.innerHTML=playing.dataset.idle;playing=null}
  if('speechSynthesis' in window)speechSynthesis.cancel()
 }
 function stop(){
  threadOwner=null
  clearTimeout(rotate);clearInterval(recordTimer);clearTimeout(sendTimer);clearTimeout(recallTimer);silence()
  screen?.remove();screen=null;refresh=null
  root.querySelector('.frame-arrival')?.remove()
 }
 function note(s){if(screen)screen.querySelector('.status').textContent=s}
 function play(file,b,end,memory){
  if(playing===b&&player){
   if(player.paused){player.play().catch(e=>{if(e.name!=='AbortError'&&playing===b)note('请重新点播')});if(!b.bindVoice)b.textContent='Ⅱ　暂停'}
   else {player.pause();if(!b.bindVoice)b.textContent='▶　继续播放'}
   return
  }
  silence();clearTimeout(rotate)
  playing=b;b.classList.add('playing')
  if(!b.bindVoice){b.dataset.idle=b.innerHTML;b.textContent='Ⅱ　暂停'}
  const audio=player=new Audio(asset(file))
  if(memory){
   if(memory.offset)audio.currentTime=memory.offset
   audio.ontimeupdate=()=>{if(audio===player&&!audio.ended)memory.offset=audio.currentTime}
  }
  audio.onended=()=>{
   if(memory){memory.heard=true;memory.offset=0}
   silence()
   end?.()
  }
  b.bindVoice?.(audio)
  audio.play().catch(error=>{
   // A pause while the first buffer loads deliberately interrupts play().
   if(error.name==='AbortError'||audio!==player)return
   silence()
   note('请点播放按钮重试')
  })
 }
 function button(label,action,style='',content=label){
  const id=actions.push(action)-1
  return '<button type="button" data-act="'+id+'" class="'+style+'" aria-label="'+esc(label)+'">'+content+'</button>'
 }
 const primary=(s,f)=>button(s,f,'main')
 const wave=label=>'▶　'+label+'　<span class="wave">▏▎▏▍▏▎</span>'
 const listen=(label,file,end)=>button(label,b=>play(file,b,end),'',wave(label))
 function page16(title,tip,prev=repaint,style='',id=''){
  if(title===frameTitle)stay=false
  const keepOwner=id?threadOwner:null
  stop();close()
  threadOwner=keepOwner
  if(!who())return users()
  if(!eligible()){say('仅已关联的家人可以分享照片');return false}
  scope=identity()
  route=prev
  screen=document.createElement('section')
  screen.id='frame16';screen.dataset.item=id;screen.className=(pad?'pad ':'')+style
  screen.innerHTML='<header><button aria-label="返回上级">‹</button><b>'+title+'</b><button aria-label="关闭'+(hasPhotoTabs?frameTitle:'相框')+'">关闭</button></header><div class="scroll col"></div><div class="status" role="status"></div><div class="foot"></div>'
  body=screen.querySelector('.scroll');foot=screen.querySelector('.foot')
  screen.querySelector('header button').onclick=prev
  screen.querySelector('header button:last-child').onclick=exit
  if(hasPhotoTabs){
   const header=screen.querySelector('header')
   photoViews.navigation(header,...header.children)
  }
  screen.onpointerdown=screen.onpointerup=e=>e.stopPropagation()
  screen.onclick=e=>{
   e.stopPropagation()
   const b=e.target.closest('[data-act]')
   if(!b)return
   if(identity()!==scope||!eligible()||(threadOwner&&!allowed('users',recipient())))return exit()
   actions[b.dataset.act]?.(b)
  }
  root.append(screen)
  parent.describe(0,title,tip)
  return true
 }
 const list=()=>all().filter(x=>!x.removed)
 const senderTitle=item=>item.sender==='admin'?'小敏':exampleFor(item)?.author||contact(Number(item.sender))?.name||'家人'
 const senderName=item=>esc(senderTitle(item))
 const cover=item=>labels[item.images[0]]
 // Older replies only identify the group. Keep its cover as their fallback.
 function replyPhoto(item,reply=item.messages.findLast(fromElder)){
  const index=reply?.photoIndex
  return Number.isInteger(index)&&index>=0&&index<item.images.length?index:0
 }
 // Viewing the thread acknowledges the notification, not audio playback.
 const readKey=(item,p)=>'xl-frame-read:'+identity(p)+':'+item.id
 const unread=(item,p)=>!pad&&canAnswer(item)&&Number(localStorage.getItem(readKey(item,p)))<item.messages.length
 function refreshInbox(){
  const hasReply=multiInbox?inboxPeople().some(p=>all(p).some(item=>!item.removed&&unread(item,p))):
   !!who()&&eligible()&&list().some(item=>unread(item))
  root.querySelectorAll('button[aria-label="消息"],.frame-entry.inbox').forEach(b=>b.classList.toggle('frameReplyDot',hasReply))
 }
 function acknowledge(item){
  if(!unread(item))return
  localStorage.setItem(readKey(item),String(item.messages.length))
  refreshInbox()
 }
 function tile(item,backTo){
  const last=item.messages.at(-1)
  const chatCount=hasPhotoTabs&&last?' · '+(1+item.messages.length)+' 条聊天记录':''
  const status=pad?(hasPhotoTabs?'':senderName(item)+'　')+(!item.seen?'新照片　':'')+(item.voice&&!item.heard?'新语音　':''):(item.received?'已送达':'已发送')
  const author=last&&(fromElder(last)===pad?'我':pad?senderName(item):name())
  const demo=hasPhotoTabs&&exampleFor(item)
  const summary=last&&!demo?author+' · '+(last.voice?'语音':esc(last.text)):esc(item.text||'')
  const mark=unread(item)?'<b class="replyFlag">新回复</b>':''
  const title=hasPhotoTabs?(demo?esc(demo.author):senderName(item))+' · '+cover(item):cover(item)
  const when=stamp(hasPhotoTabs?received(item):item.at)
  return button('打开'+cover(item),()=>detail(item.id,pad?0:replyPhoto(item),backTo),'card line',img(item.images[0])+
   '<span>'+title+mark+'<small>'+when+' · '+item.images.length+' 张'+chatCount+'</small>'+
   (status?'<small>'+status+'</small>':'')+'<small class="previewText">'+summary+'</small></span>›')
 }
 // Frame tabs are shared with the walkthrough only on the V1.6 tablet.
 const hasPhotoTabs=pad&&typeof photoViews!=='undefined'
 const frameTitle=hasPhotoTabs?photoViews.title:'电子相框'
 function photoNav(kind,selected,select){
  const group=document.createElement('div')
  group.className=kind==='source'?'row photoSources':'photoFilters'
  group.setAttribute('role','group')
  group.setAttribute('aria-label',kind==='source'?frameTitle:'筛选分享记录')
  photoViews[kind].forEach((label,i)=>{
   const el=document.createElement('button')
   el.type='button'
   el.className='solid'
   photoViews.decorate(el,kind,label,i===selected)
   el.onclick=()=>{
    if(identity()!==scope||!eligible())return exit()
    if(i!==selected)select(i)
   }
   group.append(el)
  })
  if(kind==='source'){
   screen.querySelector('header b').textContent=frameTitle
   body.before(group)
  }else body.before(group)
 }
 function localAlbum(selected=null){
  const restore=()=>localAlbum()
  const leave=()=>{stop();close();if(page===167)back();else repaint()}
  const localPage=(title,tip,prev)=>{
   if(!page16(title,tip,prev))return false
   const dismiss=screen.querySelector('header button:last-child')
   dismiss.setAttribute('aria-label','关闭我的照片')
   dismiss.onclick=leave
   return true
  }
  if(selected!=null){
   if(!localPage('本机照片','查看平板上保存的照片，返回后仍在「我的照片」。',restore))return
   body.append(photoViews.localPhoto(pics[167][1],selected))
   foot.innerHTML=button('返回我的照片',restore)
   return
  }
  if(!localPage('我的照片','只显示平板本机照片。家人分享和聊天在首页第三屏的「家人时光」中。',leave))return
  body.innerHTML='<div class="localGrid">'+Array.from({length:6},(_,i)=>
   button('本机照片 '+(i+1),()=>localAlbum(i),'','')).join('')+'</div>'
  body.querySelectorAll('.localGrid button').forEach((b,i)=>b.append(photoViews.localPhoto(pics[167][1],i)))
 }
 function familyPhotos(items,liked,offsets){
  const restore=()=>open(false,liked,offsets)
  photoNav('source',0,()=>familyAlbum(restore))
  photoNav('filter',liked?1:0,i=>open(false,i===1,offsets))
  const listBody=body
  listBody.onscroll=()=>{if(listBody.isConnected)offsets[+liked]=listBody.scrollTop}
  if(liked){
   const photos=items.flatMap(item=>item.images.flatMap((k,i)=>likedAt(item,i)?
    [button('查看'+labels[k],()=>detail(item.id,i,restore),'line card favoritePhoto',
     img(k)+'<span>'+labels[k]+'<small>'+senderName(item)+' · '+stamp(received(item))+'</small></span>›')]:[]))
   if(photos.length)body.insertAdjacentHTML('beforeend','<small>已喜欢 '+photos.length+' 张 · 最近收到的在前</small>')
   body.insertAdjacentHTML('beforeend',photos.join('')||card('<h3>还没有喜欢的照片</h3><small>打开家人发来的照片，点一下「喜欢」。</small>'))
  }else{
   body.insertAdjacentHTML('beforeend',items.map(item=>tile(item,restore)).join('')||
    card('<h3>等待家人分享</h3><small>家人发来的照片和留言会显示在这里。</small>'))
  }
  foot.innerHTML=button('待机相框',()=>standby())
 }
 function familyInbox(){
  if(!page16('相框互动','按最新回复时间汇总本人分享过的照片。打开一组只清除该组的提醒，首页收件人保持不变。',repaint,'familyInbox'))return
  const rows=[]
  for(const p of inboxPeople()){
   for(const item of all(p)){
    if(item.removed)continue
    const reply=item.messages.findLast(fromElder)
    if(reply)rows.push({p,item,reply,at:reply.at||item.at})
   }
  }
  rows.sort((a,b)=>b.at-a.at)
  body.innerHTML=rows.map(({p,item,reply,at})=>{
   const mark=unread(item,p)?'<b class="replyFlag">新回复</b>':canAnswer(item)?'':' · 已回复'
   const kind=reply.voice?'语音回复':reply.text==='😊'?'发来一个笑脸':'文字回复'
   const photo=item.images[replyPhoto(item,reply)]
   const label=p.name+' · '+labels[photo]
   return button(label,()=>{
    const selected=inboxPeople().find(v=>v.id===p.id&&v.dev===p.dev)
    const share=selected&&all(selected).find(v=>v.id===item.id&&!v.removed&&replied(v))
    if(!share){
     open(true)
     return note('这组照片已不可查看')
    }
    threadOwner=selected
    detail(share.id,replyPhoto(share),()=>open(true))
   },'card line',img(photo)+'<span>'+esc(label)+mark+'<small>'+kind+' · '+stamp(at)+'</small></span>›')
  }).join('')||card('<h3>还没有回复</h3><small>家人回复照片后，就能在这里看到。</small>')
  foot.innerHTML=button('查看全部分享',()=>open())
  refresh=()=>open(true)
 }
 function open(inbox=false,liked=false,offsets=[0,0]){
  threadOwner=null
  if(inbox&&multiInbox)return familyInbox()
  if(!page16(inbox?'相框互动':frameTitle,inbox?'只列出家人回应过的分享。红点表示有新回复，打开对应对话后清除。':hasPhotoTabs?'上下滑动看不同家人发来的照片。最近收到的在前，点开可看原图、听原声和查看聊天，返回时保留浏览位置。点「我的喜欢」找收藏的单张照片，点「时光相册」按时间回顾。':pad?'点照片查看聊天，或进入待机相框。下方指令用于模拟老人对小林说话，不启用麦克风。|双端联动|在同一浏览器打开安卓端，选择同一位被看护人。':'接收人沿用 App 首页的选择。|演示方式|选择示例照片与原声，打开同一浏览器的平板端查看送达和回复。'))return
  body.innerHTML='<div>'+row('<h2>'+name()+'</h2>','<small>'+esc(current().name)+'</small>')+'</div>'
  // Replies bump the inbox, but keep the tablet's photo groups in receipt order.
  const orderTime=hasPhotoTabs?received:item=>item.messages.at(-1)?.at||item.at
  const items=list().filter(x=>!inbox||replied(x)).sort((a,b)=>orderTime(b)-orderTime(a))
  if(hasPhotoTabs)familyPhotos(items,liked,offsets)
  else{
   if(pad)body.innerHTML+=row(primary('待机相框',()=>standby()),button('时光相册',memories))
   body.innerHTML+=items.length?items.map(item=>tile(item,()=>open(inbox))).join(''):card(img(3)+'<h3>'+(inbox?'还没有回复':pad?'等待家人分享':'和'+name()+'分享今天的趣事')+'</h3><small>'+(pad?'没有家人照片时，待机相框会轮播内置风景。':inbox?'家人回复照片后，就能在这里看到。':'选张照片，还可以配一句话或一段语音。')+'</small>')
  }
  if(pad){
   const demo=()=>{share([0,1],true,'您教我们做的风筝飞起来了！');standby(null,true)}
   reviewCommands(items[0],0,demo)
  }else if(inbox)foot.innerHTML=button('查看全部分享',()=>open())
  else foot.innerHTML=primary('分享新鲜事',()=>pick({images:[],text:'',voice:false}))
  if(hasPhotoTabs)body.scrollTop=offsets[+liked]
  refresh=()=>open(inbox,liked,offsets)
  if(pad)for(const v of items)if(!v.received){v.received=true;v.receivedAt??=Date.now();put(v)}
 }
 function pick(d){
  page16('选择照片','按勾选顺序排列。选好后可配一句话，也可以直接分享。',()=>open())
  body.innerHTML='<h3>分享给 '+name()+'</h3><div class="grid">'+labels.map((label,i)=>
   button(label,()=>{d.images=d.images.includes(i)?d.images.filter(n=>n!==i):[...d.images,i];update()},'photo',img(i)+'<i></i>')).join('')+'</div>'
  foot.innerHTML=primary('下一步',()=>edit(d))
  function update(){
   body.querySelectorAll('.photo').forEach((el,i)=>{
    const at=d.images.indexOf(i)
    el.setAttribute('aria-pressed',at>=0);el.lastElementChild.textContent=at<0?'':at+1
   })
   foot.firstChild.disabled=!d.images.length;foot.firstChild.textContent='下一步（'+d.images.length+' 张）'
  }
  update()
 }
 function edit(d){
  page16('分享照片','在这里一次写好配文。照片可以单独发，配文和语音均可跳过。录音使用放风筝样音。',()=>pick(d))
  body.innerHTML=row('<h3>分享给 '+name()+'</h3>',button('调整照片',()=>pick(d)))+
   '<div class="grid">'+d.images.map(img).join('')+'</div><textarea rows="2" maxlength="100" aria-label="照片配文" placeholder="说说照片里的事（选填）">'+esc(d.text)+'</textarea>'+
   (d.voice?row(listen('试听 6 秒','kite.mp3'),button('移除语音',()=>{d.voice=false;edit(d)})):button('录制留言',()=>record(d)))
  body.querySelector('textarea').oninput=e=>d.text=e.target.value
  foot.innerHTML=primary('分享给'+name(),b=>{
   if(b.disabled||!d.images.length||d.images.length>9)return
   b.disabled=true
   const item=share(d.images,d.voice,d.text.trim())
   detail(item.id)
   guardSubmit()
  })
 }
 function record(d,id,index=0,backTo){
  const prev=()=>id?detail(id,index,backTo):edit(d)
  const item=id?get(id):null
  const ownerKey=identity()
  function available(){
   const latest=get(id)
   return ownerKey===identity()&&latest&&!latest.removed&&latest.sender===item?.sender&&
    latest.images[index]!=null&&latest.images[index]===item.images[index]&&
    (!hasPhotoTabs||canUseShare(latest))
  }
  function unavailable(){
   open()
   note('这组照片已不可回复，录音未发送')
  }
  if(id&&!available())return unavailable()
  if(!page16(id?'回一句':'录制留言','模拟录音，不访问麦克风。录好后可以试听，需点按确认才发送。|录音示例|'+(pad?'下回带上我，咱们一起去放！':'妈，快看！您教我们做的风筝飞起来啦！'),prev,'',id))return
  body.innerHTML='<h3>'+(pad?'回复给'+senderName(item):'分享给 '+name())+'</h3>'+img((item||d).images[index])+
   '<div class="record">00:00</div><div class="center">正在录音</div><small class="center">录好后可以先听一听</small>'
  let sec=0
  function finish(){
   if(!id){d.voice=true;edit(d);return guardSubmit()}
   if(!available())return unavailable()
   const target=pad?senderName(item):name()
   if(!page16('确认回复','可先试听或重录。确认后只发给这段对话的另一方，取消不发送。',prev,'',id))return
   body.innerHTML='<h3>回复给'+target+'</h3>'+img(item.images[index])+listen(pad?'试听 5 秒':'试听 6 秒',pad?'reply.mp3':'kite.mp3')+button('重新录制',()=>record(null,id,index,backTo))+button('取消回复',prev)
   foot.innerHTML=primary('发给'+target,()=>{
    if(!available())return unavailable()
    sendReply(id,index,backTo,{voice:true},'已发给'+target)
   })
   guardSubmit()
  }
  recordTimer=setInterval(()=>{body.querySelector('.record').textContent='00:0'+(++sec);if(sec===(pad?5:6))finish()},1000)
  foot.innerHTML=button('取消',prev)+primary('完成录音',finish)
 }
 function original(item,done){
  const memory=pad&&hasPhotoTabs?playbackMemory(item):null
  const label=memory?.offset?'继续听留言':item.heard||!pad?'听原声 6 秒':'新语音 6 秒'
  return button(label,b=>play('kite.mp3',b,()=>{
   if(pad)change(item.id,x=>x.heard=true)
   done?.()
  },memory),'',wave(label))
 }
 // Keep the standby choice on this tablet, separate from the shared group and its likes.
 const standbyKey=()=>'xl-frame-standby:'+who()
 function fixedSlide(items){
  const saved=localStorage.getItem(standbyKey())
  if(!saved)return null
  try{
   const {id,index,photo}=JSON.parse(saved)
   const item=(items||albumSources()).find(v=>v.id===id)
   if(item&&Number.isInteger(index)&&photo!=null&&item.images[index]===photo)return {item,index}
  }catch{/* Discard an unreadable selection. */}
  localStorage.removeItem(standbyKey())
  return null
 }
 function standbyButton(item,index){
  const selected=()=>{
   const current=fixedSlide()
   return current?.item.id===item.id&&current.index===index
  }
  const label=standbyPhotoLabel(selected())
  return button(label,b=>{
   const active=selected()
   if(active)localStorage.removeItem(standbyKey())
   else{
    const group=albumSources().find(v=>v.id===item.id)
    if(!group||group.images[index]!==item.images[index])return note('这张照片已无法使用')
    localStorage.setItem(standbyKey(),JSON.stringify({id:item.id,index,photo:item.images[index]}))
   }
   b.textContent=standbyPhotoLabel(!active)
   b.setAttribute('aria-label',b.textContent)
   note(active?'已取消固定，恢复原主题':'已设为待机图，待机时只显示这张')
  },'fixPhoto')
 }
 // Older records have a single favorite flag and no per-photo read history.
 // Store the tablet's hearts outside the message record relayed to family members.
 const likesKey=item=>'xl-frame-likes:'+who()+':'+item.id
 function likedAt(item,index){
  const flags=hasPhotoTabs?localStorage.getItem(likesKey(item)):null
  if(flags!==null)return flags[index]==='1'
  return item.favorites?.includes(index)??!!item.liked
 }
 const seenAt=(item,index)=>item.seen||item.viewed?.includes(index)
 function toggleFavorite(item,index){
  if(hasPhotoTabs){
   const flags=item.images.map((_,i)=>likedAt(item,i)!==(i===index)?'1':'0')
   localStorage.setItem(likesKey(item),flags.join(''))
   return
  }
  change(item.id,share=>{
   const favorites=new Set(share.favorites??(share.liked?share.images.map((_,i)=>i):[]))
   if(favorites.has(index))favorites.delete(index)
   else favorites.add(index)
   share.favorites=[...favorites]
   share.liked=!!share.favorites.length
  })
 }
 function favoriteButton(item,index,backTo,onChange){
  const liked=likedAt(item,index)
  const label=(liked?'已':'')+(hasPhotoTabs?'喜欢':'收藏')
  return button(label,b=>{
   toggleFavorite(item,index)
   if(!hasPhotoTabs)return detail(item.id,index,backTo)
   // Keep the audio element and scroll position intact.
   const active=likedAt(item,index)
   const next=active?'已喜欢':'喜欢'
   b.textContent=(active?'♥ ':'♡ ')+next
   b.setAttribute('aria-label',next)
   b.setAttribute('aria-pressed',String(active))
   onChange(active)
   note(active?'已加入「分享记录」里的「我的喜欢」':'已从「我的喜欢」移除')
  },'plain heart',(liked?'♥ ':'♡ ')+label)
 }
 function sendReply(id,index,backTo,message,status){
  const item=get(id)
  if(!item||item.removed)return open()
  if(!pad&&!canAnswer(item)){
   detail(id,index,backTo)
   return note('已回复，等家人回话吧')
  }
  item.messages.push({...message,photoIndex:index,from:pad?'tablet':'app',at:Date.now()})
  put(item)
  detail(id,index,backTo)
  if(hasPhotoTabs&&message.voice)photoViews.replySent(screen,senderName(item))
  else note(status)
  body.scrollTop=body.scrollHeight
  guardSubmit()
 }
 function guardSubmit(){
  // The new footer occupies the send button's position. Ignore the second tap of a double click.
  const buttons=foot.querySelectorAll('button:not(:disabled)')
  buttons.forEach(b=>b.disabled=true)
  sendTimer=setTimeout(()=>buttons.forEach(b=>b.disabled=false),350)
 }
 function conversation(item){
  return item.messages.map(m=>{
   const mine=pad===fromElder(m)
   const who=mine?'我':pad?senderName(item):name()
   const when=Number.isFinite(m.at)?'　'+stamp(m.at):''
   const length=fromElder(m)?'5 秒':'6 秒'
   const content=m.voice?button(who+'的回复 '+length,b=>play(fromElder(m)?'reply.mp3':'kite.mp3',b),'',wave('回复 '+length)):
    '<p>'+esc(m.text)+'</p>'+(pad&&!mine?button('听这条留言',b=>m.text==='好呀，那就周六见。'?play('yes.mp3',b):readText(m.text)):'')
   return '<div class="message'+(mine?' mine':'')+'"><small>'+who+when+'</small>'+content+'</div>'
  }).join('')
 }
 function recall(item,index,backTo){
  const id=item.id
  const cancel=()=>detail(id,index,backTo)
  function expired(){
   cancel()
   note('已超过 2 分钟，不能撤回了')
  }
  if(!canRecall(get(id)))return cancel()
  page16('确认撤回','仅发送成功后 2 分钟内且对方未回复，原分享人可以撤回。确认时重新核验。',cancel,'',id)
  body.innerHTML=img(item.images[index])+'<h3>撤回发给'+name()+'的 '+item.images.length+' 张照片？</h3><p>照片和随附的留言会从双方的相框中移除，已另存的副本不受影响。</p>'
  foot.innerHTML=button('取消',cancel)+primary('确认撤回',()=>{
   const latest=get(id)
   if(!latest||latest.removed)return open()
   if(replied(latest))return answered()
   if(!canRecall(latest))return expired()
   put({id,at:latest.at,sender:latest.sender,removed:true})
   open()
   note('已撤回这次分享')
  })
  function answered(){
   cancel()
   note('家人已回复，已保留这组照片')
  }
  refresh=next=>{if(next.id===id&&replied(next))answered()}
  recallTimer=setTimeout(expired,Math.max(0,recallTime(item)))
 }
 function markViewed(item,index){
  if(pad&&!seenAt(item,index)){
   item.viewed=[...(item.viewed||[]),index]
   item.seen=item.viewed.length===item.images.length
   item.received=true
   put(item)
  }
 }
 function detail(id,index=0,backTo=()=>open(),draft=null){
  const item=get(id)
  if(!item||item.removed)return open()
  markViewed(item,index)
  acknowledge(item)
  const waiting=!pad&&!replied(item)
  const tip=pad?'可以只看照片。想回话时，点「回一句」或对小林说「帮我回一句」，确认后再发送。':
   waiting?'分享已完成。家人回复后，从「消息 → 相框互动」打开这组照片。':
   canAnswer(item)?'先看家人的回复，可回一句文字或语音。家人已经回复，这组分享无法撤回。':'回复已发出。等家人再次回应后，可以接着聊。'
  page16(waiting?'分享详情':'照片聊天',tip,backTo,'',id)
  const image=item.images[index]
  let favoriteCommand
  body.innerHTML=row('<h3>'+(pad?senderName(item)+'分享的照片':'分享给 '+name())+'</h3>',pad?
   favoriteButton(item,index,backTo,active=>{
    if(favoriteCommand)favoriteCommand.textContent=heartCommand(active)
   }):
   '<small>'+(item.received?'已送达':'已发送')+'</small>')+
   '<div class="cover">'+img(image)+'<strong>'+labels[image]+'　'+(index+1)+' / '+item.images.length+'</strong></div>'+
   (item.images.length>1?row(index>0?button('上一张',()=>detail(id,index-1,backTo,draft)):'',index+1<item.images.length?button('下一张',()=>detail(id,index+1,backTo,draft)):''):'')+
   (hasPhotoTabs?row(button('小林讲讲',()=>explainPhoto(item,index,backTo),'talkEntry'),standbyButton(item,index)):'')+
   (item.text?'<p class="caption">'+esc(item.text)+'</p>':'')+(item.voice?original(item,()=>{if(pad)detail(id,index,backTo)}):'')+
   '<div class="conversation col" aria-live="polite">'+conversation(item)+'</div>'
  if(pad){
   if(replied(item)){
    body.innerHTML+=button(item.saved?'移出时光相册':'把这段对话存入时光相册',()=>{
     change(id,x=>x.saved=!x.saved)
     detail(id,index,backTo)
    })
   }
   const panel=reviewCommands(item,index,null,backTo)
   if(hasPhotoTabs){
    const active=likedAt(item,index)
    body.querySelector('.heart').setAttribute('aria-pressed',String(active))
    favoriteCommand=[...panel.querySelectorAll('button')].find(b=>b.textContent===heartCommand(active))
    foot.classList.add('photoReply')
   }
   foot.innerHTML=button('发个笑脸',()=>smile(item,index,backTo))+primary('回一句',()=>record(null,id,index,backTo))
  }else{
   const closeEditor=()=>detail(id,index,backTo)
   if(draft&&canAnswer(item)){
    foot.classList.add('writing')
    foot.innerHTML='<textarea rows="2" aria-label="继续聊天" placeholder="回复'+name()+'" maxlength="100"></textarea>'+
     row(button('取消',closeEditor),primary('发送回复',b=>{
      const text=field.value.trim()
      if(!text||b.disabled)return
      b.disabled=true
      sendReply(id,index,backTo,{text},'回复已发出')
     }))
    const field=foot.querySelector('textarea'),send=foot.querySelector('.main')
    field.value=draft.text
    field.oninput=()=>{draft.text=field.value;send.disabled=!draft.text.trim()}
    field.oninput()
    field.focus()
    body.scrollTop=body.scrollHeight
   }else{
    if(canRecall(item)){
     body.innerHTML+=button('撤回分享',()=>recall(item,index,backTo),'plain recall')
     recallTimer=setTimeout(()=>detail(id,index,backTo),Math.max(0,recallTime(item)))
    }
    if(canAnswer(item)){
     if(item.messages.at(-1).voice)foot.innerHTML=primary('听回复',()=>body.querySelector('.message:last-child button')?.click())
     foot.innerHTML+=button('回文字',()=>detail(id,index,backTo,{text:''}))+button('回语音',()=>record(null,id,index,backTo))
    }else{
     foot.innerHTML=threadOwner?primary('返回相框互动',backTo):primary('返回相框',()=>open())
    }
   }
  }
  refresh=next=>{
   if(next.id!==id){
    if(!next.removed)note(pad?'家人发来了新消息，可稍后查看':'其他照片有更新，可返回相框查看')
    return
   }
   if(next.messages.length===item.messages.length){
    if(!pad&&next.received)body.querySelector('.row small').textContent='已送达'
    return
   }
   // Incoming replies must not discard the draft, selection or current photo.
   if(draft&&canAnswer(next)){
    body.querySelector('.conversation').innerHTML=conversation(next)
    acknowledge(next)
    item.messages=next.messages
    note('收到新回复，已保留输入')
    body.scrollTop=body.scrollHeight
    return
   }
   detail(id,index,backTo)
   note(pad?'收到新留言':canAnswer(next)?'家人回复了':'回复已发出')
   body.scrollTop=body.scrollHeight
  }
 }
 function smile(item,index,backTo){
  const id=item.id
  const cancel=()=>detail(id,index,backTo)
  page16('发个笑脸','确认后有 5 秒可以撤销。倒计时结束前不通知对方，退出此页也会取消。',cancel,'',id)
  body.innerHTML=img(item.images[index])+'<h2 class="center">😊</h2><h3 class="center">给'+senderName(item)+'发个笑脸？</h3>'
  foot.classList.add('smileActions')
  foot.innerHTML=button('取消',cancel)+primary('确认发送',()=>{
   foot.innerHTML=button('撤销发送',cancel)
   let seconds=5
   note('5 秒后发出')
   recordTimer=setInterval(()=>{
    if(--seconds>0)return note(seconds+' 秒后发出')
    clearInterval(recordTimer)
    if(scope!==identity())return exit()
    sendReply(id,index,backTo,{text:'😊'},'笑脸已发出')
   },1000)
  })
 }
 // Bind each spoken intent to the same action as its touch equivalent.
 const heartCommand=active=>active?'取消红心':'收藏这张'
 function reviewCommands(item,index=0,receive,backTo){
  const target=screen
  const commands=[]
  function add(label,run){
   commands.push([label,()=>{
    if(screen!==target||!target.isConnected||identity()!==scope)return
    if(item&&(!get(item.id)||get(item.id).removed))return open()
    run()
   }])
  }
  if(item){
   const id=item.id,image=item.images[index]
   if(target.classList.contains('dark'))add('回看照片',()=>target.querySelector('[aria-label="回看照片"]').click())
   add('打开这张照片',()=>detail(id,index,backTo))
   const flip=i=>target.classList.contains('dark')?standby(id,false,i):detail(id,i,backTo)
   if(!target.classList.contains('dailyFrame')&&index>0)add('上一张',()=>flip(index-1))
   if(!target.classList.contains('dailyFrame')&&index+1<item.images.length)add('下一张',()=>flip(index+1))
   if(item.voice)add('听家人的原声',()=>{
    const b=body.querySelector('.voicePlay,[aria-label="新语音 6 秒"],[aria-label="继续听留言"],[aria-label="听原声 6 秒"],[aria-label^="这张的留言"]')
    if(b)b.click()
    else play('kite.mp3',document.createElement('button'),()=>change(id,x=>x.heard=true))
   })
   const explain=()=>{
    const hint=target.querySelector('.arrivalTalk')
    if(hint)return hint.click()
    explainPhoto(item,index,backTo,target.classList.contains('dark')?backTo:undefined)
   }
   if(target.classList.contains('dailyFrame')){
    for(const control of target.querySelectorAll('.slideNext,.arrivalMain')){
     add(control.getAttribute('aria-label'),()=>control.click())
    }
   }
   if(hasPhotoTabs)add(standbyTalk.label,explain)
   add('照片里有什么',()=>{
    if(hasPhotoTabs)return explain()
    note(image===0?'一位大人和穿黄衣服的孩子对着镜头笑，旁边有一只风筝。':labels[image])
    if(image===0)play('describe.mp3',document.createElement('button'))
    else readText(labels[image])
   })
   if(item.text)add('读一下配文',()=>readText(item.text))
   add('发个笑脸',()=>smile(item,index,backTo))
   const latestText=item.messages.findLast(m=>!fromElder(m)&&m.text)
   if(latestText)add('读一下最新留言',()=>readText(latestText.text))
   add('帮我回一句',()=>record(null,id,index,backTo))
   if(!hasPhotoTabs||item.messages.length)add('看看聊天记录',()=>{detail(id,index,backTo);body.scrollTop=body.scrollHeight})
   add(heartCommand(likedAt(item,index)),()=>{
    const heart=hasPhotoTabs&&target.querySelector('.heart')
    if(heart)return heart.click()
    toggleFavorite(item,index)
    if(target.classList.contains('dark'))backTo()
    else detail(id,index,backTo)
   })
  }
  if(hasPhotoTabs){
   add('打开时光相册',()=>familyAlbum())
   add('讲讲这一周',()=>openPeriod(0,()=>familyAlbum(),albumRange(0,Date.now()).start))
   add('看看年度记忆',()=>openPeriod(3,()=>familyAlbum()))
  }else add('讲讲六月的故事',()=>story(1,0,true))
  if(!target.classList.contains('dark'))add('打开待机相框',()=>{stay=false;standby(item?.id,false,index,null,hasPhotoTabs)})
  return parent.frameRehearsal(commands,receive?()=>{
   if(screen===target&&target.isConnected&&scope===identity())receive()
  }:null)
 }
 function explainPhoto(item,index,backTo,returnTo){
  const id=item.id
  const latest=get(id)
  if(!latest||latest.removed||!canUseShare(latest)||latest.sender!==item.sender||latest.images[index]!==item.images[index])return open()
  const conversation=()=>detail(id,index,backTo)
  const sender=senderTitle(latest)
  const replyLabel=sender.length>3?'回一句':'回复'+sender
  const talk=photoTalk.compose(item.images[index],item.text,item.voice,sender)
  const style=returnTo?'dark standbyNarration':'talking'
  const intro='点「'+replyLabel+'」或说「帮我回一句」开始录音，确认后才发给这组照片的分享人。点「回到对话」只打开原组。'
  if(!page16('小林讲照片',intro,returnTo||conversation,style,id))return
  const photo=returnTo?standbyPhoto(item,index):img(item.images[index])
  body.innerHTML=photo+'<div class="talkCard"><p>'+esc(talk.scene)+'</p>'+
   (talk.family?'<p class="familyLine">'+esc(talk.family)+'</p>':'')+
   '<strong>'+esc(talk.invite)+'</strong></div>'
  const replay=button('开始讲解',()=>toggleTalk(),'talkControl')
  if(!returnTo)body.insertAdjacentHTML('beforeend',replay)
  const speak=()=>record(null,id,index,backTo)
  foot.innerHTML=(returnTo?replay:'')+button('回到对话',conversation)+button(replyLabel,speak,'main',esc(replyLabel))
  const target=screen
  const control=target.querySelector('.talkControl')
  const photos=playbackMemory(item).photos??={}
  const memory=photos[index]??={}
  const toggleTalk=photoTalk.reader(target,control,{
   onLabel:label=>control.setAttribute('aria-label',label),onError:note,memory
  })
  parent.frameRehearsal(['帮我回一句','回到对话','停止讲解','再讲一遍'].map(label=>[label,()=>{
   if(screen!==target||!target.isConnected)return
   if(label==='帮我回一句')return speak()
   target.querySelector('[aria-label="'+label+'"]')?.click()
  }]))
  toggleTalk()
 }
 function readText(text,visible=false){
  silence()
  if(!window.speechSynthesis){if(!visible)note(text);return}
  const message=new SpeechSynthesisUtterance(text)
  const target=screen
  message.lang='zh-CN'
  message.onerror=e=>{if(!visible&&screen===target&&!['canceled','interrupted'].includes(e.error))note(text)}
  speechSynthesis.speak(message)
 }
 // The chooser does not acknowledge a group or start audio. Only opening a photo does.
 function reviewPhotos(currentId,index,pending,daily,paused){
  const back=()=>standby(currentId,false,index,pending,daily,paused)
  if(!page16('回看照片','按收到的时间找照片。选中后停在该图，点「返回待机」退出回看。',back))return
  const rows=(hasPhotoTabs?albumSources():list()).sort((a,b)=>received(b)-received(a))
  if(!rows.length)return standby()
  body.innerHTML=rows.map(item=>button('回看'+cover(item),()=>{
   const group=get(item.id)
   if(!group||group.removed)return reviewPhotos(currentId,index,pending,daily,paused)
   const selected=item.id===currentId?index:0
   markViewed(group,selected)
   stay=true
   standby(item.id,false,selected,pending===item.id?null:pending)
  },'line card',img(item.images[0])+'<span>'+cover(item)+'<small>'+senderName(item)+' · '+stamp(received(item))+
    ' · '+item.images.length+' 张</small><small>'+(item.id===currentId?'当前照片　':'')+
    (!item.seen?'新照片　':'')+(item.voice&&!item.heard?'未听语音':'')+'</small></span>›')).join('')
  foot.innerHTML=button('返回待机',back)
  refresh=next=>{
   // Don't reorder buttons under a finger as another member shares a photo.
   if(next.removed)return reviewPhotos(currentId,index,pending===next.id?null:pending,daily,paused)
   pending=next.id
   note('家人发来了新内容，返回待机查看')
  }
 }
 function liveInbox(){
  // Number consecutive shares from the same family member within one minute.
  // Count read shares too, so opening one row never renumbers the others.
  const groups=albumSources().sort(albumOrder)
  const counts=new Map()
  const rows=groups.map(item=>{
   const senderLabel=senderTitle(item),timeLabel=stamp(received(item))
   const key=senderLabel+' '+timeLabel
   const ordinal=(counts.get(key)||0)+1
   counts.set(key,ordinal)
   return {...item,senderLabel,timeLabel,key,ordinal,paused:!!standbyPlayback.get(identity()+':'+item.id)?.offset}
  })
  for(const row of rows)if(counts.get(row.key)>1)row.senderLabel+=' · 第 '+row.ordinal+' 组'
  return standbyInbox(rows.reverse())
 }
 function pendingShares(back){
  if(!page16('新消息','每组单独记录待看照片和未听语音。点一组从第一张没看的照片开始，原声由本人点播。',back))return
  function update(){
   const inbox=liveInbox()
   if(!inbox.rows.length)return back()
   body.replaceChildren()
   inboxList(body,inbox,k=>asset(k+'.jpg'),(item,i)=>{
    if(!albumSources().some(v=>v.id===item.id))return update()
    detail(item.id,i,()=>pendingShares(back))
   })
  }
  refresh=update
  update()
 }
 function standbyPhoto(item,index,reviewButton='',slide,fresh){
  const now=new Date()
  const clock=row('<div class="time">'+now.toTimeString().slice(0,5)+'</div>',
   '<small>'+now.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'})+'</small>',reviewButton)
  if(!item&&hasPhotoTabs)return clock+button('内置风景',()=>exit(),'scenicPhoto',img(3))+'<div class="gold">内置风景 · 绣球花开</div>'
  if(!item)return clock+'<div class="gold">内置风景 · 等待家人分享</div>'+img(3)
  if(fresh)return clock+row('<div class="gold"><span class="badge">'+(item.seen?'已查看':'新照片')+'</span>　'+senderName(item)+'</div>',fresh.next)+img(item.images[index])+fresh.link
  if(slide)return clock+row('<div class="gold">'+esc(slide.label)+'</div>',slide.next)+img(item.images[index])+slide.link+
   row('<small>'+senderName(item)+' · '+stamp(received(item))+'</small>')
  const badge=seenAt(item,index)?(likedAt(item,index)?'♥ 红心收藏':'正在回看'):'<span class="badge">新照片</span>'
  return clock+'<div class="gold">'+badge+'　'+senderName(item)+' · '+(index+1)+' / '+item.images.length+' 张</div>'+img(item.images[index])
 }
 const standbyPlayback=new Map()
 function playbackMemory(item){
  const key=identity()+':'+item.id
  if(!standbyPlayback.has(key))standbyPlayback.set(key,{heard:item.heard})
  return standbyPlayback.get(key)
 }
 // Theme selection is local to the active tablet user and never changes the review list.
 const slideThemes=new Map()
 function dayTheme(item){
  const date=new Date(received(item))
  const start=date.setHours(0,0,0,0)
  return {day:true,start,end:date.setDate(date.getDate()+1),label:new Date(start).toLocaleDateString('zh-CN',{month:'long',day:'numeric'})}
 }
 function slides(items,theme){
  return items.flatMap(item=>{
   if(theme?.start!=null&&(received(item)<theme.start||received(item)>=theme.end))return []
   return item.images.flatMap((_,i)=>theme?.liked&&!likedAt(item,i)?[]:[{item,index:i}])
  })
 }
 function chooseTheme(item,back,apply){
  if(!page16('换个主题','以当前照片的接收日期为准。选好后回到待机，回看列表仍保留所有照片。',back,'paper'))return
  body.innerHTML='<h2>想看哪些照片？</h2>'
  const ranges=[dayTheme(item),albumRange(0,received(item)),albumRange(1,received(item)),{liked:true,label:'只看我喜欢的照片'}]
  body.innerHTML+=['这一天','这一周','这个月','我的喜欢'].map((label,i)=>{
   const range=ranges[i]
   return button(label,()=>apply(range),'line card','<span>'+label+'<small>'+range.label+'</small></span>›')
  }).join('')
  foot.innerHTML=primary('显示全部',()=>apply(null))
 }
 function standby(chosen,announce=false,index=0,pendingId,daily=hasPhotoTabs&&!chosen&&!announce,paused=false){
  const items=hasPhotoTabs?albumSources():list()
  let item=items.find(x=>x.id===chosen)||items[0]
  if(hasPhotoTabs&&!item){
   stay=false
   slideThemes.delete(identity())
   fixedSlide(items)
  }
  daily=!!(daily&&item&&!stay)
  const fixed=daily&&fixedSlide(items)
  let theme=daily&&slideThemes.get(identity())
  let pool=fixed?[fixed]:daily?slides(items,theme):[]
  if(daily&&!pool.length){
   slideThemes.delete(identity())
   theme=null
   pool=slides(items)
  }
  const cursor=Math.max(0,pool.findIndex(entry=>entry.item===item&&entry.index===index))
  if(daily){
   item=pool[cursor].item
   index=pool[cursor].index
  }
  const fresh=hasPhotoTabs&&item&&!stay&&!pendingId&&!daily
  paused=paused&&daily&&pool.length>1
  const tip=hasPhotoTabs&&!item?'当前没有可展示的家人照片。「换一张」只换风景，第一组照片送达后会自动显示。':fixed?'已固定当前照片。取消固定可恢复之前的主题，另选主题也会解除固定。':
   stay&&hasPhotoTabs?'听完留言仍停在原图。点「设为待机图」让待机屏只显示这张，收到新消息时保留当前照片。':stay?'正在回看。点「返回待机」回到轮播，收到新消息时保留当前照片。':daily?'点照片查看留言。多张照片轮播时可点「停在这张」，按日期看请点「换个主题」。':
   hasPhotoTabs&&item?'点照片查看留言，答「好呀」听小林讲解。空闲后自动回到家人照片，原声由本人点播。':'没有家人照片时显示风景。有照片后点「回看照片」，按日期选一组。'
  page16('待机相框',tip+'|操作流程|回看时请家人再发一组，或用底部「模拟收到照片」。可以留在原图听新语音，或点「看新照片」。',()=>open(),daily?'dark dailyFrame':fresh?'dark freshFrame':hasPhotoTabs&&!item?'dark sceneryFrame':'dark',item?.id)
  if(item?.images[index]==null)index=0
  let pending
  const backTo=()=>standby(item?.id,false,index,pending,daily,paused)
  const arrival=fresh&&item.voice
  const review=()=>reviewPhotos(item.id,index,pending,daily,paused)
  function showDaily(){
   stay=false
   standby(item.id,false,index,pending,true)
  }
  function apply(range){
   if(range&&!slides(albumSources(),range).length)return note(range.liked?'还没有喜欢的照片，请换个主题':'这段时间没有照片')
   if(fixed)localStorage.removeItem(standbyKey())
   if(range)slideThemes.set(identity(),range)
   else slideThemes.delete(identity())
   showDaily()
  }
  function advance(){
   const next=pool[(cursor+1)%pool.length]
   standby(next.item.id,false,next.index,pending,true,paused)
  }
  const view=()=>detail(item.id,index,backTo)
  const talk=hasPhotoTabs&&item&&!daily?button(standbyTalk.label,()=>explainPhoto(item,index,backTo,backTo),'arrivalTalk',standbyTalk.hint) : ''
  const toggle=()=>{stay=!stay;backTo()}
  function controls(){
   if(!item)return ''
   if(daily){
    const label=fixed?'取消固定':paused?'继续轮播':'停在这张'
    const hold=()=>{
     if(fixed){localStorage.removeItem(standbyKey());return showDaily()}
     standby(item.id,false,index,paused?null:pending,true,!paused)
    }
    const change=button('换个主题',()=>chooseTheme(item,backTo,apply),'arrivalMain',standbyLabel('换个主题'))
    return row(fixed||pool.length>1?button(label,hold,'arrivalMain primaryPhoto',standbyLabel(label)):'',change)
   }
   if(fresh){
    const listen=b=>play('kite.mp3',b,()=>{
     change(item.id,x=>x.heard=true)
     if(b.isConnected){
      syncInbox()
      if(!pending)scheduleRotation()
     }
    })
    const caption=item.text?'<small class="frameCaption">'+esc(item.text)+'</small>':''
    return (arrival?button('听新语音',listen,'arrivalMain voicePlay'):caption)+talk
   }
   return (item.voice?original(item,()=>{
    if(!pending)return standby(item.id,false,index)
    note('这张照片的留言已听完')
   }):'')+row(button('看照片与聊天',view),hasPhotoTabs?standbyButton(item,index):button(stay?'继续轮播':'停在这张',toggle))+talk+
    (hasPhotoTabs?button('返回待机',showDaily,'arrivalAux'):'')
  }
  const reviewButton=item&&!arrival&&!daily&&(!hasPhotoTabs||stay||pendingId)?button('回看照片',review,'review'):''
  const count=daily?pool.length:item?.images.length
  const number=daily?cursor:index
  const position=count>1?'<span>'+(number+1)+' / '+count+'</span>':''
  const link=()=>button('查看照片',view,'photoLink','<span>查看照片 ›</span>'+position)
  const next=()=>daily?advance():standby(item.id,false,(index+1)%count,pending,true)
  const switchPhoto=(daily||fresh)&&count>1?button('换一张',next,'slideNext',standbyLabel('换一张')):''
  const slide=daily&&{label:fixed?'已固定待机图':theme?.label||'家人照片',next:switchPhoto,link:link()}
  const arrivalPhoto=fresh&&{next:switchPhoto,link:link()}
  body.innerHTML=standbyPhoto(item,index,reviewButton,slide,arrivalPhoto)+'<div class="incoming col"></div>'+controls()
  if(hasPhotoTabs&&(!item||fresh||daily)){
   const home=button('回到主页',()=>exit(),item?'arrivalAux':'arrivalMain',standbyLabel('回到主页'))
   const changeScenery=()=>{
    const landscape=body.querySelector('.scenicPhoto')
    const mountains=!!landscape.querySelector('img')
    landscape.innerHTML=mountains?'<div class="sunrise" role="img" aria-label="日出远山"></div>':img(3)
    body.querySelector('.gold').textContent='内置风景 · '+(mountains?'日出远山':'绣球花开')
   }
   foot.innerHTML=(item?button('回看照片',review,'arrivalAux',standbyLabel('回看照片')):
    button('换一张',changeScenery,'arrivalMain primaryPhoto',standbyLabel('换一张')))+home
  }
  function syncInbox(){
   if(!hasPhotoTabs||!item||!(fresh||daily))return
   const inbox=liveInbox()
   const show=inbox.rows.length>0&&(daily||inbox.rows.length>1||inbox.rows[0].item.id!==item.id||items.length>1)
   let entry=foot.querySelector('.pendingEntry')
   foot.classList.toggle('withInbox',show)
   if(!show){entry?.remove();return}
   if(!entry){
    entry=document.createElement('button')
    entry.className='pendingEntry'
    entry.onclick=()=>pendingShares(backTo)
    foot.prepend(entry)
   }
   entry.setAttribute('aria-label',inbox.label)
   entry.textContent=inbox.label+' ›'
  }
  syncInbox()
  if(arrival){
   const control=body.querySelector('.voicePlay')
   const memory=playbackMemory(item)
   if(item.heard&&!memory.heard){memory.heard=true;memory.offset=0}
   control.bindVoice=standbyVoice(control,memory)
  }
  const photo=body.querySelector(':scope > img')
  if(item){
   let start
   photo.style.touchAction='pan-y'
   photo.onpointerdown=e=>{start=e.clientX;photo.setPointerCapture(e.pointerId)}
   photo.onpointerup=e=>{
    if(start==null)return
    const dx=e.clientX-start
    start=null
    if(Math.abs(dx)<30)return detail(item.id,index,backTo)
    if(fixed)return
    if(daily){
     const next=pool[(cursor+(dx<0?1:-1)+pool.length)%pool.length]
     return standby(next.item.id,false,next.index,pending,true,paused)
    }
    const i=index+(dx<0?1:-1)
    if(i<0||i>=item.images.length)return note(i<0?'已是第一张':'已是最后一张')
    standby(item.id,false,i,pending)
   }
   photo.ondragstart=()=>false
  }
  const voicePanel=reviewCommands(item,index,()=>{
   const next=share([0,1],true,'您教我们做的风筝飞起来了！')
   refresh(next)
  },backTo)
  function updateIncoming(){
   const bar=body.querySelector('.incoming')
   if(arrival){
    const listen=body.querySelector('.voicePlay[data-mode="new"]')
    if(listen){
     listen.querySelector('.voiceTitle').textContent='听这张留言'
     listen.setAttribute('aria-label','听这张留言')
    }
   }
   const previous=body.querySelector('[aria-label="新语音 6 秒"],[aria-label="继续听留言"],[aria-label="听原声 6 秒"]')
   if(previous){
    const label='这张的留言 6 秒'
    previous.setAttribute('aria-label',label)
    if(playing===previous)previous.dataset.idle=wave(label)
    else previous.innerHTML=wave(label)
   }
   voicePanel.querySelectorAll('[data-incoming]').forEach(b=>b.remove())
   for(const target of bar.querySelectorAll('button')){
    const trigger=voicePanel.ownerDocument.createElement('button')
    trigger.textContent=target.getAttribute('aria-label')
    trigger.dataset.incoming='true'
    trigger.onclick=()=>{if(target.isConnected){parent.dismiss();target.click()}}
    voicePanel.querySelector('summary').after(trigger)
   }
   bar.scrollIntoView({block:'nearest'})
  }
  if(announce&&item&&hasPhotoTabs){
   const sender=item.sender==='admin'?'小敏':contact(Number(item.sender))?.name||'家人'
   photoTalk.offer(body.querySelector('.arrivalTalk'),sender)
  }else if(announce&&item){
   if(item.voice&&item.images.length===2)play('notice.mp3',document.createElement('button'))
   else readText('家人发来了'+item.images.length+'张照片'+(item.voice?'，还有一条语音。':'。'))
  }
  refresh=next=>{
   syncInbox()
   if(next.removed){
    if(next.id===pending){pending=null;return backTo()}
    if(daily&&pool.some(entry=>entry.item.id===next.id))return backTo()
    return
   }
   if(hasPhotoTabs&&!albumSources().some(v=>v.id===next.id))return
   // The inbox already lists new shares. Protect the current photo and playback.
   if(hasPhotoTabs&&(fresh||daily)&&next.id!==item?.id&&!next.seen&&!next.messages.length&&
      (paused||fixed||theme||player||body.querySelector('.talkOffer')))return
   const incoming=next.messages.at(-1)
   if(incoming?.voice&&!fromElder(incoming)){
    pending=next.id
    clearTimeout(rotate)
    body.querySelector('.incoming').innerHTML=row(button('听新语音',b=>play('kite.mp3',b)),button('看聊天',()=>detail(next.id,next.id===item?.id?index:0,backTo)))
    return updateIncoming()
   }
   if(next.id===item?.id){
    const last=next.messages.at(-1)
    if(last?.text&&!fromElder(last)){
     pending=next.id
     clearTimeout(rotate)
     const bar=body.querySelector('.incoming')
     bar.innerHTML=row(button('听新留言',()=>readText(last.text)),button('看聊天',()=>detail(next.id,index,backTo)))
     updateIncoming()
    }
    return
   }
   if(!stay&&!paused&&!fixed&&!theme&&!player&&!pending&&!next.seen&&!next.messages.length&&!body.querySelector('.talkOffer'))return standby(next.id,true)
   if(next.seen||next.messages.length){
    const last=next.messages.at(-1)
    if(!last?.text||fromElder(last))return
    clearTimeout(rotate)
    pending=next.id
    body.querySelector('.incoming').innerHTML=row(button('听新留言',()=>readText(last.text)),button('看聊天',()=>detail(next.id,0,backTo)))
    return updateIncoming()
   }
   pending=next.id
   clearTimeout(rotate)
   const bar=body.querySelector('.incoming')
   const listenNew=b=>play('kite.mp3',b,()=>{
    change(next.id,x=>x.heard=true)
    syncInbox()
    b.textContent='再听一遍'
    b.setAttribute('aria-label','再听一遍')
    updateIncoming()
   })
   bar.innerHTML='<small>'+senderName(next)+'发来 '+next.images.length+' 张新照片'+(next.voice?'和一条语音':'')+'</small>'+
    row(next.voice?primary('听新语音',listenNew):'',button('看新照片',()=>detail(next.id,0,backTo)))
   updateIncoming()
  }
  const previous=pendingId&&get(pendingId)
  if(previous&&!previous.removed){
   if(!previous.seen||previous.messages.length)refresh(previous)
   if(pending)return
  }
  scheduleRotation()
  function scheduleRotation(){
   clearTimeout(rotate)
   if(stay||paused||pending||!item||daily&&pool.length<2)return
   rotate=setTimeout(rotatePhoto,hasPhotoTabs?standbyIdleMs:15000)
  }
  function rotatePhoto(){
   if(document.hidden||body.querySelector('.talkOffer')){rotate=setTimeout(rotatePhoto,1000);return}
   if(player||pending)return
   if(daily)return advance()
   if(hasPhotoTabs)return showDaily()
   const pool=items.flatMap(v=>v.images.map((_,i)=>[v.id,i])).filter(([id,i])=>id!==item.id||i!==index)
   if(!pool.length)return
   const [nextId,photoIndex]=pool[Math.floor(Math.random()*pool.length)]
   standby(nextId,false,photoIndex)
  }
 }
 // LIVE_ALBUM
 const periods=['这周的故事','月度记忆','季度记忆','年度记忆']
 const titles=['花开了，风筝也飞起来了','周六的约定','您教会的两件事','从一双手到一家人']
 function memories(){
  page16('时光相册','示例记忆使用预置的家庭照片和对白，不会将当前输入上传。|生成时机|周一、次月一日、下一季度首日及次年一月一日回顾上一周期。',()=>open(),'paper')
  body.innerHTML='<h2>想重温哪一段？</h2><small>选一段，听听那时候的故事</small>'+
   stories.map((seq,i)=>button(periods[i],()=>story(i),'card line',img([3,5,4,7][i])+'<span>'+periods[i]+'<small>'+titles[i]+'</small></span>›')).join('')
  const saved=list().filter(v=>v.saved)
  if(saved.length)body.innerHTML+='<h3>我留下的对话</h3>'+saved.map(item=>tile(item,memories)).join('')
  refresh=memories
  foot.innerHTML=primary('听这周的故事',()=>story(0,0,true))
 }
 function story(i,j=0,autoplay=false){
  const seq=stories[i], [photo,date,title,text,source,file]=seq[j]
  page16(periods[i],'每段配有照片、旁白与出处。当前为预置故事。|素材来源|'+source,memories,'paper')
  body.innerHTML='<small>'+date+'　·　'+(j+1)+' / '+seq.length+'</small><h2>'+title+'</h2>'+img(photo)+
   '<p>'+text+'</p><div class="chapters">'+seq.map(([id,,t],k)=>button(t,()=>story(i,k,true),'',img(id))).join('')+'</div>'+
   '<small>取自'+source+'</small>'
  body.querySelector('.chapters').children[j].setAttribute('aria-current','true')
  const last=j===seq.length-1
  const start=b=>play(file,b,()=>last?note('故事讲完了，可以再听一遍。'):story(i,j+1,true))
  foot.innerHTML=primary('听旁白',start)+button(last?'从头再听':'下一段',()=>story(i,last?0:j+1,true))
  if(autoplay)start(foot.firstChild)
 }
 function showArrival(){
  root.querySelector('.frame-arrival')?.remove()
  if(!who())return
  const inbox=hasPhotoTabs?liveInbox():null
  const item=hasPhotoTabs?inbox.rows[0]?.item:list().find(v=>!v.seen||(v.voice&&!v.heard))
  if(!item)return
  const banner=document.createElement('button')
  banner.className='frame-arrival'
  const unseen=item.images.filter((_,i)=>!seenAt(item,i)).length
  banner.innerHTML=img(item.images[0])+(unseen?'新照片 · '+unseen+' 张':'')+(item.voice&&!item.heard?'　▶ 新语音':'')+'　›'
  banner.onclick=()=>standby(item.id,false,Math.max(0,item.images.findIndex((_,i)=>!seenAt(item,i))))
  if(inbox?.rows.length>1){
   banner.innerHTML=img(item.images[0])+inbox.summary+'　›'
   banner.onclick=()=>pendingShares(()=>exit())
  }
  root.append(banner)
 }
 function mount(n,b){
  if(pad&&[73,74,273].includes(n))showArrival()
  let entry
  if(pad&&n===273){
   // The V1.6 artwork has one row. Keep the extra health-release shortcut in the full tour.
   if(new URLSearchParams(parent.location.search).get('full')!=='1')sheet.querySelector('.knowledgeTile')?.remove()
   b(135,172.5,58,57,frameTitle,()=>open()).className='frame-entry tile'
   return
  }
  if(hasPhotoTabs&&[74,62].includes(n)){
   const tile=root.querySelector('button[aria-label="照片"]')
   if(tile){
    tile.title='我的照片'
    tile.setAttribute('aria-label',tile.title)
    tile.classList.add('localEntry')
    tile.textContent=tile.title
   }
  }
  if(hasPhotoTabs&&n===167)return localAlbum()
  if(pad&&n===167)entry=b(138,13,58,24,frameTitle,()=>open())
  if(!pad&&n===77)entry=b(9,233,182,42,'相框互动',()=>open(true))
  if(!pad&&!entry)refreshInbox()
  if(!entry)return
  entry.className='frame-entry'+(n===77?' inbox':'')
  entry.innerHTML=icon+(n===77?'相框互动':frameTitle)
  if(!pad)refreshInbox()
 }
 addEventListener('pagehide',stop)
 // Expose only a sample key for a matched, delivered conversation. The guide
 // never receives the phone's draft, the tablet recording or other contacts' text.
 function familyPlanExample(){
  if(!screen?.isConnected||scope!==identity()||!eligible()||recipient()?.id!==1)return
  const item=get(screen.dataset.item)
  if(!item?.received||item.removed||item.sender!=='admin'||!item.images.includes(0))return
  const prefs=recipient().carePrefs
  if(prefs?.['41主动关怀']===false||prefs?.familyPlan===false)return
  const [elder,family]=item.messages.slice(-2)
  if(!fromElder(elder)||!elder.voice||family?.from!=='app')return
  if(family.text==='好呀，那就周六见。')return 'original'
  if(family.text==='好呀，周六下午咱们去公园放风筝。')return 'kite'
 }
 return {open,mount,stop,familyPlanExample}
})()
