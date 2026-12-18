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
 let screen,body,foot,refresh,scope,player,playing,rotate,recordTimer,stay=false
 const who=()=>person()&&current()?current().id+':'+person().id:null
 const actor=()=>pad?'pad':String(accountFor(current())??'admin')
 const identity=()=>who()+':'+actor()
 const name=()=>esc(person()?.name)
 const key=()=>prefix+who()+':'
 const stamp=ms=>new Date(ms).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
 // Each share is its own record. A reply or dismissal never changes a different recipient.
 function all(){
  const base=key(),items=[]
  for(const k of Object.keys(localStorage)){
   if(!k.startsWith(base))continue
   try{
    const item=JSON.parse(localStorage[k])
    if(!item||k!==base+item.id||(!pad&&item.sender!==actor()))continue
    if(!item.removed&&(!Array.isArray(item.images)||!item.images.length||!item.images.every(n=>Number.isInteger(n)&&labels[n])))continue
    if(!Array.isArray(item.messages))item.messages=[]
    items.push(item)
   }catch{/* Ignore incomplete demo records without touching other stored data. */}
  }
  return items.sort((a,b)=>b.at-a.at)
 }
 const get=id=>all().find(v=>v.id===id)
 function put(item){
  if(scope!==identity()||!person())return exit()
  const frameKey=key()+item.id,value=JSON.stringify(item)
  localStorage.setItem(frameKey,value)
  relay?.contentWindow.postMessage({frameKey,value},peer)
 }
 function change(id,edit){
  const item=get(id)
  if(!item||item.removed)return open()
  edit(item);put(item)
 }
 function share(images,voice,text,question=false){
  const at=Date.now()
  const item={id:at+'-'+Math.random().toString(36).slice(2),at,images,voice,text,question,
   sender:pad?'admin':actor(),messages:[],seen:false,heard:false,received:pad}
  put(item)
  return item
 }
 function syncFrame(k){
  if(!k?.startsWith(key())||!person())return
  const item=get(k.slice(key().length))
  if(!item)return
  if(pad&&!item.removed&&!item.received){
   item.received=true
   const value=JSON.stringify(item)
   localStorage.setItem(k,value)
   relay?.contentWindow.postMessage({frameKey:k,value},peer)
  }
  if(screen?.isConnected&&scope===identity()){
   if(item.removed&&screen.dataset.item===item.id)return open()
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
   localStorage.setItem(k,value);syncFrame(k)
  })
 }
 function silence(){
  if(player){player.onended=null;player.pause();player=null}
  if(playing){playing.classList.remove('playing');playing.innerHTML=playing.dataset.idle;playing=null}
  if('speechSynthesis' in window)speechSynthesis.cancel()
 }
 function stop(){
  clearTimeout(rotate);clearInterval(recordTimer);silence()
  screen?.remove();screen=null;refresh=null
  root.querySelector('.frame-arrival')?.remove()
 }
 function note(s){if(screen)screen.querySelector('.status').textContent=s}
 function play(file,b,end){
  if(playing===b&&player){
   if(player.paused){player.play().catch(()=>note('请重新点播'));b.textContent='Ⅱ　暂停'}
   else {player.pause();b.textContent='▶　继续播放'}
   return
  }
  silence();clearTimeout(rotate)
  playing=b;b.dataset.idle=b.innerHTML;b.classList.add('playing');b.textContent='Ⅱ　暂停'
  const audio=player=new Audio(asset(file))
  audio.onended=()=>{silence();end?.()}
  audio.play().catch(()=>{if(audio===player){silence();note('请点播放按钮重试')}})
 }
 function button(label,action,style='',content=label){
  const id=actions.push(action)-1
  return '<button type="button" data-act="'+id+'" class="'+style+'" aria-label="'+esc(label)+'">'+content+'</button>'
 }
 const primary=(s,f)=>button(s,f,'main')
 const listen=(label,file,end)=>button(label,b=>play(file,b,end),'','▶　'+label+'　<span class="wave">▏▎▏▍▏▎</span>')
 function page16(title,tip,prev=repaint,style='',id=''){
  if(style!=='dark')stay=false
  stop();close()
  if(!who())return users()
  scope=identity()
  route=prev
  screen=document.createElement('section')
  screen.id='frame16';screen.dataset.item=id;screen.className=(pad?'pad ':'')+style
  screen.innerHTML='<header><button aria-label="返回上级">‹</button><b>'+title+'</b><button aria-label="关闭相框">关闭</button></header><div class="scroll col"></div><div class="status" role="status"></div><div class="foot"></div>'
  body=screen.querySelector('.scroll');foot=screen.querySelector('.foot')
  screen.querySelector('header button').onclick=prev
  screen.querySelector('header button:last-child').onclick=exit
  screen.onpointerdown=screen.onpointerup=e=>e.stopPropagation()
  screen.onclick=e=>{
   e.stopPropagation()
   const b=e.target.closest('[data-act]')
   if(!b)return
   if(identity()!==scope)return exit()
   actions[b.dataset.act]?.(b)
  }
  root.append(screen)
  parent.describe(0,title,tip)
  return true
 }
 const list=()=>all().filter(x=>!x.removed)
 const senderName=item=>item.sender==='admin'?'小敏':esc(contact(Number(item.sender))?.name||'家人')
 const cover=item=>labels[item.images[0]]
 function tile(item,backTo){
  const last=item.messages.at(-1)
  const status=pad?(!item.seen?'新照片　':'')+(item.voice&&!item.heard?'新语音　':''):(item.received?'已送达':'已发送')
  return button('打开'+cover(item),()=>detail(item.id,0,backTo),'card line',img(item.images[0])+'<span>'+cover(item)+'<small>'+stamp(item.at)+' · '+item.images.length+' 张</small><small>'+status+(last?'　'+(last.voice?'语音回复':esc(last.text)):'')+'</small></span>›')
 }
 function open(inbox=false){
  if(!page16(inbox?'相框互动':'电子相框',pad?'可进入待机相框，或点选语音指令。|双端联动|在同一浏览器打开安卓端，选择同一位被看护人。':'接收人沿用 App 首页的选择。|演示方式|选择示例照片与原声，打开同一浏览器的平板端查看送达和回复。'))return
  body.innerHTML='<div>'+row('<h2>'+name()+'</h2>','<small>'+esc(current().name)+'</small>')+'</div>'
  if(pad)body.innerHTML+=row(primary('待机相框',()=>standby()),button('时光相册',memories))+button('模拟语音指令',()=>commands(list()[0]))
  const items=list().filter(x=>!inbox||x.messages.length)
  body.innerHTML+=items.length?items.map(item=>tile(item)).join(''):card(img(3)+'<h3>'+(inbox?'还没有回复':pad?'等待家人分享':'给'+name()+'分享第一张照片')+'</h3><small>'+(pad?'没有家人照片时，待机相框会轮播内置风景。':'照片和语音会留在同一段对话里。')+'</small>')
  if(pad){
   const demo=()=>{share([0,1],true,'您教我们做的风筝飞起来了！');standby(null,true)}
   foot.innerHTML=button('模拟收到照片',demo)
  }else foot.innerHTML=primary('选择照片',()=>pick({images:[],text:'',voice:false}))
  refresh=()=>open(inbox)
  if(pad)for(const v of items)if(!v.received){v.received=true;put(v)}
 }
 function pick(d){
  page16('选择照片','按选择顺序分享。示例照片只用于本地原型。',()=>open())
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
  page16('分享照片','只能发给首页当前对象。原声为放风筝示例，不访问麦克风。',()=>pick(d))
  body.innerHTML=row('<h3>分享给 '+name()+'</h3>',button('重选照片',()=>pick(d)))+
   '<div class="grid">'+d.images.map(img).join('')+'</div><textarea rows="2" maxlength="100" aria-label="照片配文" placeholder="想和家人说点什么？">'+esc(d.text)+'</textarea>'+
   (d.voice?row(listen('试听 6 秒','kite.mp3'),button('移除语音',()=>{d.voice=false;edit(d)})):button('录制留言',()=>record(d)))+
   button(d.question?'取消提问':'附上一个问题',()=>{d.question=!d.question;edit(d)})+
   (d.question?'<small>您看到这张照片，想起了什么？</small>':'')
  body.querySelector('textarea').oninput=e=>d.text=e.target.value
  foot.innerHTML=primary('发送照片',()=>{
   const item=share(d.images,d.voice,d.text.trim(),d.question)
   detail(item.id)
  })
 }
 function record(d,id){
  const prev=()=>pad?detail(id):edit(d)
  page16(pad?'回一句':'录制留言','模拟录音，不访问麦克风。录好后可以试听，需点按确认才发送。',prev,'',id)
  const item=pad?get(id):null
  body.innerHTML='<h3>'+(pad?'回复给'+senderName(item):'分享给 '+name())+'</h3>'+img((item||d).images[0])+
   '<div class="record">00:00</div><div class="center">正在模拟录音</div><small class="center">'+(pad?'“下回带上我，咱们一起去放！”':'“妈，快看！您教我们做的风筝飞起来啦！”')+'</small>'
  let sec=0
  function finish(){
   if(!pad){d.voice=true;return edit(d)}
   page16('确认回复','点击发送才会送给原分享人，取消时不发送。',prev,'',id)
   body.innerHTML='<h3>回复给'+senderName(item)+'</h3>'+img(item.images[0])+listen('试听 5 秒','reply.mp3')+button('重新录制',()=>record(null,id))+button('取消回复',prev)
   foot.innerHTML=primary('发给'+senderName(item),()=>{change(id,x=>x.messages.push({voice:true}));detail(id);note('已发给'+senderName(item))})
  }
  recordTimer=setInterval(()=>{body.querySelector('.record').textContent='00:0'+(++sec);if(sec===(pad?5:6))finish()},1000)
  foot.innerHTML=button('取消',prev)+primary('完成录音',finish)
 }
 function original(item,done){
  return listen(item.heard||!pad?'听原声 6 秒':'新语音 6 秒','kite.mp3',()=>{
   if(pad)change(item.id,x=>x.heard=true)
   done?.()
  })
 }
 function detail(id,index=0,backTo=()=>open()){
  const item=get(id)
  if(!item||item.removed)return open()
  if(pad&&!item.seen){item.seen=true;item.received=true;put(item)}
  page16('照片聊天','查看同一组照片和往来消息。新照片和未听原声独立标记。',backTo,'',id)
  const image=item.images[index]
  body.innerHTML=row('<h3>'+(pad?senderName(item)+'分享的照片':'分享给 '+name())+'</h3>',pad?
   button(item.liked?'已收藏':'收藏',()=>{change(id,x=>x.liked=!x.liked);detail(id,index,backTo)},'plain heart',item.liked?'♥ 已收藏':'♡ 收藏'):
   '<small>'+(item.received?'已送达':'已发送')+'</small>')+
   '<div class="cover">'+img(image)+'<strong>'+labels[image]+'　'+(index+1)+' / '+item.images.length+'</strong></div>'+
   (item.images.length>1?button('下一张',()=>detail(id,(index+1)%item.images.length,backTo)):'')+
   (item.text?'<p>'+esc(item.text)+'</p>':'')+(item.voice?original(item,()=>detail(id,index,backTo)):'')+
   (item.question?card('<b>'+senderName(item)+'问您</b>您看到这张照片，想起了什么？'):'')+
   item.messages.map(m=>m.voice?listen((pad?'我的':name()+'的')+'回复 5 秒','reply.mp3'):card('<small>'+senderName(item)+'</small>'+esc(m.text)+
    (m.text==='好呀，那就周六见。'?listen('听小林朗读','yes.mp3'):''))).join('')
  if(pad){
   if(item.messages.some(m=>m.voice)){
    body.innerHTML+=button(item.saved?'移出时光相册':'把这段对话存入时光相册',()=>{
     change(id,x=>x.saved=!x.saved)
     detail(id,index,backTo)
    })
   }
   foot.innerHTML=button('模拟语音指令',()=>commands(item,index))+primary('回一句',()=>record(null,id))
  }else{
   body.innerHTML+='<textarea rows="2" aria-label="继续聊天" placeholder="给这张照片再留一句话" maxlength="100"></textarea>'+
    button('撤回分享',()=>{
     page16('确认撤回','撤回后两端都不能再打开这组照片及回复。',()=>detail(id),'',id)
     body.innerHTML=img(image)+'<p>撤回这组照片、原声和聊天记录？</p>'
     foot.innerHTML=button('取消',()=>detail(id))+primary('确认撤回',()=>{put({id,at:item.at,sender:item.sender,removed:true});open()})
    })
   foot.innerHTML=primary('发送文字',()=>{
    const text=body.querySelector('textarea').value.trim()
    if(!text)return note('请先输入文字')
    change(id,x=>x.messages.push({text}))
    detail(id,index,backTo);body.scrollTop=body.scrollHeight
   })
  }
  refresh=next=>{
   if(next.id===id){
    if(!pad&&body.querySelector('textarea').value)return note('对话有更新，已保留输入')
    detail(id,index,backTo)
   }else note('有新分享，返回相框查看')
  }
 }
 function commands(item,index=0){
  const prev=()=>item?detail(item.id,index):open()
  page16('模拟语音指令','点选一句话模拟语音识别。原声、画面描述与文字朗读分别播放。',prev,'',item?.id)
  body.innerHTML='<h2>小林在听</h2><small>点选想说的话，模拟语音操作</small>'+
   (item?img(item.images[index])+(item.voice?original(item):'')+
    button('照片里有什么',b=>{
     const id=item.images[index]
     note(id===0?'一位大人和穿黄衣服的孩子对着镜头笑，旁边有一只风筝。':labels[id])
     if(id===0)play('describe.mp3',b)
     else readText(labels[id])
    })+(item.text?button('读一下配文',()=>readText(item.text)):'')+
    button(item.liked?'取消红心':'收藏这张',()=>{
     change(item.id,x=>x.liked=!x.liked)
     commands(get(item.id),index)
    })+
    button('帮我回一句',()=>record(null,item.id))+
    button('看看聊天记录',prev):'<p>还没收到照片，可以先听听家庭故事。</p>')+
    button('讲讲六月的故事',()=>story(1,0,true))+button('打开待机相框',()=>standby())
  foot.innerHTML=button('返回相框',()=>open())
 }
 function readText(text){
  silence()
  if(!window.speechSynthesis)return note(text)
  const message=new SpeechSynthesisUtterance(text)
  message.lang='zh-CN';message.onerror=()=>note(text);speechSynthesis.speak(message)
 }
 function standby(chosen,announce=false,index=0){
  const items=list(),item=items.find(x=>x.id===chosen)||items[0]
  page16('待机相框','空闲时轮播相片。原声需手动点播。|可试试|停在这张后模拟新分享，听新的或继续看原图。',()=>open(),'dark',item?.id)
  const image=item?item.images[index]??item.images[0]:3
  const now=new Date()
  body.innerHTML=row('<div class="time">'+now.toTimeString().slice(0,5)+'</div>',
   '<small>'+now.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'short'})+'</small>')+
   '<div class="gold">'+(!item?'内置风景 · 等待家人分享':(item.seen?(item.liked?'♥ 红心收藏':'正在回看'):'<span class="badge">新照片</span>')+ '　'+senderName(item)+' · 共 '+item.images.length+' 张')+'</div>'+
   img(image)+'<div class="incoming col"></div>'+
   (item?.voice?original(item,()=>standby(item.id,false,index)):'')+
   (item?row(button('看照片与聊天',()=>detail(item.id,index)),button(stay?'继续轮播':'停在这张',()=>{stay=!stay;standby(item.id,false,index)})):'')
  foot.innerHTML=button('模拟收到照片',()=>{
   const next=share([0,1],true,'您教我们做的风筝飞起来了！')
   refresh(next)
  })+button('语音指令',()=>commands(item,index))
  if(announce&&item){
   if(item.voice&&item.images.length===2)play('notice.mp3',document.createElement('button'))
   else readText('家人发来了'+item.images.length+'张照片'+(item.voice?'，还有一条语音。':'。'))
  }
  refresh=next=>{
   if(next.id===item?.id){
    const last=next.messages.at(-1)
    if(last?.text){
     clearTimeout(rotate)
     const bar=body.querySelector('.incoming')
     bar.innerHTML=row(button('听新留言',()=>readText(last.text)),button('看聊天',()=>detail(next.id,index)))
     bar.scrollIntoView({block:'nearest'})
    }
    return
   }
   if(next.removed)return standby(item?.id)
   if(!stay&&!player&&!next.seen)return standby(next.id,true)
   if(next.seen)return note('收到新回复，返回相框查看')
   clearTimeout(rotate)
   const bar=body.querySelector('.incoming')
   const listenNew=b=>play('kite.mp3',b,()=>change(next.id,x=>x.heard=true))
   bar.innerHTML=row(next.voice?primary('听新语音',listenNew):'',button('看新照片',()=>detail(next.id)))
   bar.scrollIntoView({block:'nearest'})
  }
  if(!stay&&item)rotate=setTimeout(()=>{
   if(player)return
   const pool=items.flatMap(v=>v.images.map((_,i)=>[v.id,i])).filter(([id,i])=>id!==item.id||i!==index)
   if(!pool.length)return
   const [nextId,photoIndex]=pool[Math.floor(Math.random()*pool.length)]
   standby(nextId,false,photoIndex)
  },15000)
 }
 const periods=['这周的故事','月度记忆','季度记忆','年度记忆']
 const titles=['花开了，风筝也飞起来了','周六的约定','您教会的两件事','从一双手到一家人']
 function memories(){
  page16('时光相册','示例记忆使用预置的家庭照片和对白，不会将当前输入上传。|生成时机|周一、次月一日、下一季度首日及次年一月一日回顾上一周期。',()=>open(),'paper')
  body.innerHTML='<h2>想重温哪一段？</h2><small>家庭故事示例 · 可随时暂停或选听</small>'+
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
  const item=list().find(v=>!v.seen)
  if(!item)return
  const banner=document.createElement('button')
  banner.className='frame-arrival'
  banner.innerHTML=img(item.images[0])+'新照片 · '+item.images.length+' 张'+(item.voice&&!item.heard?'　▶ 新语音':'')+'　›'
  banner.onclick=()=>standby(item.id)
  root.append(banner)
 }
 function mount(n,b){
  if(pad&&[73,74,273].includes(n))showArrival()
  let entry
  if(pad&&n===273)entry=b(134,172,59,57,'电子相框',()=>open())
  if(pad&&n===167)entry=b(138,13,58,24,'电子相框',()=>open())
  if(!pad&&(n===10||n===11))entry=b(132,169,58,21,'电子相框',()=>open())
  if(!pad&&n===77)entry=b(9,233,182,42,'相框互动',()=>open(true))
  if(!entry)return
  entry.className='frame-entry'+(n===273?' tile':n===77?' inbox':'')
  entry.innerHTML=icon+(n===77?'相框互动':'电子相框')
 }
 addEventListener('pagehide',stop)
 return {open,mount,stop}
})()
