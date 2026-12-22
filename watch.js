const originalMonitor=monitor
const syncOtherDevice=syncMeasurement
syncMeasurement=(p,s)=>{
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
 const today=new Date()
 const synced=rows.some(r=>new Date(r.time).toDateString()===today.toDateString())
 // The legacy seed is a placeholder, never replace user measurements.
 return rows.flatMap(r=>p.id===1&&s==='智能手表 S1'&&r.time==='今天 09:30'
  ?watchExample.filter(([time])=>!synced||time<=today.toTimeString().slice(0,5)).map(([time,values])=>({time:'今天 '+time,values,example:true})):r)
}
function watchHome(b){
 const entry=chip(b,103,17,60,22,'健康管理',()=>health())
 entry.classList.add('watchEntry')
}
function watchBluetooth(p,s,back){
 if(!pad||p!==person()||!p.hw.includes(s))return back()
 const connected=online(p,s)
 const action=connected?'断开连接':'连接手表'
 show('蓝牙连接',()=>box(info(s,connected?'已连接 · '+current().name:'已绑定 · 待连接')+
  line('被看护人 · '+short(p))+line(connected?'断开后停止同步，历史数据保留。':'请开启手表蓝牙并将手表靠近小林。确认后，测量数据将同步到当前被看护人的健康档案。'))+
  wide(action,()=>{
   if(person()!==p||!p.hw.includes(s))return repaint()
   const h=instrument(p,s)
   h.robot=connected?null:p.dev
   if(!connected&&!h.rows.length)syncMeasurement(p,s)
   else save()
   back()
   say(connected?'已断开连接':'手表已连接')
  })+btn('取消',back,'wide'),back)
 parent.describe(0,'蓝牙连接','核对登录人和已绑定的手表。连接后可同步手表数据，断开保留历史记录。此网页演示连接状态，不访问真实蓝牙。')
}
monitor=(p,selected,prev=repaint,k=0,day=0,expanded=false)=>{
 if(!p||p.dev!==current()?.id||!allowed('health',p))return originalMonitor(p,selected,prev,k,day,expanded)
 const devices=[...new Set([...p.hw,...Object.keys(p.instruments||{}).filter(s=>instrument(p,s).rows.length)])].filter(s=>measures(s).length)
 const s=devices.includes(selected)?selected:p.hw.find(isWatch)||devices[0]
 if(s&&!isWatch(s))return originalMonitor(p,s,prev,k,day,expanded)
 if(k>5)k=0
 selectedDevice=s
 const refresh=(metric=k,offset=day,open=false)=>monitor(p,s,prev,metric,offset,open)
 const bound=s&&p.hw.includes(s),connected=bound&&online(p,s)
 const [name,unit]=metrics[k]
 const title=pad?'健康管理':'健康监测'
 const now=new Date()
 const dateAt=i=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i)
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const date=iso(dateAt(day))
 const rows=s?watchRows(p,s).filter(r=>r.values[k]!=null&&(r.time.startsWith('今天')?day===0:iso(new Date(r.time))===date)):[]
 const sample=rows[0]?.example
 const back=expanded?()=>refresh():prev
 close()
 route=back
 const el=document.createElement('section')
 el.className='artboard watchView'
 el.onpointerdown=el.onpointerup=e=>e.stopPropagation()
 el.onrefresh=()=>monitor(person(),s,prev,k,day,expanded)
 root.append(el)
 const status=!s?'暂无设备':!bound?'已解绑':connected?'蓝牙已连接':'待连接'
 const manage=()=>hardware(()=>monitor(person(),s,prev,k,day))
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
 header.append(arrow,expanded?name+'记录':title,pad?button('设备管理',manage):document.createElement('span'))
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
 if(pad){
  const bar=block('div','watchActions')
  if(bound){
   bar.append(button('蓝牙连接',()=>watchBluetooth(p,s,()=>refresh())))
   if(connected)bar.append(button('同步数据',()=>{
    syncMeasurement(p,s);refresh(k,0);say('已同步手表数据')
   },'syncNow'))
  }else bar.append(button('管理硬件',manage))
 }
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
 metrics.slice(0,6).forEach(([text],i)=>{
  const tab=button(i===4?'热量':text,()=>refresh(i))
  tab.setAttribute('aria-label',text);tab.setAttribute('aria-pressed',i===k);tabs.append(tab)
 })
 const time=r=>r.time.split(' ').pop()
 const latest=rows[0]?.values[k]
 parent.describe(0,expanded?name+'记录':pad?title:'健康监测 · '+name,
  '按被看护人、手表和日期查看六项数据。'+(pad?'在「蓝牙连接」确认手表，连接后点「同步数据」。':'手表通过小林平板同步。')+
  '|当前数据|'+(rows.length?name+' · 最近测量 '+time(rows[0])+' · '+latest+' '+unit:'该日期暂无记录。')+
  '|数据来源|默认手表展示设计稿中的示例图表和部分测量记录。新增同步后按本地记录绘制，双端请使用同一浏览器。')
 parent.scenario('查看手表同步流程',()=>parent.watchWalkthrough())
 if(!rows.length){
  block('section','watchCard emptyWatch','<b>'+name+'</b><p>'+(s?'当日暂无测量记录':'暂无健康设备')+'</p>')
  return
 }
 function artwork(id,alt){
  const img=block('img','watchChart')
  img.src=pics['watch'+id];img.alt=alt
 }
 if(!expanded){
  if(sample){
   artwork(k,['血氧 92–100%，最近 99%','血压 88–132 / 64–87 mmHg，最近 124/78','心率 51–108 次/分，最近 76','5,280 步','186 千卡','3.70 公里'][k])
   if(k>=3)artwork('compare'+k,name+'与本周同期平均值对比')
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
 }
 const records=block('section','watchCard','<b>最近记录　'+date+'</b>')
 if(!expanded)records.append(button('查看测量记录',()=>refresh(k,day,true),'moreWatch'))
 for(const r of rows.slice(0,expanded?rows.length:3)){
  const row=document.createElement('div');row.className='watchReading'
  row.innerHTML='<span>'+esc(time(r))+'</span><strong>'+esc(r.values[k])+' '+unit+'</strong>'
  records.append(row)
 }
}
