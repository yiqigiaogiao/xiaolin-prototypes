// The bundled watch fixture follows the measurements printed on artboards 41–54.
function isDesignSample(p,s,rows){
 return p.id===1&&s==='智能手表 S1'&&rows.length===1&&rows[0].time==='今天 09:30'
}
const designReadings=[
 [['15:23',98],['11:42',98]],
 [['15:23','128/88'],['11:42','124/84']],
 [['20:00',76],['18:00',78],['16:00',82],['14:00',75],['12:00',80],['10:00',75],['08:00',74],['06:00',68]],
 [['18:00–24:00',1730],['12:00–18:00',2010],['06:00–12:00',1540],['00:00–06:00',0]],
 [['14:00–15:00',24]],[['15:58',1.29]]
]
// Read only the current person's records. Pairing and measurement writes are tablet-only.
function hardwareList(prev=repaint){
 const p=person()
 if(!p||!allowed('health',p))return denied()
 const reload=()=>{
  D=read()
  if(person()?.id!==p.id||current()?.id!==p.dev)return repaint()
  hardwareList(prev)
  parent.describe(0,'同步完成','已从小林获取当前被看护人的记录，选择设备可查看详情。')
  say('已从小林同步')
 }
 const devices=p.hw.filter(s=>measures(s).length)
 show('小林外设设备管理',()=>box(info(current().name,p.name)+line('健康数据由小林平板同步。请在平板上添加和连接设备。'))+
  (devices.map(s=>{
   const rows=instrument(p,s).rows
   return box(info(s,rows.length?'最近记录 · '+rows[0].time:'暂无测量记录')+line(btn('查看记录',()=>monitor(p,s,()=>hardwareList(prev),measures(s)[0]),'wide')))
  }).join('')||box('暂无健康设备'))+wide('同步数据',reload),prev)
 parent.describe(0,'小林外设设备管理','从当前小林获取被看护人的健康记录。手表通过蓝牙连接平板，App 不直接连接手表。')
}
