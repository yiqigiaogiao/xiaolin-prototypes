function syncMeasurement(p,s){
 if(!pad||p!==person()||!online(p,s)||!write())return
 const rows=instrument(p,s).rows,i=rows.length%5
 rows.unshift({time:new Date().toLocaleString('zh-CN'),values:[98-i%3,(123+i)+'/'+(79-i),[72,78,75,73,76][i],3280+i*210,130+i*9,(1.9+i*.12).toFixed(2),(36.4+i*.1).toFixed(1),(5.1+i*.1).toFixed(1)]})
 save()
}
function monitor(p,selected,prev=repaint,k=0,day=0,expanded=false){
 if(!p||!current()||p.dev!==current().id)return users()
 if(!allowed('health',p))return denied()
 const sources=[...new Set([...p.hw,...Object.keys(p.instruments||{}).filter(s=>p.instruments[s].rows.length)])].filter(s=>measures(s).length)
 const s=sources.includes(selected)?selected:sources[0]
 selectedDevice=s
 const keys=s?measures(s):[]
 if(keys.length&&!keys.includes(k))k=keys[0]
 const refresh=(metric=k,date=day)=>monitor(p,s,prev,metric,date)
 const rows=s?instrument(p,s).rows.filter(r=>r.values[k]!=null):[]
 const now=new Date()
 const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()+day)
 const dayRows=rows.filter(r=>r.time.startsWith('今天')?day===0:new Date(r.time).toDateString()===date.toDateString())
 close()
 parent.describe(0,pad?'健康监测':expanded?metrics[k][0]+'记录':'健康监测 · '+metrics[k][0],'按日期查看'+metrics[k][0]+'数据。点击右侧设备名称切换数据来源，点击测量记录查看明细。'+(pad?'右上角进入设备管理，已连接设备可在底部同步数据。':''))
 const sourceSample=!pad&&isDesignSample(p,s,rows)&&day===0
 const board=expanded&&sourceSample?({0:42,3:51})[k]:[41,44,45,50,53,54][k]
 const a=art(pad?'monitor'+(board||41):board||41,expanded?()=>refresh():prev)
 if(pad){
  // 复用健康监测画板的标题、日期和指标栏，数据区只显示当前用户的记录。
  a.layer.classList.add('padHealth')
  const header=a.place('div',0,0,100,24.8)
  header.style.background=a.layer.style.backgroundImage+' top center / 100% '+(10000/24.8)+'% no-repeat'
  a.layer.style.background='#f5f6f8'
  const manage=()=>hardware(()=>refresh())
  a.hit('设备管理',74,5,24,6,manage,'设备管理').className='healthManage'
  const bound=s&&p.hw.includes(s),connected=bound&&online(p,s)
  const status=!s?'暂无健康设备':!bound?'已解绑 · 历史记录':connected?'已连接':'待连接'
  const source=a.text([p.name,s,status].filter(Boolean).join(' · '),5,82,90,6,'healthSource')
  source.title=source.textContent
  if(connected&&write()){
   a.hit('同步数据',5,89,90,7,()=>{syncMeasurement(p,s);refresh(k,0)},'同步数据')
  }else if(!s||bound&&!connected){
   a.hit('管理硬件',5,89,90,7,manage,s?'去连接设备':'添加智能硬件')
  }
 }else healthArtwork(a.layer,board||41)
 a.layer.classList.add('monitorPage')
 a.arrow()
 const weekdays=['日','一','二','三','四','五','六']
 const week=a.place('div',5,13.4,64,5)
 week.style.background='white';week.style.borderRadius='6cqw'
 const first=day-(date.getDay()+6)%7
 const start=Math.max(0,(date.getDay()+6)%7-4)
 for(let i=0;i<5;i++){
  const offset=first+start+i
  const tab=a.place('button',5.4+i*12.8,13.6,12,4.5)
  tab.textContent='周'+weekdays[(start+i+1)%7]
  tab.setAttribute('aria-pressed',offset===day)
  tab.disabled=offset>0
  tab.onclick=()=>refresh(k,offset)
 }
 a.text((date.getMonth()+1)+'-'+date.getDate(),73,13.7,21.8,4.4,'dateLabel')
 const calendar=a.place('input',72,13,24,5.8)
 calendar.type='date';calendar.setAttribute('aria-label','选择日期')
 calendar.style.opacity=0
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 calendar.value=iso(date);calendar.max=iso(now)
 calendar.onclick=()=>calendar.showPicker?.()
 calendar.onchange=()=>{if(calendar.value&&calendar.validity.valid)refresh(k,Math.round((Date.parse(calendar.value)-Date.parse(iso(now)))/86400000))}
 const select=a.place('select',73,19.5,24,4.2)
 select.setAttribute('aria-label','切换硬件')
 select.add(new Option('⇄ '+(s?.split(' ')[0]||'暂无设备'),'',true,true))
 for(const item of sources)select.add(new Option(item,item))
 select.onchange=()=>{if(select.value)monitor(p,select.value,prev,k,day)}
 if(keys.length&&keys.length!==6){
  const strip=a.place('div',3,19.4,69,4.4);strip.style.background='#f2f5f9'
 }
 ;(keys.length?keys:[0,1,2,3,4,5]).forEach((id,i)=>{
  const tab=a.hit(metrics[id][0],2.5+i*11.55,19.3,11.55,4.6,()=>refresh(id))
  if(keys.length&&keys.length!==6){tab.textContent=metrics[id][0];tab.className='metricTab';tab.setAttribute('aria-pressed',k===id)}
 })
 const bottom=pad?76:[62,66.6,62,64.5,56,51][k]||62
 if(!dayRows.length){
  a.text(s?'当日暂无测量记录':pad?'连接设备后即可查看测量记录':'请先绑定设备，等待小林同步',6,26.5,88,bottom-27.5,'monitorEmpty')
  return
 }
 const history=()=>{
  if(sourceSample&&(k===0||k===3))return monitor(p,s,prev,k,day,!expanded)
  const items=sourceSample?designReadings[k]:dayRows.map(r=>[r.time,r.values[k]])
  if(pad){
   const panel=a.place('div',5,25.5,90,55)
   panel.className='healthHistory'
   for(const [time,value] of items){
    const line=document.createElement('div')
    line.textContent=time
    const result=document.createElement('strong')
    result.textContent=value+' '+metrics[k][1]
    line.append(result);panel.append(line)
   }
   const fold=a.hit('收起测量记录',5,75,90,6,()=>refresh(),'收起测量记录')
   fold.className='healthManage'
   route=()=>refresh()
   a.layer.querySelector('[aria-label="返回上级"]').onclick=route
   return
  }
  show(metrics[k][0]+'记录',()=>items.map(([time,value])=>box(info(time,value+' '+metrics[k][1]))).join(''),()=>refresh())
 }
 const values=dayRows.map(r=>r.values[k])
 if(!sourceSample){
  const chart=a.place('div',6,26.5,88,bottom-27.7)
  chart.className='metricPlot'
  const points=values.map(v=>parseFloat(v)).reverse()
  const unit=metrics[k][1]
  const mean=nums=>+(nums.reduce((v,n)=>v+n,0)/nums.length).toFixed(1)
  const value=k>=3?values[0]:mean(points)
  chart.innerHTML='<strong>'+metrics[k][0]+' · '+(k===1||k>=3?'最近一次':'当日平均')+'</strong><div>'+esc(value)+' <small>'+unit+'</small></div>'
  if(k===1){
   const lower=values.map(v=>+v.split('/')[1])
   chart.innerHTML='<strong>当日平均血压</strong><div class="pressure"><span>收缩压<br><b>'+value+'</b> mmHg</span><span>舒张压<br><b>'+mean(lower)+'</b> mmHg</span></div>'
  }
  if(k<3)chart.innerHTML+='<section>最高 '+Math.max(...points)+'　　 最低 '+Math.min(...points)+'　　 测量 '+points.length+' 次</section>'
  if(points.length<2)chart.innerHTML+='<p>最近测量　'+esc(dayRows[0].time)+'</p>'
  else{
   const series=[points]
   if(k===1)series.push(values.map(v=>+v.split('/')[1]).reverse())
   const low=Math.min(...series.flat()),high=Math.max(...series.flat())
   chart.innerHTML+='<svg viewBox="0 0 300 110">'+series.map((line,i)=>'<polyline fill="none" stroke="'+(i?'#ff8b31':'#2482ff')+'" stroke-width="2" points="'+line.map((v,j)=>[8+284*j/(line.length-1),98-86*(v-low)/Math.max(1,high-low)]).join(' ')+'"/>').join('')+'</svg>'
  }
  chart.innerHTML+='<button>查看测量记录（'+values.length+' 条）　›</button>'
  chart.querySelector('button').setAttribute('aria-label','查看测量记录')
  chart.querySelector('button').onclick=history
 }else{
  a.hit(expanded?'收起测量记录':'查看测量记录',6,bottom-6,88,6,history)
  if(k===3||k===4){
   const label=a.text((date.getMonth()+1)+'月'+date.getDate()+'日 14时–15时',k===3?49:48,k===3?43:38.4,29,1.8,'chartTime')
   label.style.pointerEvents='none'
  }
 }
}
