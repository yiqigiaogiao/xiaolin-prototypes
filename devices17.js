// Use the new PDF pages for the demo watch. Keep user measurements in the shared live renderer.
const liveMonitor17=monitor
const heights17={53:1116,54:952,55:854,56:1205,57:902,58:1157,59:877,60:1077,61:812,62:1077,63:812,64:1080,65:811,71:880,72:880}
function phone17(id,title,tip,prev){
 const height=heights17[id]||812
 const a=view17(id,title,tip,prev,height/8.12)
 a.y=n=>100*n/height
 a.hit('返回上级',0,0,16,a.y(94),prev)
 return a
}
monitor=(p,selected,prev=repaint,k=0,day=0,expanded=false)=>{
 if(!p||p.dev!==current()?.id||!allowed('health',p))return liveMonitor17(p,selected,prev,k,day,expanded)
 const sources=[...new Set([...p.hw,...Object.keys(p.instruments||{}).filter(s=>p.instruments[s].rows.length)])].filter(s=>measures(s).length)
 const s=sources.includes(selected)?selected:sources[0]
 selectedDevice=s
 if(k>5||!s||!isDesignSample(p,s,instrument(p,s).rows)){
  return liveMonitor17(p,s,prev,k,day,expanded)
 }
 const metric=metrics[k][0],empty=day!==0
 const id=empty?[55,57,59,61,63,65][k]:[expanded?53:54,56,58,60,62,64][k]
 const refresh=(m=k,d=day,open=false)=>monitor(p,s,prev,m,d,open)
 const a=phone17(id,expanded?metric+'记录':'健康监测 · '+metric,'示例手表在 12 月 13 日有记录。切换日期可查看无数据状态，切换设备可查看实际同步的模拟数据。',expanded?()=>refresh():prev)
 const y=a.y
 if(empty){
  a.text('',4,y(106),66,y(40),'week17')
 }
 for(let i=0;i<7;i++){
  const b=a.hit('周'+'一二三四五六日'[i],4+i*9.4,y(105),9.4,y(45),()=>refresh(k,i-6))
  if(empty){b.className='day17';b.textContent=b.getAttribute('aria-label');b.setAttribute('aria-pressed',day===i-6)}
 }
 const date=a.place('input',72,y(104),24,y(46))
 date.type='date';date.max='2026-12-13';date.min='2026-12-07'
 date.value=new Date(Date.UTC(2026,11,13+day)).toISOString().slice(0,10)
 date.setAttribute('aria-label','选择日期')
 if(empty){
  a.text(date.value.slice(5),72,y(105),24,y(43),'dayDate17')
  a.text(date.value,55,y(213),39,y(31),'dayDate17')
  date.style.zIndex=2
 }
 date.style.opacity=0;date.onclick=()=>date.showPicker?.()
 date.onchange=()=>{if(date.value&&date.validity.valid)refresh(k,(Date.parse(date.value)-Date.parse(date.max))/86400000)}
 metrics.slice(0,6).forEach(([label],i)=>a.hit(label,2+i*11.7,y(151),11.7,y(50),()=>refresh(i)))
 const picker=a.place('select',72,y(155),26,y(43))
 picker.setAttribute('aria-label','切换硬件');picker.style.opacity=0
 for(const item of sources)picker.add(new Option(item,item,false,item===s))
 picker.onchange=()=>monitor(p,picker.value,prev,k,0)
 if(!empty){
  const pos=[608,691,645,530,530,530][k]
  const more=a.place('button',4,y(pos-15),92,y(80))
  more.setAttribute('aria-label',expanded?'收起测量记录':'查看测量记录')
  more.onclick=()=>{
   if(k===0){
    refresh(k,day,!expanded)
    const view=root.querySelector('.ui17')
    if(view)view.scrollTop=view.scrollHeight
    return
   }
   a.layer.scrollTop=a.layer.scrollHeight
   parent.describe(0,metric+'记录','查看当前指标的测量明细和说明。')
  }
 }
}
const oldList17=hardwareList
hardwareList=(prev=repaint)=>{
 oldList17(prev)
 const layer=root.querySelector('.hardwareList')
 if(!layer)return
 layer.style.backgroundImage='url("'+pics.u66+'")'
 const heading=layer.querySelector('.deviceTitle')
 if(heading)heading.textContent='设备管理'
 const rows=layer.querySelector('.hardwareRows')
 function decorate(){
  for(const row of rows.querySelectorAll('article:not(.device17)')){
   row.classList.add('device17')
   const pencil=action17(row,'✎',e=>{
    e.stopPropagation()
    const target=members(current()).find(p=>p.hw.some(s=>s.split(' ')[1]===row.dataset.serial)&&allowed('hardware',p))
    if(!target)return
    const s=target.hw.find(s=>s.split(' ')[1]===row.dataset.serial)
    const h=instrument(target,s)
    const dialog=art('u75',()=>hardwareList(prev))
    dialog.text('修改设备名称',20,39,60,6,'confirm17')
    const field=dialog.field('设备名称',h.alias||s,33,46,54,5,20)
    dialog.hit('取消',8,53,42,8,()=>hardwareList(prev))
    dialog.hit('关闭',79,38,14,7,()=>hardwareList(prev))
    dialog.hit('确定',51,53,41,8,()=>{h.alias=field.value.trim()||s;save();hardwareList(prev)})
   },'rename17')
   pencil.setAttribute('aria-label','修改设备名称')
   const serial=row.querySelector('.hwInfo').firstChild?.textContent
   row.dataset.serial=serial
  }
 }
 decorate()
 new MutationObserver(decorate).observe(rows,{childList:true})
}
addHardware=(p=person(),prev=hardwareList)=>{
 if(!p||!allowed('hardware',p))return denied()
 const a=phone17(67,'添加智能硬件','选择硬件后模拟扫码。手机只完成绑定，连接需由小林完成。',prev)
 const back=()=>addHardware(p,prev)
 const more=a.place('div',0,98,100,11)
 more.className='extra17'
 a.layer.style.overflowY='auto'
 for(const type of ['体温计','血糖仪'])action17(more,type,()=>scan17(type,p,back,prev)).setAttribute('aria-label',type)
 const types=['毫米波雷达','血压计','血氧仪','跌倒摄像头','智能手表','蓝牙耳机']
 types.forEach((type,i)=>a.hit(type,4+i%2*47,23+Math.floor(i/2)*25,44,24,()=>scan17(type,p,back,prev)))
}
function scan17(type,p,back,done){
 const radar=type==='毫米波雷达'
 const used=sn=>D.people.some(v=>v.hw.some(s=>s.endsWith(' '+sn)))
 let i=5
 while(used('S'+i))i++
 const sn='S'+i
 function bind(alias){
  if(!allowed('hardware',p)||p!==person()||used(sn))return back()
  const s=type+' '+sn
  if(!bindInApp(p,s))return denied()
  const h=instrument(p,s)
  h.robot=null;h.rows=[];h.alias=alias.trim()||s;h.boundAt=new Date().toLocaleString('zh-CN')
  save();done()
  parent.describe(0,'智能硬件管理','已绑定 '+s+'，请在小林平板搜索同一编号并完成蓝牙配对。')
 }
 function confirm(){
  const a=view17(radar?75:69,'确认绑定','可填写设备名称，确定后查看待连接的设备。',back)
  if(!radar)a.text(sn,31,42.8,52,4.2,'serial17')
  const name=a.field('设备名称','',radar?35:34,radar?46:48.3,52,5,20)
  name.placeholder='请输入自定义设备名称'
  a.hit('取消',9,radar?54:56,40,7,back)
  if(radar)a.hit('关闭',79,38,13,7,back)
  a.hit('确定',51,radar?54:56,40,7,()=>bind(name.value))
 }
 if(radar){
  const a=view17(74,'毫米波雷达配网','模拟配网，请勿输入真实 Wi-Fi 密码。点击确定继续命名。',back)
  a.field('模拟网络','小林演示网络',34,43,53,5,32)
  a.field('模拟密码','12345678',34,50,53,5,32).type='password'
  a.text('仅演示配网，不保存密码',10,56,80,5,'serial17')
  a.hit('取消',8,64,40,7,back);a.hit('关闭',80,27,12,8,back)
  a.hit('确定',51,64,40,7,confirm)
  return
 }
 const a=phone17(68,'扫码添加','点击扫码框模拟识别'+type+'的设备码。',back)
 a.hit('识别设备码',5,14,90,65,confirm)
}
const oldDetail17=hardwareDetail
hardwareDetail=(p,s,list=hardwareList)=>{
 const h=instrument(p,s),connected=online(p,s)
 if(!allowed('hardware',p))return denied()
 if(connected&&!isDesignSample(p,s,h.rows))return oldDetail17(p,s,list)
 if(!allowed('health',p))return oldDetail17(p,s,list)
 const detail=()=>hardwareDetail(p,s,list)
 const a=phone17(connected?71:73,'设备详情',connected?'手表数据由小林平板同步，点击健康或运动指标查看趋势，底部可解除绑定。':'已绑定，等待在小林端连接。连接后才可同步测量数据。',list)
 if(connected){
  a.text(h.alias||s,28,12,42,5,'pending17').style.fontWeight='bold'
  a.hit('查看记录',70,16,26,8,()=>monitor(p,s,detail),'查看记录').style.cssText+=';background:#e8f2ff;color:#176eff;font-size:3.5cqw'
  ;[1,2,0,3,4,5].forEach((k,i)=>a.hit(metrics[k][0],5+i%3*30,i<3?33:51,29,13,()=>monitor(p,s,detail,k)))
 }else{
  const kind=s.split(' ')[0],idx=['毫米波雷达','血压计','血氧仪','跌倒摄像头','智能手表','蓝牙耳机'].indexOf(kind)
  const icon=a.text(idx<0?kind:'',6,13,18,12,'pending17')
  if(idx>=0)icon.style.background='white url("'+pics.u67+'") '+(idx%2?'79%':'20%')+' '+[28.2,56.9,85.6][Math.floor(idx/2)]+'% / 430% auto no-repeat'
  a.text(h.alias||s,24,12.8,47,5,'pending17').style.fontWeight='bold'
  a.text('设备编号　'+s.split(' ')[1],24,17.8,69,4,'pending17')
  a.text('绑定时间　'+(h.boundAt||'已绑定'),24,21.8,69,4,'pending17')
 }
 a.hit('解绑设备',5,connected?90:50,90,7,()=>{
  const modal=view17(72,'解绑设备','解除绑定后保留该用户的历史测量记录。',detail,880/8.12)
  if(!connected){modal.layer.firstElementChild.style.backgroundImage='linear-gradient(#14203377,#14203377),url('+pics.u73+')';modal.text('',6,39,88,20,'count17');modal.text('解绑后，再次使用需重新绑定。',9,46,82,4,'dayDate17')}
  modal.text('确认解绑'+(h.alias||s)+'？',8,40.6,84,6,'confirm17')
  modal.hit('取消',9,51,40,7,detail,'取消').className='recordTab17'
  modal.hit('确认解绑',51,51,40,7,()=>{h.robot=null;p.hw=p.hw.filter(v=>v!==s);save();list()},'确认解绑').style.background='#ea3949'
 })
}
