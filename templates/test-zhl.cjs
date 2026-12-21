const {test} = require('node:test')
const assert = require('node:assert/strict')
const {spawnSync} = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const root = path.join(__dirname,'ZHL原型模板_V1.0')
const cli = path.join(root,'build.cjs')
const sample = require(path.join(root,'prototype.json'))
const {check} = require(cli)

test('范例使用独立步骤、有效跳转和已复核配音',()=>{
 const {steps,voices} = check(sample)
 assert.equal(voices,steps)
 assert.ok(steps>0)
 for (const [edit,error] of [
  [s=>s.id='T29',/重复/],
  [s=>s.notes[0].rect=[90,0,80,12],/越界/],
  [s=>s.notes[0].go='unknown',/目标不存在/],
  [s=>s.script+='已修改',/配音已变化/],
  [s=>s.image='assets/missing.jpg',/找不到文件/]
 ]) {
  const copy=structuredClone(sample)
  edit(copy.features[0].scenes[0].steps[0])
  assert.throws(()=>check(copy),error)
 }
})
test('新建和改造都保留原文件，可独立重建',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zhl-'))
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const run=(file,...args)=>spawnSync(process.execPath,[file,...args],{cwd:dir,encoding:'utf8'})
 const file=name=>path.join(dir,name)
 const read=name=>fs.readFileSync(file(name),'utf8')
 const old='<button>旧项目</button>'
 fs.writeFileSync(file('旧页面.html'),old)
 assert.equal(run(cli,'init','新项目','测试</script>').status,0)
 assert.ok(read('新项目/index.html').includes('测试\\u003c/script>'))
 assert.equal(run(cli,'adapt','旧页面.html','走查','旧原型','tablet').status,0)
 assert.equal(read('旧页面.html'),old)
 assert.equal(JSON.parse(read('走查/prototype.json')).features[0].scenes[0].steps[0].page,'../旧页面.html')
 for (const project of ['新项目','走查']) {
  const before=read(project+'/index.html')
  assert.equal(run(file(project+'/build.cjs')).status,0)
  assert.equal(run(cli,'init',project).status,1)
  assert.equal(read(project+'/index.html'),before)
 }
 assert.equal(run(cli,'adapt','不存在.html','无效').status,1)
 assert.equal(fs.existsSync(file('无效')),false)
})
