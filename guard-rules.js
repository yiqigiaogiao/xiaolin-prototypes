// One serializable state per person and watch. The caller supplies the demo clock.
const guardRules=(()=>{
 const minute=60000,hour=60*minute
 const wearWindow=8*hour,wearLimit=3
 // Count incidents, including earlier reminders from before the window was extended.
 function recentWear(s,now){
  const within=at=>at>now-wearWindow&&at<=now
  const times=s.wearTimes.filter(within)
  const history=s.events.filter(e=>e.kind==='wear'&&within(e.at)).map(e=>e.at).reverse()
  return history.length>times.length?history:times
 }
 const clock=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
 const two=n=>String(n).padStart(2,'0')
 const day=d=>[d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('-')
 const time=d=>two(d.getHours())+':'+two(d.getMinutes())
 const unknown='手表未佩戴/设备离线/电量不足'
 const initial=()=>({
  enabled:true,away:false,bp:false,times:['08:00','12:00','18:00'],
  start:'22:00',end:'06:00',ignored:'',events:[],
  wear:null,pausedWear:null,wearTimes:[],lastValid:null,reason:'',prompted:'',measured:'',sequence:0
 })
 function quiet({start,end},now=Date.now()){
  const t=time(new Date(now))
  return start>end?t>=start||t<end:t>=start&&t<end
 }
 // Concurrent reminders can share both a minute and a millisecond. An old
 // persisted message has no id, so fall back to its original display fields.
 const eventKey=e=>e.id||JSON.stringify([e.at,e.kind,e.title,e.text])
 function added(prior,state){
  const known=new Set((prior?.events||[]).map(eventKey))
  return state.events.filter(e=>!known.has(eventKey(e)))
 }
 function reduce(state,{type,value},now=Date.now()){
  now=Number(now)
  const date=new Date(now),today=day(date),s={...state}
  const send=(kind,title,text)=>{
   s.sequence=(s.sequence||0)+1
   const id=now+'-'+s.sequence
   s.events=[{kind,title,text,at:now,id},...s.events].slice(0,100)
  }
  const measure=()=>send('result','血压测量完成','血压 123/79 mmHg')
  if(s.ignored&&s.ignored!==today)s.ignored=''
  if(type==='enable'){
   s.enabled=!!value
   if(!s.enabled)Object.assign(s,{away:false,wear:null,pausedWear:null,lastValid:null,reason:''})
  }
  if(!s.enabled)return s
  switch(type){
   case 'bp':s.bp=!!value;break
   case 'times':
    if(Array.isArray(value)&&value.length&&value.every(clock)&&new Set(value).size===value.length)s.times=[...value].sort()
    break
   case 'sleep':
    if(Array.isArray(value)&&value.length===2&&value.every(clock)&&value[0]!==value[1])[s.start,s.end]=value
    break
   case 'manual':measure();break
   // A device-provided threshold breach is independent of the wear reminder.
   case 'alert':send('alert','体征异常告警',String(value));break
   case 'away':
    if(value&&!s.away)send('away','外出模式已开启','老人开启了外出模式，请留意')
    s.away=!!value
    break
   case 'reconnect':
    if(s.away)send('return','手表已连接','老人手表已连接，关闭外出模式')
    s.away=false
    break
   case 'ignore':
    s.ignored=today
    s.wear=null
    s.pausedWear=null
    break
   case 'sample':
   case 'recover':
    s.lastValid=now
    s.reason=''
    s.wear=null
    s.pausedWear=null
    break
   case 'loss':
    // A repeated offline report must not restart the one-hour timer.
    s.lastValid??=now
    s.reason=value||s.reason||unknown
    break
   case 'missing':
    // A walkthrough shortcut for reaching the one-hour boundary.
    s.lastValid=Math.min(s.lastValid??now,now-hour)
    s.reason=value||unknown
    break
   case 'confirm':
    // The button only asks for a check. Wait for a valid sample to clear it.
    break
  }
  const night=quiet(s,now)
  // Use the scheduled local date as the key, including a prompt before midnight.
  // Insert results before prompts, then wear notifications, so the primary
  // event at a shared timestamp is the one that needs attention first.
  if(type==='tick'&&s.bp&&!night){
   const soon=new Date(now+2*minute),slot=time(soon),prompt=day(soon)+' '+slot
   const current=time(date),due=today+' '+current
   if(s.times.includes(current)&&s.measured!==due){
    s.measured=due
    measure()
   }
   if(s.times.includes(slot)&&!quiet(s,soon)&&s.prompted!==prompt){
    s.prompted=prompt
    send('bp','血压测量提醒','还有 2 分钟就要测量血压了，请提前做好准备。测量时间 '+slot)
   }
  }
  // Hiding a reminder for a quiet period does not create another incident.
  // Only recovery, today's explicit dismissal or disabling care ends it.
  if(s.away||night||s.ignored===today){
   if(s.wear)s.pausedWear=s.wear
   s.wear=null
   return s
  }
  if(s.pausedWear){
   s.wear=s.pausedWear
   s.pausedWear=null
  }
  if(['missing','loss','confirm','tick'].includes(type)){
   if(s.wear){
    if(s.wear.count===1&&now-s.wear.at>=5*minute)s.wear={...s.wear,count:2}
   }else if(s.lastValid!=null&&now-s.lastValid>=hour){
    const recent=recentWear(s,now)
    if(recent.length<wearLimit){
     const reason=s.reason||unknown
     s.wear={at:now,reason,count:1}
     s.wearTimes=[...recent,now]
     send('wear','手表佩戴提醒',reason+'，请确认用户状态')
    }
   }
  }
  return s
 }
 return {initial,reduce,quiet,added}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=guardRules
