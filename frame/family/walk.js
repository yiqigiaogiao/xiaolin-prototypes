// Route previews through their actual walkthrough step so the dock, presenter,
// device state and return stack keep using the same scenario.
function familyEntry(key){
 if(!familyTime.keys.includes(key))return false
 const p=familyTime.periods.findIndex(period=>key.startsWith(period))
 const target=key==='week-list'?'T27':p>=0?reportCodes[p]:({
  feed:'T09',listen:'T25',results:'T25',photo:'T04',talk:'T37',settings:'T12',preview:'T12',picker:'T12',
  standby:'T35',scope:'T12',album:'T28',playing:'T26',paused:'T26',incoming:'T35',single:'T02',
  two:'T02',three:'T02','two-message':'T02','three-message':'T02'
 })[key]
 const l=target==='T25'?3:['T12','T35','T02'].includes(target)?1:['T04','T37','T09'].includes(target)?0:albumLane
 const preset={familyEntry:key,firstOnly:false,early:false}
 if(target==='T02')preset.arrivalPreview=key
 if(key==='single')preset.showArrival=true
 if(target==='T02'&&key!=='single')preset.batch={viewed:[],others:key.startsWith('two')?[false]:[false,false]}
 startTrack(l,tracks[l].ids.indexOf(target),null,preset)
 history.replaceState(null,'','#v1.6/family/'+key)
 return true
}
// Next, tapping the photo and selecting the detail step all open the visible share.
function openDelivery(){
 screen.querySelector('.ftPage [aria-label="查看照片"]').click()
}
function receivedFrame(){
 return tracks[lane]===standbyTrack&&id==='T02'&&!state.batch&&!state.showArrival
}
function arrivalCount(code=id){
 if(code==='T42')return 1
 if(state.batch)return 1+state.batch.others.length
 if(state.newShare)return 1
 // The default standby demo models two deliveries, even if the first contains several photos.
 return code==='T02A'||receivedFrame()?2:1
}
const standbyShares=[null,0,1,null,2,null]
const standbyImages=[0,6,4,5,2,7]
const standbyFixedKeys=standbyShares.map((share,k)=>share!=null?'share:'+share:'standby:'+k)
const recordIdentity=item=>item.sender+'|'+item.date+'|'+item.caption
function standbyRecord(k){
 const share=standbyShares[k]
 const row=earlierShares[share]
 const caption=row?.text||[firstShare.text,'','','翻出一张老照片，您还记得是哪年拍的吗？','','今天天气好，我们俩一起拍了张照片。'][k]
 return {sender:row?.sender||familyTime.senders[k],date:row?row.day+' '+row.time:k===0?'今天 15:20':familyDay(),
  caption,share,standbyKey:k,src:familyTime.picture(k),art:familyTime.photos[k]+'.png'}
}
// The same share can be opened from standby, the feed or an album.
function enterFamilyRecord(item,after,standby=false){
 const art=item.art?.split('.')[0]
 const seed=item.original!=null?Number(item.original):standbyImages[familyTime.photos.indexOf(art)]??0
 const previous=state
 if(item.share!=null)previous.readShares[item.share]=true
 else if(item.standbyKey===0||art==='kite')previous.readShares.first=true
 const identity=recordIdentity(item)
 previous.familyRecords??={}
 const fixedKey=item.share!=null?'share:'+item.share:item.standbyKey?standbyFixedKeys[item.standbyKey]:null
 const visit={previous,identity,fixedKey,after}
 state={...draft(),settings:previous.settings,photo:item.photoIndex||0,images:art==='kite'?[0,item.grass?.original??1]:[seed],text:item.caption,
  noAudio:art!=='kite',early:art!=='kite',followUp:art==='kite',...previous.familyRecords[identity],
  familyItem:item}
 if(item.share!=null)state.likes=previous.likedShares?.includes(item.share)?[seed]:[]
 if(fixedKey)state.fixedPhoto=previous.fixedPhoto===fixedKey?0:undefined
 if(standby){
  state.standbyVisit=visit
  state.parents=previous.parents??={}
 }else state.albumVisit={...visit,path:[]}
}
function zoomFamilyPhoto(src,crop,ratio='232/188'){
 const box=panel('查看原图')
 const img=image(src,'分享照片')
 if(!crop)return box.card.append(img)
 const frame=node('div','')
 frame.style.cssText='position:relative;overflow:hidden;width:100%;aspect-ratio:'+ratio
 img.style.cssText=crop+';max-width:none;max-height:none'
 frame.append(img)
 box.card.append(frame)
}
function firstFrame(){
 if(state.batch||state.showArrival)return false
 if(id==='T02')return lane===0
 if(tracks[lane]!==standbyTrack||id!=='T35'||!state.firstOnly)return false
 return state.images.length>1&&state.fixedPhoto==null&&!state.settings?.photos?.length
}
function mountFamily(){
 const key=state.familyEntry
 delete state.familyEntry
 if(app||!id)return
 const ft=familyTime
 const native=sel=>screen.querySelector(sel)
 const hit=action=>native('.walkHit[data-area="'+board.notes.findIndex(n=>n.action===action)+'"]')
 const click=el=>()=>el?.click()
 const back=click(native('.walkBack'))
 const map=(el,anchor)=>pageMarkers.retarget(screen,el,anchor)
 // Keep secondary routes attached to the current scene, including the
 // original handlers that carry the selected photo and the return path.
 let more
 function show(name){
  const v=ft.mount(screen,name)
  const [clock,day]=v.all('p')
  if(clock?.textContent==='9:41'&&day?.textContent==='Mon Jun 10'){
   v.text(clock,familyClock())
   v.text(day,familyDay())
  }
  if(!more){
   more=button('更多操作',()=>{
    if(native('.walkShade'))return
    const current=native('.ftPage')
    const player=native('.storyPlayer')
    const items=new Map()
    const add=(label,el)=>{
     if(el&&!el.disabled&&!el.hidden&&el.getAttribute('aria-disabled')!=='true')items.set(label,click(el))
    }
    if(player){
     add('查看本幕原图',player.querySelector('.storyPicture'))
     for(const el of player.querySelectorAll('.storyRow button'))add(el.textContent,el)
     items.set('结束讲述',leaveStory)
    }else if(id==='T02'&&firstFrame()){
     items.set('模拟收到新分享',()=>jump('T02A'))
     items.set('返回主页',()=>jump('TF'))
    }else if(id==='T12'||(current.dataset.view.endsWith('-list')&&id!=='T27')){
     for(const el of current.querySelectorAll('[role="button"],[role="switch"]')){
      add(el.getAttribute('aria-label'),el)
     }
    }else{
     board.notes.forEach(({action,label},j)=>{
      if(!action||action===id)return
      if((isDelivery()||id==='T42')&&(action==='T20'||action==='T04')&&!firstFrame()){
       add(label,current.querySelector('[aria-label="查看照片"]'))
       return
      }
      if(action==='sound:kite'&&isDelivery()&&!firstFrame()){
       add('听留言',current.querySelector('[aria-label="听留言"]'))
       return
      }
      if(action==='nextSlide'||action==='nextArrival'){
       const dots=current.querySelectorAll('[data-part^="轮播进度"] > [aria-pressed]:not([hidden])')
       const active=Array.from(dots).findIndex(dot=>dot.getAttribute('aria-pressed')==='true')
       if(dots.length>1)add(label,dots[(active+1)%dots.length])
       return
      }
      if(action==='openSlide'){
       add(label,current.querySelector('[aria-label="查看照片"]'))
       return
      }
      const el=native('.walkHit[data-area="'+j+'"]')
      add(el?.getAttribute('aria-label')||label,el)
     })
    }
    if(id==='T19'&&hit('TE'))items.set('听聊天记录',()=>{jump('TE');if(id==='TE')playList()})
    if(current.dataset.view==='photo'&&isPhotoDetail()){
     const chat=current.querySelector('[aria-label="聊天记录"]')
     if(chat)items.set('聊天记录',click(chat))
    }
    if(items.size)choices('更多操作',[...items])
   })
   more.setAttribute('aria-haspopup','dialog')
   more.className='familyMore'
   $('#walkTools').append(more)
  }
  return v
 }
 function bindTalk(v,get=currentTalk){
  photoTalk.inline(v,ft,()=>{
   const photos=state.arrivalVoice.photos??={}
   const memory=photos[state.photo]??={}
   return {story:get(),memory,rate:chatRate()}
  },stop,notify)
 }
 const period=reportCodes.indexOf(id)
 function explain(title,tip){
  const head=details.querySelector(':scope > strong')
  if(head)head.textContent=title
  const intro=details.querySelector('.walkIntro')
  if(intro)intro.textContent=tip
  $('#flowHint').textContent=tip
 }
 function path(lines){
  details.querySelector('.walkPath')?.remove()
  drawPath(lines)
 }
 function describe(entries){
  pageMarkers.bind(screen,entries.filter(([el])=>el&&!el.closest('[hidden]')).map(([anchor,rule,label])=>({
   anchor,label:label||anchor.getAttribute('aria-label'),rule
  })),true)
 }
 function record(item,after){
  enterFamilyRecord(item,after)
  visitPage('T04')
 }
 function earlierDetail(i){
  const row=earlierShares[i]
  record({sender:row.sender,date:row.day+' '+row.time,caption:row.text,share:i,
   art:['autumn.png','wrapping.png','dumplings.png'][i],src:media(row.photo+'.jpg')})
 }
 function records(i){
  const v=show(ft.periods[i]+'-list')
  details.querySelector('.albumRules')?.remove()
  const restore=()=>{delete state.familyList;renderStep(lane,index)}
  v.back(id==='T27'?()=>{delete state.familyList;back()}:restore)
  const scroll=v.find('.ftScroll')
  const rows=ft.list(v,item=>{
   state.familyList={i,offset:scroll.scrollTop}
   record(item)
  })
  if(state.familyList?.i===i)scroll.scrollTop=state.familyList.offset
  explain(albumStories[i].photosLabel,'本期共 '+rows.length+' 组分享，按收图时间从新到旧排列。未选入故事的分享也能查看。点开一组查看照片和留言，返回保留列表位置。')
  path([albumPeriods[i].name+' → 右上角「'+albumStories[i].photosLabel+'」','点开一组查看照片和留言，返回保留列表位置','左上角返回'+albumPeriods[i].name])
  pageMarkers.bind(screen,rows.map(el=>({anchor:el,label:el.getAttribute('aria-label'),rule:'打开本组的照片和留言，返回时保留浏览位置。'})),true)
 }
 function results(listening){
  const v=show(listening?'listen':'results')
  const listeningStep=id==='T09'&&lane===3
  const feed=()=>{
   if(listeningStep)state.dismissListening=true
   jump('T09')
  }
  v.back(feed)
  const rows=listening?['女儿小敏','儿子小刚','女婿建国'].map((name,i)=>{
   const el=v.part('分享记录/'+name)
   return v.on(el,name,()=>{
    if(i===0)return chooseKite('june14',true)
    earlierDetail(i-1)
   })
  }):Object.entries(kiteResults).map(([key,result],i)=>{
   const list=v.part('匹配记录/卡片列表')
   const el=i?list.firstElementChild.cloneNode(true):list.firstElementChild
   if(i)list.append(el)
   const [sender,date,caption]=v.all('p',el)
   v.text(sender,firstShare.sender)
   v.text(date,result.date)
   v.text(caption,result.text)
   ft.replacePhoto(v.find('img',el),media(result.images[0]+'.jpg'))
   return v.on(el,result.date,()=>chooseKite(key))
  })
  if(listening){
   v.on('设置/入口','家人时光设置',()=>jump('T12'))
   v.on('时光相册/未选中','时光相册',()=>jump('T28'))
   v.on('分享记录/选中','分享记录',feed)
   v.on('全部/选中','全部',feed)
   v.on('我的喜欢/筛选','我喜欢的',()=>{state.onlyLiked=true;jump('T09')})
   const finish=()=>listeningStep?jump('T25'):results(false)
   v.on('语音状态/底部悬浮聆听面板','完成聆听',finish)
   if(listeningStep){
    scenario('完成聆听',finish)
    explain('从家人照片里找风筝','正在聆听。点底部聆听面板或「下一步」查看查找结果。点照片可直接查看分享。')
   }else{
    explain('正在聆听','模拟语音找照片，稍后显示查找结果。点聆听面板可直接查看。')
    v.after(3000,finish)
   }
  }else{
   v.text(v.part('查找内容'),'您说「'+kiteRequest+'」')
   v.text(v.find('p',v.part('匹配条数')),'找到 '+rows.length+' 条相关分享')
   explain('查找结果','显示刚才说的「'+kiteRequest+'」和匹配的两组风筝照片。点照片听这组留言，或选「听最近的」。')
  }
  path(listening?['语音唤醒 → 正在聆听',listeningStep?'点聆听面板或「下一步」→ 查找结果':'点聆听面板或等待 3 秒 → 查找结果','返回 → 分享记录']:['语音查找 → 查找结果','点卡片 → 对应的照片和留言','返回 → 分享记录'])
  describe([
   [listening&&v.part('语音状态/底部悬浮聆听面板'),'保留当前列表，点面板结束聆听并查看匹配的照片。','正在聆听'],
   ...rows.map(el=>[el,'点卡片查看这位家人的照片和留言。查找结果不改变分享记录的顺序。'])
  ])
 }
 if(id==='T25'){
  const listening=state.familyListening||key==='listen'
  delete state.familyListening
  scenario('正在聆听',()=>results(true))
  for(const [label,k]of [['6 月 14 日','june14'],['6 月 20 日','june20'],['听最近的','june20']])scenario(label,()=>chooseKite(k))
  results(listening)
  return
 }
 if(id==='T09'){
  if(lane===3&&!state.onlyLiked&&!state.dismissListening&&!state.empty)return results(true)
  delete state.dismissListening
  const voice=()=>{state.familyListening=true;jump('T25')}
  scenario('语音找照片',voice)
  const liked=!!state.onlyLiked
  const offset=liked?'likedScroll':'shareScroll'
  const rows=[]
  if(!state.empty&&liked){
   likedPhotos().forEach(({k,name,day,share,index,standby},i)=>{
    if(standby){
     rows.push({sender:name,day,time:day,caption:standby.caption,src:standby.src,target:hit('liked:'+i)})
     return
    }
    const source=index!=null?null:share!=null?earlierShares[share]:earlierShares.find(row=>row.action==='T21')
    const caption=source?source.text:state.text||(state.noAudio?'分享了照片':state.typed?'发来一条语音':firstShare.text)
    rows.push({sender:name,day,time:day||'今天',caption,src:media(k+'.jpg'),share,target:hit('liked:'+i)})
   })
  }else if(!state.empty){
   const first=hit('reviewKite')||hit('T04')
   rows.push({sender:firstShare.sender,day:'今天',time:firstShare.time,caption:state.text||(state.noAudio?'分享了照片':state.typed?'发来一条语音':firstShare.text),src:media(state.images[0]%8+'.jpg'),target:first})
   if(!state.firstOnly)earlierShares.forEach((item,i)=>rows.push({...item,caption:item.text,src:media(item.photo+'.jpg'),share:item.action?undefined:i,target:hit(item.action||'share:'+i)}))
  }
  if(!liked&&familyDay()==='6月10日'&&rows.length>1){
   const flower=rows.findIndex(row=>row.action==='T21')
   if(flower>=0){
    const [row]=rows.splice(flower,1)
    row.day='今天'
    const yesterday=rows.findIndex(r=>r.day==='昨天')
    rows.splice(yesterday<0?rows.length:yesterday,0,row)
   }
  }
  rows.forEach((row,i)=>{
   row.read=row.action==='T21'||liked||row.day!=='今天'||!!state.readShares[i===0?'first':row.share]
   row.open=row.share==null?click(row.target):()=>earlierDetail(row.share)
  })
  if(hit('T35'))scenario('待机相框',click(hit('T35')))
  const actions=[hit('T01')].filter(Boolean)
  const ui=ft.feed(show('feed'),{rows,liked,back,settings:()=>jump('T12'),album:click(hit('T28')),
   filter:value=>hit(value?'filter:liked':'filter:all').click(),offset:state[offset],save:value=>state[offset]=value,
   actions:actions.map(el=>[el.textContent||el.getAttribute('aria-label'),click(el)])})
  describe([
   [ui.controls[0],'调整待机相框、提醒、聊天语速和记忆范围。保存后回到当前入口。'],
   [ui.controls[1],'按收图日期从新到旧排列，同一天的分享放在一起。点此回到列表顶部。'],
   [ui.controls[2],'查看周、月、季、年回忆。回忆按收图时间归档。'],
   [ui.controls[3],'打开详情后，该条分享变为已读。滑动列表和待机轮播不改变状态。每张照片的待看和语音的未听状态单独记录。'],
   [ui.controls[4],'按单张照片筛选，仅本人可见。仍显示对应的文字，取消喜欢后移出此列表。'],
   ...ui.rows.map((el,i)=>[el,liked?'打开这张照片所在的分享，返回保留筛选和位置。':'查看这组照片、配文和留言，返回保留列表位置。',rows[i].sender+' · '+rows[i].time]),
   ...ui.actions.map(el=>[el,'还没有家人照片，返回待机相框查看内置风景。'])
  ])
  explain('家人时光 · 分享记录','上下滑动浏览分享，点卡片查看照片和留言。点「我喜欢的」筛选单张照片。')
  return
 }
 if(id==='T28'){
  const v=show('album')
  const entries=reportCodes.map((code,i)=>native('.albumButton[aria-label="'+albumPeriods[i].name+'"]'))
  const models=entries.map(row=>row?.album)
  const rows=ft.album(v,{rows:models,back,feed:()=>jump('T09'),settings:()=>jump('T12'),
   open:i=>entries[i]?entries[i].click():jump(reportCodes[i])})
  rows.forEach((row,i)=>map(entries[i],row))
  map(hit('T09'),v.part('分享记录/未选中'))
  map(hit('T28'),v.part('时光相册/选中'))
  pageMarkers.bind(screen,[...rows,v.part('设置/入口'),v.part('分享记录/未选中')].map((anchor,j)=>({
   anchor,label:anchor.getAttribute('aria-label'),rule:j<4?board.notes.find(n=>n.label===albumPeriods[j].name)?.rule:j===4?'打开设置，调整记忆范围后保存。':'回到分享记录。'
  })),true)
  return
 }
 if(id==='T27')return records(0)
 if(period>=0||id==='T26'){
  const i=Math.max(period,0)
  if(key?.endsWith('-list'))state.familyList={i,offset:0}
  if(state.familyList?.i===i)return records(i)
  const v=show(ft.periods[i])
  state.reading??={}
  const position=state.reading[i]??={}
  const player=()=>native('.storyPlayer')
  const toggle=()=>player()?.querySelector('.storyRow button')
  function bookmark(){
   const scene=player()
   if(!scene||scene.dataset.single==='true'||!audio||audio.ended)return
   audio.pause()
   position.resume={chapter:Number(scene.dataset.chapter),offset:audio.currentTime,extra:!!scene.dataset.extra}
  }
  const list=()=>{
   bookmark()
   if(i===0){
    if(id==='T26')delete state.parents?.T26
    return jump('T27')
   }
   stop()
   player()?.remove()
   state.familyList={i,offset:0}
   records(i)
  }
  // The displayed photos and the original audio chapters have different orders.
  const sources=[
   ['6月13日 · 女儿小敏','6月8日 · 女儿小敏','6月13日 · 女儿小敏'],
   ['6月10日 15:20 · 女儿小敏','6月10日 15:20 · 女儿小敏','6月13日 · 女儿小敏'],
   ['6月13日 · 小明','5月16日 · 女婿建国','6月13日 · 女儿小敏'],
   ['6月12日 · 家庭合影','2月16日 · 女儿小敏','6月13日 · 小明']
  ][i]
  function showSource(n){
   if(player()?.dataset.extra)return storySource(i,Number(player().dataset.chapter),toggle())
   bookmark()
   const source=ft.shareSource(v,ft.periods[i],sources[n])
   const box=panel('照片出处')
   if(source){
    if(i===1&&n===1){
     source.photoIndex=1
     box.card.append(node('small','','风筝与草地 · 同组第 2 张'))
    }
    box.card.append(node('b','',source.sender+' · '+source.date),node('p','',source.caption))
    box.option('查看分享详情',()=>record(source))
   }else box.card.append(node('p','','这张照片没有单独的分享记录。'))
   box.option(albumStories[i].photosLabel,list)
  }
  const detail=ft.story(v,{
   title:albumStories[i].title,
   back:()=>{
    if(id==='T26')return leaveStory()
    bookmark()
    player()?.remove()
    back()
   },
   position,index:position.page||0,
   changed:n=>{position.page=n;if(player())delete player().dataset.extra},
   toggle:()=>{
    if(toggle())return toggle().click()
    if(i===0)return jump('T26')
    narrate(i,0)
   },
   list,
   source:n=>{
    bookmark()
    const pic=v.find('[data-part^="当前照片 /"] img')
    const box=panel('查看原图')
    const crop=pic.parentElement.cloneNode(true)
    crop.style.cssText='position:relative;width:100%;aspect-ratio:465/412;overflow:hidden;border-radius:2cqw'
    for(const img of crop.querySelectorAll('img')){img.style.maxWidth='none';img.style.maxHeight='none'}
    box.card.append(crop)
    box.option('查看出处',()=>showSource(n))
   }
  })
  if(position.resume&&!player()&&id!=='T26'){
   const resume=position.resume
   narrate(i,resume.chapter,false,resume)
  }
  if(key==='paused'&&audio)audio.pause()
  function sync(){
   const active=player()
   detail.mode(!active?'ready':audio&&!audio.paused?'playing':'paused')
   if(active&&active.dataset.single!=='true'&&!active.dataset.linked){
    active.dataset.linked='true'
    const j=Number(active.dataset.chapter)
    const pages=[[1,null,null,null,0,2],[null,null,0,1,2],[1,0,2,2],[null,null,null,1]]
    const page=pages[i][j]
    if(page==null&&(!active.dataset.resumed||position.resume?.extra)){
     active.dataset.extra='true'
     detail.chapter(active.querySelector('img'),narration[i][j][3],!active.dataset.resumed,()=>storySource(i,j,toggle()),j+1)
    }else if(!active.dataset.resumed)detail.turn(page)
    pageMarkers.bind(screen,markers,true)
   }
  }
  const markers=[
   [detail.cards,'照片','左右切图，点主图查看原图和出处。手动切图不打断朗读。'],
   [detail.floating,'小林讲讲','播放、暂停或继续，下一幕自动跟随讲述。'],
   [detail.records,albumStories[i].photosLabel,'查看这段时间收到的全部照片和留言，返回保留照片和阅读位置。']
  ].map(([anchor,label,rule])=>({anchor,label,rule}))
  pageMarkers.bind(screen,markers,true)
  sync()
  v.after(120,sync,true)
  scenario('查看出处',()=>showSource(position.page||0))
  scenario('下一幕',()=>{const next=Array.from(player()?.querySelectorAll('.storyRow button')||[]).find(b=>b.textContent==='下一幕');if(next)next.click();else notify('请先点「小林讲讲」开始播放')})
  explain(albumPeriods[i].name,'左右切换照片，上下滑动阅读。点「小林讲讲」播放或暂停，点右上角「'+albumStories[i].photosLabel+'」查看全部照片和留言。')
  return
 }
 function scope(draft,save,cancel){
  const v=show('scope')
  const rows=ft.scope(v,draft,cancel,save)
  explain('记忆范围','点按保存后回到设置，还需在设置页保存才生效。取消或返回会放弃本次选择。')
  path(['家人时光设置 → 记忆范围','点按保存 → 返回设置 → 保存设置','取消或返回 → 放弃本次选择'])
  describe([
   [rows[0],'开启后可使用家人发来的照片、配文、录音和对应聊天。关闭不会删除分享记录。'],
   [rows[1],'仅使用本人选择保存的记忆，默认关闭。'],
   [v.part('取消'),'放弃本次修改，保留进入时的选择。'],
   [v.part('点按保存'),'将选择带回设置页，点「保存」后生效。']
  ])
 }
 if(id==='T12'){
  const draft=state.temp
  let selection=[...(draft.photos||[])]
  function settings(){
   const v=show('settings')
   const {on,part,text,find}=v
   v.back(back)
   const switchRow=part('新照片与语音提醒')
   ft.toggle(v,switchRow,part('新照片与语音提醒/开关'),'新照片与语音提醒',()=>draft['新消息提醒'],()=>hit('toggle')&&native('.walkHit[data-area="3"]').click())
   const mode=part('待机显示方式 / 自动判断')
   const fixed=selection.length===1||!draft['待机自动轮播']
   part('自动轮播').hidden=fixed
   on(mode,'待机自动轮播',()=>{
    if(selection.length===1)return notify('已选一张照片，固定显示。可在「选择照片」中添加更多。')
    hit('toggle').click()
    settings()
   })
   for(const [label,action]of [['换图间隔','interval'],['聊天语速','rate']]){
    const row=part(label)
    const option=part('当前选择',row)
    const original=hit(action)
    if(action==='interval'&&fixed)option.hidden=true
    on(row,label,()=>{if(!option.hidden)original.click()})
    v.observe(original,()=>text(find('p',option),draft[label]))
   }
   on('免打扰时段','免打扰时段',click(hit('quiet')))
   on('设置待机相框','设置待机相框',preview)
   const memory=part('记忆范围 / 入口')
   const items=['家人分享与聊天','和小林保存的记忆'].filter((label,i)=>draft[label]??!i)
   text(find('p',part('当前记忆范围')),items.length===2?'两项均开启':items[0]||'未开启')
   on(memory,'记忆范围',openScope)
   on('底部操作/保存','保存设置',()=>{
    state.temp=draft
    if(state.parents?.T12){
     state.settings={...draft}
     if(draft.photos?.length)delete state.fixedPhoto
     back()
     return notify('已保存')
    }
    if(draft.photos?.length===1){
     state.settings={...draft}
     state.fixedPhoto=undefined
     jump('T35')
     return notify('已保存')
    }
    hit('saveSettings').click()
   })
   path(pagePath())
   explain('家人时光设置','选择待机图片，调整提醒、换图间隔、语速和记忆范围，最后点「保存」。')
   pageMarkers.bind(screen,[mode,part('换图间隔'),part('免打扰时段'),switchRow,part('聊天语速'),part('底部操作/保存'),part('设置待机相框'),memory].map((anchor,j)=>({anchor,label:anchor.getAttribute('aria-label'),rule:board.notes[j]?.rule||['添加一张固定显示，添加多张轮播，未选择时轮播全部。','选择允许用于回顾的信息。'][j-6]})),true)
  }
  function preview(){
   const v=show('preview')
   ft.standby(v,{selected:selection,interval:parseInt(draft['换图间隔'])*1000,rotate:draft['待机自动轮播'],
    add:picker,open:()=>displayStandby('standby',selection,preview),
    back:()=>{selection=[...(draft.photos||[])];settings()},
    save:()=>{draft.photos=selection;delete state.standbyIndex;draft['待机自动轮播']=selection.length!==1;settings()}})
   explain('设置待机相框','圆点旁显示已选张数。未选时预览全部，点照片可全屏预览。选好照片后点「保存设置」，回到设置页再点「保存」生效。')
   path(['家人时光设置 → 设置待机相框','添加图片 → 确定 → 返回预览','保存设置 → 返回设置页','左上角返回 → 放弃本次选图'])
   describe([
    [v.prefix('当前照片 /')[0],'全屏查看待机效果，轻触屏幕回到预览。','全屏预览'],
    [v.part('添加图片'),'选一张固定显示，选多张按设置轮播。不选则使用全部待机照片。'],
    [v.part('保存设置'),'把当前选择带回设置页，保存后生效。']
   ])
  }
  function picker(){
   const v=show('picker')
   ft.picker(v,selection,preview,items=>{selection=items;preview()})
   explain('添加图片','选一张固定显示，选多张轮播。不选则轮播全部。')
   path(['设置待机相框 → 添加图片','点照片选中或取消选择','确定 → 预览所选照片','返回 → 放弃本次修改'])
   describe([
    ...v.prefix('待机照片 /').map(el=>[el,'点按选中，再点取消。仅影响待机展示，不删除原照片。']),
    [v.part('确定选图'),'保留本次选择并返回预览。']
   ])
  }
  function openScope(){
   const changes={...draft}
   scope(changes,()=>{Object.assign(draft,changes);settings()},settings)
  }
  return key==='scope'?openScope():key==='preview'?preview():key==='picker'?picker():settings()
 }
 if(id==='T01'){
  const v=show('standby')
  const home=()=>jump('TH')
  const slide=ft.scenery(v,media('3.jpg'),home,state.afterRecall?'15:21':'15:18','6月10日   星期三',Number(!!state.scenery),i=>state.scenery=!!i)
  const strip=v.part('轮播进度')
  pageMarkers.bind(screen,[
   {anchor:slide.current,label:'内置风景',rule:'仅显示本机风景。轻触屏幕返回主页。'},
   {anchor:strip,label:'切换风景',rule:'左右滑动或点圆点切换绣球花和日出远山。'}
  ],true)
  explain(board.title,'左右滑动或点圆点切换内置风景，轻触屏幕返回主页。收到家人分享后可查看新照片。')
  return
 }
 function displayStandby(mode,selection,leave){
  const plain=firstFrame()&&mode==='standby'&&!leave
  const waiting=receivedFrame()
  const arrival=mode==='arrival'
  const count=arrival?arrivalCount():0
  clearTimeout(timer)
  const v=show(arrival?(count===3?'three-message':'two-message'):mode)
  if(!arrival&&familyDay()==='6月10日')v.text(v.all('p')[1],'6月10日   星期三')
  const shares=arrival?[{
   sender:firstShare.sender,src:media(state.images[0]%8+'.jpg'),text:state.text.trim(),
   voice:!state.noAudio,seconds:6
  },...earlierShares.slice(0,count-1).map(row=>({
   sender:row.sender,src:media(row.photo+'.jpg'),text:row.text
  }))]:null
  const toHome=leave||(()=>{if(arrival)state.deferred=true;jump('TF')})
  const fixed=state.fixedPhoto!=null&&!arrival&&!leave
  const settings=state.settings||{}
  const single=fixed||settings['待机自动轮播']===false
  const fixedIndex=standbyFixedKeys.indexOf(state.fixedPhoto)
  if(fixed&&fixedIndex>=0)selection=[fixedIndex]
  const custom=!plain&&!arrival&&!leave&&fixedIndex<0&&(fixed||!selection?.length&&(state.newShare||state.firstOnly))
  const keys=custom?slideKeys():[]
  const slide=ft.standby(v,{selected:custom?keys:selection,interval:parseInt(settings['换图间隔']||'15')*1000,
   image:custom?k=>media((earlierSlide(k)?.photo??(k==='flower'?3:state.images[k]%8))+'.jpg'):null,
   shares,
   play:()=>sound(detailFile(),()=>{state.arrivalVoice.heard=true}),
   playLabel:()=>audio&&playback===detailFile()&&!audio.paused?'暂停':state.arrivalVoice.offset?'继续听':state.arrivalVoice.heard?'再听':'听留言',
   previewOnly:!!leave,
   photoLabel:plain?'轻触屏幕，返回主页':undefined,
   back:toHome,paused:()=>state.slidePaused||presenter.playing||flowMap.open||!!audio&&!audio.paused,
   rotate:!arrival&&!single&&mode!=='incoming',index:arrival?state.familySlide||0:custom?Math.max(0,keys.indexOf(state.themePhoto)):leave?undefined:state.standbyIndex,
   changed:(i,k)=>{
    if(arrival){
     if(state.familySlide!==i&&audio&&playback===detailFile())stop()
     state.familySlide=i
     if(id==='T02')resumeStandby()
    }
    else if(custom){
     state.themePhoto=k
    }
    else if(!leave){
     if(!fixed)state.standbyIndex=i
     state.standbyKey=k
    }
   },
   open:(i,k)=>{
    if(plain||leave||mode==='incoming')return toHome()
    if(arrival&&i===0){
     state.photo=0
     return jump(waiting?'T20':'T04')
    }
    if(arrival&&i>0&&state.batch)state.batch.others[i-1]=true
    if(custom){
     if(k==='flower')return jump('T21')
     if(earlierSlide(k))return earlierDetail(Number(k.split(':')[1]))
     state.photo=k
     return jump('T04')
    }
    if(arrival&&i>0)return earlierDetail(i-1)
    record(standbyRecord(k))
   }})
  if(!plain&&mode==='standby'&&!leave){
   const hint=v.find('p',v.part('轻触屏幕返回主页 / 手势与提示'))
   v.text(hint,'点照片查看，点空白处返回主页')
   hint.style.fontSize='4.5cqw'
  }
  if(!leave)bindTalk(v,()=>{
   if(arrival){
    const n=state.familySlide||0
    const older=earlierShares[n-1]
    return older?photoTalk.compose(older.photo,older.text,false,older.sender):photoTalk.compose(state.images[0],state.text,!state.noAudio,firstShare.sender)
   }
   if(custom)return currentTalk()
   const k=state.standbyKey
   return photoTalk.compose(standbyImages[k],'',false,ft.senders[k])
  })
  if(arrival){
   const controls=[
    {anchor:slide.current,label:'新分享照片',rule:'只预览每条分享的第一张照片。点照片进入这条分享，查看全部照片和回复。点空白处返回主页。'},
    {anchor:v.part('分享人和新分享进度'),label:'分享人和进度',rule:'昵称、配文和语音跟随当前分享。序号按分享条数计算。'}
   ]
   if(count>1)controls.push({anchor:v.prefix('轮播进度')[0],label:'切换分享',rule:'左右滑动照片或点圆点切换到另一条分享。'})
   const voice=v.part('听留言/播放语音')
   if(shares.some(share=>share.voice))controls.push({anchor:voice,label:'听留言',rule:'有录音时才显示。点播放、暂停或继续，切换分享会停止当前留言。'})
   explain(board.title,board.instruction)
   pageMarkers.bind(screen,controls,true)
   if(waiting)scenario('查看新分享',click(slide.current))
   if(shares.some(share=>share.voice)){
    scenario('听新语音',click(voice))
    const listen=$('#flowActions').lastElementChild
    v.observe(voice,()=>{listen.hidden=voice.hidden})
   }
   return
  }
  if(plain){
   explain(board.title,board.instruction)
   pageMarkers.bind(screen,[{anchor:slide.current,label:'待机照片',rule:'轻触返回主页，左右滑动或点圆点切图。'}],true)
   if(tracks[lane]===standbyTrack)scenario('查看新分享',()=>jump('T20'))
   else scenario('模拟收到新分享',()=>jump('T02A'))
   return
  }
  if(mode==='incoming')v.after(3000,()=>{
   delete state.batch
   delete state.arrivalPreview
   delete state.standbyIndex
   delete state.showArrival
   state.familySlide=0
   jump('T02')
  })
  explain('待机相框',mode==='incoming'?'3 秒后收到新分享。':'点照片查看，点空白处返回主页。')
  if(leave){
   explain('预览待机效果','轻触屏幕回到预览，已选照片保持不变。')
   path(['设置待机相框 → 全屏预览','轻触屏幕 → 返回预览'])
   describe([[slide.current,'轻触回到预览，保留当前选择。','预览待机效果']])
  }
  else board.notes.forEach((n,j)=>map(native('.walkHit[data-area="'+j+'"]'),slide.current))
 }
 if(id==='T42')return displayStandby('arrival')
 if(id==='T35'||isDelivery()){
  const arrival=id!=='T35'
  for(const label of ['停在这张','继续轮播','取消固定']){
   const control=native('.walkHit[aria-label="'+label+'"]')
   if(control)scenario(label,click(control))
  }
  if(state.batch)scenario('待看分享',openInbox)
  if(!arrival){
   scenario('3 秒后收到新分享',()=>displayStandby('incoming'))
   scenario('收到 2 条新分享',()=>familyEntry('two'))
   scenario('收到 3 条新分享',()=>familyEntry('three'))
  }
  if(firstFrame())return displayStandby('standby')
  return displayStandby(arrival?'arrival':key==='incoming'?'incoming':'standby',state.settings?.photos)
 }
 const flower=id==='T21'
 if(!flower&&!isPhotoDetail())return
 const item=flower?{...flowerRecord,src:media(flowerRecord.photo+'.jpg')}:state.familyItem
 if(!flower&&!item&&!state.found&&!state.albumVisit)state.readShares.first=true
 const v=show('photo')
 function source(){
  if(flower||state.photo===0&&item)return item.src
  if(state.photo===1&&item?.grass)return item.grass.src
  return currentPhoto()===0?null:media(currentPhoto()+'.jpg')
 }
 const opts={src:source(),crop:item?.crop,sender:item?.sender,date:item?.date||state.found?.date||(['T19','T20'].includes(id)?'今天 15:20':undefined),
  avatar:!flower&&item&&item.art!=='kite.png'?item.src:null,back:flower?click(hit('backList')):back}
 function zoomPhoto(){
  const crop=state.photo===1?item?.grass?.crop:item?.crop
  zoomFamilyPhoto(source()||ft.picture(0),crop)
 }
 const original={
  hero:hit('zoom'),like:hit(flower?'flowerLike':'favorite'),fixed:hit('fixPhoto'),chat:hit('TE'),
  prev:hit('detailPrev'),next:hit('detailNext'),explain:hit('T37'),record:hit('T06'),
  play:native(flower?'.voicePlay':'.detailAction.recording')
 }
 const sentReply=id==='T08'
 const messages=[]
 function recording(file,seconds,time,mine=true){
  const token={}
  return {voice:true,seconds,time,mine,sender:mine?'我':firstShare.sender,play:()=>sound(file,null,null,token),
   mode:()=>audio&&playbackSource===token?audio.paused?'继续听':'暂停':'听回复'}
 }
 if(flower){
  for(let i=0;i<(state.flowerReplies||0);i++){
   let toggle
   messages.push({voice:true,time:'',seconds:5,play:paint=>{
    toggle??=sampleVoice(5,(playing,n)=>{
     const label=playing?'暂停':n===5?'重听':n?'继续听':'听回复'
     paint(label)
    })
    toggle()
   }})
  }
 }else{
  for(const msg of replyHistory()){
   const time=msg.time==='刚刚'?msg.time:'6月10日 '+msg.time
   messages.push(msg.seconds?recording(msg.file,msg.seconds,time,msg.who==='我'):
    {mine:false,sender:firstShare.sender,time,text:msg.text})
  }
  if(state.smiles)messages.push({text:'我　😊'})
 }
 const ui=ft.photo(v,{...opts,caption:flower?item.caption:state.text,sent:sentReply,messages,
  hideCaption:!flower&&!state.text,
  play:original.play?click(original.play):null,
  record:()=>jump('T06'),explain:requestTalk,
  chat:flower||item&&item.art!=='kite.png'||sentReply||!hasConversation()?null:()=>original.chat?original.chat.click():jump('TE'),
  zoom:zoomPhoto,
  like:click(original.like),fix:click(original.fixed),
  prev:()=>{original.prev?.click();sync()},next:()=>{original.next?.click();sync()}
 })
 function sync(){
  ui.display(source(),state.photo===1?item?.grass?.crop:item?.crop)
  for(const [k,disabled]of [['prev',state.photo===0],['next',state.photo>=state.images.length-1]]){
   ui[k].hidden=flower||state.images.length===1
   ui[k].setAttribute('aria-disabled',String(flower||disabled))
   ui[k].style.opacity=disabled?'.65':'1'
  }
 }
 if(flower){
  photoTalk.inline(v,ft,()=>({
   story:photoTalk.compose(item.photo,item.caption,false,item.sender),
   memory:state.flowerTalk??={},rate:chatRate()
  }),stop,notify)
 }else bindTalk(v)
 if(id==='T37'){
  explain('小林讲照片','点「小林讲讲」原地播放，点声波暂停或继续。切图继续讲上一张，讲完后再点可听当前照片。')
  if(key==='talk'||navigator.userActivation?.isActive&&!presenter.playing)requestTalk()
 }
 sync()
 const voiceLabel=original.play?.getAttribute('aria-label')
 describe([
  [ui.hero,'点照片放大查看，关闭后回到同一张照片。','查看原图'],
  [ui.fixed,'只固定当前这一张，再点取消固定。其他分享不受影响。','设为待机图'],
  [ui.like,'只收藏当前照片，仅本人可见。再次点击取消喜欢。','喜欢'],
  [ui.prev,'左右滑动或点箭头在本组内切换，到首张停止。'],
  [ui.next,'在本组内切换，到末张停止。配文、录音和回复属于整组。'],
  [ui.play,voiceLabel==='听配文'?'由小林读出这组照片的配文。':'播放这组分享的录音，再点暂停或继续。看照片与听留言分别记录。',voiceLabel],
  [ui.chat,'查看这组照片下的往来消息。','回复记录'],
  [ui.reply,'点语音条回听已发出的回复。'],
  [ui.record,'录好可以试听或重录。只有发送成功，照片下方才会显示这条回复。'],
  [ui.explain,'在原页讲述，点声波暂停或继续。切换照片仍讲上一张，讲完后再点可听当前照片。','小林讲讲']
 ])
 for(const [k,active,label]of [['like','已喜欢','喜欢'],['fixed','取消固定','设为待机图']]){
  v.observe(original[k],()=>{
   const on=original[k].getAttribute('aria-pressed')==='true'
   ui[k].setAttribute('aria-pressed',String(on))
   ui[k].style.backgroundColor=on?'#1566d9':'#0b1929b3'
   v.text(v.find('p',ui[k]),on?active:label)
  })
 }
 if(original.play)v.observe(original.play,()=>{
  const label=original.play.getAttribute('aria-label')
  v.text(v.find('p',ui.play),label)
  ui.play.setAttribute('aria-label',label)
  ui.play.setAttribute('aria-pressed',String(label.startsWith('暂停')))
  v.text(v.all('p',ui.play)[1],(state.found?.seconds||6)+' 秒')
  if(flower){
   v.text(v.all('p',ui.play)[1],state.flowerOffset?state.flowerOffset+' / 8 秒':'8 秒')
   ui.play.setAttribute('aria-pressed',original.play.getAttribute('aria-pressed'))
  }
 })
}
