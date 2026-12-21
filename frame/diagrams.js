// A diagram describes a business path. Adjacent walkthrough steps may instead
// represent alternatives, so the arrows are explicit and the destinations use track IDs.
const diagrams={
 '收图与轮播':[
  ['调整','从内置风景到家人照片','T01 T02',[
   ['轻触主图','T20'],['空闲约 15 秒','T35@first']
  ],'新照片直接展示。点语音条播放或暂停，听完再计时。空闲后回到家人照片，只有一张时不换图。'],
  ['调整','切换主题与撤回','T35',[
   ['换个主题','T38 T35'],['最后一组失效','T01']
  ],'「停在这张」只暂停本次，点「继续轮播」恢复。日期筛选在「换个主题」中。原主题的照片全部失效时恢复显示全部。'],
  ['调整','亮屏时收到分享','TH T03',[
   ['立即查看','T04'],['稍后再看','TH@2 TF T44']
  ],'从首页第三屏的「家人时光」找回待看照片和未听留言。只打开列表不清除提醒。'],
  ['调整','相框设置','T44 T09 T12',[
   ['开启轮播','T35'],['关闭轮播','T09']
  ],'可调整换图间隔、消息提醒和语速。保存设置不改变家人的发送权限。']
 ],
 '回看与新消息':[
  ['调整','按日期回看原图','T35',[
   ['轻触主图','T19'],['回看照片','TR T21'],['回到主页','TH TF T09']
  ],'回看不受轮播主题限制。打开单张照片后停在原图，听完原声也不会自动换图。'],
  ['新增','从喜欢列表固定待机图','T09 T09@likes T21',[
   ['设为待机图','T35@fixed'],['返回列表','T09@likes']
  ],'喜欢仅本人可见。固定后待机只显示这一张，取消固定恢复原主题。撤回后同步移除。'],
  ['调整','回看时保留旧图','T21',[
   ['文字留言','T22 T23'],['照片和语音','T39 T40 T41'],['仅有语音','T43']
  ],'有新消息时不抢屏。听完新语音只清除未听标记，新照片仍待看。点「看新照片」才打开新组。'],
  ['调整','待机时只收到照片','T42 T35',[],'只有照片或图文时不显示语音条。点照片查看和回复，也可以请小林讲解。'],
  ['新增','待看与未听分开处理','T44',[
   ['看新照片','T04'],['按时间查看','T09']
  ],'点开一张只清除该张的待看标记。回到分享记录可按日期查找其他家人的分享。']
 ],
 '首次分享与回复':[
  ['调整','核对收件人，进入电子相框','A01 AB2 AB3 A02',[],'首页选好家人，再左滑到基本功能第三页。换收件人需回首页。'],
  ['调整','选图与发送','A03 A04',[
   ['照片或图文','T42'],['附语音','A05 A06 A07']
  ],'每组 1–9 张，文字和语音均可选。录音最长 30 秒。整组上传成功后才送达。'],
  ['调整','平板收图与回复','A04',[
   ['附语音送达','A07 T02 T04 T05'],['无原声送达','T42 T04@silent']
  ],'家人原声由老人主动播放。可在照片下回语音，或确认发送笑脸，笑脸 5 秒内可撤销。'],
  ['新增','小林讲照片','T02',[
   ['答应听讲解','T37'],['主动点播','T04 T37@detail']
  ],'空闲时等 5 秒合并提醒。选「先不听」或 8 秒未回应就收起。静音、免打扰、回看和通话中不主动询问。'],
  ['调整','讲解时直接回复原分享人','T37',[
   ['回复小敏','T06 T07 T08 TE'],['重录','T07 T06'],['取消或回到对话','T04']
  ],'回复沿用原组和原分享人。录音结束先试听，点按发送才通知小敏。取消不发消息，回到当前照片。'],
  ['新增','回复送达家人 App','T06 T07 T08 TE AN',[],'试听后可重录。确认发送才通知分享人，照片和回复保存在同一组。'],
  ['新增','按家人查看相框互动','AM A08',[
   ['妈妈','A09 AS'],['爸爸','A08D'],['姥爷','A08G']
  ],'打开回复定位到对应家人的原组。各人的未读状态和草稿独立，撤回或失去权限后不展示正文。'],
  ['调整','区分本机照片和家人分享','TH',[
   ['我的照片','TP'],['左滑至第三屏','TF T09']
  ],'「我的照片」只展示本机相册。「家人时光」按日期展示多位家人的分享，返回时保留原来的筛选和位置。'],
  ['调整','回听同一组聊天','T09 T10 T11',[],'只播放当前组的消息。暂停可以继续，播完停止，不自动跳到其他家人的分享。']
 ],
 '主动关怀':[
  ['新增','识别约定与到期问候','T45 T46',[
   ['愿意聊','T47 T48'],['拒绝或沉默','T48@quiet']
  ],'双方明确约定后才安排一次、分次或每周回访。随口一说或已有结果时不发起。改期、降频或停止须本人确认。'],
  ['新增','家人查看关怀记录','T48 A16',[],'家人可查看应答情况、暂停或恢复家人约定，不能查看老人对话原文和录音。']
 ],
 '语音找图与回复':[
  ['新增','确认要找的照片','T09 T25 T04 T05',[],'同一主题匹配多组时请老人确认日期。没有原声时可直接回复。'],
  ['调整','试听后再决定','T06 T07',[
   ['重新录制','T06'],['确认发送','T08']
  ],'重新录制不发送旧录音。确认后只发给原分享人。']
 ],
 '上传失败与撤回':[
  ['调整','失败后补传','A06 A10 A07 AR',[],'保留草稿和上传成功的照片，只补传失败项。重试成功只送达一组。'],
  ['调整','撤回整组分享','AR A11',[
   ['取消','AR'],['仍有其他组','T35'],['已无照片','T01']
  ],'发送后 2 分钟内且对方未回复才可撤回。确认后移除关联的照片、聊天、喜欢和记忆引用。']
 ],
 '按时间回顾':[
  ['调整','按老人自动整理回忆','T28',[
   ['每周','T13'],['每月','T29'],['每季','T30'],['每年','T31']
  ],'按老人收到分享的时间归档。本周随收随看，月、季、年在下一周期首日自动整理。无素材不生成，只有一组就展示原图与留言。'],
  ['新增','多人同时分享与查找出处','T13',[
   ['听故事','T26'],['看全部照片','T27 T04']
  ],'同一时刻收到的不同分享分别保留，同一编号重试只收一次。选片兼顾多位家人，每段都能追溯到对应原组。'],
  ['新增','回听约定与核对合照','T29',[
   ['听当时的话','T10'],['切换到家人端','A15']
  ],'只有明确的后续分享才能说明约定已实现。家人端仅展示本人参与的分享，无法打开老人的相册。'],
  ['新增','排除某段原声','T31 T32 T33 T31',[],'选择「不用于记忆」并确认后重新整理相关回忆，保留原图与聊天。分享撤回或权限变化时停用对应素材。'],
  ['调整','选择可用素材','T28 T36 T28',[],'默认使用本人收到的家人分享与聊天。个人记忆默认关闭。取消放弃修改，保存只影响本人的回顾。']
 ]
}
const diagramLabels={
 'T09@likes':'我的喜欢','T35@fixed':'已固定待机图','T48@quiet':'安静结束','T04@silent':'查看照片或图文',
 A01:'首页选家人',AB2:'基本功能第二页',AB3:'基本功能第三页',A02:'电子相框',A03:'选择照片',A04:'选填配文',A05:'录制留言',A06:'核对后发送',A07:'整组送达',
 AN:'收到回复通知',AM:'消息列表',A08:'相框互动',A09:'妈妈的语音',AS:'继续聊',A08D:'爸爸的回复',A08G:'姥爷的回复',A10:'上传中断',AR:'分享详情',A11:'确认撤回',A15:'合照原组',A16:'关怀记录',
 TP:'我的照片',TH:'平板首页',TF:'家人时光入口',T01:'内置风景',T02:'待机收到新图',T03:'亮屏提醒',T04:'照片详情',T05:'听原声',T06:'录制回复',T07:'试听确认',T08:'发送成功',TE:'查看本组留言',
 T09:'分享记录',T10:'本组聊天',T11:'全部播放',T12:'家人时光设置',T13:'一周的故事',
 T19:'查看当前组',T20:'查看新照片',TR:'按日期回看',T21:'单张回看',T22:'新留言提醒',T23:'听新留言',T25:'确认日期',T26:'听本周故事',T27:'本周全部照片',
 T28:'时光相册',T29:'月度记忆',T30:'季度记忆',T31:'年度记忆',T32:'冬季故事',T33:'原声与出处',T35:'日常轮播',T36:'记忆范围',T37:'小林讲照片',T38:'选择主题',
 T39:'新图与语音',T40:'留在原图听',T41:'已听仍待看',T42:'收到照片或图文',T43:'新语音提醒',T44:'待看与未听',T45:'聊天里的约定',T46:'判断是否问候',T47:'回应与确认',T48:'结束本轮'
}

// Resolve shared pages in the selected scene first. TH occurs twice in the
// bright-screen example. Local photos and family replies are side branches.
function diagramTarget(l,key){
 const [code,variant]=key.split('@')
 const parent=code==='TP'?'TH':isFamilyChat(code)?'A08':code
 const target=tracks[l].ids.includes(parent)?l:tracks.findIndex(t=>t.ids.includes(parent))
 const ids=tracks[target].ids
 const step=variant==='2'?ids.lastIndexOf(parent):ids.indexOf(parent)
 return {code,variant,target,step,side:parent===code?null:code}
}
const flowMap=$('#frameMap')
const mapPanel=flowMap.querySelector('.mapPanel')
const mapIndex=flowMap.querySelector('.mapIndex')
const mapSelect=flowMap.querySelector('select')
let liveMapCode
function mapPreset(variant){
 switch(variant){
  case 'first':return {firstOnly:true}
  case 'fixed':return {fixedPhoto:'flower'}
  case 'likes':return {onlyLiked:true}
  case 'silent':return {noAudio:true}
  case 'quiet':return {care:{example:'kite',reply:'silent'}}
 }
}
function mapVariant(){
 if(id==='T09'&&state.onlyLiked)return 'likes'
 if(id==='T35'&&state.fixedPhoto!=null)return 'fixed'
 if(['T35','T38'].includes(id)&&state.firstOnly&&tracks[lane]===standbyTrack)return 'first'
 if(id==='T04'&&state.noAudio)return 'silent'
 if(id==='T37'&&!board.standbySource)return 'detail'
 if(id==='T48'&&state.care?.reply==='silent')return 'quiet'
}
function mapPage(l,key){
 const {code,variant,target,step,side}=diagramTarget(l,key)
 const sameStep=lane===target&&id===code&&index===step
 const here=active()?sameStep&&(code==='TH'||mapVariant()===variant):liveMapCode===code&&!variant
 const b=button('',()=>{
  flowMap.close()
  if(here&&active())return dismiss()
  if(variant==='detail')return enter('首次分享与回复','T37-T04')
  startTrack(target,step,side,mapPreset(variant))
 },'mapPage')
 const client=code.startsWith('A')?'App':'平板'
 b.dataset.board=code
 if(variant)b.dataset.variant=variant
 b.dataset.client=client
 if(here)b.setAttribute('aria-current','step')
 b.append(node('span','',client+' · '+code),node('b','',diagramLabels[key]||diagramLabels[code]))
 b.title='打开演示 · '+sceneNames[target]+' · '+b.lastElementChild.textContent
 return b
}
function mapChain(l,keys){
 const chain=node('div','mapChain')
 for(const key of keys.split(' '))chain.append(mapPage(l,key))
 return chain
}
function mapCard(l,[kind,name,path,branches,rule]){
 const card=node('article','mapCard')
 const heading=node('h4','',name)
 heading.prepend(node('span',kind==='新增'?'mapNew':'mapChanged',kind))
 const chart=node('div','mapChart')
 const start=mapChain(l,path)
 chart.append(start)
 if(branches.length){
  const fork=node('div','mapFork')
  const longest=Math.max(...branches.map(([,keys])=>keys.split(' ').length))
  start.style.flexGrow=start.childElementCount
  fork.style.flexGrow=longest
  for(const [condition,keys] of branches){
   const branch=node('div','mapBranch')
   const label=node('span','mapCondition')
   label.append(node('span','',condition))
   branch.append(label,mapChain(l,keys))
   fork.append(branch)
  }
  chart.append(fork)
 }
 card.append(heading,chart,node('p','',rule))
 return card
}
function markMapScene(l){
 mapSelect.value=String(l)
 for(const item of mapIndex.querySelectorAll('button')){
  if(Number(item.value)===l)item.setAttribute('aria-current','true')
  else item.removeAttribute('aria-current')
 }
}
function showMapScene(l){
 const group=groupFor(l)
 if(mapPanel.dataset.group!==group.name){
  mapPanel.dataset.group=group.name
  flowMap.querySelector('header span').textContent='V1.6 · '+group.name+' · '+group.lanes.reduce((n,i)=>n+diagrams[sceneNames[i]].length,0)+' 张'
  mapPanel.replaceChildren()
  for(const i of group.lanes){
   const section=node('section','mapScene')
   section.dataset.lane=i
   const title=node('h3','',sceneNames[i])
   const charts=diagrams[sceneNames[i]]
   title.append(node('span','',charts.length+' 张流程图'))
   section.append(title,...charts.map(chart=>mapCard(i,chart)))
   mapPanel.append(section)
  }
 }
 const scene=mapPanel.querySelector('[data-lane="'+l+'"]')
 mapPanel.scrollTop=scene.offsetTop
 markMapScene(l)
}
mapPanel.onscroll=()=>{
 const end=mapPanel.scrollHeight-mapPanel.clientHeight-mapPanel.scrollTop<2
 const section=Array.from(mapPanel.children).filter(el=>end||el.offsetTop<=mapPanel.scrollTop+36).at(-1)
 if(section)markMapScene(Number(section.dataset.lane))
}
function openMap(){
 presenter.pause()
 const liveLane=tracks.findIndex(t=>t.ids.includes(liveMapCode))
 const at=active()?lane:Math.max(0,liveLane)
 mapIndex.replaceChildren()
 mapSelect.replaceChildren()
 delete mapPanel.dataset.group
 for(const {name,lanes} of groups){
  const options=node('optgroup')
  options.label=name
  mapSelect.append(options)
  mapIndex.append(node('h3','',name))
  for(const l of lanes){
   const label=sceneNames[l]
   const item=button(label,()=>showMapScene(l))
   item.value=l
   item.append(node('span','',diagrams[label].length))
   mapIndex.append(item)
   options.append(new Option(name+' · '+label,l))
  }
 }
 flowMap.showModal()
 showMapScene(at)
 const currentCard=mapPanel.querySelector('[data-lane="'+at+'"] [aria-current]')?.closest('.mapCard')
 if(currentCard&&currentCard.offsetTop-mapPanel.scrollTop>80)mapPanel.scrollTop=currentCard.offsetTop-12
 mapIndex.querySelector('[aria-current]').scrollIntoView({block:'nearest'})
}
mapSelect.onchange=()=>showMapScene(Number(mapSelect.value))
flowMap.querySelector('.mapClose').onclick=()=>flowMap.close()
flowMap.onclick=e=>{if(e.target===flowMap)flowMap.close()}
flowMap.onkeydown=e=>e.stopPropagation()
