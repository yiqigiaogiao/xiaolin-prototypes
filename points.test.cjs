const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
function create(){
 const storage=new Map()
 const env={localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}}
 vm.runInNewContext(fs.readFileSync(__dirname+'/admin/points-core.js','utf8'),env)
 return env.pointsStore
}
test('首次登录按当时配置发奖，停用及当日重复登录不发放',()=>{
 const store=create()
 for(const ml of [true,false]){
  const p=store(ml)
  p.save({...p.read(),enabled:false})
  assert.ok(!p.login())
  p.save({...p.read(),enabled:true,daily:18})
  assert.equal(p.login().score,18)
  p.save({...p.read(),daily:36})
  assert.ok(!p.login())
  assert.equal(p.read().log.length,1)
  assert.equal(p.read().log[0].score,18)
 }
})
test('满额和停用不增加积分，活动达标后只奖励一次',()=>{
 const p=create()(true)
 const s=p.read(),rank=s.items.find(a=>a.kind==='rank')
 rank.joined=rank.count
 s.items.find(a=>a.kind==='share').live=false
 p.save(s)
 assert.match(p.complete('rank'),/已满/)
 assert.match(p.complete('share'),/已结束/)
 assert.equal(p.complete('figure'),null)
 assert.equal(p.read().log.length,0)
 assert.equal(p.complete('figure').score,60)
 assert.equal(p.complete('cheer').score,30)
 assert.equal(p.complete('buy').score,100)
 assert.match(p.complete('figure'),/已发放/)
 assert.equal(p.read().log.length,3)
})
test('仅小林可提交问卷，跨端不重复发奖',()=>{
 const store=create(),app=store(false),pad=store(false)
 assert.match(pad.complete('task',' '),/请填写/)
 assert.equal(pad.complete('task','陪伴').score,30)
 assert.match(app.complete('task','再次提交'),/已发放/)
 assert.equal(app.read().log.length,1)
 assert.equal(store(true).read().items.some(a=>a.kind==='task'),false)
})
