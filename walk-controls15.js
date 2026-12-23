 const admin15=make('iframe','','admin15')
 admin15.title='后台 · 设备管理'
 function showAdmin15(c){
  const tab=c.slice(7)
  const select=()=>{
   const d=admin15.contentDocument
   const b=d?.querySelector('[data-tab="'+tab+'"]')
   if(!b)return
   b.click()
   b.scrollIntoView({block:'nearest',inline:'center'})
   d.onclick=e=>{
    const t=e.target.closest('[data-tab]')
    if(!e.isTrusted||!t||!activeFlow?.walk)return
    const i=activeFlow.nodes.findIndex(n=>n.control==='@admin-'+t.dataset.tab)
    if(i>=0)walk(activeFlow,i)
   }
  }
  admin15.onload=select
  if(!admin15.isConnected){
   admin15.src='../admin/device-manage.html'
   document.body.append(admin15)
  }else select()
 }
 function target15(c){
  if(!c)return
  const sel={'@member':'.family17 button[aria-pressed=false]:not(:disabled)','@pair':'.pick17[aria-pressed=false]','@redial':'.family17 article button, .family17 div div button','@search':'.ui17 input','11':'[aria-label="切换功能"]'}
  if(sel[c]||c.startsWith('.'))return doc.querySelector(sel[c]||c)
  if(c==='63')c='智能陪护'
  return [...doc.querySelectorAll('main button')].reverse().find(b=>!b.disabled&&b.getClientRects().length&&[b.title,b.getAttribute('aria-label'),b.textContent.trim()].includes(c))
 }
 let fields15={},playing15=false,voice15
 const scope15=make('select')
 scope15.setAttribute('aria-label','讲解范围')
 for(const x of ['单步讲解','场景选讲','功能选讲','顺序讲解'])scope15.add(new Option(x))
 function init15(win,encoded,index){
  const legacy=list
  list=scenarios15()
  let name=''
  try{name=decodeURIComponent(encoded||'')}catch{}
  let f=list.find(x=>x.name===name)||list.find(x=>x.group===name)||list.find(x=>x.name==='小林外设设备管理'&&/硬件|手表|设备管理|数据同步/.test(name))
  const archived=!f&&legacy.find(x=>x.name===name&&!['首页','平板首页'].includes(name))
  f??=list[0]
  pm.append(scope15)
  scope15.onchange=silence
  win.addEventListener('click',e=>{
   if(!e.isTrusted||travel||!activeFlow?.walk)return
   const btn=e.target.closest('button')
   if(!btn)return
   const next=activeFlow.nodes[position+1]
   let dest=activeFlow,at=position+1
   if(target15(next?.control)!==btn){
    if(['返回上级','返回'].includes(btn.getAttribute('aria-label'))&&position)at=position-1
    else{
     dest=list.find(x=>x.walk&&x.nodes.slice(0,position+1).every((n,i)=>n.control===activeFlow.nodes[i]?.control)&&target15(x.nodes[at]?.control)===btn)
     if(!dest){
      if(['麦克风','扬声器','摄像头','全屏'].includes(btn.getAttribute('aria-label')))return
      if(btn.closest('.noteLayer'))return
      // Allow ordinary exploration outside the scripted path.
      silence()
      win.walk15.free=true
      activeFlow=null
      return
     }
    }
   }
   e.preventDefault();e.stopImmediatePropagation()
   win.walk15.bindingClick=dest.group==='添加设备'&&dest.nodes[at]?.label==='已绑定待连接'
   try{walk(dest,at)}finally{win.walk15.bindingClick=false}
   if(dest.nodes[at+1]?.control==='@answer'){
    const layer=doc.querySelector('.ui17')
    win.setTimeout(()=>{
     if(layer?.isConnected&&activeFlow===dest&&position===at&&!talking)walk(dest,at+1)
    },3500)
   }
  },true)
  if(archived){list.push(archived);return false}
  const old=legacy.find(x=>x.name===name)
  const oldNode=old?.nodes[index]
  const mapped=oldNode&&location.hash.split('/')[3]!=='walk'?f.nodes.findIndex(n=>n.control===(oldNode.control||oldNode.key)||n.label===oldNode.label):-1
  walk(f,mapped>=0?mapped:f.nodes[index]?Number(index):0)
  return true
 }
 function walk(f,i){
  if(!doc||!f.nodes[i])return
  f=list.find(x=>x.walk&&x.name===f.name)||f
  doc.querySelectorAll('[data-walk-focus]').forEach(b=>{b.style.outline='';b.style.outlineOffset='';delete b.dataset.walkFocus})
  if(!playing15)silence()
  hideMenu();dismiss()
  const w=doc.defaultView,api=w.walk15
  const forward=activeFlow===f&&i===position+1&&api.active&&!api.free
  if(activeFlow!==f)fields15={}
  else for(const input of doc.querySelectorAll('main input[aria-label]'))fields15[position+input.getAttribute('aria-label')]=input.value
  travel=true
  try{
   activeFlow=f
   if(f.nodes[i].client!=='后台')admin15.remove()
   api.active=true
   api.free=false
   if(!forward){
    api.reset(['小林外设设备管理','健康监测'].includes(f.group))
    w.previewBoard(Number(f.nodes[0].key),true)
   }
   for(let j=forward?i:1;j<=i;j++){
    const c=f.nodes[j].control
    for(const input of doc.querySelectorAll('main input[aria-label]')){
     const value=fields15[(j-1)+input.getAttribute('aria-label')]
     if(value!=null)input.value=value
    }
    if(c.startsWith('@admin')){
     if(j===i)showAdmin15(c)
     continue
    }
    if(['@answer','@top','@search'].includes(c))api.run(c)
    else if(c==='@pair')[...doc.querySelectorAll('.pick17[aria-pressed=false]')].slice(0,2).forEach((_,k)=>target15(c).click())
    else{
     const b=target15(c)
     if(!b){position=j-1;drawFlow('请先完成'+f.nodes[j].label);return}
     b.click()
    }
   }
   for(const input of doc.querySelectorAll('main input[aria-label]')){
    const value=fields15[i+input.getAttribute('aria-label')]
    if(value!=null)input.value=value
   }
   position=i
   const n=f.nodes[i],next=f.nodes[i+1]
   const tip=next?({'@answer':'等待对方接听。','@top':'向上滚动回到趋势图。','@member':'选择一位尚未加入的成员。','@pair':'勾选两位家人。','@search':'输入家人姓名进行搜索。'}[next.control]||'下一步，'+next.label+'。'):'已完成'+f.name+'。'
   describe(0,n.client+' · '+n.label,f.hint+tip)
   drawFlow(tip)
   const b=target15(next?.control)
   if(b){b.dataset.walkFocus='';b.scrollIntoView({block:'nearest'});b.style.outline='2px dashed #2179ff';b.style.outlineOffset='-2px'}
  }finally{travel=false}
 }
 function menu15(q,box){
  for(const g of new Set(list.filter(f=>f.walk).map(f=>f.group))){
   const items=list.filter(f=>f.group===g&&f.walk)
   const hits=items.filter(f=>[g,f.name,f.hint,'v1.5',...f.nodes.map(n=>n.label)].join(' ').toLowerCase().includes(q))
   if(!hits.length)continue
   const row=make('div')
   for(const f of q?hits:[items[0]]){
    const b=button(q?f.name:g,()=>walk(f,q?Math.max(0,f.nodes.findIndex(n=>n.label.includes(q))):0),q?activeFlow===f:activeFlow?.group===g)
    tagVersion(b,f);row.append(b)
   }
   box.append(make('h3',q?g:items.length+' 个场景'),row)
  }
 }
