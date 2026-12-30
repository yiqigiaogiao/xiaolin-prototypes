(()=>{
 const ml=document.body.dataset.brand==='ml'
 const {read,save,esc,user,reason,kinds,key}=pointsStore(ml)
 const $=q=>document.querySelector(q)
 const nav={B50:'积分活动',B52:'每日登录',...(!ml?{B54:'任务大厅'}:{}),B53:'发放记录'}
 const labels={...nav,B51:'创建活动',B55:'发布任务'}
 const sequence=Object.keys(nav).flatMap(k=>k==='B50'?[k,'B51']:k==='B54'?[k,'B55']:k)
 let page='',word='',type='',editing=''
 const field=(label,input)=>'<label><span>'+label+'</span>'+input+'</label>'
 const num=(name,n)=>'<input required type="number" min="1" max="999999" name="'+name+'" value="'+n+'">'
 function flash(text){const el=$('#feedback');el.textContent=text;el.hidden=false;setTimeout(()=>el.hidden=true,2200)}
 function report(id){
  if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)
  if(ml&&parent!==window)parent.postMessage({type:'zhl:points',id},location.origin)
  const n=sequence.indexOf(id)
  $('#step').textContent=(n+1)+' / '+sequence.length+'　'+labels[id]
  $('#prevBtn').disabled=!n;$('#nextBtn').disabled=n===sequence.length-1
  $('#prevBtn').onclick=()=>show(sequence[n-1]);$('#nextBtn').onclick=()=>show(sequence[n+1])
 }
 function show(id){
  if(!sequence.includes(id))id='B50'
  $('dialog').close()
  page=id==='B51'?'B50':id==='B55'?'B54':id
  word='';type=''
  $('#sections').innerHTML=Object.entries(nav).map(([k,n])=>'<button data-link="'+k+'" class="'+(page===k?'active':'')+'">'+n+'</button>').join('')
  $('#title').textContent=nav[page]
  const s=read(),logs=page==='B53',task=page==='B54'
  if(page==='B52'){
   $('#panel').innerHTML='<h3>每日登录积分</h3><form id="daily">'+field('启用奖励','<input type="checkbox" role="switch" name="enabled" '+(s.enabled?'checked':'')+'>')+field('每次奖励',num('score',s.daily)+' 积分')+field('发放规则','每天首次成功登录 App 后自动发放，同一天只发一次。')+'<label><span></span><button class="primary">保存设置</button></label></form>'
   $('#daily').onsubmit=e=>{e.preventDefault();const data=read();data.enabled=e.target.elements.enabled.checked;data.daily=+e.target.elements.score.value;save(data);flash('每日登录积分已保存')}
  }else{
   const options=logs?['活动','登录',...(!ml?['任务']:[])]:['进行中','已停用']
   $('#panel').innerHTML='<form id="filters">'+(logs?'来源 / 用户':task?'任务名称':'活动名称')+' <input name="search" placeholder="请输入关键字">　'+(logs?'积分来源':'发布状态')+' <select name="filter"><option value="">全部</option>'+options.map(o=>'<option>'+o+'</option>').join('')+'</select>　<button class="primary">搜索</button> <button type="reset">重置</button></form>'+
    (logs?'':'<button id="create" class="add">＋ '+(task?'发布任务':'创建活动')+'</button>')+'<div id="rows"></div>'
   $('#filters').onsubmit=e=>{e.preventDefault();word=e.target.elements.search.value.trim();type=e.target.elements.filter.value;rows()}
   $('#filters').onreset=()=>{word=type='';rows()}
   if(!logs)$('#create').onclick=()=>edit()
   rows()
  }
  report(page)
  if(id!==page)edit()
 }
 function rows(){
  if(!$('#rows'))return
  const s=read(),task=page==='B54',logs=page==='B53'
  const headers=logs?['到账时间','用户','积分来源','事项','积分','状态']:[task?'任务名称':'活动名称',task?'问卷内容':'完成条件','奖励积分','已发放人数','状态','操作']
  const records=logs?s.log.filter(r=>(r.name+user).includes(word)&&(!type||type===r.source)).map(r=>[r.at,user,r.source,esc(r.name),'+'+r.score,'<em>已到账</em>']):
   s.items.filter(a=>(a.kind==='task')===task&&a.name.includes(word)&&(!type||a.live===(type==='进行中'))).map(a=>[esc(a.name),esc(reason(a)),a.score,a.joined,'<em class="'+(a.live?'':'off')+'">'+(a.live?'进行中':'已停用')+'</em>','<button class="link" data-edit="'+a.id+'">编辑</button> <button class="link" data-toggle="'+a.id+'">'+(a.live?'停用':'启用')+'</button>'])
  $('#rows').innerHTML='<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+records.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(records.length?'':'<p>暂无记录'+(logs?'，可在用户端完成活动或登录后查看':'')+'</p>')+'<p>共 '+records.length+' 条</p>'
 }
 function edit(id){
  const task=page==='B54',s=read(),a=s.items.find(i=>i.id===id),kind=a?.kind||(task?'task':'custom')
  editing=id||''
  const dialog=$('dialog')
  dialog.innerHTML='<form id="editor"><h3>'+(a?'编辑':task?'发布':'创建')+(task?'任务':'积分活动')+'</h3>'+
   field(task?'任务名称':'活动名称','<input required maxlength="32" name="title" placeholder="'+(task?'如 陪伴体验调研':'如 周末打卡挑战')+'" value="'+esc(a?.name)+'">')+
   (task?'':field('活动类型','<select name="kind" '+(a?'disabled':'')+'>'+Object.entries(kinds).map(([k,v])=>'<option value="'+k+'" '+(k===kind?'selected':'')+'>'+v+'</option>').join('')+'</select>'))+
   '<div id="criteria"></div>'+field('奖励积分',num('score',a?.score||20)+' 积分')+'<p>满足条件后自动发放，每位用户仅限一次。</p><footer><button type="button" id="cancel">取消</button> <button class="primary">'+(a?'保存修改':'确认发布')+'</button></footer></form>'
  const form=$('#editor')
  const render=()=>{
   const k=task?'task':form.elements.kind.value
   const label={cheer:'助力角色',buy:'限定款名称',custom:'完成条件',task:'问卷问题'}[k]
   $('#criteria').innerHTML=label?field(label,'<input required maxlength="100" name="detail" value="'+esc(a?.detail||({cheer:'文交所拳击手',buy:'拳击手限定款'}[k]||''))+'" placeholder="请填写'+label+'">'):k==='share'?field('完成条件','成功分享一次活动'):field(k==='rank'?'前 N 名':'绑定数量',num('count',a?.count||(k==='rank'?100:2)))
  }
  if(!task)form.elements.kind.onchange=render
  render()
  if(!a)report(task?'B55':'B51')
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
 $('dialog').oncancel=()=>report(page)
 $('dialog').onclose=()=>{if(!$('dialog').open)report(page)}
 document.addEventListener('click',e=>{
  const d=e.target.dataset
  if(d.link)show(d.link)
  if(d.edit)edit(d.edit)
  if(d.toggle){
   const s=read(),row=s.items.find(a=>a.id===d.toggle);row.live=!row.live;save(s);rows()
  }
 })
 addEventListener('storage',e=>{if(e.key===key)rows()})
 addEventListener('hashchange',()=>show(location.hash.slice(1)))
 show(location.hash.slice(1))
})()
