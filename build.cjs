const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const pointShell=require('./points-shell.cjs')
fs.writeFileSync('admin/points.html',pointShell.render(read('admin/device-manage.html')))
const familyDir='frame/family/'
const familyTemplates=Object.fromEntries(fs.readdirSync(familyDir).filter(name=>name.endsWith('.html')).map(name=>{
 const markup=read(familyDir+name).replace(/\s*\r?\n\s*/g,'')
 return [name.slice(0,-5),markup]
}))
const familyViews=read(familyDir+'views.js').replace('FAMILY_TEMPLATES',()=>JSON.stringify(familyTemplates).replaceAll('<','\\u003c'))
 .replace('FAMILY_STYLE',()=>JSON.stringify(read(familyDir+'views.css')))
const basicStyle=read('frame/basic.css'),basicPages=read('frame/basic.js')
const tour=require('./frame/tour.cjs')
const diagrams=require('./frame/diagram-model.cjs')
require('./frame/check-diagrams.cjs')(diagrams,tour)
const presenterLines=read('frame/presenter.json').trim()
const voiceKeys=require('./frame/voice-check.cjs')(tour,JSON.parse(presenterLines))
// V1.8 embeds the family frame as it shipped with the notification center (4e451c7).
// Its tablet template is shared with V1.6, but its frame UI and handlers are independent.
function frameBundle(root){
 const join=names=>names.map(name=>read(root+name)).join('\n')
 return {style:join(['photo-tabs.css','standby.css']),views:join(['photo-talk.js','photo-tabs.js','album.js','standby.js'])}
}
const familyFrame=frameBundle('frame/'),noticeFrame=frameBundle('frame/v1.8/')
const {style:photoStyle,views:photoViews}=familyFrame

const releases=JSON.parse(read('versions.json'))
const fullIndex=require('./full-index.cjs')(read,releases,tour)
const fullWalk=read('full-walk.js').replace('FULL_INDEX',()=>JSON.stringify(fullIndex).replaceAll('<','\\u003c'))
const switchBar=product=>read('switch.html').replace('ENDPOINT',product)
 .replace('// FULL_WALK',()=>fullWalk).replace('/* FULL_STYLE */',()=>read('full-walk.css'))
if(new Set(releases.map(v=>v.id)).size!==releases.length) throw Error('重复版本号')
for(const product of ['app','tablet']){
 const versions=releases
 const {nodes,name,svg}=require("./login-paths.cjs")(product)
 const data={product,loginSteps:nodes,loginName:name,flow:svg,versions,pics:JSON.parse(read(product+'/pictures.json')),screens:{}}
 if(product==='tablet'){
  const boards=JSON.parse(read('app/pictures.json'))
  data.pics.healthDevices=boards[55]
  for(const id of [41,44,45,50,53,54])data.pics['monitor'+id]=boards[id]
 }
 Object.assign(data.pics,JSON.parse(read(product+'/boards17.json')))
 for(const [key,img] of Object.entries(require('./watch-art.json')))data.pics['watch'+key]='data:image/webp;base64,'+img
 for(const release of versions){
  if(product==='app'&&release.id==='1.8'){
   data.screens[release.id]='<!doctype html><html lang="zh"><meta charset="utf-8"><main style="font:18px system-ui;color:#607590;display:grid;place-content:center;height:95vh">无内容</main></html>'
   continue
  }
  const notice=['1.8','1.9','2.0'].includes(release.id)
  const v=notice?{...release,id:'1.6'}:release
  const revised=v.id==='1.5',frame=revised||v.id==='1.6'
  // Preserve the original frame embedded in the V1.5 call and health screens.
  const frameRoot=revised?'frame/v1.5/':notice?'frame/v1.8/':'frame/'
  const bundle=notice?noticeFrame:familyFrame
  const photoTabs=product==='tablet'&&v.id==='1.6'
  const css=(['1.7','1.6'].includes(v.id)?read('report.css'):'')+read('zhl-v1.4.css')+(['1.4','1.6','1.7'].includes(v.id)?read('watch.css'):'')+(frame?read(frameRoot+'frame.css'):'')+(photoTabs?bundle.style:'')+(revised?read('ui17.css'):'')+(v.id==='1.6'&&product==='app'?basicStyle:'')
  let setup=read('setup-v1.4.js').replace('#v1.4','#v'+release.id)
   .replace('// TABLET_LOGIN',()=>product==='tablet'?read('tablet/login.js'):'').replace('FLOW_SVG',()=>svg)
  // Run the default V1.6 setup before the shell opens its deep link. A later
  // window load must not reset a full tour's selected screen to onboarding.
  if(['1.6','1.7'].includes(v.id)||(v.id==='1.4'&&product==='app'))setup=setup.replace("window.addEventListener('load',","document.addEventListener('DOMContentLoaded',")
  const code=['/*'+read('vendor/qrcode.LICENSE.txt')+'*/',read('vendor/qrcode.js'),
   read('access-v1.4.js'),read('reference-v1.4.js'),read('health-monitor.js'),
   product==='app'?read('app/monitor.js')+'\n'+read('app/family.js'):'',['1.4','1.6','1.7'].includes(v.id)?read('watch.js'):'',product==='tablet'?read('bluetooth.js'):'',setup,...(['1.6','1.7'].includes(v.id)?[read('report.js')]:[]),...(revised?[read('walk-device15.js'),read('calls17.js')
    .replace('function renderCall17(x){','function renderCall17(x){if(window.walk15.active)call15=x;')
    .replace('}else callTimer=setTimeout','}else if(!window.walk15.active||window.walk15.free)callTimer=setTimeout'),product==='app'?read('devices17.js'):'']:[])].join('\n')
  // Combine the latest interactive modules without changing archived release behavior.
  const combined=v.id==='1.6'?[
   notice?'{':'if(new URLSearchParams(parent.location.search).get("full")==="1"){',
   'const skin=document.createElement("style");skin.textContent='+JSON.stringify(read('ui17.css'))+';document.head.append(skin)',
   read('calls17.js'),product==='app'?read('devices17.js')+'\nmonitor=liveMonitor17':'','}'
  ].join('\n'):''
  const care=read('care-v1.4.html').replace('</style>',()=>css+'</style>')
   .replace('function save(){',revised?'function save(){if(window.walk15?.active&&!window.walk15.bindingClick)return;':'function save(){')
   .replace('// SETUP_CODE',()=>frame?code+'\n'+combined+'\n'+(photoTabs?bundle.views+'\n':'')+read(frameRoot+'frame.js').replace(' // LIVE_ALBUM',()=>photoTabs?read(frameRoot+'live-album.js'):'').replace('STORY_DATA',()=>read(frameRoot+'stories.json').trim()):code)
  let html=read(product+'/v'+(v.id==='1.7'?'1.4':v.id)+'.html').replace('<!--CARE14-->',()=>photoTabs&&!notice?care.replace('// FAMILY_LIVE',()=>read(familyDir+'live.js')):care)
  if(product==='app')html=html.replace('</style>',()=>read('app/peripherals.css')+'</style>')
  if(!html.includes('ASSETS')||!v[product]?.length)throw Error('检查模板和版本说明')
  if(photoTabs){
   const api=notice?'open,mount,stop,familyPlanExample':'open,mount,stop'
   const notifyWhen=notice?'screen':'screen&&!parent.inFamilyFrameTour()'
   html=html.replace(/\r\n/g,'\n').replace('</style>',()=>read('notifications.css')+'</style>')
    .replace('return {'+api+'}', 'return {'+api+',standby,latestShare:()=>liveInbox().rows[0]?.item,openShare:id=>detail(id,0,()=>open())}')
    .replace('function mount(n,b){\n parent.explainPage(n)',()=>read('notifications.js')+'\nfunction mount(n,b){\n parent.explainPage(n)\n if([73,74,273].includes(n))notificationHome(b)')
    .replace('if(item?.images[index]==null)index=0','if('+notifyWhen+')notificationStandby(screen);if(item?.images[index]==null)index=0')
  }
  if(release.id==='1.9'||release.id==='1.6'){
   if(product==='app'&&release.id==='1.9')html=html.replace('if(basicPage)parent.mountBasicPages(',()=>basicPages+'\nif(basicPage)mountBasicPages(')
   const gate=release.id==='1.9'?'true':'parent.fullModeEnabled?.()'
   const guardCode=['guard-rules.js','guard-popup.js',product==='tablet'?'guard-settings.js':'guard-inbox.js'].map(read).join('\n')+'\n'+read('guard19.js').replace('// DELIVERY',()=>read('guard-delivery.js'))
   html=html.replace('</style>',()=>read('guard19.css')+read('guard-popup.css')+read(product==='tablet'?'guard-settings.css':'guard-inbox.css')+'</style>')
    .replace('return {boardImage,careSwitch',()=> 'if('+gate+'){\n'+guardCode+'\n}\nreturn {boardImage,careSwitch')
    .replace('if(!noticeHomeVisible())return\n  noticeReset()', 'if(!noticeHomeVisible()||window.guard19?.previewing())return\n  noticeReset()')
    .replace('function back(){if(Care.back())','function back(){if(window.guard19?.back()||Care.back())')
    .replace('PhotoFrame.mount(n,b)','PhotoFrame.mount(n,b);window.guard19?.mount(n)')
    .replace("!root.querySelector('#care,.artboard,#frame16')","!root.querySelector('#care,.artboard,#frame16,.g19Overlay')")
    .replace('if(!connected)syncMeasurement(p,s)','if(!connected)syncMeasurement(p,s);window.guard19?.link(p,s,!connected)')
    .replace("main.append(photo,text,'›')","main.append(photo,text)")
    .replace('card.append(main,actions)',"card.append(main);if(!window.guard19?.entry(card,p,s))main.append('›');card.append(actions)")
    .replace("const dates=block('nav','watchDates')","if(!pad)window.guard19?.entry(el,p,s);const dates=block('nav','watchDates')")
  }
  if(['1.6','2.0'].includes(release.id)){
   if(product==='app'&&release.id==='2.0')html=html.replace('if(basicPage)parent.mountBasicPages(',()=>basicPages+'\nif(basicPage)mountBasicPages(')
   const pointsCode=['admin/points-core.js','admin/points-client.js','points-bridge.js'].map(read).join('\n')
   const enabled=release.id==='2.0'?'true':'parent.fullModeEnabled?.()'
   html=html.replace('</style>',()=>read('admin/points.css')+'</style>')
    .replace('return {boardImage,careSwitch',()=> 'if('+enabled+'){\n'+pointsCode+'\n}\nreturn {boardImage,careSwitch')
    .replace('PhotoFrame.mount(n,b)','PhotoFrame.mount(n,b);window.points?.mount(n)')
    .replace('function back(){','function back(){if(window.points?.back())return;')
    .replace('D.demoInstalled=true;save();scanRobot()','window.points?.login();D.demoInstalled=true;save();scanRobot()')
  }
  data.screens[release.id]=frame||['1.4','1.7'].includes(v.id)?html.replace(/\r\n/g,'\n').replace(/\n{2,}$/, '\n'):html
 }
 // Keep standalone previews self-contained. Pages uses the same hashed media as the other boards.
 for(const file of fs.readdirSync('frame/media')){
  if(product==='app' && /^(story|notice|describe)/.test(file))continue
  const mime=file.endsWith('.mp3')?'audio/mpeg':'image/jpeg'
  data.pics['frame16/'+file]='data:'+mime+';base64,'+fs.readFileSync('frame/media/'+file,'base64')
 }
 // Keep the walkthrough out of the device iframe. Pages shares one set of boards.
 const guide={}
 for(const file of fs.readdirSync('frame/guide').filter(f=>f.endsWith('.webp'))){
  // Preserve the source art for legacy links without shipping retired story screens.
  if(/^(A13|T1[5-8]|T03|T22|T23|T32|T33|T38|T39|T40|T41|T43|T44)\.webp$/.test(file))continue
  guide[file.slice(0,-5)]='data:image/webp;base64,'+fs.readFileSync('frame/guide/'+file,'base64')
 }
 // Package only scripted clips, and fail the build if a step has no recording.
 for(const key of voiceKeys){
  const file=key+'.mp3'
  guide['presenter-'+file]='data:audio/mpeg;base64,'+fs.readFileSync('frame/voice/'+file,'base64')
 }
 const appPics=product==='app'?data.pics:JSON.parse(read('app/pictures.json'))
 const tabletPics=product==='tablet'?data.pics:JSON.parse(read('tablet/pictures.json'))
 guide.home1=appPics[10]
 guide.home2=appPics[11]
 guide.AM=appPics[77]
 guide.wardFace2=appPics.wardFace2
 guide.TH=tabletPics.family68[1]
 for(const key of ['TF','T03'])guide[key]='data:image/png;base64,'+fs.readFileSync('frame/guide/'+key+'.png','base64')
 for(const file of fs.readdirSync(familyDir+'art')){
  const type=file.endsWith('.svg')?'svg+xml':'png'
  guide['family/'+file]='data:image/'+type+';base64,'+fs.readFileSync(familyDir+'art/'+file,'base64')
 }
 guide.TP=tabletPics[167][1]
 for(const file of fs.readdirSync('frame/media').filter(f=>f.endsWith('.mp3'))){
  if(!data.pics['frame16/'+file])guide[file]='data:audio/mpeg;base64,'+fs.readFileSync('frame/media/'+file,'base64')
 }
 data.guide=guide
 const out=path.join('dist',product)
 fs.mkdirSync(out,{recursive:true})
 const serialize=value=>JSON.stringify(value).replaceAll('<','\\u003c')
 const guideCode=basicPages+'\n'+photoViews+'\n'+read('frame/guide.js').replace('TOUR_DATA',()=>serialize(tour)).replace('// SCENES',()=>read('frame/scenes.js')+'\n'+read('frame/paths.js')+'\n'+read('frame/care.js')).replace('NARRATION_DATA',()=>read('frame/stories.json'))
  .replace('// FAMILY_GUIDE',()=>read(familyDir+'walk.js'))
  .replace('// DEMO_SAMPLES',()=>read('frame/samples.js'))
  .replace('// PRESENTER',()=>read('frame/presenter.js').replace('PRESENTER_LINES',()=>presenterLines))
  .replace('// FLOW_DIAGRAMS',()=>read('frame/diagrams.js').replace('DIAGRAM_DATA',()=>serialize(diagrams)))
 const shell=read('shell.html')
  .replace('<script type="text/x-prototype">','<script>')
  .replace('/* GUIDE_STYLE */',()=>basicStyle+'\n'+read('frame/guide.css')+'\n'+read('frame/presenter.css')+'\n'+read('frame/diagrams.css')+'\n'+read('frame/care.css')+'\n'+photoStyle+read('history.css'))
  .replace('// FRAME_GUIDE',()=>read('walk15.js')+'\n'+read('history.js').replace('// WALK_CONTROLS',()=>read('walk-controls15.js'))+'\n'+read('frame/markers.js')+'\n'+guideCode)
  .replace('// FAMILY_VIEWS',()=>familyViews)
  .replace('<!--DOCK-->',()=>read('flow-dock.html').replaceAll('.walking',':is(.walking,.archive,.fullTour)')).replace('// FLOW_JS',()=>require('./flow-model.cjs').toString()+'\n'+read('flow.js')).replace('<!--SCAN_GUIDE-->',()=>read('scan-guide.html')).replace('// PAGE_GUIDE',()=>read('page-guide.js')).replace('<!--CLIENT_SWITCH-->',()=>switchBar(product))
 fs.writeFileSync(path.join(out,'index.html'),shell.replace('DATA_HERE',()=>serialize(data)))
 if(process.argv.includes('--pages')){
  const folder=path.join('docs',product,'assets')
  fs.mkdirSync(folder,{recursive:true})
  // Web-only derivatives are keyed by source digest; changed art falls back to its original.
  function webImage(buffer){
   const key=createHash('sha256').update(buffer).digest('hex').slice(0,20)
   const file=path.join('web-images',key+'.webp')
   return fs.existsSync(file)?fs.readFileSync(file):buffer
  }
  function externalize(value){
   if(Array.isArray(value))return value.map(externalize)
   if(typeof value!=='string')return value
   const match=/^data:(?:image|audio)\/([\w+.-]+);base64,(.+)$/.exec(value)
   if(!match)return value
   const buffer=webImage(Buffer.from(match[2],'base64'))
   const name=createHash('sha256').update(buffer).digest('hex').slice(0,20)+'.'+match[1].replace('mpeg','mp3').replace('jpeg','jpg').replace('svg+xml','svg')
   fs.writeFileSync(path.join(folder,name),buffer)
   return './assets/'+name
  }
  const online={...data,pics:Object.fromEntries(Object.entries(data.pics).map(([key,value])=>[key,externalize(value)]))}
  const shared=path.join('docs','frame')
  fs.mkdirSync(shared,{recursive:true})
  online.guide={}
  for(const [key,value] of Object.entries(guide)){
   const content=webImage(Buffer.from(value.split(',')[1],'base64'))
   const suffix=value.startsWith('data:audio')?'mp3':value.split(';')[0].split('/')[1].replace('jpeg','jpg').replace('svg+xml','svg')
   const name=createHash('sha256').update(content).digest('hex').slice(0,20)+'.'+suffix
   fs.writeFileSync(path.join(shared,name),content)
   online.guide[key]='../frame/'+name
  }
  // Share one immutable walkthrough between App and tablet. Keep offline HTML standalone.
  const guideScript=familyViews+'\n'+guideCode.replace('const frameGuide=','frameGuide=')+'\n'
  const file='walk-'+createHash('sha256').update(guideScript).digest('hex').slice(0,20)+'.js'
  fs.writeFileSync(path.join(shared,file),guideScript)
  online.walk='../frame/'+file
  const webShell=shell.replace(guideCode,'let frameGuide={active:()=>false,leave(){}}').replace(familyViews,'')
  online.screens={...data.screens}
  for(const v of versions){
   const template=online.screens[v.id]
   const name='screen-'+createHash('sha256').update(template).digest('hex').slice(0,20)+'.html'
   fs.writeFileSync(path.join(folder,name),template)
   online.screens[v.id]='./assets/'+name
  }
  // Start the selected release while the browser is still streaming the shell.
  // Use one URL for art shared between the device and the guided preview.
  if(product==='app'){
   online.guide.home1=online.pics[10]
   online.guide.home2=online.pics[11]
  }
  const home=product==='app'?online.pics[10]:online.pics.family67[1]
  const early=`<script>
  (()=>{
   const q=new URLSearchParams(location.search)
   if(q.has('careRelay'))return
   const screens=${serialize(online.screens)},latest=${serialize(versions[0].id)}
   const full=q.get('full')==='1',id=full?latest:location.hash.split('/')[0].slice(2)
   const preload=(href,as,priority)=>{
    const link=document.createElement('link')
    link.rel='preload';link.as=as;link.href=href;link.fetchPriority=priority
    if(as==='fetch')link.crossOrigin='anonymous'
    document.head.append(link)
   }
   const version=full?'1.6':Object.hasOwn(screens,id)?id:latest
   if(version==='1.6')preload(${serialize(online.walk)},'script','high')
   preload(screens[version],'fetch','high')
   // Only predict the health art for the default route. Deep links may open a report.
   const images=new Set()
   if(version!=='1.7')images.add(${serialize(home)})
   else if(!location.hash.includes('/'))images.add(${serialize(product==='app'?online.pics.watch0:online.pics.healthDevices)})
   if(!full&&version==='1.6'&&!location.hash.includes('/')){
    images.add(${serialize(online.guide.home1)})
    images.add(${serialize(online.guide.home2)})
    images.add(${serialize(online.guide.A02)})
   }
   for(const img of images)preload(img,'image',version==='1.7'||img===${serialize(online.guide.home1)}||full?'high':'auto')
   preload(${serialize(online.guide.presenter)},'image','low')
  })()
  </script>`
  fs.writeFileSync(path.join('docs',product,'index.html'),webShell.replace('<title>',()=>early+'<title>').replace('DATA_HERE',()=>serialize(online)))
 }
}
fs.cpSync('admin','dist/admin',{recursive:true})
for(const file of fs.readdirSync('admin').filter(name=>name.endsWith('.html'))){
 const source=read('admin/'+file).replace('<!-- ADMIN_REGISTRY -->',()=>read('admin-registry.html').replace(/^\uFEFF/,''))
 const anchor=file==='index.html'?'<div class="bar">':'<aside class="sidebar">'
 if(!source.includes(anchor)) throw Error('缺少切换栏容器 '+file)
 fs.writeFileSync('dist/admin/'+file,pointShell.addMenu(source).replace(anchor,()=>anchor+switchBar('admin')))
}
fs.copyFileSync("portal.html","dist/index.html")
if(process.argv.includes("--pages")){
 fs.copyFileSync("login-flow.svg","docs/login-flow.svg")
 fs.cpSync("dist/admin","docs/admin",{recursive:true})
 fs.copyFileSync("dist/index.html","docs/index.html")
 fs.writeFileSync("docs/.nojekyll","")
}

// Keep the reusable template separate from the product release registry.
const template=require('./templates/ZHL原型模板_V1.0/build.cjs')
template.render(path.resolve('dist/zhl-v1'))
if(process.argv.includes('--pages'))template.render(path.resolve('docs/zhl-v1'),true)
