// A step is an existing artboard number or a live page title with its entry control.
const tabletFlow=data.product==='tablet',pages=tabletFlow?tabletPages:appPages
const flows=[]
let group=data.loginName+'端首次使用',activeFlow,position=0,travel=false
function flow(name,path,hint=''){
 const nodes=path.split('>').map(part=>{
  const [key,control]=part.split('=')
  return {key,label:control==='pickHardware'?'添加'+key:pages[key]||key,control}
 })
 flows.push({group,name,nodes,hint:group==='独立画板示例'?'仅供查看设计示例，实际记录以当前用户的数据为准。':hint})
}
const onboarding={group,name:data.loginName+'端首次使用与登录',nodes:data.loginSteps}
flows.push(onboarding)
const faceLogin={group,name:'面容 ID 登录',nodes:[...data.loginSteps.slice(0,2),
 {step:8,label:'面容 ID 登录',tip:'无需手机验证码，点击面容 ID 登录。'},
 {step:9,label:'识别面容',tip:'识别成功进入首页，未匹配时可使用手机号。'}]}
const phoneOnly={...onboarding,nodes:onboarding.nodes.slice(0,3)}
function phoneBranch(known){
 if(travel||!tabletFlow)return
 activeFlow=known?phoneOnly:onboarding
 position=2
 drawFlow(known?'验证码登录后直接进入首页，无需刷脸。':'登录后可跳过面容录入，直接进入首页。')
}
if(tabletFlow)flows.push(faceLogin)
const hardwarePath='138>本人记录=更多记录>健康监测>设备管理'
const homeKey=tabletFlow?'73':'10'
function branch(prefix,items){
 for(const [name,path,hint] of items)flow(name,prefix+'>'+path,hint)
}
if(!tabletFlow){
 group='首页与设备'
 branch('10',[
 ['切换被看护人','切换用户=.wardPicker','按设备分组，点选姓名后首页数据随之切换。'],
 ['管理小林机器人','切换用户=.wardPicker>管理设备','可编辑名称、移除设备或添加小林。'],
 ['修改设备名称','切换用户=.wardPicker>管理设备>修改设备名称=编辑名称'],
 ['扫码添加设备','切换用户=.wardPicker>管理设备>扫码绑定设备=＋ 添加设备'],
 ['实时监控','12','查看实时画面，使用画面内的监控控件。'],
 ['告警记录与详情','告警记录>告警详情=查看详情','打开一条告警后可查看健康数据或联系家人。'],

 ['智能硬件管理','智能硬件管理>设备详情=.hwName','查看连接状态、同步数据或解绑设备。'],
 ['添加智能硬件','智能硬件管理>添加智能硬件','App 完成绑定后，前往平板设备管理连接。'],
 ['用户管理','11>用户管理','编辑资料、设为默认用户或移除用户。'],
 ['添加被监护人','11>用户管理>添加被监护人','填写资料，可选录入面容，保存并绑定。'],
 ['个人资料与体征阈值','11>用户管理>用户信息=编辑资料>体征阈值'],
 ['互联网医院','11>60'],['智能提醒','11>智能提醒>添加提醒','可设置提醒内容与时间，也可编辑或删除已有提醒。']
 ])
 group='健康监测'
 flow('健康监测','10>健康监测','选择设备和指标，按日期查看测量记录。')
 for(const m of ['血氧','血压','心率','步数','活动热量','距离'])
 flow(m+'记录','10>健康监测>健康监测 · '+m+'='+m+'>'+m+'记录=查看测量记录','切换日期，点击测量记录查看明细。')
 group='通话与联系人'
 for(const t of ['视频','语音'])flow(t+'通话','10>选择通话方式=通话聊天>'+t+'通话>邀请成员','可邀请成员加入通话，挂断后查看呼叫记录。')
 branch('10',[
 ['紧急联系人','紧急联系人>紧急联系人 · 其他状态=其他状态','搜索联系人，拖动已通过的联系人调整呼叫顺序。'],
 ['添加紧急联系人','紧急联系人>添加紧急联系人=＋ 添加>添加紧急联系人 · 人设=下一步','选择音色和风格，提交后在其他状态查看。'],
 ['自定义音色克隆','紧急联系人>添加紧急联系人=＋ 添加>添加紧急联系人 · 人设=下一步>自定义音色克隆=前往创建','选择自定义音色，导入或录制音频后保存。'],
 ['联系人权限与关联','紧急联系人>联系人详情=.contactInfo>编辑联系人=编辑与关联','勾选关联用户与可见内容后保存。'],
 ['联系人视角','紧急联系人>联系人详情=.contactInfo>联系人预览=预览联系人视角'],
 ['日常与呼救通话','11>呼叫记录>呼救通话'],
 ['紧急来电','紧急呼叫=触发紧急来电','选择触发设备和方式，发起模拟呼救后接听或拒绝。']
 ])
 group='消息与我的'
 branch('10',[
 ['消息中心','77'],['系统消息','77>系统消息>智能硬件管理'],['紧急消息','77>告警记录=紧急消息'],['消息记录','77>呼叫记录=消息记录'],
 ['我的','83'],['系统设置与消息推送','83>96'],['隐私设置','83>96>105'],['语言切换','83>84'],['意见反馈','83>110'],['关于我们','83>102'],['检查更新','83>检查更新']
 ])
}else{
 group='平板首页与设置'
 branch('73',[
 ['扫码绑定小林','52>设备绑定码','使用手机 App 扫描当前小林的设备绑定码。'],
 ['查看 App 下载码','52>App 下载码','使用手机相机扫码下载小林智伴 App。'],
 ['切换登录用户','52>手机号登录=切换被看护人登录','可使用手机号和验证码，或直接使用面容 ID 登录。'],
 ['切换对话角色','63>通话聊天>切换对话角色','选择联系人音色或恢复小林原声。'],
 ['语音唤醒与指令','61>语音指令=语音唤醒'],['设置','52'],['无线网络','52>29'],['界面语言','52>49'],['版本与更新','52>版本与更新'],
 ...['音量','跌倒检测','人脸追踪','AI水印'].map(x=>[x,'52>'+x,'在平板设置内调整'+x+'。']),
 ['紧急呼叫 SOS','63>通话聊天>紧急呼叫','确认后按顺序模拟呼叫紧急联系人。'],
 ])
 group='智能陪护'
 branch('73>63',[
 ['智能提醒','65>添加提醒','查看今日、已确认和待确认事项，添加或编辑提醒。'],
 ['紧急联系人','紧急联系人>联系人详情=详情'],['添加联系人','紧急联系人>添加紧急联系人=＋ 添加'],['联系人资料库','紧急联系人>联系人资料库>编辑联系人=关联管理'],
 ['通话聊天','通话聊天>选择通话方式=呼叫'],['多方通话','通话聊天>选择通话方式=呼叫>视频通话>邀请成员'],
 ['用户管理','用户信息=用户管理','编辑本人资料、面容或体征阈值。'],
 ['体征阈值','用户信息=用户管理>86>87>88>89'],
 ['图片生成','95>96>98'],['照片优化','95>96>98>100'],
 ['视频代入','104>106>107>108>110','选择影片与角色，添加面容照片后预览替换效果。'],
 ['生成音乐','119>120>121>122','选择风格与音色，生成后试听或重新生成。'],
 ['音色管理','119>音色管理=更换音色','切换系统或自定义音色，可录制、试听、重命名和删除。']
 ])
 group='知识与记录'
 branch('73',[
 ['可信知识','136>137'],['记录查询','138>本人记录=更多记录'],['紧急呼救记录','138>本人记录=更多记录>呼救通话=紧急呼救记录'],
 ['健康监测','138>本人记录=更多记录>健康监测'],
 ['呼叫记录','74>呼叫记录>呼救通话']
 ])
 group='生活服务'
 branch('73',[
 ['阿尔法音乐','142'],['戏曲','144'],['新闻助手','145'],['任务大厅','74>152>153>体验调研=填写问卷'],['任务记录','74>152>155'],
 ['做饭教程','74>161>163'],['老年化游戏','74>164'],['生活小妙招','74>112>166'],['拍照','61>语音指令=语音唤醒>113>117'],['照片','74>167']
 ])
 group='健康服务'
 branch('73>74>273',[
 ['互联网医院','互联网医院>208'],['舌诊','208>209>210>214','按提示完成三次采集，查看报告。'],
 ['舌诊历史','208>舌诊历史=查看历史'],['舌形与舌质对照','208>209>210>214>215>216'],['常见表现','208>209>210>214>217>218>219>220>221'],['健康关注与调理建议','208>209>210>214>223>226']
 ])
}
group='主动关怀'
branch(tabletFlow?'73>52':'10>83',tabletFlow?
 [['分场景开关','41>42'],['免打扰时段','41>43'],['关怀记录','41>47']]:
 [['分场景开关','90>91'],['免打扰时段','90>92'],['关怀记录','90>关怀记录']])
if(tabletFlow)for(const time of ['午休','夜间'])flow(time+'时段设置','73>52>41>43'+'>'+time+'设置='+time+'时段设置')
if(tabletFlow){
 group='智能陪护与音色'
 branch('73>63',[
 ['修改面容','用户信息=用户管理>添加面容=修改照片'],
 ['录制声音','119>音色管理=更换音色>自定义音色>录制声音','阅读并同意协议后开始录音，试听后保存。'],
 ['管理自定义音色','119>音色管理=更换音色>自定义音色>管理','选择重命名、删除或上传音乐。'],
 ['上传音乐','119>音色管理=更换音色>自定义音色>管理>上传音乐=上传音乐　›'],
 ['图片历史','95>96>98'],['音乐历史','119>122'],['原视频播放','104>106>108>109'],
 ['语音通话','通话聊天>选择通话方式=呼叫>语音通话']
 ])
 group='硬件与健康'
 branch('73',[
 ['设备管理',hardwarePath,'查看已绑定硬件，连接、同步或解绑设备。'],
 ['添加并连接硬件',hardwarePath+'>添加智能硬件=＋ 添加智能硬件'],
 ['解绑设备',hardwarePath+'>解绑设备=解绑'],['连接已绑定设备',hardwarePath,'在待连接的硬件卡片中点击连接设备。'],
 ['健康数据与同步','138>本人记录=更多记录>健康监测'],['舌诊报告','74>273>208>209>210>214']
 ])
}else{
 group='用户与设备操作'
 branch('10',[
 ['移除小林','切换用户=.wardPicker>管理设备>移除设备'],
 ['移除被监护人','11>用户管理>移除用户=移除'],
 ['设置默认用户','11>用户管理','在对应用户下点设为默认。'],
 ['修改面容','11>用户管理>用户信息=编辑资料>添加面容=修改照片'],
 ['解绑智能硬件','智能硬件管理>设备详情=.hwName>解绑设备'],
 ['手表数据同步','智能硬件管理>设备详情=.hwName','在手表详情页点数据同步。'],
 ['编辑与删除提醒','11>智能提醒>编辑提醒=编辑','调整内容或时间后保存，也可删除。'],
 ['联系人排序','紧急联系人','拖动联系人右侧的排序图标调整顺序。'],
 ['移除联系人','紧急联系人>紧急联系人 · 其他状态=其他状态','向左滑动联系人，点击删除并确认。']
 ])
 for(const metric of ['血压','心率','血氧'])flow(metric+'阈值','10>11>用户管理>用户信息=编辑资料>体征阈值>体征阈值 · '+metric+'='+metric)
}
group='硬件绑定'
for(const type of ['智能手表','血压计','血氧仪','体温计','血糖仪','毫米波雷达','跌倒摄像头','蓝牙耳机']){
 flow('添加'+type,(tabletFlow?'73>'+hardwarePath+'>添加智能硬件=＋ 添加智能硬件':'10>智能硬件管理>添加智能硬件')+'>'+type+'=pickHardware',tabletFlow?'核对编号，点击添加并连接。':'核对编号，完成绑定后在平板上连接。')
}
if(tabletFlow){
 group='提醒与通话'
 branch('73>63',[
 ['编辑与删除提醒','65>编辑提醒=编辑','选择已有提醒，可修改时间或删除。'],
 ['提醒确认状态','65>待确认=.rtabs button:nth-child(3)>已确认=.rtabs button:nth-child(2)','在待确认事项中点击确认收到。'],
 ['联系人其他状态','紧急联系人>紧急联系人 · 其他状态=其他状态'],
 ['联系人关联管理','紧急联系人>联系人资料库>编辑联系人=关联管理']
 ])
 group='音乐与照片'
 branch('73>63>119',[
 ['重命名音色','音色管理=更换音色>自定义音色>管理>重命名'],
 ['删除音色','音色管理=更换音色>自定义音色>管理>删除音色=删除','确认删除前可以取消。']
 ])
 flow('照片预览与优化','73>61>语音指令=语音唤醒>113>117>100')
 flow('视频播放','73>63>104>106>107>108>110')
}else{
 group='监控与提醒'
 flow('画面移动与缩放','10>12','使用方向键移动画面，点放大、缩小或复位。')
 flow('监控截图','10>12','调整画面后点击截图。')
 flow('提醒开关','10>11>智能提醒','点击已有提醒右侧的开关启用或停用。')
 flow('导入或录制音频','10>紧急联系人>添加紧急联系人=＋ 添加>添加紧急联系人 · 人设=下一步>自定义音色克隆=前往创建>录制音频')
}
if(tabletFlow){
 group='通话与联系人'
 flow('视频通话','73>63>通话聊天>视频通话>邀请成员')
 flow('通话记录','73>63>通话聊天>通话记录')
}
if(tabletFlow){
 group='硬件与健康'
 flow('健康管理','73>健康管理','选择已绑定的健康设备后查看数据，手表使用蓝牙连接。')
 flow('蓝牙连接','73>健康管理>蓝牙连接','确认手表后连接或断开，取消则保持原状态。')
}
group='电子相框'
if(tabletFlow){
 flow('电子相框','74>273>电子相框','从首页第三屏打开，默认查看分享记录。')
 flow('待机相框','74>273>电子相框>待机相框','点「停在这张」暂停轮播，点「换个主题」按日期或喜欢筛选。点「回看照片」按日期选图，点「回到主页」退出待机。')
 flow('回看与新消息','74>273>电子相框>待机相框>回看照片','已有分享时，按日期选照片。留在旧图听新语音，或打开新照片后返回。')
 flow('时光相册','74>273>电子相框>时光相册','在顶部打开「时光相册」。本周的照片随时可看，月度、季度和年度记忆在相应周期结束后自动生成。')
 flow('模拟语音指令','74>273>电子相框>模拟语音指令=frameVoice','直接点选要说的话，不采集麦克风。')
}else{
 flow('电子相框','10>11>基本功能第三页=基本功能第3页>电子相框','首页确认收件人，向左滑动「基本功能」两次，点第三页的电子相框。')
 flow('分享新鲜事','10>11>基本功能第三页=基本功能第3页>电子相框>选择照片=分享新鲜事','点「分享新鲜事」，选好照片后可以直接发，也可以配一句话或一段语音。')
 flow('相框互动','77>相框互动','打开家人的回复，听语音或看笑脸，想回话时再发文字或语音。')
}
// Standalone reference boards have no live entry on the current dashboard.
group='独立画板示例'
if(tabletFlow){
 flow('姿态异常示例','139>140')
 flow('摔倒呼救示例','139>141')
}else{
 flow('摔倒监测示例','15>17>12')
 flow('体征异常示例','15>18>42')
}
group='页面浏览'
flow(tabletFlow?'平板首页':'首页',homeKey)
if(tabletFlow)flow('首页分页','73>74>273')
else flow('首页服务','10>11')
const homeFlow=flows.find(f=>f.name===pages[homeKey])
function drawFlow(message){
 historyGuide.refresh()
 if(!activeFlow)return
 $('#flowHint').hidden=tabletFlow&&activeFlow.nodes[0]?.step===0
 const {nodes,name,hint}=activeFlow
 $('#flowTitle').textContent=activeFlow.displayName||name;tagVersion($('#flowTitle'),activeFlow)
 $('#flowCount').textContent=(position+1)+' / '+nodes.length
 $('#flowPrev').disabled=!position
 $('#flowNext').disabled=position===nodes.length-1&&activeFlow!==phoneOnly
 $('#flowNext').textContent=activeFlow===phoneOnly?'登录':'下一步'
 const bar=$('#flowBar')
 bar.max=nodes.length;bar.value=position+1
 const row=$('#flowSteps')
 row.replaceChildren()
 nodes.forEach(({label,step},i)=>{
  const button=document.createElement('button')
  button.innerHTML='<i>'+(i+1)+'</i>'
  button.append(label==='本人记录'?'更多记录':label)
  if(activeFlow.contextOnly)button.disabled=true
  if(i===position)button.setAttribute('aria-current','step')
  if(i<position)button.className='past'
  button.onclick=()=>navigateFlow(activeFlow,i)
  row.append(button)
 })
 const focus=row.children[position]
 row.scrollLeft=focus.offsetLeft-row.offsetLeft-(row.clientWidth-focus.clientWidth)/2
 $('#flowHint').textContent=message||hint||(nodes[position].tip?nodes[position].tip:'点击步骤可预览页面，具体操作在设备内完成。')
}
function followFlow(step,title){
 if(travel||!hasGuide()||(current.id==='1.5'&&activeFlow?.walk))return
 if(step||title==='扫码绑定小林'){
  activeFlow=step===8||step===9?faceLogin:onboarding;position=Math.max(0,activeFlow.nodes.findIndex(n=>n.step===step))
  drawFlow()
  return
 }


 const match=n=>n.label===title||title.startsWith(n.label+' · ')
 if(title===pages[homeKey])activeFlow=homeFlow
 const exact=flows.filter(f=>f.nodes.some(n=>n.label===title))
 const choices=exact.length?exact:flows.filter(f=>f.nodes.some(match))
 if(!choices.includes(activeFlow)){
  activeFlow=choices.find(f=>f.name===title)||choices.find(f=>match(f.nodes.at(-1)))||choices[0]
 }
 if(!activeFlow){
  activeFlow={name:title,nodes:[{label:title,key:title}],contextOnly:true}
 }
 position=activeFlow.nodes.findIndex(n=>n.label===title)
 if(position<0)position=activeFlow.nodes.findIndex(match)
 drawFlow()
}
// Resolve navigation using the same labels as the live controls. Only timed
// transitions and prepared media previews can advance without a click.
const entries=tabletFlow?{
 74:'切换首页',273:'切换首页',29:'机器人 Wi-Fi 连接',41:'主动关怀设置',61:'语音唤醒',
 86:'体征阈值',87:'心率',88:'血氧',89:'保存',98:'历史记录',100:'照片清晰化',
 109:'原视频',110:'角色替换后',113:'小林，帮我拍张照',120:'生成音乐',122:'历史记录',
 137:'如何保持血压稳定',141:'摔倒呼救',163:'干锅土豆片',166:'视频',208:'舌诊',
 216:'切换对照',218:'换一组 1/5',219:'换一组 2/5',220:'换一组 3/5',221:'换一组 4/5'
}:{11:'切换功能',77:'消息',84:'语言切换',42:'血氧记录'}
const timedBoards=new Set(['96','117','121','209','210','214'])
function parentHardwareNote(type){
 describe(0,'添加'+type,tabletFlow?'核对设备类型和编号，点击添加并连接。':'核对设备编号完成绑定，再到平板连接硬件。')
}
function previewBluetooth(){return travel}
function navigateFlow(flow,index){
 if(current.id==='1.5'&&flow?.walk)return historyGuide.walk(flow,index)
 if(frameGuide.active())frameGuide.leave()
 if(!flow?.nodes[index]||flow.contextOnly)return
 const win=$('iframe').contentWindow
 hideMenu();dismiss()
 if(!hasGuide())return historyGuide.jump(flow,index)
 if(typeof win.visitStep!=='function')return
 if(flow===onboarding||flow===faceLogin||flow===phoneOnly){
  activeFlow=flow;position=index;drawFlow()
  win.visitStep(flow.nodes[index].step);return
 }
 const prior=activeFlow
 const start=prior===flow&&index===position+1?index:0
 travel=true
 try{
  activeFlow=flow
  if(current.id!=='1.6'&&!start)position=0
  for(let i=start;i<=index;i++){
   const from=flow.nodes[i-1]?.key
   const {key,label,control=key==='100'&&from==='117'?'照片优化':key==='12'&&from==='17'?'查看监控':entries[key]||label}=flow.nodes[i]
   const doc=win.document
   if(tabletFlow&&flow.name==='多方通话'&&key==='视频通话'&&from==='选择联系人'){
    const options=[...doc.querySelectorAll('.pick17[aria-pressed=false]')]
    if(!doc.querySelector('.pick17[aria-pressed=true]'))options.slice(0,2).forEach(b=>b.click())
   }
   if(control==='btResult'){doc.querySelector('#care')?.onfound?.()}else if(pages[key]&&(!i||tabletFlow&&(timedBoards.has(key)||['106','107','108'].includes(key)))){
    win.previewBoard(Number(key),i===0)
   }else if(control==='pickHardware'&&(fullMode||current.id==='1.5')&&!tabletFlow){
    const item=doc.querySelector('button[aria-label="'+key+'"]')
    if(!item){drawFlow('请选择支持的设备。');return}
    item.click()
   }else if(control==='pickHardware'){
    if(!tabletFlow){
     const devices=[...doc.querySelectorAll('.artboard button[aria-label]')]
     const pick=name=>devices.find(b=>b.getAttribute('aria-label')===name)
     const tile=pick(key)||pick('智能手表')
     if(!tile){drawFlow('请先打开添加智能硬件页面。');return}
     tile.click()
    }
    const kind=doc.querySelector('#kind')
    if(!kind){drawFlow('请先选择有硬件管理权限的用户。');return}
    kind.value=key
    parentHardwareNote(key)
    kind.onchange=()=>parentHardwareNote(kind.value)
   }else{
    if(key==='自定义音色克隆'){
     const select=doc.querySelector('select[aria-label="IP音色选择"]')
     if(select){select.value='自定义音色';select.dispatchEvent(new win.Event('change'))}
    }
    const buttons=[...doc.querySelectorAll('main button,main input[type=range]')].filter(b=>b.getClientRects().length&&!b.disabled)
    const named=btn=>[btn.title,btn.getAttribute('aria-label'),btn.textContent.trim()].includes(control)
    let target
    if(!tabletFlow&&key==='11'&&doc.querySelector('.basicPager'))target=doc.querySelector('.basicPager [aria-label="基本功能第2页"]')
    else if(control==='frameVoice')target=[...$('#flowActions').querySelectorAll('button')].find(b=>b.textContent==='模拟语音指令')
    else if(control==='触发紧急来电')target=$('#flowActions .action')
    else if(control.startsWith('.'))target=doc.querySelector(control)
    else target=buttons.reverse().find(named)||[...document.querySelectorAll('#details .frameCommands button')].find(named)
    if(!target||target.getAttribute('aria-disabled')==='true'){
     drawFlow('请在当前页面操作「'+label+'」，部分步骤需要相应权限或已有记录。')
     return
    }
    if(flow.group==='平板首页与设置'&&['音量','人脸追踪','AI水印','跌倒检测'].includes(key)){
     target.scrollIntoView({block:'center'});target.focus()
    }else target.click()
    if(['版本与更新','检查更新','音量','人脸追踪','AI水印','跌倒检测'].includes(key))describe(0,label,flow.hint||'检查当前版本，查看是否有可用更新。')
   }
   position=i
  }
  drawFlow()
 }finally{travel=false}
}

function enterFeature(f){
 if(current.id==='1.6'&&f.group==='电子相框'&&frameGuide.enter(f.name))return
   let at=f.nodes.findIndex(n=>n.label===f.name||n.label===f.name.replace(' SOS',''))
   if(at<0&&f.group!=='硬件绑定')at=f.nodes.findIndex((n,i)=>i>0&&!['11','74','273','63','52','83','77'].includes(n.key)&&f.name.includes(n.label))
   const entry={'舌诊':'208','舌形与舌质对照':'215','健康关注与调理建议':'223','照片预览与优化':'117','个人资料与体征阈值':'用户信息','体征阈值':'86','用户管理':'用户信息','音色管理':'音色管理','设置默认用户':'用户管理','添加联系人':'添加紧急联系人','切换登录用户':'手机号登录','编辑与删除提醒':'编辑提醒','提醒确认状态':'待确认','录制声音':'录制声音','管理自定义音色':'管理','导入或录制音频':'自定义音色克隆','日常与呼救通话':'呼叫记录','联系人权限与关联':'编辑联系人','联系人关联管理':'编辑联系人','原视频播放':'109'}
   const key=entry[f.name]
   if(key&&f.nodes.some(n=>n.key===key))at=f.nodes.findIndex(n=>n.key===key)
   if(f.name==='添加并连接硬件'&&f.nodes[2]?.key==='蓝牙添加')at=2
   if(at<0)at=f.nodes.length-1
   if(['联系人视角','多方通话','语音通话','视频通话'].includes(f.name))at=Math.max(0,f.nodes.findIndex(n=>['联系人详情','选择通话方式','选择联系人',f.name].includes(n.label)))
   if((fullMode||current.id==='1.5')&&['视频通话','语音通话'].includes(f.name))at=f.nodes.findIndex(n=>n.label===f.name)
   navigateFlow(f,f===onboarding?0:at)
}

// 最近一次功能变更。版本号取自各端发布记录，历史画板保留首版标记。
const updated=new Map()
const releaseOrder=data.versions.map(v=>v.id)
for(const v of data.versions){
 for(const name of v.features[data.product]){
  if(!updated.has(name))updated.set(name,v.id)
 }
}
for(const f of flows)f.version=updated.get(f.name)||latest.id
function selectReleaseFlows(){
 for(const f of flows){
  const releases=data.versions.slice(releaseOrder.indexOf(current.id))
  f.version=releases.find(v=>v.features[data.product].includes(f.name))?.id||updated.get(f.name)||latest.id
  f.originalNodes??=f.nodes
  f.nodes=f.originalNodes
  // Keep the original flow key for old links and the family App.
  if(tabletFlow&&f.group==='电子相框'){
   const label=current.id==='1.6'?photoViews.title:'电子相框'
   if(f.name==='电子相框')f.displayName=label
   f.nodes=f.nodes.map(n=>n.key==='电子相框'?{...n,label}:n)
  }
  if(tabletFlow&&f.nodes.at(-1)?.key==='167')f.name=current.id==='1.6'?'我的照片':'照片'
  if(tabletFlow&&current.id==='1.6'&&f.nodes.some(n=>n.key==='167')){
   f.nodes=f.nodes.map(n=>n.key==='167'?{...n,label:'我的照片',control:'我的照片'}:n)
  }
  f.originalHint??=f.hint
  f.hint=f.originalHint
  if(['1.4','1.6'].includes(current.id)&&tabletFlow&&f.name==='添加并连接硬件'){
   f.nodes=[...flows.find(x=>x.name==='健康管理').nodes,
    {key:'蓝牙添加',label:'蓝牙添加',control:'＋ 添加设备'},
    {key:'正在搜索',label:'正在搜索',control:'搜索附近设备'},
    {key:'附近的设备',label:'附近的设备',control:'btResult'},
    {key:'确认配对',label:'确认配对',control:'选择设备'},
    {key:'正在配对',label:'正在配对',control:'确认配对'},
    {key:'连接成功',label:'连接成功',control:'btResult'}]
   f.hint='平板只允许配对 App 已为当前小林和被看护人绑定的设备。底部步骤仅预览，实际添加请在设备内操作。'
  }
  if(['1.4','1.6'].includes(current.id)&&tabletFlow&&['健康监测','健康数据与同步','设备管理'].includes(f.name)){
   f.nodes=flows.find(item=>item.name==='健康管理').nodes.slice()
   if(f.name!=='设备管理')f.nodes.push({key:'健康监测',label:'健康监测',control:'查看数据'})
   if(f.name==='设备管理')f.nodes.push({key:'设备管理',label:'设备管理'})
  }
  if(current.id!=='1.5'&&(!fullMode||f.group==='电子相框'))continue
  if(f.group==='电子相框'){
   if(!tabletFlow&&f.name!=='相框互动'){
    f.nodes=f.nodes.filter(n=>!['11','基本功能第三页'].includes(n.key)).map(n=>n.key==='选择照片'?{...n,control:'选择照片'}:n)
    f.hint='在首页打开电子相框，点击「选择照片」后可添加配文或原声。'
   }
   if(tabletFlow){
    f.nodes=f.nodes.filter(n=>n.key!=='回看照片').map(n=>n.control==='frameVoice'?{...n,control:'模拟语音指令'}:n)
    if(['待机相框','回看与新消息'].includes(f.name))f.hint='已有分享时可停在当前照片、继续轮播或查看聊天。新照片送达后可打开查看。'
    if(f.name==='时光相册')f.hint='打开时光相册，选择想重温的故事。'
   }
  }
  if(!tabletFlow){
   if(f.group==='硬件绑定'){
    const radar=f.nodes.at(-1).key==='毫米波雷达'
    f.nodes=[...f.nodes,{key:'确认绑定',label:'确认绑定',control:radar?'确定':'识别设备码'}]
   }
   continue
  }
  if(f.name==='通话聊天')f.nodes=f.nodes.slice(0,3)
  if(f.name==='语音通话')f.nodes=f.nodes.filter(n=>n.label!=='选择通话方式')
  if(f.name==='多方通话')f.nodes=[...f.nodes.slice(0,3),{key:'选择联系人',label:'选择联系人',control:'多人通话'},{key:'视频通话',label:'视频通话'}]
 }
}
function tagVersion(el,f){
 delete el.dataset.version
 if((current.id==='1.5'&&f.walk)||current.features[data.product].includes(f.name)){
  el.dataset.version='V'+current.id
  if(el.tagName==='BUTTON')el.setAttribute('aria-label',el.textContent)
 }
}
function watchWalkthrough(){
 const box=document.createElement('section')
 box.className='watchGuide'
 const peer=tabletFlow?'app':'tablet'
 const target=tabletFlow?'健康监测':'健康管理'
 const steps=['家人 App · 选择小林和被看护人，绑定手表','平板 · 健康管理 → 添加设备 → 搜索附近设备','核对 App 绑定的编号和被看护人 → 确认配对','连接成功 → 查看数据 → 同步数据','App · 健康监测查看相同指标和日期']
 for(const [i,text] of steps.entries()){
  const row=document.createElement('p')
  row.textContent=(i+1)+'　'+text
  box.append(row)
 }
 const link=document.createElement('a')
 link.href='../'+peer+'/#v1.4/'+encodeURIComponent(target)
 link.target='_blank';link.rel='noopener'
 link.textContent='打开'+(tabletFlow?' App ':'平板')+target+' ↗'
 box.append(link)
 const details=$('#details')
 details.querySelector('.watchGuide')?.remove()
 details.append(box)
 box.scrollIntoView({block:'nearest'})
}
function menuItems(){
 if(current.id==='1.5'&&!fullMode)return historyGuide.menu()
 if(!hasGuide())return historyGuide.menu()
 const list=$('#flowList'),query=$('.flowHead input').value.trim().toLowerCase()
 list.replaceChildren()
 // Use the selected release's catalogue order for both walkthroughs and live entries.
 const features=current.features[data.product],featured=new Map()
 if(current.id==='1.6')frameGuide.menu(featured,query)
 let section,buttons
 function appendToGroup(name,button){
  if(section!==name){
   section=name
   const title=document.createElement('h3');title.textContent=name
   buttons=document.createElement('div');list.append(title,buttons)
  }
  buttons.append(button)
 }
 for(const f of flows){
  if(current.id==='1.6'&&f.group==='电子相框')continue
  if(!fullMode&&!features.includes(f.name))continue

  if(![features.includes(f.name)?'V'+current.id:'',f.name,f.group,f.hint,...f.nodes.map(n=>n.label)].join(' ').toLowerCase().includes(query))continue
  const b=document.createElement('button')
  b.textContent=f.name;tagVersion(b,f)
  if(!frameGuide.active()&&f===activeFlow)b.setAttribute('aria-current','true')
  b.title=(features.includes(f.name)?'V'+current.id+' · ':'')+f.nodes.map(n=>n.label).join(' → ')
  b.onclick=()=>{
   enterFeature(f)
  }
  if(features.includes(f.name))featured.set(f.name,b)
  else appendToGroup(f.group,b)
  if((fullMode||current.id!=='1.6')&&(f===onboarding||f===faceLogin))f.nodes.forEach(({label},i)=>{
   if(f===faceLogin&&i<2)return
   if(query&&!('v'+f.version).includes(query)&&!f.name.includes(query)&&!label.includes(query))return
   const jump=document.createElement('button')
   jump.textContent=(i+1)+' · '+label
   jump.onclick=()=>navigateFlow(f,i)
   appendToGroup(f.group,jump)
  })
 }
 if(featured.size){
  const title=document.createElement('h3'),grid=document.createElement('div')
  title.textContent=(fullMode?'最新功能 · ':'V'+current.id+' 本次更新 · ')+featured.size+(current.id==='1.6'?' 个功能':' 项')
  grid.className='releaseFeatures'
  for(const name of features)if(featured.has(name))grid.append(featured.get(name))
  list.prepend(title,grid)
 }
 if(!list.childElementCount)list.textContent='没有匹配的功能'
 list.scrollTop=0
 $('#flowMenu').scrollTop=0
}
function hideMenu(){
 $('#flowMenu').hidden=true
 $('#flowPick').setAttribute('aria-expanded','false')
}
$('#flowPick').onclick=()=>{
 if(!$('#flowMenu').hidden)return hideMenu()
 $('#flowMenu').hidden=false
 $('#flowPick').setAttribute('aria-expanded','true')
 $('.flowHead input').value=''
 menuItems()
 if(matchMedia('(pointer:fine)').matches)$('.flowHead input').focus({preventScroll:true})
}
$('.flowHead input').oninput=menuItems
$('#flowClose').onclick=hideMenu
$('#flowPrev').onclick=()=>frameGuide.active()?frameGuide.move(-1):navigateFlow(activeFlow,position-1)
$('#flowNext').onclick=()=>{
 if(frameGuide.active())return frameGuide.move(1)
 const doc=$('iframe').contentDocument
 const layer=doc.querySelector('[data-login-step]')
 const step=activeFlow.nodes[position]?.step
 if(tabletFlow&&layer&&Number(layer.dataset.loginStep)===step){
  const label={0:'下一步',6:'下一步',7:'登录',8:'开始面容 ID 登录',10:'去录入',11:'开始添加',12:'拍照'}[step]
  const next=layer.querySelector('button[aria-label="'+label+'"]')
  if(next){next.click();return}
 }
 navigateFlow(activeFlow,position+1)
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#dock'))hideMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideMenu()})
$('iframe').addEventListener('load',()=>{$('iframe').contentDocument?.addEventListener('pointerdown',hideMenu,true)})
