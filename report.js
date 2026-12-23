// Render the same report content locally, independent of viewport or scroll position.
function downloadHealthReport(name,period,stats,sections){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 const font=(size,weight)=>weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
 const lines=[]
 let y=438
 function paragraph(text,heading=false){
  ctx.font=font(heading?42:35,heading?700:400)
  let line=''
  for(const ch of text){
   if(ctx.measureText(line+ch).width>930){lines.push([line,y,heading]);y+=56;line=''}
   line+=ch
  }
  lines.push([line,y,heading]);y+=heading?70:76
 }
 for(const [title,...parts] of sections){
  if(title)paragraph(title,true)
  for(const text of parts)paragraph(text)
  y+=20
 }
 canvas.width=1080;canvas.height=y+30
 ctx.fillStyle='#f3f8ff';ctx.fillRect(0,0,1080,canvas.height)
 ctx.fillStyle='#176cec';ctx.fillRect(0,0,1080,210)
 function draw(text,x,y,size,color,weight=400,max=930){
  ctx.font=font(size,weight);ctx.fillStyle=color;ctx.fillText(text,x,y,max)
 }
 draw('健康报告',70,84,56,'white',700)
 draw(name+'    ·    '+period,70,150,35,'white')
 ctx.fillStyle='white';ctx.fillRect(48,190,984,194)
 stats.forEach(([label,value,note],i)=>{
  draw(label,75+i*325,240,31,'#546881')
  draw(value,75+i*325,300,42,'#176cec',700,295)
  draw(note,75+i*325,353,29,'#546881',400,295)
 })
 for(const [text,top,heading] of lines)draw(text,75,top,heading?42:35,heading?'#1459b6':'#263e5e',heading?700:400)
 const a=document.createElement('a')
 a.href=canvas.toDataURL('image/png')
 if(!a.href.startsWith('data:image/png'))throw Error()
 a.download='健康报告-'+period.replace(' 至 ','_')+'.png'
 document.body.append(a);a.click();a.remove()
}
// Calendar periods are local to the tablet and include both endpoints.
const reportEnabled=parent.currentHealthRelease?.()===true
const sourceLabels=['手表异常','舌诊记录','日常沟通','提醒任务']
const stamp=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
function watchRanges(p){
 const pref=JSON.parse(localStorage.getItem('xl-defaults')||'{}')
 return [[90,135,80,180],[60,85,50,110],[60,100,50,150],[95,100,93,100]].map(([low,high,min,max],i)=>{
  const saved=String(p.limits?.[i]??pref[i]??'').split('-').map(Number)
  return saved.length===2&&saved[0]>=min&&saved[1]<=max&&saved[0]<saved[1]?saved:[low,high]
 })
}
function watchFlags(p,values,ranges=watchRanges(p)){
 const vals=String(values[1]).split('/')
 vals[2]=values[2];vals[3]=values[0]
 const flags=[]
 ranges.forEach(([lo,hi],i)=>{
  const v=vals[i]
  if(v==null||v===''||!Number.isFinite(+v)||(+v>=lo&&+v<=hi))return
  const name=['收缩压','舒张压','心率','血氧'][i]
  const text=name+' '+v+[' mmHg',' mmHg',' 次/分','%'][i]+'（设定范围 '+lo+'–'+hi+'）'
  flags.push({metric:[1,1,2,0][i],name,text,label:name+(+v<lo?'偏低':'偏高')})
 })
 return flags
}
function reportData(p,dateAt,days,offset){
 const events=[]
 const ranges=watchRanges(p)
 const add=(kind,time,title,body,flag=true,values)=>{
  const d=new Date(time)
  if(!isNaN(d))events.push({kind,time:d,date:stamp(d),title,body,flag,values})
 }
 for(const s of new Set([...p.hw,...Object.keys(p.instruments||{})].filter(isWatch))){
  const rows=watchRows(p,s)
  for(let day=offset*days;day<(offset+2)*days;day++){
   const d=dateAt(-day)
   dailyWatchRows(p,s,-day,stamp(d),null,stamp,rows).forEach(({time,values})=>{
    const flags=watchFlags(p,values,ranges)
    const when=new Date(stamp(d)+'T'+time.split(' ').pop())
    add(0,when,flags.map(f=>f.name).join('、')+'超出范围',s+' · '+flags.map(f=>f.text).join('；'),!!flags.length,values)
   })
  }
 }
 for(const t of p.reports||[])add(1,t,'已完成舌诊','已生成报告，尚无结构化异常结果。请查看平板舌诊历史。',false)
 for(const t of p.tasks??(p.id===1?[{name:'早餐',time:'08:00',on:true}]:[])){
  if(!t.on)continue
  const due=new Date(stamp(dateAt(0))+'T'+t.time)
  if(due<=new Date())add(3,due,t.name,t.confirmed===new Date().toLocaleDateString('sv-SE')?'已确认':'提醒已到期，尚未收到确认。',t.confirmed!==new Date().toLocaleDateString('sv-SE'))
 }
 // Existing sample account only. Do not seed findings for newly created users.
 if(p.id===1)for(const [k,n,title,body,flag] of [
  [1,1,'舌诊复查','采集完成，未标记需复核的舌象变化。',false],
  [1,5,'舌诊初查','采集完成，留作后续对比。',false],
  [1,21,'舌诊记录','采集完成，未标记需复核的舌象变化。',false],
  [1,2,'舌苔变化','舌诊报告提示苔厚，建议在相同光线下复拍核对。'],
  [2,1,'活动后疲倦','本人提到散步后有些累，可询问持续时间与活动量。'],
  [2,4,'食欲变化','本人提到最近胃口一般。可继续了解进食情况。'],
  [3,3,'午间散步','提醒到期后未确认，不等于未完成。'],
  [1,13,'舌象复查','拍摄光线不足，待重新采集。'],
  [2,17,'饮水情况','本人提到白天常忘记喝水。'],
  [3,10,'早餐提醒','未收到确认。'],[3,19,'晚间提醒','未收到确认。']
 ])add(k,dateAt(-n),title,body,flag)
 return events.sort((a,b)=>b.time-a.time)
}
function openReport(back,days=7,offset=0,view='健康报表',index=0,interpretation=''){
 const p=person()
 if(!p||!allowed('health',p))return denied()
 const now=new Date(),dateAt=n=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+n,9)
 const all=reportData(p,dateAt,days,offset)
 const bounds=i=>[stamp(dateAt(1-(i+1)*days)),stamp(dateAt(-i*days))]
 const period=i=>{const [a,b]=bounds(i);return all.filter(e=>e.date>=a&&e.date<=b)}
 const [from,to]=bounds(offset),items=period(offset)
 const count=(list,k)=>list.filter(e=>e.kind===k&&e.flag).length
 const nums=sourceLabels.map((_,k)=>count(items,k))
 const prev=period(offset+1)
 const go=(v='健康报表',i=0)=>openReport(back,days,offset,v,i)
 const k=sourceLabels.findIndex(t=>view.startsWith(t))
 const up=view==='健康报表'?back:view.endsWith('详情')?()=>go(sourceLabels[k]):()=>go()
 close();route=up
 const page=document.createElement('section')
 page.className='artboard watchView report17'
 page.onpointerdown=page.onpointerup=e=>e.stopPropagation()
 page.overview=(latest=false)=>latest?openReport(back,days):go()
 page.onrefresh=()=>go(view,index)
 page.restartReport=()=>go('正在解读')
 root.append(page)
 function node(host,tag,text='',cls=''){
  const el=document.createElement(tag);el.className=cls;el.textContent=text;host.append(el);return el
 }
 function button(host,label,run,cls=''){
  const b=node(host,'button',label,cls);b.onclick=run;b.setAttribute('aria-label',label);return b
 }
 const header=node(page,'header')
 button(header,'返回上级',up).textContent='‹'
 node(header,'strong',view)
 node(header,'small',p.name)
 const periodText=from+' 至 '+to
 const section=label=>{const card=node(page,'section','','reportBox');node(card,'h3',label);return card}
 const heart=items.filter(e=>e.values?.[2]!=null).map(e=>Number(e.values[2]))
 const pressure=items.filter(e=>e.values?.[1])
 const tongue=items.filter(e=>e.kind===1).length
 const stats=[
  ['平均心率',heart.length?(heart.reduce((a,b)=>a+b,0)/heart.length).toFixed(1)+' 次/分':'暂无记录',heart.length?'范围 '+Math.min(...heart)+'–'+Math.max(...heart):''],
  ['血压检测',pressure.length+' 次',pressure.length?'最近 '+pressure[0].values[1]+' mmHg':'暂无记录'],
  ['舌诊检查',tongue+' 次',nums[1]+' 次待复核']
 ]
 const readings=stats.map(([name,value,note])=>name+' '+value+' '+note).join('，')
 const summary=sourceLabels.map((t,i)=>t+(items.some(e=>e.kind===i)?' '+nums[i]+[' 次需关注',' 条待复核',' 条线索',' 条未确认'][i]:'暂无记录')).join('，')
 const evidence=['收缩压','舒张压','心率','血氧'].map(t=>{
  const n=items.filter(e=>e.kind===0&&e.flag&&e.title.includes(t)).length
  return n?t+'超出设定范围 '+n+' 次':''
 }).filter(Boolean).join('，')
 const guidance=['请核对测量条件和个人阈值，复测后仍反复超出范围时，带上记录咨询医生。','舌象受光线和拍摄角度影响，单张照片不能确定疾病。','可以聊聊这些变化持续了多久，有没有影响日常生活。','聊聊提醒时间是否合适，按日常作息调整。']
 const questions=[
  ...(items.some(e=>e.title==='活动后疲倦')?['散步后觉得累时，走了多久？停下来休息后有没有缓解？']:[]),
  ...(nums[0]?['读数超出范围时，刚运动过还是正在休息？当时有没有不舒服？']:[]),
  ...(nums[3]?['未确认的提醒中，哪些已经做了？哪些需要家人帮忙？']:[]),
  '和上一周期相比，日常活动时的感受有什么变化？'
 ]
 page.dataset.period=days+':'+offset
 const intro=k>=0?[
  '查看测量时间、设备和具体读数。',
  '统计本期舌诊次数，逐条区分采集完成、需要复核和建议重拍。',
  '了解被看护人主动提到的变化。沟通线索不计入体征异常。',
  '只统计到期后仍未确认的提醒，未确认不代表没有完成。'
 ][k]:view==='健康报表'?'切换 7 天或 30 天，点击日期两侧的箭头切换周期。趋势图按天展示末次读数，环形图按来源统计待关注记录。点击图例查看详情。':view==='正在解读'?'系统正在汇总当前周期的健康记录，完成后自动展示报告。返回可取消本次解读。':'查看本期体征变化、复测建议和日常生活建议。手表数据和沟通线索不能直接确定病因。'
 if(view!=='完整报告')parent.describe(0,view,intro+'|统计周期|'+periodText+'。'+readings+'。|数据范围|原型使用示例数据。|解读|点击健康解读后自动展示完整报告。展开各项查看原理及复测方法。可用的本地模型仅根据汇总选择跟进问题。'+(pad?'':'App 可将完整报告下载为 PNG 图片。'))
 const palette=['#2879fa','#8b68ed','#12b99a','#ff9951']
 function trend(){
  const hero=node(page,'section','','reportHero')
  const top=node(hero,'div','','trendHead')
  node(top,'strong','手表趋势')
  const tabs=node(top,'div','','metricTabs')
  const plot=node(hero,'div')
  const dates=Array.from({length:days},(_,i)=>stamp(dateAt(i+1-(offset+1)*days)))
  const byDate=new Map(dates.map(d=>[d,[]]))
  for(const e of items)if(e.values)byDate.get(e.date)?.push(e.values)
  const labels=['心率','血压','血氧']
  function draw(m){
   plot.replaceChildren()
   ;[...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===m))
   const key=[2,1,0][m],unit=['次/分','mmHg','%'][m]
   const daily=dates.map(d=>{
    const raw=byDate.get(d).find(v=>v[key]!=null)?.[key]
    return raw==null?[]:String(raw).split('/').map(Number).filter(Number.isFinite)
   })
   const numbers=daily.flat()
   if(!numbers.length){node(plot,'p','本期暂无'+labels[m]+'记录');return}
   const headline=node(plot,'div','','trendValue')
   const latest=daily.findLast(v=>v.length)
   node(headline,'b',latest.join('/'))
   node(headline,'small',unit)
   node(headline,'span',m===1?'每日末次 · 高压 / 低压':'每日末次读数')
   const low=Math.min(...numbers)-2,high=m===2?Math.min(100,Math.max(...numbers)+1):Math.max(...numbers)+1
   const x=i=>10+i*271/(days-1),y=n=>78-(n-low)*68/(high-low)
   let svg='<defs><linearGradient id="trendFill" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".36"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>'
   for(const v of [low,Math.round((low+high)/2),high])svg+='<path d="M10 '+y(v)+'H281" stroke="white" stroke-opacity=".26" stroke-dasharray="3 4"/><text x="318" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>'
   for(const j of m===1?[0,1]:[0]){
    const color=j?'#91ffe3':'white'
    let segment=[]
    for(let i=0;i<=days;i++){
     const n=daily[i]?.[j]
     if(n!=null){segment.push([x(i),y(n)]);continue}
     if(!segment.length)continue
     const path='M'+segment.join(' L')
     if(m!==1)svg+='<path d="'+path+' V86 H'+segment[0][0]+' Z" fill="url(#trendFill)"/>'
     svg+='<path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>'
     for(const [a,b] of segment)if(days===7||a===segment.at(-1)[0])svg+='<circle cx="'+a+'" cy="'+b+'" r="3.5" fill="#2271ef" stroke="'+color+'" stroke-width="2"/>'
     segment=[]
    }
   }
   dates.forEach((d,i)=>{if(days===7||[0,6,12,18,24,29].includes(i))svg+='<text x="'+x(i)+'" y="104" text-anchor="middle">'+d.slice(5).replace('-','/')+'</text>'})
   const chart=node(plot,'div','','trendGraph')
   chart.innerHTML='<svg viewBox="-7 0 330 110" role="img" aria-label="'+labels[m]+'每日末次读数">'+svg+'</svg>'
   chart.title=dates.map((d,i)=>d+' '+(daily[i].join('/')||'—')).join('\n')
   const foot=node(plot,'div','','trendFoot')
   const values=items.filter(e=>e.values?.[key]!=null)
   node(foot,'span','本期测量 '+values.length+' 次')
   const range=j=>{const ns=values.map(e=>Number(String(e.values[key]).split('/')[j])).filter(Number.isFinite);return Math.min(...ns)+'–'+Math.max(...ns)}
   node(foot,'span',m===1?'高压 '+range(0)+' · 低压 '+range(1):'范围 '+range(0)+' '+unit)
  }
  labels.forEach((name,i)=>button(tabs,name,()=>draw(i)))
  draw(0)
 }
 function breakdown(){
  const card=section('本期待关注')
  const total=nums.reduce((a,b)=>a+b,0)
  const body=node(card,'div','','sourceBreakdown')
  const ring=node(body,'div','','sourceRing')
  const slices=[]
  let start=0
  nums.forEach((n,i)=>{
   if(!n)return
   const end=start+360*n/total
   slices.push(palette[i]+' '+start+'deg '+(end-Math.min(2,(end-start)/4))+'deg','white 0 '+end+'deg')
   start=end
  })
  if(total)ring.style.background='conic-gradient('+slices.join(',')+')'
  const center=node(ring,'div')
  node(center,'strong',String(total))
  node(center,'small','条记录')
  const list=node(body,'div','','sourceList')
  sourceLabels.forEach((t,i)=>{
   const row=button(list,t,()=>go(t),'reportRow')
   row.style.setProperty('--dot',palette[i])
   node(row,'span',items.some(e=>e.kind===i)?String(nums[i]):'—')
   node(row,'b','›')
  })
  const base=count(prev,0),delta=nums[0]-base
  if(delta&&items.some(e=>e.kind===0)&&prev.some(e=>e.kind===0))node(card,'small','需要关注的手表读数比上期'+(delta>0?'多 ':'少 ')+Math.abs(delta)+' 次','comparison')
 }
 function overview(){
  const row=node(page,'div','','reportStats')
  const marks=['M12 21C8 18 2 14 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 6-6 10-10 13ZM4 12h5l2-3 2 6 2-3h5','M3 15a9 9 0 1 1 18 0M12 13l5-5M5 19h14M10 13a2 2 0 1 0 4 0 2 2 0 1 0-4 0','M6 4H4v17h16V4h-2M8 2h8v5H8zM8 12h8M8 16h5']
  stats.forEach(([name,value,note],i)=>{
   const cell=node(row,'div')
   const title=node(cell,'small',name)
   title.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="'+['#fb6575','#2279f6','#9066eb'][i]+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+marks[i]+'"/></svg>')
   const val=node(cell,'strong',value.split(' ')[0])
   node(val,'small',value.split(' ')[1]||'')
   node(cell,'small',note.replace('最近 ',''))
  })
 }
 if(view==='健康报表'){
  const tabs=node(page,'div','','reportTabs')
  for(const d of [7,30])button(tabs,'近'+d+'天',()=>openReport(back,d)).setAttribute('aria-pressed',d===days)
  const nav=node(page,'nav')
  button(nav,'上一周期',()=>openReport(back,days,offset+1)).textContent='‹'
  node(nav,'small',periodText)
  button(nav,'下一周期',()=>openReport(back,days,offset-1)).disabled=!offset
  nav.lastChild.textContent='›'
  trend()
  overview()
  breakdown()
  const activity=section('每日步数')
  const buckets=Array.from({length:days},(_,i)=>{
   const date=stamp(dateAt(i+1-(offset+1)*days))
   return {date,steps:items.find(e=>e.date===date&&e.values?.[3]!=null)?.values[3]}
  })
  const valid=buckets.filter(b=>b.steps!=null)
  if(valid.length){
   const peak=Math.max(...valid.map(b=>b.steps),1)
   node(activity,'small','日均 '+Math.round(valid.reduce((n,b)=>n+Number(b.steps),0)/valid.length).toLocaleString('zh-CN')+' 步 · 有记录 '+valid.length+' 天')
   const bars=node(activity,'div','','activityBars')
   for(const {date,steps} of buckets){
    const bar=node(bars,'i')
    bar.style.height=100*(steps||0)/peak+'%'
    bar.title=date+' · '+(steps==null?'无记录':steps+' 步')
   }
   const axis=node(activity,'div','','activityAxis')
   for(const d of [from,to])node(axis,'small',d.slice(5).replace('-','/'))
  }else node(activity,'small','本期暂无步数记录')
  node(page,'small','仅供健康管理参考，不用于诊断。')
  page.classList.add('reportOverview')
  const dock=node(page,'div','','reportDock')
  button(dock,'健康解读',()=>go('正在解读'),'reportCTA')
 }else{
  node(page,'small',periodText)
  if(k>=0){
   const records=items.filter(e=>e.kind===k&&(k!==0||e.flag))
   const detail=view.endsWith('详情')
   const card=section(['需要关注的读数','采集与复核','本人反馈','任务确认情况'][k])
   if(!records.length)node(card,'p',items.some(e=>e.kind===k)?'本期没有需要关注的读数':'本期暂无记录')
   for(const [i,e] of records.entries()){
    if(detail&&i!==index)continue
    const entry=node(card,'div','','reportEntry')
    node(entry,'small',stamp(e.time)+'  '+e.time.toTimeString().slice(0,5))
    node(entry,'strong',e.title)
    if(detail)node(entry,'p',e.body)
    else button(entry,'查看详情',()=>go(view+'详情',i))
   }
   if(detail||!records.length)button(page,'返回健康报表',()=>go(),'reportCTA')
  }else if(view==='正在解读'){
   const loading=node(page,'div','','reportLoading')
   loading.setAttribute('role','status')
   const orb=node(loading,'div','','reportOrb')
   orb.innerHTML='<svg viewBox="0 0 64 64" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M32 54C5 36 3 20 14 13Q24 7 32 18Q40 7 50 13C61 20 59 36 32 54Z"/><path d="M6 32H22L27 24L34 41L39 32H58"/></svg>'
   node(loading,'h2','正在解读健康数据')
   node(loading,'p','汇总本期记录，整理健康建议')
   node(loading,'div','','reportProgress')
   let model,interpretation='',ready=false
   function finish(){
    if(!page.isConnected||person()?.id!==p.id)return
    openReport(back,days,offset,'完整报告',0,interpretation)
   }
   page.finishReport=finish
   let modelPending=!!window.LanguageModel&&nums.some(Boolean)
   const minimum=setTimeout(()=>{ready=true;if(!modelPending)finish()},1600)
   const deadline=setTimeout(finish,4500)
   const observer=new MutationObserver(()=>{
    if(page.isConnected)return
    observer.disconnect();clearTimeout(minimum);clearTimeout(deadline);model?.destroy()
   })
   observer.observe(root,{childList:true})
   if(modelPending)(async()=>{
    try{
     const options={expectedInputs:[{type:'text',languages:['zh']}],expectedOutputs:[{type:'text',languages:['zh']}]}
     if(await LanguageModel.availability(options)!=='available'||!page.isConnected)return
     model=await LanguageModel.create(options)
     if(!page.isConnected){model.destroy();return}
     const result=await model.prompt('根据本期记录，从备选问题中选出最值得家人跟进的一项。仅返回问题序号，不做诊断。'+readings+'。'+summary+'。'+evidence+'。'+questions.map((q,i)=>(i+1)+' '+q).join(' '))
     interpretation=questions[Number(result.trim())-1]||questions[0]
    }catch{/* Use the local summary when the optional model is unavailable. */}
    finally{modelPending=false;if(ready)finish()}
   })()
  }else{
   overview()
   const sections=[]
   function addCard(title,...parts){
    const card=section(title)
    for(const text of parts)node(card,'p',text)
    sections.push([title,...parts])
    return card
   }
   const ranges=watchRanges(p)
   const measured=items.filter(e=>e.kind===0)
   const dayCount=rows=>new Set(rows.map(e=>e.date)).size
   const metrics=[
    {name:'血氧',key:0,unit:'%',fields:[3],
     why:'血氧饱和度反映携带氧气的血红蛋白占比。手表通过手腕反射的光估算这个比例。手腕移动、皮肤较冷或表带松动都可能干扰读数。',
     check:'先静坐，让手部回暖，手腕放稳后再测。若仍偏低，请及时联系医生，用医用设备复测。'},
    {name:'血压',key:1,unit:' mmHg',fields:[0,1],
     why:'心脏收缩泵血时产生收缩压，两次心跳之间放松时对应舒张压。两项要分开看，刚活动或测量时说话也会影响结果。',
     check:'用经过验证的上臂式血压计复核。安静坐满 5 分钟，双脚平放，手臂与心脏同高，间隔 1 分钟测两次并记录。'},
    {name:'心率',key:2,unit:' 次/分',fields:[2],
     why:'活动时肌肉需要更多氧气，心脏通常会加快泵血。全天平均值包含活动和休息时的读数，不能当作静息心率。',
     check:'选相近时段、安静休息后再测，记下当时是否有心慌或头晕。静息时反复偏快或偏慢，请带记录咨询医生。'}
   ]
   const details=[]
   for(const m of metrics){
    const rows=measured.filter(e=>e.values[m.key]!=null&&e.values[m.key]!=='')
    if(!rows.length)continue
    const outside=new Set(),counts=[],extremes=[],changes=[]
    for(const [j,id] of m.fields.entries()){
     const lohi=ranges[id],label=m.key===1?['收缩压','舒张压'][j]:''
     const values=[]
     let low=0,high=0
     for(const e of rows){
      const raw=String(e.values[m.key]).split('/')[j]
      if(!raw||!Number.isFinite(+raw))continue
      values.push(+raw)
      if(+raw<lohi[0]){low++;outside.add(e)}
      if(+raw>lohi[1]){high++;outside.add(e)}
     }
     if(!values.length)continue
     const min=Math.min(...values),max=Math.max(...values)
     extremes.push(label+(min===max?min:min+'–'+max)+m.unit)
     if(low)changes.push((label||m.name)+'偏低 '+low+' 次，最低为 '+min+m.unit)
     if(high)changes.push((label||m.name)+'偏高 '+high+' 次，最高为 '+max+m.unit)
     if(low)counts.push(label+'低于 '+lohi[0]+m.unit+' 共 '+low+' 次')
     if(high)counts.push(label+'高于 '+lohi[1]+m.unit+' 共 '+high+' 次')
    }
    if(!extremes.length)continue
    details.push({...m,changes,range:extremes.join('，'),outside,rows,
     caption:counts.length?counts.join('，')+'，涉及 '+dayCount([...outside])+' 天。':'已记录的读数均在个人设定范围内。'})
   }
   const keyFinding=details.find(d=>d.changes.length)
   const findings=[]
   if(keyFinding){
    findings.push('本期'+keyFinding.changes.join('。')+'。',keyFinding.check)
   }else if(details.length){
    findings.push('本期测得的'+details.map(d=>d.name).join('、')+'都在设定范围内。建议继续在相近时段测量，方便观察变化。')
   }else{
    findings.push('本期暂无手表体征数据。请检查手表与小林的蓝牙连接，完成测量后再查看。')
   }
   addCard('本期健康解读',...findings).classList.add('reportConclusion')
   const urgent='如现在出现严重呼吸困难、胸部紧痛或口唇发青，请立即拨打当地急救电话，不要等待手表复测。'
   if(measured.length){
    node(page,'p',urgent,'reportUrgent')
    sections.push(['',urgent])
   }
   let slotResult='没有选中异常指标，本期不显示时段卡。'
   if(details.length){
    if(keyFinding){
     const slots=Array.from({length:6},(_,i)=>{
      const inSlot=e=>Math.floor(e.time.getHours()/4)===i
      return {hour:i*4,n:dayCount([...keyFinding.outside].filter(inSlot))}
     }).sort((a,b)=>b.n-a.n)
     const slot=slots[0]
     slotResult='本期最多只有 '+slot.n+' 天，未达到展示条件。'
     if(slot.n>=2){
      const clock=h=>String(h).padStart(2,'0')+':00'
      slotResult=keyFinding.name+'在 '+clock(slot.hour)+'–'+clock(slot.hour+4)+' 有 '+slot.n+' 天出现异常。'
      addCard('值得留意的时段','本期有 '+slot.n+' 天在 '+clock(slot.hour)+'–'+clock(slot.hour+4)+' 测到'+keyFinding.name+'异常。','下次在这个时段测量时，记下刚才做过的活动和休息后的复测结果。')
     }
    }
    const panel=section('读懂体征变化')
    for(const m of details){
     const item=node(panel,'details','','metricExplanation')
     item.open=m===(keyFinding||details[0])
     const head=node(item,'summary')
     node(head,'strong',m.name)
     node(head,'span',m.rows.length+' 次测量')
     node(head,'small',m.outside.size?m.outside.size+' 次需关注':'范围内',m.outside.size?'attention':'')
     node(item,'b',m.range)
     node(item,'p',m.caption)
     node(item,'p',m.why)
     if(m!==keyFinding)node(item,'p',m.check,'recheck')
     sections.push([m.name+' · '+m.rows.length+' 次测量',m.range+'。'+m.caption,m.why,...(m===keyFinding?[]:['复测建议　'+m.check])])
    }
   }
   const focus=[]
   for(const i of [1,2,3])if(nums[i]){
    const titles=[...new Set(items.filter(e=>e.kind===i&&e.flag).map(e=>e.title))]
    focus.push(sourceLabels[i]+' · '+titles.slice(0,3).join('、')+'。'+guidance[i])
   }
   if(focus.length)addCard('日常健康观察',...focus)
   if(items.length){
    const plan=[questions.includes(interpretation)?interpretation:questions[0],
     '下次查看时，比较同一时段、相似活动状态下的读数。把复测时间、当时感受和复测结果一起记下，便于医生判断。']
    if(!measured.length)plan[1]='记下本人感受和出现时间，有新测量记录后再对照查看。'
    addCard('下次跟进',...plan).classList.add('reportFollowUp')
   }
   if(items.length){
    const card=section('日常生活建议')
    const appetite=items.some(e=>e.title==='食欲变化')
    const life=['日常生活建议']
    for(const [label,body] of [
     ['吃 · 饮食',appetite?'本期提到胃口一般。试试少量多餐，选择易咀嚼的鱼、蛋或豆腐，记录食量变化。':'三餐搭配蔬菜、主食和鱼蛋豆类，少用高盐酱料。'],
     ['喝 · 饮水','白天分次喝白水，少喝含糖饮料。已有医嘱限制饮水量时按医嘱执行。'],
     ['住 · 居家环境','保持室内通风，床边留夜灯，移开通道中容易绊倒的物品。'],
     ['行 · 活动',heart.length?'手表心率随活动变化，单次读数不能决定运动强度。身体舒适时可结伴短距离慢走，出现不适先停下。':'根据体力选择平坦路线，结伴慢走，量力而行。']
    ]){
     const title=node(card,'strong',label.slice(4),'lifeTitle')
     title.dataset.icon=label[0]
     node(card,'p',body)
     life.push(label.slice(4)+' · '+body)
    }
    sections.push(life)
   }
   const note='仅供健康管理参考，不能替代医生诊疗，请勿据此自行调整用药。'
   node(page,'small',note)
   sections.push(['',note])

   // Keep calculation notes in the prototype sidebar, outside the report and PNG.
   const thresholds=['收缩压','舒张压','心率','血氧'].map((name,i)=>
    name+' '+ranges[i].join('–')+[' mmHg',' mmHg',' 次/分','%'][i]).join('，')
   const rules=[
    '当前周期 · '+periodText,
    '仅汇总当前被看护人在所选日期内的记录，含首尾两天。手表通过蓝牙传给小林平板，App 同步小林的数据。原型含示例记录。',
    '本期健康解读 · 蓝色卡片',
    (keyFinding?findings[0]:'本期未选中异常指标。')+'按血氧、血压、心率的顺序，取首个有异常的指标。偏低和偏高分别计次，取对应最低值和最高值。收缩压、舒张压分开判断。复测建议来自该指标的预设文案。',
    '判断范围',
    thresholds+'。优先用个人设置，未设置时用后台默认值，配置无效时用内置值。等于上下限算范围内，缺失值不计。全部正常时提示继续观察，无体征数据时提示检查连接。',
    '急救提示 · 橙色卡片',
    '本期有 '+measured.length+' 条手表记录，'+(measured.length?'显示':'隐藏')+'此提示。这是固定的安全提醒，不根据血氧数值或异常次数触发，也不表示系统已识别出急症。',
    '值得留意的时段',
    slotResult+'只看蓝卡选中的指标。按本地时间从零点起每 4 小时分段，含起点、不含终点。同一天同一时段出现多次只算 1 天。取天数最多的时段，并列取最早的，至少 2 天才展示。下方记录建议为固定文案。',
    '顶部三项统计',
    '心率取 '+heart.length+' 次读数的算术平均值，保留一位小数，范围取最小值和最大值。血压按有读数的记录计次，下方显示最近一次。舌诊按本期报告计次，待复核数取带复核标记的记录。',
    '读懂体征变化',
    '逐项显示实测范围、偏高或偏低次数及涉及的日期数。同次血压测量两项均异常，血压只计一次。默认展开蓝卡指标，无异常时展开首个有数据的指标。',
    '日常健康观察',
    '汇总需复核的舌诊、日常沟通线索和到期未确认的提醒。每类按时间从近到远取最多 3 个不同标题，配对应建议。未确认不等于未完成。',
    '下次跟进与生活建议',
    '原型仅用本地模型从候选问题中选一条，不生成体征结论。模型不可用或超时时取首条。饮食建议根据食欲变化调整，活动建议根据有无心率记录切换。饮水和居家建议使用固定文案。'+(pad?'':'保存到手机时包含全部指标详情，不含右侧说明。')
   ]
   parent.describe(0,view,[intro,...rules].join('|'))
   if(!pad){
    button(page,'保存到手机',()=>{
     try{downloadHealthReport(p.name,periodText,stats,sections);status.textContent='已发起下载，请在浏览器下载记录中查看图片。'}
     catch{status.textContent='图片生成失败，请重试。'}
    },'reportCTA saveReport')
    const status=node(page,'small','','reportStatus')
    status.setAttribute('role','status')
   }
  }
 }
}
