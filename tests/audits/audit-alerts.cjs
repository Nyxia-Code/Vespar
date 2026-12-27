const {chromium}=require('playwright')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const assert=require('node:assert/strict')
async function run(){
  // Isolated fixture declares notifications at install so no user prompt is automated.
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'vespar-alerts-'))
  try{
    fs.cpSync(process.env.VESPAR_QA_DIR||require('../../scripts/paths.cjs').dist,folder,{recursive:true})
    const file=path.join(folder,'manifest.json')
    const manifest=JSON.parse(fs.readFileSync(file))
    assert.deepEqual(manifest.optional_permissions,['notifications'])
    manifest.permissions.push(...manifest.optional_permissions)
    delete manifest.optional_permissions
    fs.writeFileSync(file,JSON.stringify(manifest))
    const ctx=await chromium.launchPersistentContext('',{channel:'chrome',executablePath:process.env.BRAVE,
      ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--mute-audio','--host-resolver-rules=MAP *.twitch.tv ~NOTFOUND']})
    try{
      const session=await ctx.browser().newBrowserCDPSession()
      const {id}=await session.send('Extensions.loadUnpacked',{path:folder})
      const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
      const p=await ctx.newPage()
      p.setDefaultTimeout(6000)
      await p.goto('chrome-extension://'+id+'/settings.html#Notifications')
      await p.waitForSelector('[data-key=desktop]')
      assert.equal(await p.isChecked('[data-key=desktop]'),false)
      await worker.evaluate(async()=>{
        const at=Date.now()
        await chrome.storage.local.set({auth:{uid:'7',token:'fixture',client:'fixture',checked:at},
          cache:{uid:'7',at,metadataAt:at,profilesAt:at,name:'Test',channels:[{id:5,login:'five',name:'Five',followed:at,game:'',title:'',language:''}]}})
        self.events=[]
        const create=chrome.notifications.create.bind(chrome.notifications)
        chrome.notifications.create=async(id,options)=>{
          self.events.push(options)
          if(options.title==='Vespar test'){
            try{await create(id,options)}catch(e){self.reason=e.message;throw e}
            await chrome.notifications.clear(id)
          }
          return id
        }
        const original=self.fetch.bind(self)
        self.fetch=async (url,init)=>{
          if(!String(url).startsWith('https://api.twitch.tv/'))return original(url,init)
          const path=new URL(url).pathname
          if(path.endsWith('/users'))return Response.json({data:[{id:'7',display_name:'Test'}]})
          if(path.endsWith('/channels/followed'))return Response.json({data:[{broadcaster_id:'5',broadcaster_name:'Five',broadcaster_login:'five',followed_at:new Date(at).toISOString()}]})
          return Response.json({data:[{id:'S',user_id:'5',viewer_count:52,game_name:'Music',title:'Live test',started_at:new Date(at).toISOString()}]})
        }
      })
      await p.reload()
      await p.check('[data-key=desktop]')
      await p.waitForFunction(async()=> (await chrome.storage.local.get('prefs')).prefs?.rules?.enabled)
      await p.check('[data-key=notifyAll]')
      const selector=p.locator('[data-key=tone]')
      assert.equal(await selector.inputValue(),'Classic chime')
      for(const tone of await selector.locator('option').allTextContents()){
        await selector.selectOption(tone)
        await p.click('[data-act=previewTone]')
        await p.waitForFunction(async name=>(await chrome.storage.local.get('prefs')).prefs.rules.tone===name,tone)
      }
      await p.reload()
      await p.waitForFunction(()=>document.querySelector('[data-key=tone]')?.value==='Radar')
      await p.check('[data-key=sound]')
      await p.waitForFunction(async()=> (await chrome.storage.local.get('prefs')).prefs.rules.volume>0)
      await p.click('[data-act=test]')
      await p.waitForFunction(()=>document.querySelector('output').textContent.length>0)
      const result=await p.textContent('output')
      console.log('Test result',result,await worker.evaluate(()=>[self.reason,self.events]))
      assert.equal(result,'Notification sent')
      for(let i=0;i<2;i++)await p.evaluate(()=>chrome.runtime.sendMessage({action:'refresh'}))
      const events=await worker.evaluate(()=>self.events)
      assert.deepEqual(events.map(e=>e.title),['Vespar test','Five is live'])
      assert.equal(events.every(e=>e.silent),true)
      assert.ok(await worker.evaluate(()=>chrome.offscreen.hasDocument()))
      console.log('Native test API, offscreen chime and deduplicated mock transition passed')
    }finally{await ctx.close()}
  }finally{fs.rmSync(folder,{recursive:true,force:true,maxRetries:5})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
