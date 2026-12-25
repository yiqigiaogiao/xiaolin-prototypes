// Shared tablet and walkthrough views. Only V1.6 calls this renderer.
const familyTime=window.familyTime=(()=>{
 const templates=FAMILY_TEMPLATES
 const css=FAMILY_STYLE
 const periods=['week','month','quarter','year']
 const photos=['kite','autumn','wrapping','family','dumplings','grandparents']
 const senders=['女儿小敏','儿子小刚','女婿建国','家庭合影','小明','爷爷奶奶']
 // Use the full photo for both the preview and the detail, including art exported as thumbnails.
 const originals={'kite.png':0,'result-kite.png':0,'autumn.png':6,'result-autumn.png':6,'wrapping.png':4,'dumplings.png':2}
 const art=file=>new URL(file in originals?data.pics['frame16/'+originals[file]+'.jpg']:data.guide['family/'+file],document.baseURI).href
 const picture=i=>art(photos[i]+'.png')
 const sources=new Map()
 function build(doc,key,selector){
  if(!sources.has(key)){
   // Convert design pixels to container units without changing the source SVGs.
   sources.set(key,templates[key].replace(/style="([^"]*)"/g,(_,s)=>
    'style="'+s.replace(/(-?[.\d]+)px/g,(_,v)=>Number(v)/8+'cqw')+'"'))
  }
  const view=doc.createElement('div')
  view.className='ftPage'
  view.dataset.view=key
  view.innerHTML=sources.get(key)
  const root=selector?view.querySelector(selector):view
  for(const img of root.querySelectorAll('[data-art],[data-original]')){
   const key=img.dataset.original??originals[img.dataset.art]
   if(key!=null){
    img.dataset.original=key
    replacePhoto(img,new URL(data.pics['frame16/'+key+'.jpg'],document.baseURI).href)
   }else img.src=art(img.dataset.art)
  }
  for(const el of root.querySelectorAll('[tabindex]')){
   el.removeAttribute('tabindex')
   el.removeAttribute('role')
  }
  for(const el of root.querySelectorAll('[style*="overflow-y:auto"]'))el.classList.add('ftScroll')
  return root
 }
 function clear(root){
  const stage=root?.querySelector(':scope > .ftStage')
  stage?.dispose()
  stage?.remove()
 }
 function ensureStyle(doc){
  if(!doc.getElementById('familyTimeStyle')){
   const style=doc.createElement('style')
   style.id='familyTimeStyle'
   style.textContent=css
   doc.head.append(style)
  }
 }
 function mount(root,key){
  clear(root)
  const doc=root.ownerDocument
  ensureStyle(doc)
  const stage=doc.createElement('div')
  stage.className='ftStage'
  const view=build(doc,key)
  stage.append(view)
  root.append(stage)
  const stop=[]
  stage.dispose=()=>stop.splice(0).forEach(fn=>fn())
  const find=(s,el=view)=>el.querySelector(s)
  const all=(s,el=view)=>Array.from(el.querySelectorAll(s))
  const part=(name,el=view)=>find('[data-part="'+name+'"]',el)
  const prefix=(name,el=view)=>all('[data-part^="'+name+'"]',el)
  const text=(el,v)=>{if(el&&el.textContent!==String(v))el.textContent=v}
  function on(target,label,fn){
   const el=typeof target==='string'?part(target):target
   if(!el||!fn)return
   el.setAttribute('role','button')
   el.tabIndex=0
   el.setAttribute('aria-label',label)
   el.onclick=e=>{
    e.stopPropagation()
   if(el.getAttribute('aria-disabled')!=='true'&&view.isConnected)fn(el)
   }
   el.onkeydown=e=>{
    if(e.target===el&&['Enter',' '].includes(e.key)){e.preventDefault();el.click()}
   }
   return el
  }
  function after(ms,fn,repeat=false){
   const tick=()=>{if(view.isConnected)fn();else stage.dispose()}
   const timer=(repeat?setInterval:setTimeout)(tick,ms)
   stop.push(()=>clearTimeout(timer))
  }
  function observe(el,fn){
   if(!el)return
   const change=new MutationObserver(fn)
   change.observe(el,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-label','aria-checked','aria-pressed','disabled','hidden']})
   stop.push(()=>change.disconnect())
   fn()
  }
  function actions(host,options){
   const row=doc.createElement('div')
   row.className='ftActions'
   for(const [label,fn] of options){
    if(!fn)continue
    const el=doc.createElement('div')
    el.className='ftExtra'
    text(el,label)
    on(el,label,fn)
    row.append(el)
   }
   if(row.childElementCount)host.append(row)
  }
  function swipe(el,move){
   let start
   el.style.touchAction='pan-y'
   el.onpointerdown=e=>{start=[e.clientX,e.clientY]}
   el.onpointercancel=()=>{start=null}
   el.onpointerup=e=>{
    if(!start)return
    const dx=e.clientX-start[0],dy=e.clientY-start[1]
    start=null
    if(Math.abs(dx)<32||Math.abs(dy)>Math.abs(dx))return
    const skip=e=>{e.stopImmediatePropagation();e.preventDefault()}
    el.addEventListener('click',skip,{capture:true,once:true})
    after(300,()=>el.removeEventListener('click',skip,true))
    move(dx<0?1:-1)
   }
  }
  const back=fn=>on(prefix('返回')[0],'返回上一步',fn)
  return {root,view,find,all,part,prefix,text,on,after,observe,actions,back,swipe,cleanup:fn=>stop.push(fn)}
 }
 function replacePhoto(img,src){
  if(!src)return
  img.src=src
  img.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit'
 }
 function rowInfo(row){
  const [sender,date,caption]=Array.from(row.querySelectorAll('p'),p=>p.textContent.trim())
  const img=row.querySelector('img')
  const crop=img.style.width.endsWith('%')&&parseFloat(img.style.width)>100?img.style.cssText:null
  const item={sender,date,caption,src:img.src,art:img.dataset.art,crop,original:img.dataset.original}
  if(item.art==='kite.png'&&date==='6月10日 15:20'){
   const grass=build(row.ownerDocument,'month').querySelector('[data-part="照片 / 周六的草地"] img')
   item.grass={src:grass.src,original:Number(grass.dataset.original)}
  }
  return item
 }
 function list(v,open){
  const rows=v.prefix('分享记录 / ').filter(el=>v.part('记录文字',el)&&el.querySelector('[data-part="分享人和时间"]')&&!el.querySelector('[data-part^="分享记录 / "]'))
  rows.forEach((el,i)=>{
   const item=rowInfo(el)
   v.on(el,item.date+' '+item.sender,()=>open(item,i))
  })
  return rows
 }
 function shareSource(v,key,source){
  if(!source)return null
  const template=build(v.view.ownerDocument,key+'-list')
  const row=v.part('分享记录 / '+source,template)
  return row?rowInfo(row):null
 }
 function storyTitle(el){
  const full=el.textContent.trim()
  const chars=Array.from(full)
  el.textContent=chars.length>12?chars.slice(0,11).join('')+'…':full
  el.title=full
  el.style.cssText+=';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%'
 }
 function album(v,options){
  v.back(options.back)
  v.on('设置/入口','家人时光设置',options.settings)
  v.on('分享记录/未选中','分享记录',options.feed)
  return v.prefix('相册 / ').map((row,i)=>{
   const [name,date,title]=v.all('p',row)
   const model=options.rows?.[i]
   if(model){
    v.text(date,model.status||model.date)
    v.text(title,model.title||'')
    if(model.status){
     // A status has neither a cover nor a story title. Tapping still explains availability.
     row.classList.add('ftAlbumStatus')
     row.firstElementChild.hidden=true
     title.parentElement.hidden=true
     v.part('查看相册 / 箭头',row).hidden=true
     date.parentElement.classList.add('ftStatusText')
    }else if(model.src)replacePhoto(v.find('img',row),model.src)
   }
   storyTitle(title)
   return v.on(row,name.textContent.trim(),()=>options.open(i))
  })
 }
 function story(v,options){
  const {part,on,find,all,text,view}=v
  const title=find('p',part('标题下划线').previousElementSibling)
  if(options.title)text(title,options.title)
  storyTitle(title)
  const body=find('[data-part$="讲述内容"]')
  const paragraphs=Array.from(body.children)
  const links=options.shots?paragraphs.map((_,i)=>i):{
   week:[2,1,0],month:[0,4,5],quarter:[1,2,4],year:[5,2,4]
  }[view.dataset.view]
  v.back(options.back)
  const records=v.prefix('分享记录 /')[0]
  on(records,records.textContent.trim(),options.list)
  const cards=find('[data-part*="翻页查看"]')
  const layers=all('[data-part^="照片 / "]',cards).reverse()
  let samples=layers.map(el=>find('img',el).cloneNode())
  if(options.shots){
   samples=options.shots.map(src=>{
    const img=samples[0].cloneNode()
    replacePhoto(img,src)
    return img
   })
  }
  const counter=all('p',cards).find(el=>el.textContent.includes(' / '))
  counter.setAttribute('aria-live','polite')
  if(samples.length===1){
   part('上一张').hidden=part('下一张').hidden=true
   const card=layers[0].parentElement.parentElement
   card.style.rotate='0deg'
   card.parentElement.style.left='50%'
   card.parentElement.style.translate='-50% 0'
  }
  const scroller=find('.ftScroll')
  // Keep playback controls accessible while the pictures and story scroll underneath.
  const header=view.ownerDocument.createElement('div')
  header.className='ftStoryHeader'
  const period=v.prefix('回忆类型 /')[0]
  const range=find('[data-part$="时间范围"],[data-part="本周日期范围"]')
  header.append(period,range)
  view.append(header)
  const position=options.position||{}
  let page=options.index||0
  const extra=body.ownerDocument.createElement('p')
  extra.style.cssText='color:#145ebc;line-height:1.6'
  let openChapter
  function chapter(photo,words,follow,open,number){
   openChapter=open
   for(const p of paragraphs){p.style.color='';p.removeAttribute('aria-current')}
   extra.textContent=words
   extra.setAttribute('aria-current','true')
   body.prepend(extra)
   const img=find('img',layers[0])
   replacePhoto(img,photo.src)
   text(counter,'第 '+number+' 幕')
   layers[0].setAttribute('aria-label','查看本幕原图')
   if(follow)scroller.scrollTop=0
  }
  function turn(to,follow=true){
   extra.remove()
   openChapter=null
   if(!view.isConnected)return
   page=(to+samples.length)%samples.length
   layers.forEach((el,i)=>{
    el.parentElement.hidden=i>=samples.length
    if(i>=samples.length)return
    const img=samples[(page+i)%samples.length].cloneNode()
    find('img',el).replaceWith(img)
   })
   text(counter,(page+1)+' / '+samples.length)
   paragraphs.forEach((p,j)=>{
    p.style.color=j===links[page]?'#145ebc':''
    if(j===links[page])p.setAttribute('aria-current','true')
    else p.removeAttribute('aria-current')
   })
   layers[0].setAttribute('aria-label','查看第'+(page+1)+'张照片')
   options.changed?.(page)
   const active=paragraphs[links[page]]
   if(follow&&active){
    const rect=active.getBoundingClientRect(),box=scroller.getBoundingClientRect()
    const scale=box.height/scroller.offsetHeight
    const bottom=box.bottom-box.height*.17
    if(rect.bottom>bottom||rect.top<box.top){
     scroller.scrollTop+=(rect.bottom>bottom?rect.bottom-bottom:rect.top-box.top)/scale
    }
    position.top=scroller.scrollTop
   }
  }
  on('上一张','上一张',()=>turn(page-1))
  on('下一张','下一张',()=>turn(page+1))
  if(samples.length>1)v.swipe(cards,dir=>turn(page+dir))
  layers.forEach((el,i)=>on(el,i?'向后切换'+i+'张':'查看当前照片',()=>i?turn(page+i):openChapter?openChapter():options.source(page)))
  turn(page,false)
  scroller.scrollTop=position.top||0
  scroller.onscroll=()=>{position.top=scroller.scrollTop}
  v.cleanup(()=>{position.top=scroller.scrollTop})
  const floating=part('小林讲讲/圆形悬浮按钮')
  floating.classList.add('ftStoryPlay')
  const mode=playButton(v,options.toggle)
  mode(options.mode||'ready')
  return {mode,turn,floating,records,cards,chapter}
 }
 function playButton(v,toggle){
  const {view,part,on}=v
  const name='小林讲讲/圆形悬浮按钮'
  let floating=part(name)
  const standby=!floating
  if(standby){
   floating=part(name,build(view.ownerDocument,'photo'))
   floating.style.cssText+=';top:3cqw;bottom:auto;right:2cqw;z-index:4'
   view.append(floating)
  }
  const ready=floating.innerHTML
  let last
  function mode(next){
   if(last===next)return
   last=next
   floating.hidden=standby&&next==='ready'
   floating.innerHTML=next==='ready'?ready:build(view.ownerDocument,next).querySelector('[data-part="小林讲讲/圆形悬浮按钮"]').innerHTML
   on(floating,({ready:'小林讲讲',playing:'点此暂停',paused:'继续讲述'})[next],toggle)
  }
  return mode
 }
 // The confirmation page and sent replies use the same voice control as the original message.
 function voiceControl(pill,seconds,idle,button=pill){
  const [label,duration]=pill.querySelectorAll('p')
  duration.textContent=seconds+' 秒'
  function paint(mode=idle){
   if(label.textContent===mode)return
   label.textContent=mode
   button.setAttribute('aria-label',mode)
   button.setAttribute('aria-pressed',String(mode==='暂停'))
  }
  paint()
  return paint
 }
 function replyPreview(button){
  const doc=button.ownerDocument
  ensureStyle(doc)
  const pill=build(doc,'photo','[data-part="听留言/播放语音"]')
  button.classList.add('ftVoicePreview')
  button.replaceChildren(pill)
  const paint=voiceControl(pill,5,'试听回复',button)
  button.bindVoice=audio=>{
   audio.addEventListener('play',()=>paint('暂停'))
   audio.addEventListener('pause',()=>{if(!audio.ended)paint('继续听')})
   audio.addEventListener('ended',()=>paint('重听'))
   audio.addEventListener('error',()=>paint())
  }
  return paint
 }
 function photo(v,o){
  const {on,part,prefix,find,all,text}=v
  const hero=part('分享的照片/第1张')
  const main=find('img',hero)
  const original=main.cloneNode()
  const [name,date]=all('p',part('分享人 / 昵称和时间'))
  const avatar=find('img',prefix('女儿小敏 / 头像')[0])
  if(o.sender)text(name,o.sender)
  if(o.date)text(date,o.date)
  function applyCrop(img,crop=o.crop){
   img.parentElement.style.overflow='hidden'
   img.style.cssText=crop
  }
  if(o.avatar){
   replacePhoto(avatar,o.avatar)
   if(o.crop)applyCrop(avatar)
   avatar.parentElement.style.borderRadius='50%'
   avatar.parentElement.style.overflow='hidden'
  }
  function display(src,crop=src===o.src?o.crop:null){
   if(src){
    replacePhoto(main,src)
    if(crop)applyCrop(main,crop)
   }
   else{main.src=original.src;main.style.cssText=original.style.cssText}
  }
  display(o.src)
  v.back(o.back)
  if(o.talk){
   const btn=on('操作 / 点击暂停','点击暂停',o.toggle)
   const caption=find('p',btn)
   const waves=prefix('声波 / ')
   if(o.lines){
    const host=all('p').find(p=>p.textContent.includes('大蝴蝶')).parentElement
    host.style.fontSize='4.4cqw'
    host.style.lineHeight='1.55'
    text(host,o.lines)
   }
   return {btn,mode(label){
    text(caption,label)
    btn.setAttribute('aria-label',label)
    waves.forEach(w=>w.style.animationPlayState=label.includes('暂停')?'running':'paused')
   }}
  }
  const caption=prefix('15:20 /')[0]
  if(o.caption)text(find('p',caption),o.caption)
  if(o.hideCaption)find('p',caption).hidden=true
  const messages=part('全部留言 / 按发送时间排列')
  const voiceTemplate=part('听留言/播放语音',caption)
  const [mine,followUp]=prefix('示例 /')
  const replyTemplate=mine.cloneNode(true)
  let reply
  function voiceReply(row,msg){
   const pill=voiceTemplate.cloneNode(true)
   const paint=voiceControl(pill,msg.seconds||5,'听回复')
   const info=all('p',part('发送人和时间',row))
   if(msg.time!=null)text(info[0],msg.time)
   if(msg.sender)text(info[1],msg.sender)
   const host=part('我的回复 / 录音留言',row)
   host.replaceChildren(pill)
   on(pill,'听回复',()=>msg.play(paint))
   if(msg.mode)v.after(120,()=>paint(msg.mode()),true)
   reply=pill
  }
  // A new share has no conversation until a reply has been delivered.
  mine.remove()
  followUp.remove()
  if(!o.messages?.length)part('回复记录 / 分隔标题').remove()
  for(const msg of o.messages||[]){
   if(msg.mine===false&&!msg.voice){
    const row=followUp.cloneNode(true)
    row.dataset.part='文字留言 / 回复'
    const [who,when]=all('p',part('发送人和时间',row))
    text(who,msg.sender)
    text(when,msg.time)
    const bubble=part('小敏的回复 / 文字',row)
    text(find('p',bubble),msg.text)
    bubble.style.maxWidth='100%'
    Object.assign(bubble.firstElementChild.style,{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxWidth:'100%'})
    messages.append(row)
    continue
   }
   if(msg.voice){
    const row=replyTemplate.cloneNode(true)
    row.dataset.part='录音留言 / 回复'
    if(msg.mine===false){
     row.style.flexDirection='row-reverse'
     part('我 / 回复内容',row).style.alignItems='flex-start'
     part('回复信息 / 昵称与发送时间',row).style.justifyContent='flex-start'
     const avatar=prefix('女儿小敏 / 头像')[0].cloneNode(true)
     part('我 / 默认头像',row).replaceWith(avatar)
    }
    voiceReply(row,msg)
    messages.append(row)
    continue
   }
   const line=messages.ownerDocument.createElement('div')
   line.style.cssText='background:#e4f0ff;border-radius:3cqw;padding:2cqw 3cqw;width:92%;font-size:3.8cqw'
   text(line,msg.text)
   if(msg.play)on(line,msg.text,msg.play)
   messages.append(line)
  }
  const play=on(voiceTemplate,'听留言',o.play)
  if(!play)voiceTemplate.hidden=true
  if(o.hideCaption&&!play)caption.hidden=true
  if(reply&&(o.sent||o.messages.length===1)){
   // Keep a single voice reply and the sender visible together at tablet size.
   messages.style.gap='1.75cqw'
   messages.parentElement.style.paddingBottom='.5cqw'
   if(o.sent){
    const scroll=find('.ftScroll')
    scroll.scrollTop=scroll.scrollHeight
   }
  }
  const like=on('喜欢/未选中','喜欢',o.like)
  const fixed=on('设为待机图/按钮','设为待机图',o.fix)
  const prev=on(prefix('照片切换 / 上')[0],'上一张',o.prev)
  const next=on('照片切换 / 下一张','下一张',o.next)
  on(hero,'查看原图',o.zoom)
  v.swipe(part('照片/大图展示'),d=>d>0?next?.click():prev?.click())
  const explain=on('小林讲讲/圆形悬浮按钮','小林讲讲',o.explain)
  const record=on('语音回复/按钮','语音回复',o.record)
  const chat=on('回复记录 / 分隔标题','聊天记录',o.chat)
  v.actions(messages,o.actions||[])
  return {display,play,reply,like,fixed,prev,next,explain,record,hero,chat}
 }
 function scenery(v,src,home,clock,date,index=0,save){
  const [time,day]=v.all('p')
  v.text(time,clock)
  v.text(day,date)
  const current=v.part('轮播照片')
  const image=v.find('img',current)
  const mountain=image.ownerDocument.createElement('div')
  mountain.className='sunrise'
  mountain.style.cssText='position:absolute;inset:0;border-radius:inherit'
  image.parentElement.append(mountain)
  return standby(v,{selected:[0,1],index,image:()=>src,back:home,open:home,
   photoLabel:'内置风景',rotate:false,changed:i=>{
    image.hidden=i===1
    mountain.hidden=i===0
    current.title=i?'日出远山':'绣球花开'
    save?.(i)
   }})
 }
 function standby(v,opts){
  const {part,prefix,on,find,all,text,after,view}=v
  const key=view.dataset.view
  // A page represents one share. Its remaining images are available in the detail.
  const count=opts.shares?.length
  const indices=count?opts.shares.map((_,i)=>i):opts.selected?.length?opts.selected:[0,1,2,3,4,5]
  const current=part('轮播照片')||prefix('当前照片 /')[0]||prefix('分享照片 /')[0]
  const img=find('img',current)
  const strip=prefix('轮播进度')[0]
  const dots=Array.from(strip.children)
  const byline=part('分享人和新分享进度')
  const voice=part('听留言/播放语音')
  const caption=voice?.parentElement.previousElementSibling
  let index=opts.index??(count?0:Math.max(0,indices.indexOf(4)))
  function syncVoice(){
   if(!voice||voice.hidden)return
   const label=opts.playLabel(index)
   text(find('p',voice),label)
   const playing=String(label==='暂停')
   if(voice.getAttribute('aria-pressed')!==playing)voice.setAttribute('aria-pressed',playing)
  }
  if(voice){
   find('p',caption).style.cssText+=';white-space:nowrap;overflow:hidden;text-overflow:ellipsis'
   on(caption,'查看文字留言',()=>opts.open(index))
   on(voice,'听留言',()=>{opts.play(index);syncVoice()})
   after(150,syncVoice,true)
  }
  let last=Date.now()
  function change(to){
   last=Date.now()
   index=(to+indices.length)%indices.length
   const k=indices[index]
   const share=opts.shares?.[k]
   const src=share?.src??opts.image?.(k)??picture(k)
   replacePhoto(img,src)
   dots.forEach((dot,i)=>{
    dot.hidden=i>=indices.length
    dot.setAttribute('aria-pressed',String(i===index))
    if(count)find('img',dot).src=art((i===index?'active-dot':'dot')+'.svg')
    else{
     for(const child of dot.children)child.hidden=true
     const d=i===index?'2.75cqw':'2.1cqw'
     dot.style.cssText='height:5cqw;width:2.75cqw;display:grid;place-items:center'
     Object.assign(dot.firstElementChild.style,{position:'static',width:d,height:d,background:i===index?'#007dfa':'#bdcce0'})
     dot.firstElementChild.hidden=false
    }
   })
   if(byline){
    const [name,progress]=all('p',byline)
    text(name,share.sender)
    text(progress,count===1?'新分享':'新分享 '+(index+1)+' / '+count)
    text(find('p',caption),share.text||'')
    caption.hidden=!share.text
    voice.hidden=voice.parentElement.hidden=!share.voice
    if(share.voice)text(all('p',voice)[1],share.seconds+' 秒')
   }
   opts.changed?.(index,k)
   syncVoice()
  }
  dots.forEach((dot,i)=>on(dot,'第 '+(i+1)+(count?' 条分享':' 张'),()=>change(i)))
  if(indices.length===1)strip.hidden=true
  change(index)
  if(opts.rotate!==false&&indices.length>1)after(500,()=>{
   if(Date.now()-last>=opts.interval&&!view.ownerDocument.hidden&&!v.root.querySelector('.walkShade')&&!opts.paused?.())change(index+1)
  },true)
  const open=()=>opts.open(index,indices[index])
  if(opts.previewOnly)text(find('p',part('轻触屏幕返回主页 / 手势与提示')),'轻触屏幕，返回预览')
  on(current,opts.previewOnly?'返回预览':opts.photoLabel||'查看照片',open)
  if(byline)on(byline,'分享详情',open)
  if(indices.length>1)v.swipe(current,d=>change(index+d))
  if(count>1)view.nextShare=()=>change(index+1)
  if(key==='preview'){
   v.back(opts.back)
   const total=opts.selectedCount??opts.selected?.length??0
   const countLabel=view.ownerDocument.createElement('p')
   countLabel.className='ftSelectedCount'
   countLabel.setAttribute('role','status')
   text(countLabel,'已选 '+total+' 张')
   strip.after(countLabel)
   on('添加图片','添加图片',opts.add)
   on('保存设置','保存设置',opts.save)
  }else{
   on(view.firstElementChild,opts.previewOnly?'返回预览':'返回主页',opts.back)
  }
  return {current,change}
 }
 function picker(v,selected,back,save){
  const chosen=new Set(selected)
  v.back(back)
  v.prefix('待机照片 / ').forEach((row,i)=>{
   const sync=()=>{
    v.part('未选',row).classList.toggle('ftSelected',chosen.has(i))
    row.setAttribute('aria-pressed',String(chosen.has(i)))
   }
   v.on(row,senders[i],()=>{
    if(chosen.has(i))chosen.delete(i)
    else chosen.add(i)
    sync()
   })
   sync()
  })
  v.on('确定选图','确定',()=>save([...chosen]))
 }
 function toggle(v,row,el,label,read,write){
  function paint(){
   const active=!!read()
   row.setAttribute('aria-checked',String(active))
   el.style.background=active?'#246fe9':'#a2b2c5'
   el.firstElementChild.style.left=(active?43:5)/8+'cqw'
   if(el.children[1])el.children[1].hidden=!active
  }
  v.on(row,label,()=>{write(!read());paint()})
  row.setAttribute('role','switch')
  paint()
  return row
 }
 function scope(v,draft,back,save){
  v.back(back)
  v.on('取消','取消',back)
  v.on('点按保存','点按保存',save)
  return v.prefix('记忆来源 /').map((row,i)=>{
   const label=['家人分享与聊天','和小林保存的记忆'][i]
   const el=v.prefix('允许使用 /',row)[0]
   return toggle(v,row,el,label,()=>draft[label]??!i,b=>draft[label]=b)
  })
 }
 function feed(v,o){
  const {part,on,text,find,all}=v
  v.view.firstElementChild.dataset.part='家人时光｜分享记录'
  v.back(o.back)
  const scroll=part('分享记录/纵向滚动区')
  const list=part('分享记录/卡片列表')
  const controls=[
   on('设置/入口','家人时光设置',o.settings),
   on('分享记录/选中','分享记录',()=>{scroll.scrollTop=0}),
   on('时光相册/未选中','时光相册',o.album),
   on('全部/选中','全部',()=>o.filter(false)),
   on('我的喜欢/筛选','我喜欢的',()=>o.filter(true))
  ]
  controls.slice(3).forEach((el,i)=>{
   const active=!!i===!!o.liked
   el.setAttribute('aria-pressed',active)
   el.style.background=active?'#e4efff':'white'
   el.style.borderColor=active?'#246fe9':'#d3e2f5'
   Object.assign(el.firstElementChild.style,{color:active?'#1260d4':'#193955',fontWeight:active?'700':'500'})
  })
  const models=Array.from(list.children)
  list.replaceChildren()
  list.style.paddingBottom='4cqw'
  function line(label){
   const el=list.ownerDocument.createElement('div')
   el.style.cssText='width:100%;font-size:4.25cqw;font-weight:700;line-height:6cqw'
   text(el,label)
   list.append(el)
   return el
  }
  line(o.liked?'我喜欢的':o.rows[0]?.day||'分享记录')
  if(!o.rows.length)line(o.liked?'还没有喜欢的照片':'等待家人分享')
  const rows=o.rows.map((item,i)=>{
   if(i&&item.day!==o.rows[i-1].day)line(item.day)
   const el=(models[i]||models[0]).cloneNode(true)
   const [name,time,caption]=all('p',el)
   text(name,item.sender)
   text(time,item.time)
   if(item.read!=null){
    const badge=list.ownerDocument.createElement('p')
    badge.className='ftReadState'
    badge.dataset.read=String(item.read)
    text(badge,item.read?'已读':'未读')
    el.append(badge)
    el.setAttribute('aria-description',badge.textContent)
   }
   text(caption,item.caption)
   caption.style.cssText+=';display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden'
   replacePhoto(find('img',el),item.src)
   list.append(el)
   on(el,item.sender,item.open)
   return el
  })
  const actions=o.actions.filter(Boolean).map(([label,fn])=>{
   const el=line(label)
   el.style.cssText+=';background:white;text-align:center;color:#1260d4;border-radius:3cqw;padding:2cqw'
   return on(el,label,fn)
  })
  scroll.scrollTop=o.offset||0
  scroll.onscroll=()=>{if(scroll.isConnected)o.save(scroll.scrollTop)}
  return {rows,controls,actions}
 }
 return {mount,clear,replyPreview,playButton,feed,art,periods,picture,senders,photos,rowInfo,shareSource,list,album,story,photo,scenery,standby,picker,scope,toggle,replacePhoto,keys:Object.keys(templates)}
})()
