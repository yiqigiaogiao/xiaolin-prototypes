// A published clip must match the reviewed script and recording. File existence
// alone cannot detect an old MP3 left behind after a caption edit.
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const file=name=>path.join(__dirname,name)
const digest=value=>createHash('sha256').update(value).digest('hex').slice(0,20)
const manifest=file('voice/index.json')

function check(tour,lines,sync=false){
 const {tracks,groups,sceneNames,branches,variants}=tour
 const lanes=groups.flatMap(g=>g.lanes)
 const clips=tracks.flatMap(t=>t.clips)
 if(lanes.length!==tracks.length||new Set(lanes).size!==tracks.length||
    lanes.some(i=>!tracks[i]||!sceneNames[i]||!tracks[i].ids.length)){
  throw Error('阿程讲解目录存在重复或遗漏的场景')
 }
 for(const parent of Object.keys(branches)){
  if(!clips.includes(parent))throw Error('阿程选讲分支缺少入口 '+parent)
 }
 const keys=[...new Set([...clips,...Object.values(branches).flat(),...Object.values(variants)])].sort()
 const previous=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest,'utf8')):{}
 const next={},errors=[]
 for(const key of keys){
  if(!/^[A-Za-z0-9-]+$/.test(key)||typeof lines[key]!=='string'||!lines[key].trim()){
   errors.push(key+' 缺少讲稿')
   continue
  }
  const mp3=file('voice/'+key+'.mp3')
  if(!fs.existsSync(mp3)||fs.statSync(mp3).size===0){
   errors.push(key+' 缺少配音')
   continue
  }
  const text=digest(lines[key]),audio=digest(fs.readFileSync(mp3))
  const old=previous[key]
  if(old?.text!==text&&old?.audio===audio)errors.push(key+' 讲稿已变，需重制配音')
  else if(!sync&&(old?.text!==text||old?.audio!==audio))errors.push(key+' 需核对录音并同步索引')
  next[key]={text,audio}
 }
 for(const key of Object.keys(lines))if(!keys.includes(key))errors.push(key+' 讲稿没有对应步骤或分支')
 if(!sync)for(const key of Object.keys(previous))if(!keys.includes(key))errors.push(key+' 需移除旧索引')
 if(errors.length)throw Error('阿程讲解未同步\n'+errors.join('\n'))
 if(sync)fs.writeFileSync(manifest,JSON.stringify(next,null,1)+'\n')
 return keys
}
module.exports=check
if(require.main===module){
 const tour=require('./tour.cjs')
 const keys=check(tour,require('./presenter.json'),process.argv.includes('--sync'))
 console.log('阿程讲解已核对',tour.groups.length,'个功能，',tour.tracks.length,'个场景，',keys.length,'段配音')
}
