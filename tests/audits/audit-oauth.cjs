const buildPaths=require('../../scripts/paths.cjs')
const defaultFolders=buildPaths.managed?[buildPaths.dist,buildPaths.github]:[buildPaths.github]
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
async function check(folder, executablePath){
  const ctx=await chromium.launchPersistentContext('',{channel:'chrome',executablePath,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']})
  try {
    const session=await ctx.browser().newBrowserCDPSession()
    const {id}=await session.send('Extensions.loadUnpacked',{path:path.resolve(folder)})
    const manifest=JSON.parse(require('node:fs').readFileSync(path.join(folder,'manifest.json'),'utf8'))
    if(manifest.key)assert.equal(id,'iddpgahhmialbdjcmjjpnjankilhgggh')
    else assert.match(id,/^[a-p]{32}$/)
    const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker')
    const page=await ctx.newPage()
    await page.goto('chrome-extension://'+id+'/settings.html#Twitch%20Account')
    await worker.evaluate(()=>{
      chrome.identity.launchWebAuthFlow=async ({url})=>{
        const q=new URL(url).searchParams
        self.params=Object.fromEntries(q)
        return q.get('redirect_uri')+'?code=test&state='+q.get('state')
      }
      self.fetch=async (url,init)=>{
        if(self.failAt&&String(url).endsWith('/'+self.failAt))return new Response(null,{status:self.failAt==='token'?400:401})
        if(String(url).endsWith('/token')){
          self.exchange=Object.fromEntries(init.body)
          return Response.json({access_token:'test',refresh_token:'mock'})
        }
        if(String(url).endsWith('/validate'))return Response.json({client_id:self.params.client_id,user_id:'1',scopes:['user:read:follows']})
        return Response.json({data:[],pagination:{}})
      }
    })
    for(const failure of ['token','validate']){
      await worker.evaluate(f=>{self.failAt=f},failure)
      await page.evaluate(()=>document.querySelector('.panel [role=alert]')?.remove())
      await page.click('[data-act="signin"]')
      await page.locator('.panel [role="alert"]').filter({hasText:'Sign-in failed'}).waitFor({timeout:4000})
      await page.waitForFunction(()=>!document.querySelector('main[aria-busy]'))
      await page.reload()
    }
    await worker.evaluate(()=>{self.failAt=null})
    const result=await page.evaluate(()=>chrome.runtime.sendMessage({action:'connect'}))
    const [q,x]=await worker.evaluate(()=>[self.params,self.exchange])
    assert.equal(q.redirect_uri,'https://'+id+'.chromiumapp.org/twitch')
    assert.equal(q.client_id,'5p2y62vjg6i0xbu4airmdih6hzw116')
    assert.equal(x.client_id,q.client_id)
    assert.equal(x.redirect_uri,q.redirect_uri)
    assert.equal(require('node:crypto').createHash('sha256').update(x.code_verifier).digest('base64url'),q.code_challenge)
    assert.equal(result.authorized,true)
    console.log(executablePath?'Brave':'Chrome',folder,'mock OAuth passed')
  } finally {await ctx.close()}
}
;(async()=>{
  for(const folder of process.argv.length>2 ? process.argv.slice(2) : defaultFolders){
    await check(folder)
    if(process.env.BRAVE)await check(folder,process.env.BRAVE)
  }
})().catch(e=>{console.error(e);process.exitCode=1})
