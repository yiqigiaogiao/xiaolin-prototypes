// Paired sessions keep their own records. Only the full tour includes example shares.
const deliveredAt=item=>item.receivedAt??item.at
// FAMILY_LIVE
function canUseShare(item){
 if(item.received===false)return false
 if(item.sender==='admin')return true
 if(exampleFor(item))return true
 const sender=Number(item.sender)
 return person()?.contacts.includes(sender)&&contact(sender)?.status==='已通过'
}
function albumSources(){
 return list().filter(canUseShare)
}
// A delivery timestamp is not a group ID. Keep simultaneous shares in a stable order.
const albumOrder=(a,b)=>deliveredAt(a)-deliveredAt(b)||String(a.id).localeCompare(String(b.id))
function albumHighlights(i,items){
 const candidates=items.slice().sort(albumOrder).map(item=>{
  const liked=item.images.findIndex((_,n)=>likedAt(item,n))
  const score=Number(liked>=0)+Number(!!item.voice||item.messages.some(m=>m.voice))+Number(replied(item))
  return {item,index:Math.max(0,liked),date:new Date(deliveredAt(item)),score}
 })
 if(candidates.length<2)return candidates
 const counts=new Map(),chosen=new Set()
 const count=row=>counts.get(String(row.item.sender))||0
 // Within each eligible set, give the least represented family member first choice.
 function select(rows){
  let best
  for(const row of rows){
   if(chosen.has(row))continue
   if(!best||count(row)<count(best)||(count(row)===count(best)&&row.score>best.score))best=row
  }
  if(best){
   chosen.add(best)
   counts.set(String(best.item.sender),count(best)+1)
  }
  return best
 }
 if(i===3){
  return ['春','夏','秋','冬'].map((season,j)=>{
   const rows=candidates.filter(({date})=>Math.floor(((date.getMonth()+10)%12)/3)===j)
   return {season,...select(rows)}
  })
 }
 if(i===2){
  for(const month of new Set(candidates.map(row=>row.date.getMonth()))){
   select(candidates.filter(row=>row.date.getMonth()===month))
  }
 }
 while(chosen.size<Math.min(6,candidates.length))select(candidates)
 // Stable sort keeps the different senders together at the front of a simultaneous batch.
 return [...chosen].sort((a,b)=>a.date-b.date)
}
function highlightGrid(rows,restore){
 const tiles=rows.map(({item,index,date,season},n)=>{
  if(!item)return '<span class="missingSeason">'+season+' · 暂无记录</span>'
  const sameDay=rows.some(row=>row.item&&row.item.id!==item.id&&senderName(row.item)===senderName(item)&&row.date.toDateString()===date.toDateString())
  const time=sameDay?' '+[date.getHours(),date.getMinutes()].map(v=>String(v).padStart(2,'0')).join(':'):''
  const label=(season?season+' · ':'')+(date.getMonth()+1)+'月'+date.getDate()+'日'+time
  return button('查看'+label+senderTitle(item)+'的分享，第'+(n+1)+'组',()=>detail(item.id,index,restore),'memoryPhoto',
   img(item.images[index])+'<span>'+senderName(item)+'<br>'+label+'</span>')
 })
 return '<div class="memoryGrid">'+tiles.join('')+'</div>'
}
function albumGroups(i,now){
 const groups=new Map()
 for(const item of albumSources().sort((a,b)=>-albumOrder(a,b))){
  const stamp=deliveredAt(item)
  if(!item.images?.length||item.excluded||!Number.isFinite(stamp)||stamp>now)continue
  if(livePrefs()['家人分享与聊天']===false&&!(item.saved&&livePrefs()['和小林保存的记忆']))continue
  const period=albumRange(i,stamp)
  if(i!==0&&period.end>now)continue
  if(!groups.has(period.start))groups.set(period.start,{...period,items:[]})
  groups.get(period.start).items.push(item)
 }
 return [...groups.values()]
}
function periodStatus(period,now){
 if(now>=period.end)return '完整版'
 return now>=period.ready?'已整理，仍会更新':'更新中'
}
const readingPositions=new Map()
function periodTitle(items){
 const names=[...new Set(items.map(item=>labels[item.images[0]]).filter(Boolean))]
 return names.slice(0,2).join('与')||'家人的照片'
}
function familyAlbum(restore=()=>open()){
 const home=()=>familyAlbum(restore)
 if(!page16('时光相册','小林把各位家人发给您的照片整理在一起。本周随收随看，每月、每季、每年自动回顾上一期。原型按本机收图记录模拟。',restore,'paper'))return
 photoNav('source',1,restore)
 const now=Date.now()
 const records=albumGroups(0,now)
 const emptyStatus=livePrefs()['家人分享与聊天']===false?'未使用家人分享':'还没有照片'
 const catalog=[]
 body.innerHTML=albumPeriods.map(({name,when},i)=>{
  const groups=i===0?records:albumGroups(i,now)
  const latest=groups.find(g=>g.end<=now)||groups[0]
  const status=latest?'':records.length?'待整理':emptyStatus
  const label=status||latest.cardLabel||latest.label
  const title=latest?periodTitle(latest.items):''
  const first=latest&&albumHighlights(i,latest.items).find(row=>row.item)
  const cover=first?img(first.item.images[first.index]):''
  catalog.push({status,title,date:label,src:first?asset(first.item.images[first.index]+'.jpg'):null})
  return button(name,()=>latest?openPeriod(i,home):note(status==='待整理'?when:status),'card line albumRow',cover+'<span>'+name+'<small>'+label+'</small><small>'+title+'</small></span>'+(latest?'›':''))
 }).join('')
 const saved=albumSources().filter(v=>v.saved&&!v.excluded)
 if(saved.length)body.innerHTML+='<h3>我留下的对话</h3>'+saved.map(item=>tile(item,home)).join('')
 const thisWeek=albumRange(0,now).start
 const recent=records[0]
 const latestExample=recent&&recent.start!==thisWeek&&recent.items.every(exampleFor)
 foot.innerHTML=latestExample?button('看最近一周的分享',()=>openPeriod(0,home,recent.start)):button('看本周',()=>openPeriod(0,home,thisWeek))
 const midnight=new Date(now).setHours(24,0,0,0)
 rotate=setTimeout(home,midnight-now)
 refresh=home
 liveCatalog(restore,catalog)
}
function openPeriod(i,home,requested,showRecords=false){
 const now=Date.now(),groups=albumGroups(i,now)
 const selected=requested==null?groups.find(g=>g.end<=now)||groups[0]:groups.find(g=>g.start===requested)
 if(i!==0&&!selected){
  home()
  return note('这期已没有可回顾的照片')
 }
 const period=selected||albumRange(i,requested??now)
 const key=JSON.stringify([identity(),i,period.start])
 const position=readingPositions.get(key)||{}
 readingPositions.set(key,position)
 const restore=()=>openPeriod(i,home,period.start)
 const reopenList=()=>openPeriod(i,home,period.start,true)
 const {name}=albumPeriods[i]
 if(!page16(name,'点照片回到对应的分享与对话。有其他期次时，点顶部日期切换。',home,'paper'))return
 const included=selected?.items||[]
 const highlights=albumHighlights(i,included)
 const status=!selected?'暂无照片':periodStatus(period,now)
 body.innerHTML='<h3>'+period.label+'</h3><small>'+status+'　·　'+albumPeriods[i].when+'</small>'
 if(!selected){
  body.innerHTML+=card('<h3>这段时间还没有照片</h3><small>收到家人的分享后，再来看看吧。</small>')
 }else{
  if(included.length>1){
   const familyCount=new Set(included.map(item=>String(item.sender))).size
   const heading=familyCount+' 位家人给您发来了 '+included.length+' 组照片'
   body.innerHTML+='<b>'+heading+'</b>'+highlightGrid(highlights,restore)+'<b>全部分享</b>'
  }
  body.innerHTML+=included.map(item=>tile({...item,at:deliveredAt(item)},restore)).join('')
 }
 const others=groups.filter(g=>g.start!==period.start)
 if(others.length){
  const options=others.map(g=>button(g.label,()=>openPeriod(i,home,g.start),'card line',
   '<span>'+g.label+'<small>'+periodStatus(g,now)+'</small></span>›')).join('')
  body.querySelector('small').insertAdjacentHTML('afterend','<details class="periodList"><summary>换一期</summary>'+options+'</details>')
 }
 const listen=included.length?primary('听这段回顾',()=>{
  const lines=highlights.filter(row=>row.item).sort((a,b)=>a.date-b.date).map(({item,index})=>{
   const when=stamp(deliveredAt(item))
   return when+'，'+senderTitle(item)+'给您发来了「'+labels[item.images[index]]+'」'+(item.text?'，留言说，'+item.text:'')
  })
  readText(lines.join('。'))
 }):''
 foot.innerHTML=listen+button('时光相册',home)
 refresh=restore
 livePeriod(i,home,restore,period,included,highlights,position,showRecords,reopenList)
}
