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
