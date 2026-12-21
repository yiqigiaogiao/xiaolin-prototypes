// App homepage and guided preview share one pager and one card.
function mountBasicPages(host,position,turn,openFrame,guideHit){
 const doc=host.ownerDocument
 const picker=host.hasAttribute('data-family-inbox')&&host.querySelector('.wardPicker')
 if(picker){
  // Let the V1.6 header control its own footprint instead of the legacy artboard hit area.
  for(const prop of ['left','top','width','height'])picker.style.removeProperty(prop)
  picker.title=picker.getAttribute('aria-label')
  picker.setAttribute('aria-haspopup','dialog')
  if(picker.title==='选择被看护人')picker.firstElementChild.textContent='选家人'
 }
 const pager=doc.createElement('div')
 pager.className='basicPager page'+position
 pager.setAttribute('role','group')
 pager.setAttribute('aria-label','基本功能，第 '+position+' 页，共 3 页')
 for(let i=1;i<=3;i++){
  const dot=doc.createElement('button')
  dot.type='button'
  dot.setAttribute('aria-label','基本功能第'+i+'页')
  if(i===position)dot.setAttribute('aria-current','page')
  dot.onclick=()=>{if(i!==position)turn(i)}
  pager.append(dot)
 }
 host.append(pager)
 if(position===3){
  const card=guideHit||doc.createElement('button')
  card.type='button'
  card.classList.add('basicFrame')
  card.setAttribute('aria-label','电子相框')
  card.insertAdjacentHTML('afterbegin','<span class="frameDisc"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="3" width="30" height="23" rx="4.5" fill="#3386fa"/><path fill="#fff" d="M5 21v-1.5l6.2-7a1.5 1.5 0 0 1 2.3 0l5 5.6 3.2-3.5a1.4 1.4 0 0 1 2.1 0l3.2 3.8V21Z"/><circle fill="#fff" cx="21.5" cy="9.7" r="2.7"/><path d="M16 25v4m-6 0h12" stroke="#3386fa" stroke-width="3" stroke-linecap="round"/></svg></span><span>电子相框</span><i aria-hidden="true"></i>')
  card.onclick=openFrame
  if(!guideHit)host.append(card)
 }
 let start
 host.onpointerdown=e=>{
  if(e.target.closest('.walkShade,#care')){start=null;return}
  const r=host.getBoundingClientRect(),y=(e.clientY-r.top)/r.height
  start=e.isPrimary&&e.button===0&&y>=.39&&y<.655?{x:e.clientX,y:e.clientY,id:e.pointerId}:null
 }
 host.onpointercancel=()=>{start=null}
 host.onpointerup=e=>{
  if(!start||e.pointerId!==start.id)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  start=null
  if(Math.abs(dx)<host.clientWidth*.11||Math.abs(dx)<=Math.abs(dy))return
  const next=position+(dx<0?1:-1)
  if(next>=1&&next<=3)turn(next)
 }
}
