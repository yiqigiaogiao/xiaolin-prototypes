// Each clip explains one review step. Repeated pages can have different requirements.
const presenter=(()=>{
 const lines=PRESENTER_LINES
 const root=node('section','pmGuide')
 root.setAttribute('aria-label','高级产品经理讲解')
 root.innerHTML=`
  <div class="pmBar">
   <div class="pmFace"><img alt="" /></div>
   <div class="pmName"><b>阿程</b><span>高级产品经理</span></div>
   <button class="pmPlay"><i></i><span>开始讲解</span></button>
   <button class="pmPick" aria-haspopup="dialog">选讲</button>
  </div>
  <div class="pmBody" hidden>
   <div class="pmCaption" aria-live="polite"></div>
   <div class="pmFoot"><span class="pmStatus" role="status"></span><button class="pmReplay" aria-label="重讲这一步">重讲</button><button class="pmRate" aria-label="切换讲解速度">1×</button><button class="pmEnd">结束</button></div>
   <progress class="pmProgress" max="1" value="0" aria-label="本段讲解进度"></progress>
  </div>`
 root.querySelector('img').src=data.guide.presenter
 const menu=node('dialog','pmMenu')
 menu.setAttribute('aria-label','选择讲解内容')
 menu.innerHTML=`<header><b>想听哪一段？</b><button aria-label="关闭选讲">×</button></header>
  <input type="search" aria-label="搜索讲解" placeholder="搜索功能、场景或操作，如「撤回」">
  <div class="pmShortcuts"></div><div class="pmList"></div>
  <footer>阿程 · 高级产品经理　声音由本人授权录音合成</footer>`
 document.body.append(menu)
 $('.featureLine').append(root)
 const part=cls=>root.querySelector('.pm'+cls)
 const play=part('Play'),body=part('Body'),caption=part('Caption'),progress=part('Progress')
 const search=menu.querySelector('input'),list=menu.querySelector('.pmList')
 const player=new Audio()
 const speeds=[1,1.25,1.5,.85]
 let speed=0,playing=false,scope='全部',key,revision=0,done=false,timer
 let context,source,request,watchdog,startedAt,offset=0,preferBuffer=false
 let loading=false,failure=''
 const lineKey=(l,i,code)=>tracks[l].ids[i]===code?tracks[l].clips[i]:code
 const currentKey=()=>board.clip||lineKey(lane,index,id)
 // Build the search index before a user's filters, empty state or care example
 // can change the titles and available controls of unrelated scenarios.
 const catalog=tracks.map((track,l)=>track.ids.map((code,i)=>{
  const pages=[code,...(branches[track.clips[i]]||[])]
  return pages.map(id=>{
   const page=stepBoard(l,i,id)
   const text=[id,page.title,page.instruction,lines[lineKey(l,i,id)],...page.notes.map(n=>n.label)]
   return {id,title:page.title,search:text.join(' ').toLowerCase()}
  })
 }))
 const targets={
  A01:'首页确认收件人',AB2:'基本功能第二页',AB3:'电子相框',A02:'分享新鲜事',A04:'录制留言',A05:'完成录音',
  A06:'发给妈妈',A07:'送达回执',AN:'打开消息',AR:'撤回分享',
  T03:'稍后再看',T19:'查看原图',T21:'设为待机图',T29:kiteLink.label,T37:'小林讲讲',
  '3-T09':'语音找照片','1-T09':'家人时光设置','2-T09':'我喜欢的',
  T02:'查看照片','1-T02':'查看照片',T04:'语音回复',T05:'喜欢',T06:'结束录音',T07:'发给小敏',T08:'听回复','3-T08':'听回复',
  AM:'相框互动',A09:'发送回复',TF:'家人时光',TE:'全部播放',A10:'重试上传','4-A07':'同组照片',A11:'撤回',
  T01:'内置风景','4-T01':'内置风景',
  T35:'停在这张','2-T35':'轮播照片','T35-fixed':'取消固定','T35-manual':'换一张','T35-single':'轮播照片',
  T42:'查看照片',T44:'听留言',
  T45:'小林听到的内容',T12:'聊天语速',T28:'一周的故事',T13:albumStories[0].photosLabel,T30:'小林讲讲',T31:'小林讲讲'
 }
 let origin
 function position(){
  if(scope==='单步'||tracks[lane].ids[index]!==id)return '单步讲解'
  const lanes=scope==='全部'?laneOrder:scope==='功能'?groupFor(lane).lanes:[lane]
  const count=ls=>ls.reduce((sum,l)=>sum+(l===lane?visibleSteps():tracks[l].ids).length,0)
  const step=count(lanes.slice(0,lanes.indexOf(lane)))+index+1
  return (scope==='全部'?'顺序':scope)+'讲解 · '+step+' / '+count(lanes)
 }
 function paint(){
  const title=failure?'重试播放':playing?'暂停':done?'再听一次':key?'继续讲解':'开始讲解'
  play.lastElementChild.textContent=title
  play.setAttribute('aria-label',title)
  root.classList.toggle('playing',playing&&!loading)
  root.classList.toggle('pmLoading',loading)
  body.hidden=!key
  screen.querySelector('.pmTarget')?.classList.remove('pmTarget')
  if(playing){
   const label=board.notes.find(n=>n.action==='openInbox'||n.action==='thread:A09')?.label||targets[key]||(key===id?targets[id]:null)
   if(label){
    const visible=screen.querySelector('.ftPage [role="button"][aria-label="'+CSS.escape(label)+'"]')
    const area=board.notes.findIndex(note=>note.label===label)
    const target=visible||screen.querySelector('.walkHit[data-area="'+area+'"]')
    target?.classList.add('pmTarget')
   }
  }
  part('Status').textContent=failure||(loading?'正在加载配音…':done?'讲解完毕':playing?position():'已暂停')
  document.body.classList.toggle('pmActive',!!key)
 }
 // Account for rate changes using the audio clock, including a pause between ticks.
 function updateOffset(){
  if(source){
   const now=context.currentTime
   offset+=(now-startedAt)*speeds[speed]
   startedAt=now
   progress.value=offset/source.buffer.duration
  }else if(player.duration&&player.currentTime>0){
   offset=player.currentTime
   progress.value=offset/player.duration
  }
 }
 function stopPlayer(){
  player.onended=player.onerror=player.ontimeupdate=player.onplaying=player.onwaiting=null
  player.pause()
 }
 function silence(){
  revision++
  clearInterval(timer)
  clearTimeout(watchdog)
  request?.abort()
  request=null
  loading=false
  stopPlayer()
  if(source){
   source.onended=null
   source.stop()
   source.disconnect()
   source=null
  }
 }
 function pause(){
  if(!playing)return
  if(!loading)updateOffset()
  silence()
  playing=false
  paint()
 }
 function reset(){
  silence()
  if(menu.open)menu.close()
  playing=done=false
  failure=''
  context?.close().catch(()=>{})
  context=null
  key=null
  scope='全部'
  origin=null
  paint()
 }
 function finish(){
  const last=index>=visibleSteps().length-1
  const nextLane=laneOrder[laneOrder.indexOf(lane)+1]
  if(scope==='单步'||tracks[lane].ids[index]!==id||last&&(scope==='场景'||nextLane===undefined||scope==='功能'&&groupFor(lane)!==groupFor(nextLane))){
   silence()
   done=true
   playing=false
   progress.value=1
   paint()
   if(id==='T02')resumeStandby()
   return
  }
  move(1)
 }
 function speak(resume=false){
  // The guide owns the speaker and the page clock until the user takes over.
  silence()
  stop()
  playing=true
  done=false
  key=currentKey()
  if(!key)return reset()
  caption.textContent=lines[key]
  if(!resume){
   offset=0
   progress.value=0
  }
  loading=true
  failure=''
  paint()
  const token=revision
  const src=data.guide['presenter-'+key+'.mp3']
  // Unlock Web Audio during the user's click, before any asynchronous media error.
  const AudioEngine=window.AudioContext||window.webkitAudioContext
  let unlocking
  if(AudioEngine){
   try{
    context??=new AudioEngine()
    if(context.state!=='running')unlocking=context.resume().catch(()=>{})
   }catch{context=null}
  }
  function fail(message){
   if(token!==revision)return
   silence()
   playing=false
   failure=message
   paint()
  }
  function ready(){
   clearTimeout(watchdog)
   loading=false
   paint()
  }
  function ended(){
   if(token!==revision)return
   silence()
   progress.value=1
   timer=setTimeout(()=>{if(playing)finish()},400)
  }
  // Some embedded players reject the streaming URL. Decode the same full clip
  // without relying on media range requests, then keep this path for the tour.
  async function buffered(){
   if(token!==revision||request||source)return
   if(!context)return fail('无法播放配音')
   clearTimeout(watchdog)
   stopPlayer()
   loading=true
   paint()
   request=new AbortController()
   watchdog=setTimeout(()=>fail('配音加载超时'),10000)
   try{
    const response=await fetch(src,{signal:request.signal})
    if(!response.ok)return fail('配音加载失败')
    const bytes=await response.arrayBuffer()
    if(token!==revision)return
    const buffer=await context.decodeAudioData(bytes)
    if(unlocking)await unlocking
    if(token!==revision)return
    if(context.state!=='running')return fail('请点击开启声音')
    const clip=context.createBufferSource()
    clip.buffer=buffer
    clip.playbackRate.value=speeds[speed]
    clip.connect(context.destination)
    clip.onended=ended
    startedAt=context.currentTime
    clip.start(0,offset)
    source=clip
    preferBuffer=true
    ready()
    timer=setInterval(()=>{
     if(context.state!=='running')return fail('声音已中断')
     updateOffset()
    },100)
   }catch{fail('无法播放配音')}
  }
  if(!src)return fail('缺少本段配音')
  if(preferBuffer&&context)return buffered()
  function waiting(){
   clearTimeout(watchdog)
   watchdog=setTimeout(buffered,3500)
  }
  if(!resume||player.error||player.ended)player.src=src
  player.onended=ended
  player.onerror=buffered
  player.onwaiting=waiting
  player.onplaying=ready
  player.ontimeupdate=updateOffset
  player.playbackRate=speeds[speed]
  waiting()
  try{player.play().catch(buffered)}catch{buffered()}
 }
 function sync(){
  if(playing){
   if(scope==='单步'||scope==='场景'&&lane!==origin.l||scope==='功能'&&groupFor(lane)!==groupFor(origin.l))origin={l:lane,i:index}
   speak()
  }
  else if(key)reset()
 }
 function select(mode,l=lane,i=index,side){
  if(menu.open)menu.close()
  hideMenu()
  origin={l,i}
  scope=mode
  playing=true
  if(mode==='单步'&&l===lane&&i===index&&id===(side||tracks[l].ids[i]))speak()
  else startTrack(l,i,side)
 }
 play.onclick=()=>{
  if(playing)return pause()
  if(done&&scope!=='单步')return select(scope,origin.l,origin.i)
  if(!key){
   origin={l:lane,i:index}
   if(board.clip||tracks[lane].ids[index]!==id)scope='单步'
  }
  speak(!!key&&!done)
 }
 part('Replay').onclick=()=>speak()
 part('Rate').onclick=()=>{
  if(source)updateOffset()
  speed=(speed+1)%speeds.length
  if(source)source.playbackRate.value=speeds[speed]
  player.playbackRate=speeds[speed]
  part('Rate').textContent=speeds[speed]+'×'
 }
 part('End').onclick=()=>{
  reset()
  if(id==='T02')resumeStandby()
 }
 function choices(){
  const query=search.value.trim().toLowerCase()
  list.replaceChildren()
  for(const group of groups){
   const section=node('section')
   const title=button(group.name,()=>select('功能',group.lanes[0],0),'pmFeature')
   title.append(node('small','','讲整个功能'))
   section.append(title)
   for(const l of group.lanes){
    const scene=node('details')
    const summary=node('summary','',sceneNames[l])
    const all=button('讲此场景',e=>{
     e.preventDefault()
     select('场景',l,0)
    })
    summary.append(all)
    scene.append(summary)
    const match=[group.name,sceneNames[l]].some(s=>s.includes(query))
    catalog[l].forEach((pages,i)=>pages.forEach(({id:code,title,search},branch)=>{
     if(!match&&!search.includes(query))return
     const item=button('',()=>select('单步',l,i,branch?code:undefined),'pmStep')
     item.append(node('small','',branch?'↳':i+1),node('span','',title))
     if(l===lane&&i===index&&code===id)item.setAttribute('aria-current','step')
     scene.append(item)
    }))
    if(scene.children.length===1)continue
    scene.open=!!query
    section.append(scene)
   }
   if(section.children.length>1)list.append(section)
  }
  if(!list.children.length)list.append(node('p','','没有找到相关讲解，试试「分享」或「待机」。'))
  list.scrollTop=0
 }
 part('Pick').onclick=()=>{
  pause()
  hideMenu()
  search.value=''
  menu.querySelector('.pmShortcuts').replaceChildren(
   button('从头讲',()=>select('全部',laneOrder[0],0)),
   button('本功能',()=>select('功能',groupFor(lane).lanes[0],0)),
   button('本场景',()=>select('场景',lane,0)),
   button('只讲这步',()=>{menu.close();scope='单步';origin={l:lane,i:index};speak()}))
  choices()
  menu.showModal()
  if(matchMedia('(pointer:fine)').matches)search.focus()
 }
 search.oninput=choices
 menu.querySelector('header button').onclick=()=>menu.close()
 menu.onclick=e=>{
  if(e.target!==menu)return
  const r=menu.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
 }
 // Navigation can retarget narration. Interacting with the actual device always takes priority.
 screen.addEventListener('pointerdown',pause,true)
 screen.addEventListener('click',pause,true)
 $('#flowActions').addEventListener('click',pause,true)
 $('#flowPick').addEventListener('click',pause,true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('pagehide',pause)
 new ResizeObserver(()=>document.body.style.setProperty('--pmHeight',root.offsetHeight+'px')).observe(root)
 paint()
 return {sync,pause,reset,catalog,get playing(){return playing}}
})()
