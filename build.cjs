const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const switchBar=product=>read('switch.html').replace('ENDPOINT',product)
const versions=JSON.parse(read('versions.json'))
if(new Set(versions.map(v=>v.id)).size!==versions.length) throw Error('重复版本号')
for(const product of ['app','tablet']){
 const {nodes,name,svg}=require("./login-paths.cjs")(product)
 const data={product,loginSteps:nodes,loginName:name,flow:svg,versions,pics:JSON.parse(read(product+'/pictures.json')),screens:{}}
 if(product==='tablet'){
  const boards=JSON.parse(read('app/pictures.json'))
  for(const id of [41,44,45,50,53,54])data.pics['monitor'+id]=boards[id]
 }
 Object.assign(data.pics,JSON.parse(read(product+'/boards17.json')))
 for(const v of versions){
  const revised=v.id==='1.5',frame=revised||v.id==='1.6'
  const css=read('zhl-v1.4.css')+(frame?read('frame/frame.css'):'')+(revised?read('ui17.css'):'')
  const setup=read('setup-v1.4.js').replace('#v1.4','#v'+v.id)
   .replace('// TABLET_LOGIN',()=>product==='tablet'?read('tablet/login.js'):'').replace('FLOW_SVG',()=>svg)
  const code=['/*'+read('vendor/qrcode.LICENSE.txt')+'*/',read('vendor/qrcode.js'),
   read('access-v1.4.js'),read('reference-v1.4.js'),read('health-monitor.js'),
   product==='app'?read('app/monitor.js')+'\n'+read('app/family.js'):'',setup,...(revised?[read('calls17.js'),product==='app'?read('devices17.js'):'']:[])].join('\n')
  const care=read('care-v1.4.html').replace('</style>',()=>css+'</style>')
   .replace('// SETUP_CODE',()=>frame?code+'\n'+read('frame/frame.js').replace('STORY_DATA',()=>read('frame/stories.json').trim()):code)
  const html=read(product+'/v'+v.id+'.html').replace('<!--CARE14-->',()=>care)
  if(!html.includes('ASSETS')||!v[product]?.length)throw Error('检查模板和版本说明')
  data.screens[v.id]=frame?html.replace(/\r\n/g,'\n'):html
 }
 // Keep standalone previews self-contained. Pages uses the same hashed media as the other boards.
 for(const file of fs.readdirSync('frame/media')){
  if(product==='app' && /^(story|notice|describe)/.test(file))continue
  const mime=file.endsWith('.mp3')?'audio/mpeg':'image/jpeg'
  data.pics['frame16/'+file]='data:'+mime+';base64,'+fs.readFileSync('frame/media/'+file,'base64')
 }
 const out=path.join('dist',product)
 fs.mkdirSync(out,{recursive:true})
 const shell=read('shell.html').replace('<!--DOCK-->',()=>read('flow-dock.html')).replace('// FLOW_JS',()=>read('flow.js')).replace('<!--SCAN_GUIDE-->',()=>read('scan-guide.html')).replace('// PAGE_GUIDE',()=>read('page-guide.js')).replace('<div id="mobile">',()=>switchBar(product)+'<div id="mobile">')
 const serialize=value=>JSON.stringify(value).replaceAll('<','\\u003c')
 fs.writeFileSync(path.join(out,'index.html'),shell.replace('DATA_HERE',()=>serialize(data)))
 if(process.argv.includes('--pages')){
  const folder=path.join('docs',product,'assets')
  fs.mkdirSync(folder,{recursive:true})
  function externalize(value){
   if(Array.isArray(value))return value.map(externalize)
   if(typeof value!=='string')return value
   const match=/^data:(?:image|audio)\/([\w+.-]+);base64,(.+)$/.exec(value)
   if(!match)return value
   const buffer=Buffer.from(match[2],'base64')
   const name=createHash('sha256').update(buffer).digest('hex').slice(0,20)+'.'+match[1].replace('mpeg','mp3').replace('jpeg','jpg').replace('svg+xml','svg')
   fs.writeFileSync(path.join(folder,name),buffer)
   return './assets/'+name
  }
  const online={...data,pics:Object.fromEntries(Object.entries(data.pics).map(([key,value])=>[key,externalize(value)]))}
  online.screens={...data.screens}
  for(const v of versions){
   const template=online.screens[v.id]
   const name='screen-'+createHash('sha256').update(template).digest('hex').slice(0,20)+'.html'
   fs.writeFileSync(path.join(folder,name),template)
   online.screens[v.id]='./assets/'+name
  }
  fs.writeFileSync(path.join('docs',product,'index.html'),shell.replace('DATA_HERE',()=>serialize(online)))
 }
}
fs.cpSync('admin','dist/admin',{recursive:true})
for(const file of fs.readdirSync('admin').filter(name=>name.endsWith('.html'))){
 const source=read('admin/'+file).replace('<!-- ADMIN_REGISTRY -->',()=>read('admin-registry.html').replace(/^\uFEFF/,''))
 const anchor=file==='index.html'?'<div class="bar">':'<aside class="sidebar">'
 if(!source.includes(anchor)) throw Error('缺少切换栏容器 '+file)
 fs.writeFileSync('dist/admin/'+file,source.replace(anchor,()=>anchor+switchBar('admin')))
}
fs.copyFileSync("portal.html","dist/index.html")
if(process.argv.includes("--pages")){
 fs.copyFileSync("login-flow.svg","docs/login-flow.svg")
 fs.cpSync("dist/admin","docs/admin",{recursive:true})
 fs.copyFileSync("dist/index.html","docs/index.html")
 fs.writeFileSync("docs/.nojekyll","")
}
