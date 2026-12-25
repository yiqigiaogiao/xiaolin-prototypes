// Arrival screens can isolate an incoming group without implying that it is
// the entire family archive. Only an explicit library example limits history.
function prepareLibrary(target){
 if(target!=='T09'&&target!=='T28')return
 const mode=state.libraryMode
 state.empty=mode==='empty'||!!(state.afterRecall&&state.empty)
 state.firstOnly=state.empty||mode==='first'
}

// A case names a real tour destination and the inputs it needs. String presets
// use the same state builders as the corresponding flow diagram nodes.
const sampleSections=[
 ['家人时光',[
  ['feed','多位家人 · 5 组分享',1,'T09',{followUp:true}],
  ['favorites','喜欢了多张照片',1,'T09',{onlyLiked:true,likes:[1],likedShares:[0,1]}],
  ['no-likes','还没有喜欢的照片',1,'T09',{onlyLiked:true,unlikedFlower:true}],
  ['first','只收到第一组',1,'T09','first'],
  ['empty','等待家人分享',1,'T09','empty'],
  ['chat','风筝照片 · 三条聊天',0,'TE',{followUp:true}],
  ['find','语音找图 · 两个日期',3,'T25'],
  ['june14','6 月 14 日 · 听原声',3,'T04','june14'],
  ['june20','6 月 20 日 · 听配文',3,'T04','june20'],
  ['settings','提醒、轮播与语速',1,'T12']
 ]],
 ['时光相册',[
  ['album','完整相册 · 周月季年',albumLane,'T28'],
  ['week','一周的故事 · 4 位家人',albumLane,'T13'],
  ['photos','本周分享 · 照片和留言',albumLane,'T27'],
  ['month','月度记忆 · 周六的约定',albumLane,'T29'],
  ['quarter','季度记忆 · 您教会的两件事',albumLane,'T30'],
  ['year','年度记忆 · 春夏秋冬',albumLane,'T31'],
  ['one-week','仅一组 · 其他回顾待整理',albumLane,'T28','first'],
  ['no-shares','没有可回顾的分享',albumLane,'T28','empty'],
  ['private','记忆范围 · 不使用家人分享',albumLane,'T28',{settings:{'家人分享与聊天':false}}]
 ]],
 ['待机相框',[
  ['daily','已有照片 · 日常轮播',1,'T35'],
  ['inbox','三组待看 · 一条未听',1,'T02','many'],
  ['voice','已看照片 · 留言未听完',1,'T02',{batch:{viewed:[0,1],others:[true,true]},arrivalVoice:{offset:2}}],
  ['received','收到新照片 · 两条新分享',1,'T02','first'],
  ['single','仅一张 · 停留显示',1,'T35',{firstOnly:true,images:[0]}],
  ['fixed','固定绣球花为待机图',1,'T35','fixed'],
  ['manual','关闭自动轮播',1,'T35',{settings:{'待机自动轮播':false}}],
  ['landscape','还没收图 · 内置风景',1,'T01','empty'],
  ['later','亮屏时收到新分享',1,'T03'],
  ['deferred','稍后再看 · 找回未读',1,'T44'],
  ['flower','我喜欢的 · 阳台的绣球',1,'T21','likes']
 ]],
 ['分享与回复',[
  ['pick','还没选照片',0,'A03'],
  ['limit','已选满 9 张',0,'A03',{images:[0,1,2,3,4,5,6,7,8]}],
  ['photo','只发一张照片',0,'A04',{images:[0],typed:true}],
  ['caption','两张照片和配文',0,'A04',{text:firstShare.text}],
  ['recorded','已录音 · 试听或重录',0,'A06'],
  ['delivered','整组已送达',0,'A07'],
  ['retry','上传中断 · 补传失败项',4,'A10'],
  ['recall','未收到回复 · 确认撤回',4,'A11'],
  ['withdrawn','最后一组已撤回',4,'T01',{afterRecall:true,empty:true}],
  ['silent','新照片 · 没有原声',0,'T42',{directPhoto:true,newShare:true,text:'妈，今天我们去放风筝了。'}],
  ['explain','听小林讲照片',0,'T37'],
  ['reply','录好回复 · 等待确认',0,'T07'],
  ['sent','语音回复成功',0,'T08'],
  ['unread','三位家人都有新回复',0,'A08'],
  ['read','回复已读 · 已回妈妈',0,'A08',{threads:{A09:{seen:true,sent:true},A08D:{seen:true},A08G:{seen:true}}}]
 ]],
 ['主动关怀',[
  ['plan','当面约好周六放风筝',5,'T45','original'],
  ['steps','分两次包饺子',5,'T45','steps'],
  ['weekly','每周六一起看花',5,'T45','weekly'],
  ['vague','时间不确定 · 不安排',5,'T46','vague'],
  ['done','已经成行 · 不追问',5,'T46','done'],
  ['paused','家人约定已暂停',5,'T46','paused'],
  ['later-date','改约时间 · 再次确认',5,'T47','later'],
  ['less','改为每两周一次',5,'T47','less'],
  ['stop','停止这件事的提醒',5,'T47','stop'],
  ['no','没有成行',5,'T48','no'],
  ['skip','暂时不想聊',5,'T48','skip'],
  ['quiet','没有应答 · 查看记录',5,'A16','quiet']
 ]]
]
const samples=new Map(sampleSections.flatMap(([,list])=>list.map(([key,name,l,code,init])=>[key,{name,l,code,init}])))
// Reuse the complete presenter index, including e.g. the two other family
// conversations, so a shared board always gets the correct route/context.
const pageSections=groups.flatMap(group=>group.lanes.map(l=>{
 const pages=presenter.catalog[l].flatMap((step,i)=>step.map(({id:code,title},j)=>{
  // Keep the original album bookmark prefix when the lane order changes.
  const key='p'+(l===albumLane?6:l)+'-'+i+'-'+code
  samples.set(key,{l,code,index:i,side:j?code:undefined})
  return [key,title,l,code]
 }))
 return [sceneNames[l],pages]
}))
function loadSample(key){
 const sample=samples.get(key)
 if(!sample)return false
 const {l,code,init}=sample
 presenter.reset()
 stop()
 if(init==='june14'||init==='june20'){
  startTrack(l,tracks[l].ids.indexOf('T25'))
  chooseKite(init,false,code)
 }else{
  const preset=typeof init==='string'?mapPreset(init,code):structuredClone(init||{})
  const parent=detailParent[code]||(code==='T42'?'T02':code==='TE'?'T09':code)
  startTrack(l,sample.index??tracks[l].ids.indexOf(parent),parent===code?sample.side:code,{settings:{},...preset,sample:key})
 }
 return true
}
function sampleAnchor(){
 // Keep the same fixture on refresh, including the two tabs of the library.
 const key=state.sample
 if(id==='T09'||id==='T28'){
  if(state.empty)return id==='T09'?'demo-empty':'demo-no-shares'
  if(state.settings?.['家人分享与聊天']===false&&id==='T28')return 'demo-private'
  if(state.firstOnly)return id==='T09'?'demo-first':'demo-one-week'
  if(key==='private')return
  if(id==='T09'&&!!state.onlyLiked!==['favorites','no-likes'].includes(key))return
 }
 if(samples.get(key)?.code===id&&!state.found&&!state.albumVisit&&!careBoards[id])return 'demo-'+key
}
function openSamples(code){
 presenter.pause()
 const dialog=node('dialog','sampleDialog')
 dialog.setAttribute('aria-label','演示数据')
 const head=node('header')
 const heading=node('div')
 heading.append(node('strong','','演示数据'),node('p','','选择后打开对应页面并重置本次演示。双端联动中的记录不变。'))
 const close=button('×',()=>dialog.close())
 close.setAttribute('aria-label','关闭演示数据')
 head.append(heading,close)
 const body=node('div','sampleBody')
 const search=node('input')
 search.type='search'
 search.setAttribute('aria-label','搜索演示数据')
 const current=sampleSections.findIndex(([,list])=>list.some(row=>row[3]===code))
 const order=sampleSections.slice()
 if(current>0)order.unshift(...order.splice(current,1))
 const filters=node('div','sampleFilters')
 const cases=button('按情况',()=>show(false)),pages=button('按页面',()=>show(true))
 filters.append(cases,pages)
 let byPage=false
 function show(all){
  byPage=all
  cases.setAttribute('aria-pressed',String(!all))
  pages.setAttribute('aria-pressed',String(all))
  search.placeholder=all?'搜索页面名称或编号，如 T09':'搜索照片、回复、待整理等情况'
  search.value=''
  render()
 }
 function render(){
  const query=search.value.trim().toLowerCase()
  body.replaceChildren()
  for(const [title,list] of byPage?pageSections:order){
   const grid=node('div','sampleGrid')
   for(const [key,name,l,target] of list){
    if(![title,name,target,sceneNames[l],groupFor(l).name].join(' ').toLowerCase().includes(query))continue
    const b=button('',()=>{dialog.close();loadSample(key)})
    b.dataset.sample=key
    b.append(node('small','',(target[0]==='T'?'平板':'家人 App')+' · '+target),node('b','',name))
    grid.append(b)
   }
   if(grid.childElementCount)body.append(node('h3','',title),grid)
  }
  if(!body.childElementCount)body.append(node('p','','没有匹配的示例，请换个关键词。'))
  body.scrollTop=0
 }
 search.oninput=render
 filters.append(search)
 dialog.append(head,filters,body)
 document.body.append(dialog)
 dialog.onkeydown=e=>e.stopPropagation()
 dialog.onclick=e=>{
  const box=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))dialog.close()
 }
 dialog.onclose=()=>dialog.remove()
 show(false)
 dialog.showModal()
}
