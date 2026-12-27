const github = process.argv.includes('--github')
import paths from '../paths.cjs'
import {createPublicKey,createHash} from 'node:crypto'
process.chdir(paths.source)
const store=process.argv.includes('--store')
if(store&&github)throw Error('Choose one package target')
const output = store ? paths.store : github ? paths.github : paths.dist
function publicKey(){
  const key = fs.readFileSync('scripts/build/github-public-key.txt','utf8').trim()
  const der = Buffer.from(key,'base64')
  const pub = createPublicKey({key:der,format:'der',type:'spki'})
  const id = createHash('sha256').update(der).digest('hex').slice(0,32)
    .replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)))
  if(pub.asymmetricKeyType !== 'rsa' || pub.export({format:'der',type:'spki'}).toString('base64') !== key ||
     id !== 'iddpgahhmialbdjcmjjpnjankilhgggh') throw Error('Unexpected GitHub public key')
  return key
}
const key = (!store && (github || paths.managed)) && publicKey()
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
for (const name of fs.readdirSync('src')) {
  const path = 'src/'+name
  if(name.endsWith('.js')) execFileSync(process.execPath,['--check',path])
  if(name.endsWith('.json')) JSON.parse(fs.readFileSync(path))
  if(process.argv.includes('--format') && /\.(css|ts|js|html|json)$/.test(name))
    fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace(/[ \t]+$/gm,'').trimEnd()+'\n')
}
const {build}=await import('rolldown')
fs.mkdirSync(output,{recursive:true})
for(const item of fs.readdirSync(output))fs.rmSync(output+'/'+item,{recursive:true})
await build({input:{app:'src/app.ts',worker:'src/worker.ts'},platform:'browser',
  output:{dir:output,format:'esm',minify:true,entryFileNames:chunk=>chunk.name==='worker'?'worker.js':'assets/app.js',chunkFileNames:'assets/monitor.js'}})
fs.copyFileSync('src/style.css',output+'/assets/app.css')
fs.cpSync('static',output,{recursive:true})
fs.copyFileSync('LICENSE',output+'/LICENSE.txt')
fs.copyFileSync('PRIVACY.md',output+'/privacy.txt')
fs.copyFileSync('manifest.template.json',output+'/manifest.json')

// Keep the icon sprite in the document to avoid external SVG loads during startup.
const sprite=fs.readFileSync('static/icons.svg','utf8').replace('<svg ', '<svg aria-hidden="true" style="position:absolute;width:0;height:0" ')
for(const page of ['popup','settings']){
  const file=output+'/'+page+'.html'
  fs.writeFileSync(file,fs.readFileSync('src/'+page+'.html','utf8').replace('style.css','assets/app.css').replace('app.ts','assets/app.js').replace('<main>',sprite+'<main>'))
}

if (key) {
  const path = output + '/manifest.json'
  const manifest = JSON.parse(fs.readFileSync(path))
  manifest.key = key
  fs.writeFileSync(path, JSON.stringify(manifest,null,2)+'\n')
}
