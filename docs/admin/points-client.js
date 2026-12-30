function pointsClient({moli=false,pad=false,root,change,back}){
 const {key,read,esc,today,reason,complete,login}=pointsStore(moli)
 let current,id,award,preview=false
 const money=n=>'<strong class="pGold">+'+n+' <small>积分</small></strong>'
 const note=(label,tip)=>' data-note="'+esc(label)+'|'+esc(tip)+'"'
 const btn=(to,text,cls='',tip=text,disabled=false)=>'<button class="'+cls+'" data-pt="'+to+'"'+note(text,tip)+(disabled?' disabled':'')+'>'+text+'</button>'
 const glyph={cheer:'拳',buy:'藏',rank:'Nº',share:'↗',bind:'联',figure:'IP',task:'✓',custom:'✦',login:'日'}
 const action={cheer:'为角色助力',buy:'模拟购买限定款',share:'模拟分享成功',rank:'立即参与',figure:'模拟绑定手办',bind:'模拟绑定设备',custom:'确认完成',task:'提交任务'}
 function show(view,example=false){
  current=view;preview=example
  const s=read(),dailyId='login-'+today(),got=s.log.find(r=>r.id===dailyId)
  const isTask=view.startsWith('ptTask'),list=s.items.filter(a=>a.live&&(a.kind==='task')===isTask)
  const mode={ptCheer:'cheer',ptFigure:'figure',ptBuy:'buy',ptBind:'bind',ptShare:'share',ptRank:'rank',ptCustom:'custom'}
  const a=mode[view]?list.find(r=>r.id===mode[view]):list.find(r=>r.id===id)||list[0]
  const sum=s.log.reduce((v,r)=>v+r.score,0)
  const hero='<section class="pHero"><div class="pCoin" aria-hidden="true">✦</div><div>我的积分</div><b>'+sum+'</b>'+btn('ptLog','积分明细 ›','pLink','按时间查看积分来源和到账数量')+'</section>'
  const icon=k=>'<span class="pIcon '+k+'">'+glyph[k]+'</span>'
  const row=(item,mode)=>{
   const earned=s.log.find(r=>r.id===item.id),done=!!earned,task=item.kind==='task'
   const progress=['bind','figure'].includes(item.kind)?' · '+(s.progress[item.id]||0)+'/'+item.count:''
   const full=item.kind==='rank'&&item.joined>=item.count
   const title=esc(item.name)
   return '<button class="pRow" data-pt="'+mode+'" data-item="'+item.id+'"'+note(item.name,reason(item))+'>'+icon(item.kind)+'<span><b>'+title+'</b><small>'+esc(task?'问卷任务':reason(item))+progress+'</small></span><span>'+money(earned?.score??item.score)+'<small>'+(done?'已到账':full?'已满额':task?'去完成 ›':'去参与 ›')+'</small></span></button>'
  }
  const daily='<section>'+icon('login')+'<div><b>每日登录</b><small>'+(got?'今日已到账 '+got.score+' 积分':s.enabled?'每日首次登录 +'+s.daily+' 积分':'奖励暂停中')+'</small></div>'+btn('ptLogin',got?'查看':'去登录','pLite','模拟当天首次登录')+'</section>'
  const items='<div class="pCard">'+ (list.map(i=>row(i,isTask?'ptTaskForm':({cheer:'ptCheer',figure:'ptFigure',buy:'ptBuy',bind:'ptBind',share:'ptShare',rank:'ptRank',custom:'ptCustom'})[i.id]||'ptDetail')).join('')||'<p>暂时没有可参与的'+(isTask?'任务':'活动')+'</p>')+'</div>'
  const taskEntry=btn('ptTasks','任务大厅　›','pLite','完成发布的任务赚积分')
  let title='积分中心',html='',parentView='ptHome'
  if(view==='ptHome'){
   parentView='exit'
   html=hero+daily+(!moli?'<section>'+icon('task')+'<div><b>任务奖励</b><small>提交任务，获取积分</small></div>'+taskEntry+'</section>':'')+'<h3>积分活动</h3>'+items
  }else if(view==='ptTasks'){
   title='任务大厅';parentView=pad?'exit':'ptHome'
   html=hero+'<h3>全部任务</h3>'+items
  }else if(view==='ptLogin'||view==='ptAgain'){
   title='每日登录'
   const repeat=got||view==='ptAgain',amount=got?.score||s.daily
   html='<div class="pCard pDetail">'+icon('login')+'<h2>'+(repeat?'今日已领取':s.enabled?'每日首次登录':'登录奖励已暂停')+'</h2>'+money(amount)+'<p>'+(repeat?'同一天只发放一次，明天再来吧。':s.enabled?'登录成功后自动到账，每天限一次。':'暂停期间登录不发放积分。')+'</p>'+btn(repeat?'ptLog':'login',repeat?'查看积分明细':'模拟登录','pPrimary','使用示例账号登录',!s.enabled&&!repeat)+'</div>'
  }else if(view==='ptLog'){
   title='积分明细';parentView=pad?'ptTasks':'ptHome'
   html=hero+'<h3>全部记录</h3><div class="pCard">'+(s.log.map(r=>'<div class="pRow">'+icon(r.source==='登录'?'login':r.source==='任务'?'task':'custom')+'<span><b>'+esc(r.name)+'</b><small>'+r.source+' · '+r.at+'</small></span>'+money(r.score)+'</div>').join('')||'<p>暂无到账记录，完成后可在这里查看。</p>')+'</div>'
  }else if(['ptAward','ptTaskAward','ptLoginAward'].includes(view)){
   title='积分到账';parentView=isTask?'ptTasks':'ptHome'
   const info=!example&&award?award:view==='ptLoginAward'?{name:'每日登录',score:s.daily}:isTask?a:a
   html='<div class="pCard pDetail"><div class="pSuccess">✓</div><h2>'+(example?'积分到账示例':'积分已到账')+'</h2>'+money(info?.score||0)+'<p>'+esc(info?.name)+(example?' · 预览不增加余额':' · 已计入我的积分')+'</p>'+btn('ptLog','查看积分明细','pPrimary')+btn(parentView,isTask?'返回任务大厅':'返回积分中心','pText')+'</div>'
  }else if(a){
   id=a.id
   title=isTask?'填写问卷':'活动详情';parentView=isTask?'ptTasks':'ptHome'
   const done=s.log.some(r=>r.id===id),rank=a.kind==='rank',full=rank&&a.joined>=a.count
   const count=['bind','figure'].includes(a.kind),progress=rank?a.joined:s.progress[id]||0
   html='<div class="pCard pDetail">'+icon(a.kind)+'<h2>'+esc(a.name)+'</h2>'+money(s.log.find(r=>r.id===id)?.score??a.score)+'<p>'+esc(reason(a))+'</p>'+
    (count||rank?'<div class="pTrack"><i style="width:'+Math.min(100,progress/a.count*100)+'%"></i></div><p>'+(rank?'已参与 ':'已绑定 ')+progress+' / '+a.count+'</p>':'')+
    (isTask&&!done?'<textarea aria-label="任务回答" maxlength="200" placeholder="请填写你的回答" '+note('任务回答','填写有效内容后再提交')+'></textarea>':'')+
    '<small>'+(done?'本次奖励已发放':full?'已达到名额上限':'完成后自动到账，仅限一次')+'</small>'+btn(done?'ptLog':'finish',done?'查看积分明细':full?'名额已满':action[a.kind],'pPrimary',reason(a),!done&&full)+'</div>'
  }else{title=isTask?'任务详情':'活动详情';html='<div class="pCard"><p>当前项目已停用，请返回查看其他项目。</p></div>'}
  const host=root()
  host.className='pClient'+(pad?' pPad':'')+(moli?' pMoli':'')
  host.innerHTML='<header>'+btn(parentView,'‹','pBack','返回上一级')+'<b>'+title+'</b></header><div class="pBody">'+html+'</div>'
  host.onclick=e=>{
   const b=e.target.closest('[data-pt]');if(!b)return
   const to=b.dataset.pt
   if(to==='exit')return back()
   if(to==='login'){award=login();return show(award?'ptLoginAward':'ptAgain')}
   if(to==='finish'){
    const result=complete(id,host.querySelector('textarea')?.value)
    if(typeof result==='string'){
     host.querySelector('.pError')?.remove()
     const msg=document.createElement('p');msg.className='pError';msg.textContent=result;b.before(msg);return
    }
    if(!result)return show(view)
    award=result;return show(isTask?'ptTaskAward':'ptAward')
   }
   if(b.dataset.item)id=b.dataset.item
   show(to)
  }
  change(view,title,example)
 }
 addEventListener('storage',e=>{if(e.key===key&&document.querySelector('.pClient')&&!document.querySelector('.pClient textarea'))show(current,preview)})
 return {show,walk(view){id=null;show(view,true)}}
}
