// A diagram describes a business path. Adjacent walkthrough steps may instead
// represent alternatives, so the arrows are explicit and the destinations use track IDs.
const diagrams=DIAGRAM_DATA
const diagramLabels={
 'T46@vague':'暂不安排','T46@done':'已有结果，不再问','T47@later':'复述新时间',
 'T28@first':'打开本周分享','T28@empty':'暂无可用素材','T31@excluded':'已更新年度记忆',
 'T37@silent':'只讲照片或图文','T21@likes':'查看喜欢的照片','T35@first':'展示首组照片',
 'T09@likes':'我的喜欢','T35@fixed':'已固定待机图','T48@quiet':'安静结束','T04@silent':'查看照片或图文',
 A01:'首页选家人',A02:'进入电子相框',A03:'选择照片',A04:'核对照片与配文',A05:'录制留言',A06:'试听后点发送',A07:'已送达',
 AN:'收到回复通知',AM:'消息列表',A08:'相框互动',A09:'妈妈的语音',AS:'继续聊',A08D:'爸爸的回复',A08G:'姥爷的回复',A10:'上传中断',AR:'分享详情',A11:'确认撤回',A15:'合照原组',A16:'关怀记录',
 TP:'我的照片',TH:'平板首页',T01:'内置风景',T02:'待机收到新图',T03:'亮屏提醒',T04:'照片详情',T05:'点播原声',T06:'录制回复',T07:'试听确认',T08:'发送成功',TE:'查看本组留言',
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
function mapPreset(variant,code){
 const fromReview=source=>({[code]:{lane:2,index:tracks[2].ids.indexOf(source)}})
 switch(variant){
  case '2':return {deferred:true}
  case 'first':return {firstOnly:true}
  case 'fixed':return {fixedPhoto:'flower'}
  case 'likes':return {onlyLiked:true,...(code==='T21'?{parents:fromReview('T09')}:{})}
  case 'empty':return {empty:true}
  case 'excluded':return {excludedWinter:true}
  case 'vague':case 'done':return {care:{example:variant}}
  case 'later':return {care:{example:'kite',reply:'later'}}
  case 'silent':return {noAudio:true,text:'',firstOnly:true,parents:fromReview('T42')}
  case 'quiet':return {care:{example:'kite',reply:'silent'}}
 }
}
function mapVariant(){
 if(['T09','T21'].includes(id)&&state.onlyLiked)return 'likes'
 if(id==='T28')return state.empty?'empty':state.firstOnly?'first':undefined
 if(id==='T31'&&state.excludedWinter)return 'excluded'
 if(id==='T46'&&['vague','done'].includes(state.care?.example))return state.care.example
 if(id==='T47'&&state.care?.reply==='later')return 'later'
 if(id==='T35'&&state.fixedPhoto!=null)return 'fixed'
 if(['T35','T38'].includes(id)&&state.firstOnly&&tracks[lane]===standbyTrack)return 'first'
 if(['T04','T37'].includes(id)&&state.noAudio)return 'silent'
 if(id==='T37'&&!board.standbySource)return 'detail'
 if(id==='T48'&&state.care?.reply==='silent')return 'quiet'
}
function mapPage(l,key){
 const {code,variant,target,step,side}=diagramTarget(l,key)
 // Paging changes the screen, not the business step.
 const paging=(code==='A01'&&['AB2','AB3'].includes(id))||(code==='TH'&&id==='TF'&&step===index-1)
 const sameStep=lane===target&&(paging||id===code&&index===step)
 const here=active()?sameStep&&(code==='TH'||mapVariant()===variant):liveMapCode===code&&!variant
 const b=button('',()=>{
  flowMap.close()
  if(here&&active()&&!paging)return dismiss()
  if(variant==='detail')return enter('首次分享与回复','T37-T04')
  startTrack(target,step,side,mapPreset(variant,code))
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
 for(const key of keys.split(' ')){
  if(!key.includes(':')){chain.append(mapPage(l,key));continue}
  const [role,description]=key.split(':')
  const result=node('div','mapPage mapResult')
  result.append(node('span','',role),node('b','',description))
  chain.append(result)
 }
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
