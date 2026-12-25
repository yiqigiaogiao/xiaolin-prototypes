// Live tablet uses the current person's records. Never display walkthrough replies here.
const familyPrefs=new Map()
const livePrefs=()=>familyPrefs.get(identity())||{interval:15,rate:'正常',notify:true,photos:[]}
const liveRate=()=>({慢:.8,正常:1,快:1.2})[livePrefs().rate]
const photoKey=({item,index})=>item.id+'/'+index
// Mirror transient controls without replacing the current photo or its playback.
function liveNotices(v,multiple=false){
 const panel=document.createElement('div')
 panel.style.cssText='position:absolute;bottom:2cqw;left:4%;width:92%;border-radius:4cqw;background:#fff;color:#193955;text-align:center'
 v.view.append(panel)
 let previous
 const observer=new MutationObserver(update)
 function update(){
  if(!panel.isConnected)return observer.disconnect()
  const offer=body.querySelector('.talkOffer')
  const incoming=body.querySelector('.incoming')
  const pending=foot.querySelector('.pendingEntry')
  const source=offer||(incoming?.querySelector('button')?incoming:null)||(multiple?null:pending)
  const controls=source===pending&&pending?[pending]:Array.from(source?.querySelectorAll('button')||[])
  const signature=controls.map(b=>b.getAttribute('aria-label')||b.textContent).join('|')
  if(signature===previous&&panel.source===source&&panel.firstControl===controls[0])return
  panel.firstControl=controls[0]
  previous=signature
  panel.source=source
  panel.hidden=!controls.length
  panel.replaceChildren()
  if(offer)panel.textContent='要我讲讲这张吗？'
  v.actions(panel,controls.map(b=>[b.getAttribute('aria-label')||b.textContent,()=>b.click()]))
 }
 observer.observe(body,{subtree:true,childList:true})
 observer.observe(foot,{subtree:true,childList:true})
 v.cleanup(()=>observer.disconnect())
 update()
}
function liveSettings(back){
 const ft=parent.familyTime
 const prefs={...livePrefs()}
 const pool=slides(albumSources()).slice(0,6)
 const photo=i=>asset(pool[i].item.images[pool[i].index]+'.jpg')
 let selected=pool.flatMap((row,i)=>prefs.photos.includes(photoKey(row))?[i]:[])
 function settings(){
  const v=ft.mount(screen,'settings')
  v.back(back)
  const {part,on,text,find}=v
  const fixed=selected.length===1
  part('自动轮播').hidden=fixed
  part('间隔 / 仅轮播时启用').querySelector('[data-part="当前选择"]').hidden=fixed
  function choice(label,key,options){
   const row=part(label)
   const draw=()=>text(find('p',part('当前选择',row)),prefs[key]+(key==='interval'?' 秒':''))
   on(row,label,()=>{
    if(fixed&&key==='interval')return
    prefs[key]=options[(options.indexOf(prefs[key])+1)%options.length]
    draw()
   })
   draw()
  }
  choice('换图间隔','interval',[10,15,30,60])
  choice('聊天语速','rate',['慢','正常','快'])
  on('免打扰时段','免打扰时段',()=>note('跟随系统免打扰时段'))
  ft.toggle(v,part('新照片与语音提醒'),part('新照片与语音提醒/开关'),'新照片与语音提醒',()=>prefs.notify,value=>prefs.notify=value)
  on('设置待机相框','设置待机相框',()=>pool.length?preview(selected.slice()):note('收到家人照片后即可选图'))
  const enabled=['家人分享与聊天','和小林保存的记忆'].filter((key,i)=>prefs[key]??!i)
  text(find('p',part('当前记忆范围')),enabled.length===2?'两项均开启':enabled[0]||'未开启')
  on('记忆范围 / 入口','记忆范围',()=>{
   const draft={...prefs}
   ft.scope(ft.mount(screen,'scope'),draft,settings,()=>{Object.assign(prefs,draft);settings()})
  })
  on('底部操作/保存','保存设置',()=>{
   const photos=selected.map(i=>photoKey(pool[i]))
   if(photos.join()!==prefs.photos.join()){
    localStorage.removeItem(standbyKey())
   }
   familyPrefs.set(identity(),{...prefs,photos})
   back()
  })
 }
 function preview(indices,full=false){
  const v=ft.mount(screen,full?'standby':'preview')
  const cancel=full?()=>preview(indices):settings
  ft.standby(v,{selectedCount:indices.length,selected:indices.length?indices:pool.map((_,i)=>i),image:photo,interval:prefs.interval*1000,
   previewOnly:full,back:cancel,open:full?cancel:()=>preview(indices,true),save:()=>{selected=indices;settings()},
   add:()=>{
    const picker=ft.mount(screen,'picker')
    ft.picker(picker,indices,()=>preview(indices),preview)
    picker.prefix('待机照片 / ').forEach((row,i)=>{
     if(!pool[i]){row.hidden=true;return}
     const name=senderTitle(pool[i].item)
     picker.text(picker.find('p',row),name)
     row.setAttribute('aria-label',name)
     ft.replacePhoto(picker.find('img',row),photo(i))
    })
   }})
 }
 settings()
}
function bindLiveTalk(v,selected){
 photoTalk.inline(v,parent.familyTime,()=>{
  const {item,index}=selected()
  const photos=playbackMemory(item).photos??={}
  const story=photoTalk.compose(item.images[index],item.text,item.voice,senderTitle(item))
  return {story,memory:photos[index]??={},rate:liveRate()}
 },silence,note)
}
function liveArrival(item,page,voicePanel,scheduleRotation,restore){
 const ft=parent.familyTime
 const pending=liveInbox().rows.map(r=>r.item).filter(x=>x.id!==item.id)
 // Recheck access on return. Keep the selected share even if viewing it cleared its unread flag.
 const visible=page?albumSources():[]
 const previous=page?.ids.map(id=>visible.find(x=>x.id===id)).filter(Boolean)||[]
 const groups=[...new Map([...previous,item,...pending].map(x=>[x.id,x])).values()].slice(0,3)
 const multi=groups.length>1
 const v=ft.mount(screen,groups.length===3?'three-message':'two-message')
 const now=new Date()
 const [clock,date]=v.all('p')
 v.text(clock,now.toTimeString().slice(0,5))
 v.text(date,now.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'}))
 const players=groups.map(()=>document.createElement('button'))
 let shown=Math.max(0,groups.findIndex(x=>x.id===page?.selected))
 const returnTo=i=>()=>restore({ids:groups.map(x=>x.id),selected:groups[i].id})
 bindLiveTalk(v,()=>({item:groups[shown],index:0}))
 ft.standby(v,{back:exit,rotate:false,index:shown,
  shares:groups.map(x=>({sender:senderTitle(x),src:asset(x.images[0]+'.jpg'),text:x.text?.trim(),voice:x.voice,seconds:6})),
  changed:i=>{
   if(i!==shown&&playing===players[shown])silence()
   shown=i
   reviewCommands(groups[i],0,null,returnTo(i),{panel:voicePanel,view:v.view,multi})
   if(multi)scheduleRotation()
  },
  play:i=>play('kite.mp3',players[i],()=>{
   change(groups[i].id,x=>x.heard=true)
   scheduleRotation()
  },playbackMemory(groups[i])),
  playLabel:i=>{
   const memory=playbackMemory(groups[i])
   if(playing===players[i])return player.paused?'继续听':'暂停'
   return memory.offset?'继续听':memory.heard||groups[i].heard?'再听':'听留言'
  },
  open:i=>detail(groups[i].id,0,returnTo(i))})
 liveNotices(v,multi)
}
function liveFeed(items,liked,offsets,restore){
 const ft=parent.familyTime
 const today=new Date().toDateString()
 const rows=[]
 for(const item of items){
  const date=new Date(received(item))
  const day=date.toDateString()===today?'今天':date.toLocaleDateString('zh-CN')
  const time=date.toTimeString().slice(0,5)
  item.images.forEach((k,i)=>{
   if(liked?!likedAt(item,i):i!==0)return
   const status=unread(item)?'新回复':item.voice&&!item.heard?'新语音':''
   rows.push({day,time,read:!!(item.seen||item.viewed?.length),sender:senderTitle(item),src:asset(k+'.jpg'),
    caption:(status?status+' · ':'')+(item.text||labels[k]),
    open:()=>detail(item.id,i,restore)})
  })
 }
 const v=ft.mount(screen,'feed')
 ft.feed(v,{rows,liked,back:exit,album:()=>familyAlbum(restore),filter:value=>open(false,value,offsets),
  offset:offsets[+liked],save:value=>offsets[+liked]=value,
  settings:()=>liveSettings(restore),
  actions:[['待机相框',()=>standby()],['查看设备与分享状态',()=>note(name()+' · '+current().name+' · '+items.length+' 组分享')]]})
}
function livePhoto(item,index,backTo){
 const ft=parent.familyTime
 const v=ft.mount(screen,'photo')
 const src=asset(item.images[index]+'.jpg')
 const heart=body.querySelector('.heart'),fixed=body.querySelector('.fixPhoto')
 const voice=body.querySelector('[aria-label="新语音 6 秒"],[aria-label="继续听留言"],[aria-label="听原声 6 秒"]')
 const messages=item.messages.map((m,j)=>{
  const b=body.querySelectorAll('.conversation .message')[j]?.querySelector('button')
  const mine=fromElder(m)
  const sender=mine?'我':senderTitle(item)
  const play=b?()=>b.click():null
  if(m.voice&&b)return {voice:true,mine,sender,seconds:mine?5:6,time:Number.isFinite(m.at)?stamp(m.at):'',play,
   mode:()=>playing===b&&player?player.paused?'继续听':'暂停':'听回复'}
  return {text:sender+'　'+m.text,play}
 })
 const actions=[]
 for(const el of body.querySelectorAll('button')){
  if(/时光相册/.test(el.textContent))actions.push([el.textContent,()=>el.click()])
 }
 const ui=ft.photo(v,{src,sender:senderTitle(item),date:stamp(received(item)),avatar:src,
  caption:item.text||labels[item.images[index]],messages,actions,back:backTo,
  play:voice?()=>voice.click():null,like:()=>heart.click(),fix:()=>fixed.click(),
  record:()=>foot.querySelector('button:last-child').click(),explain:()=>body.querySelector('.talkEntry').click(),
  zoom:()=>{const img=v.find('img',ui.hero);img.style.objectFit=img.style.objectFit==='contain'?'cover':'contain'},
  prev:()=>photoTalk.turn(()=>detail(item.id,index-1,backTo)),next:()=>photoTalk.turn(()=>detail(item.id,index+1,backTo))})
 bindLiveTalk(v,()=>({item,index}))
 for(const [el,disabled]of [[ui.prev,!index],[ui.next,index+1===item.images.length]]){
  el.setAttribute('aria-disabled',String(disabled))
  el.style.opacity=disabled?'.55':'1'
 }
 for(const [source,target]of [[heart,ui.like],[fixed,ui.fixed],[voice,ui.play]]){
  v.observe(source,()=>{
   const label=source===voice?(source===playing?player?.paused?'继续听':'暂停':'听留言'):source.getAttribute('aria-label')
   v.text(v.find('p',target),label)
   target.setAttribute('aria-label',label)
  })
 }
}
function liveTalk(item,index,back,control,toggleTalk){
 const ft=parent.familyTime
 const v=ft.mount(screen,'talk')
 const src=asset(item.images[index]+'.jpg')
 const ui=ft.photo(v,{talk:true,src,avatar:src,back,sender:senderTitle(item),date:stamp(received(item)),
  lines:body.querySelector('.talkCard p').textContent,toggle:()=>{
   if(control.textContent!=='停止讲解')return toggleTalk()
   if(speechSynthesis.paused){speechSynthesis.resume();ui.mode('点击暂停')}
   else{speechSynthesis.pause();ui.mode('继续讲述')}
  }})
 v.observe(control,()=>ui.mode(control.textContent==='停止讲解'?'点击暂停':control.textContent))
}
function liveCatalog(restore,rows){
 const ft=parent.familyTime
 const v=ft.mount(screen,'album')
 const entries=Array.from(body.querySelectorAll('.albumRow'))
 ft.album(v,{back:restore,feed:restore,settings:()=>liveSettings(()=>familyAlbum(restore)),rows,open:i=>entries[i].click()})
 const holder=v.part('时光相册 / 四个时间段')
 holder.style.cssText+=';height:124cqw;overflow-y:auto'
 const extras=Array.from(screen.querySelectorAll('.foot button,.scroll button:not(.albumRow)')).filter(b=>!b.closest('.photoSources'))
 v.actions(holder,extras.map(b=>[b.getAttribute('aria-label')||b.textContent,()=>b.click()]))
 v.on('时光相册/选中','查看全部分享与保存的对话',()=>{holder.scrollTop=holder.scrollHeight})
}
function livePeriod(i,home,restore,period,items,highlights,position,showRecords,reopenList){
 const ft=parent.familyTime
 const key=ft.periods[i]
 const v=ft.mount(screen,key)
 const picks=highlights.filter(row=>row.item)
 const shots=picks.length?picks:items.map(item=>({item,index:0}))
 const copy=shots.map(({item,index})=>stamp(deliveredAt(item))+'，'+senderTitle(item)+'分享了「'+labels[item.images[index]]+'」。'+(item.text||''))
 const date=v.find('[data-part$="时间范围"],[data-part="本周日期范围"]')
 date.style.cssText='position:absolute;top:10cqw;left:10%;width:80%;text-align:center;font-size:3.8cqw;color:#1e56a8'
 v.text(date,period.label+(body.querySelector('.periodList')?' ▾':''))
 const row=v.part('标题下划线').previousElementSibling
 v.text(v.find('p',row),items.length?periodTitle(items):'本周暂无照片')
 const signature=JSON.stringify(shots.map(s=>[photoKey(s),s.item.images[s.index]]))
 if(signature!==position.signature){
  delete position.speech
  position.top=position.listTop=0
  position.signature=signature
 }
 const story=v.find('[data-part$="讲述内容"]')
 story.replaceChildren()
 const options=Array.from(body.querySelectorAll('.periodList button'),b=>[b.getAttribute('aria-label'),()=>b.click()])
 if(options.length){
  date.style.cursor='pointer'
  v.on(date,'换一期',()=>{
   const menu=document.createElement('div')
   menu.style.cssText='position:absolute;top:16cqw;left:8%;width:84%;max-height:80cqw;overflow:auto;background:white;border-radius:3cqw;box-shadow:0 1cqw 5cqw #19395533'
   v.actions(menu,[...options,['取消',()=>menu.remove()]])
   v.view.append(menu)
  })
 }
 if(!items.length){
  const cards=v.find('[data-part*="翻页查看"]')
  cards.hidden=true
  cards.parentElement.style.height='38cqw'
  story.style.textAlign='center'
  v.part('小林讲讲/圆形悬浮按钮').hidden=true
  v.back(home)
  v.text(story,'这段时间还没有照片，收到家人的分享后再来看看吧。')
  v.prefix('分享记录 /')[0].hidden=true
  return
 }
 for(const line of copy){
  const p=document.createElement('p')
  p.textContent=line
  p.style.lineHeight='1.6'
  story.append(p)
 }
 function records(){
  if(utterance)utterance.onend=utterance.onerror=null
  silence()
  const list=ft.mount(screen,key+'-list')
  list.back(restore)
  const holder=list.part('分享记录 / 按时间倒序')
  const model=holder.firstElementChild
  holder.replaceChildren()
  const labels=list.all('p')
  list.text(labels.at(-2),period.label)
  list.text(labels.at(-1),'共 '+items.length+' 条')
  items.forEach(item=>{
   const el=model.cloneNode(true)
   const [name,date,caption]=list.all('p',el)
   list.text(name,senderTitle(item))
   list.text(date,stamp(deliveredAt(item)))
   list.text(caption,item.text||'分享了 '+item.images.length+' 张照片')
   caption.style.cssText+=';max-height:11cqw;overflow:hidden'
   ft.replacePhoto(list.find('img',el),asset(item.images[0]+'.jpg'))
   list.on(el,senderTitle(item),()=>detail(item.id,0,reopenList))
   holder.append(el)
  })
  const scroll=list.find('.ftScroll')
  scroll.scrollTop=position.listTop||0
  list.cleanup(()=>{position.listTop=scroll.scrollTop})
  refresh=reopenList
 }
 let utterance
 if(showRecords)return records()
 v.cleanup(()=>{
  if(utterance)utterance.onend=utterance.onerror=utterance.onboundary=null
 })
 function speak(n,offset=0,follow=true){
  if(!v.view.isConnected)return
  if(n>=copy.length){
   utterance=null
   delete position.speech
   ui.mode('ready')
   return
  }
  if(follow)ui.turn(n)
  position.speech={n,offset}
  utterance=new SpeechSynthesisUtterance(copy[n].slice(offset))
  utterance.lang='zh-CN'
  utterance.rate=liveRate()
  utterance.onboundary=e=>{position.speech.offset=offset+e.charIndex}
  utterance.onend=()=>speak(n+1)
  utterance.onerror=()=>{utterance=null;ui.mode('paused')}
  speechSynthesis.speak(utterance)
  ui.mode('playing')
 }
 const ui=ft.story(v,{back:home,list:records,position,mode:position.speech?'paused':'ready',shots:shots.map(s=>asset(s.item.images[s.index]+'.jpg')),
  index:Math.max(0,shots.findIndex(s=>photoKey(s)===position.photo)),
  changed:n=>{position.photo=photoKey(shots[n])},
  source:n=>detail(shots[n].item.id,shots[n].index,restore),
  toggle:()=>{
   if(!window.speechSynthesis)return note('暂时无法朗读')
   if(utterance){
    if(speechSynthesis.paused){speechSynthesis.resume();ui.mode('playing')}
    else{speechSynthesis.pause();ui.mode('paused')}
    return
   }
   const saved=position.speech
   speak(saved?.n||0,saved?.offset||0,!saved)
  }})
}
function liveStandby(pool,cursor,paused,backTo){
 const ft=parent.familyTime
 const v=ft.mount(screen,'standby')
 const start=Math.floor(cursor/6)*6
 const photos=pool.slice(start,start+6)
 const controls=Array.from(screen.querySelectorAll('button')).filter(b=>/继续轮播|取消固定|停在这张/.test(b.getAttribute('aria-label')||''))
 let shown=cursor-start
 bindLiveTalk(v,()=>photos[shown])
 const current=ft.standby(v,{changed:i=>shown=i,selected:photos.map((_,i)=>i),index:cursor-start,rotate:false,
  image:i=>asset(photos[i].item.images[photos[i].index]+'.jpg'),back:exit,
  open:i=>detail(photos[i].item.id,photos[i].index,backTo)})
 current.current.title='点照片查看详情'
 liveNotices(v)
 const tools=v.prefix('轻触屏幕返回主页')[0]
 if(tools&&controls.length){
  tools.replaceChildren()
  tools.style.cssText='position:absolute;bottom:4cqw;left:0;width:100%'
  v.actions(tools,controls.map(b=>[b.getAttribute('aria-label'),()=>b.click()]))
 }
}
