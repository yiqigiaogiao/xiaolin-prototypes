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
  if(due<=new Date())add(3,due,t.name,t.confirmed===new Date().toLocaleDateString('sv-SE')?'已确认':'到期后尚未确认，实际完成情况待核实。',t.confirmed!==new Date().toLocaleDateString('sv-SE'))
 }
 // Existing sample account only. Do not seed findings for newly created users.
 if(p.id===1)for(const [k,n,title,body,flag] of [
  [1,1,'舌诊复查','采集完成，未标记需复核的舌象变化。',false],
  [1,5,'舌诊初查','采集完成，留作后续对比。',false],
  [1,21,'舌诊记录','采集完成，未标记需复核的舌象变化。',false],
  [1,2,'舌苔变化','舌诊报告提示苔厚，建议在相同光线下复拍核对。'],
  [2,1,'夜间醒来','本人提到昨晚醒了几次，白天有些困。可询问是否影响日常活动。'],
  [2,4,'食欲变化','本人提到最近胃口一般。可继续了解进食情况。'],
  [3,3,'午间散步','提醒到期后未确认，不等于未完成。'],
  [1,13,'舌象复查','拍摄光线不足，待重新采集。'],
  [2,17,'睡眠变化','本人提到近期入睡较慢。'],
  [3,10,'早餐提醒','未收到确认。'],[3,19,'睡前提醒','未收到确认。']
 ])add(k,dateAt(-n),title,body,flag)
 return events.sort((a,b)=>b.time-a.time)
}
function openReport(back,days=7,offset=0,view='健康报表',index=0){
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
 const up=view==='健康报表'?back:view.endsWith('详情')?()=>go(sourceLabels[k]):view==='跟进建议'?()=>go('综合解读'):()=>go()
 close();route=up
 const page=document.createElement('section')
 page.className='artboard watchView report17'
 page.onpointerdown=page.onpointerup=e=>e.stopPropagation()
 page.overview=(latest=false)=>latest?openReport(back,days):go()
 page.onrefresh=()=>go(view,index)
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
  ['手表心率',heart.length?heart[0]+' 次/分':'暂无记录',heart.length?'范围 '+Math.min(...heart)+'–'+Math.max(...heart):''],
  ['血压检测',pressure.length+' 次',pressure.length?'最近 '+pressure[0].values[1]+' mmHg':'暂无记录'],
  ['舌诊检查',tongue+' 次',nums[1]+' 次待复核']
 ]
 const readings=stats.map(([name,value,note])=>name+' '+value+' '+note).join('，')
 const summary=sourceLabels.map((t,i)=>t+(items.some(e=>e.kind===i)?' '+nums[i]+[' 次越界',' 条待复核',' 条线索',' 条未确认'][i]:'暂无记录')).join('，')
 const evidence=['收缩压','舒张压','心率','血氧'].map(t=>{
  const n=items.filter(e=>e.kind===0&&e.flag&&e.title.includes(t)).length
  return n?t+'超出设定范围 '+n+' 次':''
 }).filter(Boolean).join('，')
 const guidance=['请核对测量条件和个人阈值，复测后仍反复超出范围时，带上记录咨询医生。','舌象受光线和拍摄角度影响，单张照片不能确定疾病。','向本人核实感受、持续时间及生活影响，避免仅凭对话判断病情。','向本人确认任务执行情况，再调整提醒时间。']
 page.dataset.period=days+':'+offset
 const intro=k>=0?[
  '核对越界记录的时间、设备和实测值。同一次测量多项越界只计一次。',
  '统计本期舌诊次数，逐条区分采集完成、需要复核和建议重拍。',
  '核实被看护人主动提到的变化。沟通线索不计入体征异常。',
  '只统计到期后仍未确认的提醒，未确认不代表没有完成。'
 ][k]:view==='健康报表'?'切换 7 天或 30 天，点击日期两侧的箭头对比相邻周期。下方可查看各来源明细。':view==='跟进建议'?'结合饮食、饮水、居住环境和活动安排查看建议。已有医嘱时以医嘱为准。':'先看本期记录，再核对超出范围的指标。读数与沟通线索不能直接确定病因。'
 parent.describe(0,view,intro+'|统计周期|'+periodText+'。'+readings+'。|数据范围|原型使用示例数据，同一次测量多项越界只计一次。|解读|默认显示规则摘要和预置解读示例。点击生成时仅向本地中文模型提供汇总。')
 if(view==='健康报表'){
  const tabs=node(page,'div','','reportTabs')
  for(const d of [7,30])button(tabs,'近'+d+'天',()=>openReport(back,d)).setAttribute('aria-pressed',d===days)
  const nav=node(page,'nav')
  button(nav,'上一周期',()=>openReport(back,days,offset+1)).textContent='‹'
  node(nav,'small',periodText)
  button(nav,'下一周期',()=>openReport(back,days,offset-1)).disabled=!offset
  nav.lastChild.textContent='›'
  const hero=node(page,'div','','reportHero')
  const watches=items.filter(e=>!e.kind).length
  node(hero,'small','手表记录 · 超出个人阈值')
  node(hero,'h2',watches?nums[0]+' 次 / '+watches+' 次测量':'暂无测量记录')
  const prior=count(prev,0),delta=nums[0]-prior
  node(hero,'small',watches&&prev.some(e=>!e.kind)?'较上期'+(delta? (delta>0?'增加 ':'减少 ')+Math.abs(delta)+' 次':'持平'):'缺少可对比记录')
  const grid=node(page,'div','','reportStats')
  for(const [name,value,note] of stats){
   const cell=node(grid,'div')
   node(cell,'small',name)
   node(cell,'strong',value)
   node(cell,'small',note)
  }
  const card=section('分来源查看')
  sourceLabels.forEach((t,i)=>{
   const row=button(card,t,()=>go(t),'reportRow')
   node(row,'span',!items.some(e=>e.kind===i)?'暂无记录':nums[i]+[' 次越界',' 条待复核',' 条线索',' 条未确认'][i])
   node(row,'b','›')
  })
  button(page,'综合解读',()=>go('综合解读'),'reportCTA')
  node(page,'small','仅供健康管理参考，不用于诊断。')
 }else{
  node(page,'small',periodText)
  if(k>=0){
   const records=items.filter(e=>e.kind===k&&(k!==0||e.flag))
   const detail=view.endsWith('详情')
   const card=section(['超出个人阈值','采集与复核','本人反馈','任务确认情况'][k])
   if(!records.length)node(card,'p',items.some(e=>e.kind===k)?'本期未发现越界记录':'本期暂无记录')
   for(const [i,e] of records.entries()){
    if(detail&&i!==index)continue
    const entry=node(card,'div','','reportEntry')
    node(entry,'small',stamp(e.time)+'  '+e.time.toTimeString().slice(0,5))
    node(entry,'strong',e.title)
    if(detail)node(entry,'p',e.body)
    else button(entry,'查看详情',()=>go(view+'详情',i))
   }
   if(detail||!records.length)button(page,'返回健康报表',()=>go(),'reportCTA')
  }else{
   const card=section(view==='综合解读'?'本期健康解读':'吃喝住行建议')
   if(view==='跟进建议'&&items.length){
    const appetite=items.some(e=>e.title==='食欲变化')
    const sleep=items.some(e=>/睡眠|夜间醒来/.test(e.title))
    for(const [label,body] of [
     ['吃 · 饮食',appetite?'本期提到胃口一般。试试少量多餐，选择易咀嚼的鱼、蛋或豆腐，记录食量变化。':'三餐搭配蔬菜、主食和鱼蛋豆类，少用高盐酱料。'],
     ['喝 · 饮水','白天分次喝白水，少喝含糖饮料。已有医嘱限制饮水量时按医嘱执行。'],
     ['住 · 睡眠与居家',sleep?'本期提到睡眠变化。记录夜醒时间，保持固定起床时间，床边留夜灯并清理通道。':'保持规律作息，夜间通道留灯，移开容易绊倒的杂物。'],
     ['行 · 活动',heart.length?'手表心率随活动变化，单次读数不能决定运动强度。身体舒适时可结伴短距离慢走，出现不适先停下。':'根据体力选择平坦路线，结伴慢走，量力而行。']
    ]){
     node(card,'strong',label,'lifeTitle')
     node(card,'p',body)
    }
   }
   node(card,'p',readings)
   node(card,'p',summary)
   if(evidence)node(card,'p',evidence+'。同一次测量可涉及多项指标。')
   if(!items.length)node(card,'p','缺少记录，无法解读。')
   if(view==='综合解读'&&p.id===1&&offset===0&&items.some(e=>e.title==='夜间醒来')&&
      items.filter(e=>e.kind===0&&e.title.includes('血氧')&&e.body.includes('血氧 92%')).length>=2){
    const example=node(card,'div','','reportExample')
    node(example,'strong','AI 解读示例')
    node(example,'p','多次记录到血氧 92%，低于本人的设定范围。先核对表带贴合度，保持手腕平稳再复测。夜间醒来和白天困倦值得单独询问，目前无法认定与血氧变化有关。若复测仍偏低，请及时联系医生。')
   }
   if((view==='综合解读'&&!card.querySelector('.reportExample'))||view==='跟进建议')guidance.forEach((t,i)=>{if(nums[i])node(card,'p',sourceLabels[i]+' · '+t)})
   if(view==='综合解读'){
    if(nums.some(Boolean))button(card,'生成 AI 解读',async e=>{
     const b=e.currentTarget;b.disabled=true
     const result=card.querySelector('.reportResult')||node(card,'p','','reportResult')
     result.textContent='正在检查本地模型…'
     let model
     try{
      const options={expectedInputs:[{type:'text',languages:['zh']}],expectedOutputs:[{type:'text',languages:['zh']}]}
      if(!window.LanguageModel||await LanguageModel.availability(options)!=='available')throw Error()
      model=await LanguageModel.create(options)
      result.textContent=await model.prompt('请用中文向家人解释本周期汇总，按吃、喝、住、行分别给出生活建议，限180字。只能基于以下事实和建议，区分超阈值测量与待核实事项，不能诊断、推断病因、开药或给出风险分数。'+readings+'。'+summary+'。'+evidence+'。'+guidance.filter((_,i)=>nums[i]).join(''))
      b.textContent='本地 AI 解读'
     }catch{result.textContent='本机暂无法使用中文模型，未生成新解读。';b.disabled=false;b.textContent='重试'}
     finally{model?.destroy()}
    })
    button(page,'跟进建议',()=>go('跟进建议'),'reportCTA').textContent='查看吃喝住行建议'
   }else button(page,'返回健康报表',()=>go(),'reportCTA')
   node(page,'small','不能替代医生诊疗，请勿据此自行调整用药。')
  }
 }
}
