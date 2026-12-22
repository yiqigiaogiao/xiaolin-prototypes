// Keep the review map tied to the actual demo without turning its click sequence
// into a flowchart. A neutral outcome is not a clickable board.
module.exports=function checkDiagrams(charts,{tracks,sceneNames,branches}){
 const assert=require('node:assert/strict')
 const boards=new Set([...tracks.flatMap(t=>t.ids),...Object.values(branches).flat()])
 const navigation=new Set(['AB2','AB3','TF'])
 const presets=new Set('T09@likes T21@likes T35@first T35@fixed T48@quiet T04@silent T37@silent T37@detail TH@2 T46@done T46@vague T47@later T28@empty T28@first T31@excluded'.split(' '))
 assert.deepEqual(Object.keys(charts).sort(),[...sceneNames].sort(),'流程图场景与走查不一致')
 const covered=new Set()
 for(const [scene,cards] of Object.entries(charts)){
  assert(cards.length,scene)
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
    }
   }
  }
 }
 for(const code of boards)assert(covered.has(code)||navigation.has(code),'请审查新增页面的业务流程 '+code)
}
