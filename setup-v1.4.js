let setupPage=null
const demoUrl=dest=>{
 const u=new URL(parent.location.href)
 if(['8788','8789'].includes(u.port)){u.port=dest==='app'?'8788':'8789';u.pathname='/'}
 else u.pathname=u.pathname.replace(/\/(app|tablet)\/(index.html)?$/, '/'+dest+'/')
 u.hash='login';return u.href
}

function finishSetup(){
 setupPage=null
 if(/^#(step-|login|codes|bind-|download|resume)/.test(parent.location.hash))parent.history.replaceState(null,'','#v1.4')
 exit()
}
function wizard(step,name,content,prev=finishSetup){
 show(name,content,prev)
 parent.describe(step,name)
 setupPage=step
}
function diagram(prev=finishSetup){
 show('首次使用流程',()=>'<div style="overflow:auto;background:white;border-radius:3cqw"><div style="width:100%" id="flowchart">FLOW_SVG</div></div>'+flex(btn('放大 / 还原',()=>{let e=q('#flowchart');e.style.width=e.style.width==='100%'?'190%':'100%'})+(pad?btn('返回',prev,'primary'):btn('开始手机流程',phoneStart,'primary'))),prev)
}
const hash=parent.location.hash
const requested=Number(/^#bind-XL-2026-(\d{4,8})$/.exec(hash)?.[1])||0
const nextRobot=()=>Math.max(3,...D.devs.concat(D.removed).map(d=>d.id))+1
function qrTarget(kind,id){
 const u=new URL(demoUrl('app'))
 u.search=''
 if(['127.0.0.1','localhost'].includes(u.hostname))u.hostname='192.168.30.5'
 u.hash=kind==='app'?'download':'bind-'+code({id})
 return u.href
}
function qr(kind,id){
 const matrix=qrcode(0,'M')
 matrix.addData(qrTarget(kind,id));matrix.make()
 return '<span class="qr" data-value="'+esc(qrTarget(kind,id))+'">'+matrix.createSvgTag({cellSize:6,margin:24,scalable:true})+'</span>'
}
window.downloadCode=()=>qr('app')
function phoneStart(){parent.scanGuide(window.downloadCode(),1)}
function adminLogin(){
 const a=art('ref3',finishSetup)
 const input=a.field('管理员手机号','13900000001',26,34.3,60,5.5)
 parent.describe(3,'管理员登录')
 const otp=a.field('验证码','123456',10,42.4,54,5.5,6)
 a.text('✓',8.1,51,5,2.5,'check')
 const submit=a.hit('登录',7,55,86,8,()=>{D.demoInstalled=true;save();scanRobot()})
 const login=submit.onclick
 submit.onclick=()=>/^1\d{10}$/.test(input.value)?otp.value==='123456'?login():a.text('验证码错误',14,68,72,5,'warn'):a.text('请填写 11 位手机号',14,68,72,5,'warn')
}
function scanRobot(){
 parent.describe(4,'绑定机器人')
 const id=requested||nextRobot()
 const a=art('ref6',adminLogin)
 a.hit('扫码绑定',9,65,82,8,scanner)
 a.hit('如何获取二维码',17,73,66,7,help)
 function help(){
 parent.describe(4,'如何获取二维码')
 const b=art('ref7',scanRobot);b.arrow()
 b.place('div',33,64,34,16).innerHTML=qr('robot',id)
 b.hit('扫码绑定',4,88,92,9,()=>scanner(help))
 }
 function scanner(prev=scanRobot){
 parent.describe(4,'扫描设备码')
 const b=art('ref8',prev);b.arrow()
 b.hit('扫描设备码',7,19,86,50,()=>confirmDevice(prev))
 b.hit('下一步',9,78,82,6.5,()=>confirmDevice(prev),'下一步')
 }
 function confirmDevice(prev){
 wizard(4,'确认绑定',()=>box(info('小林机器人',code({id})))+wide('绑定小林',()=>{
 if(D.devs.some(d=>d.id===id)||D.removed.some(d=>d.id===id))return err('该设备已绑定或已移除，请返回双码页选择新设备。')
 preview=null;D.devs.push({id,name:'小林 '+id,admin:true});D.app=id;D.setup={id};save();enroll()
 }),()=>scanner(prev))
 }
}
function enroll(){
 let i=6;while(D.people.some(p=>p.phone===String(13800000000+i)))i++
 addPerson(false,true,String(13800000000+i))
}
function handoff(){
 const p=D.people.find(v=>v.id===D.setup?.pid)
 if(!p)return enroll()
 wizard(5,'被监护人已添加',()=>box(info(p.name,(p.sex&&p.sex!=='未设置'?p.sex+' · ':'')+p.phone+' · '+(p.face?'已录入人脸':'待录入人脸'))+line('已绑定 '+short(owner(p))))+wide('完成',finishSetup),users)
 parent.describe(5,'被监护人已添加','安卓端设置已完成，点击「完成」进入首页。')
}
function startSetup(){
 if(!pad)return adminLogin()
 const d=D.devs.find(d=>d.id===D.setup?.id),p=members(d).find(v=>v.id===D.setup?.pid)
 if(!d||!p)return codes()
 if(D.setup.online)return tabletLogin(D.setup)
 networkStep(D.setup,()=>codes())
}
// TABLET_LOGIN
window.visitStep=step=>{
 if(pad&&step<6){close();return codes()}
 if(!pad&&step>5){close();return adminLogin()}
 if(step<=2)return parent.scanGuide(window.downloadCode(),step)
 close()
 if(step<=4)return step===3?adminLogin():scanRobot()
 if(step===5){
  if(!admin())return show('添加被监护人',()=>box('请使用设备管理员账号绑定小林。')+wide('绑定小林',scanRobot),finishSetup)
  return enroll()
 }
 const user=D.people.find(p=>p.dev&&p.dev===D.setup?.id&&p.id===D.setup.pid)||person()||D.people.find(p=>owner(p))
 if(!user)return codes()
 const session={id:user.dev,pid:user.id,online:step>6?'ZHL':null,preview:user.id!==D.setup?.pid}
 if(step===6)return networkStep(session,()=>codes())
 if(step===7||step===8)return tabletLogin(session,step)
 if(step===9)return recognize({...session,simulation:true})
 const ctx={...session,simulation:false}
 if(step===10)return offerFace(ctx)
 enrollFace(ctx,step)
}
window.addEventListener('load',()=>{
 if(!pad&&/^#step-[12]$/.test(hash))adminLogin()
 if(/^#step-[1-8]$/.test(hash))return window.visitStep(Number(hash.at(-1)))
if(pad&&hash==='#codes')return codes()
 if(!pad&&hash==='#resume'&&D.setup?.id===D.app&&admin())return enroll()
 if(!pad&&hash==='#download'){adminLogin();return window.visitStep(2)}
 if(!pad&&requested)return D.demoInstalled?scanRobot():adminLogin()
 if(hash==='#login')return startSetup()
 // The health guide selects its scene on DOMContentLoaded. Keep explicit setup links above.
 if(parent.opensHealthScene?.())return
 if(pad)return codes(!!D.setup?.completed)
 adminLogin()
})
