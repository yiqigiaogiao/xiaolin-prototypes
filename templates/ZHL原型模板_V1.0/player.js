const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const narrow = matchMedia('(max-width:1080px),(max-height:620px)')
const names = {app:'安卓',tablet:'平板',admin:'后台'}
const steps = data.features.flatMap(feature => feature.scenes.flatMap(scene =>
 scene.steps.map(step => ({...step,feature,scene}))))
const find = id => steps.find(s => s.id===id)
let current, marked=false, focus=-1, popup, toastTimer
function add(parent,tag,text,cls) {
 const el = document.createElement(tag)
 if (text!=null) el.textContent = text
 if (cls) el.className = cls
 parent.append(el)
 return el
}
function button(parent,label,fn,active) {
 const el = add(parent,'button',label)
 if (active) el.setAttribute('aria-current','true')
 el.onclick = fn
 return el
}
function toast(text) {
 $('toast').textContent = text
 $('toast').hidden = false
 clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('toast').hidden=true,2500)
}
function closePanel() {
 document.querySelectorAll('aside.open').forEach(el=>el.classList.remove('open'))
 $('veil').hidden=true
}
function panel(id) {
 if (!narrow.matches) return
 closePanel()
 $(id).classList.add('open')
 $('veil').hidden=false
}
for (const id of ['catalog','guide','notes']) $(id+'Btn').onclick=()=>panel(id)
document.querySelectorAll('.close,#veil').forEach(el=>el.onclick=closePanel)
document.addEventListener('keydown',e=>{if (e.key==='Escape'&&!dialog.open) closePanel()})
narrow.onchange=closePanel
document.title=data.name+' · '+data.version+' | ZHL原型模板_V1.0'
for (const key of ['overview','name','version']) $(key).textContent=data[key]
$('date').textContent=data.updated?'更新于 '+data.updated:''
$('avatar').src=data.avatar
if (download) {
 $('download').hidden=false
 $('download').href='ZHL原型模板_V1.0.zip'
 $('download').download='ZHL原型模板_V1.0.zip'
}
for (const key of ['scope','highlights']) {
 for (const [title,body] of data[key]) {
  const line=add($(key),'p')
  add(line,'b',title)
  line.append(body)
 }
}
for (const item of data.history||[]) add($('history'),'a',item.title).href=item.url

const clip = new Audio()
let queue=[], voice=null, reading=null, revision=0, speed=1, state='idle'
function updatePlayer(mode,message) {
 state=mode
 $('talk').hidden=mode==='idle'
 $('play').textContent=({idle:'▶ 开始讲解',playing:'Ⅱ 暂停',paused:'▶ 继续',error:'重试',done:'▶ 再听一次'})[mode]
 $('status').textContent=message || ''
 $('guideBtn').textContent=mode==='playing'?'阿程讲解 Ⅱ':'阿程讲解'
}
function halt() {
 revision++
 if (voice) {voice.pause();voice=null}
 if (reading) {speechSynthesis.cancel();speechSynthesis.resume();reading=null}
 clip.pause()
}
function stop() {
 halt()
 queue=[]
 updatePlayer('idle')
}
function pause() {
 if (state!=='playing') return
 updatePlayer('paused','已暂停')
 if (voice) voice.pause()
 if (reading) speechSynthesis.pause()
}
function play(restart=true) {
 if (restart) {
  halt()
  $('progress').value=0
 }
 const serial=revision
 const index=queue.indexOf(current)
 $('script').textContent=current.script
 const label=(current.audio?'阿程配音':'系统朗读')+' · '+(index+1)+' / '+queue.length
 updatePlayer('playing',label)
 function failed() {
  if (serial!==revision) return
  halt()
  updatePlayer('error','播放失败，请重试')
  panel('guide')
 }
 function finish() {
  if (serial!==revision || state!=='playing') return
  $('progress').value=1
  if (index+1===queue.length) {
   halt()
   updatePlayer('done','讲解完毕')
  } else {
   show(queue[index+1],true)
   play()
  }
 }
 if (current.audio) {
  if (!voice) {
   voice=new Audio(current.audio)
   voice.onerror=failed
   voice.onended=finish
   voice.ontimeupdate=()=>{
    if (serial===revision && voice?.duration) $('progress').value=voice.currentTime/voice.duration
   }
  }
  voice.playbackRate=speed
  voice.play().catch(()=>{if(state==='playing') failed()})
 } else if (reading) {
  speechSynthesis.resume()
 } else if ('speechSynthesis' in window) {
  reading=new SpeechSynthesisUtterance(current.script)
  reading.lang='zh-CN'
  reading.rate=speed
  reading.onend=finish
  reading.onerror=failed
  reading.onboundary=e=>{
   if (serial===revision) $('progress').value=e.charIndex/current.script.length
  }
  speechSynthesis.speak(reading)
 } else failed()
}
function narrate(scope) {
 queue=scope
 if (current!==scope[0]) show(scope[0],true)
 play()
}
$('play').onclick=()=>{
 if (state==='playing') return pause()
 closePanel()
 if (state==='paused') return play(false)
 if (state==='error') return play()
 if (state==='done') return narrate(queue)
 narrate(steps.slice(steps.indexOf(current)))
}
$('stop').onclick=stop
$('replay').onclick=()=>play()
$('speed').onclick=()=>{
 speed=speed===1?1.25:speed===1.25?1.5:1
 $('speed').textContent=speed+'×'
 if (voice) voice.playbackRate=speed
 if (reading && state==='playing') play()
}
document.addEventListener('visibilitychange',()=>{if (document.hidden) pause()})
window.addEventListener('pagehide',stop)
function listen(file) {
 pause()
 if (clip.getAttribute('src')===file&&!clip.paused) {clip.pause();return}
 clip.src=file
 clip.play().catch(error=>{if (error.name!=='AbortError') toast('留言无法播放，请重试')})
}
function position(el,rect) {
 const [x,y,w,h]=rect
 Object.assign(el.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
}
function markers() {
 const overlay=$('overlay')
 overlay.replaceChildren()
 $('marks').setAttribute('aria-checked',String(marked))
 current.notes.forEach((note,i)=>{
  const selected=marked && focus===i
  $('points').children[i].classList.toggle('active',selected)
  if (note.go||note.sound) {
   const hit=button(overlay,'',()=>note.go?show(find(note.go)):listen(note.sound))
   hit.className='hit'
   hit.setAttribute('aria-label',note.label)
   position(hit,note.rect)
  }
  if (!marked) return
  if (selected) position(add(overlay,'div',null,'focus'),note.rect)
  const pin=button(overlay,i+1,()=>{
   pause()
   focus=i
   markers()
   panel('notes')
   $('points').children[i].scrollIntoView({block:'nearest'})
  })
  pin.setAttribute('aria-label','查看说明 '+(i+1)+' '+note.label)
  pin.className='pin'+(selected?' active':'')
  const clamp=n=>'clamp(14px,'+n+'%,100% - 14px)'
  pin.style.left=clamp(note.rect[0])
  pin.style.top=clamp(note.rect[1])
 })
}
$('marks').onclick=()=>{
 marked=!marked
 focus=-1
 markers()
 closePanel()
}
function centerSteps() {
 for (const id of ['steps','scenes']) {
  const rail=$(id), active=rail.querySelector('[aria-current]')
  if (active) rail.scrollLeft+=active.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-active.offsetWidth)/2
 }
}
function fit() {
 if (!current) return
 centerSteps()
 const [w,h]=current.size||modes[current.device]
 const scale=Math.max(.01,Math.min(($('space').clientWidth-14)/w,($('space').clientHeight-16)/h))
 Object.assign($('device').style,{width:w*scale+'px',height:h*scale+'px'})
 const frame=$('screen').querySelector('iframe')
 if(frame) frame.style.transform='scale('+scale+')'
}
new ResizeObserver(fit).observe($('space'))
function renderBoard() {
 $('screen').replaceChildren()
 const [w,h]=current.size||modes[current.device]
 $('original').hidden=!current.page
 if (current.page) {
  const frame=document.createElement('iframe')
  frame.width=w
  frame.height=h
  frame.title=current.title
  frame.onload=()=>{
   const doc=frame.contentDocument
   if (!doc) return
   doc.addEventListener('pointerdown',pause,true)
   doc.addEventListener('keydown',pause,true)
  }
  frame.src=current.page
  $('screen').append(frame)
  $('original').href=current.page
 } else {
  const img=add($('screen'),'img')
  img.alt=current.title
  img.src=current.image
 }
 fit()
 $('meta').textContent=current.id+'　·　'+w+' × '+h+' px'
 $('title').textContent=current.title
 for (const key of ['instruction','entry','result']) $(key).textContent=current[key]
 $('points').replaceChildren()
 current.notes.forEach((n,i)=>{
  const row=button($('points'),'',()=>{
   pause()
   focus=i
   marked=true
   markers()
   closePanel()
  })
  add(row,'i',i+1)
  const body=add(row,'span')
  add(body,'strong',n.label)
  body.append(n.text)
 })
 $('notes').scrollTop=0
 markers()
}
$('screen').onpointerdown=pause
// An embedded page may opt into navigation. Ignore other windows and unlisted targets.
window.addEventListener('message',e=>{
 const iframe=$('screen').querySelector('iframe')
 if (!iframe || location.origin==='null'||e.origin!==location.origin||e.source!==iframe.contentWindow) return
 if (e.data?.type==='zhl:step' && find(e.data.id)) show(find(e.data.id))
})
function show(step,automatic=false) {
 if (!automatic) {stop();closePanel()}
 current=step
 focus=-1
 const {feature,scene,device,role,title,id}=step
 if (location.hash!=='#'+id) {
  try {history.replaceState(null,'','#'+id)} catch {location.hash=id}
 }
 $('platform').textContent=names[device]
 $('role').textContent=role
 $('caption').textContent=id+'　'+title
 $('feature').textContent=feature.name
 $('badge').hidden=feature.changed===false
 $('badge').textContent=data.version
 for (const key of ['devices','scenes','steps']) $(key).replaceChildren()
 for (const [type,label] of Object.entries(names)) {
  const same=steps.find(s=>s.device===type && s.scene===scene)||steps.find(s=>s.device===type)
  if (same) button($('devices'),label,()=>{if(device!==type)show(same)},device===type)
 }
 for (const s of feature.scenes) button($('scenes'),s.name,()=>show(find(s.steps[0].id)),s===scene)
 const track=steps.filter(s=>s.scene===scene)
 const i=track.indexOf(step)
 $('counter').textContent='步骤 '+(i+1)+' / '+track.length
 track.forEach((s,j)=>{
  const item=button($('steps'),'',()=>show(s),s===step)
  add(item,'i',j+1)
  add(item,'small',names[s.device])
  item.append(s.title)
 })
 $('prev').disabled=i===0
 $('next').disabled=i===track.length-1
 $('prev').onclick=()=>show(track[i-1])
 $('next').onclick=()=>show(track[i+1])
 $('reset').onclick=()=>show(track[0])
 renderBoard()
}
$('share').onclick=async()=>{
 try {await navigator.clipboard.writeText(location.href);toast('步骤链接已复制')}
 catch {window.prompt('复制步骤链接',location.href)}
}
function list() {
 const query=$('search').value.trim().toLowerCase()
 const target=$('list')
 target.replaceChildren()
 const explain=popup==='pick'
 function choose(parent,label,scope,active) {
  return button(parent,label,()=>{
   dialog.close()
   closePanel()
   if (explain) narrate(scope)
   else show(scope[0])
  },active)
 }
 if (explain&&!query) choose(target,'从头讲解全部',steps)
 const groups=popup==='features'?[...data.features].sort((a,b)=>Number(a.changed===false)-Number(b.changed===false)):data.features
 for (const f of groups) {
  const full=steps.filter(s=>s.feature===f)
  const found=full.filter(s=>[f.name,s.scene.name,s.title,s.id,s.role,names[s.device],s.instruction,s.script,...s.notes.map(n=>n.label)].join(' ').toLowerCase().includes(query))
  if (!found.length) continue
  const group=add(target,'section')
  const btn=choose(group,(explain?'讲功能 · ':'')+f.name,full,current.feature===f)
  if (f.changed!==false) add(btn,'b',data.version,'tag')
  if (popup==='features'&&!query) {
   add(group,'small',f.scenes.map(s=>s.name).join('　/　'))
   continue
  }
  for (const scene of f.scenes) {
   const track=found.filter(s=>s.scene===scene)
   if (!track.length) continue
   const row=add(group,'p')
   if (explain) choose(row,'讲场景 · '+scene.name,full.filter(s=>s.scene===scene))
   else row.textContent=scene.name
   track.forEach((s,i)=>{
    if (i) row.append(' → ')
    choose(row,s.id+' '+names[s.device]+' · '+s.title,[s],s===current)
   })
   if (popup==='map') {
    const links=track.flatMap(s=>s.notes.filter(n=>n.go).map(n=>s.id+' '+n.label+' → '+n.go))
    if (links.length) add(group,'small',links.join('　·　'))
   }
  }
 }
 if (!target.children.length) add(target,'p','没有匹配项，请换个关键词。')
}
for (const [id,title] of [['pick','选择讲解范围'],['map','流程图'],['features','选择功能']]) {
 $(id).onclick=()=>{
  pause()
  popup=id
  $('dialogTitle').textContent=title
  $('search').value=''
  list()
  dialog.showModal()
  dialog.scrollTop=0
 }
}
$('dismiss').onclick=()=>dialog.close()
$('search').oninput=list
function route() {show(find(location.hash.slice(1))||steps[0])}
window.addEventListener('hashchange',route)
route()
