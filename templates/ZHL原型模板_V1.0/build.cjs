const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const home = __dirname
const read = name => fs.readFileSync(path.join(home, name), 'utf8')
const load = () => JSON.parse(read('prototype.json'))
const digest = value => createHash('sha256').update(value).digest('hex').slice(0, 20)
const modes = {app:[750,1624], tablet:[800,1280], admin:[1440,900]}
function requireValue(ok, message) {
 if (!ok) throw Error(message)
}
function check(model, root = home) {
 const files = new Set()
 const links = []
 const ids = new Set()
 const text = (s, key) => requireValue(typeof s === 'string' && s.trim(), '缺少 '+key)
 const list = (v, key) => requireValue(Array.isArray(v) && v.length, '缺少 '+key)
 function file(name, ext, local = false) {
  text(name, '文件名')
  const base = name.split(/[?#]/)[0]
  requireValue(!/[:\\%\x00-\x1f]/.test(name) && !base.startsWith('/') && ext.test(base), '仅支持相对文件路径 '+name)
  if (!local) requireValue(name === base && base.startsWith('assets/') && !base.split('/').includes('..'), '素材请放在 assets 下 '+name)
  const full = path.resolve(local ? root : home, base)
  requireValue(fs.existsSync(full) && fs.statSync(full).isFile(), '找不到文件 '+full)
  if (!local) files.add(name)
  return full
 }
 for (const k of ['name','version','overview']) text(model[k], k)
 list(model.scope, '各端变化')
 list(model.highlights, '特色功能')
 for (const pair of [...model.scope,...model.highlights]) {
  requireValue(Array.isArray(pair) && pair.length === 2, '更新摘要需填写名称和说明')
  pair.forEach(t => text(t,'更新摘要'))
 }
 for (const item of model.history || []) {
  text(item.title,'历史版本名')
  file(item.url,/\.html?$/i,true)
 }
 file(model.avatar, /\.(webp|png|jpe?g)$/i)
 list(model.features, '功能')
 const unique = (arr,key) => {
  list(arr,key)
  requireValue(new Set(arr.map(x=>x.name)).size === arr.length,'重名的'+key)
 }
 unique(model.features,'功能')
 let voices = 0
 for (const f of model.features) {
  text(f.name,'功能名称')
  unique(f.scenes,'场景')
  for (const s of f.scenes) {
   text(s.name,'场景名称')
   list(s.steps, s.name+' 的步骤')
   for (const step of s.steps) {
    const id = step.id
    text(id, '步骤 id')
    requireValue(/^[a-z0-9_-]+$/i.test(id) && !ids.has(id),'步骤 id 重复或格式错误 '+id)
    ids.add(id)
    for (const k of ['title','role','entry','instruction','result','script']) text(step[k],id+' '+k)
    requireValue(Object.hasOwn(modes,step.device), id+' 的端应为 app、tablet 或 admin')
    const size = step.size || modes[step.device]
    requireValue(Array.isArray(size) && size.length===2 && size.every(n=>Number.isInteger(n)&&n>0),id+' 画板尺寸错误')
    requireValue(!!step.image !== !!step.page,id+' 需指定一张画板或一个 HTML 页面')
    if (step.image) file(step.image,/\.(webp|png|jpe?g)$/i)
    if (step.page) file(step.page,/\.html?$/i,true)
    if (step.audio) {
     const mp3 = file(step.audio,/\.mp3$/i)
     requireValue(step.voiceKey === digest(step.script+'\n'+digest(fs.readFileSync(mp3))),id+' 讲稿或配音已变化，请复核并更新 voiceKey')
     voices++
    }
    list(step.notes,id+' 的说明')
    for (const n of step.notes) {
     text(n.label, id+' 标题')
     text(n.text, id+' 说明')
     const r = n.rect
     requireValue(Array.isArray(r) && r.length===4 && r.every(Number.isFinite) && r[0]>=0 && r[1]>=0 && r[2]>0 && r[3]>0 && r[0]+r[2]<=100 && r[1]+r[3]<=100,id+' 标注越界 '+n.label)
     if (n.go) links.push([id,n.go])
     if (n.sound) file(n.sound,/\.mp3$/i)
     requireValue(!(n.go && n.sound),id+' 同一区域不能同时播放和跳转')
    }
   }
  }
 }
 for (const [id,target] of links) requireValue(ids.has(target),id+' 跳转目标不存在 '+target)
 return {files,steps:ids.size,voices}
}
function render(out = home, download = false) {
 const data = load()
 const report = check(data)
 const json = JSON.stringify({data,modes,download}).replace(/</g,'\\u003c')
 const html = read('shell.html').replace('/* ZHL_STYLE */',()=>read('style.css')).replace('// ZHL_PLAYER',()=>read('player.js')).replace('/* ZHL_DATA */',()=>json)
 fs.mkdirSync(out,{recursive:true})
 if (path.resolve(out)!==home) {
  fs.mkdirSync(path.join(out,'assets'),{recursive:true})
  for (const f of report.files) fs.copyFileSync(path.join(home,f),path.join(out,f))
 }
 fs.writeFileSync(path.join(out,'index.html'),html)
 return report
}
function start(kind, args) {
 const adapt = kind==='adapt'
 const entry = adapt ? path.resolve(args.shift() || '.') : null
 if (adapt) requireValue(!/[?#]/.test(entry),'入口文件名不能包含 ? 或 #')
 const [dir,title,device='app'] = args
 requireValue(dir,'请指定一个尚不存在的输出目录')
 const dest = path.resolve(dir)
 requireValue(!fs.existsSync(dest),'为保护已有文件，请另选新目录 '+dest)
 const data = JSON.parse(read('starter.json'))
 if (title) data.name = title
 if (adapt) {
  requireValue(Object.hasOwn(modes,device),'设备参数应为 app、tablet 或 admin')
  const page = path.relative(dest,entry).split(path.sep).join('/')
  data.name = title || path.basename(entry,path.extname(entry))
  data.version = '草稿'
  data.updated = ''
  data.overview = '沿用原页面的操作和数据，在统一的走查界面中核对入口和结果。'
  data.scope = [[{app:'安卓',tablet:'平板',admin:'后台'}[device]||'页面','保留原型内部导航和返回路径。']]
  data.highlights = [['原型走查','从原有入口开始，按实际操作补充步骤。']]
  data.history = []
  data.features = [{name:data.name,changed:false,scenes:[{name:'原型入口',steps:[{
   id:'P01',device,role:'使用者',title:'打开'+data.name,page,
   entry:'原型首页',instruction:'在设备中直接操作原页面。',result:'按原页面的路径返回。',
   script:'我们从'+data.name+'的首页开始。接下来可以在画面中直接操作原有功能。',
   notes:[{label:'原型首页',text:'保留原有控件、链接与交互。',rect:[1,1,98,98]}]
  }]}]}]
 }
 const report = check(data,adapt ? dest : home)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.mkdirSync(dest)
 fs.mkdirSync(path.join(dest,'assets'))
 for (const f of ['build.cjs','shell.html','style.css','player.js','README.md','AGENTS.md','starter.json','starter.html','zhl-ui.css',...report.files]) {
  fs.copyFileSync(path.join(home,f),path.join(dest,f))
 }
 fs.writeFileSync(path.join(dest,'prototype.json'),JSON.stringify(data,null,2)+'\n')
 require(path.join(dest,'build.cjs')).render()
 console.log('已生成',path.join(dest,'index.html'))
}
if (require.main===module) {
 const [cmd='build',...args] = process.argv.slice(2)
 try {
  if (['init','adapt'].includes(cmd)) start(cmd,args)
  else if (cmd==='voice') {
   const [id] = args
   const step=load().features.flatMap(f=>f.scenes.flatMap(s=>s.steps)).find(x=>x.id===id)
   requireValue(step?.audio && /^assets\/[^\\/:?#]+\.mp3$/i.test(step.audio),'请先设置该步骤的 assets/文件名.mp3')
   console.log('核对讲稿与实听一致后填写 voiceKey',digest(step.script+'\n'+digest(fs.readFileSync(path.join(home,step.audio)))))
  } else if (['build','check'].includes(cmd)) {
   const r = cmd==='build' ? render() : check(load())
   console.log(r.steps+' 步，'+r.voices+' 段配音，'+(r.steps-r.voices)+' 步使用系统朗读')
  } else throw Error('可用命令 init、adapt、check、build、voice')
 } catch (error) {
  console.error(error.message)
  process.exitCode=1
 }
}
module.exports = {check,render}
