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
  page('蓝牙添加',()=>box(info(p.name,current().name)+line('<label>设备类型<select id="kind">'+Object.keys(kinds).map(k=>'<option '+(k===type?'selected':'')+'>'+k+'</option>').join('')+'</select></label>')+line('请开启设备蓝牙，进入配对模式，并将设备靠近小林。'))+wide('搜索附近设备',()=>{type=value('kind');scan()})+cancel(),prev,'选择设备类型，由小林平板搜索附近的蓝牙设备。网页使用示例设备，不访问真实蓝牙。')
 }
 function scan(){
  page('正在搜索',()=>box(info('正在搜索附近的'+type,'请保持设备开机并靠近小林。')+'<progress aria-label="搜索蓝牙设备" style="width:100%;margin-top:1em"></progress>')+btn('停止搜索',start,'wide'),start,'搜索期间可停止并重新选择类型。搜索结束后按设备编号选择。')
  const el=root.querySelector('#care')
  el.onfound=results
  if(!parent.previewBluetooth())setTimeout(()=>{if(el.isConnected)results()},1500)
 }
 function results(){
  const ids=[]
  for(let i=5;ids.length<2;i++)if(!used('S'+i))ids.push('S'+i)
  page('附近的设备',()=>box(title('发现 '+ids.length+' 台设备')+ids.map(id=>line(flex(info(type,'设备编号 · '+id)+btn('选择',()=>confirmPair(id))))).join(''))+btn('重新搜索',scan,'wide')+cancel(),start,'核对设备编号后选择。找不到设备时请确认设备已进入配对模式，再重新搜索。')
  root.querySelector('#care .box button').setAttribute('aria-label','选择设备')
 }
 function confirmPair(id){
  const s=type+' '+id
  page('确认配对',()=>box(info(s,'蓝牙设备')+line('连接到 · '+short(current()))+line('被看护人 · '+short(p))+hint('配对成功后，设备将添加到当前被看护人的设备列表。'))+wide('确认配对',()=>{
   page('正在配对',()=>box(info(s,'正在建立蓝牙连接，请保持设备靠近小林。')+'<progress aria-label="蓝牙配对" style="width:100%;margin-top:1em"></progress>')+btn('取消配对',results,'wide'),results,'配对完成前可以取消，取消不会添加设备。')
   const el=root.querySelector('#care')
   const finish=preview=>{
    if(!el.isConnected||!valid())return
    if(used(id))return page('配对失败',()=>box(info(s,'设备已被绑定，请重新搜索。'))+wide('重新搜索',scan)+cancel(),results,'设备编号已被占用，重新搜索可用设备。')
    if(!preview){p.hw.push(s);instrument(p,s).robot=p.dev;save()}
    page('连接成功',()=>box(info(s,'蓝牙已连接 · '+current().name)+line('被看护人 · '+short(p)))+wide('完成',done),done,preview?'走查预览连接结果，不写入设备列表。实际操作请在平板点击确认配对。':'已添加并连接设备。点击完成返回设备列表。')
   }
   const preview=parent.previewBluetooth()
   el.onfound=()=>finish(preview)
   if(!preview)setTimeout(()=>finish(false),1600)
  })+btn('取消',results,'wide'),results,'核对设备、机器人和被看护人。确认后开始配对，取消返回搜索结果。')
 }
 start()
}
