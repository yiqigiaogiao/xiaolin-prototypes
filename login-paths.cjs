const paths={
 app:[
  [1,'扫码下载','用手机相机扫描小林的 App 下载码。'],
  [2,'安装应用','下载并安装小林智伴 App，安装完成后打开应用。'],
  [3,'管理员登录','使用管理员手机号和验证码登录小林智伴 App。'],
  [4,'绑定机器人','使用 App 扫描设备绑定码，核对设备编号并绑定。'],
  [5,'添加被监护人','填写姓名和手机号，可选择性别、录入面容。保存后完成安卓端设置。']
 ],
 tablet:[
  [0,'展示双码','显示 App 下载码和设备绑定码，核对设备编号。'],
  [6,'连接无线网络','选择无线网络，连接成功后继续。'],
  [7,'手机号登录','手机号与验证码登录。已有面容直接进入首页，未录入时可跳过。'],
  [10,'录入提示','取消进入首页，选择去录入则继续。'],
  [11,'添加面容 ID','填写昵称，开始添加。'],
  [12,'拍摄面容','正对镜头拍照。'],
  [13,'确认面容信息','核对资料，可重拍。确定后保存并进入首页。']
 ]
}
module.exports=product=>{
 const nodes=paths[product].map(([step,label,tip])=>({step,label,tip}))
 const name=product==='app'?'安卓':'平板'
 if(product==='tablet'){
  const lane=(x,y,w,title,detail)=>`<rect x="${x}" y="${y}" width="${w}" height="83" rx="14" fill="#fff" stroke="#afcff9"/><text x="${x+w/2}" y="${y+32}" text-anchor="middle" font-size="19" font-weight="bold">${title}</text><text x="${x+w/2}" y="${y+60}" text-anchor="middle" font-size="14">${detail}</text>`
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 740" font-family="Microsoft YaHei,sans-serif" fill="#183763">
  <rect width="700" height="740" fill="#f0f6ff"/><text x="350" y="49" font-size="25" text-anchor="middle">平板登录流程</text>
  <path d="M350 150v29H184v317M350 179h174v463M184 578v64M184 303H15v381h37" stroke="#4887db" stroke-width="3" fill="none"/>
  ${lane(150,75,400,'展示双码 → 连接无线网络','配网后选择一种登录方式')}
  ${lane(35,205,298,'手机号登录','使用短信验证码，无需再刷脸')}
  ${lane(369,205,298,'面容 ID 登录','正对镜头，无需短信验证码')}
  ${lane(35,350,298,'未录入面容 ID','登录后提示录入，也可取消')}
  ${lane(369,350,298,'识别面容','未匹配可改用手机号，取消返回登录页')}
  ${lane(35,495,298,'去录入','添加昵称 → 拍照 → 核对并确认')}
  <path d="M35 390H15" stroke="#4887db" stroke-width="3"/>
  <text x="30" y="327">已录入</text><text x="30" y="466">取消</text><text x="538" y="537">识别成功</text>
  ${lane(48,633,604,'进入首页','录入后，下次可直接使用面容 ID 登录')}</svg>`.replace(/\n/g,'')
  return {nodes,name,svg}
 }
 const height=nodes.length*130+112
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 650 ${height}" font-family="Microsoft YaHei,sans-serif" fill="#142e51">
 <rect width="100%" height="100%" fill="#f2f7ff"/>
 <text x="35" y="56" font-size="27" font-weight="bold">${name}端首次使用流程</text>
 ${nodes.map(({label,tip},i)=>`<g transform="translate(30 ${88+i*130})">
 <rect width="590" height="100" rx="18" fill="white"/>
 <circle cx="38" cy="49" r="20" fill="#2476ef"/>
 <text x="38" y="56" fill="white" font-size="19" text-anchor="middle">${i+1}</text>
 <text x="79" y="40" font-size="20" font-weight="bold">${label}</text>
 <text x="79" y="72" font-size="15" fill="#38516d">${tip}</text>
 ${i<nodes.length-1?'<path d="M295 103v22m-7-7 7 7 7-7" stroke="#2476ef" stroke-width="3" fill="none"/>':''}</g>`).join('')}</svg>`
 return {nodes,name,svg:svg.replace(/\n/g,'')}
}
