// Keep the review map tied to the actual demo without turning its click sequence
// into a flowchart. A neutral outcome is not a clickable board.
module.exports=function checkDiagrams({charts,overview},{tracks,sceneNames,branches,groups}){
 const assert=require('node:assert/strict')
 const boards=new Set([...tracks.flatMap(t=>t.ids),...Object.values(branches).flat()])
 const navigation=new Set(['AB2','AB3','TF'])
 const presets=new Set('T04@reunion T05@reunion T06@reunion T07@reunion T08@reunion T02@many T09@likes T09@thread T29@thread T21@likes T35@first T35@fixed T45@vague T45@done T45@steps T45@weekly T46@paused T47@less T47@stop T48@no T48@skip T48@quiet A16@quiet T04@silent T37@silent T37@detail TH@2 T46@done T46@vague T47@later T28@empty T28@first'.split(' '))
 assert.deepEqual(Object.keys(charts).sort(),[...sceneNames].sort(),'流程图场景与走查不一致')

 const covered=new Set()
 const byScene=new Map()
 for(const [scene,cards] of Object.entries(charts)){
  assert(cards.length,scene)
  byScene.set(scene,new Set())
  for(const [,name,source,choices,note] of cards){
   const context=scene+' / '+name
   assert(source&&note&&name&&choices.length!==1,context)
   assert.equal(new Set(choices.map(([label])=>label)).size,choices.length,context)
   for(const [label,path] of [['起点',source],...choices]){
    assert(label&&path,context)
    for(const key of path.split(' ')){
     if(/^(系统|操作|结果|平板):[^:]+$/.test(key))continue
     const code=key.split('@')[0]
     assert(boards.has(code)&&!navigation.has(code)&&(!key.includes('@')||presets.has(key)),context+' / '+key)
     covered.add(code)
     byScene.get(scene).add(key)
    }
   }
  }
 }
 // The overview links to the complete scenes. Keep their individual choices
 // in the branch diagrams and validate each direct shortcut in its own scene.
 assert.deepEqual(Object.keys(overview.features).sort(),groups.map(g=>g.name).sort(),'总图须覆盖本版全部功能')
 function checkPath(scene,path){
  for(const key of path.split(' ')){
   if(/^(系统|结果):[^:]+$/.test(key))continue
   assert(byScene.get(scene)?.has(key),'总图与分支不一致 '+scene+' / '+key)
  }
 }
 checkPath('首次分享与回复',overview.send)
 for(const {name,lanes} of groups){
  const {path,condition,note}=overview.features[name]
  assert(condition&&note&&path.split(' ').length===2,name)
  checkPath(sceneNames[lanes[0]],path)
 }
 for(const [key,rule] of overview.exceptions){
  assert(rule&&byScene.get('上传失败与撤回')?.has(key),key)
 }
 for(const key of [...tracks[sceneNames.indexOf('主动关怀')].ids,'T46@done','T46@vague','T47@later','T48@quiet']){
  assert(byScene.get('主动关怀').has(key),'分支图缺少主动关怀环节 '+key)
 }
 for(const code of boards)assert(covered.has(code)||navigation.has(code),'请审查新增页面的业务流程 '+code)
}
