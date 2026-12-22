const path = require('node:path')
const {spawnSync} = require('node:child_process')

function latest(versions) {
 if (!Array.isArray(versions) || !versions.length ||
     !versions.every(v => typeof v === 'string' && /^\d+\.\d+(\.\d+)?$/.test(v))) {
  throw Error('请检查模板正式发布清单，版本格式为主版本.次版本或主版本.次版本.修订号')
 }
 return [...versions].sort((a,b) => b.localeCompare(a,'en',{numeric:true}))[0]
}

if (require.main === module) {
 const version = latest(require('./releases.json'))
 const name = 'ZHL原型模板_V' + version
 console.log(name)
 const args = process.argv.slice(2)
 if (args[0] !== '--version') {
  const cli = path.join(__dirname,name,'build.cjs')
  const result = spawnSync(process.execPath,[cli,...args],{stdio:'inherit'})
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
 }
}
module.exports = latest
