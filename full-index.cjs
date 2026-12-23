// Compile the same routes used by the product. No version-specific copy of the tour.
const makeFlows=require('./flow-model.cjs')
const login=require('./login-paths.cjs')
module.exports=function fullIndex(read,versions,tour){
 const index=[]
 for(const end of ['app','tablet']){
  const {nodes,name}=login(end)
  const {flows}=makeFlows({product:end,loginName:name,loginSteps:nodes})
  const names=new Set([...flows.map(f=>f.name),...tour.groups.map(g=>g.name)])
  for(const version of versions)for(const feature of version.features[end]){
   if(!names.has(feature))throw Error(end+' V'+version.id+' 缺少全量操作路径 '+feature)
  }
  const native=flows.map((f,route)=>({end,route,group:f.group,name:f.name,
   keywords:(f.name==='小林外设设备管理'?'数据同步 智能硬件管理 ':'')+f.nodes.map(n=>n.label).filter(l=>l&&!/^\d+$/.test(l)).join(' ')}))
  // Keep each feature together even when new actions are declared further down.
  for(const group of new Set(['页面浏览',...native.map(f=>f.group)])){
   index.push(...native.filter(f=>f.group===group))
  }
  if(end==='app')for(const group of tour.groups)for(const lane of group.lanes){
   index.push({end:'photo',lane,size:tour.tracks[lane].ids.length,group:group.name,name:tour.sceneNames[lane],keywords:tour.tracks[lane].ids.join(' ')})
  }
 }
 const home=read('admin/index.html')
 const cards=home.matchAll(/<a\b([^>]*\bclass="card"[^>]*)>([\s\S]*?)<\/a>/g)
 for(const [,attributes,info] of cards){
  const href=attributes.match(/\bhref="([^"]+)"/)?.[1]
  const name=info.match(/<h2>([^<]+)<\/h2>/)?.[1]
  if(!href||!name)throw Error('后台功能卡缺少入口或标题 '+attributes)
  const page=read('admin/'+href.split(/[?#]/)[0])
  // Device tabs use data-tab. Content pages repeat the hash nav in each view.
  const parts=new Map()
  if(!/[?#]/.test(href)){
   for(const [,tab,label] of page.matchAll(/<div\b[^>]*data-tab="([^"]+)"[^>]*>([^<]+)<\/div>/g)){
    parts.set(tab,{tab,name:label})
   }
   const menu=page.match(/<div class="tabs">([\s\S]*?)<\/div>/)?.[1]||''
   for(const [,hash,text] of menu.matchAll(/<a\b[^>]*href="(#[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){
    parts.set(hash,{href:href+hash,name:text.replace(/<[^>]+>|[①-⑳]/g,'').trim()})
   }
  }
  const base={end:'admin',group:name,href,keywords:info.replace(/<[^>]+>/g,' ').trim()}
  if(!parts.size)index.push({...base,name})
  for(const part of parts.values())index.push({...base,...part})
 }
 const lanes=index.filter(s=>s.end==='photo').map(s=>s.lane)
 if(new Set(lanes).size!==tour.tracks.length||lanes.length!==tour.tracks.length)throw Error('全量目录的相框场景重复或缺失')
 if(!index.some(s=>s.end==='admin'))throw Error('全量目录缺少后台入口')
 const keys=index.map(s=>s.end==='admin'?[s.href,s.tab].join(':'):s.end+':'+s.name)
 if(new Set(keys).size!==keys.length)throw Error('全量目录中有重复场景')
 return index
}
