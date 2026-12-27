const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const folder=process.env.VESPAR_QA_DIR||require('../../scripts/paths.cjs').dist
async function check(){
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),'vespar-monitor-'))
  try{
    for(const restart of [false,true]){
      const ctx=await chromium.launchPersistentContext(profile,{
        channel:'chrome',executablePath:process.env.BRAVE,ignoreDefaultArgs:['--disable-extensions'],
        args:[...(restart&&process.env.BRAVE?['--load-extension='+folder]:[]),'--enable-unsafe-extension-debugging','--host-resolver-rules=MAP *.twitch.tv ~NOTFOUND']})
      try{
        console.log('Launched',restart)
        const session=await ctx.browser().newBrowserCDPSession()
        const known='iddpgahhmialbdjcmjjpnjankilhgggh'
        const running=restart&&(process.env.BRAVE||ctx.serviceWorkers().some(w=>w.url().includes(known)))
        const {id}=running?{id:known}:await session.send('Extensions.loadUnpacked',{path:folder})
        console.log(restart?'Reopened profile':'New profile',id)
        const p=await ctx.newPage()
        await p.goto('chrome-extension://'+id+'/settings.html')
        p.setDefaultTimeout(10000)
        await p.waitForSelector('[data-key=interval]')
        if(restart){
          await p.waitForFunction(async()=> (await chrome.alarms.get('monitor'))?.periodInMinutes===2)
          assert.equal(await p.evaluate(async()=> (await chrome.storage.local.get('cache')).cache.name),'Fixture')
          assert.equal(await p.evaluate(()=>chrome.action.getBadgeText({})),'1')
          console.log('Restart restored monitor, badge and cache')
          continue
        }
        await p.evaluate(async()=>{
          const at=Date.now()
          const cache={at,metadataAt:at,profilesAt:at,uid:'7',name:'Fixture',picture:'',channels:[
            {id:5,name:'Five',login:'five',followed:at,game:'',language:'',title:'',picture:'https://static-cdn.jtvnw.net/test.png',stream:{id:'S',start:at,views:12}}]}
          localStorage.setItem('vesper-account-7',JSON.stringify({badge:true,interval:document.querySelector('[data-key=interval]').options[2].value}))
          await chrome.storage.local.set({cache,auth:{uid:'7',checked:at,token:'fixture',client:'fixture'}})
        })
        await p.reload()
        await p.waitForFunction(async()=> (await chrome.alarms.get('monitor'))?.periodInMinutes===2)
        await p.selectOption('[data-key=interval]','Manual')
        await p.waitForFunction(async()=> !await chrome.alarms.get('monitor'))
        await p.selectOption('[data-key=interval]',{index:2})
        await p.waitForFunction(async()=> (await chrome.alarms.get('monitor'))?.periodInMinutes===2)
        const cdp=await ctx.newCDPSession(p)
        let stopped=false
        cdp.on('ServiceWorker.workerVersionUpdated',({versions})=>{
          if(versions.some(v=>v.scriptURL.includes(id)&&v.runningStatus==='stopped'))stopped=true
        })
        await cdp.send('ServiceWorker.enable')
        await ctx.serviceWorkers().find(w=>w.url().includes(id)).evaluate(()=>self.sentinel=true)
        await p.evaluate(async()=>{
          const {cache}=await chrome.storage.local.get('cache')
          cache.at-=3600000
          await chrome.storage.local.set({cache})
          await chrome.alarms.create('monitor',{when:Date.now()+2500,periodInMinutes:2})
        })
        await cdp.send('ServiceWorker.stopAllWorkers')

        await p.waitForFunction(async()=> (await chrome.storage.local.get('failures')).failures===1)
        assert.equal(await p.evaluate(async()=> (await chrome.storage.local.get('cache')).cache.name),'Fixture')
        const sentinel=await ctx.serviceWorkers().find(w=>w.url().includes(id)).evaluate(()=>self.sentinel)
        assert.ok(stopped||!sentinel,'previous worker still active')
        console.log('Stopped worker woke on alarm after simulated sleep and retained offline cache')
        await p.evaluate(()=>chrome.alarms.clear('monitor'))
      }finally{await ctx.close();console.log('Browser closed')}
    }
  }finally{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5})}
}
setTimeout(()=>{console.error('Monitor audit timed out');process.exit(1)},60000).unref()
check().catch(e=>{console.error(e);process.exitCode=1})
