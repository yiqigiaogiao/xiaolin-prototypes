// The switch takes effect immediately. Schedule edits stay local until saved.
function guardSettings(host,kind,state,send,back){
 const pressure=kind==='pressure'
 const form=document.createElement('div')
 form.className='g19Settings'
 host.append(form)
 if(!state.enabled){
  form.innerHTML='<div class="g19Panel">请先开启手表健康看护模式。</div><button type="button" class="g19Save">返回看护设置</button>'
  form.querySelector('button').onclick=back
  return
 }
 const manual='<button type="button" class="g19Measure" data-note="立即测量|可单独发起一次血压测量，不改变自动测量计划。">'+
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M2 12h5l3-8 4 16 3-8h5"/></svg>立即测量血压</button>'
 if(pressure){
  form.innerHTML='<div class="g19Panel">'+
   '<button type="button" class="g19Auto" role="switch" aria-checked="'+state.bp+'" data-note="动态血压监测|默认关闭。开启后每天按计划自动测量，关闭仍可手动测量。">动态血压监测<span></span></button>'+
   '<p>'+(state.bp?'每次自动测量前 2 分钟，小林会语音提醒您。':'开启后每天定时测量，小林会提前 2 分钟提醒您。')+'</p></div>'+manual
  form.querySelector('.g19Auto').onclick=()=>send('bp',!state.bp)
  form.querySelector('.g19Measure').onclick=()=>send('manual')
  if(!state.bp)return
 }
 const editor=document.createElement('div')
 editor.innerHTML='<div class="g19Panel" data-note="'+(pressure?'测量计划|默认每天 08:00、12:00 和 18:00 各一次。可增删时间，至少保留一次。':'睡眠时段|默认 22:00 至次日 06:00。结束时间早于开始时间时按跨天计算。')+'">'+
  '<div class="g19Heading"><strong>'+(pressure?'测量时间':'夜间睡眠时段')+'</strong><span></span></div>'+
  '<div class="g19Times"></div>'+
  (pressure?'<button type="button" class="g19Add">＋ 添加测量时间</button><p class="g19Skip" hidden></p>':'<p>睡眠时段内暂停佩戴提醒和定时血压测量，继续监测心率、呼吸频率和血氧。</p>')+
  '<p class="g19Problem" role="alert" hidden></p></div>'+
  '<button type="button" class="g19Save" data-note="保存设置|保存后返回。直接返回会放弃本次时间修改。">保存设置</button>'
 form.append(editor)
 const list=editor.querySelector('.g19Times'),summary=editor.querySelector('.g19Heading span')
 const problem=editor.querySelector('.g19Problem'),saveButton=editor.querySelector('.g19Save')
 const values=()=>Array.from(list.querySelectorAll('input'),el=>el.value)
 function update(){
  const times=values()
  const error=times.includes('')?'请选择完整的时间。':
   times.length!==new Set(times).size?(pressure?'测量时间不能重复。':'开始和结束时间不能相同。'):''
  problem.textContent=error
  problem.hidden=!error
  saveButton.disabled=!!error
  if(!pressure){
   summary.textContent=!error&&times[0]>times[1]?'跨至次日':''
   return
  }
  summary.textContent='每天 '+times.length+' 次'
  const skip=editor.querySelector('.g19Skip')
  const sleeping=times.filter(t=>t&&(state.start>state.end?t>=state.start||t<state.end:t>=state.start&&t<state.end))
  skip.hidden=!!error||!sleeping.length
  skip.textContent=sleeping.join('、')+' 在睡眠时段内，将跳过测量。'
  Array.from(list.children).forEach((row,i)=>{
   const label='第 '+(i+1)+' 次'
   row.firstChild.textContent=label
   row.querySelector('input').setAttribute('aria-label',label+'测量时间')
   const remove=row.querySelector('button')
   remove.disabled=times.length===1
   remove.setAttribute('aria-label','删除'+label+'测量时间')
  })
 }
 function add(time,index){
  const row=document.createElement('div')
  const label=pressure?'':index?'结束时间':'开始时间'
  row.innerHTML='<span>'+label+'</span><input type="time" aria-label="'+label+'" required>'+
   (pressure?'<button type="button">删除</button>':'')
  const field=row.querySelector('input')
  field.value=time
  field.oninput=update
  if(pressure)row.querySelector('button').onclick=()=>{row.remove();update()}
  list.append(row)
  return field
 }
 const defaults=pressure?state.times:[state.start,state.end]
 defaults.forEach(add)
 update()
 if(pressure)editor.querySelector('.g19Add').onclick=()=>{
  const empty=list.querySelector('input:invalid')
  const field=empty||add('')
  update()
  field.focus()
 }
 saveButton.onclick=()=>{
  if(saveButton.disabled)return
  send(pressure?'times':'sleep',pressure?values().sort():values())
  back()
 }
}
