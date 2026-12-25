// The review controls belong to the shell, never to the device's action buttons.
const pageMarkers=(()=>{
 const toggle=$('#noteToggle'),notes=$('#notes'),details=$('#details'),frame=$('iframe')
 let enabled=false,view,queued=0
 const make=(tag,cls,text)=>{
  const el=document.createElement(tag)
  el.className=cls
  if(text!=null)el.textContent=text
  return el
 }
 function clear(){
  cancelAnimationFrame(queued)
  queued=0
  if(!view)return
  view.observer.disconnect()
  view.changes?.disconnect()
  view.doc.removeEventListener('scroll',schedule,true)
  view.layer.remove()
  view.list.remove()
  view=null
 }
 function reset(version){
  clear()
  const available=version==='1.6'
  toggle.hidden=!available
  notes.classList.toggle('withMarkers',available)
  if(!available)set(false)
 }
 function set(value){
  enabled=value
  toggle.setAttribute('aria-checked',String(enabled))
  if(!view)return
  view.layer.hidden=!enabled
  if(view.guide)view.root.classList.toggle('clean',!enabled)
  if(!enabled)highlight(-1)
  else place()
 }
 toggle.onclick=()=>set(!enabled)
 function highlight(index){
  if(!view)return
  view.selected=index
  view.entries.forEach(({pin,item},i)=>{
   for(const el of [pin,item]){
    el.classList.toggle('target',i===index)
    el.setAttribute('aria-pressed',String(i===index))
   }
  })
  place()
 }
 function choose(i,fromPage){
  if(!view)return
  const {item,anchor}=view.entries[i]
  if(!enabled)set(true)
  if(fromPage){
   if(getComputedStyle(notes).display==='none')openReleaseNotes()
   const top=notes.querySelector('h2').getBoundingClientRect().bottom+6
   const bottom=notes.getBoundingClientRect().bottom-10
   const r=item.getBoundingClientRect()
   if(r.top<top||r.bottom>bottom)notes.scrollTop+=r.top-top-Math.max(0,(bottom-top-r.height)/2)
  }else{
   dismiss()
   if(!view.guide||anchor.closest('.familyFeed,.threadRows,.ftPage'))anchor.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  highlight(i)
 }
 function schedule(){
  if(enabled&&view&&!queued)queued=requestAnimationFrame(()=>{queued=0;place()})
 }
 function place(){
  if(!enabled||!view)return
  const {root,layer,guide,entries,outline,selected}=view
  if(!root.isConnected)return
  const box=root.getBoundingClientRect()
  if(!guide){
   const outer=frame.getBoundingClientRect()
   Object.assign(layer.style,{left:box.left+outer.left+'px',top:box.top+outer.top+'px',width:box.width+'px',height:box.height+'px'})
  }
  outline.hidden=true
  const used=[]
  entries.forEach(({anchor,pin},i)=>{
   const rect=anchor.getBoundingClientRect()
   const scroll=anchor.closest('.scroll,.view,.care-body,.threadRows,.ftScroll')
   const clip=scroll?.getBoundingClientRect()||box
   const l=Math.max(rect.left,box.left,clip.left)-box.left
   const t=Math.max(rect.top,box.top,clip.top)-box.top
   const r=Math.min(rect.right,box.right,clip.right)-box.left
   const b=Math.min(rect.bottom,box.bottom,clip.bottom)-box.top
   pin.hidden=r-l<2||b-t<2
   if(pin.hidden)return
   if(i===selected){
    Object.assign(outline.style,{left:l+'px',top:t+'px',width:r-l+'px',height:b-t+'px'})
    outline.hidden=false
   }
   const clamp=(v,max)=>Math.max(13,Math.min(max-13,v))
   const east=l>box.width*.60
   const candidates=[[east?r:l,t],[east?l:r,t],[east?r:l,b],[east?l:r,b],[(l+r)/2,t],[(l+r)/2,b]]
   for(const [x,y] of candidates){
    const cx=clamp(x,box.width),cy=clamp(y,box.height)
    if(used.some(([a,c])=>Math.hypot(a-cx,c-cy)<26))continue
    used.push([cx,cy])
    pin.style.left=cx+'px'
    pin.style.top=cy+'px'
    break
   }
  })
 }
 function bind(root,rows,guide=false){
  clear()
  const doc=root.ownerDocument
  const layer=make('div','noteLayer'+(guide?'':' liveLayer'))
  const outline=make('div','noteOutline')
  const list=make('div','numberedNotes')
  layer.append(outline)
  if(guide)root.append(layer)
  else frame.after(layer)
  details.insertBefore(list,details.querySelector(':scope > button.action'))
  const observer=new ResizeObserver(schedule)
  view={root,layer,outline,list,doc,observer,guide,selected:-1,entries:[]}
  const entries=view.entries
  rows.forEach(({anchor,label,rule},i)=>{
   const pin=make('button','pin',i+1)
   const item=make('button','noteItem')
   pin.type=item.type='button'
   pin.dataset.area=item.dataset.area=i
   pin.setAttribute('aria-label','查看说明 '+(i+1)+'，'+label)
   pin.setAttribute('aria-controls','note-'+i)
   item.id='note-'+i
   item.append(make('span','noteNum',i+1),make('b','',label),make('span','specText',rule))
   pin.onpointerdown=pin.onpointerup=e=>e.stopPropagation()
   pin.onclick=e=>{e.stopPropagation();choose(i,true)}
   item.onclick=()=>choose(i,false)
   entries.push({pin,item,anchor})
   layer.append(pin)
   list.append(item)
   observer.observe(anchor)
  })
  observer.observe(root)
  doc.addEventListener('scroll',schedule,true)
  set(enabled)
 }
 window.addEventListener('resize',schedule)
 function live(title){
  clear()
  const stamp=details.firstElementChild
  // The iframe describes a screen before it fills its body. Bind after it has rendered.
  queueMicrotask(()=>{
   const doc=frame.contentDocument,root=doc?.querySelector('main')
   if(!root||stamp!==details.firstElementChild||current.id!=='1.6'||frameGuide.active())return
   const el=root.querySelector('#frame16')
   const rows=[]
   const add=(selector,label,rule)=>{
    const anchor=el?.querySelector('.ftPage')?.querySelector(selector)||(el||root).querySelector(selector)
    if(anchor)rows.push({anchor,label,rule})
   }
   if(el){
    liveRules(title,add,el)
   }else if(root.querySelector('.watchView')){
    add('.healthDevice','健康设备','点击卡片查看设备详情或解绑，点「查看数据」直接打开测量记录。')
    add('.healthDevices article button[title]','蓝牙连接','核对手表后连接或断开，历史数据保留。')
    add('.watchSource,.paperPicker','数据来源','切换手表只查看当前被看护人的记录。已解绑的设备仍可查询历史。')
    add('.syncNow','同步数据','从已连接的手表同步数据，两端显示同一批记录。')
    add('.watchDates','选择日期','点击星期或日期查看历史数据。')
    add('.watchTabs','切换指标','血氧、血压、心率、步数、热量和距离共用当前日期。')
    add('.moreWatch','测量记录','在当前卡片展开全部记录或收起至前三条。')
   }else if(!root.querySelector('#care')){
    add('.watchEntry','健康管理','在首页第一排中间打开，先选择健康设备，再查看数据或管理手表蓝牙连接。')
    add('.knowledgeTile','可信知识','在第三屏选择主题并查看解答。')
    add('.wardPicker','当前家人','在首页选择接收人，翻页保留选择。分享页面只显示这位家人。')
    if(!el&&root.querySelector('.basicPager'))add('button[aria-label="消息"]','消息提醒','家人有新回复时显示红点。点「消息 → 相框互动」查看，仅打开对应组后清除该组提醒。')
    add('.frame-entry.inbox','相框互动','按回复时间汇总本人分享给不同家人的照片。点开一组，只清除这一组的提醒。')
    if(tabletFlow)add('.frame-entry.tile','家人时光入口','查看家人分享的照片和聊天，或到时光相册回顾。')
    else add('.basicFrame,.frame-entry:not(.inbox)','电子相框入口','打开当前家人的相框。查看记录或照片时，始终使用当前绑定关系。')
    add('.localEntry','我的照片','只查看平板本机照片。向左滑到首页第三屏可单独打开「家人时光」。')
    add('.basicPager','基本功能翻页','向左滑动两次，或点第三个圆点，打开电子相框。')
    add('.frame-arrival','新分享提醒','查看待看照片和未听语音，打开后可点播原声。')
   }
   if(!rows.length){
    // Older V1.6 routes can have a single page-level explanation.
    const intro=details.querySelector(':scope > p')
    if(!intro)return
    const target=el||root.querySelector('#care,.artboard')||root.querySelector('#sheet')||root
    rows.push({anchor:target,label:title,rule:intro.textContent})
    intro.hidden=true
    for(const heading of details.querySelectorAll(':scope > b')){
     const body=heading.nextElementSibling
     if(body?.tagName!=='P')continue
     const match=[...target.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===heading.textContent||b.textContent.trim()===heading.textContent)
     rows.push({anchor:match||target,label:heading.textContent,rule:body.textContent})
     heading.hidden=body.hidden=true
    }
   }
   bind(root,rows)
   if(el){
    const bar=el.querySelector('.incoming,.conversation,.smileActions')
    if(bar){
     view.changes=new MutationObserver(()=>live(title))
     view.changes.observe(bar,{childList:true})
    }
   }
  })
 }
 function liveRules(title,add,el){
  const tablet=el.classList.contains('pad')
  const to=(label,rule)=>add('[aria-label="'+label+'"]',label,rule)
  const receiver=()=>add('.scroll h3','分享对象','沿用首页选中的家人。更换接收人请先回到首页。')
  if(tablet){
   add('.fixPhoto','固定或更换待机图',standbyPhotoRule)
   to('分享记录','按组查看家人分享的照片、原声和聊天。返回时保留原筛选。')
   to('时光相册','按周、月、季、年回顾。每年元旦自动整理上一年，无有效分享不生成。')
  }
  switch(title){
   case '我的照片':
    add('.localGrid','本机相册','两列显示，点缩略图放大，返回后仍在「我的照片」。')
    break
   case '本机照片':
    to('返回我的照片','关闭预览，保留之前的相册位置。')
    break
   case photoViews.title:case '电子相框':case '相框互动':
    to('全部','按时间查看全部家人分享。切换筛选不影响收藏。')
    to('我喜欢的',photoViews.filterRule)
    add('.scroll h2','当前家人','当前家人与设备决定可见的分享和聊天。')
    to('待机相框','显示家人照片，没有照片时播放内置风景。')
    add('.card:not(.line)','暂无记录',el.querySelector('.photoNav.filter[aria-pressed=true] span')?'在家人分享中点喜欢，照片会出现在这里。':'首次使用显示引导，收到分享或回复后改为对应的记录。')
    if(el.classList.contains('familyInbox')){
     el.querySelectorAll('.line').forEach((card,i)=>{
      add('.line:nth-child('+(i+1)+')',card.getAttribute('aria-label'),'只显示本人发送且仍有查看权限的照片。打开后定位到回复对应的照片，仍在原组聊天，不改变首页收件人。')
     })
    }else add('.line',tablet?'照片与聊天':'分享记录','点卡片打开原组，照片和往来留言保存在一起。')
    to('分享新鲜事','给首页选中的家人发照片。设备管理员和已关联此人的联系人可分享，各自只能看到自己发出的内容。')
    to('查看全部分享','回到当前家人的分享列表，包含尚未收到回复的照片。')
    break
   case '选择照片':
    receiver()
    add('.grid','选择与取消','双列方形缩略图，按勾选顺序编号。再次点按取消，其余编号前移。每组 1–9 张。')
    to('下一步','至少选一张才可继续。返回选图时保留顺序。')
    break
   case '分享照片':
    receiver()
    add('.grid','照片预览','按勾选顺序展示缩略图，每行两张。')
    to('调整照片','返回相册，已选照片、配文和语音均保留。')
    to('照片配文','整组共用一段配文，最多 100 字。留空只发照片，发送后无需再填。')
    add('[aria-label="录制留言"],[aria-label^="试听"]','语音留言','录好后可以试听或移除，发送前不会投递。')
    to('移除语音','仅移除草稿中的录音，可重新录制。')
    add('.foot .main','确认分享','至少选一张照片。点一次整组发送，接收设备确认后才显示已送达。此页不支持切换家人。')
    break
   case '录制留言':case '回一句':case '确认回复':
    add('.scroll h3','确认对象',tablet?'仅回复这组照片的原分享人。':'只发给当前家人，录音时不能切换收件人。')
    add('.record,[aria-label^="试听"]','录音与试听','录制时显示计时，结束后可以试听。')
    to('重新录制','放弃当前草稿，重新录制。')
    to('取消','退出录音，不发送，保留照片和配文。')
    to('取消回复','丢弃本次录音，回到原照片。')
    to('完成录音',title==='录制留言'?'回到分享草稿，可以试听或移除，尚未发送。':'进入确认页，可试听和重录。未确认不发送。')
    add('.foot [aria-label^="发给"]','发送语音','确认后向当前对话追加一条语音。只通知另一方，不生成新照片。')
    break
   case '发个笑脸':
    add('.scroll h3','确认对象','笑脸只发给这张照片的分享人。')
    to('取消','不发送，回到照片。')
    to('确认发送','等候 5 秒后发送，倒计时内撤销或离开均不发送。')
    to('撤销发送','取消倒计时，家人不会收到通知。')
    break
   case '小林讲照片':
    add('.scroll img','当前照片','只取当前组的这一张照片。')
    add('.talkCard','小林的讲解','画面细节、家人的留言和一句邀请。只发照片时省略留言。')
    add('.talkControl','停止与重听','点「停止讲解」立即停下。点「再讲一遍」重听画面和留言，不重复提问，不改变原声的未听状态。')
    to('回到对话','停止讲解，回到这组照片的聊天，保留当前照片。不会录音或发送消息。')
    add('.foot .main','回复原分享人','停止讲解，给这组照片的分享人录语音。取消不发消息，试听后点按发送才通知对方。')
    break
   case '分享详情':case '照片聊天':
    to('小林讲讲','结合照片和这组家人留言讲解，可直接语音回复。')
    add('.scroll h3',tablet?'分享人':'接收人',tablet?'回复仅原分享人可见。':'发给首页选中的这一位家人。')
    add('.scroll > .row:first-child small','送达状态','已发送表示已提交，平板接收后更新为已送达。送达不代表已看。仅原分享人在发送后不足 2 分钟、对方尚未回复时可撤回。')
    add('.caption','随图配文','本组共用，翻页不重复发送。')
    add('.cover','照片与位置','主图宽度随设备适配，按 3∶2 区域等比显示。左下角显示组内位置，翻页不切换对话。')
    add('.heart','喜欢',photoViews.favoriteRule)
    to('上一张','查看本组上一张，保留原对话。')
    to('下一张',tablet?'仅清除打开过的照片标记。':'切换组内照片，不改变平板端的待看标记。')
    add('.scroll > button[aria-label$=" 秒"]','原声播放',tablet?'点按播放或暂停，听完才清除未听标记。':'回听自己发出的语音，不改变对方的未听标记。')
    add('.conversation:not(:empty)','往来消息','右侧为本人发送，左侧为对方回复。按原组保留顺序，点语音气泡播放或暂停。切换照片不重复创建记录。')
    to('回文字','收到家人回应后可回复一次。发出后收起输入框，等家人再次回应。')
    to('回语音','与文字回复二选一。先试听，再确认发送。')
    to('发个笑脸','预览后确认，5 秒内可以撤销。')
    add('[aria-label$="时光相册"]','保存对话','收到回复后可将整组对话存入相册。移出相册不删除聊天。')
    add('textarea','补充文字','最多 100 字，纯空白不可发送。对方回复时保留草稿和当前图片。')
    to('取消','收起输入，不发出消息。')
    to('发送回复','只提交一次并回到对话。切到平板端打开同一组照片，可朗读并回一句。')
    to('听回复','播放对方最近发来的语音。也可以直接点对应的语音气泡。')
    to('回一句','录音可试听或重录，确认后发给照片分享者。')
    to('听这条留言','请小林朗读这条文字，也可以说「读一下最新留言」。')
    to('撤回分享','仅原分享人。自发送成功起不足 2 分钟，且对方尚未回复语音或笑脸时才显示。查看和收听不影响。确认时再次核验。')
    to('返回相框互动','回到所有家人的回复列表，其他对话的未读提醒保留。')
    to('返回相框','回到当前对象的分享列表。对方回复后可从相框互动查看。')
    break
   case '确认撤回':
    add('.scroll img','核对原图','撤回整组照片、配文和语音，停止播放并移除收藏。已另存的副本保留。')
    to('取消','保留当前分享并返回原组。')
    to('确认撤回','提交时已满 2 分钟或收到回复则取消撤回。成功后平板切到下一组，没有其他照片时恢复内置风景。')
    break
   case '新消息':
    add('.inboxRow','待看分享','按分享分组，点开首张未看照片。听完留言只清除未听，返回仍可选择其他组。')
    break
   case '待机相框':
    add('.pendingEntry','待看与未听','查看全部未处理的分享。浏览列表不清除待看，照片与语音分别记录。')
    to(standbyTalk.label,standbyTalk.rule)
    add('.voicePlay','播放语音',standbyVoiceRules.listen+standbyVoiceRules.status)
    to('看新照片','打开这组照片，可放大、听原声或回复。打开照片不会将语音标为已听。')
    to('返回主页','退出待机。未看的照片和未听完的留言保留在「家人时光」。')
    if(!el.dataset.item){
     to('内置风景','轻触风景返回主页。第一组送达后，空闲时自动显示新照片。')
     to('换一张','切换内置风景，不产生家人消息。')
     break
    }
    add('.gold','照片来源','新分享显示标记和照片数量，轮播本身不清除待看。')
    add('.scroll > img','低亮主图','无分享时显示内置风景。左右滑动切换组内照片，轻触查看聊天。停在一张时新消息不抢屏。')
    add('.incoming:not(:empty)','新消息','保留当前照片，可原地听新留言或查看新图。')
    add('.scroll > button:has(.wave)','原声播放','点波形播放或暂停，播放完才清除未听标记。')
    to('看照片与聊天','打开对应组，返回后继续查看原图。')
    to('换一张','切换到范围内的下一张。只有一张时停留在原图。空相框只换内置风景。')
    to('停在这张','暂停轮播，新图只提示。离开待机后不再保留这次暂停。')
    to('继续轮播','从当前照片接着放。')
    to('返回待机','结束回看，显示已固定的照片或恢复轮播。')
    to('取消固定','恢复轮播，保留照片和喜欢标记。')
    break
   case '时光相册':
    for(const {name,rule,when} of albumPeriods){
     const row=el.querySelector('.ftPage [aria-label="'+name+'"]')
     const status=row?.classList.contains('ftAlbumStatus')?row.querySelectorAll('p')[1].textContent:''
     to(name,status==='待整理'?when+'。整理前没有封面和标题。':status?status+'。可返回分享记录，或在设置里查看记忆范围。':rule+' 卡片标题与详情一致。')
    }
    to('看本周','直接打开本周，不影响往期故事。')
    add('.line:not(.albumRow)','留下的对话','打开原组与留言，移出时光相册不删除原组。')
    to('这周的故事','按事件串联本周的照片与留言。')
    to('听这周的故事','直接播放这周的照片和旁白。')
    break
   case albumPeriods[0].name:case albumPeriods[1].name:case albumPeriods[2].name:case albumPeriods[3].name:
    add('.scroll h3','当前周期','汇总当前老人收到的各家人分享。按本地首次收图时间归档，同一时刻的不同分享分别保留。')
    for(const photo of el.querySelectorAll('.memoryPhoto')){
     to(photo.getAttribute('aria-label'),'查看这张照片所在的原组和留言。返回时仍停在同一期。')
    }
    add('.line[aria-label^="打开"]','原始分享','点照片查看留言和聊天。撤回的分享不再显示。')
    add('.periodList summary','换一期','展开后选择其他有照片的周期。')
    to('听这段回顾','按收图时间分别读出分享人、照片名称和这组的配文。点照片可回到原组听家人原声。')
    to('时光相册','回到四种回顾的共同入口。')
    break
   case '这周的故事':
    add('.scroll > img','故事照片','每一幕配合照片、日期与讲述。')
    add('.scroll > p','旁白','根据照片与交流记录组织故事。')
    add('.chapters','章节','点缩略图切换片段。')
    add('.foot','播放控制','暂停、续听、切换下一段，最后一段可从头重听。')
  }
 }
 function retarget(root,original,anchor){
  if(view?.root!==root||!original||!anchor)return
  const entry=view.entries.find(item=>item.anchor===original)
  if(!entry)return
  view.observer.unobserve(original)
  entry.anchor=anchor
  view.observer.observe(anchor)
  schedule()
 }
 return {reset,bind,clear,live,choose,retarget}
})()
