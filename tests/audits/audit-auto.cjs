const {chromium}=require('playwright')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
  // Isolated fixture declares Twitch host access at install so no user prompt is automated.
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'vespar-auto-'))
  try{
    fs.cpSync(process.env.VESPAR_QA_DIR||require('../../scripts/paths.cjs').dist,folder,{recursive:true})
    const file=path.join(folder,'manifest.json')
    const manifest=JSON.parse(fs.readFileSync(file))
    assert.equal(manifest.optional_host_permissions.length,4)
    manifest.host_permissions.push(...manifest.optional_host_permissions)
    delete manifest.optional_host_permissions
    fs.writeFileSync(file,JSON.stringify(manifest))
    const ctx=await chromium.launchPersistentContext('',{channel:'chrome',executablePath:process.env.BRAVE,
      ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--mute-audio','--host-resolver-rules=MAP *.twitch.tv ~NOTFOUND']})
    try{
      const session=await ctx.browser().newBrowserCDPSession()
      const {id}=await session.send('Extensions.loadUnpacked',{path:folder})
      const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
      const p=await ctx.newPage()
      p.setDefaultTimeout(6000)
      await p.goto('chrome-extension://'+id+'/settings.html#Auto-open')
      await p.waitForSelector('[data-key=autoEnabled]')
      assert.equal(await p.isChecked('[data-key=autoEnabled]'),false)
      await worker.evaluate(async()=>{
        const at=Date.now()
        await chrome.storage.local.set({auth:{uid:'7',token:'fixture',client:'fixture',checked:at},
          cache:{uid:'7',at,metadataAt:at,profilesAt:at,name:'Test',channels:[]}})

        self.live=[]
        const original=self.fetch.bind(self)
        self.fetch=async(url,init)=>{
          if(!String(url).startsWith('https://api.twitch.tv/'))return original(url,init)
          const route=new URL(url).pathname
          if(route.endsWith('/users'))return Response.json({data:[{id:'7',display_name:'Test'}]})
          if(route.endsWith('/channels/followed'))return Response.json({data:[1,2,3,4].map(i=>({
            broadcaster_id:String(i),broadcaster_login:'fixture'+i,broadcaster_name:'Fixture'+i,followed_at:new Date(at).toISOString()}))})
          return Response.json({data:self.live.map(([i,key])=>({id:key,user_id:String(i),viewer_count:12,started_at:new Date(at).toISOString()}))})
        }
      })
      await ctx.route('https://www.twitch.tv/**',r=>r.fulfill({contentType:'text/html',body:'<title>Offline fixture</title>'}))
      const until=async predicate=>{
        for(let i=0;i<100;i++){
          if(await p.evaluate(predicate))return
          await new Promise(resolve=>setTimeout(resolve,60))
        }
        throw Error('Timed out: '+predicate)
      }
      const refresh=async live=>{
        await worker.evaluate(list=>self.live=list,live)
        const view=await p.evaluate(()=>chrome.runtime.sendMessage({action:'refresh'}))
        assert.equal(view.status,'')
      }
      await refresh([])
      await p.reload()
      await p.check('[data-key=autoEnabled]')
      await until(async()=> (await chrome.storage.local.get('prefs')).prefs?.auto?.enabled)
      assert.equal(await p.isChecked('[data-key=autoBackground]'),true)
      assert.equal(await p.inputValue('[data-key=limit]'),'3')
      await p.fill('[data-key=limit]','2')
      await p.press('[data-key=limit]','Tab')
      await p.click('[data-act=channels]')
      for(const i of [1,2,3,4])await p.click('[data-act="auto:'+i+'"]')
      await until(async()=> (await chrome.storage.local.get('prefs')).prefs.auto.ids.length===4)
      const tabs=()=>worker.evaluate(async()=> (await chrome.tabs.query({})).filter(t=>t.url?.startsWith('https://www.twitch.tv/')).map(t=>({id:t.id,name:t.url.split('/').pop(),active:t.active})))
      await worker.evaluate(()=>chrome.windows.create({url:'https://www.twitch.tv/fixture1',focused:false}))
      await until(async()=> (await chrome.tabs.query({})).some(t=>t.url?.endsWith('/fixture1')))
      assert.equal((await tabs()).length,1)
      const live=[[1,'A'],[2,'B'],[3,'C'],[4,'D']]
      await refresh(live)
      await until(async()=> (await chrome.tabs.query({})).some(t=>t.url?.endsWith('/fixture3')))
      const first=await tabs()
      assert.deepEqual(first.map(t=>t.name).sort(),['fixture1','fixture2','fixture3'])
      assert.equal(first.find(t=>t.name==='fixture2').active,false)
      await worker.evaluate(id=>chrome.tabs.remove(id),first.find(t=>t.name==='fixture2').id)
      await refresh(live)
      await refresh([])
      await refresh(live)
      assert.deepEqual((await tabs()).map(t=>t.name).sort(),['fixture1','fixture3'])
      await p.click('[data-act="page:Auto-open"]')
      await p.uncheck('[data-key=autoBackground]')
      await until(async()=> !(await chrome.storage.local.get('prefs')).prefs.auto.background)
      await refresh([[2,'NEW']])
      await until(async()=> (await chrome.tabs.query({})).some(t=>t.url?.endsWith('/fixture2')&&t.active))
      assert.equal((await tabs()).length,3)
      await p.check('[data-key=autoBackground]')
      await until(async()=> (await chrome.storage.local.get('prefs')).prefs.auto.background)
      await p.uncheck('[data-key=autoEnabled]')
      await until(async()=> !(await chrome.storage.local.get('prefs')).prefs.auto.enabled)
      await refresh([[4,'DISABLED']])
      assert.equal((await tabs()).length,3)
      console.log('Cross-window duplicate protection, tab cap, close, reconnect and new foreground broadcast passed')
    }finally{await ctx.close()}
  }finally{fs.rmSync(folder,{recursive:true,force:true,maxRetries:5})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
