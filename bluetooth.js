// Tablet discovery uses the same owner, serial and connection state as hardware management.
hardwareForm=function(type='智能手表',p=person(),prev=hardware,done=hardware){
 const valid=()=>p&&p===person()&&p.dev===current()?.id&&allowed('hardware',p)
 if(!valid())return denied()
 const used=id=>D.people.some(x=>x.hw.some(s=>s.endsWith(' '+id)))
 const page=(name,body,back,help)=>{
  show(name,body,back)
  parent.describe(0,name,help)
 }
 const cancel=()=>btn('取消',prev,'wide')
 function start(){
  page('蓝牙添加',()=>box(info(p.name,current().name)+line('<label>设备类型<select id="kind">'+Object.keys(kinds).map(k=>'<option '+(k===type?'selected':'')+'>'+k+'</option>').join('')+'</select></label>')+line('请先在家人 App 为当前被看护人绑定设备，再开启设备蓝牙并靠近小林。'))+wide('搜索附近设备',()=>{type=value('kind');scan()})+cancel(),prev,'选择设备类型，由小林平板搜索附近的蓝牙设备。网页使用示例设备，不访问真实蓝牙。')
 }
 function scan(){
  page('正在搜索',()=>box(info('正在搜索附近的'+type,'请保持设备开机并靠近小林。')+'<progress aria-label="搜索蓝牙设备" style="width:100%;margin-top:1em"></progress>')+btn('停止搜索',start,'wide'),start,'搜索期间可停止并重新选择类型。搜索结束后按设备编号选择。')
  const el=root.querySelector('#care')
  el.onfound=results
  if(!parent.previewBluetooth())setTimeout(()=>{if(el.isConnected)results()},1500)
 }
 let example=''
 const eligibleDevice=s=>valid()&&appBound(p,s)&&!online(p,s)
 function results(){
  const nearby=D.people.flatMap(x=>x.hw).filter(s=>s.startsWith(type+' '))
  const free=[]
  for(let i=5;free.length<2;i++)if(!used('S'+i))free.push(type+' S'+i)
  // Guided steps can illustrate an eligible binding without creating one in shared storage.
  example=parent.previewBluetooth()&&!nearby.some(eligibleDevice)?free.shift():''
  const found=[...new Set([example,...nearby,...free].filter(Boolean))]
  const available=s=>s===example||eligibleDevice(s)
  found.sort((a,b)=>Number(available(b))-Number(available(a)))
  function row(s){
   const text=s===example?'走查预览 · 已绑定示例':available(s)?'App 已绑定 · 待连接':online(p,s)?'已连接':
    nearby.includes(s)?'与当前小林或被看护人的绑定不匹配':'未绑定，请先在家人 App 绑定'
   return line(flex(info(s,text)+btn(available(s)?'选择':'不可配对',available(s)?()=>confirmPair(s):null)))
  }
  page('附近的设备',()=>box(title('发现 '+found.length+' 台设备')+found.map(row).join(''))+btn('重新搜索',scan,'wide')+cancel(),start,'仅允许配对 App 已为当前被看护人和小林绑定的设备。未绑定或归属不符时，先在 App 核对，再重新搜索。'+(example?'当前走查使用预设绑定，仅供预览。':''))
  root.querySelector('#care .box button:not(:disabled)')?.setAttribute('aria-label','选择设备')
 }
 function confirmPair(s){
  if(s===example&&!parent.previewBluetooth())return results()
  if(s!==example&&!eligibleDevice(s))return results()
  page('确认配对',()=>box(info(s,'蓝牙设备')+line('连接到 · '+short(current()))+line('被看护人 · '+short(p))+hint('App 绑定信息已核对。配对只建立蓝牙连接，不改变设备归属。'))+wide('确认配对',()=>{
   page('正在配对',()=>box(info(s,'正在建立蓝牙连接，请保持设备靠近小林。')+'<progress aria-label="蓝牙配对" style="width:100%;margin-top:1em"></progress>')+btn('取消配对',results,'wide'),results,'配对完成前可以取消，取消不会添加设备。')
   const el=root.querySelector('#care')
   const finish=preview=>{
    if(!el.isConnected||!valid())return
    if(!(preview&&s===example)&&!eligibleDevice(s))return page('配对失败',()=>box(info(s,'绑定状态已变化，请在家人 App 核对后重新搜索。'))+wide('重新搜索',scan)+cancel(),results,'绑定核验未通过，请重新搜索。')
    if(!preview){instrument(p,s).robot=p.dev;if(s.startsWith('智能手表 '))syncMeasurement(p,s);save()}
    page('连接成功',()=>box(info(s,'蓝牙已连接 · '+current().name)+line('被看护人 · '+short(p)))+wide('完成',done),done,preview?'走查预览连接结果，不写入设备列表。实际操作请在平板点击确认配对。':'设备通过蓝牙向小林传输数据，家人 App 从小林同步记录。点击完成返回设备列表。')
   }
   const preview=parent.previewBluetooth()||s===example
   el.onfound=()=>finish(preview)
   if(!preview)setTimeout(()=>finish(false),1600)
  })+btn('取消',results,'wide'),results,'核对设备、机器人和被看护人。确认后开始配对，取消返回搜索结果。')
 }
 start()
}
