// The device has one play control. Its status line never marks a photo as viewed.
const standbyIdleMs=15000
const standbyTalk={
 label:'说说这张照片',
 hint:'让小林讲讲这张照片',
 rule:'新照片到达后，空闲时小林会问一次。答「好呀」或点同名按钮就听讲解。也可随时说「小林小林，说说这张照片」或点「让小林讲讲这张照片」直接听。'
}
const standbyVoiceRules={
 status:'波形和秒数显示播放进度。收到时标为「未听」，播放时显示「播放中」，暂停时显示「已暂停」并保留进度。播到结尾才显示「已听完」。',
 listen:'在待机页播放家人的留言。播放中可暂停，暂停后点「继续听」，听完后点「再听一遍」。听语音不影响照片的待看标记。'
}
function standbyVoice(control,memory,changed){
 const create=(tag,cls)=>{
  const el=document.createElement(tag)
  el.className=cls
  return el
 }
 control.classList.add('voiceMeter','voicePlay')
 const title=create('span','voiceTitle')
 const wave=create('span','voiceBars')
 const time=create('span','voiceTime')
 title.setAttribute('aria-live','polite')
 wave.setAttribute('aria-hidden','true')
 for(const h of [22,48,75,43,29,57,93,70,38,57,29,40,83,100,53,31,69,55,36,81,58,35,20]){
  const bar=create('i','')
  bar.style.height=h+'%'
  wave.append(bar)
 }
 control.replaceChildren(title,wave,time)
 const bars=Array.from(wave.children)
 const render=(mode,elapsed=0,duration=6)=>{
  const length=Math.ceil(duration)||6
  const active=mode==='playing'||mode==='paused'
  const label={new:'听新语音',playing:'暂停播放',paused:'继续听',heard:'再听一遍'}[mode]
  if(control.dataset.mode!==mode){
   control.dataset.mode=mode
   title.textContent=label
   control.setAttribute('aria-label',label)
   changed?.(label,mode)
  }
  time.textContent=active?Math.floor(elapsed)+' / '+length+' 秒':length+' 秒'
  const progress=mode==='heard'?1:elapsed/duration
  bars.forEach((bar,i)=>bar.classList.toggle('played',i<progress*bars.length))
 }
 const idle=()=>render(memory.offset?'paused':memory.heard?'heard':'new',memory.offset||0)
 idle()
 return audio=>{
  if(memory.offset)audio.currentTime=memory.offset
  const update=()=>{
   if(!control.isConnected||audio.ended)return
   memory.offset=audio.currentTime
   render(audio.paused?'paused':'playing',memory.offset,audio.duration||6)
  }
  for(const event of ['play','timeupdate','pause'])audio.addEventListener(event,update)
  audio.addEventListener('ended',()=>{
   memory.heard=true
   memory.offset=0
   if(control.isConnected)idle()
  })
  audio.addEventListener('error',()=>{if(control.isConnected)idle()})
 }
}

const standbyPhotoRule='把当前这一张固定在本人的待机屏。听完留言仍停在原图，不自动播放原声。取消固定可恢复原主题，另选照片或主题会替换当前设置。'
const standbyPhotoLabel=active=>active?'取消固定':'设为待机图'

// Only fixed control names are rendered here. Family captions stay in text nodes.
function standbyLabel(label){
 const shapes={
  '回看照片':'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.3"/><path d="m4 17 5-4 3 2 4-5 5 6"/>',
  '继续轮播':'<path d="M6 4l13 8-13 8z"/>',
  '停在这张':'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  '回到主页':'<path d="M3 10 12 3l9 7v10H15v-6H9v6H3Z"/>',
  '换个主题':'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  '取消固定':'<path d="m4 4 16 16M9 4h8l-2 6 4 4m-4 2H5l4-5m3 5v5"/>',
  '显示全部':'<path d="M4 7h14l-4-4M20 17H6l4 4M3 12h18"/>',
  '换一张':'<path d="M5 5l10 7-10 7zM19 5v14"/>'
 }
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+shapes[label]+'</svg>'+label
}

// A group can have both unseen photos and an unheard recording. Only explicit
// photo views and completed playback advance those two independent counters.
function standbyInbox(groups){
 const rows=[]
 for(const item of groups){
  const unseen=item.images.map((_,i)=>i).filter(i=>!item.seen&&!item.viewed?.includes(i))
  const voice=item.voice&&!item.heard
  if(!unseen.length&&!voice)continue
  const status=[]
  if(unseen.length)status.push(unseen.length+' 张待看')
  if(voice)status.push(item.paused?'语音未听完':'语音未听')
  rows.push({item,index:unseen[0]??0,unseen:unseen.length,voice,status:status.join(' · ')})
 }
 const count=rows.filter(row=>row.unseen).length
 const voices=rows.filter(row=>row.voice).length
 const label=count?'待看 '+count+' 组':'未听 '+voices+' 条'
 return {rows,label,summary:'待看 '+count+' 组 · 未听 '+voices+' 条'}
}
function inboxList(root,inbox,source,select){
 const make=(tag,cls,text)=>{
  const el=root.ownerDocument.createElement(tag)
  el.className=cls
  if(text)el.textContent=text
  return el
 }
 root.classList.add('inboxList')
 root.append(make('p','inboxSummary',inbox.summary))
 for(const {item,index,status} of inbox.rows){
  const line=make('button','inboxRow')
  const image=make('img','')
  image.src=source(item.images[index])
  image.alt=''
  const body=make('span','')
  body.append(make('b','',item.senderLabel),make('small','',item.timeLabel+' · 共 '+item.images.length+' 张'),make('strong','',status))
  line.append(image,body,make('span','inboxArrow','›'))
  line.onclick=e=>{e.stopPropagation();select(item,index)}
  root.append(line)
 }
}
