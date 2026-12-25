// The walkthrough and the tablet use the same frame tabs and family-only filter.
const photoViews={
 title:'家人时光',
 // The toast belongs to this screen. An old timer cannot dismiss a later reply.
 replySent(screen,recipient){
  screen.querySelector('.replyToast')?.remove()
  const toast=document.createElement('div')
  toast.className='replyToast'
  toast.setAttribute('role','status')
  toast.setAttribute('aria-atomic','true')
  screen.append(toast)
  toast.textContent='已发给'+recipient
  setTimeout(()=>toast.remove(),3000)
 },
 // Keep the actual controls (listeners, accessibility labels and annotation anchors).
 navigation(header,back,heading,action){
  const icon=path=>{
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   svg.setAttribute('viewBox','0 0 24 24')
   svg.setAttribute('aria-hidden','true')
   const line=document.createElementNS(svg.namespaceURI,'path')
   line.setAttribute('d',path)
   svg.append(line)
   return svg
  }
  header.classList.add('familyNav')
  back.replaceChildren(icon('M16 3 7 12l9 9'))
  header.replaceChildren(back,heading)
  if(!action)return
  const label=action.getAttribute('aria-label')||action.textContent
  const icons={
   '再讲一遍':'M3 4v6h6M3.5 10a9 9 0 1 1 1 7',
   '小林讲讲':'M3 10h4l5-5v14l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
   '时光相册':'M3 4h18v16H3zM3 17l5-5 4 3 4-5 5 6M8 8h.1',
   '家人时光设置':'M12 2 21 7v10l-9 5-9-5V7zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
  }
  if(icons[label])action.replaceChildren(icon(icons[label]),label==='家人时光设置'?'设置':label)
  else if(!action.textContent)action.textContent=label
  header.append(action)
 },
 icon:'<svg viewBox="0 0 24 24" fill="none" stroke="#2276ef" stroke-width="1.8"><rect x="2" y="3" width="20" height="18" rx="4" fill="white"/><circle cx="8" cy="9" r="1.5"/><path d="m3 18 5-5 3 3 5-6 6 7"/></svg>',
 source:['分享记录','时光相册'],
 filter:['全部','我喜欢的'],
 favoriteRule:'只收藏当前这一张，仅本人可见，不通知家人。到「家人时光 → 分享记录 → 我喜欢的」查看。再点取消，原照和聊天仍保留。',
 filterRule:'按单张展示，最近收到的分享排在前面，同组按原图顺序排列。点照片回到原组，撤回的分享自动移除。',
 decorate(el,kind,label,selected){
  el.classList.add('photoNav',kind)
  el.setAttribute('aria-pressed',String(selected))
  el.setAttribute('aria-label',label)
  el.textContent=label
  if(label==='我喜欢的'){
   const heart=document.createElement('span')
   heart.setAttribute('aria-hidden','true')
   heart.textContent='♥'
   el.prepend(heart)
  }
 },
 // Reuse the six local thumbnails on the 200 × 320 reference sheet.
 localPhoto(src,i){
  const el=document.createElement('span')
  el.className='localThumb'
  el.style.backgroundImage='url("'+src+'")'
  // The last row is partially visible on the supplied board.
  const h=i<4?88:54
  el.style.backgroundSize='238.095% '+32000/h+'%'
  el.style.backgroundPosition=((9+i%2*96)/116*100)+'% '+((57+Math.floor(i/2)*99)/(320-h)*100)+'%'
  el.style.setProperty('--ratio','84/'+h)
  return el
 }
}
