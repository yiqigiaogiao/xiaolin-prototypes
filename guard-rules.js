// One serializable state per person and watch. The caller supplies the demo clock.
const guardRules=(()=>{
 const minute=60000,hour=60*minute
 const clock=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
 const two=n=>String(n).padStart(2,'0')
 const day=d=>[d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('-')
 const time=d=>two(d.getHours())+':'+two(d.getMinutes())
 const unknown='手表未佩戴/设备离线/电量不足'
 const initial=()=>({
  enabled:true,away:false,bp:false,times:['08:00','12:00','18:00'],
  start:'22:00',end:'06:00',ignored:'',events:[],
  wear:null,wearTimes:[],lastValid:null,reason:'',prompted:'',measured:''
 })
 function quiet({start,end},now=Date.now()){
  const t=time(new Date(now))
  return start>end?t>=start||t<end:t>=start&&t<end
 }
 function reduce(state,{type,value},now=Date.now()){
  now=Number(now)
  const date=new Date(now),today=day(date),s={...state}
  const send=(kind,title,text)=>{
   s.events=[{kind,title,text,at:now},...s.events].slice(0,100)
  }
  const measure=()=>send('result','血压测量完成','血压 123/79 mmHg')
  if(s.ignored&&s.ignored!==today)s.ignored=''
  if(type==='enable'){
   s.enabled=!!value
   if(!s.enabled)Object.assign(s,{away:false,wear:null,lastValid:null,reason:''})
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
   case 'ignore':s.ignored=today;break
   case 'sample':
   case 'recover':
    s.lastValid=now
    s.reason=''
    s.wear=null
    break
   case 'missing':
    // A walkthrough shortcut for reaching the one-hour boundary.
    s.lastValid=now-hour
    s.reason=value||unknown
    break
  }
  const night=quiet(s,now)
  if(s.away||night||s.ignored===today)s.wear=null
  else if(type==='missing'||type==='tick'){
   if(s.wear){
    if(s.wear.count===1&&now-s.wear.at>=5*minute)s.wear={...s.wear,count:2}
   }else if(s.lastValid!=null&&now-s.lastValid>=hour){
    const recent=s.wearTimes.filter(at=>at>now-hour&&at<=now)
    if(recent.length<3){
     const reason=s.reason||unknown
     s.wear={at:now,reason,count:1}
     s.wearTimes=[...recent,now]
     send('wear','手表佩戴提醒',reason+'，请确认用户状态')
    }
   }
  }
  // Use the scheduled local date as the key, including a prompt before midnight.
  if(type==='tick'&&s.bp&&!night){
   const soon=new Date(now+2*minute),slot=time(soon),prompt=day(soon)+' '+slot
   const current=time(date),due=today+' '+current
   if(s.times.includes(slot)&&!quiet(s,soon)&&s.prompted!==prompt){
    s.prompted=prompt
    send('bp','血压测量提醒','还有 2 分钟就要测量血压了，请提前做好准备。测量时间 '+slot)
   }
   if(s.times.includes(current)&&s.measured!==due){
    s.measured=due
    measure()
   }
  }
  return s
 }
 return {initial,reduce,quiet}
})()
if(typeof module!=='undefined'&&module.exports)module.exports=guardRules
