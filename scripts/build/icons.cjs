const {chromium}=require('playwright')
const fs=require('node:fs')
process.chdir(require('../paths.cjs').source)
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage()
    const svg=fs.readFileSync('static/mark.svg','utf8')
    for(const size of [16,32,48,128]){
      await page.setViewportSize({width:size,height:size})
      await page.setContent('<style>body{margin:0;display:grid;place-items:center;width:100vw;height:100vh}svg{width:'+(size===128?108:size)+'px;filter:drop-shadow(0 .4px .4px #331b6880)}</style>'+svg)
      await page.screenshot({omitBackground:true,path:'static/icon'+(size===128?'':size)+'.png'})
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
