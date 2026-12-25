// The scripted walkthrough is isolated from the two-window demo's local records.
const frameGuide=(()=>{
 const followUpText='好呀，那就周六见。'
 const replyTranscript='下回带上我，咱们一起去放！'
 // SCENES
 const narration=NARRATION_DATA
 const reportCodes=albumStories.map(story=>story.code)
 // Navigation and narration share the same route order and stable page IDs.
 const {tracks,groups,sceneNames,branches,variants}=TOUR_DATA
 // A shared screen can lead to different actions depending on the scenario.
 const standbyTrack=tracks[1]
 const albumLane=tracks.findIndex(t=>t.name==='时光相册')
 const detailParent={T19:'T35',T21:'T09'}
 const standbyStep=key=>'第 '+(standbyTrack.ids.indexOf(key)+1)+' 步'
 const directions={
  '待机相框':{
   TH:['另一种情况 · 正在使用平板','家人此时发来照片，屏幕上出现提醒。若已选「稍后再看」，点「首页第三屏 → 家人时光」。'],
   T09:['打开「家人时光」设置','从照片列表右上角进入设置，调整低亮待机的轮播和提醒。']
  },
  '语音与触控':{
   T09:['从家人照片里找风筝','点底部「正在聆听」面板查看查找结果，也可以直接点照片。']
  },
  '上传失败与撤回':{
   A06:['发送时模拟上传中断','小敏已选好两张照片并录好留言。点「发给妈妈」，第 2 张会上传失败。重试前，妈妈的平板不会收到这组照片。'],
   A07:['重试后核对送达','重试成功，整组只送达一次。妈妈尚未回复，点照片核对刚才的分享。'],
   T01:['撤回后恢复内置风景','这组照片撤回后，平板停止播放并移除关联记录。没有其他家人照片，恢复内置风景。']
  },
  '时光相册':{
   T28:['时光相册 · 自动整理的回忆','平板首页第三屏 → 家人时光 → 时光相册。小林把每位家人分享给您的照片和留言整理在同一本相册里。点照片看出处，也能听故事。'],
   A15:['月度记忆来源 · 周六合照','小敏只能看到 6 月 20 日这组分享，不能查看妈妈的相册。两条语音分别演示播放进度，不使用 6 月 14 日的录音。'],
  }
 }
 // T02A is the delivery step in the first-share tour. Standby demos still use T02.
 function isDelivery(code=id){return code==='T02'||code==='T02A'}
 function stepBoard(l,i,key=tracks[l].ids[i]){
  const track=tracks[l],base=scenes[key]
  if(careBoards[key]){
   const page=carePage(key)
   if(state.care?.off&&['T46','T47','T48'].includes(key))page.clip=variants.careOff
   return page
  }
  if(key==='T01'&&state.afterRecall)return {...base,clip:'4-T01',title:'撤回后恢复内置风景',instruction:directions['上传失败与撤回'].T01[1]}
  if(isFamilyChat(key))return familyChatBoard(key)
  if((key==='T06'||key==='T07')&&replyItem()?.sender){
   const sender=replyItem().sender
   const record=key==='T06'
   const instruction=record?'给'+sender+'回复语音。说完点「结束录音」，可以先试听再发送。':'核对照片和回复，确认后点「发给'+sender+'」。'
   return {...base,instruction,clip:record?'3-T06':'3-T07',notes:base.notes.map(n=>({...n,label:n.label.replace('小敏',sender)}))}
  }
  // Standby and unread links keep their tour step, but use the same photo and controls as T04.
  if(['T19','T20','T44'].includes(key)){
   const detail=stepBoard(l,i,'T04')
   const notes=key==='T44'?detail.notes:detail.notes.filter(n=>n.action!=='smile'&&!(state.noAudio&&n.action==='TE'))
   return {...base,notes:notes.map(n=>{
    if(n.action==='T05')return {...n,action:'sound:kite'}
    if(n.action==='T06')return {...n,label:'语音回复'}
    return n
   })}
  }
  if(key==='T37')return {...stepBoard(l,i,'T04'),title:'小林讲照片',instruction:'在当前照片点「小林讲讲」，再点暂停或继续。切图不中断当前讲述。'}
  const caption=state.found?.caption&&l===lane
  if(caption&&key==='T06')return {...base,clip:'3-T06',instruction:'给小敏回复 6 月 20 日的合照。示例录音「小敏，今天一起放风筝，妈妈真开心。」'}
  if(key==='T04'||key==='T05'){
   const notes=base.notes.slice()
   const chat=notes.findIndex(n=>n.action==='TE'),next=notes.findIndex(n=>n.action==='detailNext')
   const previous={rect:[8,206,91,24],label:'上一张',rule:'查看本组上一张，首张不可再往前翻。',action:'detailPrev'}
   if(hasConversation()){
    previous.rect=[79,206,60,24]
    notes.push(previous)
   }else{
    notes[chat]=previous
    notes[next]={...notes[next],rect:[105,206,92,24]}
   }
   const controls=notes.filter(n=>state.images.length!==1||!['detailPrev','detailNext'].includes(n.action))
   if(caption){
    const intro='小敏在 6 月 20 日发来一张合照。小林朗读这张照片的配文，可以暂停、继续或重听。'
    return {...base,title:key==='T04'?'6 月 20 日 · 我们一起去放风筝':'听合照的配文',instruction:intro,
     clip:key==='T04'?'3-T04':'T05',
     notes:controls.map(n=>n.action==='T05'||n.action==='sound:kite'?
      {...n,label:'听配文',action:'sound:june-caption',rule:'小林读出小敏写的「这次妈妈也来啦！」，只播放本组配文。'}:n)}
   }
   if(key==='T04'&&state.noAudio){
    return {...base,notes:controls.filter(n=>n.action!=='T05'),
     instruction:'这组照片没有语音留言。点「语音回复」给家人回复，或点「小林讲讲」再听讲解。'}
   }
   return {...base,notes:controls}
  }
  if(l===4&&key==='A07'){
   const notes=base.notes.map(n=>n.label==='同组照片'?{...n,action:'AR',rule:'点开本组分享详情，核对照片和收件人。妈妈尚未回复。'}:n)
   const [title,instruction]=directions[track.name].A07
   return {...base,title,instruction,notes}
  }
  if(key==='TH'&&l===1&&i>track.ids.indexOf('T03'))return {...base,title:'稍后从首页找回',instruction:'提醒已收起。向左滑到第三屏，打开「家人时光」。'}
  if(key==='T28'&&limitedAlbum()){
   const none=state.empty||state.settings?.['家人分享与聊天']===false
   const reason=state.settings?.['家人分享与聊天']===false?'当前未使用家人分享。可在「设置」的「记忆范围」里开启，已收到的照片仍在分享记录里。':'还没有可回顾的照片。收到有效分享后，本周就能查看。'
   return {...base,clip:none?variants.emptyAlbum:variants.firstAlbum,instruction:none?reason:'本周只有一组分享，点标题查看这组照片和留言。待整理的回忆还没有标题，点卡片可查看整理时间。',
    notes:base.notes.map(n=>{
     const period=albumPeriods.findIndex(p=>p.name===n.label)
     if(period>=0)return {...n,action:none?'noAlbum':period===0?'singleAlbum':'waitingAlbum',
      rule:none?reason:period===0?'只有一组时显示原组名称，点开可看原图和留言。':albumPeriods[period].when+'。整理完成后显示封面、日期和回忆标题。'}
     return n
    })}
  }
  if(key==='T09'&&state.empty){
   const notes=base.notes.filter(n=>['分享记录','全部','我喜欢的','时光相册'].includes(n.label))
   notes.push({rect:wide,label:'返回待机相框',rule:'尚未收到家人照片，返回后显示内置风景。',action:'T01'})
   return {...base,clip:variants.emptyFeed,title:'家人时光 · 等待分享',instruction:'尚无家人照片，时光相册可查看整理时间。',notes}
  }
  if(key==='T09'&&state.onlyLiked){
   const liked=likedPhotos()
   const notes=base.notes.filter(n=>!['家人照片列表','本组聊天'].includes(n.label)&&(!state.firstOnly||n.label!=='语音找照片'))
   const columns=liked.length<=4?2:3
   const w=192/columns,h=Math.min(79,164/Math.ceil(liked.length/columns))
   liked.forEach(({name},i)=>notes.push({
    rect:[9+i%columns*w,116+Math.floor(i/columns)*h,w-5,h-5],label:name,
    rule:'点开这张照片，回到对应的分享和留言。返回时保留「我喜欢的」筛选。',action:'liked:'+i
   }))
   notes.sort((a,b)=>a.rect[1]-b.rect[1])
   return {...base,clip:variants.likedFeed,title:'家人时光 · 我喜欢的',instruction:liked.length?'点照片回到原组。点「全部」查看所有家人分享。':'在家人发来的照片上点「喜欢」，以后就能在这里找到。',notes}
  }
  if(key==='T09'&&state.firstOnly&&state.libraryMode==='first'){
   const notes=base.notes.filter(n=>!['家人照片列表','本组聊天','语音找照片'].includes(n.label))
   notes.push({rect:[9,119,187,142],label:'家人分享的照片',rule:'点开刚收到的一组。没有录音时只展示照片和配文。',action:'reviewKite'})
   return {...base,clip:variants.firstFeed,title:'家人时光 · 第一组照片',instruction:'点开家人刚发来的照片。点「我喜欢的」可查看已标记红心的照片。',notes}
  }
  if(key==='T35'&&state.fixedPhoto!=null){
   const notes=base.notes.filter(n=>n.action!=='nextSlide').map(n=>{
    if(n.action==='pauseSlides')return {...n,label:'取消固定',action:'unfixPhoto',rule:'恢复轮播。不会取消喜欢或删除照片。'}
    if(n.action==='openSlide')return {...n,label:'当前待机图',rule:'只显示固定的这张照片，收到新内容时保留原图，不自动播放原声。点照片查看详情。'}
    return n
   })
   return {...base,clip:variants.fixed,title:'已固定待机图',instruction:'待机时只显示您选的这张照片。点「取消固定」恢复轮播。',notes}
  }
  if(key==='T35'){
   const single=slideKeys().length<2
   const manual=state.settings?.['待机自动轮播']===false
   if(single||manual){
    const notes=base.notes.filter(n=>n.action!=='pauseSlides'&&(!single||n.action!=='nextSlide'))
    return {...base,clip:single?variants.single:variants.manual,notes,instruction:single?'只有一张照片时保持当前画面，点照片查看留言。':'自动轮播已关闭。点「换一张」手动切换，点照片查看留言。'}
   }
  }
  if(key==='T21'){
   const notes=base.notes.map(n=>n.action==='backList'&&fromStandbyPhoto()?{...n,label:'返回待机',rule:'回到刚才的待机屏，保留您选定的待机图。'}:n)
   return {...base,notes}
  }
  if(key==='TF'&&state.empty)return {...base,instruction:'点「家人时光」查看分享记录。还没有家人分享时可返回待机相框。'}
  if(key==='T02'&&l===0&&!state.batch)return {...base,title:'待机相框',instruction:'点「下一步」或「模拟收到新分享」，在相框上查看新分享。'}
  if(isDelivery(key)||key==='T42'){
   const notes=base.notes.filter(n=>n.action!=='nextArrival'||arrivalCount(key)>1)
   if(key==='T02'&&track===standbyTrack){
    return {...base,title:'待机相框 · 收到新照片',instruction:'预览每条分享的首张照片、配文和录音。'+(arrivalCount()>1?'左右滑动或点圆点切换分享。':'')+'点照片查看整组，点空白处返回主页。',notes:notes.map(n=>n.action==='T04'?{...n,action:'T20'}:n)}
   }
   const title=key==='T42'&&state.directPhoto?'收到 '+state.images.length+' 张照片'+(state.text.trim()?'和配文':''):base.title
   return {...base,title,notes}
  }
  const copy=directions[track.name]?.[key]
  let page=copy?{...base,title:copy[0],instruction:copy[1]}:base
  if(key==='A10'&&state.images.length===1){
   page={...page,instruction:'这张照片上传中断。草稿仍在，点「重试上传」。',
    notes:page.notes.map(n=>n.label==='失败项'?{...n,rule:'保留这张照片、配文和语音。上传成功之前平板不可见。'}:n)}
  }
  if(['A07','A09','AS'].includes(key)&&state.noAudio){
   page={...page,notes:page.notes.filter(n=>n.action!=='sound:kite')}
  }
  if(key==='A07'&&hasConversation()){
   page={...page,title:'查看已送达的分享',instruction:'妈妈已回复。点照片查看整组，或回到相框互动查看回复。',
    notes:page.notes.map(n=>n.label==='同组照片'?{...n,rule:'查看已送达的整组照片。妈妈已经回复，这组分享不能撤回。'}:n)}
  }
  if(key==='A09'&&motherPhoto()>1)page={...page,title:'听妈妈的语音回复',instruction:'先听妈妈对这组照片的回复。可以修改文字，也可以点「发语音」回应。'}
  if(key==='A08'){
   const notes=page.notes.filter(n=>n.action!=='thread:A09'||hasConversation()).map((note,i)=>{
    const rect=[9,56+i*107,187,99]
    return note.action==='thread:A09'?{...note,rect,label:'妈妈 · '+motherPhotoTitle(),rule:'打开妈妈回复时看的照片，听她的 5 秒语音。只清除这一组的新回复标记。'}:{...note,rect}
   })
   return {...page,notes,instruction:hasConversation()?'点妈妈回复的照片继续聊天，也可以分别查看爸爸和姥爷的回复。':'妈妈还没有回复。可以先查看其他家人的回复。'}
  }
  if(key==='AS'&&state.voiceFollowUp){
   return {...page,instruction:'语音已追加到原来的对话。点语音条回听，点「返回相框」回到分享列表。',
    notes:page.notes.map(n=>n.action==='readChat'?{...n,label:'刚发出的语音',rule:'回听刚发送的 3 秒语音，不重复投递。'}:n)}
  }
  if(key==='TE')return threadBoard(page)
  // T08 is a walkthrough milestone. Its live controls belong to the same photo as T04.
  if(key==='T08'){
   const detail=stepBoard(l,i,'T04')
   const context=state.found&&l===lane?'回复已存入 '+state.found.date+' 这组照片。':''
   const notes=detail.notes.filter(n=>n.action!=='TE')
   return {...base,notes,instruction:context+base.instruction}
  }
  if(key==='A15'&&state.reunionSent){
   return {...page,notes:[...page.notes,{rect:[12,344,181,34],label:'已发给妈妈',rule:'本次确认发送的语音只在合照下展示。点按演示最新一条的进度。',action:'reunion:5'}]}
  }
  if(key==='T09'){
   const history=earlierShares.map(({sender,photo,action},i)=>({
    label:sender+' · '+photoNames[photo],action:action||'share:'+i,
    rule:action==='T21'?'打开小敏的绣球花照片，听当时的原声。':'点开看'+sender+'发来的原图，也可以听配文或点「喜欢」。关闭后留在原处。'
   }))
   const notes=page.notes.flatMap(n=>{
    if(n.action!=='TE')return [n]
    if(!hasConversation())return history
    return [{...n,rule:'只统计本组原分享和已发送的消息，点开按时间查看。'},...history]
   })
   return {...page,notes}
  }
  return page
 }
 const laneOrder=groups.flatMap(group=>group.lanes)
 const groupFor=l=>groups.find(group=>group.lanes.includes(l))
 // Old links remain valid even though the version summary no longer has shortcuts.
 const oldStoryLinks=['看图聊回忆','家庭故事','问家人一个问题','提问与家庭故事','随图提问与讲述','随图提问','加个问题']
 const shortcuts={'家庭故事与回顾':[albumLane,0],'电子相框':[0,0],'分享新鲜事':[0,3],'选择照片':[0,tracks[0].ids.indexOf('A03')],'相框互动':[0,tracks[0].ids.indexOf('A08')],'模拟语音指令':[3,0]}
 for(const [name,first] of Object.entries({'照片分享':'A02','分享记录':'T09',[photoViews.title]:'T09','待机收图':'T02','照片互动':'T04','时光相册':'T28'})){
  const l=tracks.findIndex(track=>track.ids.includes(first))
  shortcuts[name]=[l,tracks[l].ids.indexOf(first)]
 }
 const screen=$('#walkScreen'),walk=$('#walk'),details=$('#details'),tabs=$('#chapters')
 const active=()=>!walk.hidden
 $('#xl-switch').addEventListener('click',e=>{
  const link=e.target.closest('[data-to]')
  if(fullMode||!active()||!link||link.dataset.to==='admin')return
  e.preventDefault()
  if((app?'app':'tablet')===link.dataset.to)return
  const ids=visibleSteps()
  const other=code=>(code[0]==='A')!==app&&!albumUnavailable(code)
  let target=ids.findIndex((code,j)=>j>index&&other(code))
  if(target<0)target=ids.findLastIndex(other)
  if(target<0)return renderStep(0,app?tracks[0].ids.indexOf('T02'):0)
  renderStep(lane,target)
 })
 const draft=()=>({readShares:{},threads:Object.fromEntries(familyThreads.map(t=>[t.key,{}])),arrivalVoice:{},smiles:0,images:[],photo:0,likes:[],text:'',message:followUpText})
 const boardKey=k=>careBoards[k]||({T02A:'T02',A08D:'A08',A08G:'A08',TP:'T09',T19:'T04',T20:'T04',T44:'T04',T08:'T04',A01:'home1',AB2:'home2',AB3:'home2',AN:'home1',AR:'A09',AS:'A09',TE:'T10'})[k]||k
 let lane=0,index=0,id,board,app,grid,state=draft(),audio,timer,sampleTimer,trackNo=0
 const cache=new Map()
 const singleShareTitle=()=>state.images[0]===0?'公园里的风筝':photoNames[state.images[0]]||'家人发来的照片'
 const photoNames=['风筝合照','追风筝','饺子','绣球花','学包饺子','周六合照','银杏','冬天','新拍的照片']
 const isPhotoDetail=()=>['T04','T05','T08','T19','T20','T37','T44'].includes(id)
 const hasPhotoTalk=()=>isPhotoDetail()||isDelivery()||['T21','T42'].includes(id)
 // A search result owns its media and replies. Keep the previous session intact
 // when moving between results and never reuse the other date's playback state.
 const kiteResults={
  june14:{date:'6 月 14 日',images:[0,1],text:'妈，您教我们做的风筝飞起来了！',file:'kite',seconds:6,reply:'reply'},
  june20:{date:'6 月 20 日',images:[5],text:'这次妈妈也来啦！',file:'june-caption',seconds:3,reply:'june-reply',caption:true}
 }
 const detailFile=()=>state.found?.file||'kite'
 // Keep T09's five groups together. Older examples also give the live
 // calendar a spring, a completed year and more than one period to browse.
 const firstShareDay=10
 const firstShare={...kiteResults.june14,sender:'女儿小敏',day:'今天',time:'15:20',date:'6 月 '+firstShareDay+' 日'}
 function familyExamples(){
  const now=new Date()
  const year=Math.min(2026,now.getFullYear()-Number(now.getMonth()<6))
  const week=[firstShare,...earlierShares].map(row=>{
   const [h,m]=row.time.split(':').map(Number)
   const day=row.day==='今天'?14:row.day==='昨天'?13:parseInt(row.day.split('月')[1])
   const at=+new Date(year,5,day,h,m)
   const kite=row===firstShare
   const images=kite?[...row.images]:[row.photo]
   return {id:'sample-june-'+images[0],at,receivedAt:at,images,text:row.text,
    sender:row.sender===firstShare.sender?'admin':'sample-'+row.sender,
    author:row.sender,received:true,seen:true,heard:true,voice:kite,
    favorites:row.action==='T21'?[0]:[],
    messages:kite?[{from:'tablet',voice:true,at:at+6*60000},{from:'app',text:followUpText,at:at+8*60000}]:[]}
  })
  const archive=[
   ['spring',year,4,5,2,4,'妈，今天孩子跟着您学会捏饺子边了。'],
   ['dinner',year-1,12,12,1,7,'妈，您看，这盘饺子是他自己包的！'],
   ['leaves',year-1,10,24,0,6,'妈，公园的银杏黄了，孩子选了最漂亮的一片留给您。'],
   ['picnic',year-1,6,20,0,5,'妈，咱们一起放风筝的合照洗出来了。'],
   ['flowers',year-1,4,5,0,3,'妈，您送我的绣球花又开了。']
  ].map(([key,y,m,d,author,photo,text])=>{
   const at=+new Date(y,m-1,d,16,20)
   const saved=key==='dinner'
   return {id:'sample-history-'+key,sender:week[author].sender,author:week[author].author,
    at,receivedAt:at,received:true,seen:true,heard:true,images:[photo],text,saved,
    messages:saved?[{from:'tablet',at:at+120000,text:'他都能自己包了！'},{from:'app',at:at+180000,text:'下次让他包给您吃。'}]:[]}
  })
  return [...week,...archive]
 }
 function chooseKite(key,play=true,step='T04'){
  stop()
  const previous=state
  if(key==='june14')previous.readShares.first=true
  const found={...kiteResults[key],key}
  const saved=previous.searchResults?.[key]
  state={...draft(),settings:previous.settings,early:true,images:found.images.slice(),text:found.text,...saved,
   found,searchOrigin:previous,parents:{T04:{lane,index}}}
  renderStep(lane,tracks[lane].ids.indexOf(step))
  if(play)sound(found.file)
 }
 function leaveKite(){
  stop()
  const {searchOrigin,found,arrivalVoice,likes,fixedPhoto,smiles,hasReply,replies,early}=state
  const key=found.key
  state=searchOrigin
  state.lastResult=key
  state.searchResults??={}
  state.searchResults[key]={arrivalVoice,likes,fixedPhoto,smiles,hasReply,replies,early}
 }
 function hasConversation(){return !!(state.hasReply||state.followUp&&!state.early)}
 // The flower share has its own reply history, independent of the current new share.
 const replyItem=()=>state.parents?.T06?.page==='T21'?flowerRecord:state.familyItem
 const currentPhoto=()=>{
  if((id==='T06'||id==='T07')&&replyItem()===flowerRecord)return flowerRecord.photo
  return (state.images[state.photo]??0)%8
 }
 const photoRects={
  T02:framePhoto,T02A:framePhoto,T42:framePhoto,T04:[8,74,189,127],T05:[8,74,189,127],
  T37:[11,38,183,122],
  T06:[15,51,33,33],T07:[14,77,177,119],
  TE:[9,44,33,33],
  A09:[16,82,173,116],AR:[16,82,173,116],AS:[16,82,173,116]
 }
 function drawPhoto(){
  const source=isPhotoDetail()?'T04':board.standbySource||id
  const rect=photoRects[source]
  if(!rect)return
  const dark=source==='T42'||isDelivery(source)
  const group=board.notes.findIndex(n=>n.action==='nextPhoto')
  screen.querySelectorAll('.receivedImage,.photoPosition,.photoStep').forEach(el=>el.remove())
  const k=currentPhoto()
  if(k!==0||group!==-1||dark||isPhotoDetail()||id==='T37'){
   const picture=image(media(k+'.jpg'),photoNames[k])
   picture.className='receivedImage'+(dark?'':' light')
   locate(picture,rect)
  }
  const total=state.images.length
  const pos=(state.photo+1)+' / '+total
  if(board.standbySource)standbyHeader('女儿小敏',true)
  if(isDelivery()||id==='T42'||board.standbySource){
   if(total>1)labelBox([155,161,34,15],pos,'slideCount')
   return
  }
  if(id==='T44'||id==='T04'&&state.parents?.T04?.page==='T03'){
   state.viewedPhotos??=[]
   if(!state.viewedPhotos.includes(state.photo))state.viewedPhotos.push(state.photo)
  }
  if(state.batch&&isPhotoDetail()&&!state.batch.viewed.includes(state.photo))state.batch.viewed.push(state.photo)
  if(group===-1&&!isPhotoDetail())return
  if(!dark&&(total>1||!state.found))labelBox([158,rect[1]+rect[3]-19,34,14],pos,'photoPosition')
  if(isPhotoDetail())refreshDetail()
  else updatePageButton(group,total,dark)
  const area=screen.querySelector('.walkHit[data-area="'+board.notes.findIndex(n=>n.action==='zoom'&&n.rect[2]>100)+'"]')
  if(area&&total>1){
   let start
   area.style.touchAction='pan-y'
   area.onpointerdown=e=>{start=e.clientX;area.setPointerCapture(e.pointerId)}
   area.onpointerup=e=>{
    if(start==null)return
    const dx=e.clientX-start
    start=null
    if(Math.abs(dx)<32)return
    area.addEventListener('click',e=>e.stopImmediatePropagation(),{capture:true,once:true})
    changePhoto(dx<0?1:-1)
   }
  }
 }
 function searchLabels(){
  const {date}=state.found
  if(id==='T06'||id==='T07')labelBox([15,0,28,10],'6 月 20 日','foundDay')
  if(isPhotoDetail()){
   labelBox([34,58,41,11],date,'foundDate')
  }else if(id==='T06'){
   labelBox([51,68,117,15],date+'的照片','foundDate')
  }else if(id==='T07'){
   labelBox([40,62,117,13],date+'的照片','foundDate')
  }
 }
 function detailControls(){
  labelBox([0,202,205,117],'','detailSurface')
  labelBox(state.found?.caption&&!hasConversation()?[8,211,189,42]:[8,232,189,23],state.text,'detailCaption')
  board.notes.forEach(({action,label},i)=>{
   if(action==='zoom')return
   const el=screen.querySelector('.walkHit[data-area="'+i+'"]')
   const kind={fixPhoto:'fixPhoto',favorite:'heart',detailNext:'turn',detailPrev:'turn',TE:'chat',T37:'explain',T06:'reply',smile:'smile'}[action]||'recording'
   el.classList.add('solid','detailAction',kind)
   el.textContent=label
   if(kind==='reply'||kind==='smile'||kind==='chat'){
    const paths={
     reply:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>',
     smile:'<circle cx="12" cy="12" r="10"/><path d="M8 14q4 5 8 0M9 9v1M15 9v1"/>',
     chat:'<path d="M7 18H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-6l-6 4zM7 9h10M7 13h6"/>'
    }
    el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[kind]+'</svg>'
    el.append(label)
   }
   if(action==='TE'&&state.images.length===1)locate(el,[8,206,189,24])
  })
  refreshDetail()
 }
 function detailLabel(el,label){
  if(el.getAttribute('aria-label')===label)return
  const area=el.dataset.area
  el.setAttribute('aria-label',label)
  // Family views bind their own markers in visual order, independent of hidden actions.
  if(screen.querySelector('.ftPage[data-view="photo"]'))return
  details.querySelector('.noteItem[data-area="'+area+'"] b').textContent=label
  screen.querySelector('.pin[data-area="'+area+'"]').setAttribute('aria-label','查看说明 '+(Number(area)+1)+'，'+label)
 }
 function updateStandbyButton(el,key){
  const active=state.fixedPhoto===key
  const label=standbyPhotoLabel(active)
  el.textContent=label
  el.setAttribute('aria-pressed',String(active))
  if(el.dataset.area!=null)detailLabel(el,label)
  if(id==='T21')screen.querySelector('.standbyHint').textContent=active?'已设为待机图，待机时只显示这张':'听完留言，照片会停在这里'
 }
 function toggleStandbyPhoto(el,key){
  state.slidePaused=false
  state.fixedPhoto=state.fixedPhoto===key?undefined:key
  if(state.found&&state.fixedPhoto!=null){
   for(const saved of Object.values(state.searchOrigin.searchResults||{}))delete saved.fixedPhoto
  }
  updateStandbyButton(el,key)
  if(id!=='T21')notify(state.fixedPhoto==null?'已取消固定，恢复轮播':'已设为待机图')
 }
 function refreshDetail(){
  const heart=screen.querySelector('.detailAction.heart')
  if(!heart)return
  updateStandbyButton(screen.querySelector('.detailAction.fixPhoto'),state.photo)
  const liked=state.likes.includes(state.images[state.photo])
  heart.setAttribute('aria-pressed',String(liked))
  heart.textContent=liked?'♥ 已喜欢':'♡ 喜欢'
  detailLabel(heart,liked?'已喜欢':'喜欢')
  for(const el of screen.querySelectorAll('.detailAction.turn')){
   el.disabled=el.textContent==='上一张'?state.photo===0:state.photo===state.images.length-1
  }
  detailVoice()
 }
 function detailVoice(){
  const el=screen.querySelector('.detailAction.recording')
  if(!el)return
  const voice=state.arrivalVoice
  const playing=playback===detailFile()&&audio&&!audio.paused&&!audio.ended
  const offset=playing?audio.currentTime:voice.offset||0
  const label=playing?'暂停播放':offset?'继续听':voice.heard?'再听一遍':state.found?.caption?'听配文':'听留言'
  const seconds=state.found?.seconds||6
  const time=(playing||offset?Math.floor(offset)+' / ':'')+seconds+' 秒'
  el.textContent=(playing?'Ⅱ  ':'▶  ')+(state.found?.caption&&label!=='听配文'?'小林读配文 · ':'')+label+'　'+time
  detailLabel(el,label)
 }
 function confirmSmile(){
  stop()
  refreshDetail()
  const prompt=panel('给小敏发个笑脸？')
  prompt.card.append(node('p','','小敏会在这组照片下收到 😊'))
  prompt.option('取消',()=>{})
  prompt.option('确认发送',()=>{
   const pending=panel('即将发给小敏')
   let seconds=5
   const countdown=node('p','','5 秒后发出')
   pending.card.append(countdown)
   pending.option('撤销发送',()=>{clearInterval(sampleTimer);notify('已撤销')})
   sampleTimer=setInterval(()=>{
    if(!pending.card.isConnected){clearInterval(sampleTimer);return}
    if(--seconds){countdown.textContent=seconds+' 秒后发出';return}
    clearInterval(sampleTimer)
    state.smiles++
    state.revisiting=true
    renderStep(lane,index,state.albumVisit?id:null)
    notify('笑脸已发给小敏')
   },1000)
  })
 }
 function updatePageButton(group,total,dark){
  const el=screen.querySelector('.walkHit[data-area="'+group+'"]')
  const note=details.querySelector('.noteItem[data-area="'+group+'"]')
  const last=state.photo===total-1
  const label=total===1?'仅此一张':last?'上一张':'下一张'
  el.disabled=total===1
  el.setAttribute('aria-label',label)
  note.querySelector('b').textContent=label
  note.querySelector('.specText').textContent=total===1?'本组只有一张照片，无需翻页。':'只在本组切换。末张可往回看，也可以在主图上左右滑动。'
  screen.querySelector('.pin[data-area="'+group+'"]').setAttribute('aria-label','查看说明 '+(group+1)+'，'+label)
  if(last&&!dark)labelBox(board.notes[group].rect,label,'photoStep')
  if(dark){
   el.textContent=label
  }
 }
 function changePhoto(direction){
  const next=state.photo+direction
  if(next<0||next>=state.images.length)return notify(next<0?'已是第一张':'已是最后一张')
  if(!photoTalk.narrating)stop()
  screen.querySelector('.soundState')?.remove()
  state.photo=next
  screen.dataset.photo=next
  drawPhoto()
 }

 let tool,playback,playbackSource
 const node=(tag,cls,text)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!=null)el.textContent=text
  return el
 }
 function button(label,fn,cls){
  const b=node('button',cls,label)
  b.type='button'
  b.onclick=fn
  return b
 }
 // PRESENTER
 // FLOW_DIAGRAMS
 // DEMO_SAMPLES
 function media(key){return data.pics['frame16/'+key]||data.guide[key]}
 function image(src,alt=''){
  const el=node('img')
  el.src=src;el.alt=alt
  return el
 }
 function stop(){
  photoTalk.stop()
  clearTimeout(timer)
  clearInterval(sampleTimer)
  board?.pauseSample?.()
  if(audio){
   if(board?.sequence&&!audio.ended)sequenceButtons(false)
   if((isDelivery()||isPhotoDetail())&&playback===detailFile()&&!audio.ended)state.arrivalVoice.offset=audio.currentTime
   const story=screen.querySelector('.storyPlayer')
   if(story&&story.dataset.file===playback&&!audio.ended){
    story.dataset.offset=audio.currentTime
    story.querySelector('.storyRow button').textContent='继续'
    story.querySelector('.storyProgress').textContent=pausedTime(audio)
   }
   if(board?.messages)for(const pill of screen.querySelectorAll('.threadVoice'))pill.setMode('ready')
   audio.onended=null
   audio.pause()
   audio=null
  }
  const speaking=playback
  playback=null
  if(speaking&&window.speechSynthesis){
   speechSynthesis.cancel()
   if(typeof speaking==='object'&&speechSynthesis.paused)speechSynthesis.resume()
  }
 }
 function leave(){
  presenter.reset()
  if(!active())return
  stop()
  familyTime.clear(screen)
  pageMarkers.clear()
  screen.replaceChildren()
  walk.hidden=tabs.hidden=true
  $('#flowSteps').setAttribute('aria-label','操作步骤')
  document.body.classList.remove('walking')
  $('iframe').inert=false
  for(const link of document.querySelectorAll('#xl-switch [data-to]')){
   link.toggleAttribute('aria-current',link.dataset.to===data.product)
  }
  $('#flowActions').replaceChildren()
  $('#flowTitle').removeAttribute('data-version')
 }
 function live(target){
  leave()
  const standby=tabletFlow&&target==='待机相框'
  const homepage=!tabletFlow&&target==='基本功能第三页'
  history.replaceState(null,'','#v1.6/'+encodeURIComponent('双端联动')+(standby||homepage?'/'+encodeURIComponent(target):''))
  const f=flows.find(f=>f.name===(standby?'待机相框':'电子相框'))
  navigateFlow(f,homepage?f.nodes.findIndex(n=>n.key===target):f.nodes.length-1)
 }
 function attachLive(title){
  liveMapCode=null
  const win=$('iframe').contentWindow
  const el=win.document.getElementById('frame16')
  if(!el||!el.isConnected)return
  const links={'小林讲照片':'T37','我的照片':'TP','本机照片':'TP','分享详情':'AR','发个笑脸':'T04','选择照片':'A03','分享照片':'A04','录制留言':'A05','回一句':'T06','确认回复':'T07','相框互动':'A08','确认撤回':'A11','待机相框':'T02','时光相册':'T28','这周的故事':'T26'}
  const period=albumPeriods.findIndex(p=>p.name===title)
  if(period>=0)links[title]=reportCodes[period]
  const code=(el.classList.contains('dailyFrame')?'T35':title==='待机相框'&&!el.dataset.item?'T01':links[title])||(title==='照片聊天'?(tabletFlow?'T04':'A09'):(tabletFlow?'T09':'A02'))
  liveMapCode=code
  scenario('演示数据',()=>openSamples(code))
  if(title==='照片聊天'||title==='分享详情'){
   const peer=$('#xl-switch [data-to="'+(tabletFlow?'app':'tablet')+'"]')
   if(peer?.href){
    const url=new URL(peer.href)
    url.hash='v1.6/'+encodeURIComponent('双端联动')
    const link=node('a','action',tabletFlow?'打开家人 App 查看回复 ↗':'打开平板体验回复 ↗')
    link.href=url.href
    link.target='_blank'
    link.rel='noopener'
    details.append(link)
   }
  }
  standbyNotes(code)
  albumNotes(code,false)
  if(tabletFlow&&(title==='小林讲照片'||title==='待机相框'&&el.querySelector('.arrivalTalk')))talkNotes()
  details.append(button('查看对应设计与编号 · '+code,()=>jump(code),'action'))
  if(tabletFlow&&title===photoViews.title)scenario('从首页走查双端',()=>renderStep(0,0))
  else details.append(button('从首页走查双端',()=>{dismiss();renderStep(0,0)},'action'))
 }
 function fromHash(){
  const [,raw,n]=location.hash.split('/')
  if(raw==='family'&&familyEntry(n))return true
  if(!raw)return enter('电子相框')
  let key
  try{
   key=decodeURIComponent(raw)
   if(key==='双端联动'){live(decodeURIComponent(n||''));return true}
  }catch{return false}
  return enter(key,n)
 }
 function enter(name,n){
  const oldReview=name==='回看与新消息'
  // Old bookmarks now open the corresponding photo or feed in the standby walkthrough.
  if(oldReview||name==='回看家人照片'){
   name='待机相框'
   n=String(n||'T35').replace(/^demo-p2-\d+-/,'')
   if(!oldReview)n=({1:'T35',2:'T19',3:'T09',4:'T21'})[n]||n
   else if(['1','2'].includes(n))n=n==='1'?'T35':'T19'
  }
  if(n==='demo-review')return enter('待机相框','T19')
  if(['demo-new-audio','demo-new-photo','demo-only-voice'].includes(n))return enter('待机相框','T21')
  if(name==='首次分享与回复'&&['T10','T11'].includes(n))return loadSample('chat')
  // Sample bookmarks also contain the old step index. Resolve by board after insertions.
  if(typeof n==='string'&&/^demo-p0-\d+-/.test(n)&&!samples.has(n.slice(5))){
   const code=n.split('-').at(-1)
   const sample=pageSections.find(([scene])=>scene===sceneNames[0])?.[1].find(row=>row[3]===code)
   if(sample)return loadSample(sample[0])
  }
  if(n==='TE'||n==='demo-p0-16-TE')return enter('首次分享与回复','T08')
  if(typeof n==='string'&&/^demo-p0-\d+-(AN|AM|A08|A08D|A08G|A09|AS|TH|TF|T09)$/.test(n)){
   n=n.slice(n.lastIndexOf('-')+1)
  }
  if(typeof n==='string')n=n.replace(/^(T29|T27|T30|T31)-T1[01]$/,'$1-TE')
  if(typeof n==='string'&&n.startsWith('demo-')&&loadSample(n.slice(5)))return true
  // Retired story links open the corresponding photo or reply preview, never a recording.
  if(oldStoryLinks.includes(name)){
   const oldNumber=name==='看图聊回忆'?{9:'T02',10:'T37',11:'T15',12:'T16',13:'T17',14:'A13'}:{13:'T15',14:'T16',15:'T18',16:'T17',17:'A13'}
   n=oldNumber[n]||n
   const replacement={T02:'T02','T37-T04':'T37-T04',T15:'T37',T16:'T07',T17:'T07',T18:'T04',A13:'A09'}
   return enter('首次分享与回复',replacement[n]||'T37')
  }
  if(name==='语音看图与回复')name='语音与触控'
  if(name==='首次分享与回复'||name==='语音与触控'){
   const first=name==='首次分享与回复'
   const at=first?12:6
   if(Number(n)===at)return enter('首次分享与回复','T02')
   if(n==='T24'||!first&&n==='T37'||Number(n)===at+1)return enter('首次分享与回复','T37')
   if(Number(n)>at+1)n=Number(n)-(first?1:2)
   // Legacy numbers after the new delivery now sit one step later.
   if(first&&n>tracks[0].ids.indexOf('T02A')+1&&n<=tracks[0].ids.indexOf('T08'))n++
  }
  const feature=groups.find(group=>group.name===name)
  const choice=shortcuts[name]||[feature?.lanes[0]??tracks.findIndex((t,i)=>t.name===name||sceneNames[i]===name),0]
  if(choice[0]<0)return false
  // An earlier review link pointed to the records tab before opening the album.
  if(name==='时光相册'&&n==='3')return enter('分享记录')
  const {ids,offset}=tracks[choice[0]]
  if(ids.includes('T25')&&/^T0[4-8]-june(14|20)$/.test(n)){
   const [step,key]=n.split('-')
   startTrack(choice[0],ids.indexOf('T25'))
   chooseKite(key,false,step)
   return true
  }
  if(ids.includes('T31')&&typeof n==='string'){
   // Open retired winter and recording links on the annual memory.
   n=n.replace(/^demo-p6-\d+-(T32|T33|T36)$/,'$1')
   if(['T32','T33','T36','12','13','14','demo-source','demo-excluded'].includes(n))n='T31'
  }
  if(name==='时光相册'&&typeof n==='string'){
   const [origin,page]=n.split('-')
   if(origin==='T27'&&page==='T26'){
    startTrack(choice[0],ids.indexOf('T27'))
    if(id==='T27')jump('T26')
    return true
   }
   const root=albumRoot[origin]
   if(root&&albumPages.includes(page)){
    startTrack(choice[0],ids.indexOf(origin))
    if(id!==origin)return true
    openAlbumShare(root)
    if(page!==root)visitPage(page)
    return true
   }
  }
  if(typeof n==='string'&&n.endsWith('-TE')&&ids.includes(n.slice(0,-3))){
   const origin=n.slice(0,-3)
   if(entries.TE.includes(origin)){
    startTrack(choice[0],ids.indexOf(origin),null,{hasReply:true})
    jump('TE')
    return true
   }
  }
  if(choice[0]===0&&isFamilyChat(n)){
   startTrack(0,ids.indexOf('A08'),n)
   return true
  }
  if(choice[0]===0&&n==='T37-T04'){
   startTrack(0,tracks[0].ids.indexOf('T04'))
   jump('T37')
   return true
  }
  // Bookmarks use the original numbering. Keep retired interruptions on the photo.
  if(oldReview){
   const oldStep=String(n).replace(/^demo-p2-\d+-/,'')
   if(['3','TR'].includes(oldStep))n='T19'
   if(['4','5','6','7','8','9','11','T21','T22','T23','T39','T40','T41','T43'].includes(oldStep))n='T21'
   if(['10','T42'].includes(oldStep))return enter('首次分享与回复','T42')
   if(['12','T44'].includes(oldStep))return enter('待机相框','T44')
   if(['13','T09'].includes(oldStep))n='T09'
  }
  if(Object.hasOwn(detailParent,n)){
   const parent=detailParent[n]
   const l=ids.includes(parent)?choice[0]:1
   const index=tracks[l].ids.indexOf(parent)
   startTrack(l,index,n,{onlyLiked:n==='T21',parents:{[n]:{lane:l,index,page:parent}}})
   return true
  }
  if(choice[0]===0&&n==='T42'){
   startTrack(0,ids.indexOf('T02'),'T42')
   return true
  }
  if(ids===standbyTrack.ids&&/^TR-(T02|T20|T35)$/.test(n))n=n.slice(3)
  if(ids===standbyTrack.ids&&n==='T02-many'){
   startTrack(1,ids.indexOf('T02'),null,{batch:{viewed:[],others:[false,false]},firstOnly:false})
   return true
  }
  if(ids===standbyTrack.ids){
   // Older links numbered the retired theme picker as step 5.
   if(n==='T38'||n==='demo-theme'||n==='demo-p1-4-T38'||n==='5')n='T35'
   if(n==='T35-first'||n==='T38-first'){
    startTrack(1,ids.indexOf('T35'),null,{firstOnly:true})
    return true
   }
   if(Number(n)>5)n=Number(n)-1
  }
  if(name==='主动关怀'&&n?.includes('-')){
   const [page,sample,reply,decision,round,off,frequency]=n.split('-')
   const example=sample==='kite'?'original':sample
   if(ids.includes(page)&&Object.hasOwn(careExamples,example)){
    const care={example,off:off==='off',fortnight:example==='weekly'&&frequency==='biweekly'}
    if(['yes','later','stop','no','silent','skip','less'].includes(reply))care.reply=reply
    if(['keep','confirm','quiet'].includes(decision))care.decision=decision
    if(example==='weekly'||example==='steps')care.round=Math.min(example==='steps'?1:50,Number(round)>>>0)
    state={...draft(),settings:state.settings,care}
    renderStep(choice[0],ids.indexOf(page))
    return true
   }
  }
  const step=ids.includes(n)?ids.indexOf(n):Number(n)-1-offset
  startTrack(choice[0],ids[step]?step:choice[1])
  return true
 }
 function menu(featureButtons,query){
  const exactScene=sceneNames.findIndex((label,i)=>label===query||tracks[i].name===query)
  for(const group of groups){
   const {name,summary,lanes}=group
   if(exactScene>=0&&!lanes.includes(exactScene))continue
   let target=lanes[0],step=0,caption=summary
   const byName=('电子相框 v1.6 '+name).includes(query)
   if(!byName){
    const match=lanes.find(l=>[tracks[l].name,sceneNames[l]].some(label=>label.includes(query)))
    if(match!==undefined){
     target=match
     caption=sceneNames[target]
    }else{
     const laneMatch=lanes.find(l=>{
      step=tracks[l].ids.findIndex((code,i)=>{
       const page=stepBoard(l,i)
       return [code,page.title,page.instruction,...page.notes.map(n=>n.label)].join(' ').toLowerCase().includes(query)
      })
      return step>=0
     })
     if(laneMatch!==undefined){
      target=laneMatch
      caption=sceneNames[target]+' · '+stepBoard(target,step).title
     }else if(summary.includes(query)){
      step=0
     }else continue
    }
   }
   const selected=active()&&lanes.includes(lane)
   if(selected&&byName&&lanes.length>1)caption='当前场景 · '+sceneNames[lane]
   const b=button(name,()=>{
    if(selected&&byName)return hideMenu()
    startTrack(target,step)
   })
   tagVersion(b,{name})
   b.append(node('span','featureSummary',caption))
   b.title=lanes.map(l=>sceneNames[l]).join(' / ')
   if(selected)b.setAttribute('aria-current','true')
   featureButtons.set(name,b)
  }
 }
 // A new scenario has its own example share. In-device navigation keeps the actual selection.
 function startTrack(l,i=0,side,preset={}){
  if(state.found)stop()
  state={...draft(),settings:state.sample?{}:state.settings,firstOnly:(l===1&&['T01','T02','T20'].includes(tracks[l].ids[i]))||(l===0&&['T04','T05'].includes(tracks[l].ids[i])),early:l===0||l===3,
   libraryMode:preset.empty?'empty':preset.firstOnly?'first':'all',...preset}
  if(l===0&&!preset.empty&&!preset.hasReply)prepareFirstStep(i)
  renderStep(l,i,side)
 }
 // Remember only forward paths. Cancel and return actions must not become parents.
 const entries={
  A11:['AR'],T04:['T02','T02A','T42','T03','T35','T09','TE','T19','T20','T25','T27','T28','T29','T44'],
  T05:['T04'],T06:['T04','T05','TE','T19','T20','T21','T37','T44'],TE:['T04','T05','T09','T19','T20','T29','T44'],T12:['T09','T28','T25'],
  T19:['T35'],T20:['T02','T35','T09','T28'],T13:['T09','T28'],T21:['T09','T35'],T26:['T13','T27'],T27:['T13'],T28:['T09'],
  T29:['T28'],T30:['T28'],T31:['T28'],T37:['T04','T05','T02','T02A','T42']
 }
 // A memory points to a particular delivered group. Never borrow a draft,
 // a different group's audio flags, or its back stack from the sharing demo.
 function limitedAlbum(){
  return state.empty||state.firstOnly&&state.libraryMode==='first'||state.settings?.['家人分享与聊天']===false
 }
 function albumUnavailable(code){
  return limitedAlbum()&&['T13','T26','T27','T29','A15','T30','T31'].includes(code)
 }
 const albumRoot={T29:'TE',T27:'T04'}
 const albumPages=['T04','T05','T37','T06','T07','T08','TE']
 function openAlbumShare(target){
  stop()
  const previous=state
  state={...draft(),settings:previous.settings,images:[0,1],followUp:true,text:'妈，您教我们做的风筝飞起来了！',
   ...previous.kiteShare,albumVisit:{previous,path:[]}}
  visitPage(target)
 }
 function visitPage(target){
  const path=state.albumVisit.path
  // After sending, Back must not reopen a discarded preview or a live mic.
  if(target==='T08')while(['T06','T07'].includes(path.at(-1)))path.pop()
  const at=path.indexOf(target)
  if(at>=0)path.length=at+1
  else path.push(target)
  renderStep(lane,index,target)
 }
 function exitShare(visit=state.albumVisit){
  stop()
  const {arrivalVoice,likes,fixedPhoto,smiles,hasReply,replies,early,familyItem}=state
  state=visit.previous
  if(familyItem?.share!=null){
   const share=familyItem.share
   const selected=new Set(state.likedShares)
   if(likes.length)selected.add(share)
   else selected.delete(share)
   state.likedShares=[...selected]
  }
  if(visit.fixedKey){
   if(fixedPhoto===0)state.fixedPhoto=visit.fixedKey
   else if(state.fixedPhoto===visit.fixedKey)delete state.fixedPhoto
  }
  if(visit.identity){
   state.familyRecords[visit.identity]={arrivalVoice,likes,fixedPhoto,smiles,hasReply,replies,early}
   return
  }
  state.kiteShare={arrivalVoice,likes,fixedPhoto,smiles,hasReply,replies,early}
 }
 function backInShare(){
  const path=state.albumVisit.path
  path.pop()
  state.revisiting=true
  renderStep(lane,index,path.at(-1))
 }
 function jump(target){
  // Back and cancel must restore the photo, never replay its success toast.
  const source=id==='T08'?'T04':id
  const sourceIndex=id==='T08'?tracks[lane].ids.indexOf('T04'):index
  if(state.found){
   if(target==='T37'||target==='TE')return renderStep(lane,sourceIndex,target)
   if(target==='T04'&&['TE','T37'].includes(id))return renderStep(lane,tracks[lane].ids.indexOf('T04'))
  }
  if(state.albumVisit&&albumPages.includes(target))return visitPage(target)
  const previous=state.parents?.[source]
  // Opening the same photo from its chat (or vice versa) unwinds the visit.
  // Do not let the two pages become each other's Back target.
  if(previous&&['T04','TE'].includes(source)&&tracks[previous.lane].ids[previous.index]===target){
   delete state.parents[source]
   state.revisiting=true
   return renderStep(previous.lane,previous.index)
  }
  if(albumRoot[id]===target)return openAlbumShare(target)
  // The thread is a child of the selected share, never a separate walkthrough step.
  if((target==='TE'||Object.hasOwn(detailParent,target))&&active()){
   state.parents??={}
   state.parents[target]={lane,index:sourceIndex,page:source}
   return renderStep(lane,sourceIndex,target)
  }
  if(target==='T42')return renderStep(0,tracks[0].ids.indexOf('T02'),'T42')
  if(target==='TP')return active()?renderStep(lane,index,'TP'):renderStep(0,tracks[0].ids.indexOf('TH'),'TP')
  const same=active()?tracks[lane].ids.indexOf(target):-1
  const l=same<0?tracks.findIndex(t=>t.ids.includes(target)):lane
  if(l<0)return
  if(active()&&entries[target]?.includes(source)){
   state.parents??={}
   state.parents[target]={lane,index:sourceIndex,page:source}
  }
  renderStep(l,tracks[l].ids.indexOf(target))
 }
 function visibleSteps(){
  const {ids}=tracks[lane]
  if(lane===albumLane&&limitedAlbum())return ids.slice(0,1)
  if(careBoards[id]&&carePlan().type==='none'&&!state.care.off)return ids.slice(0,2)
  return ids
 }
 // Replaying an earlier demo step restores its pre-send state. In-device Back keeps sent messages.
 function resetReplies(){
  state.hasReply=false
  delete state.replies
  state.followUp=false
  state.smiles=0
  state.threads.A09={}
  delete state.replyPhoto
  delete state.sentMessage
  delete state.voiceFollowUp
 }
 // Only the demo stepper and direct demo links simulate prior deliveries.
 function prepareFirstStep(i){
  const ids=tracks[0].ids
  if(i<ids.indexOf('T08')){
   state.early=true
   resetReplies()
   return
  }
  if(i<ids.indexOf('AS')&&state.replies?.at(-1)?.who==='小敏')delete state.replies
  state.hasReply=true
  state.early=false
  state.readShares.first=true
  state.followUp=i>=ids.indexOf('AS')
  state.threads.A09.seen=i>=ids.indexOf('A09')
  state.threads.A09.sent=state.followUp
  if(!state.followUp){
   delete state.sentMessage
   delete state.voiceFollowUp
  }
 }
 function selectWalkStep(i){
  if(lane===0&&!state.albumVisit){
   if(state.noAudio&&tracks[0].ids[i]==='T05')return notify('这组照片没有录音留言')
   prepareFirstStep(i)
  }
  renderStep(lane,i)
 }
 function move(dir){
  if(state.found&&['T37','TE'].includes(id))return jump('T04')
  if(state.albumVisit){
   if(dir>0)return renderStep(lane,index)
   return id==='T06'||id==='T07'?returnFromReply():backInShare()
  }
  if(detailParent[id])return renderStep(lane,index)
  if(id==='TE')return screen.querySelector('.walkBack').click()
  if(isFamilyChat(id))return renderStep(lane,index)
  if(dir>0&&lane===0&&id==='T42')return jump('T04')
  if(dir>0&&id==='T02A')return openDelivery()
  if(dir>0&&lane===0&&(id==='T05'||id==='T04'&&state.noAudio))return jump('T37')
  if(dir<0&&id==='T37'&&state.noAudio&&lane===0)return jump('T04')
  if(dir>0&&index===visibleSteps().length-1){
   const next=laneOrder[laneOrder.indexOf(lane)+1]
   if(next===undefined)state=draft()
   return startTrack(next??0)
  }
  if(index+dir>=0)selectWalkStep(index+dir)
 }
 function locate(el,[x,y,w,h]){
  Object.assign(el.style,{left:x/2.05+'%',top:y/grid*100+'%',width:w/2.05+'%',height:h/grid*100+'%'})
  screen.append(el)
  return el
 }
 function labelBox(rect,text,cls=''){
  return locate(node('div','patch '+cls,text),rect)
 }
 let noticeTimer
 function notify(text){
  const el=$('#walkStatus')
  el.textContent=text
  el.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>el.hidden=true,2200)
 }
 function standbyNotes(code){
  if(code==='T02A')code='T02'
  if(!['T01','T02','T35','T42'].includes(code))return
  const box=node('section','albumRules')
  box.append(node('b','','同一个待机相框，怎样切换？'))
  for(const [key,title,rule] of [
   ['T01','没有可用照片','还未收到家人照片，或最后一组已撤回时，待机屏只显示内置风景。身份未确认时不展示私人照片。'],
   ['T02','新照片到达','每条分享只预览首图和昵称，有配文或录音时才显示对应内容。点照片看整组，点空白处返回主页。空闲约 15 秒后恢复日常轮播。'],
   ['switch','切换分享','一条分享即使含多张照片，也不显示序号和切换圆点。收到多条时按分享条数计数。左右滑动或点圆点，首图、昵称、文字和录音一起切换。'],
   ['pending','多组待看','按分享分组显示家人、时间、待看张数和未听状态。点开一组从首张未看照片开始。看图与听语音分别记录，其他组保持不变。'],
   ['T35','已有家人照片','多张照片按设置轮播。回看、听留言、临时停留或固定照片时，新图不打断。只有一张就停留。点「停在这张」只停本次，想下次待机也看这张，可在详情选「设为待机图」。']
  ]){
   const row=node('p')
   const current=key===code||key==='T02'&&code==='T42'
   if(current)row.className='currentStandby'
   row.append(node('strong','',title),rule)
   box.append(row)
  }
  box.append(node('p','','照片被撤回后，优先看剩余照片。最后一组失效才回到内置风景。'))
  if(active()&&['T02','T42'].includes(code)&&tracks[lane]!==standbyTrack){
   box.append(node('p','','当前演示保留收图画面。要体验自动切换，请选择「待机相框 → 收图与轮播」。'))
  }
  details.append(box)
 }
 function albumNotes(code,walkthrough){
  const period=albumPeriods[reportCodes.indexOf(code==='T26'?'T13':code)]
  if(!period&&code!=='T28')return
  const box=node('section','albumRules')
  box.append(node('b','',period?period.name+'怎么生成':'分享记录如何变成回顾'))
  const line=(el,label,text)=>{
   const row=node('p')
   row.append(node('strong','',label),document.createTextNode(text))
   el.append(row)
  }
  line(box,'为谁整理','每位老人有自己的相册。按记忆范围使用获准的照片、配文、录音和对应聊天，无需先回复或点喜欢。')
  if(!period){
   line(box,'卡片内容','左侧显示封面，右侧显示回忆类型和所属日期。下方一行与详情页共用标题。只有一组时可直接查看原组，标题沿用照片名称。')
   line(box,'待整理','已有可用分享，但月、季或年还没有完成的回忆时，只显示类型和「待整理」。点卡片可查看整理时间。已有往期回忆时继续显示最近一期。')
   line(box,'没有可用分享','未收到照片时显示「还没有照片」。关闭家人分享后显示「未使用家人分享」，已收到的照片仍可在分享记录里查看。')
  }
  line(box,'回忆标题','周、月、季、年共用同一规则。建议 6–12 个字，含标点，居中显示一行。超过 12 字时显示前 11 字和省略号。')
  line(box,'切换照片','左右滑动或点箭头，主图、叠放顺序、页码和出处同步更新，正文中对应的段落变蓝。首尾循环，只有一张时隐藏箭头。')
  line(box,'阅读与讲述','切图定位对应段落，同段照片共用高亮。手动切图不中断朗读，下一幕自动跟随讲述。查看原图或打开照片列表时暂停，返回保留照片与阅读位置。听完恢复「小林讲讲」。')
  line(box,'内容变化','无可用照片时不生成故事。分享失效后重新选图并更新页码、正文和出处。各期分别保留进度。')
  if(period){
   line(box,'时间',period.rule)
   line(box,'选材',period.pick)
  }else{
   line(box,'时间','本周随收随看。每月 1 日整理上月，每季首日整理上季，元旦整理上一年。没有有效分享的时段会跳过。')
   line(box,'关系','四种回顾分别从原始分享取材。同一张照片能出现在多期回顾里。跨月的一周，按每组照片的收图日期分别归月。')
  }
  const extra=node('details')
  extra.append(node('summary','',period?'本期示例与实现规则':'归档、更新与权限规则'))
  if(period)line(extra,'举例',period.example)
  line(extra,'同时送达','按当前设备和老人汇总。每个分享编号只收一次。不同编号即使同一秒送达也分别保留，不推断谁先谁后。')
  line(extra,'归期','按平板当地首次收图时间归档。旧照归入收到的那一期。零点算新一期，后续回复跟随原组。')
  line(extra,'选片','按账号区分家人，优先照顾已入选组数较少的人。组数相同时，有喜欢、语音、本人回复各加一分。同分先选较早收到的，时间也相同就按分享编号选。组内优先选您喜欢的照片。')
  if(period)line(extra,'双端选片',[
   '整周最多选六组，同一天也能入选多组。其余仍可在「本周分享」里查看。',
   '整月最多选六组。没有可靠后续就按日期并排展示，保留全部原组。',
   '先从每个有照片的月份各选一组，再补到最多六组。',
   '按春夏秋冬依次选，每季一组。播放时按收图日期排列。'
  ][code==='T26'?0:reportCodes.indexOf(code)])
  if(code==='T29')line(extra,'同一件事','如果小刚也发来一张照片，明确写着「妈，这是周六您和小敏在公园放风筝时的背影」，可与小敏的合照放在同一幕。两张图各回各的原组，分别标明谁发来的。')
  line(extra,'讲述提示词','以「您」称呼老人，讲清哪位家人分享了什么、您说了什么。只引用对应原组。多位家人明确说的是同一件事，可以合讲并分别署名。如果只有时间相同或画面相似，分开讲。不猜谁在场，不把邀约写成已成行。')
  line(extra,'来源与更新','每幕保留分享人、原组、照片和留言编号。撤回、排除或失去授权后停用相关片段，重新选片。若合照撤回，只保留有依据的约定。')
  line(extra,'可见范围','回顾仅本人可见。个人记忆默认关闭，需本人明确选入。家人只能看自己参与的原组。')
  line(extra,'原型',walkthrough?'走查使用预设照片与录音。双端联动按本机收图记录选片，可验证多人归档与撤回。':'打开时按本机记录选片，朗读分享人和对应配文。没有接入语义分析与后台定时任务。')
  box.append(extra)
  details.append(box)
 }
 function talkNotes(){
  const box=node('section','albumRules talkRules')
  box.append(node('b','','什么时候朗读'))
  for(const [title,rule] of [
   ['小林先问','待机收到新照片，等 5 秒合并报信。空闲时只问一次「小敏发来新照片了，要我讲讲这张吗？」'],
   ['原地播放','播放按钮可暂停或继续。切换照片不中断本次讲述，也不会自动开始讲下一张。'],
   ['答应才讲','说或点「好呀」就开始。说「说说这张照片」、点「让小林讲讲这张照片」或「小林讲讲」，直接讲，不再确认。'],
   ['不想听','选「先不听」或问完 8 秒没回应，收起邀请。同一批不再问，想听时仍可点播。'],
   ['回复家人','点「回复」或说「帮我回一句」，停止讲解并给原分享人录语音。试听或重录后，点按发送才通知对方。取消会丢弃录音。'],
   ['朗读顺序','先讲画面，再转述留言，最后顺着照片聊一句。没留言就跳过。同一张重听不重复提问，家人原声需另行点播。']
  ]){
   const row=node('p')
   row.append(node('strong','',title),rule)
   box.append(row)
  }
  const more=node('details')
  more.append(node('summary','','讲解如何生成 · 查看开发提示词'),
   node('p','','设备决定是否开口。仅在新消息提醒开启、本人在旁且空闲时合并邀请。静音、免打扰、通话或正在播放时不问，事后不补问。直接预览、刷新和返回保持安静。'),
   node('p','','同一老人、分享组、照片序号绑定一次应答。只在邀请有效时接受「好呀」。切图继续讲原照片，讲完后再点播放才讲当前照片。切换用户、撤回、离开或说「停一下」立即取消，丢弃迟到的回答和朗读回调。'),
   node('p','talkPrompt',photoTalk.prompt),
   node('p','','原型以当前示例图、配文和语音转写生成讲解，默认本人在旁且空闲。点按钮模拟语音应答，使用浏览器朗读。未授权出声时可点播。选择回复时才开始模拟录音，点按发送后才会出现在原照片的聊天里。'))
  box.append(more)
  details.append(box)
 }
 function drawNotes(){
  const [w,h]=app?[750,1624]:[800,1280]
  details.replaceChildren(node('div','walkMeta',id+'　·　'+w+' × '+h+' px'),node('strong','',board.title),node('p','walkIntro',board.instruction))
  if(careBoards[id])careNotes()
  standbyNotes(id)
  albumNotes(id,true)
  if(hasPhotoTalk())talkNotes()
  const rows=board.notes.map(({rect,label,rule,action},i)=>{
   const hit=button('',()=>{if(action)perform(action,i)},'walkHit')
   if(rect)locate(hit,rect)
   else screen.append(hit) // CSS positions the homepage picker and scrollable rows.
   hit.dataset.area=i
   hit.setAttribute('aria-label',label)
   if(!action){
    hit.disabled=true
    hit.classList.add('annotationOnly')
   }
   return {anchor:hit,label,rule}
  })
  if(id!=='T26')pageMarkers.bind(screen,rows,true)
  drawPath()
  $('#notes').scrollTop=0
 }
 function returnLabel(){
  const from=tracks[lane].ids[index]
  if(from==='T19')return '返回当前照片'
  if(isDelivery(from)||from==='T35')return '返回待机相框'
  const period=reportCodes.indexOf(from==='T26'?'T13':from)
  if(from==='T27')return '返回'+albumStories[0].photosLabel
  if(state.albumVisit?.previous.familyList)return '返回'+albumStories[state.albumVisit.previous.familyList.i].photosLabel
  return period<0?'返回分享记录':'返回'+albumPeriods[period].name
 }
 function drawPath(route=board.path||pagePath()){
  const [entry,...actions]=route
  if(state.albumVisit)actions.push('左上角返回 → '+returnLabel().replace(/^返回/,''))
  const path=node('div','walkPath')
  path.setAttribute('aria-label','页面路径')
  path.append(node('b','','入口'),node('span','',entry),node('b','','去向'))
  const list=node('div')
  for(const action of actions)list.append(node('span','',action))
  path.append(list)
  details.append(path)
 }
 function center(row){
  const item=row.querySelector('[aria-current]')
  if(item)row.scrollLeft=item.offsetLeft-(row.clientWidth-item.clientWidth)/2
 }
 // Keep the active scene and step in view when the preview changes width.
 const navObserver=new ResizeObserver(entries=>{
  if(active())for(const {target} of entries)center(target)
 })
 navObserver.observe(tabs)
 navObserver.observe($('#flowSteps'))
 function drawBottom(){
  const ids=visibleSteps()
  const {name,lanes}=groupFor(lane)
  tabs.replaceChildren(...lanes.map(i=>{
   const b=button(sceneNames[i],()=>{if(i!==lane)startTrack(i)})
   b.setAttribute('aria-controls','flowSteps')
   if(lane===i)b.setAttribute('aria-current','true')
   return b
  }))
  center(tabs)
  const title=$('#flowTitle')
  title.textContent=name
  tagVersion(title,{name})
  $('#flowCount').textContent=(index+1)+' / '+ids.length
  $('#flowBar').max=ids.length
  $('#flowBar').value=index+1
  $('#flowPrev').disabled=index===0
  $('#flowNext').disabled=false
  const nextLane=laneOrder[laneOrder.indexOf(lane)+1]
  $('#flowNext').textContent=state.found&&['T37','TE'].includes(id)?'回到照片':state.albumVisit?returnLabel():id==='TE'||detailParent[id]?'返回上一步':isFamilyChat(id)?'返回列表':
   index<ids.length-1?'下一步':
   nextLane===undefined?'从头体验':lanes.includes(nextLane)?'下一场景':'下一功能'
  $('#flowNext').classList.toggle('changeTarget',$('#flowNext').textContent!=='下一步')
  const steps=$('#flowSteps')
  steps.setAttribute('aria-label',sceneNames[lane]+'的操作步骤')
  steps.replaceChildren(...ids.map((key,i)=>{
   const current=i===index&&!state.albumVisit&&id!=='TE'&&!detailParent[id]
   const page=current?board:stepBoard(lane,i)
   const b=button('',()=>id==='T02A'&&key==='T04'?openDelivery():selectWalkStep(i),i<index?'past':'')
   b.append(node('i','',i+1),node('span',key[0]==='A'?'family':'elder',key[0]==='A'?'App':'平板'),node('span','stepLabel',page.title))
   if(albumUnavailable(key)||state.noAudio&&key==='T05')b.disabled=true
   b.title=(current?id:key)+' · '+page.instruction
   if(i===index)b.setAttribute('aria-current','step')
   return b
  }))
  center(steps)
  $('#flowActions').replaceChildren()
  $('#flowHint').hidden=false
  $('#flowHint').textContent=board.instruction
  $('#flowFooter').scrollLeft=0
  $('#flowActions').scrollLeft=0
  $('#flowHint').scrollTo(0,0)
  requestAnimationFrame(()=>{if(active()){center(steps);center(tabs)}})
 }
 function renderStep(l,i,side=null){
  if(!tracks[l]?.ids[i])return
  const target=side||tracks[l].ids[i]
  familyTime.clear(screen)
  const returningToList=state.albumVisit&&!side
  if(returningToList)exitShare()
  if(target==='T21'&&id==='T09'&&lane===l){
   state.parents??={}
   state.parents.T21={lane,index,page:id}
  }
  if(state.standbyVisit&&!['T19','T06','T07'].includes(target))exitShare(state.standbyVisit)
  if(!side&&target!==id&&!returningToList)delete state.familyList
  if(id==='T25'&&!state.found&&!state.albumVisit&&l===lane&&['T04','T05','T06','T07','T08'].includes(target)){
   return chooseKite(state.lastResult||'june14',false,target)
  }
  if(state.found&&(l!==lane||!['T04','T05','T06','T07','T08','TE','T37'].includes(target)))leaveKite()
  prepareLibrary(target)
  if(albumUnavailable(target))return renderStep(l,tracks[l].ids.indexOf('T28'))
  if(target!=='T26')delete state.parents?.T26
  if(state.noAudio&&tracks[l].ids[i]==='T05')return renderStep(l,i+(i<index?-1:1))
  if(!active()){
   const win=$('iframe').contentWindow
   win.PhotoFrame?.stop()
   $('iframe').inert=true
  }
  stop()
  hideMenu();dismiss()
  lane=l;index=i;id=side||tracks[l].ids[i]
  if(careBoards[id]){
   state.care??={example:'original'}
   if(index>1&&carePlan().type==='none'&&!state.care.off){index=1;id='T46'}
   if(!state.care.off){
    if(index<2||index===2&&['no','silent','skip'].includes(state.care.reply))delete state.care.reply
    if(index<3)delete state.care.decision
   }
  }
  if(isFamilyChat(id))state.threads[id].seen=true
  if(id==='A09'||id==='AS'){
   state.threads.A09.seen=true
   if(state.replyPhoto!=null)state.photo=state.replyPhoto
  }
  if(id==='A04'&&state.images[0]>1&&!state.text)state.typed=true
  if(id==='A09'&&motherPhoto()>1&&state.message===followUpText&&!state.threads.A09.sent)state.message=''
  if(!['A01','AB2','AB3','A02','A03'].includes(id)&&!state.images.length)state.images=[0,1]
  if(id==='T01'){delete state.batch;delete state.arrivalPreview;delete state.familySlide;delete state.showArrival}
  if(id==='T08'){
   state.replyPhoto=state.photo
   delete state.parents?.T06
  }
  if(id==='T08'||id==='TE'){state.early=false;state.hasReply=true}
  app=id[0]==='A';grid=app?444:328
  if(id==='T35'&&state.empty){
   // Skipping ahead from the empty sample loads the existing-family example.
   state.firstOnly=false
   state.empty=false
  }
  if(['T01','T02','T02A','TH','T42'].includes(id))state.slidePaused=false
  if(id==='T01'){
   if(lane===4)state.afterRecall=true
   state.empty=true
   state.readShares={}
   state.firstOnly=true
   state.likes=[]
   state.likedShares=[]
   state.feedOffset=0
   state.onlyLiked=false
   state.fixedPhoto=state.themePhoto=undefined
   state.arrivalVoice={}
   state.parents={}
   state.deferred=false
   state.noAudio=false
   resetReplies()
   delete state.kiteShare
  }
  if(id==='T37'&&!state.parents?.T37&&!state.found&&!state.albumVisit)state.firstOnly=true
  if(isDelivery()){
   if(l===0&&id==='T02'&&!state.batch)state.familySlide=0
   state.firstOnly=true
   delete state.parents?.T37
  }
  if(['T02','T02A','T03','T20','T42','T35','T44'].includes(id))state.empty=false
  if(id==='T01')delete state.voiceFollowUp
  if(['T03','T21','T44'].includes(id)){
   state.firstOnly=false
   state.libraryMode='all'
   state.afterRecall=false
  }
  if(id==='T42'){
   state.firstOnly=true
   state.noAudio=true
   if(!state.directPhoto)state.text=''
  }
  if(['T02','T02A','T03','T21','T44'].includes(id))state.noAudio=false
  if(id==='T03'){
   state.deferred=true
   state.onlyLiked=false
   if(!state.revisiting){
    resetReplies()
    state.images=[...firstShare.images]
    state.photo=0
    state.text=firstShare.text
    delete state.readShares.first
    state.viewedPhotos=[]
    state.arrivalVoice={}
   }
  }
  if(id==='T44'){
   state.deferred=true
   const unseen=state.images.findIndex((_,i)=>!state.viewedPhotos?.includes(i))
   if(!state.revisiting)state.photo=Math.max(0,unseen)
   state.text||=firstShare.text
   state.early=true
  }
  if(id==='AS'){
   state.followUp=state.hasReply=true
   state.early=false
   state.sentMessage=state.voiceFollowUp?followUpText:state.message.trim()||followUpText
   if(state.replies?.at(-1)?.who==='我')state.replies.push(appReply('刚刚'))
   state.threads.A09.sent=true
  }
  if(isDelivery()||id==='T20')state.early=!state.hasReply
  if(id==='T19'&&!state.standbyVisit){
   if(!state.revisiting){
    state.reviewKey=state.standbyKey??4
    if(state.reviewKey===0)state.photo=Number.isInteger(state.fixedPhoto)?state.fixedPhoto:0
   }
   if(state.reviewKey)enterFamilyRecord(standbyRecord(state.reviewKey),null,true)
   else{
    state.noAudio=false
    state.followUp=true
    state.early=false
   }
  }
  if(id==='T09')state.early=false
  if(['A06','A07','AR','A10','T02','T02A','T04','T05','T08','T37','T20','T19','A09'].includes(id)&&!state.noAudio&&!state.text&&!state.typed)state.text='妈，您教我们做的风筝飞起来了！'
  if(state.batch&&(isDelivery()||id==='T42'))state.firstOnly=false
  board=withInbox(stepBoard(l,i,id))
  if(firstFrame()){
   const standby=tracks[lane]===standbyTrack
   const action=standby?'查看新分享':'模拟收到新分享'
   board={...board,title:standby?board.title:'待机相框',
    instruction:standby?'左右滑动或点圆点切换照片，轻触屏幕返回主页。走查时选「'+action+'」查看照片和留言。':board.instruction,
    path:[standby?'收到新照片 → 待机轮播':'首次分享与回复 → 待机相框','轻触屏幕 → 返回主页',standby?action+' → 查看照片和留言':'下一步 → 收到新分享 → 点照片进入详情']}
  }
  walk.hidden=tabs.hidden=false
  document.body.classList.add('walking')
  const role=fullMode?data.product:app?'app':'tablet'
  for(const link of document.querySelectorAll('#xl-switch [data-to]')){
   link.toggleAttribute('aria-current',link.dataset.to===role)
  }
  const title=id==='T45'?'妈妈和小敏':app?'小敏 · 家人 App':'妈妈 · 小林平板'
  $('#walkHead').replaceChildren(node('strong','',id==='T45'?'情境示例':'跨端演示'),node('b','',title),node('span','',id+'　'+board.title))
  screen.className=app?'phone':'pad'
  screen.dataset.board=id
  screen.classList.toggle('standbyNarration',!!board.standbySource)
  screen.classList.toggle('standbyFrame',['T01','T02','T02A','T35','T42'].includes(id)||!!board.standbySource)
  if(state.photo>=state.images.length||(!state.revisiting&&['A03','A04','A06','A07','T02','T02A','T42'].includes(id)))state.photo=0
  screen.dataset.photo=state.photo
  screen.onpointerdown=screen.onpointerup=screen.onpointercancel=null
  screen.replaceChildren(image(data.guide[boardKey(board.standbySource||id)],id+' '+board.title))
  const art=screen.firstElementChild
  art.className='boardArt'
  if(!art.complete){
   screen.classList.add('loading')
   art.onload=()=>{if(art.isConnected)screen.classList.remove('loading')}
   art.onerror=()=>{if(art.isConnected){screen.classList.remove('loading');notify('照片暂时无法显示，请稍后重试')}}
  }
  for(const next of tracks[l].ids.slice(i+1,i+4)){
   if(!cache.has(next))cache.set(next,image(data.guide[boardKey(next)]))
  }
  const status=node('div','walkStatus')
  status.id='walkStatus';status.hidden=true;status.setAttribute('role','status')
  screen.append(status)
  const tools=$('#walkTools')
  tool=(label,fn)=>tools.append(button(label,fn))
  tools.replaceChildren()
  tool('演示数据',()=>openSamples(id))
  tools.firstElementChild.className='samplePicker'
  tools.firstElementChild.setAttribute('aria-haspopup','dialog')
  tool('重置本场景',()=>startTrack(lane))
  tool('双端联动',live)
  drawBottom()
  if(id==='T09'&&state.empty)scenario('收到新照片',()=>jump('T03'))
  if(hasPhotoTalk())scenario(standbyTalk.label,requestTalk)
  if(id==='T37')scenario('说「帮我回一句」',()=>jump('T06'))
  if(!state.batch&&['T01','T02','T02A','T35','T42'].includes(id)){
   scenario('模拟多组待看',()=>{
    const batch={viewed:[],others:[false,false]}
    if(id==='T01')return startTrack(1,standbyTrack.ids.indexOf('T02'),null,{batch,firstOnly:false})
    state.batch=batch
    delete state.arrivalPreview
    state.familySlide=0
    state.firstOnly=false
    state.libraryMode='all'
    renderStep(lane,index)
   })
  }
  if(id==='T01'){
   scenario('收到新照片',()=>startTrack(1,standbyTrack.ids.indexOf('T02')))
   scenario('已有家人照片',()=>startTrack(1,standbyTrack.ids.indexOf('T35')))
  }
  if(id==='TH'||id==='TF')scenario('收到新照片',()=>jump('T03'))
  if(id==='T03')scenario('听新语音',()=>sound('kite',()=>{state.arrivalVoice.heard=true}))
  if(id==='T44')scenario('按时间查看',()=>jump('T09'))
  if(lane===1&&['T02','T35'].includes(id)&&state.firstOnly&&!state.hasReply&&!state.smiles){
   scenario('模拟最后一组已撤回',()=>{
    state={...draft(),settings:state.settings,afterRecall:true}
    renderStep(1,0)
    notify('最后一组照片已撤回，恢复内置风景')
   })
  }
  if(id==='T29')scenario('看女儿的分享',()=>jump('A15'))
  if(id==='A15')scenario('回平板选相册',()=>jump('T28'))
  if(id==='T42'&&state.directPhoto)scenario('继续分享',()=>{state={...draft(),settings:state.settings};jump('A03')})
  if(id==='A07'&&lane!==4&&!hasConversation())scenario('看平板收图',()=>jump('T02'))
  if((id==='T08'&&lane===0||id==='TE')&&!state.albumVisit&&!state.found)scenario('看手机通知',()=>jump('AN'))
  if(id==='AS')scenario('看平板回听',()=>jump('TH'))
  if(id==='A06'&&lane!==4)scenario('模拟失败',()=>{state.retryShare=true;jump('A10')})
  drawNotes()
  if(careBoards[id])renderCare()
  else interactive()
  tabletNavigation()
  if(id==='T08')photoViews.replySent(screen,'小敏')
  if(state.batch&&['T02','T02A','T35','T42'].includes(id))decorateInbox()
  mountFamily()
  const track=tracks[lane]
  const anchor=state.found?track.ids[index]+'-'+state.found.key:id==='T26'&&storyFromList()?'T27-T26':state.albumVisit||id==='TE'?track.ids[index]+'-'+id:isFamilyChat(id)||id==='T42'||detailParent[id]?id:careBoards[id]?careAnchor():id==='T37'&&!board.standbySource?'T37-T04':
   track===standbyTrack&&state.batch&&id==='T02'?'T02-many':
   track===standbyTrack&&state.firstOnly&&id==='T35'?'T35-first':
   track===standbyTrack?(index<4?track.ids[index]:index+2):
   track.offset||lane===0&&index>=11?track.ids[index]:index+1
  const hash='#v1.6/'+encodeURIComponent(track.name)+'/'+(sampleAnchor()||anchor)
  const preview=track===standbyTrack&&id==='T02'&&state.arrivalPreview
  const route=preview?'#v1.6/family/'+preview:hash
  if(location.hash!==route)history.replaceState(null,'',route)
  if(fullMode)fullWalk.photo(lane,index,visibleSteps().length,!!state.albumVisit||!!detailParent[id]||id==='TE'||!!state.found&&id==='T37'||isFamilyChat(id))
  presenter.sync()
 }
 function panel(title,onClose){
  const shade=node('div','walkShade')
  shade.setAttribute('role','dialog')
  shade.setAttribute('aria-label',title)
  const card=node('section')
  const close=()=>{
   if(shade.querySelector('audio')||card.classList.contains('sharePreview'))stop()
   shade.remove()
   onClose?.()
  }
  const header=node('header')
  header.append(node('b','',title),button('关闭',close))
  card.append(header)
  shade.append(card)
  shade.onclick=e=>{if(e.target===shade)close()}
  screen.querySelector('.walkShade')?.remove()
  screen.append(shade)
  return {card,close,option:(label,fn)=>card.append(button(label,()=>{close();fn()}))}
 }
 // FAMILY_GUIDE
 function showHomeRecipient(){
  const picker=screen.querySelector('.wardPicker')
  const {card,close}=panel('选择家人',()=>{
   picker.setAttribute('aria-expanded','false')
   picker.focus({preventScroll:true})
  })
  picker.setAttribute('aria-expanded','true')
  card.classList.add('homeWardSheet')
  const dismiss=card.querySelector('header button')
  dismiss.setAttribute('aria-label','关闭')
  dismiss.textContent='×'
  const row=button('',()=>{close();notify('已选择妈妈')},'homeWardRow')
  row.setAttribute('aria-pressed','true')
  const avatar=node('span','recipientAvatar')
  avatar.style.backgroundImage='url("'+data.guide.A02+'")'
  row.append(avatar,node('span','','妈妈'))
  card.append(node('div','homeDevice','客厅小林'),row)
  row.focus({preventScroll:true})
 }
 function choices(title,items){
  const p=panel(title)
  for(const [label,fn] of items)p.option(label,fn)
 }
 function input(rect,key,max,placeholder,model=state){
  const field=locate(node('textarea','walkInput'),rect)
  field.value=model[key]||''
  field.placeholder=placeholder
  field.setAttribute('aria-label',placeholder)
  field.maxLength=max
  const count=labelBox(id==='A04'?[156,200,36,13]:[rect[0]+rect[2]-35,rect[1]+rect[3]-10,34,10],'','count')
  field.oninput=e=>{
   if(e&&key==='text')state.typed=true
   model[key]=field.value
   count.textContent=field.value.length+'/'+max
   if(id==='A04'){
    const submit=screen.querySelector('.submit')||labelBox([50,398,105,22],'','blue submit')
    submit.textContent=field.value.trim()?'发给妈妈':'只发照片'
   }
  }
  field.oninput()
 }
 function showPhoto(k,group=false){
  photoTalk.stop()
  const {card}=panel('查看原图')
  const photo=image(media(k%8+'.jpg'),'原图')
  card.append(photo)
  if(!group||state.images.length<2)return
  let index=Math.max(0,state.images.indexOf(k))
  const nav=node('div','editRow')
  const count=node('b')
  const prev=button('上一张',()=>display(index-1))
  const next=button('下一张',()=>display(index+1))
  nav.append(prev,count,next)
  card.append(nav)
  function display(i){
   index=i
   photo.src=media(state.images[i]%8+'.jpg')
   photo.alt=photoNames[state.images[i]]
   count.textContent=(i+1)+' / '+state.images.length
   prev.disabled=i===0
   next.disabled=i===state.images.length-1
  }
  display(index)
 }
 function selectPhotos(){
  const area=locate(node('div','pickGrid'),[7,74,191,192])
  const next=screen.querySelector('[data-area="2"]')
  function update(){
   area.replaceChildren()
   for(const k of [0,1,2,3,4,5,6,7,8]){
    const at=state.images.indexOf(k)
    const b=button('',()=>{
     if(at!==-1)state.images.splice(at,1)
     else if(state.images.length<9)state.images.push(k)
     update()
     if(state.images.length===9)notify('已选 9 张，更多照片可再发一组')
    })
    b.setAttribute('aria-label',photoNames[k])
    b.setAttribute('aria-pressed',String(at!==-1))
    b.append(image(media((k%8)+'.jpg')),node('i','',at<0?'':at+1))
    area.append(b)
   }
   next.disabled=!state.images.length
   next.setAttribute('aria-label','下一步')
   next.classList.add('solid')
   next.querySelector('b')?.remove()
   next.append(node('b','','下一步（'+state.images.length+'/9）'))
  }
  update()
 }
 function usePhotos(rect,count=2){
  const strip=locate(node('div','thumbs'),rect)
  for(const k of state.images.slice(0,count)){
   const thumb=image(media(k%8+'.jpg'),photoNames[k])
   if(id==='A04'||id==='A07'&&lane!==4){
    const preview=button('',()=>showPhoto(k,true),'preview')
    preview.setAttribute('aria-label','预览'+photoNames[k])
    preview.append(thumb)
    strip.append(preview)
   }else strip.append(thumb)
  }
  strip.classList.toggle('single',state.images.length===1)
  if(state.images.length>count)strip.append(node('small','','+'+(state.images.length-count)))
 }
 const tabletTitles={
  T04:photoViews.title,T05:photoViews.title,T08:photoViews.title,T06:'回一句',T07:'确认回复',TE:'和小敏的聊天',
  T09:photoViews.title,T12:photoViews.title+'设置',
  T19:'家人照片',
  T20:'家人照片',T44:photoViews.title,TP:'我的照片',T28:photoViews.title,
  T37:'小林讲照片',T25:'找照片',T26:albumPeriods[0].name,
  T27:albumPeriods[0].name,
  ...Object.fromEntries(reportCodes.map((code,i)=>[code,albumPeriods[i].name]))
 }
 function tabletNavigation(){
  if(!tabletTitles[id]||board.standbySource)return
  const back=screen.querySelector('.walkBack')
  const label=reportCodes.includes(id)?'时光相册':{
   T04:'小林讲讲',T05:'小林讲讲',T08:'小林讲讲',T37:'再讲一遍',T09:'家人时光设置'
  }[id]
  const action=label&&screen.querySelector('.walkHit[aria-label="'+label+'"]')
  const paper=reportCodes.includes(id)||['T25','T26','T27'].includes(id)
  const header=node('header',paper?'compact':'')
  const title=node('b',id==='T37'?'talkTitle':'',tabletTitles[id])
  back.removeAttribute('style')
  if(action){
   action.removeAttribute('style')
   action.className='walkHit solid'
  }
  screen.insertBefore(header,action||back)
  photoViews.navigation(header,back,title,action)
 }
 function isFamilyChat(code){
  return code==='A08D'||code==='A08G'
 }
 function motherPhoto(){return state.images[state.replyPhoto??state.photo]??0}
 function motherPhotoTitle(){
  return motherPhoto()>1?photoNames[motherPhoto()]:familyThreads[0].title
 }
 function receivedReplies(){
  return familyThreads.filter(t=>t.key!=='A09'||hasConversation())
 }
 function newReplies(){
  return receivedReplies().filter(t=>!state.threads[t.key].seen).length
 }
 function drawFamilyInbox(){
  labelBox([0,51,205,378],'','inboxSurface')
  receivedReplies().forEach(({key,name,time,title,kind,photo},i)=>{
   const thread=state.threads[key]
   const hit=screen.querySelector('[data-area="'+i+'"]')
   hit.classList.add('familyReply')
   const person=node('span','replyAuthor')
   const avatar=node('span','recipientAvatar')
   if(key==='A09')avatar.style.backgroundImage='url("'+data.guide.A02+'")'
   else if(key==='A08D'){
    avatar.classList.add('portrait')
    avatar.style.backgroundImage='url("'+data.guide.wardFace2+'")'
   }
   else avatar.classList.add('defaultPortrait')
   const who=node('span')
   who.append(node('b','',name),node('small','',key==='A09'&&state.replies?'刚刚':time))
   person.append(avatar,who)
   if(!thread.seen)person.append(node('span','replyNew','新回复'))
   else if(thread.sent)person.append(node('small','answered','已回复'))
   const group=node('span','replyGroup')
   const text=node('span')
   text.append(node('b','',key==='A09'?motherPhotoTitle():title),node('small','',kind))
   group.append(image(media((photo??motherPhoto()%8)+'.jpg')),text,node('span','replyArrow','›'))
   hit.append(person,group)
  })
  labelBox([9,373,187,18],'点开照片，查看和家人的聊天记录','inboxHint')
 }
 function familyChatBoard(key){
  const {name,title}=familyThreads.find(t=>t.key===key)
  const sent=state.threads[key].sent
  return {id:key,title:'与'+name+'的聊天',instruction:sent?'已发给'+name+'。回到列表可查看其他家人的回复。':'看看'+name+'对「'+title+'」的回应，也可以给他回一句。',
   path:['相框互动 → '+name+' · '+title,'左上角返回相框互动，首页收件人不变'],
   notes:[
    {rect:[9,56,187,168],label:title,rule:'点照片查看原图，关闭后回到这组聊天。',action:'threadPhoto'},
    {rect:[9,232,187,49],label:name+'的回复',rule:'这条笑脸只属于当前照片和家人。'},
    {rect:[9,290,187,88],label:sent?'已发出的回复':'继续聊',rule:sent?'等待家人再次回应后才能续聊。':'最多 100 字。返回列表后保留这组的草稿。',action:sent?null:'chat'},
    {rect:appBottom,label:sent?'返回相框互动':'发给'+name,rule:sent?'回到所有家人的回复列表。':'只发给'+name+'，其他家人看不到。',action:sent?'threadReturn':'threadSend'}
   ]}
 }
 function drawFamilyChat(){
  const {name,photo,caption,time}=familyThreads.find(t=>t.key===id)
  const thread=state.threads[id]
  labelBox([32,22,141,31],board.title,'detailHead')
  labelBox([0,51,205,378],'','inboxSurface')
  const [group,reply,,send]=screen.querySelectorAll('.walkHit')
  group.classList.add('threadPhoto')
  group.append(image(media(photo+'.jpg')),node('span','',caption))
  reply.classList.add('threadSmile')
  reply.append(node('b','',name+' 发来一个笑脸'),node('small','',time),node('span','','😊'))
  if(thread.sent)labelBox([9,290,187,88],thread.sent,'threadSent')
  else input([9,290,187,88],'draft',100,'想对'+name+'说什么？',thread)
  send.textContent=send.getAttribute('aria-label')
  send.classList.add('solid','sendShare','threadSubmit')
 }
 function interactive(){
  if(!['TH','TF','T01','T02','T02A','T03','T35','T21','T42','A01','AB2','AB3','AN'].includes(id)){
   const back=locate(button('',()=>{
    if(screen.querySelector('.storyPlayer'))return leaveStory()
    if(id==='TP'||isFamilyChat(id))return renderStep(lane,index)
    if(board.standbySource&&!state.parents?.T37)return jump(board.standbySource)
    // Cancelling a recording or preview discards the draft and never restarts the mic.
    if(id==='T06'||id==='T07')return returnFromReply()
    if(state.found&&['TE','T37'].includes(id))return jump('T04')
    if(state.albumVisit)return backInShare()
    const source=id==='T08'?'T04':id
    const origin=state.parents?.[source]
    if(origin){
     if(['T19','T20','T04'].includes(source)&&tracks[origin.lane].ids[origin.index]==='T35')state.themePhoto=state.photo
     delete state.parents[source]
     state.revisiting=true
     return renderStep(origin.lane,origin.index,origin.page==='T42'||detailParent[origin.page]?origin.page:null)
    }
    const parent={T05:'T04',T04:'T09',T19:'T35',T20:'T02',T21:'T35',T25:'T09',A07:'AB3',A08:'AM',A09:'A08',AR:'A07',A11:'AR',AN:'A01',AS:'A08',AM:'AN',T08:lane===3?'T25':'T09',T09:'TF',TE:'T04',T12:'T09',T13:'T28',T26:'T13',T27:'T13',T28:'T09',T29:'T28',T30:'T28',T31:'T28',T37:'T04',T44:'TF'}
    if(parent[id])return jump(parent[id])
    if(index&&tracks[lane].ids[index-1][0]===id[0])return move(-1)
    jump(app?'A01':'TH')
   },'walkBack'),[0,app?21:10,29,29])
   back.setAttribute('aria-label','返回上一步')
  }
  standbyControls()
  if(isFamilyChat(id))return drawFamilyChat()
  if(['A01','AB2','AB3','AN','AM'].includes(id)){
   labelBox([10,5,38,16],state.followUp?'15:28':state.hasReply?'15:27':'15:18','receiptClock')
  }
  if(id==='A08')return drawFamilyInbox()
  if(id==='AM'){
   const row=labelBox([9,235,187,42],'相框互动','msgLink inboxLink')
   const count=newReplies()
   row.append(node('span','',(count?count+' 条新回复  ':'')+'›'))
  }
  if(id==='TH'||id==='TF')tabletHome()
  if(id==='TP'||id==='T09')photoLibrary()
  const homeIndex={A01:1,AB2:2,AB3:3,AN:1}[id]
  if(homeIndex){
   const picker=screen.querySelector('[data-area="0"]')
   picker.classList.add('wardPicker')
   picker.append(node('span','','妈妈'))
   picker.setAttribute('aria-haspopup','dialog')
   picker.setAttribute('aria-expanded','false')
   mountBasicPages(screen,homeIndex,n=>jump(['A01','AB2','AB3'][n-1]),()=>jump('A02'),screen.querySelector('[data-area="1"]'))
  }
  if(id==='AN'&&newReplies())labelBox([106,390,11,11],newReplies(),'red')
  if(board.notes.some(note=>note.rect===receiver[0])){
   const row=labelBox([16,59,116,33],'','shareRecipient')
   const avatar=node('span','recipientAvatar')
   avatar.style.backgroundImage='url("'+screen.firstElementChild.src+'")'
   row.append(node('span','','分享给'),avatar,node('strong','','妈妈'))
  }
  if(id==='A02'||id==='A07')labelBox([36,399,133,21],'＋  分享新鲜事','shareLabel')
  if(id==='A03')selectPhotos()
  if(id==='A04'){
   usePhotos([15,108,174,86])
   input([13,214,180,23],'text',100,'输入配文，或录一段话')
  }
  if(['A06','A10'].includes(id)){
   labelBox([133,105,61,23],'','hideExtra')
   if(id==='A06'){
    const send=screen.querySelector('.walkHit[aria-label="发给妈妈"]')
    send.classList.add('solid','sendShare')
    send.textContent='发给妈妈'
   }
   usePhotos([15,128,112,55])
   input([13,218,180,41],'text',100,'输入照片配文')
  }
  if(id==='A07'){
   if(hasConversation())labelBox([14,282,177,21],state.threads.A09.sent?'已回复妈妈':'妈妈已回复','sentCaption')
   labelBox([46,124,56,22],state.images.length+' 张照片','sentCaption')
   usePhotos([15,146,175,86])
   labelBox([15,232,174,22],state.text||'','sentCaption')
  }
  drawPhoto()
  if((id==='T06'||id==='T07')&&replyItem()?.sender)replyRecipient(replyItem())
  if(id==='T07'){
   const preview=screen.querySelector('.walkHit[aria-label="试听回复"]')
   const paint=familyTime.replyPreview(preview)
   if(replyItem()===flowerRecord){
    board.previewReply=sampleVoice(5,(playing,n)=>{
     paint(playing?'暂停':n===5?'重听':n?'继续听':undefined)
    })
   }
  }
  if(isPhotoDetail()){
   // The detail artwork predates the reply. Keep its clock at or after the sent message.
   if(state.hasReply)labelBox([3,0,12,10],state.followUp?'15:28':'15:26','foundDay')
   detailControls()
  }
  if(!state.found&&['T06','T07'].includes(id))labelBox([15,0,28,10],familyDay(),'foundDay')
  if(state.found)searchLabels()
  if(board.messages)renderThread()
  if(id==='A15')reunionControls()
  if(id==='AR'||id==='A09'||id==='AS'){
   labelBox([171,26,31,22],'','clearRecall')
  }
  if(id==='AR'){
   labelBox([10,5,38,16],'15:21','receiptClock')
   labelBox([45,26,115,24],'分享详情','detailHead')
   labelBox([15,198,175,20],state.text,'sentCaption')
   labelBox([48,60,60,15],state.images.length+' 张照片','sentCaption')
   labelBox([0,258,205,171],'','detailPanel')
   labelBox([41,293,123,31],'撤回分享','msgLink')
   labelBox([9,395,187,30],'返回相框','blue returnFrame')
  }
  if(id==='A11'){
   labelBox([10,5,38,16],'15:21','dialogClock')
   const preview=labelBox([16,82,173,91],'','recallPreview')
   preview.append(image(media(currentPhoto()+'.jpg'),'本次撤回的照片'))
   labelBox([17,201,171,27],'妈妈将无法再查看这 '+state.images.length+' 张照片和随附的留言。','sentCaption')
  }
  if(id==='A09'){
   input([10,327,185,56],'message',100,'想对妈妈说什么？')
   labelBox([119,399,62,20],'发送回复','shareLabel')
  }
  if(state.noAudio&&['A07','A09','AS'].includes(id)){
   labelBox(id==='A07'?[14,254,177,29]:[14,219,177,30],'','noOriginalVoice')
  }
  if(id==='A09'||id==='AS'){
   if(state.replies)labelBox([150,268,40,17],'刚刚','sentCaption')
   labelBox([15,198,175,20],state.text,'sentCaption')
   labelBox([48,60,60,15],state.images.length+' 张照片','sentCaption')
  }
  if(['A05','T06'].includes(id))record()

  if(id==='T02'&&!firstFrame()&&!receivedFrame()&&!state.arrivalVoice.notified){
   state.arrivalVoice.notified=true
   if(!presenter.playing&&state.settings?.['新消息提醒']!==false)photoTalk.offer(screen.querySelector('.arrivalTalk'),'小敏',chatRate())
  }
  if(id==='T02'&&!firstFrame()&&!receivedFrame())resumeStandby()
  if(id==='T05'&&!state.noAudio&&!state.revisiting)sound(detailFile())
  state.revisiting=false
  if(board.messages)trackNo=0
  if(id==='T26'){
   const saved=state.reading?.[0]?.resume
   narrate(0,saved?.chapter||0,false,saved)
  }
  if(id==='T12')settings()
  if(id==='AS'){
   labelBox([8,326,189,37],state.voiceFollowUp?'▶　语音留言　3 秒':state.sentMessage,'outgoing')
   labelBox([105,393,92,34],'返回相框','blue')
   labelBox([8,393,92,34],'再听回复','msgLink')
  }
  if(id==='A10'){
   const failed=Math.min(2,state.images.length)
   labelBox([9,187,187,19],'第 '+failed+' 张上传中断，请重试','failed')
  }
 }
 function replyRecipient({sender,date}){
  const recording=id==='T06'
  const info=labelBox(recording?[52,53,138,27]:[14,49,176,26],'','replyRecipient')
  if(!recording){
   info.append(image(media(currentPhoto()+'.jpg'),sender))
   const send=screen.querySelector('.walkHit[aria-label="发给'+sender+'"]')
   locate(send,[105,290,92,25])
   send.classList.add('solid','sendReply')
   send.textContent='发给'+sender
  }
  const text=node('div','',(recording?'回复给':'')+sender)
  text.append(node('small','',(date||'')+(recording?' 的照片':'')))
  info.append(text)
 }
 function record(){
  const limit=30
  let sec=0
  const box=labelBox(id==='A05'?[40,170,125,23]:[39,209,127,23],'','clock')
  const format=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
  function tick(){
   box.textContent=format(sec)+' / '+format(limit)
   if(sec++===limit)jump(app?'A06':'T07')
  }
  tick()
  sampleTimer=setInterval(tick,1000)
 }
 // The older flower belongs to a different share, even when the current group uses the same image.
 function likedPhotos(){
  const rows=state.images.flatMap((k,index)=>state.likes.includes(k)?[{k:k%8,index,name:photoNames[k%8]}]:[])
  if(!state.firstOnly){
   earlierShares.forEach(({day,photo,action},share)=>{
    if(action==='T21'){
     if(!state.unlikedFlower)rows.push({k:photo,name:'阳台的绣球',day})
    }else if(state.likedShares?.includes(share))rows.push({k:photo,name:photoNames[photo],day,share})
   })
   // These two standby photos are outside the five example shares in the feed.
   for(const key of [3,5]){
    const item=standbyRecord(key)
    if(state.familyRecords?.[recordIdentity(item)]?.likes.length){
     rows.push({k:standbyImages[key],name:item.sender,day:item.date,standby:item})
    }
   }
  }
  return rows
 }
 function familyDay(){return lane===3||state.found?'6月20日':lane===albumLane?'6月14日':'6月10日'}
 function familyClock(){return state.followUp?'15:28':state.hasReply||['T06','T07'].includes(id)?'15:26':'15:20'}
 function tabletHome(){
  const third=id==='TF'
  labelBox([4,0,40,10],familyClock()+'　'+familyDay(),'foundDay')
  if(!third)labelBox([55,55,95,95],'','homePortrait').style.backgroundImage='url("'+data.guide.TF+'")'
  if(!third){
   const tile=screen.querySelector('[aria-label="我的照片"]')
   tile.classList.add('localEntry')
   tile.textContent='我的照片'
  }
  let start
  screen.onpointerdown=e=>{start=e.clientX}
  screen.onpointercancel=()=>{start=null}
  screen.onpointerup=e=>{
   if(start!=null&&(e.clientX-start)*(third?1:-1)>40)jump(third?'TH':'TF')
   start=null
  }
 }
 function sharePreview(i,onClose){
  if(state.batch&&i<state.batch.others.length)state.batch.others[i]=true
  const {sender,day,time,photo,text}=earlierShares[i]
  if(id==='T35')stop()
  const {card}=panel(sender+' · '+day+' '+time,onClose||(id==='T35'?()=>renderStep(lane,index):null))
  card.classList.add('sharePreview')
  const likes=state.likedShares??=[]
  const like=button('',()=>{
   const pos=likes.indexOf(i)
   if(pos<0)likes.push(i)
   else likes.splice(pos,1)
   if(state.onlyLiked)return renderStep(lane,index)
   update()
  })
  function update(){
   like.textContent=likes.includes(i)?'已喜欢':'喜欢'
   like.setAttribute('aria-pressed',String(likes.includes(i)))
  }
  update()
  const key='share:'+i
  const pin=button('',()=>toggleStandbyPhoto(pin,key),'previewStandby')
  updateStandbyButton(pin,key)
  card.append(image(media(photo+'.jpg'),photoNames[photo]),node('p','',text),button('听配文',()=>read(text,false)),like,pin)
 }
 function familyFeed(){
  const feed=locate(node('div','scroll familyFeed'),[0,98,205,184])
  feed.setAttribute('aria-label','家人分享记录')
  feed.setAttribute('role','region')
  const control=action=>screen.querySelector('.walkHit[data-area="'+board.notes.findIndex(n=>n.action===action)+'"]')
  screen.insertBefore(feed,control('T04'))
  const newest={...firstShare,photo:state.images[0]%8,
   text:state.text||(!state.typed&&!state.noAudio?firstShare.text:state.noAudio?'分享了照片':'发来一条语音'),action:'T04'}
  let lastDay
  for(const [i,{sender,day,time,photo,text,action}] of [newest,...earlierShares].entries()){
   if(day!==lastDay)feed.append(node('h3','',day))
   lastDay=day
   const row=node('div','shareRow')
   const open=control(action||'share:'+(i-1))
   const cover=node('span','shareCover')
   cover.append(image(media(photo+'.jpg'),photoNames[photo]))
   if(!i&&state.images.length>1)cover.append(node('span','',state.images.length+' 张'))
   const who=node('span','shareWho')
   who.append(node('b','',sender),node('time','',time))
   open.classList.add('shareSummary')
   open.append(cover,who,node('span','shareCaption',text))
   row.append(open)
   const chat=!i&&control('TE')
   const link=chat||node('span','','查看照片')
   if(chat)link.textContent=(1+replyHistory().length)+' 条聊天记录'
   link.classList.add('shareLink')
   if(!chat)open.append(link)
   else row.append(link)
   feed.append(row)
  }
  feed.scrollTop=(state.feedOffset||0)*feed.clientWidth
  feed.onscroll=()=>{if(feed.isConnected&&feed.clientWidth)state.feedOffset=feed.scrollTop/feed.clientWidth}
 }
 function photoLibrary(){
  const local=id==='TP'
  labelBox([0,38,205,local?290:82],'','librarySurface')
  if(!local)labelBox([0,281,205,40],'','libraryBody')
  if(!local){
   const first=state.firstOnly&&state.libraryMode==='first'
   if(first||state.empty)labelBox([0,99,205,220],'','libraryBody')
   const count=likedPhotos().length
   if(!state.empty&&(state.onlyLiked?count:first))labelBox([9,99,185,17],state.onlyLiked?'已喜欢 '+count+' 张 · 最近收到的在前':'今天','libraryDate')
   if(state.empty){
    labelBox([9,148,187,74],state.onlyLiked?'还没有喜欢的照片':'等待家人分享\n家人发来的照片和留言会显示在这里。','libraryEmpty')
   }else if(state.onlyLiked){
    labelBox([0,116,205,166],'','libraryBody')
    if(!count)labelBox([9,154,187,74],'还没有喜欢的照片\n打开家人发来的照片，点一下「喜欢」','libraryEmpty')
   }
  }
  board.notes.forEach(({label,action},i)=>{
   const el=screen.querySelector('.walkHit[data-area="'+i+'"]')
   const [kind,arg]=action.split(':')
   if(action==='T35'||action==='T01'){
    el.classList.add('standbyEntry')
    el.textContent=label
   }else if(photoViews.source.includes(label)||kind==='filter'){
    const source=kind!=='filter'
    el.classList.add('solid')
    photoViews.decorate(el,source?'source':'filter',label,source?action===id:(arg==='liked')===!!state.onlyLiked)
   }else if(kind==='local'){
    el.append(photoViews.localPhoto(data.guide.TP,Number(arg)))
   }else if(kind==='liked'){
    const item=likedPhotos()[arg]
    el.classList.add('likedPhoto')
    el.append(image(media(item.k+'.jpg'),item.name),node('span','',item.name))
    if(likedPhotos().length<=4)el.append(node('small','',item.day||'今天'))
   }else if(action==='reviewKite'){
    el.classList.add('likedPhoto')
    el.append(image(media((state.images[0]%8)+'.jpg'),'小敏发来的照片'),node('span','','女儿小敏　·　'+state.images.length+' 张'))
   }else if(action==='T25'){
    el.classList.add('findPhoto')
    el.textContent='语音找图'
   }
  })
  if(!local&&!state.empty&&!state.onlyLiked&&!state.firstOnly)familyFeed()
 }
 function familyMemories(){
  const month=id==='T29'
  const sequence=narration[month?1:0]
  if(month){
   labelBox([10,30,185,21],albumStories[1].title,'memoryHeading')
   labelBox([10,51,185,16],'6 月 14 日 15:20 · 三位家人发来照片','memoryDate')
   labelBox([10,132,185,17],'您对小敏说「下回带上我。」','memoryQuote')
   labelBox([10,260,185,21],'这回，您也在风筝下。','memoryQuote')
  }else{
   labelBox([10,31,185,16],albumStories[0].date,'memoryHeading week')
   labelBox([10,47,185,15],'4 位家人给您发来了 5 组照片','memoryDate')
  }
  const weekly=['小敏','小明','小刚','建国','小敏']
  board.notes.forEach(({label,action},i)=>{
   const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
   if(action==='T28')return
   if(action==='month'||action==='TE'||action==='T26'||action==='T13'){
    hit.classList.add('memoryAction',action==='month'||action==='T26'?'listen':'return')
    if(action==='TE'){
     hit.classList.add('kiteLink')
     hit.append(node('b','',label),node('small','',kiteLink.context))
     hit.setAttribute('aria-description',kiteLink.context)
    }else hit.textContent=label
    return
   }
   const j=action==='T04'?4:Number(action.split(':')[1])
   const [k,date]=sequence[j]
   hit.classList.add('memoryCard',month?(j===4?'mainPhoto':'smallPhoto'):'weekEntry')
   hit.append(image(media(k+'.jpg'),label))
   if(month){
    hit.append(node('b','',j===4?'6 月 20 日 · 小敏发来合照':label))
   }else{
    const caption=node('span','')
    caption.append(node('b','',label),node('small','',weekly[i]+' · '+date.split(' · ')[0]))
    hit.append(caption,node('span','','›'))
   }
  })
 }
 function albumControls(){
  if(id==='T29'||id==='T27')return familyMemories()
  const report=reportCodes.indexOf(id)
  if(report>=0){
   if(id==='T31'){
    labelBox([10,31,184,16],'2026 年　·　年度记忆','albumDate')
    labelBox([11,232,184,23],'点照片听这一季，也可以听完整的一年。','seasonHint')
    labelBox([9,70,188,160],'','seasonSurface')
    board.notes.forEach(({label,action},i)=>{
     if(!action?.startsWith('season:'))return
     const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
     const [k,date]=narration[3][Number(action.split(':')[1])]
     hit.classList.add('seasonPhoto')
     const [season,caption]=label.split(' · ')
     hit.append(image(media(k+'.jpg')),node('b','',season),node('span','',caption))
     hit.title=date+' · '+caption
    })
   }
   return
  }
  if(id!=='T28')return
  const limited=limitedAlbum()
  const disabled=state.settings?.['家人分享与聊天']===false
  labelBox([0,0,205,328],'','librarySurface')
  board.notes.forEach(({label,action},j)=>{
   const el=screen.querySelector('.walkHit[data-area="'+j+'"]')
   if(photoViews.source.includes(label)){
    el.classList.add('solid')
    return photoViews.decorate(el,'source',label,action===id)
   }
   const i=albumPeriods.findIndex(p=>p.name===label)
   el.classList.add('albumButton')
   if(i<0){
    el.textContent=label+'  ›'
    return
   }
   const {date,title,cover}=albumStories[i]
   const copy=node('span','albumCopy')
   const waiting=action==='waitingAlbum'
   const status=disabled?'未使用家人分享':state.empty?'还没有照片':waiting?'待整理':''
   const model=el.album={status,date:limited?'本周':date,title:status?'':limited?singleShareTitle():title}
   copy.append(node('b','',label),node('span','',status||model.date))
   if(status){el.append(copy);return}
   copy.append(node('small','',model.title))
   model.src=media((limited?state.images[0]%8:cover)+'.jpg')
   el.append(image(model.src),copy,node('span','','›'))
  })
 }
 function resumeStandby(){
  if(tracks[lane]!==standbyTrack||presenter.playing)return
  const arrival=screen.querySelector('.arrivalTalk')
  clearTimeout(timer)
  timer=setTimeout(function resume(){
   if(!arrival?.isConnected||audio||(!state.familySlide&&state.arrivalVoice.offset)||presenter.playing)return
   if(photoTalk.narrating||document.hidden||flowMap.open||$('.sampleDialog[open]')||screen.querySelector('.talkOffer,.walkShade')||!$('#flowMenu').hidden){
    timer=setTimeout(resume,1000)
    return
   }
   state.themePhoto=state.photo
   jump('T35')
  },standbyIdleMs)
 }
 function demoInbox(){
  if(!state.batch)return standbyInbox([])
  return standbyInbox([
   {senderLabel:'女儿小敏',timeLabel:'今天 15:20',images:state.images,viewed:state.batch.viewed,paused:!!state.arrivalVoice.offset,voice:!state.noAudio,heard:state.arrivalVoice.heard},
   ...state.batch.others.map((seen,i)=>{
    const row=earlierShares[i]
    return {senderLabel:row.sender,timeLabel:row.day+' '+row.time,images:[row.photo],extra:i,seen}
   })
  ])
 }
 function withInbox(page){
  if(!state.batch||!['T02','T02A','T35','T42'].includes(id))return page
  const inbox=demoInbox()
  if(!inbox.rows.length)return page
  const notes=page.notes.map(n=>n.label==='返回主页'?{...n,rect:[105,267,89,32]}:n)
  notes.push({label:inbox.label,action:'openInbox',rect:[11,267,89,32],rule:'按分享分组，点一组从第一张没看的照片开始。单看列表不清除提醒，听完语音只清除这条未听标记。'})
  return {...page,notes,clip:'T44',instruction:isDelivery()?page.instruction:'点「'+inbox.label+'」选择家人。打开列表和自动轮播都不会清除待看。'}
 }
 function openInbox(){
  if(!demoInbox().rows.length)return renderStep(lane,index)
  stop()
  screen.querySelector('.talkOffer')?.remove()
  const back=()=>{state.revisiting=true;renderStep(lane,index)}
  const {card}=panel('新消息',back)
  inboxList(card,demoInbox(),k=>media(k%8+'.jpg'),(row,photo)=>{
   if(row.extra!=null)return sharePreview(row.extra,openInbox)
   state.photo=photo
   jump(id==='T02'&&tracks[lane]===standbyTrack?'T20':'T04')
  })
 }
 function decorateInbox(){
  const entry=screen.querySelector('.walkHit[aria-label="'+demoInbox().label+'"]')
  if(!entry)return
  entry.classList.add('solid','pendingEntry')
  entry.textContent=entry.getAttribute('aria-label')+' ›'
 }
 function arrivalControls(){
  const hit=label=>screen.querySelector('.walkHit[aria-label="'+label+'"]')
  standbyHeader('女儿小敏',true)
  const home=hit('返回主页')
  home.classList.add('arrivalAux')
  home.innerHTML=standbyLabel('返回主页')
  labelBox([15,160,57,17],'查看照片 ›','photoLink')
  const explain=hit(standbyTalk.label)
  explain.classList.add('solid','arrivalTalk')
  explain.textContent=standbyTalk.hint
  if(id==='T42'){
   const text=state.directPhoto&&state.text.trim()
   if(text)labelBox([11,184,183,40],text,'frameCaption')
   else locate(explain,[11,199,183,36])
   return
  }
  const listen=hit('听新语音')
  listen.classList.add('solid','arrivalMain')
  const guidance={
   new:board.instruction,
   playing:'正在播放小敏的留言。点「暂停播放」可稍后接着听，也可以轻触照片。',
   paused:'点「继续听」从暂停处接着听，或轻触照片打开这组照片。',
   heard:'留言已听完。点「再听一遍」重听，或轻触照片打开这组照片。'
  }
  const area=listen.dataset.area
  const note=details.querySelector('.noteItem[data-area="'+area+'"] b')
  const pin=screen.querySelector('.pin[data-area="'+area+'"]')
  listen.bindVoice=standbyVoice(listen,state.arrivalVoice,(label,mode)=>{
   details.querySelector('.walkIntro').textContent=$('#flowHint').textContent=guidance[mode]
   note.textContent=label
   pin.setAttribute('aria-label','查看说明 '+(Number(area)+1)+'，'+label)
  })
 }
 function fromStandbyPhoto(){
  const origin=state.parents?.T21
  return !origin||tracks[origin.lane].ids[origin.index]==='T35'
 }
 function standbyControls(){
  if(id==='T21'){
   labelBox([133,6,62,29],state.unlikedFlower?'♡ 喜欢':'♥ 已喜欢','darkLink')
   labelBox([9,39,187,19],'正在回看　·　6 月 10 日','themeTitle')
   labelBox([10,201,185,26],'','standbyHint')
   labelBox([0,258,205,70],'','singleFooter')
   labelBox([10,260,185,25],'说「听听她当时说了什么」','singleVoiceHint')
   const listen=screen.querySelector('.walkHit[aria-label="听原声"]')
   listen.classList.add('solid','arrivalMain','voicePlay')
   board.playFlower=sampleVoice(8,(playing,n)=>{
    state.flowerOffset=n===8?0:n
    const label=playing?'暂停播放':n===8?'再听一遍':n?'继续听':'听原声'
    listen.textContent=label
    detailLabel(listen,label)
    listen.setAttribute('aria-pressed',String(playing))
   },state.flowerOffset)
   const like=screen.querySelector('.walkHit[aria-label="喜欢这张"]')
   like.setAttribute('aria-pressed',String(!state.unlikedFlower))
   const pin=screen.querySelector('.walkHit[aria-label="设为待机图"]')
   pin.classList.add('solid','arrivalMain')
   updateStandbyButton(pin,'flower')
  }
  if(id==='T21')labelBox([11,231,183,26],fromStandbyPhoto()?'返回待机':'返回列表','darkLink')
  albumControls()
  if(id==='T01'){
   standbyHeader('内置风景 · '+(state.scenery?'日出远山':'绣球花开'))
   if(state.scenery)labelBox(sceneryRect,'','sunrise').setAttribute('aria-label','日出远山')
   else locate(image(media('3.jpg'),'绣球花开'),sceneryRect).className='receivedImage'
   const home=screen.querySelector('.walkHit[aria-label="返回主页"]')
   home.classList.add('solid','arrivalMain')
   home.innerHTML=standbyLabel('返回主页')
  }
  if(id==='T03'){
   const art=screen.querySelector('.boardArt')
   art.alt='阿尔法音乐 · 女儿小敏发来了 2 张照片和 1 条语音'
   art.onclick=e=>{
    const rect=art.getBoundingClientRect()
    const x=(e.clientX-rect.left)*800/rect.width,y=(e.clientY-rect.top)*1280/rect.height
    if(x<56||x>744||y<310||y>970)screen.querySelector('[aria-label="稍后再看"]').click()
   }
  }
  if(isDelivery()||id==='T42')arrivalControls()
  if(id==='T35')showStandbyPhotos()
 }
 function earlierSlide(key){
  if(typeof key==='string'&&key.startsWith('standby:')){
   const k=Number(key.slice(8))
   return {photo:standbyImages[k],sender:familyTime.senders[k]}
  }
  return typeof key==='string'&&key.startsWith('share:')?earlierShares[Number(key.slice(6))]:null
 }
 function standbyHeader(range,fresh=false){
  labelBox([11,4,90,34],id==='T01'&&!state.afterRecall?'15:18':'15:20','slideClock')
  labelBox([100,6,94,30],'6 月 14 日　星期日','slideDate')
  if(fresh)labelBox([11,38,40,15],state.batch?.viewed.length===state.images.length?'已查看':'新照片','newTag')
  const caption=id==='T01'?[11,201,183,32]:fresh?[56,35,86,21]:[11,35,134,21]
  labelBox(caption,range,'slideRange')
  const next=screen.querySelector('.walkHit[aria-label="换一张"]')
  if(next){
   if(id==='T01')next.classList.add('solid','arrivalMain','primaryPhoto')
   else next.classList.add('slideNext')
   next.innerHTML=standbyLabel('换一张')
  }
  return next
 }
 function slideDate(key){
  if(key==='flower')return '6 月 10 日'
  const day=earlierSlide(key)?.day
  return day==='昨天'?'6 月 13 日':'6 月 14 日'
 }
 function slideKeys(){
  if(state.fixedPhoto!=null)return [state.fixedPhoto]
  // Each key identifies a share, even when two people sent the same image.
  const keys=state.images.map((_,i)=>i)
  if(!state.firstOnly)earlierShares.forEach((share,i)=>keys.push(share.action==='T21'?'flower':'share:'+i))
  return keys
 }
 function showStandbyPhotos(){
  const fixed=state.fixedPhoto!=null
  const keys=slideKeys()
  const hit=label=>screen.querySelector('.walkHit[aria-label="'+label+'"]')
  function decorate(label,style,text=label){
   const button=hit(label)
   button.classList.add(style)
   if(style==='arrivalMain')button.classList.add('solid')
   button.innerHTML=standbyLabel(text)
   detailLabel(button,text)
   return button
  }
  const next=standbyHeader(fixed?'已固定待机图':'家人照片')
  const single=keys.length<2
  const photo=locate(node('img'),framePhoto)
  photo.className='receivedImage'
  const position=single?null:labelBox([155,161,34,15],'','slideCount')
  const caption=labelBox([11,183,183,27],'','slideByline')
  labelBox([15,160,57,17],'查看照片 ›','photoLink')
  if(fixed)decorate('取消固定','arrivalMain')
  else if(!single&&state.settings?.['待机自动轮播']!==false){
   const pause=decorate('停在这张','arrivalMain',state.slidePaused?'继续轮播':'停在这张')
   pause.classList.add('primaryPhoto')
  }
  decorate('返回主页','arrivalAux')
  let cursor=Math.max(0,keys.indexOf(state.themePhoto))
  function paint(){
   state.themePhoto=keys[cursor]
   const older=state.themePhoto==='flower'
   const share=earlierSlide(state.themePhoto)
   const k=share?share.photo:older?3:state.images[state.themePhoto]%8
   photo.src=media(k+'.jpg')
   photo.alt=photoNames[k]
   if(position)position.textContent=(cursor+1)+' / '+keys.length
   caption.textContent=(share?.sender||'女儿小敏')+' · '+slideDate(state.themePhoto)
  }
  paint()
  if(fixed||single)return
  const ms=parseInt(state.settings?.['换图间隔']||'15',10)*1000
  function advance(){
   if(flowMap.open||$('.sampleDialog[open]')||document.hidden||screen.querySelector('.walkShade')||!$('#flowMenu').hidden){
    timer=setTimeout(advance,ms)
    return
   }
   cursor=(cursor+1)%keys.length
   paint()
   clearTimeout(timer)
   if(!state.slidePaused&&state.settings?.['待机自动轮播']!==false)timer=setTimeout(advance,ms)
  }
  next.advance=advance
  if(!state.slidePaused&&state.settings?.['待机自动轮播']!==false)timer=setTimeout(advance,ms)
 }
 function showProgress(text){
  let el=screen.querySelector('.soundState')
  if(isPhotoDetail())return detailVoice()
  const playerStatus=screen.querySelector('.storyProgress')
  if(playerStatus){playerStatus.textContent=text;return}
  if(id==='T21'){
   screen.querySelector('.singleVoiceHint').textContent=text
   return
  }
  if(isDelivery()||id==='T07')return
  const top=app?363:265
  if(!el)el=locate(node('div','soundState'),[29,top,147,17])
  el.textContent=text
 }
 function pausedTime(a){
  return '已暂停　'+Math.floor(a.currentTime)+' / '+Math.ceil(a.duration||0)+' 秒'
 }
 function sound(file,onEnd,resume,source=file){
  clearTimeout(timer)
  if(audio&&playback===file&&playbackSource===source){
   if(audio.paused){
    const current=audio
    current.play().catch(e=>{if(audio===current&&e.name!=='AbortError')notify('请重新点播')})
   }
   else{audio.pause();showProgress('已暂停 · 再点继续')}
   return
  }
  stop()
  playback=file
  playbackSource=source
  const a=audio=new Audio(media(file+'.mp3'))
  if(id==='T07')screen.querySelector('.ftVoicePreview').bindVoice(a)
  if(board.messages){
   const message=board.sequence?board.queue[trackNo]:board.messages[board.lastMessage]
   const pill=screen.querySelectorAll('.threadMessage')[board.messages.indexOf(message)]?.querySelector('.threadVoice')
   if(pill){
    for(const el of screen.querySelectorAll('.threadVoice'))el.setMode('ready')
    a.addEventListener('play',()=>{if(audio===a)pill.setMode('playing')})
    a.addEventListener('pause',()=>{if(audio===a&&!a.ended)pill.setMode('paused')})
    a.addEventListener('ended',()=>pill.setMode('ready'))
    a.addEventListener('error',()=>pill.setMode('ready'))
   }
  }
  const player=screen.querySelector('.storyPlayer')
  if(player&&player.dataset.file===file){
   if(player.dataset.offset)a.currentTime=Number(player.dataset.offset)
   const toggle=player.querySelector('.storyRow button')
   a.onplay=()=>{if(a===audio)toggle.textContent='暂停'}
   a.onpause=()=>{
    if(a!==audio||a.ended)return
    toggle.textContent='继续'
    showProgress(pausedTime(a))
   }
  }
  if(resume?.offset)a.currentTime=resume.offset
  // The standby screen and its photo detail play the same family recording.
  if(file==='june-caption')a.playbackRate=chatRate()
  const voice=file===detailFile()&&(isDelivery()||isPhotoDetail())?state.arrivalVoice:null
  if(voice){
   if(isDelivery())screen.querySelector('.voicePlay').bindVoice(a)
   else if(voice.offset)a.currentTime=voice.offset
   a.addEventListener('pause',()=>{
    if(a.ended||audio!==a)return
    voice.offset=a.currentTime
    if(isPhotoDetail())detailVoice()
   })
   if(isPhotoDetail())a.onplay=()=>{if(audio===a)detailVoice()}
  }
  a.ontimeupdate=()=>{
   if(file==='notice'||a!==audio||a.paused)return
   showProgress((board.sequence?(trackNo+1)+' / '+board.queue.length+'　':'')+'播放中　'+Math.floor(a.currentTime)+' / '+Math.ceil(a.duration||0)+' 秒')
  }
  a.onended=()=>{
   if(audio!==a)return
   audio=null
   if(voice){voice.heard=true;voice.offset=0}
   if(isDelivery()&&state.batch&&!demoInbox().rows.length)return renderStep(lane,index)
   if(id==='T02')resumeStandby()
   else showProgress('已听完')
   onEnd?.()
  }
  if(resume||presenter.playing){
   if(resume)showProgress('已暂停　'+Math.floor(resume.offset)+' 秒')
   return
  }
  a.play().catch(e=>{
   if(e.name==='AbortError'||audio!==a)return
   const control=player?.querySelector('.storyRow button')
   if(control||board?.sequence){
    if(control)control.textContent=a.currentTime?'继续':'开始播放'
    if(board?.sequence)sequenceButtons(false)
    showProgress(e.name==='NotAllowedError'?'点按播放':'暂时无法播放，请重试')
    if(e.name==='NotAllowedError')return
   }
   audio=null
   if(isPhotoDetail())detailVoice()
   if(id==='T02')resumeStandby()
   notify('请点播放按钮试听')
  })
 }
 // Build the displayed rows and the audio queue from the same share.
 // A photo with no recording never acquires a voice when a reply arrives.
 // Photo details and chat playback share one chronological list. Direct demo
 // links seed the example turns until a real second round needs to be retained.
 function tabletReply(time){
  return {who:'我',time,file:state.found?.reply||'reply',seconds:5}
 }
 function appReply(time){
  if(state.voiceFollowUp)return {who:'小敏',time,file:'yes',seconds:3}
  const text=state.sentMessage||followUpText
  return {who:'小敏',time,text,file:text===followUpText?'yes':null}
 }
 function replyHistory(){
  if(!hasConversation())return []
  if(state.replies)return state.replies
  const history=[tabletReply(state.found||state.familyItem&&!state.followUp?'刚刚':'15:26')]
  if(state.followUp&&!state.early)history.push(appReply('15:28'))
  return history
 }
 function threadMessages(){
  const text=state.text||(!state.noAudio&&!state.typed?firstShare.text:'')
  const original=state.found?.caption?{who:'小敏',time:state.found.date,text,file:'june-caption'}:
   {who:'小敏',time:firstShare.time,text,file:state.noAudio?null:firstShare.file,seconds:state.noAudio?0:firstShare.seconds}
  return [original,...replyHistory()]
 }
 function threadNotes(messages,first=false){
  return messages.map((m,n)=>{
   const label=n===0?(m.file==='june-caption'?'小敏的配文':!m.file?'小敏的照片':first?'小敏的原声':'女儿的留言'):
    m.who==='我'?(n===1?'妈妈的回复':'妈妈的追加回复'):m.seconds?'小敏的语音回复':'小林朗读文字'
   const rule=m.seconds?'点播'+(m.who==='我'?'妈妈':'小敏')+'的 '+m.seconds+' 秒录音。':
    m.text?'只有文字，点按由小林朗读。':'这组照片没有附带文字或录音。'
   return {rect:null,label,rule,action:m.file||m.text?'message:'+n:null}
  })
 }
 function threadBoard(page){
  const first=!state.followUp
  const messages=threadMessages()
  const queue=messages.filter(m=>m.file||m.text)
  const notes=page.notes.slice()
  const changed=state.noAudio||state.replies||!!state.found
  notes.splice(1,notes.length-3,...threadNotes(messages,first))
  notes[notes.length-2]={...notes.at(-2),rule:'从头按时间播放本组可听的留言，播完停止。'}
  const count=messages.length+' 条消息'
  const context=changed||!first?{title:'本组留言 · '+count,clip:changed?'3-T08':variants.threadThree,
   instruction:'这组照片下共有 '+count+'。点语音条播放或暂停，点「全部播放」按时间回听。'}:{clip:variants.threadPair}
  return {...page,...context,notes,messages,queue}
 }
 function renderThreadRows(rect){
  const list=locate(node('div','threadRows'),rect)
  board.messages.forEach((m,n)=>{
   const row=screen.querySelector('.walkHit[data-area="'+(n+1)+'"]')
   row.classList.add('threadMessage')
   const who=node('span','threadWho')
   who.append(node('b','',m.who),node('small','',m.time))
   row.append(who)
   if(m.text||!m.file)row.append(node('span','',m.text||'分享了照片'))
   if(m.seconds||m.file==='june-caption'){
    const pill=node('span','threadVoice')
    const idle=m.file==='june-caption'?'听配文':m.who==='我'?'听回复':'听留言'
    const label=node('b','',idle)
    const icon=node('span','threadIcon')
    icon.append(image(familyTime.art('play.svg'),''))
    pill.append(icon,label,image(familyTime.art('wave.svg'),''),node('small','',(m.seconds||3)+' 秒'))
    pill.setMode=mode=>{
     pill.dataset.mode=mode
     label.textContent=mode==='playing'?'暂停':mode==='paused'?'继续听':idle
    }
    row.append(pill)
   }
   list.append(row)
  })
  return list
 }
 function renderThread(){
  const date=state.found?.date||(lane===albumLane?kiteResults.june14.date:firstShare.date)
  labelBox([0,0,44,10],familyClock()+'　'+date.replaceAll(' ',''),'foundDay')
  labelBox([44,47,116,28],(state.images[0]===0?'放风筝的照片':photoNames[state.images[0]%8])+'\n'+date+'  ·  共 '+state.images.length+' 张','threadTitle')
  const list=renderThreadRows([0,81,205,183])
  if(state.replies)list.scrollTop=list.scrollHeight
  const play=screen.querySelector('.walkHit[data-area="'+board.notes.findIndex(n=>n.action==='playlist')+'"]')
  play.classList.add('solid','sequenceToggle')
  play.textContent='全部播放'
 }
 function sequenceButtons(playing){
  if(id!=='TE')return
  const toggle=screen.querySelector('.sequenceToggle')
  if(!toggle)return
  const end=trackNo>=board.queue.length
  toggle.textContent=end?'再听一次':playing?'暂停':'继续'
  for(const [n,row] of screen.querySelectorAll('.threadMessage').entries()){
   const current=board.sequence&&board.messages[n]===board.queue[trackNo]
   row.classList.toggle('playing',current)
   if(current){
    const list=row.parentElement
    if(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=row.offsetTop
   }
  }
 }
 function playList(){
  if(!board.sequence){
   stop()
   board.sequence=true
   trackNo=0
  }
  const m=board.queue[trackNo]
  if(!m){stop();sequenceButtons(false);showProgress('本组已播完');return}
  const advance=()=>{trackNo++;playList()}
  if(!m.file){
   if(playback&&typeof playback==='object'){
    const paused=speechSynthesis.paused
    if(paused)speechSynthesis.resume()
    else speechSynthesis.pause()
    sequenceButtons(paused)
    return
   }
   sequenceButtons(true)
   return read(m.text,true,()=>{playback=null;advance()})
  }
  sound(m.file,advance)
  sequenceButtons(!!audio&&!audio.paused)
 }
 // A simulated message owns its progress and never borrows another share's recording.
 function sampleVoice(seconds,paint,elapsed=0){
  let playing=false
  const pause=()=>{
   playing=false
   paint(false,elapsed)
   delete board.pauseSample
  }
  paint(false,elapsed)
  return ()=>{
   const wasPlaying=playing
   stop()
   if(wasPlaying)return
   if(elapsed===seconds)elapsed=0
   board.pauseSample=pause
   playing=true
   paint(true,elapsed)
   sampleTimer=setInterval(()=>{
    elapsed++
    if(elapsed===seconds)stop()
    else paint(true,elapsed)
   },1000)
  }
 }
 function reunionControls(){
  board.notes.forEach(({action,label},i)=>{
   if(!action?.startsWith('reunion:'))return
   const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
   const seconds=Number(action.split(':')[1])
   const title=label==='已发给妈妈'?'已发送 · '+state.reunionSent+' 条':'示例语音'
   hit.classList.add('solid','reunionVoice')
   hit.toggleVoice=sampleVoice(seconds,(playing,elapsed)=>{
    const status=playing?'暂停':elapsed===seconds?'重听':elapsed?'继续':title
    hit.textContent=(playing?'Ⅱ　':'▶　')+status+'　'+(elapsed?elapsed+' / ':'')+seconds+' 秒'
    hit.setAttribute('aria-pressed',String(playing))
   })
  })
 }
 // Opening a source from a player suspends that exact scene. Only a static
 // card starts a new single-scene player.
 function storySource(period,j,toggle){
  const [k,date,title,text,origin]=narration[period][j]
  if(toggle&&audio){
   audio.pause()
   toggle.textContent='继续'
   showProgress(pausedTime(audio))
  }
  const owner=toggle?.closest('.storyPlayer')
  if(owner)owner.inert=true
  const p=panel(title,()=>{
   if(owner){owner.inert=false;toggle.focus({preventScroll:true})}
  })
  p.card.classList.add('sourcePhoto')
  p.card.append(image(media(k+'.jpg'),title),node('b','',date),node('small','','来源 · '+origin),node('p','','故事旁白 · '+text))
  if(toggle){
   if(audio?.currentTime>=1){
    p.card.classList.add('resumeStory')
    p.card.append(node('small','resumeTime','已暂停在第 '+Math.floor(audio.currentTime)+' 秒'))
   }
   p.option('继续听',()=>{if(toggle.isConnected&&(!audio||audio.paused))toggle.click()})
  }else if(period!==3||j!==3)p.option('听这一幕',()=>narrate(period,j,true))
  if(owner)p.card.querySelector('button').focus({preventScroll:true})
 }
 function storyFromList(){
  return id==='T27'||id==='T26'&&tracks[lane].ids[state.parents?.T26?.index]==='T27'
 }
 function leaveStory(){
  const i=id==='T26'?0:reportCodes.indexOf(id)
  if(state.reading?.[i])delete state.reading[i].resume
  if(id!=='T26')return renderStep(lane,index)
  const origin=state.parents?.T26
  delete state.parents?.T26
  if(origin)return renderStep(origin.lane,origin.index)
  jump('T13')
 }
 function narrate(period,j,single=false,resume){
  stop()
  if(!resume&&state.reading?.[period])delete state.reading[period].resume
  const seq=narration[period]
  const [k,date,title,text,,file]=seq[j]
  const list=storyFromList()
  const end=()=>{
   if(single||j===seq.length-1)return leaveStory()
   narrate(period,j+1)
  }
  screen.querySelector('.storyPlayer')?.remove()
  screen.querySelectorAll('.walkHit').forEach(hit=>{if(hit.getAttribute('aria-label')!=='时光相册')hit.inert=true})
  const el=locate(node('section','storyPlayer'),[0,27,205,301])
  el.dataset.file=file.slice(0,-4)
  el.dataset.chapter=j
  el.dataset.single=String(single)
  if(resume)el.dataset.resumed='true'
  const photo=button('',()=>storySource(period,j,toggle),'storyPicture')
  photo.append(image(media(k+'.jpg'),title))
  photo.setAttribute('aria-label','查看本幕原图')
  const controls=node('div','storyRow')
  const toggle=button(presenter.playing?'继续':'暂停',()=>sound(el.dataset.file,end))
  const source=button('查看出处',()=>storySource(period,j,toggle))
  controls.append(toggle,source)
  const words=node('p','',text)
  el.append(node('small','',date),node('b','',title),photo,words,node('small','storyProgress'),controls)
  const markers=[
   [photo,'本幕照片','点照片放大，查看日期和来源。'],
   [toggle,'暂停或继续','从当前进度继续听。'],
   [source,'查看出处','暂停这一幕。点「继续听」从原处接着听，关闭后仍保持暂停。']
  ]
  if(single){
   const back=button(list?'返回列表':'返回回顾',leaveStory)
   controls.append(back)
   markers.push([back,back.textContent,'结束这一幕，返回刚才选择照片的页面。'])
  }else if(j<seq.length-1){
   const next=button('下一幕',()=>narrate(period,j+1))
   controls.append(next)
   markers.push([next,'下一幕','跳到下一幕，不用等旁白播完。'])
  }else if(period===0){
   const all=button(albumStories[0].photosLabel,()=>{delete state.parents?.T26;jump('T27')})
   controls.append(all)
   markers.push([all,all.textContent,'结束播放，查看本周的全部分享。'])
  }
  if(id!=='T26'){
   const link=screen.querySelector('.walkHit[aria-label="时光相册"]')
   if(link)markers.push([link,'时光相册','停止播放并返回回顾目录。'])
  }
  pageMarkers.bind(screen,markers.map(([anchor,label,rule])=>({anchor,label,rule})),true)
  details.querySelector('.walkPath')?.remove()
  const report=albumPeriods[period].name
  const from=list?'本周分享列表':report
  const route=[from+' → '+(single?'听这一幕':'小林讲讲'),
   '「查看出处」→ 暂停，核对后可从原处继续听','返回或听完 → '+from]
  if(period!==0)route.push('左上角返回 → 回顾目录')
  drawPath(route)
  if(resume)toggle.textContent='继续'
  sound(el.dataset.file,end,resume)
 }
 function settings(){
  state.temp={...state.settings}
  const defaults={toggle:true,rate:'正常',interval:'15 秒'}
  board.notes.forEach(({action,label},i)=>{
   if(!(action in defaults))return
   const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
   const value=state.temp[label]??=defaults[action]
   if(action==='toggle'){
    hit.setAttribute('role','switch')
    hit.setAttribute('aria-checked',String(value))
    hit.append(node('i','settingSwitch'))
   }else{
    const text=node('span','settingValue',value)
    text.id='setting-value-'+i
    hit.setAttribute('aria-describedby',text.id)
    hit.setAttribute('aria-haspopup','dialog')
    hit.append(text)
   }
  })
 }
 function pickSetting(i,values){
  const label=board.notes[i].label
  const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
  const {card,close}=panel(label,()=>{
   hit.setAttribute('aria-expanded','false')
   hit.focus({preventScroll:true})
  })
  hit.setAttribute('aria-expanded','true')
  card.classList.add('homeWardSheet','settingSheet')
  card.querySelector('header button').textContent='取消'
  for(const value of values){
   const option=button(value,()=>{
    state.temp[label]=value
    hit.querySelector('.settingValue').textContent=value
    close()
   },'settingOption')
   option.setAttribute('aria-pressed',String(value===state.temp[label]))
   card.append(option)
  }
  card.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 function currentTalk(){
  return photoTalk.compose(currentPhoto(),state.text,!state.noAudio&&!state.found?.caption,state.familyItem?.sender||'小敏')
 }
 function returnFromReply(){
  if(state.albumVisit){
   if(id==='T07'&&state.albumVisit.path.at(-2)==='T06')state.albumVisit.path.pop()
   return backInShare()
  }
  const origin=state.parents?.T06
  if(!origin)return jump('T04')
  delete state.parents.T06
  state.revisiting=true
  if(origin.page==='TE'||detailParent[origin.page])return renderStep(origin.lane,origin.index,origin.page)
  if(tracks[origin.lane].ids[origin.index]==='T37')return talkConversation()
  renderStep(origin.lane,origin.index)
 }
 function talkConversation(){
  if(state.found)return jump('T04')
  if(state.albumVisit)return visitPage('T04')
  const origin=state.parents?.T37
  const source=origin?tracks[origin.lane].ids[origin.index]:'T02'
  state.parents??={}
  delete state.parents.T37
  if(isDelivery(source)||source==='T42'){
   state.parents.T04=origin||{lane:0,index:tracks[0].ids.indexOf('T02')}
  }else if(origin)return renderStep(origin.lane,tracks[origin.lane].ids.indexOf('T04'))
  jump('T04')
 }
 function requestTalk(){
  screen.querySelector('.ftPage')?.toggleTalk?.()
 }
 function chatRate(){
  return ({'慢':.8,'快':1.2})[state.settings?.['聊天语速']]||1
 }
 function read(text,show=true,finished){
  stop()
  if(!text)return notify('这张没有配文')
  if(show)notify(text)
  if(presenter.playing)return
  if(!window.speechSynthesis)return finished?.()
  playback='tts'
  const speech=new SpeechSynthesisUtterance(text)
  speech.lang='zh-CN'
  speech.rate=chatRate()
  if(finished){
   const owner=screen.firstElementChild
   speech.onend=speech.onerror=()=>{
    if(owner.isConnected&&playback===speech)finished()
   }
   playback=speech
  }
  speechSynthesis.speak(speech)
 }
 function photoEditor(original=state.images.slice()){
  const p=panel('调整照片顺序')
  const cancel=()=>{state.images=original;renderStep(lane,index)}
  p.card.querySelector('header button').onclick=cancel
  p.card.parentElement.onclick=e=>{if(e.target===p.card.parentElement)cancel()}
  state.images.forEach((k,i)=>{
   const r=node('div','editRow')
   r.append(image(media(k%8+'.jpg')),node('span','',i+1))
   if(i)r.append(button('上移',()=>{
    state.images.splice(i-1,0,...state.images.splice(i,1))
    photoEditor(original)
   }))
   const remove=button('移除',()=>{
    state.images.splice(i,1);photoEditor(original)
   })
   remove.disabled=state.images.length===1
   r.append(remove)
   p.card.append(r)
  })
  p.option('增选照片',()=>{state.adding=true;jump('A03')})
  p.option('确认顺序',()=>renderStep(lane,index))
 }
 function perform(action,i){
  const [cmd,arg]=action.split(':')
  if(cmd==='care')return careAction(arg)
  const label=board.notes[i].label
  if(scenes[cmd]){
   if(cmd==='T25'&&id==='T09'&&!presenter.playing)state.familyListening=true
   if(cmd==='T08'&&id==='T07'){
    if(replyItem()===flowerRecord){
     state.flowerReplies=(state.flowerReplies||0)+1
     returnFromReply()
     photoViews.replySent(screen,flowerRecord.sender)
     return
    }
    if(hasConversation()){
     state.replies=[...replyHistory(),tabletReply('刚刚')]
     if(state.threads.A09.sent)state.message=''
     state.threads.A09={}
     state.replyPhoto=state.photo
    }
    if(state.albumVisit||['TE','T19','T20'].includes(state.parents?.T06?.page)){
     state.early=false
     state.hasReply=true
     returnFromReply()
     photoViews.replySent(screen,state.familyItem?.sender||'小敏')
     return
    }
   }
   if(cmd==='T37'&&hasPhotoTalk())return requestTalk()
   if(isPhotoDetail()&&cmd==='T05'&&audio&&playback===detailFile())return sound(detailFile())
   if(id==='TF'&&cmd==='TH'&&tracks[lane].ids[index-1]==='TH')return move(-1)
   if(id==='T28'&&cmd==='T09')return screen.querySelector('.walkBack').click()
   if(id==='T03'&&cmd==='TH')return renderStep(1,tracks[1].ids.lastIndexOf('TH'))
   if((id==='T28'||id==='T09')&&cmd===id)return
   if(id==='TF'&&cmd==='T09'){
    state.onlyLiked=false
    if(state.deferred&&!state.firstOnly&&(!state.arrivalVoice.heard||state.images.some((_,i)=>!state.viewedPhotos?.includes(i))))return jump('T44')
   }
   if(['T03','T44'].includes(id)&&['T04','T09'].includes(cmd))state.deferred=false
   if((isDelivery()||id==='T42')&&cmd==='TH')state.deferred=true
   if(cmd==='T35'){
    if(state.empty)return jump('T01')
    if(isDelivery()||id==='T42')state.themePhoto=state.photo
    if(id==='T21')state.themePhoto='flower'
   }
   if(cmd==='A09'&&state.threads.A09.sent)return jump('AS')
   if(isPhotoDetail()&&cmd==='TE'&&state.smiles){
    stop()
    refreshDetail()
    const history=panel('这组照片的聊天记录')
    history.card.append(node('p','','小敏　'+state.text))
    history.card.append(node('p','','我　'+'😊'.repeat(state.smiles)))
    if(hasConversation())history.option('查看之前的对话',()=>jump('TE'))
    return
   }
   if(['A07','A15'].includes(id)&&cmd==='A03'){
    state={...draft(),settings:state.settings}
   }
   if(id==='A04'&&cmd==='A05')state.typed=true
   if(id==='A10'&&cmd==='A07'&&state.retryShare){
    delete state.retryShare
    state.newShare=true
    return renderStep(0,tracks[0].ids.indexOf('A07'))
   }
   if(id==='A03'&&cmd==='A04'&&state.adding){state.adding=false;return jump('A06')}
   if(id==='A05'&&cmd==='A04'&&state.rerecord){state.rerecord=false;return jump('A06')}
   if(id==='A05'&&cmd==='A06')state.rerecord=false
   return jump(cmd)
  }
  switch(cmd){
   case 'thread':
    if(arg==='A09')return jump(state.threads.A09.sent?'AS':'A09')
    return renderStep(lane,index,arg)
   case 'threadPhoto':return showPhoto(familyThreads.find(t=>t.key===id).photo)
   case 'threadSend':{
    const thread=state.threads[id]
    if(!thread.draft?.trim())return notify('写好回复再发送吧')
    thread.sent=thread.draft.trim()
    return renderStep(lane,index,id)
   }
   case 'threadReturn':return renderStep(lane,index)
   case 'filter':
    state.onlyLiked=arg==='liked'
    return renderStep(lane,index)
   case 'local':{
    const p=panel('我的照片')
    p.card.append(photoViews.localPhoto(data.guide.TP,Number(arg)))
    return
   }
   case 'flowerLike':
    state.unlikedFlower=!state.unlikedFlower
    return renderStep(lane,index)
   case 'share':return sharePreview(Number(arg))
   case 'liked':{
    const item=likedPhotos()[arg]
    if(item.standby){
     enterFamilyRecord(item.standby)
     return visitPage('T04')
    }
    if(item.share!=null)return sharePreview(item.share)
    if(item.index==null)return jump('T21')
    state.photo=item.index
    return jump('T04')
   }
   case 'recipient':
    return showHomeRecipient()
   case 'camera':
    return choices('拍照',[['使用照片',()=>{
     if(!state.images.includes(8))state.images.push(8)
     renderStep(lane,index)
    }]])
   case 'pick':return
   case 'editPhotos':return photoEditor()
   case 'caption':case 'chat':return screen.querySelector('textarea')?.focus()
   case 'sendPhoto':
    state.typed=true
    state.newShare=true
    state.arrivalVoice={}
    state.directPhoto=true
    return jump('T42')
   case 'send':
    state.newShare=true
    state.arrivalVoice={}
    return jump(lane===4?'A10':'A07')
   case 'sendChat':
    if(!state.message.trim())return notify('写好回复再发送吧')
    state.voiceFollowUp=false
    return jump('AS')
   case 'reunion':return screen.querySelector('.walkHit[data-area="'+i+'"]').toggleVoice()
   case 'reunionReply':{
    stop()
    const p=panel('发语音给妈妈')
    p.card.append(node('p','','6 月 20 日 · 周六合照'),node('small','','示例录音 · 5 秒'))
    p.option('发给妈妈',()=>{
     state.reunionSent=(state.reunionSent||0)+1
     renderStep(lane,index)
    })
    p.option('取消',()=>{})
    return
   }
   case 'sample':return board.playFlower()
   case 'sound':
    if(id==='T07'&&arg==='reply'&&replyItem()===flowerRecord)return board.previewReply()
    if(id==='T07'&&arg==='reply'&&state.found)return sound(state.found.reply)
    if(arg==='yes'&&state.message!==followUpText)return read(state.message)
    return sound(arg)
   case 'readChat':return state.voiceFollowUp?sound('yes'):read(state.sentMessage)
   case 'redo':return choices('语音留言',[['重新录制',()=>{state.rerecord=true;jump('A05')}],['移除留言',()=>{jump('A04')}]])
   case 'voiceChat':return choices('给妈妈发语音',[['试听 3 秒',()=>sound('yes')],['发送给妈妈',()=>{
    state.voiceFollowUp=true
    jump('AS')
   }]])
   case 'narrate':return requestTalk()
   case 'returnToChat':return talkConversation()
   case 'cancelReply':return returnFromReply()
   case 'favorite':{
    const k=state.images[state.photo]
    state.likes=state.likes.includes(k)?state.likes.filter(v=>v!==k):[...state.likes,k]
    refreshDetail()
    notify(state.likes.includes(k)?'已加入「分享记录」里的「我喜欢的」':'已从「我喜欢的」移除')
    return
   }
   case 'backList':{
    const origin=state.parents?.T21
    if(origin)return renderStep(origin.lane,origin.index)
    return jump('T35')
   }
   case 'zoom':
    if(id==='A15')stop()
    if(id==='T21'||id==='T01')return showPhoto(3)
    return showPhoto(id==='A15'?5:state.images[state.photo]??0,['A07','A09','AR','AS'].includes(id))
   case 'smile':return confirmSmile()
   case 'detailPrev':return changePhoto(-1)
   case 'detailNext':return changePhoto(1)
   case 'nextPhoto':return changePhoto(state.photo===state.images.length-1?-1:1)
   case 'message':{
    const m=board.messages[Number(arg)]
    if(board.sequence){
     stop()
     board.sequence=false
     sequenceButtons(false)
     screen.querySelector('.sequenceToggle').textContent='全部播放'
    }
    trackNo=0
    if(!m.file)return read(m.text)
    if(playback===m.file&&board.lastMessage!==arg)stop()
    board.lastMessage=arg
    return sound(m.file)
   }
   case 'playlist':if(trackNo>=board.queue.length)trackNo=0;return playList()
   case 'rate':return pickSetting(i,['慢','正常','快'])
   case 'interval':return pickSetting(i,['10 秒','15 秒','30 秒','60 秒'])
   case 'toggle':{
    state.temp[label]=!state.temp[label]
    screen.querySelector('.walkHit[data-area="'+i+'"]').setAttribute('aria-checked',String(state.temp[label]))
    return
   }
   case 'quiet':return notify('跟随系统免打扰时段，保持黑屏与静音')
   case 'saveSettings':
    state.settings={...state.temp}
    jump(state.settings['待机自动轮播']?(state.empty?'T01':'T35'):'T09')
    return notify('已保存')
   case 'noAlbum':return notify(state.empty?'还没有可回顾的照片':'请先在记忆范围中开启家人分享')
   case 'waitingAlbum':return notify(albumPeriods.find(p=>p.name===label).when+'。可在「演示数据」中体验已整理的回忆。')
   case 'singleAlbum':{
    const p=panel(singleShareTitle())
    p.card.append(image(media(state.images[0]%8+'.jpg')),node('span','',state.text||'家人分享的照片'))
    p.option('看这组照片',()=>jump(state.noAudio?'T04':'T20'))
    return
   }
   case 'fixPhoto':return toggleStandbyPhoto(screen.querySelector('.walkHit[data-area="'+i+'"]'),id==='T21'?'flower':state.photo)
   case 'unfixPhoto':
    delete state.fixedPhoto
    return renderStep(lane,index)
   case 'openSlide':
    if(earlierSlide(state.themePhoto))return sharePreview(Number(state.themePhoto.slice(6)))
    if(state.themePhoto==='flower')return jump('T21')
    state.photo=state.themePhoto
    if(state.noAudio)return jump('T04')
    return jump(state.firstOnly&&!state.hasReply?'T20':'T19')
   case 'reviewKite':return jump(state.firstOnly&&!state.hasReply&&!state.noAudio?'T20':'T04')
   case 'nextSlide':return screen.querySelector('.slideNext').advance()
   case 'openInbox':return openInbox()
   case 'nextArrival':
    return screen.querySelector('.ftPage')?.nextShare?.()
   case 'pauseSlides':
    state.slidePaused=!state.slidePaused
    return renderStep(lane,index)
   case 'findKite':return chooseKite(arg)
   case 'scenery':state.scenery=!state.scenery;return renderStep(lane,index)
   case 'source':return storySource(id==='T27'?0:reportCodes.indexOf(id),Number(arg))
   case 'chapter':return narrate(2,Number(arg),true)
   case 'quarterPick':case 'yearPick':{
    const period=cmd==='quarterPick'?2:3
    return choices('想看哪张照片？',narration[period].map(([,date,title],j)=>[date+' · '+title,()=>storySource(period,j)]))
   }
   case 'month':return narrate(1,0)
   case 'quarter':return narrate(2,0)
   case 'year':return narrate(3,0)
   case 'season':return narrate(3,Number(arg),true)
  }
 }
 addEventListener('pagehide',stop)
 document.addEventListener('keydown',e=>{
  if(!active()||e.target.closest('.pmMenu')||e.target.matches('input,textarea')||!$('#flowMenu').hidden)return
  if(e.key==='Escape')screen.querySelector('.walkShade header button')?.click()
  if(screen.querySelector('.walkShade'))return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 })
 return {enter,active,leave,move,fromHash,menu,attachLive,openMap,startTrack,familyExamples}
})()
