// A diagram describes a business path. Adjacent walkthrough steps may instead
// represent alternatives, so the arrows are explicit and the destinations use track IDs.
const {charts:diagrams,overview}=DIAGRAM_DATA
const diagramLabels={
 'T06@reunion':'回复合照','T07@reunion':'确认合照回复','T08@reunion':'已回复合照',
 'T45@vague':'有空一起去','T45@done':'家人说已成行','T45@steps':'分两次包饺子','T45@weekly':'每周一起看花','T46@paused':'暂停问候',
 'T47@less':'确认每两周一次','T47@stop':'确认停止此事','T48@no':'不再追问','T48@skip':'先不聊，结束','A16@quiet':'记录为无应答',
 'T04@reunion':'6 月 20 日合照','T05@reunion':'听合照配文','T02@many':'多组待看','T46@vague':'暂不安排','T46@done':'不再追问','T47@later':'复述新时间',
 'T28@first':'打开本周分享','T28@empty':'暂无可用素材','T31@excluded':'已更新年度记忆',
 'T37@silent':'只讲照片或图文','T21@likes':'查看喜欢的照片','T35@first':'展示首组照片',
 'T09@likes':'我的喜欢','T35@fixed':'已固定待机图','T48@quiet':'安静结束','T04@silent':'查看照片或图文',
 A01:'首页选家人',A02:'进入电子相框',A03:'选择照片',A04:'核对照片与配文',A05:'录制留言',A06:'试听后点发送',A07:'已送达',
 AN:'收到回复通知',AM:'消息列表',A08:'相框互动',A09:'妈妈的语音',AS:'继续聊',A08D:'爸爸的回复',A08G:'姥爷的回复',A10:'上传中断',AR:'分享详情',A11:'确认撤回',A15:'合照原组',A16:'关怀记录',
 TP:'我的照片',TH:'平板首页',T01:'内置风景',T02:'待机收到新图',T03:'亮屏提醒',T04:'照片详情',T05:'点播原声',T06:'录制回复',T07:'试听确认',T08:'发送成功，提示 3 秒',TE:'查看本组留言',
 T09:'分享记录',T10:'本组聊天',T11:'全部播放',T12:'家人时光设置',T13:'一周的故事',
 T19:'查看当前组',T20:'查看新照片',TR:'按日期回看',T21:'单张回看',T22:'新留言提醒',T23:'听新留言',T25:'确认日期',T26:'听本周故事',T27:'本周全部照片',
 T28:'时光相册',T29:'月度记忆',T30:'季度记忆',T31:'年度记忆',T32:'冬季故事',T33:'原声与出处',T35:'日常轮播',T36:'记忆范围',T37:'小林讲照片',T38:'选择主题',
 T39:'新图与语音',T40:'留在原图听',T41:'已听仍待看',T42:'收到照片或图文',T43:'新语音提醒',T44:'待看与未听',T45:'聊天里的约定',T46:'小林主动问候',T47:'回应与确认',T48:'结束本轮'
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

// The V1.6 map shares its review phase across clients, independently of the
// demo's people and photos. Earlier versions reuse the dialog, not this control.
const mapReviewKey='xiaolin:flow-review:v1.6'
const mapReview=node('div','mapReview')
mapReview.setAttribute('role','radiogroup')
mapReview.setAttribute('aria-label','评审状态')
const reviewPhases=[
 ['before','评审前','隐藏「新增」「调整」标签'],
 ['during','评审中','显示「新增」「调整」标签'],
 ['after','已评审','保留「新增」「调整」标签']
]
for(const [value,text,hint] of reviewPhases){
 const label=node('label','',text)
 label.title=hint
 const radio=node('input')
 radio.type='radio'
 radio.name='frameReviewPhase'
 radio.value=value
 label.prepend(radio)
 mapReview.append(label)
}
let reviewPhase='before'
try{reviewPhase=localStorage.getItem(mapReviewKey)||'before'}catch{} // Offline storage can be unavailable.
function applyMapReview(value){
 reviewPhase=reviewPhases.some(([phase])=>phase===value)?value:'before'
 if(!mapReview.isConnected)return
 for(const radio of mapReview.querySelectorAll('input'))radio.checked=radio.value===reviewPhase
 // Keep the same card in view even when a badge wraps a title on narrow screens.
 const anchor=flowMap.open&&Array.from(mapPanel.querySelectorAll('.mapScene .mapCard'))
  .find(card=>card.offsetTop+card.offsetHeight>mapPanel.scrollTop)
 const offset=anchor&&anchor.offsetTop-mapPanel.scrollTop
 for(const heading of mapPanel.querySelectorAll('h4[data-change]')){
  const kind=heading.dataset.change
  const tag=heading.querySelector('.mapNew,.mapChanged')
  if(reviewPhase==='before')tag?.remove()
  else if(!tag)heading.prepend(node('span',kind==='新增'?'mapNew':'mapChanged',kind))
 }
 if(anchor)mapPanel.scrollTop=anchor.offsetTop-offset
}
mapReview.onchange=e=>{
 applyMapReview(e.target.value)
 try{localStorage.setItem(mapReviewKey,reviewPhase)}catch{} // File previews may block storage.
}
addEventListener('storage',e=>{
 if(e.key===mapReviewKey||e.key===null)applyMapReview(e.newValue)
})
flowMap.addEventListener('close',()=>{if(!flowMap.open)mapReview.remove()})

function mapPreset(variant,code){
 const fromReview=source=>({[code]:{lane:2,index:tracks[2].ids.indexOf(source)}})
 switch(variant){
  case '2':return {deferred:true}
  case 'first':return {firstOnly:true}
  case 'many':return {batch:{viewed:[],others:[false,false]},firstOnly:false}
  case 'fixed':return {fixedPhoto:'flower'}
  case 'likes':return {onlyLiked:true,...(code==='T21'?{parents:fromReview('T09')}:{})}
  case 'empty':return {empty:true}
  case 'excluded':return {excludedWinter:true}
  case 'vague':case 'done':return {care:{example:variant}}
  case 'steps':case 'weekly':return {care:{example:variant}}
  case 'paused':return {care:{example:'kite',off:true}}
  case 'less':return {care:{example:'weekly',reply:'less'}}
  case 'later':case 'stop':case 'no':case 'skip':return {care:{example:'original',reply:variant}}
  case 'silent':return {noAudio:true,text:'',firstOnly:true,parents:fromReview('T42')}
  case 'quiet':return {care:{example:'original',reply:'silent'}}
  // Keep the same Saturday agreement as the AS conversation, which names
  // a day but no end time. That example is checked the following day.
  default:if(careBoards[code])return {care:{example:'original'}}
 }
}
function mapVariant(){
 if(state.found?.caption&&/^T0[4-8]$/.test(id))return 'reunion'
 if(id==='T02'&&state.batch&&demoInbox().rows.length)return 'many'
 if(['T09','T21'].includes(id)&&state.onlyLiked)return 'likes'
 if(id==='T28')return state.empty||state.settings?.['家人分享与聊天']===false?'empty':limitedAlbum()?'first':undefined
 if(id==='T31'&&state.excludedWinter)return 'excluded'
 if(id==='T45'&&['steps','weekly','done','vague'].includes(state.care?.example))return state.care.example
 if(id==='T46'&&state.care?.off)return 'paused'
 if(id==='T46'&&['vague','done'].includes(state.care?.example))return state.care.example
 if(id==='T47'&&['later','less','stop'].includes(state.care?.reply))return state.care.reply
 if(id==='T48'&&['no','skip'].includes(state.care?.reply))return state.care.reply
 if(id==='T35'&&state.fixedPhoto!=null)return 'fixed'
 if(['T35','T38'].includes(id)&&state.firstOnly&&tracks[lane]===standbyTrack)return 'first'
 if(['T04','T37'].includes(id)&&state.noAudio)return 'silent'
 if(id==='T37'&&!board.standbySource)return 'detail'
 if(['T48','A16'].includes(id)&&state.care?.reply==='silent')return 'quiet'
}
function mapPage(l,key){
 const {code,variant,target,step,side}=diagramTarget(l,key)
 // Paging changes the screen, not the business step.
 const paging=(code==='A01'&&['AB2','AB3'].includes(id))||(code==='TH'&&id==='TF'&&step===index-1)
 const memory=tracks[l].ids.includes('T29')&&code==='T10'
 const sameStep=memory?!!state.albumVisit&&id===code:lane===target&&(paging||id===code&&index===step)
 const here=active()?sameStep&&(code==='TH'||mapVariant()===variant):liveMapCode===code&&!variant
 const b=button('',()=>{
  flowMap.close()
  if(here&&active()&&!paging)return dismiss()
  if(tracks[l].ids.includes('T25')&&/^T0[4-8]$/.test(code))return enter('语音与触控',code+(variant==='reunion'?'-june20':'-june14'))
  if(memory)return enter('时光相册','T29-T10')
  if(variant==='detail')return enter('首次分享与回复','T37-T04')
  if(tracks[l].ids.includes('T28')&&code==='T20'){
   startTrack(l,tracks[l].ids.indexOf('T28'),null,{firstOnly:true})
   return jump('T20')
  }
  startTrack(target,step,side,mapPreset(variant,code))
 },'mapPage')
 const client=code.startsWith('A')?'App':'平板'
 b.dataset.board=code
 if(variant)b.dataset.variant=variant
 b.dataset.client=client
 if(here)b.setAttribute('aria-current','step')
 b.append(node('span','',client+' · '+code),node('b','',memory?'小敏 · 6 月 14 日':diagramLabels[key]||diagramLabels[code]))
 b.title='打开演示 · '+sceneNames[memory?l:target]+' · '+b.lastElementChild.textContent
 return b
}
function mapChain(l,keys,labels={}){
 const chain=node('div','mapChain')
 for(const key of keys.split(' ')){
  if(!key.includes(':')){
   const page=mapPage(l,key)
   if(labels[key]){
    page.lastElementChild.textContent=labels[key]
    page.title='打开演示 · '+sceneNames[l]+' · '+labels[key]
   }
   chain.append(page)
   continue
  }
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
 heading.dataset.change=kind
 card.append(heading,mapChart(l,path,branches),node('p','',rule))
 return card
}
function mapChart(l,path,branches=[],labels={}){
 const chart=node('div','mapChart')
 const start=mapChain(l,path,labels)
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
   branch.append(label,mapChain(l,keys,labels))
   fork.append(branch)
  }
  chart.append(fork)
 }
 return chart
}
// Keep the overview and every branch in the same scroll region. Opening the
// diagram never changes the walkthrough until a demo node is selected.
const overviewLane=-1
function mapJump(l,label=sceneNames[l]){
 const link=button(label,()=>showMapScene(l),'mapJump')
 link.dataset.target=l
 return link
}
function versionMap(){
 const root=node('section','versionMap')
 root.id='frameOverview'
 root.dataset.lane=overviewLane
 const title=node('h3','','完整流程')
 title.append(node('span','','电子相框与时光相册'))
 const card=node('div','mapCard')
 const heading=node('h4','','家人分享照片')
 heading.append(node('small','','每组 1–9 张，配文和语音可选。平板回传回执后显示已送达。'))
 const send=mapChain(sceneNames.indexOf('首次分享与回复'),overview.send,overview.labels)
 send.classList.add('mapSending')
 const fork=node('div','mapOutcomes')
 for(const {name,lanes} of groups){
  const {path,condition,note}=overview.features[name]
  const branch=node('article','mapOutcome')
  const chain=mapChain(lanes[0],path,overview.labels)
  chain.firstChild.after(node('span','mapTransition',condition))
  const links=node('div','mapJumps')
  for(const l of lanes){
   if(sceneNames[l]!=='上传失败与撤回')links.append(mapJump(l))
  }
  branch.append(node('h4','',name),chain,node('p','',note),links)
  fork.append(branch)
 }
 const exceptionLane=sceneNames.indexOf('上传失败与撤回')
 const aside=node('div','mapExceptions')
 const subtitle=node('h4','','异常与撤回')
 subtitle.append(mapJump(exceptionLane,'查看分支'))
 aside.append(subtitle)
 for(const [key,rule] of overview.exceptions){
  const row=node('div','mapException')
  row.append(mapPage(exceptionLane,key),node('p','',rule))
  aside.append(row)
 }
 card.append(heading,send,fork,aside)
 root.append(title,card)
 return root
}
function markMapScene(l){
 if(mapSelect.value===String(l)&&mapIndex.querySelector('[aria-current]'))return
 mapSelect.value=String(l)
 for(const item of mapIndex.querySelectorAll('[data-lane]')){
  if(Number(item.dataset.lane)===l)item.setAttribute('aria-current','true')
  else item.removeAttribute('aria-current')
 }
}
function showMapScene(l){
 const section=mapPanel.querySelector('[data-lane="'+l+'"]')
 mapPanel.scrollTop=section.offsetTop
 markMapScene(l)
}
mapPanel.onscroll=()=>{
 if(!mapPanel.firstElementChild?.classList.contains('versionMap'))return
 const end=mapPanel.scrollHeight-mapPanel.clientHeight-mapPanel.scrollTop<2
 const section=Array.from(mapPanel.children).filter(el=>end||el.offsetTop<=mapPanel.scrollTop+36).at(-1)
 if(section)markMapScene(Number(section.dataset.lane))
}
function openMap(){
 presenter.pause()
 const total=laneOrder.reduce((n,l)=>n+diagrams[sceneNames[l]].length,0)
 flowMap.querySelector('header span').textContent='V1.6 · '+groups.length+' 个功能 · '+laneOrder.length+' 个场景 · '+total+' 张分支图'
 const top=node('a','mapOverviewLink','完整流程')
 top.href='#frameOverview'
 top.dataset.lane=overviewLane
 top.onclick=e=>{e.preventDefault();showMapScene(overviewLane)}
 mapIndex.replaceChildren(top)
 mapSelect.replaceChildren(new Option('V1.6 · 完整流程',overviewLane))
 mapPanel.replaceChildren(versionMap())
 for(const {name,lanes} of groups){
  const options=node('optgroup')
  options.label=name
  mapSelect.append(options)
  mapIndex.append(node('h3','',name))
  for(const l of lanes){
   const label=sceneNames[l]
   const charts=diagrams[label]
   const item=button(label,()=>showMapScene(l))
   item.dataset.lane=item.value=l
   item.append(node('span','',charts.length))
   mapIndex.append(item)
   options.append(new Option(name+' · '+label,l))
   const section=node('section','mapScene')
   section.dataset.lane=l
   const title=node('h3','',label)
   title.append(node('span','',name+' · '+charts.length+' 张分支图'))
   section.append(title,...charts.map(chart=>mapCard(l,chart)))
   mapPanel.append(section)
  }
 }
 flowMap.querySelector('.mapClose').before(mapReview)
 applyMapReview(reviewPhase)
 flowMap.showModal()
 mapIndex.scrollTop=0
 showMapScene(overviewLane)
}
mapSelect.onchange=()=>showMapScene(Number(mapSelect.value))
flowMap.querySelector('.mapClose').onclick=()=>flowMap.close()
flowMap.onclick=e=>{if(e.target===flowMap)flowMap.close()}
flowMap.onkeydown=e=>e.stopPropagation()
