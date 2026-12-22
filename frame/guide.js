// The scripted walkthrough is isolated from the two-window demo's local records.
const frameGuide=(()=>{
 // SCENES
 const narration=NARRATION_DATA
 const reportCodes=albumStories.map(story=>story.code)
 // Navigation and narration share the same route order and stable page IDs.
 const {tracks,groups,sceneNames,branches,variants}=TOUR_DATA
 // A shared screen can lead to different actions depending on the scenario.
 const standbyTrack=tracks[1]
 const standbyStep=key=>'第 '+(standbyTrack.ids.indexOf(key)+1)+' 步'
 const reviewOrigins=['T02','T20','T35']
 const directions={
  '待机相框':{
   T20:['查看新照片','查看时停在这组照片。点左上角回到刚才的待机屏。空闲后相框会自动恢复播放。'],
   T38:['选择轮播主题','选好主题回到家人照片轮播。点「返回」保留原主题。没有符合条件的照片会提示重选，已有照片仍能回看。'],
   TH:['另一种情况 · 正在使用平板','家人此时发来照片，屏幕上出现提醒。若已选「稍后再看」，点「首页第三屏 → 家人时光」。'],
   T03:['亮屏时收到分享','点「稍后再看」回到首页，再从「首页第三屏 → 家人时光」找回。也可以直接看、听。'],
   T44:['找到未读内容','点新照片或未听语音分别处理。点右上角「按时间查看」打开普通列表。'],
   T09:['打开「家人时光」设置','从照片列表右上角进入设置，调整低亮待机的轮播和提醒。']
  },
  '回看与新消息':{
   T35:['从已有照片的待机屏开始','妈妈已经收到过几组照片。点风筝主图查看当前组，或直接点「回看照片」找 6 月 10 日的绣球花。'],
   T09:['在「家人时光」里找喜欢的照片','点「我的喜欢」查看点过红心的单张照片。打开一张后返回，点「全部」恢复家人分享列表。'],
   T19:['查看当前组，或回看其他照片','从待机轻触风筝照片进入。点「回看照片」按日期换到绣球花，点左上角返回待机。']
  },
  '语音与触控':{
   T09:['从家人照片里找风筝','点「语音找图」说「听听风筝那张」，小林会请妈妈确认日期。也可直接点照片。']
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
 function stepBoard(l,i,key=tracks[l].ids[i]){
  const track=tracks[l],base=scenes[key]
  if(careBoards[key]){
   const page=carePage(key)
   if(state.care?.off&&['T46','T47','T48'].includes(key))page.clip=variants.careOff
   return page
  }
  if(key==='T01'&&state.afterRecall)return {...base,clip:'4-T01',title:'撤回后恢复内置风景',instruction:directions['上传失败与撤回'].T01[1]}
  if(isFamilyChat(key))return familyChatBoard(key)
  if(key==='T37'&&!state.albumVisit&&!state.found){
   const origin=state.parents?.T37
   const source=origin?tracks[origin.lane].ids[origin.index]:'T02'
   if(source==='T02'||source==='T42')return standbyNarration(source,!state.noAudio||!!state.text.trim())
  }
  const caption=state.found?.caption&&l===lane
  if(caption&&key==='T06')return {...base,clip:'3-T06',instruction:'给小敏回复 6 月 20 日的合照。示例录音「小敏，今天一起放风筝，妈妈真开心。」'}
  if(key==='T04'||key==='T05'){
   const notes=base.notes.slice()
   const chat=notes.findIndex(n=>n.action==='T10'),next=notes.findIndex(n=>n.action==='detailNext')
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
     instruction:'这组照片没有语音留言。点「回一句」给家人回复，或点「小林讲讲」再听讲解。'}
   }
   return {...base,notes:controls}
  }
  if(l===4&&key==='A07'){
   const notes=base.notes.map(n=>n.label==='同组照片'?{...n,action:'AR',rule:'点开本组分享详情，核对照片和收件人。妈妈尚未回复。'}:n)
   const [title,instruction]=directions[track.name].A07
   return {...base,title,instruction,notes}
  }
  if(key==='T31'&&state.excludedWinter){
   const notes=base.notes.map(n=>n.action==='T32'?{...n,label:'冬 · 暂无记录',rule:'已排除冬天的片段，原分享仍保留。',action:null}:n)
   return {...base,notes}
  }
  if(key==='TH'&&l===1&&i>track.ids.indexOf('T03'))return {...base,title:'稍后从首页找回',instruction:'提醒已收起。向左滑到第三屏，打开「家人时光」。'}
  if(key==='T28'&&limitedAlbum()){
   const none=state.empty||state.settings?.['家人分享与聊天']===false
   return {...base,clip:none?variants.emptyAlbum:variants.firstAlbum,instruction:none?'暂无可用分享。查看记忆范围，或在「演示数据」里选择完整相册。':'本周只有一组，可点开原图。月、季、年结束后再整理，点「演示数据」可直接查看完整相册。',
    notes:base.notes.map(n=>{
     const period=albumPeriods.findIndex(p=>p.name===n.label)
     if(period>=0)return {...n,action:none?'noAlbum':period===0?'singleAlbum':'waitingAlbum',
      rule:none?'当前没有授权可用的分享。可检查记忆范围，或切换演示数据。':period===0?'只有一组时，直接查看这组照片。':albumPeriods[period].when+'，目前还未到整理时间。'}
     return n
    })}
  }
  if(key==='T09'&&state.empty){
   const notes=base.notes.filter(n=>['分享记录','全部','我的喜欢','时光相册'].includes(n.label))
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
    rule:'点开这张照片，回到对应的分享和留言。返回时保留「我的喜欢」筛选。',action:'liked:'+i
   }))
   notes.sort((a,b)=>a.rect[1]-b.rect[1])
   return {...base,clip:'2-T09',title:'家人时光 · 我的喜欢',instruction:liked.length?'点照片回到原组。点「全部」查看所有家人分享。':'在家人发来的照片上点「喜欢」，以后就能在这里找到。',notes}
  }
  if(key==='T09'&&state.firstOnly&&state.libraryMode==='first'){
   const notes=base.notes.filter(n=>!['家人照片列表','本组聊天','语音找照片'].includes(n.label))
   notes.push({rect:[9,119,187,142],label:'家人分享的照片',rule:'点开刚收到的一组。没有录音时只展示照片和配文。',action:'reviewKite'})
   return {...base,clip:variants.firstFeed,title:'家人时光 · 第一组照片',instruction:'点开家人刚发来的照片。点「我的喜欢」可查看已标记红心的照片。',notes}
  }
  if(key==='T35'&&state.fixedPhoto!=null){
   const notes=base.notes.filter(n=>n.action!=='nextSlide').map(n=>{
    if(n.action==='pauseSlides')return {...n,label:'取消固定',action:'unfixPhoto',rule:'恢复之前的轮播主题。不会取消喜欢或删除照片。'}
    if(n.action==='openSlide')return {...n,label:'当前待机图',rule:'只显示固定的这张照片，收到新内容时保留原图，不自动播放原声。点照片查看详情。'}
    if(n.action==='T38')return {...n,rule:'选定新主题后解除固定，直接返回仍显示这张。'}
    return n
   })
   return {...base,clip:variants.fixed,title:'已固定待机图',instruction:'待机时只显示您选的这张照片。点「取消固定」恢复之前的主题，或点「换个主题」重新选择。',notes}
  }
  if(key==='T35'){
   const single=slideKeys().length<2
   const manual=state.settings?.['待机自动轮播']===false
   if(single||manual){
    const notes=base.notes.filter(n=>n.action!=='pauseSlides'&&(!single||n.action!=='nextSlide'))
     .map(n=>n.action==='T38'?{...n,rect:[11,218,183,31]}:n)
    return {...base,clip:single?variants.single:variants.manual,notes,instruction:single?'当前范围只有这一张，画面保持不动。点照片查看留言，或点「换个主题」调整范围。':'自动轮播已关闭。点「换一张」手动切换，点照片查看留言。'}
   }
  }
  if(key==='T21'){
   const notes=base.notes.map(n=>n.action==='backList'&&fromStandbyPhoto()?{...n,label:'返回待机',rule:'回到刚才的待机屏，保留您选定的待机图或主题。'}:n)
   if(state.pendingBoard)notes.push({rect:[10,7,64,28],label:'查看新消息',rule:'听旧留言时保留新消息入口。点按后再选择要听或看的内容。',action:state.pendingBoard})
   return {...base,notes}
  }
  if(key==='TR'&&state.firstOnly){
   const notes=base.notes.filter(n=>n.action==='reviewKite'||n.action==='T35').map(n=>n.action==='reviewKite'?{...n,label:'家人分享的照片'}:n)
   return {...base,clip:variants.firstReview,title:'按日期回看照片',instruction:'目前只收到一组。点封面查看照片，点左上角返回刚才的页面。',notes}
  }
  if(key==='TF'&&state.empty)return {...base,instruction:'点「家人时光」查看分享记录。还没有家人分享时可返回待机相框。'}
  if(key==='T02'||key==='T42'){
   const notes=base.notes.filter(n=>n.action!=='nextArrival'||state.images.length>1)
   if(key==='T02'&&track===standbyTrack){
    return {...base,title:'待机相框 · 收到新照片',instruction:'小敏发来了照片和语音。点照片查看这一组，点语音条听留言。没有操作时，相框会自动接着放。',notes:notes.map(n=>n.action==='T04'?{...n,action:'T20'}:n)}
   }
   const title=key==='T42'&&state.directPhoto?'收到 '+state.images.length+' 张照片'+(state.text.trim()?'和配文':''):base.title
   return {...base,title,notes}
  }
  const copy=directions[track.name]?.[key]
  const page=copy?{...base,title:copy[0],instruction:copy[1]}:base
  if(['TE','T10','T11'].includes(key))return threadBoard(page,key)
  // T08 is a walkthrough milestone. Its live controls belong to the same photo as T04.
  if(key==='T08'){
   const detail=stepBoard(l,i,'T04')
   const context=state.found&&l===lane?'回复已存入 '+state.found.date+' 这组照片。':''
   return {...base,notes:detail.notes,instruction:context+base.instruction}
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
    if(n.action!=='T10')return [n]
    if(state.newShare&&!state.hasReply&&!state.smiles)return history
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
 const shortcuts={'家庭故事与回顾':[6,0],'电子相框':[0,0],'分享新鲜事':[0,3],'选择照片':[0,tracks[0].ids.indexOf('A03')],'相框互动':[0,tracks[0].ids.indexOf('A08')],'模拟语音指令':[3,0]}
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
 const followUpText='好呀，那就周六见。'
 const draft=()=>({threads:Object.fromEntries(familyThreads.map(t=>[t.key,{}])),arrivalVoice:{},smiles:0,images:[],photo:0,likes:[],text:'',message:followUpText})
 const boardKey=k=>careBoards[k]||({A08D:'A08',A08G:'A08',TP:'T09',TR:'T09',T08:'T04',A01:'home1',AB2:'home2',AB3:'home2',AN:'home1',AR:'A09',AS:'A09',TE:'T10'})[k]||k
 let lane=0,index=0,id,board,app,grid,state=draft(),audio,timer,sampleTimer,trackNo=0
 const cache=new Map()
 const photoNames=['风筝合照','追风筝','饺子','绣球花','学包饺子','周六合照','银杏','冬天','新拍的照片']
 const isPhotoDetail=()=>id==='T04'||id==='T05'||id==='T08'
 const hasDetailVoice=()=>isPhotoDetail()||id==='T20'
 // A search result owns its media and replies. Keep the previous session intact
 // when moving between results and never reuse the other date's playback state.
 const kiteResults={
  june14:{date:'6 月 14 日',images:[0,1],text:'妈，您教我们做的风筝飞起来了！',file:'kite',seconds:6,reply:'reply'},
  june20:{date:'6 月 20 日',images:[5],text:'这次妈妈也来啦！',file:'june-caption',seconds:3,reply:'june-reply',caption:true}
 }
 const detailFile=()=>state.found?.file||'kite'
 // Keep T09's five groups together. Older examples also give the live
 // calendar a spring, a completed year and more than one period to browse.
 const firstShare={sender:'女儿小敏',day:'今天',time:'15:20',...kiteResults.june14}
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
    messages:kite?[{from:'tablet',voice:true,at:at+6*60000},{from:'app',text:followUpText,at:at+7*60000}]:[]}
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
  const found={...kiteResults[key],key}
  const saved=previous.searchResults?.[key]
  state={...draft(),settings:previous.settings,early:true,images:found.images.slice(),text:found.text,...saved,
   found,searchOrigin:previous,parents:{T04:{lane,index}}}
  renderStep(lane,tracks[lane].ids.indexOf(step))
  if(play)sound(found.file)
 }
 function leaveKite(){
  stop()
  const {searchOrigin,found,arrivalVoice,likes,fixedPhoto,smiles,hasReply,extraReplies,early}=state
  const key=found.key
  state=searchOrigin
  state.lastResult=key
  state.searchResults??={}
  state.searchResults[key]={arrivalVoice,likes,fixedPhoto,smiles,hasReply,extraReplies,early}
 }
 function hasConversation(){return state.smiles>0||(!state.early&&(state.hasReply||!state.firstOnly&&!state.newShare))}
 const currentPhoto=()=>(state.images[state.photo]??0)%8
 const photoRects={
  T02:framePhoto,T42:framePhoto,T04:[8,74,189,127],T05:[8,74,189,127],
  T19:[8,44,189,127],T20:[8,44,189,127],T37:[11,38,183,122],
  T06:[15,51,33,33],T07:[14,77,177,119],
  TE:[9,44,33,33],T10:[9,44,33,33],T11:[9,44,33,33],
  A09:[16,82,173,116],AR:[16,82,173,116],AS:[16,82,173,116]
 }
 function drawPhoto(){
  const source=isPhotoDetail()?'T04':board.standbySource||id
  const rect=photoRects[source]
  if(!rect)return
  const dark=source==='T42'||source==='T02'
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
  if(id==='T02'||id==='T42'||board.standbySource){
   if(total>1)labelBox([155,161,34,15],pos,'slideCount')
   return
  }
  const viewing=id==='T19'||id==='T20'
  if(state.batch&&(viewing||isPhotoDetail())&&!state.batch.viewed.includes(state.photo))state.batch.viewed.push(state.photo)
  if(group===-1&&!isPhotoDetail()&&!viewing)return
  if(!dark&&(total>1||!state.found))labelBox([158,rect[1]+rect[3]-19,34,14],pos,'photoPosition')
  if(isPhotoDetail())refreshDetail()
  else if(viewing){
   for(const [label,disabled] of [['上一张',!state.photo],['下一张',state.photo===total-1]]){
    const turn=screen.querySelector('.walkHit[aria-label="'+label+'"]')
    turn.classList.add('solid','detailAction','turn')
    turn.disabled=disabled
    turn.textContent=label
   }
  }else updatePageButton(group,total,dark)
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
  const {date,caption}=state.found
  if(caption&&id!=='T37')labelBox([15,0,28,10],'6 月 20 日','foundDay')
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
   const kind={fixPhoto:'fixPhoto',favorite:'heart',detailNext:'turn',detailPrev:'turn',T10:'chat',T37:'explain',T06:'reply',smile:'smile'}[action]||'recording'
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
   if(action==='T10'&&state.images.length===1)locate(el,[8,206,189,24])
  })
  refreshDetail()
 }
 function detailLabel(el,label){
  if(el.getAttribute('aria-label')===label)return
  const area=el.dataset.area
  el.setAttribute('aria-label',label)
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
  if(id!=='T21')notify(state.fixedPhoto==null?'已取消固定，恢复原主题':'已设为待机图')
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
  el.textContent=(playing?'Ⅱ  ':'▶  ')+(state.found?.caption&&label!=='听配文'?'小林读配文 · ':'')+label+(id==='T20'?' ':'　')+time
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
  stop()
  screen.querySelector('.soundState')?.remove()
  state.photo=next
  screen.dataset.photo=next
  drawPhoto()
 }

 let tool,playback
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
  board?.pauseReunion?.()
  if(audio){
   if(board?.sequence&&!audio.ended)sequenceButtons(false)
   if(id==='T32'&&playback==='story33'&&!audio.ended){
    const toggle=screen.querySelector('[aria-label="暂停或继续"]')
    toggle.dataset.offset=audio.currentTime
    toggle.textContent='继续'
   }
   if((id==='T02'||hasDetailVoice())&&playback===detailFile()&&!audio.ended)state.arrivalVoice.offset=audio.currentTime
   const story=screen.querySelector('.storyPlayer')
   if(story&&story.dataset.file===playback&&!audio.ended){
    story.dataset.offset=audio.currentTime
    story.querySelector('.storyRow button').textContent='继续'
    story.querySelector('.storyProgress').textContent=pausedTime(audio)
   }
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
  const links={'小林讲照片':'T37','我的照片':'TP','本机照片':'TP','回看照片':'TR','分享详情':'AR','发个笑脸':'T04','选择照片':'A03','分享照片':'A04','录制留言':'A05','回一句':'T06','确认回复':'T07','相框互动':'A08','确认撤回':'A11','待机相框':'T02','时光相册':'T28','这周的故事':'T26'}
  const period=albumPeriods.findIndex(p=>p.name===title)
  if(period>=0)links[title]=reportCodes[period]
  const code=(title==='换个主题'?'T38':el.classList.contains('dailyFrame')?'T35':title==='待机相框'&&!el.dataset.item?'T01':links[title])||(title==='照片聊天'?(tabletFlow?'T04':'A09'):(tabletFlow?'T09':'A02'))
  liveMapCode=code
  scenario('演示数据',()=>openSamples(code))
  if(title==='照片聊天'&&win.PhotoFrame.familyPlanExample()){
   scenario('体验这次约定的主动关怀',()=>{
    const example=win.PhotoFrame.familyPlanExample()
    if(!example)return
    state={...draft(),settings:state.settings,care:{example}}
    jump('T45')
   })
  }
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
  if(!raw)return enter('电子相框')
  let key
  try{
   key=decodeURIComponent(raw)
   if(key==='双端联动'){live(decodeURIComponent(n||''));return true}
  }catch{return false}
  return enter(key,n)
 }
 function enter(name,n){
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
  if(choice[0]===0&&isFamilyChat(n)){
   startTrack(0,ids.indexOf('A08'),n)
   return true
  }
  if(choice[0]===0&&n==='T37-T04'){
   startTrack(0,tracks[0].ids.indexOf('T04'))
   jump('T37')
   return true
  }
  const origin=typeof n==='string'&&n.startsWith('TR-')?n.slice(3):null
  if(tracks[choice[0]]===standbyTrack&&reviewOrigins.includes(origin)){
   startTrack(choice[0],ids.indexOf(origin),'TR')
   return true
  }
  if(ids===standbyTrack.ids&&n==='T02-many'){
   startTrack(1,ids.indexOf('T02'),null,{batch:{viewed:[],others:[false,false]},firstOnly:false})
   return true
  }
  if(ids===standbyTrack.ids&&['T35-first','T38-first'].includes(n)){
   startTrack(1,ids.indexOf(n.split('-')[0]),null,{firstOnly:true})
   return true
  }
  if(name==='主动关怀'&&n?.includes('-')){
   const [page,example,reply,decision,round,off,frequency]=n.split('-')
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
  renderStep(l,i,side)
 }
 // Remember only forward paths. Cancel and return actions must not become parents.
 const entries={
  A11:['AR'],T04:['T02','T42','TR','T03','T35','T09','T10','T19','T20','T23','T25','T27','T28','T29','T39','T40','T41','T44'],
  TE:['T04','T05','T09'],T05:['T04'],T06:['T04','T05','T10','TE','T37'],T10:['T04','T05','T09','T19','T20','T29'],T12:['T09'],
  T11:['T19','T10'],T19:['T35','TR'],T38:['T35'],T20:['T02','T35','T09','T28'],TR:['T19','T20','T35','TF','T02','T42'],T13:['T09','T28'],T21:['TR','T44','T09','T35'],T26:['T13','T27'],T27:['T13'],T28:['T09'],
  T29:['T28'],T30:['T28'],T31:['T28'],T33:['T31','T32'],T37:['T04','T05','T02','T42']
 }
 // A memory points to a particular delivered group. Never borrow a draft,
 // a different group's audio flags, or its back stack from the sharing demo.
 function limitedAlbum(){
  return state.empty||state.firstOnly&&state.libraryMode==='first'||state.settings?.['家人分享与聊天']===false
 }
 function albumUnavailable(code){
  return limitedAlbum()&&['T13','T26','T27','T29','A15','T30','T31','T32','T33'].includes(code)
 }
 const albumRoot={T29:'T10',T27:'T04'}
 const albumPages=['T04','T05','T10','T11','T37','T06','T07','T08','TE']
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
 function exitShare(){
  stop()
  const {albumVisit,arrivalVoice,likes,fixedPhoto,smiles,extraReplies}=state
  state=albumVisit.previous
  state.kiteShare={arrivalVoice,likes,fixedPhoto,smiles,extraReplies}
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
   if(target==='T10')return renderStep(lane,index,'TE')
   if(target==='T04'&&['TE','T37'].includes(id))return renderStep(lane,tracks[lane].ids.indexOf('T04'))
  }
  if(state.albumVisit&&albumPages.includes(target))return visitPage(target)
  const previous=state.parents?.[source]
  // Opening the same photo from its chat (or vice versa) unwinds the visit.
  // Do not let the two pages become each other's Back target.
  if(previous&&(id==='T11'&&target==='T10'||
    ['T04','T10','TE'].includes(source)&&tracks[previous.lane].ids[previous.index]===target)){
   delete state.parents[source]
   state.revisiting=true
   return renderStep(previous.lane,previous.index)
  }
  if(albumRoot[id]===target)return openAlbumShare(target)
  if(id==='T32'&&target==='T33'){
   const offset=screen.querySelector('[aria-label="暂停或继续"]').dataset.offset
   state.winterResume={offset:audio?.currentTime||Number(offset)||0,ended:!audio&&offset==null}
  }
  // A one-group list is a detour from standby, without the older flower example.
  if(target==='TR'&&tracks[lane]===standbyTrack&&state.firstOnly&&reviewOrigins.includes(id)){
   return renderStep(lane,index,'TR')
  }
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
  if(careBoards[id]&&carePlan().type==='none'&&!state.care.off)return ids.slice(0,2)
  return ids
 }
 const isReviewBranch=()=>id==='TR'&&tracks[lane]===standbyTrack
 function move(dir){
  if(state.found&&['T37','TE'].includes(id))return jump('T04')
  if(state.albumVisit){
   if(dir>0)return renderStep(lane,index)
   return id==='T06'||id==='T07'?returnFromReply():backInShare()
  }
  if(limitedAlbum()&&(dir>0&&id==='T28'||dir<0&&id==='T36'))return jump(id==='T28'?'T36':'T28')
  if(isReviewBranch()||isFamilyChat(id))return renderStep(lane,index)
  if(dir>0&&lane===0&&(id==='T05'||id==='T04'&&state.noAudio))return jump('T37')
  if(dir>0&&index===visibleSteps().length-1){
   const next=laneOrder[laneOrder.indexOf(lane)+1]
   if(next===undefined)state=draft()
   return startTrack(next??0)
  }
  if(index+dir>=0)renderStep(lane,index+dir)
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
  if(!['T01','T02','T35','T38','T42'].includes(code))return
  const box=node('section','albumRules')
  box.append(node('b','','同一个待机相框，怎样切换？'))
  for(const [key,title,rule] of [
   ['T01','没有可用照片','还未收到家人照片，或最后一组已撤回时，待机屏只显示内置风景。身份未确认时不展示私人照片。'],
   ['T02','新照片到达','空闲时直接显示新照片，有语音才出现播放条。点照片查看，点播放条听原声。约 15 秒无操作回到家人照片。播放或暂停语音时不换图，听完重新计时。'],
   ['pending','多组待看','按分享分组显示家人、时间、待看张数和未听状态。点开一组从首张未看照片开始。看图与听语音分别记录，其他组保持不变。'],
   ['T35','已有家人照片','按主题轮播。回看、听留言、临时停留、固定或指定主题时，新图不打断。只有一张就停留。点「停在这张」只停本次，想下次待机也看这张，可在详情选「设为待机图」。']
  ]){
   const row=node('p')
   const current=key===code||key==='T02'&&code==='T42'||key==='T35'&&code==='T38'
   if(current)row.className='currentStandby'
   row.append(node('strong','',title),rule)
   box.append(row)
  }
  box.append(node('p','','照片被撤回后，优先看剩余照片。原主题已空就恢复全部，最后一组失效才回到内置风景。'))
  if(active()&&['T02','T42'].includes(code)&&tracks[lane]!==standbyTrack){
   box.append(node('p','','当前演示保留收图画面。要体验自动切换，请选择「待机相框 → 收图与轮播」。'))
  }
  details.append(box)
 }
 function albumNotes(code,walkthrough){
  const period=albumPeriods[reportCodes.indexOf(code)]
  if(!period&&code!=='T28')return
  const box=node('section','albumRules')
  box.append(node('b','',period?period.name+'怎么生成':'分享记录如何变成回顾'))
  const line=(el,label,text)=>{
   const row=node('p')
   row.append(node('strong','',label),document.createTextNode(text))
   el.append(row)
  }
  line(box,'为谁整理','每位老人有自己的相册。所有获准发给本人的照片、配文、语音和对应聊天都能成为素材，无需先回复或点喜欢。')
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
   '整周最多选六组，同一天也能入选多组。其余仍在「全部分享」里。',
   '整月最多选六组。没有可靠后续就按日期并排展示，保留全部原组。',
   '先从每个有照片的月份各选一组，再补到最多六组。',
   '按春夏秋冬依次选，每季一组。播放时按收图日期排列。'
  ][reportCodes.indexOf(code)])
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
   node('p','','设备决定是否开口。仅在新消息提醒开启、本人在旁且空闲时合并邀请。关屏、静音、免打扰、通话、正在播放或回看时不问，事后不补问。直接预览、刷新和返回保持安静。'),
   node('p','','同一老人、分享组、照片序号绑定一次应答。只在邀请有效时接受「好呀」。切图、切换用户、撤回、离开或说「停一下」立即取消，丢弃迟到的回答和朗读回调。'),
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
  if(['T02','T42','T37'].includes(id))talkNotes()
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
 function drawPath(route=board.path||pagePath()){
  const [entry,...actions]=route
  if(state.albumVisit)actions.push('底部「返回'+(tracks[lane].ids[index]==='T29'?'月度记忆':'本周照片')+'」→ 继续回顾')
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
  $('#flowNext').textContent=state.found&&['T37','TE'].includes(id)?'回到照片':state.albumVisit?(tracks[lane].ids[index]==='T29'?'返回月度记忆':'返回本周照片'):isFamilyChat(id)?'返回列表':isReviewBranch()?'返回原页':
   index<ids.length-1?'下一步':
   nextLane===undefined?'从头体验':lanes.includes(nextLane)?'下一场景':'下一功能'
  $('#flowNext').classList.toggle('changeTarget',$('#flowNext').textContent!=='下一步')
  const steps=$('#flowSteps')
  steps.setAttribute('aria-label',sceneNames[lane]+'的操作步骤')
  steps.replaceChildren(...ids.map((key,i)=>{
   const page=i===index&&!state.albumVisit?board:stepBoard(lane,i)
   const b=button('',()=>renderStep(lane,i),i<index?'past':'')
   b.append(node('i','',i+1),node('span',key[0]==='A'?'family':'elder',key[0]==='A'?'App':'平板'),node('span','stepLabel',page.title))
   if(albumUnavailable(key)||state.noAudio&&key==='T05')b.disabled=true
   if(state.excludedWinter&&['T32','T33'].includes(key))b.disabled=true
   b.title=(i===index&&!state.albumVisit?id:key)+' · '+page.instruction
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
  if(state.albumVisit&&!side)exitShare()
  const target=side||tracks[l].ids[i]
  if(id==='T25'&&!state.found&&l===lane&&['T04','T05','T06','T07','T08'].includes(target)){
   return chooseKite(state.lastResult||'june14',false,target)
  }
  if(state.found&&(l!==lane||!['T04','T05','T06','T07','T08','TE','T37'].includes(target)))leaveKite()
  prepareLibrary(target)
  if(albumUnavailable(target))return renderStep(l,tracks[l].ids.indexOf('T28'))
  if(target!=='T26')delete state.parents?.T26
  if(target!=='T11')delete state.parents?.T11
  if(target!=='T33'&&!(target==='T32'&&id==='T33'&&state.revisiting))delete state.winterResume
  if(target!=='T33'&&!(target==='T31'&&id==='T33'&&state.revisiting&&!state.excludedWinter))delete state.returnToWinter
  if(state.noAudio&&tracks[l].ids[i]==='T05')return renderStep(l,i+(i<index?-1:1))
  if(state.excludedWinter&&['T32','T33'].includes(tracks[l].ids[i])){
   return renderStep(l,tracks[l].ids.indexOf(i<index?'T31':'T36'))
  }
  if(!active()){
   const win=$('iframe').contentWindow
   win.PhotoFrame?.stop()
   $('iframe').inert=true
  }
  stop()
  hideMenu();dismiss()
  lane=l;index=i;id=side||tracks[l].ids[i]
  if(careBoards[id]){
   state.care??={example:'kite'}
   if(index>1&&carePlan().type==='none'&&!state.care.off){index=1;id='T46'}
   if(!state.care.off){
    if(index<2||index===2&&['no','silent','skip'].includes(state.care.reply))delete state.care.reply
    if(index<3)delete state.care.decision
   }
  }
  if(isFamilyChat(id))state.threads[id].seen=true
  if(id==='A09'||id==='AS')state.threads.A09.seen=true
  if(!['A01','AB2','AB3','A02','A03'].includes(id)&&!state.images.length)state.images=[0,1]
  if(id==='T35'&&state.theme!=null&&!slideKeys().length)state.theme=undefined
  if(id==='T01')delete state.batch
  if(id==='T08')delete state.parents?.T06
  if(id==='T08'||id==='TE'){state.early=false;state.hasReply=true}
  app=id[0]==='A';grid=app?444:328
  if((id==='T35'||id==='T38')&&state.empty){
   // Skipping ahead from the empty sample loads the existing-family example.
   state.firstOnly=false
   state.empty=false
  }
  if(['T01','T02','TH','T42'].includes(id))state.slidePaused=false
  if(id==='T01'){
   if(lane===4)state.afterRecall=true
   state.empty=true
   state.firstOnly=true
   state.likes=[]
   state.likedShares=[]
   state.feedOffset=0
   state.onlyLiked=false
   state.fixedPhoto=state.theme=state.themePhoto=undefined
   state.arrivalVoice={}
   state.parents={}
   state.deferred=false
   state.noAudio=false
   state.hasReply=false
   state.extraReplies=0
   state.followUp=false
   delete state.kiteShare
   state.smiles=0
  }
  if(id==='T37'&&!state.parents?.T37&&!state.found&&!state.albumVisit)state.firstOnly=true
  if(id==='T02'){
   state.firstOnly=true
   delete state.parents?.T37
  }
  if(['T02','T03','T20','T42','T35','T44'].includes(id))state.empty=false
  if(['T01','T22','T39','T43'].includes(id))state.pendingBoard=null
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
  if(['T02','T03','T19','T21','T44'].includes(id))state.noAudio=false
  if(id==='T03'){state.deferred=true;state.onlyLiked=false}
  if(id==='T10'||id==='T11'||id==='AS'||id==='T19')state.followUp=true
  if(id==='T02'||id==='T20')state.early=!state.hasReply
  if(id==='T19'||id==='T09'||id==='T10'||id==='T11')state.early=false
  if(id==='AS')state.threads.A09.sent=true
  if(['A06','A07','AR','A10','T02','T04','T05','T08','T37','T20','T19','A09'].includes(id)&&!state.noAudio&&!state.text&&!state.typed)state.text='妈，您教我们做的风筝飞起来了！'
  if(state.batch&&['T02','T42'].includes(id))state.firstOnly=false
  board=withInbox(stepBoard(l,i,id))
  walk.hidden=tabs.hidden=false
  document.body.classList.add('walking')
  const role=fullMode?data.product:app?'app':'tablet'
  for(const link of document.querySelectorAll('#xl-switch [data-to]')){
   link.toggleAttribute('aria-current',link.dataset.to===role)
  }
  const title=app?'小敏 · 家人 App':'妈妈 · 小林平板'
  $('#walkHead').replaceChildren(node('strong','','跨端演示'),node('b','',title),node('span','',id+'　'+board.title))
  screen.className=app?'phone':'pad'
  screen.dataset.board=id
  screen.classList.toggle('standbyNarration',!!board.standbySource)
  screen.classList.toggle('standbyFrame',['T01','T02','T35','T42'].includes(id)||!!board.standbySource)
  if(state.photo>=state.images.length||(!state.revisiting&&['A03','A04','A06','A07','T02','T42'].includes(id)))state.photo=0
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
  if(isPhotoDetail()||id==='T42'||id==='T02')scenario(standbyTalk.label,requestTalk)
  if(id==='T37')scenario('说「帮我回一句」',()=>jump('T06'))
  if(!state.batch&&['T01','T02','T35','T42'].includes(id)){
   scenario('模拟多组待看',()=>{
    const batch={viewed:[],others:[false,false]}
    if(id==='T01')return startTrack(1,standbyTrack.ids.indexOf('T02'),null,{batch,firstOnly:false})
    state.batch=batch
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
  if(id==='T35')scenario('说「换个主题」',()=>jump('T38'))
  if(lane===1&&['T02','T35'].includes(id)&&state.firstOnly&&!state.hasReply&&!state.smiles){
   scenario('模拟最后一组已撤回',()=>{
    state={...draft(),settings:state.settings,afterRecall:true}
    renderStep(1,0)
    notify('最后一组照片已撤回，恢复内置风景')
   })
  }
  if(id==='T21'){
   scenario('收到新留言',()=>jump('T22'))
   scenario('收到新照片',()=>jump('T39'))
   scenario('只收到语音',()=>jump('T43'))
  }
  if(id==='T41')scenario('只收到照片',()=>jump('T42'))
  if(id==='T43')scenario('回首页找未读',()=>{state.deferred=true;jump('TH')})
  if(id==='T29')scenario('看女儿的分享',()=>jump('A15'))
  if(id==='A15')scenario('回平板选相册',()=>jump('T28'))
  if(id==='T23')scenario('收到新照片',()=>jump('T39'))
  if(id==='T42'&&state.directPhoto)scenario('继续分享',()=>{state={...draft(),settings:state.settings};jump('A03')})
  if(id==='A07'&&lane!==4)scenario('看平板收图',()=>jump('T02'))
  if(id==='TE'&&!state.albumVisit&&!state.found)scenario('看手机通知',()=>jump('AN'))
  if(id==='AS')scenario('看平板回听',()=>jump('TH'))
  if(id==='AS'||id==='T10'&&!state.albumVisit)scenario('体验主动关怀',()=>openCareExample())
  if(id==='A06'&&lane!==4)scenario('模拟失败',()=>jump('A10'))
  drawNotes()
  if(careBoards[id])renderCare()
  else interactive()
  tabletNavigation()
  if(id==='T08')photoViews.replySent(screen,'小敏')
  if(state.batch&&['T02','T35','T42'].includes(id))decorateInbox()
  if(id==='T37'){
   const control=screen.querySelector('[data-talk-control]')
   const photos=state.arrivalVoice.photos??={}
   const memory=photos[state.photo]??={}
   control.toggleTalk=photoTalk.reader(screen,control,{
    onLabel:label=>detailLabel(control,label),onError:notify,memory,rate:chatRate()
   })
  }
  const track=tracks[lane]
  const anchor=state.found?track.ids[index]+'-'+state.found.key:id==='T26'&&storyFromList()?'T27-T26':state.albumVisit?track.ids[index]+'-'+id:isFamilyChat(id)?id:careBoards[id]?careAnchor():id==='T37'&&!board.standbySource?'T37-T04':isReviewBranch()?'TR-'+track.ids[index]:
   track===standbyTrack&&state.batch&&id==='T02'?'T02-many':
   track===standbyTrack&&state.firstOnly&&['T35','T38'].includes(id)?id+'-first':
   track.offset||lane===0&&index>=11||track===standbyTrack&&index<5?track.ids[index]:index+1
  const hash='#v1.6/'+encodeURIComponent(track.name)+'/'+(sampleAnchor()||anchor)
  if(location.hash!==hash)history.replaceState(null,'',hash)
  if(fullMode)fullWalk.photo(lane,index,visibleSteps().length,!!state.albumVisit||!!state.found&&['T37','TE'].includes(id)||isFamilyChat(id)||isReviewBranch())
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
 function showPhoto(k){
  photoTalk.stop()
  panel('查看原图').card.append(image(media(k+'.jpg'),'原图'))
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
   if(id==='A04'){
    const preview=button('',()=>showPhoto(k%8),'preview')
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
  T09:photoViews.title,T10:'和小敏的聊天',T11:'和小敏的聊天',T12:photoViews.title+'设置',
  T19:'家人照片',
  T20:'家人照片',T44:'家人照片',T45:'和小敏的聊天',TR:'回看照片',TP:'我的照片',T28:photoViews.title,
  T37:'小林讲照片',T25:'找照片',T26:albumPeriods[0].name,
  T27:albumPeriods[0].name,T32:albumPeriods[3].name,
  ...Object.fromEntries(reportCodes.map((code,i)=>[code,albumPeriods[i].name])),
  T33:'记忆出处',T36:'记忆范围',T38:'换个主题'
 }
 function tabletNavigation(){
  if(!tabletTitles[id]||board.standbySource)return
  const back=screen.querySelector('.walkBack')
  const label=reportCodes.includes(id)?'时光相册':{
   T04:'小林讲讲',T05:'小林讲讲',T08:'小林讲讲',T37:'再讲一遍',T09:'家人时光设置',T11:'停止'
  }[id]
  const action=label&&screen.querySelector('.walkHit[aria-label="'+label+'"]')
  const paper=reportCodes.includes(id)||['T25','T26','T27','T32','T33','T38'].includes(id)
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
 function newReplies(){
  return familyThreads.filter(t=>!state.threads[t.key].seen).length
 }
 function drawFamilyInbox(){
  labelBox([0,51,205,378],'','inboxSurface')
  familyThreads.forEach(({key,name,time,title,kind,photo},i)=>{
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
   who.append(node('b','',name),node('small','',time))
   person.append(avatar,who)
   if(!thread.seen)person.append(node('span','replyNew','新回复'))
   else if(thread.sent)person.append(node('small','answered','已回复'))
   const group=node('span','replyGroup')
   const text=node('span')
   text.append(node('b','',key==='A09'&&currentPhoto()>1?photoNames[currentPhoto()]:title),node('small','',kind))
   group.append(image(media((photo??currentPhoto())+'.jpg')),text,node('span','replyArrow','›'))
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
  if(!['TH','TF','T01','T02','T03','T35','T21','T22','T23','T39','T40','T41','T42','T43','A01','AB2','AB3','AN'].includes(id)){
   const back=locate(button('',()=>{
    if(screen.querySelector('.storyPlayer'))return leaveStory()
    if(id==='TP'||isReviewBranch()||isFamilyChat(id))return renderStep(lane,index)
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
     return renderStep(origin.lane,origin.index)
    }
    const parent={T05:'T04',T04:'T09',T19:'T35',T20:'T02',TR:'T35',T25:'T09',A07:'AB3',A08:'AM',A09:'A08',AR:'A07',A11:'AR',AN:'A01',AS:'A08',AM:'AN',T08:lane===3?'T25':'T09',T09:'TF',T10:'T09',T11:'T10',T12:'T09',T13:'T28',T26:'T13',T27:'T13',T28:'T09',T29:'T28',T30:'T28',T31:'T28',T32:'T31',T33:'T32',T36:'T28',T37:'T04',T38:'T35',T44:'TF'}
    if(parent[id])return jump(parent[id])
    if(index&&tracks[lane].ids[index-1][0]===id[0])return move(-1)
    jump(app?'A01':'TH')
   },'walkBack'),[0,app?21:10,29,29])
   back.setAttribute('aria-label','返回上一步')
  }
  standbyControls()
  if(isFamilyChat(id))return drawFamilyChat()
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
   if(state.threads.A09.sent)labelBox([14,282,177,21],'已回复妈妈','sentCaption')
   labelBox([46,124,56,22],state.images.length+' 张照片','sentCaption')
   usePhotos([15,146,175,86])
   labelBox([15,232,174,22],state.text||'','sentCaption')
  }
  drawPhoto()
  if(isPhotoDetail()){
   // The detail artwork predates the reply. Keep its clock at or after the sent message.
   if(state.hasReply)labelBox([3,0,12,10],state.followUp?'15:28':'15:26','foundDay')
   detailControls()
  }
  if(state.found)searchLabels()
  if(id==='T37')talkScreen()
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
   labelBox([17,201,171,27],'妈妈将无法再查看这 '+state.images.length+' 张照片和随附的留言。','sentCaption')
  }
  if(id==='A09'){
   input([10,327,185,56],'message',100,'想对妈妈说什么？')
   labelBox([119,399,62,20],'发送回复','shareLabel')
  }
  if(id==='A09'||id==='AS'){
   labelBox([15,198,175,20],state.text,'sentCaption')
   labelBox([48,60,60,15],state.images.length+' 张照片','sentCaption')
  }
  if(['A05','T06'].includes(id))record()

  if((id==='T02'||id==='T42')&&!state.arrivalVoice.notified){
   state.arrivalVoice.notified=true
   if(!presenter.playing&&state.settings?.['新消息提醒']!==false)photoTalk.offer(screen.querySelector('.arrivalTalk'),'小敏',chatRate())
  }
  if(id==='T02')resumeStandby()
  if((id==='T05'||id==='T40')&&!state.revisiting)sound(detailFile(),id==='T40'?()=>jump('T41'):null)
  if(id==='T23'&&!state.revisiting)sound('yes')
  state.revisiting=false
  if(board.messages)trackNo=0
  if(id==='T11')playList()
  if(id==='T26')narrate(0,0)
  if(id==='T31'&&state.returnToWinter){
   const resume=state.returnToWinter
   delete state.returnToWinter
   narrate(3,3,false,resume)
  }
  if(id==='T32'){winterAudio(state.winterResume);delete state.winterResume}
  if(id==='T12')settings()
  if(id==='T36')memoryScope()
  if(id==='AS'){
   labelBox([8,326,189,37],state.message,'outgoing')
   labelBox([105,393,92,34],'返回相框','blue')
   labelBox([8,393,92,34],'再听回复','msgLink')
  }
  if(id==='A10'){
   const failed=Math.min(2,state.images.length)
   labelBox([9,187,187,19],'第 '+failed+' 张上传中断，请重试','failed')
  }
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
  }
  return rows
 }
 function tabletHome(){
  const third=id==='TF'
  const tile=screen.querySelector('[aria-label="'+(third?photoViews.title:'我的照片')+'"]')
  if(third){
   tile.classList.add('frameTile')
   tile.innerHTML=photoViews.icon+photoViews.title
  }else{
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
   const chat=!i&&control('T10')
   const link=chat||node('span','','查看照片')
   if(chat)link.textContent=((state.hasReply&&!state.followUp?2:3)+(state.extraReplies||0))+' 条聊天记录'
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
   if(action==='month'||action==='T10'||action==='T26'||action==='T13'){
    hit.classList.add('memoryAction',action==='month'||action==='T26'?'listen':'return')
    if(action==='T10'){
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
    if(state.excludedWinter)labelBox([11,262,184,23],'说“从春天讲起”','seasonHint')
    labelBox([11,232,184,23],'点照片听这一季，也可以听完整的一年。','seasonHint')
    labelBox([9,70,188,160],'','seasonSurface')
    board.notes.slice(0,4).forEach(({label,action},i)=>{
     const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
     const [k,date]=narration[3][i]
     hit.classList.add('seasonPhoto')
     if(!action){hit.textContent=label;return}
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
   const caption=disabled?'未使用家人分享':state.empty?'还没有照片':waiting?albumPeriods[i].when:limited?'1 组分享':title
   const range=disabled||state.empty?'':waiting?'待整理':limited?'本周':date
   copy.append(node('b','',label),node('span','',range),node('small','',caption))
   if(waiting){el.append(copy);return}
   if(!disabled&&!state.empty){
    const photo=limited?state.images[0]%8:i===3&&state.excludedWinter?4:cover
    el.append(image(media(photo+'.jpg')))
   }
   el.append(copy,node('span','','›'))
  })
 }
 function resumeStandby(){
  if(tracks[lane]!==standbyTrack||presenter.playing)return
  const arrival=screen.querySelector('.arrivalTalk')
  clearTimeout(timer)
  timer=setTimeout(function resume(){
   if(!arrival.isConnected||audio||state.arrivalVoice.offset||presenter.playing)return
   if(document.hidden||flowMap.open||$('.sampleDialog[open]')||screen.querySelector('.talkOffer,.walkShade')||!$('#flowMenu').hidden){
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
  if(!state.batch||!['T02','T35','T42'].includes(id))return page
  const inbox=demoInbox()
  if(!inbox.rows.length)return page
  const notes=page.notes.map(n=>n.label==='回看照片'?{...n,rect:[76,267,57,32]}:n.label==='回到主页'?{...n,rect:[136,267,58,32]}:n)
  notes.push({label:inbox.label,action:'openInbox',rect:[11,269,62,27],rule:'按分享分组，点一组从第一张没看的照片开始。单看列表不清除提醒，听完语音只清除这条未听标记。'})
  return {...page,notes,clip:'T44',instruction:'点「'+inbox.label+'」选择家人。图上的数字只表示当前组内的照片顺序。打开列表和自动轮播都不会清除待看。'}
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
  for(const label of ['回看照片','回到主页']){
   const el=hit(label)
   el.classList.add('arrivalAux')
   el.innerHTML=standbyLabel(label)
  }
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
  return origin&&tracks[origin.lane].ids[origin.index]==='T35'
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
   listen.textContent='听原声'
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
   const home=screen.querySelector('.walkHit[aria-label="回到主页"]')
   home.classList.add('solid','arrivalMain')
   home.innerHTML=standbyLabel('回到主页')
  }
  if(id==='T03')labelBox([14,225,178,33],'稍后再看','later')
  if(id==='T21'&&state.pendingBoard)labelBox([10,7,64,28],'查看新消息','darkLink')
  if(id==='T02'||id==='T42')arrivalControls()
  if(id==='T20'){
   labelBox([4,204,197,52],'女儿小敏　·　今天 15:20','shareSender')
   labelBox([9,221,187,33],state.text,'detailCaption')
   screen.querySelector('.walkHit[aria-label="听留言"]').classList.add('solid','detailAction','recording')
   detailVoice()
  }
  if(id==='T19'||id==='T20'){
   const chat=screen.querySelector('.walkHit[aria-label="聊天与回复"]')
   chat.classList.add('solid','detailAction','reply')
   chat.textContent='聊天与回复'
   const review=screen.querySelector('.walkHit[aria-label="回看照片"]')
   review.classList.add('solid','reviewLink')
   review.textContent='回看照片'
  }
  if(id==='T38')themeChoices()
  if(id==='T35')showTheme()
  if(id==='T41'){
   const back=screen.querySelector('.walkHit[aria-label="返回待机"]')
   back.classList.add('solid','arrivalMain')
   back.textContent='返回待机'
   labelBox([8,257,189,30],'说「看新照片」或「返回待机」','standbyHint')
  }
  if(['T22','T23','T39','T40','T43'].includes(id))labelBox([11,7,61,28],'返回待机','darkLink')
  if(id!=='TR')return
  const rows=[{sender:'女儿小敏',photo:state.images[0]%8,day:'6 月 14 日',count:state.images.length}]
  if(!state.firstOnly)rows.push(...earlierShares)
  rows.forEach(({sender,photo,day,count=1},i)=>{
   const open=screen.querySelector('.walkHit[data-area="'+i+'"]')
   open.classList.add('reviewEntry')
   const text=node('span','',sender+' · '+(i===rows.length-1&&i?'阳台的绣球':photoNames[photo]))
   text.append(node('small','',day+'　'+count+' 张'))
   open.append(image(media(photo+'.jpg'),photoNames[photo]),text,node('b','','›'))
  })
  const back=screen.querySelector('.walkHit[aria-label="返回待机"]')
  back.classList.add('solid','detailAction','reply')
  back.textContent='返回待机'
 }
 function returnFromTheme(){
  const origin=state.parents?.T38
  if(!origin)return jump('T35')
  delete state.parents.T38
  return renderStep(origin.lane,origin.index)
 }
 function earlierSlide(key){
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
  const theme=state.theme
  if(state.fixedPhoto!=null)return [state.fixedPhoto]
  if(theme===3)return likedPhotos().map(row=>row.share!=null?'share:'+row.share:row.index??'flower')
  // Each key identifies a share, even when two people sent the same image.
  const keys=state.images.map((_,i)=>i)
  if(!state.firstOnly)earlierShares.forEach((share,i)=>keys.push(share.action==='T21'?'flower':'share:'+i))
  if(theme===0)return keys.filter(key=>slideDate(key)===state.themeDay)
  return keys
 }
 function themeChoices(){
  const names=[slideDate(state.themePhoto),'6 月 8 日至 14 日','2026 年 6 月','只放点过红心的照片']
  labelBox([11,34,183,32],'想看哪些照片？','themeQuestion')
  board.notes.forEach(({label},i)=>{
   const el=screen.querySelector('.walkHit[data-area="'+i+'"]')
   if(i===4){
    el.classList.add('allSlides')
    el.textContent=label
    return
   }
   el.classList.add('themeChoice')
   const text=node('span','',label)
   text.append(node('small','',names[i]))
   el.append(text,node('span','','›'))
  })
 }
 function showTheme(){
  const fixed=state.fixedPhoto!=null
  const keys=slideKeys()
  const range=[state.themeDay,'6 月 8 日至 14 日','六月','我的喜欢'][state.theme]||'家人照片'
  const hit=label=>screen.querySelector('.walkHit[aria-label="'+label+'"]')
  function decorate(label,style,text=label){
   const button=hit(label)
   button.classList.add(style)
   if(style==='arrivalMain')button.classList.add('solid')
   button.innerHTML=standbyLabel(text)
   detailLabel(button,text)
   return button
  }
  const next=standbyHeader(fixed?'已固定待机图':range)
  const single=keys.length<2
  const photo=locate(node('img'),framePhoto)
  photo.className='receivedImage'
  const position=single?null:labelBox([155,161,34,15],'','slideCount')
  const caption=labelBox([11,183,183,27],'','slideByline')
  labelBox([15,160,57,17],'查看照片 ›','photoLink')
  decorate('换个主题','arrivalMain')
  if(fixed)decorate('取消固定','arrivalMain')
  else if(!single&&state.settings?.['待机自动轮播']!==false){
   const pause=decorate('停在这张','arrivalMain',state.slidePaused?'继续轮播':'停在这张')
   pause.classList.add('primaryPhoto')
  }
  decorate('回看照片','arrivalAux')
  decorate('回到主页','arrivalAux')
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
  if(hasDetailVoice())return detailVoice()
  const playerStatus=screen.querySelector('.storyProgress')
  if(playerStatus){playerStatus.textContent=text;return}
  if(id==='T21'){
   screen.querySelector('.singleVoiceHint').textContent=text
   return
  }
  if(id==='T02')return
  const top=app?363:id==='T32'?268:265
  if(!el)el=locate(node('div','soundState'),id==='T32'?[0,top,205,17]:[29,top,147,17])
  el.textContent=text
 }
 function pausedTime(a){
  return '已暂停　'+Math.floor(a.currentTime)+' / '+Math.ceil(a.duration||0)+' 秒'
 }
 function sound(file,onEnd,resume){
  clearTimeout(timer)
  if(audio&&playback===file){
   if(audio.paused){
    const current=audio
    current.play().catch(e=>{if(audio===current&&e.name!=='AbortError')notify('请重新点播')})
   }
   else{audio.pause();showProgress('已暂停 · 再点继续')}
   return
  }
  stop()
  playback=file
  const a=audio=new Audio(media(file+'.mp3'))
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
  const voice=file===detailFile()&&(id==='T02'||hasDetailVoice())?state.arrivalVoice:null
  if(voice){
   if(id==='T02')screen.querySelector('.voicePlay').bindVoice(a)
   else if(voice.offset)a.currentTime=voice.offset
   a.addEventListener('pause',()=>{
    if(a.ended||audio!==a)return
    voice.offset=a.currentTime
    if(hasDetailVoice())detailVoice()
   })
   if(hasDetailVoice())a.onplay=()=>{if(audio===a)detailVoice()}
  }
  a.ontimeupdate=()=>{
   if(file==='notice'||a!==audio||a.paused)return
   showProgress((id==='T11'?(trackNo+1)+' / '+board.queue.length+'　':'')+'播放中　'+Math.floor(a.currentTime)+' / '+Math.ceil(a.duration||0)+' 秒')
  }
  a.onended=()=>{
   if(audio!==a)return
   audio=null
   if(voice){voice.heard=true;voice.offset=0}
   if(id==='T02'&&state.batch&&!demoInbox().rows.length)return renderStep(lane,index)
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
   const control=player?.querySelector('.storyRow button')||(id==='T32'?screen.querySelector('[aria-label="暂停或继续"]'):null)
   if(control||board?.sequence){
    if(control)control.textContent=a.currentTime?'继续':'开始播放'
    if(board?.sequence)sequenceButtons(false)
    showProgress(e.name==='NotAllowedError'?'点按播放':'暂时无法播放，请重试')
    if(e.name==='NotAllowedError')return
   }
   audio=null
   if(hasDetailVoice())detailVoice()
   if(id==='T02')resumeStandby()
   notify('请点播放按钮试听')
  })
 }
 // Build the displayed rows and the audio queue from the same share.
 // A photo with no recording never acquires a voice when a reply arrives.
 function threadBoard(page,key){
  const first=key==='TE'
  const caption=state.found?.caption,reply=state.found?.reply||'reply'
  const text=state.text||(!state.noAudio&&!state.typed?'妈，您教我们做的风筝飞起来了！':'')
  const messages=[
   caption?{who:'小敏',time:'6 月 20 日',text,file:'june-caption'}:{who:'小敏',time:'15:20',text,file:state.noAudio?null:'kite',seconds:6},
   {who:'我',time:caption?'刚刚':'15:26',file:reply,seconds:5}
  ]
  if(!first)messages.push({who:'小敏',time:'15:28',text:state.message,file:state.message==='好呀，那就周六见。'?'yes':null})
  for(let n=0;n<(state.extraReplies||0);n++)messages.push({who:'我',time:'刚刚',file:reply,seconds:5})
  const queue=messages.filter(m=>m.file||m.text)
  const notes=page.notes.slice()
  const changed=state.noAudio||state.extraReplies||!!state.found
  if(key==='T11'){
   notes[1]={...notes[1],rule:'按时间回听这一组，文字由小林朗读，没有留言的照片直接略过。'}
  }else{
   const labels=[caption?'小敏的配文':state.noAudio?'小敏的照片':first?'小敏的原声':'女儿的留言','妈妈的回复']
   if(!first)labels.push('小林朗读文字')
   const rows=messages.map((m,n)=>{
    const label=labels[n]||'追加回复 '+(n+1-labels.length)
    const rule=m.file===reply?'只点播选中的 5 秒回复。':m.seconds&&!state.noAudio?'点播小敏随照片发来的原声。':m.text?'只有文字，点按由小林朗读。':'这组照片没有附带文字或录音。'
    return {rect:null,label,rule,action:m.file||m.text?'message:'+n:null}
   })
   notes.splice(1,notes.length-3,...rows)
   notes[notes.length-2]={...notes.at(-2),rule:'从头按时间播放本组可听的留言，播完停止。'}
  }
  const count=messages.length+' 条消息'
  const context=changed?{title:key==='T11'?'回听本组留言':'和小敏的聊天',clip:key==='T11'?'T11':'3-T08',
   instruction:'这组照片下共有 '+count+'。'+(state.noAudio?'原分享没有录音。':'')+(key==='T11'?'听完停在本组。':'点一条听一条，「全部播放」按时间回听。')}:{}
  return {...page,...context,notes,messages,queue}
 }
 function renderThread(){
  const hit=action=>screen.querySelector('.walkHit[data-area="'+board.notes.findIndex(n=>n.action===action)+'"]')
  const list=locate(node('div','threadRows'),[0,81,205,183])
  const images=state.images
  labelBox([44,47,116,28],(images[0]===0?'放风筝的照片':photoNames[images[0]%8])+'\n'+(state.found?.date||'6 月 14 日')+'  ·  共 '+images.length+' 张','threadTitle')
  board.messages.forEach((m,n)=>{
   const row=id==='T11'?node('div',''):screen.querySelector('.walkHit[data-area="'+(n+1)+'"]')
   row.classList.add('threadMessage')
   const who=node('span','threadWho')
   who.append(node('b','',m.who),node('small','',m.time))
   row.append(who)
   if(m.text||!m.file)row.append(node('span','',m.text||'分享了照片'))
   if(m.file==='june-caption')row.append(node('span','threadVoice','▶　小林读配文　3 秒'))
   if(m.file&&m.seconds)row.append(node('span','threadVoice',(id==='T11'?'':'▶　')+(m.who==='我'?'我的回复':'语音留言')+'　'+m.seconds+' 秒'))
   list.append(row)
  })
  if(state.extraReplies&&id!=='T11')list.scrollTop=list.scrollHeight
  if(id==='T11'||id==='TE'){
   const play=hit('playlist')
   play.classList.add('solid','sequenceToggle')
   play.textContent='全部播放'
   if(id==='T11')hit('skip').classList.add('solid','sequenceNext')
  }
 }
 function sequenceButtons(playing){
  if(id!=='T11'&&id!=='TE')return
  const toggle=screen.querySelector('.sequenceToggle'),next=screen.querySelector('.sequenceNext')
  const end=trackNo>=board.queue.length
  toggle.textContent=end?'再听一次':playing?'暂停':'继续'
  if(next){
   next.textContent=trackNo>=board.queue.length-1?'结束播放':'下一条'
   detailLabel(next,next.textContent)
   next.disabled=end
  }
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
 // The June 20 group has no recorded demo audio. Model each row separately,
 // without replaying the June 14 reply or exposing the private album narration.
 function reunionControls(){
  board.notes.forEach(({action,label},i)=>{
   if(!action?.startsWith('reunion:'))return
   const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
   const seconds=Number(action.split(':')[1])
   let elapsed=0
   const paint=playing=>{
    const title=label==='已发给妈妈'?'已发送 · '+state.reunionSent+' 条':'示例语音'
    const status=playing?'暂停':elapsed===seconds?'重听':elapsed?'继续':title
    hit.textContent=(playing?'Ⅱ　':'▶　')+status+'　'+(elapsed?elapsed+' / ':'')+seconds+' 秒'
    hit.setAttribute('aria-pressed',String(playing))
   }
   hit.classList.add('solid','reunionVoice')
   paint(false)
   hit.toggleVoice=()=>{
    const wasPlaying=hit.getAttribute('aria-pressed')==='true'
    stop()
    if(wasPlaying)return
    if(elapsed===seconds)elapsed=0
    board.pauseReunion=()=>{paint(false);delete board.pauseReunion}
    paint(true)
    sampleTimer=setInterval(()=>{
     elapsed++
     if(elapsed===seconds)stop()
     else paint(true)
    },1000)
   }
  })
 }
 function sample(){
  stop()
  let n=id==='T21'?state.flowerOffset||0:0
  const duration=id==='T33'?5:8
  showProgress('播放中　'+n+' / '+duration+' 秒')
  sampleTimer=setInterval(()=>{
   showProgress('播放中　'+(++n)+' / '+duration+' 秒')
   if(id==='T21')state.flowerOffset=n>=duration?0:n
   if(n>=duration){clearInterval(sampleTimer);showProgress('已听完')}
  },1000)
 }
 function winterAudio(resume){
  const control=screen.querySelector('[aria-label="暂停或继续"]')
  control.classList.add('solid')
  if(resume?.ended){control.textContent='再听一次';showProgress('已听完');return}
  const saved=Number(control.dataset.offset)
  delete control.dataset.offset
  sound('story33',()=>{control.textContent='再听一次'},resume)
  if(saved&&audio)audio.currentTime=saved
  control.textContent=audio.paused?'继续':'暂停'
  const playing=audio
  playing.onpause=()=>{control.textContent=playing.ended?'再听一次':'继续'}
  playing.onplay=()=>{control.textContent='暂停'}
 }
 function reportStory(period){
  return period===3&&state.excludedWinter?narration[3].slice(0,3):narration[period]
 }
 // Opening a source from a player suspends that exact scene. Only a static
 // card starts a new single-scene player.
 function storySource(period,j,toggle){
  const [k,date,title,text,origin]=reportStory(period)[j]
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
  if(period===3&&j===3)p.option('查看冬天的原声',()=>{
   if(owner)state.returnToWinter={offset:audio?.currentTime||Number(owner.dataset.offset)||0}
   jump('T33')
  })
  if(period===3&&j===3)p.card.classList.add('winterSource')
  if(owner)p.card.querySelector('button').focus({preventScroll:true})
 }
 function storyFromList(){
  return id==='T27'||id==='T26'&&tracks[lane].ids[state.parents?.T26?.index]==='T27'
 }
 function leaveStory(){
  if(id!=='T26')return renderStep(lane,index)
  const origin=state.parents?.T26
  delete state.parents?.T26
  if(origin)return renderStep(origin.lane,origin.index)
  jump('T13')
 }
 function narrate(period,j,single=false,resume){
  stop()
  const seq=reportStory(period)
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
   const all=button('看全部照片',()=>{delete state.parents?.T26;jump('T27')})
   controls.append(all)
   markers.push([all,'看全部照片','结束播放，查看本周全部照片。'])
  }
  if(id!=='T26'){
   const link=screen.querySelector('.walkHit[aria-label="时光相册"]')
   if(link)markers.push([link,'时光相册','停止播放并返回回顾目录。'])
  }
  pageMarkers.bind(screen,markers.map(([anchor,label,rule])=>({anchor,label,rule})),true)
  details.querySelector('.walkPath')?.remove()
  const report=albumPeriods[period].name
  const from=list?'本周照片列表':report
  const route=[from+' → '+(single?'听这一幕':'连续播放'),
   '「查看出处」→ 暂停，核对后可从原处继续听','返回或听完 → '+from]
  if(period!==0)route.push('「时光相册」→ 回顾目录')
  drawPath(route)
  if(resume)toggle.textContent='继续'
  sound(el.dataset.file,end,resume)
 }
 function memoryScope(){
  state.temp={...state.settings}
  const hints=['收到的照片、留言和回复','只用您选中的对话片段']
  labelBox([9,36,187,26],'用哪些内容讲故事？','scopeQuestion')
  labelBox([8,190,189,24],'只有您能看，不会自动发给家人。','scopePrivacy')
  labelBox([8,212,189,18],'您可以随时查看来源或移除内容。','scopeHelp')
  labelBox([8,264,189,18],'说“小林，返回时光相册”','scopeVoice')
  board.notes.forEach(({action,label},i)=>{
   const hit=screen.querySelector('.walkHit[data-area="'+i+'"]')
   if(action!=='toggle'){
    hit.classList.add('solid','scopeAction',action==='saveScope'?'save':'cancel')
    hit.textContent=label
    return
   }
   state.temp[label]??=i===0
   hit.classList.add('solid','careSwitch','scopeRow')
   hit.setAttribute('role','switch')
   hit.setAttribute('aria-checked',String(state.temp[label]))
   const hint=node('small','',hints[i])
   hint.id='scope-hint-'+i
   hit.setAttribute('aria-describedby',hint.id)
   hit.append(node('b','',label),hint,node('i'))
  })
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
  return photoTalk.compose(currentPhoto(),state.text,!state.noAudio&&!state.found?.caption,'小敏')
 }
 function talkScreen(){
  const talk=currentTalk()
  const back=screen.querySelector('.walkBack')
  if(board.standbySource){
   back.hidden=true
   screen.append(node('div','arrivalBase'))
  }
  const hit=label=>screen.querySelector('.walkHit[aria-label="'+label+'"]')
  hit('再讲一遍').dataset.talkControl=''
  const message=labelBox(board.notes[1].rect,'','talkText')
  message.append(node('span','',talk.scene))
  if(talk.family)message.append(node('span','familyLine',talk.family))
  labelBox(board.notes[2].rect,talk.invite,'talkInvite')
  for(const [label,kind] of [['再讲一遍','replay'],['回到对话','chat'],['回复小敏','reply']]){
   const el=hit(label)
   el.classList.add('solid','detailAction',kind)
   el.textContent=label
  }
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
  if(state.found&&origin.page==='TE')return renderStep(origin.lane,origin.index,'TE')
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
  if(source==='T02'||source==='T42'){
   state.parents.T04=origin||{lane:0,index:tracks[0].ids.indexOf('T02')}
  }else if(origin)return renderStep(origin.lane,tracks[origin.lane].ids.indexOf('T04'))
  jump('T04')
 }
 function requestTalk(){
  jump('T37')
  screen.querySelector('[data-talk-control]').toggleTalk()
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
   if(cmd==='T08'&&id==='T07'){
    if(state.followUp||state.hasReply)state.extraReplies=(state.extraReplies||0)+1
    if(state.albumVisit||['TE','T10'].includes(state.parents?.T06?.page)){
     state.early=false
     state.hasReply=true
     returnFromReply()
     photoViews.replySent(screen,'小敏')
     return
    }
   }
   if(cmd==='T10'&&state.hasReply&&!state.followUp&&!state.smiles)return jump('TE')
   if(cmd==='T37'&&(isPhotoDetail()||id==='T02'||id==='T42'))return requestTalk()
   if(isPhotoDetail()&&cmd==='T05'&&audio&&playback===detailFile())return sound(detailFile())
   if(id==='TF'&&cmd==='TH'&&tracks[lane].ids[index-1]==='TH')return move(-1)
   if(id==='T28'&&cmd==='T09')return screen.querySelector('.walkBack').click()
   if(id==='T03'&&cmd==='TH')return renderStep(1,tracks[1].ids.lastIndexOf('TH'))
   if((id==='T28'||id==='T09')&&cmd===id)return
   if(id==='TF'&&cmd==='T09'){
    state.onlyLiked=false
    if(state.deferred&&!state.firstOnly)return jump('T44')
   }
   if(['T03','T44'].includes(id)&&['T04','T09'].includes(cmd))state.deferred=false
   if((id==='T02'||id==='T42')&&cmd==='TH')state.deferred=true
   if(id==='T38'&&label==='显示全部'){state.slidePaused=false;state.fixedPhoto=state.theme=undefined}
   if(cmd==='T35'){
    if(state.empty)return jump('T01')
    if(id==='T02'||id==='T42')state.themePhoto=state.photo
    if(id==='T38'&&state.parents?.T38)return returnFromTheme()
    if(isReviewBranch()&&['T20','T02'].includes(tracks[lane].ids[index]))state.themePhoto=state.photo
    if(['T21','T22','T23','T39','T40','T41','T43'].includes(id))state.themePhoto='flower'
   }
   if(cmd==='T21'&&label==='听这张的'){
    state.pendingBoard=id
    jump('T21')
    return sample()
   }
   if(cmd==='A09'&&state.threads.A09.sent)return jump('AS')
   if(isPhotoDetail()&&cmd==='T10'&&state.smiles){
    stop()
    refreshDetail()
    const history=panel('这组照片的聊天记录')
    history.card.append(node('p','','小敏　'+state.text))
    history.card.append(node('p','','我　'+'😊'.repeat(state.smiles)))
    if(!state.early&&(!state.firstOnly||state.hasReply))history.option('查看之前的对话',()=>jump('T10'))
    return
   }
   if(['A07','A15'].includes(id)&&cmd==='A03'){
    state={...draft(),settings:state.settings}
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
   case 'sample':return sample()
   case 'sound':
    if(id==='T07'&&arg==='reply'&&state.found)return sound(state.found.reply)
    if(id==='T32')return winterAudio()
    if(arg==='yes'&&state.message!=='好呀，那就周六见。')return read(state.message)
    return sound(arg,id==='T40'?()=>jump('T41'):null)
   case 'readChat':return read(state.message)
   case 'redo':return choices('语音留言',[['重新录制',()=>{state.rerecord=true;jump('A05')}],['移除留言',()=>{jump('A04')}]])
   case 'voiceChat':return choices('给妈妈发语音',[['试听 6 秒',()=>sound('kite')],['发送给妈妈',()=>jump('T43')]])
   case 'narrate':return screen.querySelector('[data-talk-control]').toggleTalk()
   case 'returnToChat':return talkConversation()
   case 'cancelReply':return returnFromReply()
   case 'favorite':{
    const k=state.images[state.photo]
    state.likes=state.likes.includes(k)?state.likes.filter(v=>v!==k):[...state.likes,k]
    refreshDetail()
    notify(state.likes.includes(k)?'已加入「分享记录」里的「我的喜欢」':'已从「我的喜欢」移除')
    return
   }
   case 'backList':{
    const origin=state.parents?.T21
    if(origin)return renderStep(origin.lane,origin.index)
    return jump('TR')
   }
   case 'zoom':
    if(id==='A15')stop()
    if(['T21','T22','T23','T39','T40','T41','T43','T01'].includes(id))return showPhoto(3)
    return showPhoto(id==='T32'?7:id==='A15'?5:currentPhoto())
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
    if(m.who==='我'&&playback===m.file&&board.lastMessage!==arg)stop()
    board.lastMessage=arg
    return sound(m.file)
   }
   case 'playlist':if(trackNo>=board.queue.length)trackNo=0;return playList()
   case 'skip':stop();trackNo++;return playList()
   case 'rate':return pickSetting(i,['慢','正常','快'])
   case 'interval':return pickSetting(i,['10 秒','15 秒','30 秒','60 秒'])
   case 'toggle':{
    state.temp[label]=!state.temp[label]
    screen.querySelector('.walkHit[data-area="'+i+'"]').setAttribute('aria-checked',String(state.temp[label]))
    return
   }
   case 'quiet':return notify('跟随系统免打扰时段，保持黑屏与静音')
   case 'saveSettings':case 'saveScope':
    state.settings={...state.temp}
    jump(cmd==='saveSettings'&&state.settings['待机自动轮播']?(state.empty?'T01':'T35'):cmd==='saveSettings'?'T09':'T28')
    return notify('已保存')
   case 'noAlbum':return notify(state.empty?'还没有可回顾的照片':'请先在记忆范围中开启家人分享')
   case 'waitingAlbum':return notify(albumPeriods.find(p=>p.name===label).when+'。可在「演示数据」中体验已整理的回忆。')
   case 'singleAlbum':{
    const p=panel(albumPeriods[0].name)
    p.card.append(image(media(state.images[0]%8+'.jpg')),node('span','',state.text||'家人分享的照片'))
    p.option('看这组照片',()=>jump(state.noAudio?'T04':'T20'))
    return
   }
   case 'exclude':
    return choices('不再用这段生成记忆？',[['点按确认',()=>{
     state.excludedWinter=true
     jump('T31')
     notify('已更新年度记忆，原照片和留言仍保留')
    }]])
   case 'fixPhoto':return toggleStandbyPhoto(screen.querySelector('.walkHit[data-area="'+i+'"]'),id==='T21'?'flower':state.photo)
   case 'unfixPhoto':
    delete state.fixedPhoto
    return renderStep(lane,index)
   case 'theme':
    if(arg==='3'&&!likedPhotos().length)return notify('还没有喜欢的照片，请换个主题')
    delete state.fixedPhoto
    state.slidePaused=false
    if(arg==='0')state.themeDay=slideDate(state.themePhoto)
    state.theme=Number(arg)
    return returnFromTheme()
   case 'openSlide':
    if(earlierSlide(state.themePhoto))return sharePreview(Number(state.themePhoto.slice(6)))
    if(state.themePhoto==='flower')return jump('T21')
    state.photo=state.themePhoto
    if(state.noAudio)return jump('T04')
    return jump(state.firstOnly&&!state.hasReply?'T20':'T19')
   case 'reviewKite':{
    const origin=state.parents?.TR
    if(id==='TR'&&origin&&tracks[origin.lane].ids[origin.index]==='T19')return screen.querySelector('.walkBack').click()
    return jump(state.noAudio?'T04':state.firstOnly&&!state.hasReply?'T20':'T19')
   }
   case 'nextSlide':return screen.querySelector('.slideNext').advance()
   case 'openInbox':return openInbox()
   case 'nextArrival':
    state.themePhoto=(state.photo+1)%state.images.length
    return jump('T35')
   case 'pauseSlides':
    state.slidePaused=!state.slidePaused
    return renderStep(lane,index)
   case 'findKite':return chooseKite(arg)
   case 'springPhoto':return showPhoto(4)
   case 'scenery':state.scenery=!state.scenery;return renderStep(lane,index)
   case 'source':return storySource(id==='T27'?0:reportCodes.indexOf(id),Number(arg))
   case 'chapter':return narrate(2,Number(arg),true)
   case 'quarterPick':case 'yearPick':{
    const period=cmd==='quarterPick'?2:3
    return choices('想看哪张照片？',reportStory(period).map(([,date,title],j)=>[date+' · '+title,()=>storySource(period,j)]))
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
