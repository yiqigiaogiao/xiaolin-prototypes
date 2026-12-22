// The bundled watch fixture follows the measurements printed on artboards 41–54.
function isDesignSample(p,s,rows){
 return p.id===1&&s==='智能手表 S1'&&rows.length===1&&rows[0].time==='今天 09:30'
}
const designReadings=[
 [['15:23',98],['11:42',98]],
 [['15:23','128/88'],['11:42','124/84']],
 [['20:00',76],['18:00',78],['16:00',82],['14:00',75],['12:00',80],['10:00',75],['08:00',74],['06:00',68]],
 [['18:00–24:00',1730],['12:00–18:00',2010],['06:00–12:00',1540],['00:00–06:00',0]],
 [['14:00–15:00',24]],[['15:58',1.29]]
]
// Coordinates follow the 375 × 812 Android artboards.
function hardwareList(prev=repaint){
 close()
 parent.explainPage('智能硬件管理')
 const a=art(55,prev)
 a.layer.classList.add('hardwareList')
 a.arrow()
 a.text('智能硬件管理',24,6.4,52,4.4,'deviceTitle')
 const entries=(current()?members(current()):[]).filter(p=>allowed('hardware',p)).flatMap(p=>
  p.hw.map(s=>({p,s,connected:online(p,s),h:instrument(p,s)})))
 const query=a.field('搜索硬件','',15,13.5,63,5,40)
 query.placeholder='搜索'
 const plus=a.hit('添加智能硬件',82,12,15,8,()=>addHardware(person(),()=>hardwareList(prev)))
 if(!current()||!person()||!allowed('hardware')){
  plus.onclick=()=>parent.describe(0,'添加智能硬件','请先在用户管理中选择已获硬件管理权限的被监护人。')
 }
 const list=a.place('div',0,27,100,68)
 list.className='hardwareRows'
 const filters=['全部','在线','离线']
 let active=0
 const match=(item,i)=>!i||item.connected===(i===1)
 const tabs=filters.map((label,i)=>{
  const button=a.place('button',5+i*30.4,21.1,29.5,4.9)
  button.textContent=label+'('+entries.filter(v=>match(v,i)).length+')'
  button.setAttribute('aria-label',label)
  button.onclick=()=>{active=i;draw()}
  return button
 })
 function draw(){
  tabs.forEach((el,i)=>el.setAttribute('aria-pressed',i===active))
  list.replaceChildren()
  for(const item of entries){
   const {p,s,h,connected}=item
   const name=h.alias||s
   if(!match(item,active)||!(name+' '+s).toLowerCase().includes(query.value.trim().toLowerCase()))continue
   const row=document.createElement('article')
   const kind=s.split(' ')[0]
   const offset={'智能手表':229,'血氧仪':359,'血压计':490}[kind]
   row.style.backgroundImage='url("'+pics[55]+'")'
   row.style.backgroundPosition='center -'+((offset||229)/3.75)+'cqw'
   row.innerHTML='<button class="hwName">'+esc(name)+'</button><span class="hwState">'+(connected?'已连接':'未连接')+'</span><div class="hwInfo">'+esc(s.split(' ')[1])+'<br>'+(connected?'测量记录：'+(typeof watchRows==='function'?watchRows(p,s).length:h.rows.length)+' 条':'等待连接')+'</div><button class="hwSync">数据同步 ↻</button>'
   if(!offset){
    const icon=document.createElement('div')
    icon.className='hwIcon'
    const index=['毫米波雷达','血压计','血氧仪','跌倒摄像头','智能手表','蓝牙耳机'].indexOf(kind)
    if(index>=0)icon.style.background='white url("'+pics[57]+'") '+(index%2?83:17)+'% '+[29,59.3,89.2][Math.floor(index/2)]+'%/400% auto no-repeat'
    else icon.textContent=kind
    row.append(icon)
   }
   if(isDesignSample(p,s,h.rows))row.querySelector('.hwInfo').innerHTML='S1<br>今日健康数据'
   row.querySelector('.hwState').classList.toggle('offline',!connected)
   row.onclick=()=>hardwareDetail(p,s,()=>hardwareList(prev))
   const sync=row.querySelector('.hwSync')
   sync.disabled=!connected||!write()||!measures(s).length
   sync.onclick=e=>{e.stopPropagation();syncMeasurement(p,s);draw()}
   list.append(row)
  }
  if(!list.children.length)list.textContent=entries.length?'暂无匹配的硬件':'暂无智能硬件'
 }
 query.oninput=draw
 draw()
}
function hardwareDetail(p,s,list=hardwareList){
 const h=instrument(p,s)
 const remove=()=>confirmIt('解绑设备','确认解绑 '+esc(s)+'？历史数据将保留。',()=>{
  h.robot=null;p.hw=p.hw.filter(v=>v!==s);save();list()
 },()=>hardwareDetail(p,s,list))
 const detail=()=>hardwareDetail(p,s,list)
 if(!s.startsWith('智能手表 ')||!allowed('health',p)){
  return show('设备详情',()=>box(info(s,online(p,s)?'已连接':'未连接'))+
   (allowed('health',p)&&measures(s).length?wide('健康监测',()=>monitor(p,s,detail)):'')+btn('解绑设备',remove,'wide danger'),list)
 }
 close()
 parent.explainPage('设备详情')
 const a=art(56,list)
 a.arrow()
 const fixture=isDesignSample(p,s,h.rows)
 const values=fixture&&typeof watchRows==='function'?watchRows(p,s)[0].values:fixture?[98,'126/86',76,5280,186,1.29]:h.rows[0]?.values||[]
 a.text(s,28,13,43,4,'watchName')
 a.text(online(p,s)?'已连接':'未连接',72,13,23,4,'watchName')
 a.text('',28,17,66,9,'watchName')
 a.text(fixture?'今日健康数据':'测量记录：'+(typeof watchRows==='function'?watchRows(p,s).length:h.rows.length)+' 条',28,17,42,9,'watchName')
 const sync=a.hit('数据同步',71,18,25,8,()=>{syncMeasurement(p,s);detail()},'数据同步 ↻')
 sync.className='watchSync'
 sync.disabled=!online(p,s)||!write()
 ;[1,2,0,3,4,5].forEach((k,i)=>{
  const x=5+i%3*30,y=i<3?35.5:55.3
  a.text(metrics[k][0]+'\n'+(values[k]??'—')+' '+metrics[k][1],x+.4,y+(i<3?4.1:3.5),27,i<3?7.7:6.2,'watchValue').style.background=['#fff0f2','#eff6ff','#f3eeff','#e7f9f0','#f0f7ff','#fff5e9'][i]
  a.hit(metrics[k][0],x,y,29,12,()=>monitor(p,s,detail,k))
 })
 const footer=a.place('div',0,67,100,29)
 footer.style.background='#f6f8fc'
 a.hit('解绑设备',5,72,90,6,remove,'解绑设备').className='unbindWatch'
}
