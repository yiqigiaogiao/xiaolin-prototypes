const originalMonitor=monitor
const syncOtherDevice=syncMeasurement
syncMeasurement=(p,s)=>{
 if(!pad||p!==person()||p.dev!==current()?.id)return
 if(!isWatch(s))return syncOtherDevice(p,s)
 if(!p.hw.includes(s)||!online(p,s)||!write())return
 const device=instrument(p,s)
 const recent=watchRows(p,s)[0]
 const now=new Date()
 const prior=recent&&(recent.time.startsWith('今天')||new Date(recent.time).toDateString()===now.toDateString())?recent.values:[]
 const i=device.rows.length%5
 const values=[98-i%3,(123+i)+'/'+(79-i),[72,78,75,73,76][i],
  (prior[3]??3000)+210,(prior[4]??128)+9,(Number(prior[5]??1.9)+.12).toFixed(2)]
 device.rows.unshift({time:now.toLocaleString('zh-CN',{hour12:false}),values})
 save()
}
const watchExample=[
 ['20:32',[99,'124/78',76,5280,186,'3.70']],
 ['19:46',[92,'88/64',51,4820,158,'3.39']],
 ['18:15',[98,'118/74',64,4310,134,'3.01']],
 ['11:00',[100,'132/87',108,2920,52,'2.04']]
]
const isWatch=s=>s?.startsWith('智能手表 ')
function watchRows(p,s){
 const rows=instrument(p,s).rows
 if(!isWatch(s)||!p.hw.includes(s)||s!=='智能手表 S'+p.id)return rows
 // Show the design example only for a bound watch without today's measurements.
 const today=new Date().toDateString()
 const saved=rows.filter(r=>!(s==='智能手表 S'+p.id&&p.stats&&r.time==='今天 09:30'))
 if(saved.some(r=>r.time.startsWith('今天')||new Date(r.time).toDateString()===today))return saved
 return [...watchExample.map(([time,values])=>({time:'今天 '+time,values,example:true})),...saved]
}
// Match the original PDF summaries with drillable readings on both clients.
function sampleDay(date,day,saved){
 const rows=watchExample.map(([t,v])=>({time:date+' '+t,values:[...v],example:true}))
 const seed=Math.abs(Math.round(Date.parse(date)/86400000))%7
 if(day){
  const steps=4630+178*seed
  const n=Math.round(Date.parse(date)/86400000)
  const variation=(phase,span)=>Math.round(span*Math.sin(n*phase))
  rows[0].values=[97+variation(1.71,1), (121+variation(2.35,7))+'/'+(77+variation(1.34,5)),77+variation(1.88,6),steps,154+7*seed,(steps*.0007).toFixed(2)]
 }
 const series=(n,total,span)=>{
  const base=Math.floor(total/n),rest=total-base*n
  return Array.from({length:n},(_,j)=>base+(j<rest?1:0)+(j===n-1&&n%2?0:(j%2?1:-1)*(1+(seed+Math.floor(j/2))%span)))
 }
 const sum=fn=>rows.reduce((v,r)=>v+Number(fn(r.values)),0)
 const spo=series(17,2035-sum(v=>v[0]),1)
 const sys=series(17,2541-sum(v=>v[1].split('/')[0]),8)
 const dia=series(17,1638-sum(v=>v[1].split('/')[1]),5)
 const hr=series(52,4396-sum(v=>v[2]),16)
 for(let j=0;j<52;j++){
  const minutes=37+j*20
  const t=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  const i=Math.floor(j/3)
  const values=j%3===0&&i<17?[spo[i],sys[i]+'/'+dia[i],hr[j]]:[null,null,hr[j]]
  rows.push({time:date+' '+t,values,example:true})
 }
 return [...saved.filter(r=>!r.example),...rows].sort((a,b)=>b.time.split(' ').pop().localeCompare(a.time.split(' ').pop()))
}
function dailyWatchRows(p,s,day,date,k,iso,source){
 const rows=s?(source||watchRows(p,s)).filter(r=>(k==null||r.values[k]!=null)&&(r.time.startsWith('今天')?day===0:iso(new Date(r.time))===date)):[]
 if(typeof reportEnabled!=='undefined'&&reportEnabled&&s&&p.hw.includes(s)&&isWatch(s))
  return sampleDay(date,day,rows).filter(r=>k==null||r.values[k]!=null)
 if(s&&p.hw.includes(s)&&!rows.length&&s==='智能手表 S'+p.id){
  for(const [time,values] of watchExample){
   rows.push({time:date+' '+time,values:[...values,'36.5','5.2'],example:true})
  }
 }
 // Vary the latest example by calendar day, consistently on both clients.
 if(day&&rows[0]?.example){
  const i=Math.abs(Math.round(Date.parse(date)/86400000))%7
  const steps=4630+178*i
  rows[0].values=[96+i%4,(118+i)+'/'+(74+i),71+i,steps,154+7*i,(steps*.0007).toFixed(2),(36.3+i*.1).toFixed(1),(5.1+i*.1).toFixed(1)]
 }
 return rows
}
function watchHome(b,n){
 if(n===273){
  const tile=b(6,235,59,57,'可信知识',136)
  tile.className='knowledgeTile'
  tile.style.backgroundImage='url("'+pics.family67[1]+'")'
  return
 }
 const entry=sheet.querySelector('[title="可信知识"]')
 if(!entry)return
 entry.title='健康管理'
 entry.setAttribute('aria-label',entry.title)
 entry.onclick=healthDevices
 entry.className='watchEntry'
 entry.innerHTML='<svg viewBox="0 0 80 70" aria-hidden="true"><defs><linearGradient id="pulseColor" x2="0" y2="1"><stop stop-color="#44dcb4"/><stop offset="1" stop-color="#009c80"/></linearGradient></defs><path fill="url(#pulseColor)" d="M40 65C31 58 6 41 6 23a18 18 0 0 1 34-8 18 18 0 0 1 34 8c0 18-25 35-34 42"/><path d="M14 32h14l6-13 10 27 6-14h16" fill="none" stroke="white" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>健康管理</span>'
}
function healthDevices(){
 const p=person()
 if(!pad||!p)return users()
 close()
 route=repaint
 const list=document.createElement('section')
 list.className='artboard watchView healthDevices'
 list.onrefresh=healthDevices
 list.onpointerdown=list.onpointerup=e=>e.stopPropagation()
 root.append(list)
 const devices=p.hw.filter(s=>measures(s).length)
 const add=()=>healthPairDialog(p,list,button)
 function button(label,run,cls=''){
  const b=document.createElement('button')
  b.textContent=label;b.className=cls;b.onclick=run
  return b
 }
 const header=document.createElement('header')
 const arrow=button('‹',repaint)
 arrow.setAttribute('aria-label','返回上级')
 header.append(arrow,'健康管理',document.createElement('span'))
 const row=document.createElement('div')
 row.className='healthOwner'
 row.append(p.name+'的健康设备',button('＋ 添加设备',add))
 list.append(header,row)
 if(typeof reportEnabled!=='undefined'&&reportEnabled&&allowed('health',p))list.append(button('健康报表',()=>openReport(healthDevices),'reportCTA'))
 for(const s of devices){
  const kind=s.split(' ')[0],h=instrument(p,s),connected=online(p,s)
  const card=document.createElement('article')
  const open=()=>monitor(p,s,healthDevices,measures(s)[0])
  const main=button('',()=>healthDeviceDetail(p,s),'healthDevice')
  main.setAttribute('aria-label',s)
  const photo=document.createElement('span')
  photo.className='devicePhoto'
  const y={'智能手表':243,'血氧仪':372,'血压计':503}[kind]
  if(y){
   queueMicrotask(()=>{if(photo.isConnected)photo.style.backgroundImage='url("'+pics.healthDevices+'")'})
   photo.style.backgroundPosition='-'+(29/3.75)+'cqw -'+y/3.75+'cqw'
  }else photo.textContent=kind==='体温计'?'°C':'血糖'
  const text=document.createElement('span')
  const label=document.createElement('strong')
  label.textContent=h.alias||s
  const status=document.createElement('small')
  status.textContent=(isWatch(s)?'蓝牙':'')+(connected?'已连接':'待连接')
  status.className=connected?'connected':''
  const hint=document.createElement('small')
  hint.textContent=measures(s).map(i=>metrics[i][0]).slice(0,3).join('、')+(isWatch(s)?'等 6 项':'')
  text.append(label,status,hint)
  main.append(photo,text,'›')
  const actions=document.createElement('div')
  if(isWatch(s)){
   const bt=button('蓝牙连接',()=>watchBluetooth(p,s,healthDevices))
   bt.title=connected?'管理蓝牙连接':'连接手表'
   actions.append(bt)
  }else if(!connected)actions.append(button('连接设备',()=>connect(s,healthDevices)))
  if(connected)actions.append(button('同步数据',()=>{
   if(person()!==p||!ownsDevice(p,s)||!online(p,s))return healthDevices()
   const before=instrument(p,s).rows.length
   syncMeasurement(p,s)
   if(instrument(p,s).rows.length>before)say('已同步设备数据')
  },'syncNow'))
  actions.append(button('查看数据',open))
  card.append(main,actions)
  list.append(card)
 }
 if(!devices.length){
  const empty=document.createElement('p')
  empty.textContent='暂无健康设备，请点击「＋ 添加设备」。'
  list.append(empty)
 }
 parent.describe(0,'健康管理','在小林平板直接搜索并配对蓝牙设备。点击设备卡片查看详情或解绑，点击「查看数据」打开测量记录。|手表连接|点击「蓝牙连接」核对手表，连接后在设备卡片点击「同步数据」。断开蓝牙仍可查看历史。|数据说明|预置手表提供示例记录。网页演示连接流程，不访问真实蓝牙。')
 if(!parent.currentHealthRelease?.())parent.scenario('查看手表同步流程',()=>parent.watchWalkthrough())
}
function healthDeviceDetail(p,s){
 const valid=()=>pad&&person()===p&&current()?.id===p.dev&&ownsDevice(p,s)
 if(!valid())return healthDevices()
 const h=instrument(p,s),back=()=>healthDeviceDetail(p,s)
 const name=h.alias&&h.alias!==s?h.alias+'（'+s+'）':s
 function unbind(){
  if(!valid())return healthDevices()
  confirmIt('解绑设备','确定解绑 '+esc(name)+' 吗？连接将断开，历史测量记录仍保留在 '+short(p)+' 名下。',()=>{
   if(valid()){
    h.robot=null
    p.hw=p.hw.filter(id=>id!==s)
    save()
   }
   healthDevices()
  },back)
  parent.describe(0,'解绑设备','确认后断开连接并返回健康管理，历史记录保留。取消或返回可继续查看设备详情。')
 }
 show('设备详情',()=>box(info(name,online(p,s)?'已连接':'待连接')+
  line('当前用户　'+short(p))+line('设备编号　'+esc(s.split(' ').at(-1))))+
  wide('查看数据',()=>monitor(p,s,back,measures(s)[0]))+
  btn('解绑设备',unbind,'wide danger'),healthDevices)
 parent.describe(0,'设备详情','核对设备编号、连接状态和当前用户。点「查看数据」打开测量记录，点「解绑设备」后还需确认。')
}
function watchBluetooth(p,s,back){
 if(!pad||p!==person()||!ownsDevice(p,s))return say('请在平板添加设备')
 const connected=online(p,s)
 const action=connected?'断开连接':'连接手表'
 show('蓝牙连接',()=>box(info(s,connected?'已连接 · '+current().name:'已绑定 · 待连接')+
  line('被看护人 · '+short(p))+line(connected?'断开后停止同步，历史数据保留。':'请开启手表蓝牙并将手表靠近小林。确认后，测量数据将同步到当前被看护人的健康档案。'))+
  wide(action,()=>{
   if(person()!==p||p.dev!==current()?.id||!ownsDevice(p,s))return repaint()
   const h=instrument(p,s)
   h.robot=connected?null:p.dev
   if(!connected)syncMeasurement(p,s)
   save()
   back()
   say(connected?'已断开连接':'手表已连接')
  })+btn('取消',back,'wide'),back)
 parent.describe(0,'蓝牙连接','核对登录人和已绑定的手表。连接后可同步手表数据，断开保留历史记录。此网页演示连接状态，不访问真实蓝牙。')
}
monitor=(p,selected,prev=repaint,k=0,day=0,expanded=false)=>{
 if(!p||p.dev!==current()?.id||!allowed('health',p))return originalMonitor(p,selected,prev,k,day,expanded)
 const devices=[...new Set([...p.hw,...Object.keys(p.instruments||{}).filter(s=>instrument(p,s).rows.length)])].filter(s=>measures(s).length)
 const s=devices.includes(selected)?selected:p.hw.find(isWatch)||devices[0]
 const keys=s?measures(s):[0,1,2,3,4,5]
 if(!keys.includes(k))k=keys[0]
 selectedDevice=s
 const refresh=(metric=k,offset=day,open=false)=>monitor(p,s,prev,metric,offset,open)
 const bound=s&&p.hw.includes(s),connected=bound&&online(p,s)
 const [name,unit]=metrics[k]
 const title='健康监测'
 const now=new Date()
 const dateAt=i=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i)
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const date=iso(dateAt(day))
 const rows=dailyWatchRows(p,s,day,date,k,iso)
 const back=prev
 close()
 route=back
 const el=document.createElement('section')
 el.className='artboard watchView'
 el.onpointerdown=el.onpointerup=e=>e.stopPropagation()
 el.onrefresh=()=>monitor(person(),s,prev,k,day,expanded)
 root.append(el)
 const status=!s?'暂无设备':!bound?'已解绑':!pad?(rows.length?'来自小林':'暂无同步记录'):connected?'蓝牙已连接':'待连接'
 function button(label,fn,cls=''){
  const b=document.createElement('button')
  b.textContent=label;b.className=cls;b.onclick=fn
  return b
 }
 function block(tag,cls,content=''){
  const e=document.createElement(tag);e.className=cls;e.innerHTML=content;el.append(e);return e
 }
 const header=block('header','')
 const arrow=button('‹',back)
 arrow.setAttribute('aria-label','返回上级')
 header.append(arrow,title,document.createElement('span'))
 if(!pad&&typeof reportEnabled!=='undefined'&&reportEnabled)header.lastElementChild.replaceWith(button('健康报表',()=>openReport(()=>refresh()),'reportEntryButton'))
 const source=block('section','watchSource','<strong>'+short(p)+'</strong>')
 if(s){
  const select=document.createElement('select')
  select.setAttribute('aria-label','切换硬件')
  for(const item of devices)select.add(new Option(item,item,false,item===s))
  select.onchange=()=>monitor(p,select.value,prev,k,day)
  source.append(select)
 }
 const state=document.createElement('span')
 state.textContent=status
 source.append(state)
 const dates=block('nav','watchDates')
 const lastDay=day>=-6?0:day+3
 for(let i=lastDay-6;i<=lastDay;i++){
  const d=dateAt(i)
  const b=button('周'+'日一二三四五六'[d.getDay()],()=>refresh(k,i))
  b.setAttribute('aria-pressed',i===day)
  b.title=iso(d);dates.append(b)
 }
 const picker=document.createElement('input')
 picker.type='date';picker.value=date;picker.max=iso(now);picker.setAttribute('aria-label','选择日期')
 picker.onclick=()=>picker.showPicker?.()
 picker.onchange=()=>{if(picker.value&&picker.validity.valid)refresh(k,(Date.parse(picker.value)-Date.parse(iso(now)))/86400000)}
 const label=document.createElement('label')
 label.textContent=date.slice(5);label.append(picker);dates.append(label)
 const tabs=block('nav','watchTabs')
 keys.forEach(i=>{
  const text=metrics[i][0]
  const tab=button(i===4?'热量':text,()=>refresh(i))
  tab.setAttribute('aria-label',text);tab.setAttribute('aria-pressed',i===k);tabs.append(tab)
 })
 const time=r=>r.time.split(' ').pop()
 const latest=rows[0]?.values[k]
 parent.describe(0,'健康监测 · '+name,
  '选择日期和指标，默认显示最近 3 条。点击「查看全部」后，最多显示 6 行，更多记录在卡片内上下滚动查看，表头和「收起」保持可见。点击「收起」恢复前三条。'+(pad?'返回「健康管理」可连接蓝牙、同步数据或管理设备。':'手表通过小林平板同步。')+
  '|当前数据|'+(rows.length?name+' · 最近测量 '+time(rows[0])+' · '+latest+' '+unit:'该日期暂无记录。')+
  '|数据来源|当前为'+p.name+' · '+s+'。预置数据用于走查，双端请使用同一浏览器。')
 if(!parent.currentHealthRelease?.())parent.scenario('查看手表同步流程',()=>parent.watchWalkthrough())
 if(!rows.length){
  block('section','watchCard emptyWatch','<b>'+name+'</b><p>'+(!s?'暂无健康设备':!pad&&bound&&!connected?'等待小林平板连接设备并同步数据':'当日暂无测量记录')+'</p>')
  return
 }
 // Position controls in the original 375-point PDF coordinate system.
 function toggleRows(container){
  // The title, toggle and PDF column headings stay outside the scrolling rows.
  container.classList.add('readingRows')
  container.setAttribute('role','region')
  container.setAttribute('aria-label',date+' '+name+'测量记录')
  const toggle=button('',()=>{
   expanded=!expanded
   paint()
   if(expanded){
    // Reveal only the clipped part of the list, without moving a fully visible card.
    const overflow=container.getBoundingClientRect().bottom-el.getBoundingClientRect().bottom
    if(overflow>0)el.scrollTop+=Math.ceil(overflow)
   }
  },'moreWatch')
  function paint(){
   toggle.textContent=expanded?'收起':'查看全部'
   toggle.setAttribute('aria-label',expanded?'收起测量记录':'查看测量记录')
   toggle.setAttribute('aria-expanded',String(expanded))
   container.classList.toggle('compactReadings',!expanded)
   container.scrollTop=0
   const scrollable=expanded&&rows.length>6
   container.classList.toggle('scrollableReadings',scrollable)
   container.tabIndex=scrollable?0:-1
  }
  paint()
  return toggle
 }
 if(isWatch(s)){
  el.classList.add('watchPaper')
  const paper=block('div','paperBoard')
  const img=document.createElement('img')
  // Intermediate scenes can be removed within the same navigation task.
  queueMicrotask(()=>{if(img.isConnected)img.src=pics['watch'+k]})
  img.alt=name+' · 最近测量 '+latest+' '+unit
  paper.append(img)
  function place(node,x,y,w,h){
   node.style.cssText='position:absolute;left:'+x/3.75+'%;top:'+y/3.75+'cqw;width:'+w/3.75+'%;height:'+h/3.75+'cqw'
   paper.append(node)
  }
  place(arrow,0,38,44,62)
  if(header.lastElementChild.matches('.reportEntryButton'))place(header.lastElementChild,284,48,84,38)
  arrow.textContent='';arrow.className='paperHit'
  place(dates,16,107,343,44)
  place(tabs,9,152,256,48)
  for(const b of tabs.children){b.textContent='';b.className='paperHit'}
  const select=source.querySelector('select')
  select.className='paperPicker'
  place(select,268,152,105,48)
  // The original art uses a 375-point grid. Split it around the live rows
  // so the "about" section stays below the card at any record count.
  const vital=k<3
  const top=vital?(k===1?774:685):834
  const footerY=vital?[834,923,852][k]:834
  paper.style.height=top/3.75+'cqw'
  paper.style.overflow='hidden'
  const table=block('div',vital?'readingTable':'watchCard activityRecords')
  if(vital){
   const recordY=k===1?711:622
   const stamp=document.createElement('span')
   stamp.className='paperDate'
   stamp.textContent=dateAt(day).getMonth()+1+'月'+dateAt(day).getDate()+'日'
   if(rows.length>6)stamp.textContent+=' · '+rows.length+' 条'
   place(stamp,102,recordY-5,153,32)
   const control=rows.length>3?toggleRows(table):document.createElement('span')
   place(control,260,recordY-9,88,39)
   control.style.background='white'
   const ranges=typeof watchRanges==='function'?watchRanges(p):null
   for(const [i,r] of rows.entries()){
    const line=document.createElement('div')
    const stamp=document.createElement('span')
    const result=document.createElement('strong')
    const status=document.createElement('small')
    stamp.textContent=time(r)
    result.textContent=r.values[k]+(k===0?'%':'')
    status.textContent=ranges?(watchFlags(p,r.values,ranges).find(f=>f.metric===k)?.label||'未触发'):
     r.example?['未触发',['血氧偏低','收缩压偏低','心率偏低'][k],k===2?'脉搏偏低':'未触发'][i]||'—':'—'
    if(/偏低|偏高/.test(status.textContent))status.className='low'
    line.append(stamp,result,status)
    table.append(line)
   }
  }else addReadings(table)
  const footer=block('div','paperFooter')
  const tail=document.createElement('img')
  tail.alt=''
  tail.style.marginTop=-footerY/3.75+'cqw'
  footer.append(tail)
  queueMicrotask(()=>{if(tail.isConnected)tail.src=img.src})
  // Keep the PDF header, chart and card geometry for every day, including sync days.
  function valueBox(text,cls,x,y,w,h){
   const field=document.createElement('span')
   field.className='paperField '+cls
   field.textContent=text
   place(field,x,y,w,h)
   return field
  }
  if(day)valueBox('当日','periodLabel',33,219,33,29)
  if(day||!rows[0].example||typeof reportEnabled!=='undefined'&&reportEnabled){
   if(k<3){
    const dy=k===1?89:0
    valueBox(time(rows[0]),'readingTime',133,541+dy,67,28)
    valueBox(latest+' '+unit,'readingValue',200,538+dy,128,33)
   }else{
    const total=valueBox(k===3?Number(latest).toLocaleString('en-US'):latest,'activityTotal',32,249,300,44)
    const suffix=document.createElement('small')
    suffix.textContent=unit
    total.append(suffix)
   }
  }
  header.remove()
  source.remove()
  return
 }else{
   const card=block('section','watchCard','<b>'+name+' · 最近测量</b><h2>'+esc(latest)+' '+unit+'</h2>'+esc(time(rows[0])))
   if(rows.length>1){
    const values=rows.slice(0,12).reverse().map(r=>String(r.values[k]).split('/').map(Number))
    const max=Math.max(...values.flat(),1)
    const bars=document.createElement('div');bars.className='watchBars'
    for(const point of values){
     const col=document.createElement('div')
     for(const value of point){
      const bar=document.createElement('i')
      bar.style.height=Math.max(1,100*value/max)+'%';bar.title=String(value);col.append(bar)
     }
     bars.append(col)
    }
    card.append(bars,k===1?'收缩压（蓝） / 舒张压（橙） · 按同步顺序':'最近记录 · 按同步顺序')
   }
 }
 addReadings(block('section','watchCard'))
 function addReadings(records){
  records.innerHTML='<b>最近记录　'+date+'</b>'
  const list=document.createElement('div')
  if(rows.length>3)records.append(toggleRows(list))
  records.append(list)
  for(const r of rows){
   const row=document.createElement('div');row.className='watchReading'
   row.innerHTML='<span>'+esc(time(r))+'</span><strong>'+esc(r.values[k])+' '+unit+'</strong>'
   list.append(row)
  }
 }
}

// Figma 3216:1546–1864. Review steps render the dialog without binding hardware.
function healthPairDialog(p,list,button){
 const offsets={'智能手表':243,'血氧仪':372,'血压计':503}
 const shade=document.createElement('div')
 shade.className='pairShade'
 shade.setAttribute('role','dialog')
 shade.setAttribute('aria-modal','true')
 shade.setAttribute('aria-label','添加设备')
 list.scrollTop=0
 list.style.overflow='hidden'
 for(const item of list.children)item.inert=true
 list.append(shade)
 let type='智能手表',device='',timer
 function available(){
  let id=3
  while(D.people.some(owner=>owner.hw.some(s=>s.endsWith(' S'+id))))id++
  return type+' S'+id
 }
 function scan(){
  render('search')
  timer=setTimeout(()=>{if(shade.isConnected)render('found')},700)
 }
 function confirm(){
  if(!shade.isConnected)return
  if(p!==person()||p.dev!==current()?.id||!allowed('hardware',p))return repaint()
  if(device!==available())return render('found')
  p.hw.push(device)
  instrument(p,device).robot=p.dev
  if(isWatch(device))syncMeasurement(p,device)
  save()
  render('success')
 }
 function render(state){
  clearTimeout(timer)
  const menu=state==='menu',empty=state==='empty',found=state==='found',success=state==='success'
  if(found||!device)device=available()
  const messages={
   start:['蓝牙添加','选择智能手表、血氧仪或血压计。开启设备电源并靠近平板，再点击「搜索蓝牙设备」。'],
   menu:['设备分类','选择对应的设备类型，切换分类后需重新搜索。'],
   search:['正在搜索','正在查找附近的'+type+'，可取消或模拟未找到设备。'],
   found:['蓝牙搜索结果','核对设备名称和编号。确认添加后，设备将连接到当前小林，并归入'+p.name+'的健康设备。'],
   empty:['未找到蓝牙设备','确认设备已开机并靠近平板，再点击「重新搜索」。取消将返回健康管理。'],
   success:['添加成功',parent.previewBluetooth()?'这是添加成功预览，不会写入设备列表。':'点击完成返回健康管理，查看新设备或同步数据。']
  }
  parent.describe(0,...messages[state])
  if(!success&&!menu&&!empty)parent.scenario('模拟未找到设备',()=>{if(shade.isConnected)render('empty')})
  shade.replaceChildren()
  const dialog=document.createElement('div')
  dialog.className='pairBox '+state
  shade.append(dialog)
  function add(tag,text,cls){
   const el=document.createElement(tag)
   el.textContent=text;el.className=cls;dialog.append(el)
   return el
  }
  function option(kind,label,run,cls){
   const b=button(label,run,cls)
   const icon=document.createElement('i')
   icon.style.backgroundImage='url("'+pics.healthDevices+'")'
   icon.style.backgroundPosition='-'+29/3.75+'cqw -'+offsets[kind]/3.75+'cqw'
   b.prepend(icon);dialog.append(b)
   return b
  }
  if(success){
   add('span','✓','pairCheck')
   add('strong','添加成功','pairTitle')
   add('div',device+' 已加入设备列表。','pairHint')
   dialog.append(button('完成',healthDevices,'pairBlue'))
   return
  }
  add('strong','添加设备','pairTitle')
  add('b','设备分类','pairLabel')
  option(type,type,()=>render(menu?'start':'menu'),'pairSelect').setAttribute('aria-expanded',String(menu))
  if(menu){
   for(const k of Object.keys(offsets))option(k,k,()=>{type=k;device='';render('start')},'pairOption'+(k===type?' selected':''))
  }else if(found){
   const near=add('b','附近的'+type,'pairNear')
   near.append(button('⟳  重新搜索',scan))
   const result=option(type,device,()=>{
    const chosen=result.classList.toggle('selected')
    result.setAttribute('aria-pressed',String(chosen))
    primary.disabled=!chosen
   },'pairResult selected')
   result.setAttribute('aria-pressed','true')
  }else if(empty){
   add('span','','pairLens')
   add('strong','未找到蓝牙设备','pairEmpty')
   add('div','请确认'+type+'已开机，并靠近平板。','pairHint')
  }else{
   add('div','请打开'+type+'的电源，并将它靠近平板。','pairHint')
   const search=button(state==='search'?'正在搜索…':'搜索蓝牙设备',scan,'pairBlue pairScan')
   search.disabled=state==='search'
   if(!search.disabled)search.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L18 17 12 22V2L18 7 5 19" fill="none" stroke="currentColor" stroke-width="2"/></svg>')
   dialog.append(search)
  }
  const primary=button(empty?'重新搜索':'确认添加',empty?scan:confirm,'pairBlue')
  primary.disabled=!empty&&!found
  add('div','','pairFooter').append(button('取消',healthDevices),primary)
 }
 shade.onclick=e=>{if(e.target===shade)healthDevices()}
 shade.onkeydown=e=>{if(e.key==='Escape')healthDevices()}
 shade.preview=render
 render('start')
}
