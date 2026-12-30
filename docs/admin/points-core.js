// Local prototype. Only explicit actions commit progress or credits.
function pointsStore(moli){
 const key=moli?'molihe-points-v11':'xiaolin-points-v20'
 const today=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')}
 const kinds={bind:'绑定设备数量',...(moli?{figure:'绑定手办数量'}:{}),rank:'前 N 名参与',...(moli?{buy:'购买限定款手办',cheer:'角色助力'}:{}),share:'分享活动',custom:'自定义活动'}
 const seed=()=>({
  daily:5,enabled:true,progress:{bind:1,figure:1},log:[],
  items:[
   ...(moli?[['cheer','为文交所拳击手助力',30,1,'文交所拳击手'],['figure','手办收藏家',60,3],['buy','限定款收藏计划',100,1,'拳击手 · 金色限定款']]:[]),
   ['bind',moli?'底座集结计划':'连接家庭设备',40,2],
   ['rank',moli?'百人抢先体验':'健康生活抢先体验',50,100,'',86],
   ['share',moli?'分享你的魔力时刻':'分享健康生活',15,1],
   ['custom',moli?'晒出你的收藏':'每日健康打卡',20,1,moli?'完成一次手办展示打卡':'记录一次健康状态'],
   ...(!moli?[['task','市场调研',30,1,'你最常使用小林的哪项功能？']]:[])
  ].map(([kind,name,score,count,detail='',joined=0])=>({id:kind,kind,name,score,count,detail,joined,live:true}))
 })
 const read=()=>JSON.parse(localStorage.getItem(key)||'null')||seed()
 const save=s=>localStorage.setItem(key,JSON.stringify(s))
 const user='星辰大海'
 const reason=a=>({bind:'累计绑定 '+a.count+' 台设备',figure:'累计绑定 '+a.count+' 个手办',rank:'前 '+a.count+' 名参与者可获得积分',buy:'购买「'+a.detail+'」',cheer:'为「'+a.detail+'」助力成功',share:'成功分享本次活动',custom:a.detail,task:a.detail})[a.kind]
 function grant(s,id,name,score,source){
  if(s.log.some(row=>row.id===id))return null
  const row={id,name,score,source,at:today()+' '+new Date().toTimeString().slice(0,8)}
  s.log.unshift(row)
  return row
 }
 function login(){
  const s=read(),row=s.enabled&&grant(s,'login-'+today(),'每日登录',s.daily,'登录')
  if(row)save(s)
  return row
 }
 function complete(id,answer){
  const s=read(),a=s.items.find(a=>a.id===id)
  if(!a?.live)return '活动或任务已结束'
  if(s.log.some(r=>r.id===id))return '本次积分已发放'
  if(a.kind==='rank'&&a.joined>=a.count)return '活动名额已满'
  if(a.kind==='task'&&!answer?.trim())return '请填写回答后再提交'
  s.progress[id]=(s.progress[id]||0)+1
  if(['bind','figure'].includes(a.kind)&&s.progress[id]<a.count){save(s);return null}
  a.joined++
  const row=grant(s,id,a.name,a.score,a.kind==='task'?'任务':'活动')
  save(s)
  return row
 }
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 return {key,user,kinds,seed,read,save,esc,today,reason,login,complete}
}
