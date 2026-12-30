(()=>{
 const ml=document.body.dataset.brand==='ml'
 const {read,save,esc,user,reason,kinds,key}=pointsStore(ml)
 const $=q=>document.querySelector(q)
 const nav={B50:'积分活动',B52:'每日登录',...(!ml?{B54:'任务大厅'}:{}),B53:'发放记录'}
 const labels={...nav,B51:'创建活动',B55:'发布任务'}
 const sequence=Object.keys(nav).flatMap(k=>k==='B50'?[k,'B51']:k==='B54'?[k,'B55']:k)
 let page='',word='',type='',editing=''
 const primary=ml?'blue':'btn btn-primary',plain=ml?'plain':'btn'
 const button=(caption,attrs='',main=false)=>'<button class="'+(main?primary:plain)+'" '+attrs+'>'+caption+'</button>'
 const field=(label,input)=>'<label><span>'+label+'</span>'+input+'</label>'
 const num=(name,n)=>'<input class="input" required type="number" min="1" max="999999" name="'+name+'" value="'+n+'">'
 const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
 const add=ml?'＋ ':icon('M12 5v14M5 12h14')
 const status=(text,on=true)=>'<span class="tag '+(on?'tag-online':'tag-offline')+'">'+text+'</span>'
 let limit=10,number=1
 function flash(text){const el=$('#feedback');el.textContent=text;el.hidden=false;setTimeout(()=>el.hidden=true,2200)}
 function report(id){
  if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)
  if(ml){
   if(parent!==window)parent.postMessage({type:'zhl:points',id},location.origin)
   return
  }
  const n=sequence.indexOf(id)
  $('#step').textContent=(n+1)+' / '+sequence.length+'　'+labels[id]
  $('#prevBtn').disabled=!n;$('#nextBtn').disabled=n===sequence.length-1
  $('#prevBtn').onclick=()=>show(sequence[n-1]);$('#nextBtn').onclick=()=>show(sequence[n+1])
 }
 function stats(s){
  if(ml)return
  const task=page==='B54',items=s.items.filter(a=>(a.kind==='task')===task)
  const running=items.filter(a=>a.live).length
  const log=s.log.filter(r=>r.source===(task?'任务':'活动'))
  const total=records=>records.reduce((n,r)=>n+r.score,0)
  const list=page==='B53'?[['累计发放',total(s.log),'分'],['发放笔数',s.log.length,'笔'],...['活动','登录','任务'].map(k=>[k+'积分',total(s.log.filter(r=>r.source===k)),'分'])]:
   page==='B52'?[]:[[task?'任务总数':'活动总数',items.length,'项'],['进行中',running,'项','success'],['已停用',items.length-running,'项','info'],['本账号获奖次数',log.length,'次'],['本账号所得积分',total(log),'分']]
  $('#stats').innerHTML=list.map(([k,v,u,c])=>'<div class="stat"><span class="k">'+k+'</span><span class="v" style="color:var(--'+(c||'text')+')">'+v+'<small>'+u+'</small></span></div>').join('')
 }
 function show(id){
  if(!sequence.includes(id))id='B50'
  if($('dialog').open)home.append(tour)
  $('dialog').close()
  page=id==='B51'?'B50':id==='B55'?'B54':id
  word='';type='';number=1
  $('#sections').innerHTML=Object.entries(nav).map(([k,n])=>'<button data-link="'+k+'" aria-pressed="'+(page===k)+'" class="'+(page===k?'active':'')+'">'+n+'</button>').join('')
  $('#title').textContent=nav[page]
  const s=read(),logs=page==='B53',task=page==='B54'
  stats(s)
  if(page==='B52'){
   $('#panel').innerHTML='<h3 class="sec-title">每日登录积分</h3><form id="daily">'+field('启用奖励','<input type="checkbox" role="switch" name="enabled" '+(s.enabled?'checked':'')+'>')+field('每次奖励',num('score',s.daily)+' 积分')+field('发放规则','每日首次成功登录 App 时自动发放，每位用户每天限一次。')+'<div class="save">'+button('保存设置','',true)+'</div></form>'
   $('#daily').onsubmit=e=>{e.preventDefault();const data=read();data.enabled=e.target.elements.enabled.checked;data.daily=+e.target.elements.score.value;save(data);flash('每日登录积分已保存')}
  }else{
   const options=logs?['活动','登录',...(!ml?['任务']:[])]:['进行中','已停用']
   const create=logs?'':'<button type="button" class="'+(ml?'sky':primary)+'" id="create">'+add+(task?'发布任务':'创建活动')+'</button>'
   const filter=(label,ctrl)=>'<label class="f-item"><span class="lbl">'+label+'</span>'+ctrl+'</label>'
   const search=ml?'<button class="blue search">搜索</button><button type="reset" class="plain reset">重置</button>':
    button(icon('M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0')+'搜索','',true)+button(icon('M4 10a8 8 0 1 1 1 7M4 4v6h6')+'重置','type="reset"')
   $('#panel').innerHTML='<form id="filters" class="'+(ml?'query':'filter')+'">'+
    filter(logs?'用户 / 事项':task?'任务名称':'活动名称','<input class="input" name="search" placeholder="请输入关键字">')+
    filter(logs?'积分来源':'发布状态','<select class="select" name="filter"><option value="">全部</option>'+options.map(o=>'<option>'+o+'</option>').join('')+'</select>')+
    '<span class="query-actions">'+search+'</span>'+(!ml?'<span class="spacer"></span>'+create:'')+'</form>'+
    (ml?'<div class="toolbar">'+create+'<em></em><button class="round" id="toggle" title="隐藏或显示搜索">⚲</button><button class="round" id="refresh" title="刷新">⟳</button></div>':'')+'<div id="rows"></div>'
   $('#filters').onsubmit=e=>{e.preventDefault();word=e.target.elements.search.value.trim();type=e.target.elements.filter.value;number=1;rows()}
   $('#filters').onreset=()=>{word=type='';number=1;rows()}
   if(!logs)$('#create').onclick=()=>edit()
   if(ml){
    $('#toggle').onclick=()=>$('#filters').hidden=!$('#filters').hidden
    $('#refresh').onclick=()=>rows()
   }
   rows()
  }
  report(page)
  if(id!==page)edit()
 }
 function rows(){
  if(!$('#rows'))return
  const s=read(),task=page==='B54',logs=page==='B53'
  stats(s)
  const headers=logs?['到账时间','用户','积分来源','事项','积分','状态']:[task?'任务名称':'活动名称',task?'问卷内容':'完成条件','奖励积分','已发放人数','状态','操作']
  const records=logs?s.log.filter(r=>(r.name+user).includes(word)&&(!type||type===r.source)).map(r=>[r.at,user,r.source,esc(r.name),'+'+r.score,status('已到账')]):
   s.items.filter(a=>(a.kind==='task')===task&&a.name.includes(word)&&(!type||a.live===(type==='进行中'))).map(a=>[esc(a.name),esc(reason(a)),a.score,a.joined,status(a.live?'进行中':'已停用',a.live),'<button class="op btn-text" data-edit="'+a.id+'">编辑</button> <button class="op btn-text" data-toggle="'+a.id+'">'+(a.live?'停用':'启用')+'</button>'])
  const max=Math.ceil(records.length/limit)||1
  number=Math.min(number,max)
  const pager='<div class="pager"><span class="total">共 '+records.length+' 条</span><select class="size select" aria-label="每页条数">'+[10,20,30,50].map(n=>'<option value="'+n+'" '+(limit===n?'selected':'')+'>'+n+'条/页</option>').join('')+'</select>'+
   [0,...Array.from({length:max},(_,i)=>i+1),max+1].map(i=>'<button type="button" class="pg '+(i===number?(ml?'blue':'active'):'')+'" data-page="'+(i>max?number+1:i||number-1)+'" '+(!i&&number===1||i>max&&number===max?'disabled':'')+'>'+(i>max?'›':i||'‹')+'</button>').join('')+'</div>'
  $('#rows').innerHTML='<div class="table-wrap tableBox"><table class="el" style="--rh:44px;--hh:44px"><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+records.slice((number-1)*limit,number*limit).map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+(records.length?'':'<p class="empty">暂无记录'+(logs?'，可在用户端完成活动或登录后查看':'')+'</p>')+pager
  $('#rows .pager select').onchange=e=>{limit=+e.target.value;number=1;rows()}
  $('#rows .pager').onclick=e=>{if(e.target.dataset.page!=null){number=+e.target.dataset.page;rows()}}
 }
 function edit(id){
  const task=page==='B54',s=read(),a=s.items.find(i=>i.id===id),kind=a?.kind||(task?'task':'custom')
  editing=id||''
  const dialog=$('dialog')
  home.append(tour)
  dialog.innerHTML='<form id="editor"><div class="dialog-h"><h3>'+(a?'编辑':task?'发布':'创建')+(task?'任务':'积分活动')+'</h3><button type="button" class="x" aria-label="关闭">×</button></div><div class="dialog-b">'+
   field(task?'任务名称':'活动名称','<input autofocus required maxlength="32" name="title" placeholder="'+(task?'如 陪伴体验调研':'如 周末打卡挑战')+'" value="'+esc(a?.name)+'">')+
   (task?'':field('活动类型','<select name="kind" '+(a?'disabled':'')+'>'+Object.entries(kinds).map(([k,v])=>'<option value="'+k+'" '+(k===kind?'selected':'')+'>'+v+'</option>').join('')+'</select>'))+
   '<div id="criteria"></div>'+field('奖励积分',num('score',a?.score||20)+' 积分')+'<p>满足条件后自动发放，每位用户仅限一次。</p></div><footer class="dialog-f">'+button('取消','type="button" id="cancel"')+button(a?'保存修改':'确认发布','',true)+'</footer></form>'
  const form=$('#editor')
  form.querySelector('.x').onclick=()=>dialog.close()
  const render=()=>{
   const k=task?'task':form.elements.kind.value
   const label={cheer:'助力角色',buy:'限定款名称',custom:'完成条件',task:'问卷问题'}[k]
   $('#criteria').innerHTML=label?field(label,'<input required maxlength="100" name="detail" value="'+esc(a?.detail||({cheer:'文交所拳击手',buy:'拳击手限定款'}[k]||''))+'" placeholder="请填写'+label+'">'):k==='share'?field('完成条件','成功分享一次活动'):field(k==='rank'?'前 N 名':'绑定数量',num('count',a?.count||(k==='rank'?100:2)))
  }
  if(!task)form.elements.kind.onchange=render
  render()
  if(!a)report(task?'B55':'B51')
  if(!a)dialog.append(tour)
  dialog.showModal()
  $('#cancel').onclick=()=>dialog.close()
  form.onsubmit=e=>{
   e.preventDefault()
   const q=form.elements, state=read(),name=q.title.value.trim(),detail=q.detail?.value.trim()||''
   if(!name||q.detail&&!detail){const el=!name?q.title:q.detail;el.value='';el.reportValidity();return}
   const data={name,detail,kind:task?'task':q.kind.value,count:+q.count?.value||1,score:+q.score.value}
   if(editing)Object.assign(state.items.find(x=>x.id===editing),data)
   else state.items.unshift({...data,id:'p'+Date.now(),live:true,joined:0})
   save(state);dialog.close();show(page);flash(editing?'修改已保存':'发布成功，可在用户端查看')
  }
 }
 // A native modal makes the document behind it inert. Keep the tour available in the top layer.
 const tour=$('#tour'),home=tour.parentElement
 $('dialog').oncancel=()=>report(page)
 $('dialog').onclose=()=>{if(!$('dialog').open){home.append(tour);report(page)}}
 document.addEventListener('click',e=>{
  const d=e.target.dataset
  if(d.link)show(d.link)
  if(d.edit)edit(d.edit)
  if(d.toggle){
   const s=read(),row=s.items.find(a=>a.id===d.toggle);row.live=!row.live;save(s);rows()
  }
 })
 addEventListener('storage',e=>{if(e.key===key)rows()})
 if(ml){
  const link=$('aside .current')
  link.closest('details').open=true
  link.scrollIntoView({block:'nearest'})
  $('aside').addEventListener('click',e=>{if(e.target.closest('summary'))$('aside').classList.remove('mini')})
  $('[data-to="ui:mini"]').onclick=()=>$('aside').classList.toggle('mini')
  $('[data-to="ui:full"]').onclick=()=>{
   if(parent!==window)return parent.postMessage({type:'zhl:resize'},location.origin)
   if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.()
  }
  $('[data-to="ui:account"]').onclick=()=>{
   const el=$('dialog')
   el.innerHTML='<h2>演示管理员</h2><p>当前账号为静态演示账号。</p><footer>'+button('关闭','id="cancel"')+'</footer>'
   $('#cancel').onclick=()=>el.close()
   el.showModal()
  }
 }else{
  $('.sidebar').addEventListener('click',e=>{
   const a=e.target.closest('a[href="#"]')
   if(!a)return
   e.preventDefault()
   if(a.nextElementSibling?.matches('.submenu')){
    const sub=a.nextElementSibling
    sub.hidden=!sub.hidden
    a.lastElementChild.textContent=sub.hidden?'⌄':'⌃'
   }else flash('此功能暂无演示页面')
  })
 }
 addEventListener('hashchange',()=>show(location.hash.slice(1)))
 show(location.hash.slice(1))
})()
