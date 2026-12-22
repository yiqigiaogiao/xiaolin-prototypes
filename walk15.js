// V1.5 only. Nodes describe controls, never a second copy of a screen.
function scenarios15(){
 const out=[],home=tabletFlow?'73':'10'
 function add(group,name,path,hint){
  const nodes=[home+'=首页',...path].map(item=>{
   const [control,label=control,tip]=item.split('=')
   return {key:control,control,label,tip,client:control.startsWith('@admin')?'后台':control.startsWith('@pad')||tabletFlow?'平板':'App'}
  })
  out.push({group,name,nodes,hint,walk:true,version:'1.5'})
 }
 const call='音视频通话',book=tabletFlow?['63=智能陪护','通话聊天=选择联系人']:['通话聊天=选择通话方式']
 const invite=['邀请成员','@member=勾选成员','发送邀请=多人通话'],end='挂断=通话记录'
 for(const type of ['视频通话','语音通话']){
  const dial=[...book,type+'=等待接听'],live='@answer=接通'+type
  add(call,type,[...dial,live,end],'接通后可控制麦克风和扬声器，挂断后查看本次记录。')
  add(call,'多人'+type,[...dial,live,...invite,end],'接通后邀请其他成员。已在通话中的人不可重复选择，最多邀请八人。')
 }
 add(call,'呼叫中邀请',[...book,'视频通话=等待接听',...invite.slice(0,2),'发送邀请=多人呼叫','@answer=多人接通',end],'等待接听期间也可以邀请成员加入。')
 add(call,'取消呼叫',[...book,'语音通话=等待接听','挂断=已取消记录'],'接通前挂断，记录标记为已取消。')
 if(tabletFlow){
  add(call,'多方通话',[...book,'多人通话=选择多人','@pair=勾选两人','视频通话=等待接听','@answer=多人接通',end],'先选择多位家人，再发起通话。')
  add(call,'通话记录',[...book,'通话记录','@redial=回拨','@answer=接通',end],'根据原通话类型回拨，挂断后查看最新记录。')
  add(call,'通话聊天',[...book,'@search=搜索家人','语音通话=等待接听','@answer=接通',end],'按姓名筛选家人，直接拨打语音电话。')
  return out
 }
 add(call,'日常与呼救通话',['11=基本功能第二页','呼叫记录=日常通话','呼救通话'],'按日常通话和呼救通话分别查阅。')
 const health='健康监测',hw='智能硬件管理',pick='添加智能硬件'
 add(health,'健康概览',[health,'周二=切换日期','周日=返回有记录日期'],'查看所选硬件的七日记录，日期没有上报时显示空状态。')
 for(const m of ['血氧','血压','心率','步数','活动热量','距离']){
  add(health,m+'记录',[health,...(m==='血氧'?[]:[m+'='+m+'趋势']),'周二=切换日期','周日=查看当日趋势','查看测量记录=查看明细','@top=返回趋势'],'按日期查看'+m+'趋势及明细。未上报的日期不计作零值。')
 }
 for(const type of ['智能手表','血压计','血氧仪','毫米波雷达','跌倒摄像头','蓝牙耳机','体温计','血糖仪']){
  const radar=type==='毫米波雷达'
  add('添加设备','添加'+type,[hw,pick,type+'='+(radar?'雷达配网':'扫描'+type),(radar?'确定':'识别设备码')+'=确认绑定','确定=已绑定待连接','@padList=小林设备列表','@padConnect=确认连接','@padDone=连接成功','@detail=已连接设备详情'],'家人绑定'+type+'后，由被看护人在小林上连接同一编号的设备，再回到 App 核对。')
 }
 add('添加设备','取消绑定',[hw,pick,'智能手表=扫描手表','识别设备码=确认绑定','取消=返回设备选择'],'取消后不新增绑定。')
 add('设备管理',hw,[hw,'.hwName=设备详情','返回上级=返回列表'],'查看设备编号、状态和已同步的数据。')
 add('设备管理','手表数据同步',[hw,'.hwName=手表详情','数据同步=同步完成'],'已连接的手表可同步测量数据。')
 add('设备管理','解绑智能硬件',[hw,'.hwName=设备详情','解绑设备=确认解绑','确认解绑=移出设备列表'],'解绑后保留历史记录，再次使用需重新绑定。')
 add('设备管理','后台核查',[hw,'@admin-list=设备列表','@admin-robot=机器人视角','@admin-config=品类与阈值配置','@admin-logs=操作日志'],'家人在 App 查看硬件，管理员按机器人核查设备、通用配置与操作日志。后台为独立归档数据。')
 add('设备管理','取消解绑',[hw,'.hwName=设备详情','解绑设备=确认解绑','取消=保留设备'],'取消解绑后保留原有连接。')
 return out
}
