// Per-person grants for the App demo. Tablet identity is independent.
let preview=null
const permissionGroups=[
 ['可见内容',{monitor:'实时监控',health:'健康监测数据',alarms:'告警记录',sos:'呼救记录',notify:'看护类告警消息',users:'用户列表',contacts:'紧急联系人列表',devices:'小林设备列表'}],
 ['管理操作',{hardware:'智能硬件绑定与解绑',profile:'面容、资料与体征阈值',reminders:'智能提醒设置',care:'主动关怀与免打扰'}],
 ['通话',{call:'一对一语音和视频通话',group:'多方通话与邀请'}]
]
const grantKeys=permissionGroups.flatMap(([,group])=>Object.keys(group))
const accountFor=d=>pad?null:preview?.id??(d?.admin?null:1)
const roleOf=d=>accountFor(d)==null?'设备管理员':'紧急联系人'
function allowed(key,p=person()){
 if(pad)return true
 const d=owner(p)||current(),cid=accountFor(d)
 if(cid==null)return !!d?.admin
 if(!p||!p.contacts.includes(cid))return false
 return p.grants?.[cid]?.[key]!==false
}
function denied(){say('当前联系人未获此项授权')}
function menuGrant(pid,c){
 const entry=D.people.find(v=>v.id===pid)
 const values=entry.grants?.[c?.id]||{}
 return '<details class="grants" data-person="'+pid+'"><summary>编辑权限 · '+short(entry)+'</summary>'+permissionGroups.map(([title,group])=>'<h3>'+title+'</h3>'+Object.entries(group).map(([key,name])=>'<label>'+name+'<input type="checkbox" data-key="'+key+'" '+(values[key]===false?'':'checked')+'></label>').join('')).join('')+hint('设备绑定、改名、移除、增删用户及管理联系人仅限管理员。账号与隐私仅本人可见。')+'</details>'
}
function wireGrants(old){
 if(!admin())return
 const entries=[...document.querySelectorAll('#care .association')]
 function update(reset){
 const c=old||D.contacts.find(v=>v.phone===value('phone'))
 entries.forEach(input=>{
 const holder=input.closest('label').nextElementSibling
 holder.hidden=!input.checked
 if(reset||!holder.firstElementChild)holder.innerHTML=menuGrant(+input.value,c)
 })
 }
 for(const input of entries)input.onchange=()=>update(false)
 q('#phone').oninput=()=>update(true)
 update(true)
}
function previewAs(c){
 preview={id:c.id,device:current().id,person:person().id}
 exit()
}
function stopPreview(){preview=null;exit()}
function selectDevice(d){
 selectedDevice=undefined
 const people=members(d)
 const target=people.find(p=>p.id===D.view[d.id])||people.find(p=>p.id===d.def)||people[0]
 if(preview){preview.device=d.id;preview.person=target?.id}
 else{D.app=d.id;if(target)D.view[d.id]=target.id;save()}
 exit()
}
function devices(prev=repaint){
 if(pad)return loginHere()
 if(!admin()&&current()&&!allowed('devices'))return denied()
 const options=D.devs.filter(d=>accountFor(d)==null||members(d).length)
 let selected=current()
 show('切换小林',()=>'<div class="deviceSheet">'+flex(info('切换小林')+((admin()||!D.devs.length)&&!preview?btn('扫码添加',()=>bind()):''))+
 '<div class="deviceList">'+options.map(d=>'<div class="deviceOption '+(selected===d?'selected':'')+'" data-device="'+d.id+'"><span class="robotPic"></span>'+btn(d.name,()=>{
 selected=d
 document.querySelectorAll('#care .deviceOption').forEach(el=>{const checked=+el.dataset.device===d.id;el.classList.toggle('selected',checked);el.querySelector('button').setAttribute('aria-pressed',checked)})
 },'robotName')+'<span class="role">'+roleOf(d)+'</span>'+(accountFor(d)==null?btn('管理',()=>show('管理小林',()=>box(info(d.name,code(d)))+wide('修改名称',()=>rename(d))+btn('移除设备',()=>removeDevice(d),'wide danger'),caller())):'')+'</div>').join('')+'</div>'+
 (!options.length?hint('暂无可查看的小林设备'):'')+
 wide('确定',()=>selected?selectDevice(selected):repaint())+btn('取消',prev,'wide subtle')+
 (preview?btn('退出预览',stopPreview,'wide'):admin()?btn('恢复初始数据',()=>confirmIt('恢复初始数据','确定恢复初始数据？',()=>{D=seed();save();D=read();save();exit()},caller()),'wide subtle'):'')+'</div>',prev)
 const el=document.getElementById('care');el.classList.add('switching')
 for(const option of el.querySelectorAll('.deviceOption')){
 option.querySelector('button').setAttribute('aria-pressed',option.classList.contains('selected'))
 option.querySelector('.robotPic').style.backgroundImage='url("'+pics[10]+'")'
 option.onclick=e=>{if(!e.target.closest('button'))option.querySelector('button').click()}
 }
}
function loginHere(){
 const d=current()
 if(!d)return codes()
 const p=person()
 tabletLogin({id:d.id,pid:p?.id,preview:true,online:D.setup?.id===d.id&&D.setup.online||'ZHL',settings:true})
}
function selectWard(p,done=repaint){
 const d=current()
 if(!d||!members(d).includes(p))return repaint()
 if(preview)preview.person=p.id
 else{D.view[d.id]=p.id;save()}
 selectedDevice=undefined
 done()
}
function chooseWard(d,p){
 if(preview){preview.device=d.id;preview.person=p.id}
 else{D.app=d.id;D.view[d.id]=p.id;save()}
 selectedDevice=undefined
 exit()
}
function wardPicker(){
 const list=D.devs.filter(d=>members(d).some(p=>allowed('users',p)))
 show('切换用户',()=>'<div class="deviceSheet wardSheet"><div class="wardHeader">'+btn('管理设备',manageDevices,'wardLink')+'<strong>切换用户</strong>'+btn('×',repaint,'wardClose')+'</div>'+
 '<div class="deviceList">'+(list.map(d=>'<section class="wardGroup"><div class="wardGroupName">'+esc(d.name)+' <span class="role">'+(accountFor(d)==null?'设备管理员':'联系人')+'</span></div>'+
 members(d).filter(p=>allowed('users',p)).map(p=>btn(p.name,()=>chooseWard(d,p),'wardRow'+(d===current()&&p===person()?' active':''))).join('')+'</section>').join('')||hint('暂无可切换的用户'))+'</div></div>')
 const layer=document.getElementById('care')
 layer.classList.add('switching')
 layer.querySelector('.wardClose')?.setAttribute('aria-label','关闭')
 const people=list.flatMap(d=>members(d).filter(p=>allowed('users',p)))
 layer.querySelectorAll('.wardRow').forEach((button,i)=>{
 const p=people[i]
 button.setAttribute('aria-pressed',String(button.classList.contains('active')))
 button.setAttribute('aria-label',p.name)
 const portrait=pics['wardFace'+p.id]
 button.innerHTML=(portrait&&p.id<=3?'<img class="wardPortrait" alt="" src="'+portrait+'">':avatar(p.name))+'<span>'+esc(p.name)+'</span>'
 })
}
function manageDevices(){
 const mine=D.devs.filter(d=>accountFor(d)==null)
 const watched=D.devs.filter(d=>accountFor(d)!=null&&members(d).some(p=>allowed('devices',p)))
 const group=(items,edit)=>items.map(d=>'<article class="managedDevice">'+flex('<span class="robotPic"></span>'+info(d.name)+(d===current()?'<span class="role">当前设备</span>':''))+
 (edit?'<div class="deviceActions">'+btn('编辑名称',()=>rename(d))+btn('移除设备',()=>removeDevice(d),'danger')+'</div>':'')+'</article>').join('')||hint('暂无设备')
 show('管理设备',()=>title('我管理的设备')+group(mine,true)+title('我看护的设备')+group(watched,false)+
 ((!preview&&(mine.length||!D.devs.length))?wide('＋ 添加设备',()=>bind()):''),wardPicker)
 const page=document.getElementById('care')
 page.classList.add('managedPage')
 for(const icon of page.querySelectorAll('.robotPic'))icon.style.backgroundImage='url("'+pics.manageRobot+'")'
}
function enforceView(n,host){
 if(pad)return
 const rules={'通话聊天':'call','告警记录':'alarms','紧急联系人':'contacts','健康监测':'health','用户管理':'users','智能提醒':'reminders','实时监控':'monitor','主动关怀':'care','紧急消息':'notify','消息记录':'call','来电':'notify','系统消息':'hardware','智能硬件管理':'health','小林外设设备管理':'health','切换小林':'devices','切换被看护人':'users'}
 for(const el of host.querySelectorAll('button[title]')){
 const key=el.title==='设备管理'?'hardware':el.title==='呼叫记录'?'call':rules[el.title]
 if(key&&!allowed(key)&&!(['devices','users'].includes(key)&&!current())){
 el.onclick=denied;el.setAttribute('aria-disabled','true');el.classList.add('blocked')
 }
 }
 if(n===10||n===11){
 if(!allowed('monitor')){
 const mask=document.createElement('div');mask.className='privacyCover';mask.textContent='实时监控未授权';host.append(mask)
 }
 }
 if(preview){
 const quit=document.createElement('button')
 quit.className='previewExit';quit.textContent='退出预览 · '+contact(preview.id)?.name;quit.onclick=stopPreview
 host.append(quit)
 }
}
