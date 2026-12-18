import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
for (const name of fs.readdirSync('src')) {
  const path = 'src/'+name
  if(name.endsWith('.js')) execFileSync(process.execPath,['--check',path])
  if(name.endsWith('.json')) JSON.parse(fs.readFileSync(path))
  if(process.argv.includes('--format') && /\.(css|ts|js|html|json)$/.test(name))
    fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace(/[ \t]+$/gm,'').trimEnd()+'\n')
}
const {build}=await import('vite')
await build({root:'src',base:'./',build:{outDir:'../dist',emptyOutDir:true,
  assetsInlineLimit:0,rolldownOptions:{input:['src/popup.html','src/settings.html','src/worker.ts'],output:{entryFileNames:chunk=>chunk.name==='worker'?'worker.js':'assets/[name].js',chunkFileNames:'assets/[name].js',assetFileNames:'assets/[name][extname]'}}}})
fs.cpSync('static','dist',{recursive:true})
fs.copyFileSync('manifest.template.json','dist/manifest.json')

// Keep the icon sprite in the document to avoid external SVG loads during startup.
const sprite=fs.readFileSync('static/icons.svg','utf8').replace('<svg ', '<svg aria-hidden="true" style="position:absolute;width:0;height:0" ')
for(const page of ['popup','settings']){
  const file='dist/'+page+'.html'
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('<main>',sprite+'<main>'))
}
