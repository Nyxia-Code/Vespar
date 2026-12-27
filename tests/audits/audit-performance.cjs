const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const paths=require('../../scripts/paths.cjs')
const browser=process.env.BRAVE?'Brave':'Chrome'
async function run(){
 const ctx=await chromium.launchPersistentContext('',{viewport:{width:420,height:580},channel:'chrome',executablePath:process.env.BRAVE,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging','--host-resolver-rules=MAP *.twitch.tv ~NOTFOUND']})
 try{
  const session=await ctx.browser().newBrowserCDPSession()
  const {id}=await session.send('Extensions.loadUnpacked',{path:path.resolve(process.argv[2]||paths.github)})
  assert.equal(id,'iddpgahhmialbdjcmjjpnjankilhgggh')
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const cdp=await ctx.newCDPSession(p)
  await cdp.send('Performance.enable')
  const metrics=async()=>{
    await cdp.send('HeapProfiler.collectGarbage')
    const stats=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]))
    return {heapMiB:+(stats.JSHeapUsedSize/1048576).toFixed(2),nodes:stats.Nodes,listeners:stats.JSEventListeners}
  }
  const base='chrome-extension://'+id+'/'
  const report=[]
  for(const n of [0,1,100,1000,2100]){
    await p.goto(base+'settings.html')
    await p.waitForSelector('aside')
    await p.evaluate(async n=>{
      const now=Date.now(),uid=String(100+n)
      const channels=Array.from({length:n},(_,i)=>({id:i+1,name:'Fixture'+String(i).padStart(4,'0'),login:'fixture'+i,followed:now-i,game:i%3?'Music':'',language:'en',title:i===0?'Long '.repeat(1000):'Stream '+i,...(i<Math.ceil(n/10)?{stream:{id:String(i+1),start:now-10000,views:i+3,thumbnail:''}}:{})}))
      localStorage.setItem('vesper-account-'+uid,JSON.stringify({tab:'Following',home:'Following'}))
      await chrome.storage.local.set({auth:{uid,token:'test-only',checked:now},cache:{uid,name:'Demo',at:now,metadataAt:now,profilesAt:now,channels}})
    },n)
    await p.goto(base+'popup.html')
    await p.waitForSelector(n?'article':'#list .empty')
    const cold=await p.evaluate(()=>({ms:Math.round(performance.now()),rendered:document.querySelectorAll('article').length}))
    assert.equal(cold.rendered,Math.min(120,n))
    const before=await metrics()
    const sample=await p.evaluate(()=>{
      const search=document.querySelector('input[type=search]')
      const times=[]
      for(let i=0;i<8;i++){
        const t=performance.now()
        search.value=i%2?'':'fixture0000'
        search.dispatchEvent(new Event('input',{bubbles:true}))
        document.querySelector('#list').getBoundingClientRect()
        times.push(performance.now()-t)
      }
      return {filterMs:Math.round(times[6]),clearMs:Math.round(times[7]),live:document.querySelector('.pill').innerText}
    })
    const after=await metrics()
    assert.ok(after.listeners<=before.listeners+2,'listener growth')
    assert.ok(after.heapMiB<before.heapMiB+2,'retained heap growth')
    if(n===2100){
      const task=async()=> (await cdp.send('Performance.getMetrics')).metrics.find(x=>x.name==='TaskDuration').value
      const start=await task()
      await new Promise(resolve=>setTimeout(resolve,2000))
      console.log('Idle renderer task ms over 2 seconds',Math.round(1000*((await task())-start)))
      await p.screenshot({path:path.join(paths.artifacts,'qa-list-'+browser+'.png')})
    }
    assert.equal(sample.live,Math.ceil(n/10)+' live')
    if(n>120){
      await p.locator('#list').evaluate(el=>el.scrollTop=el.scrollHeight)
      await p.waitForSelector('article:nth-of-type(121)')
      assert.equal(await p.locator('article').count(),240)
      if(n===2100){
        for(let expected=360;expected<=2160;expected+=120){
          await p.locator('#list').evaluate(el=>el.scrollTop=el.scrollHeight)
          await p.waitForSelector('article:nth-of-type('+Math.min(n,expected)+')')
        }
        assert.equal(await p.locator('article').count(),n)
        console.log('Full scroll',await metrics())
      }
    }
    if(n){
      await p.fill('input[type=search]','fixture'+String(n-1).padStart(4,'0'))
      assert.equal(await p.locator('article').count(),1)
      if(n===2100)console.log('After full list filtered',await metrics())
    }
    const row={n,...cold,...sample,before,after}
    report.push(row);console.log(browser,JSON.stringify(row))
  }
  assert.deepEqual(errors,[])
  fs.mkdirSync(paths.artifacts,{recursive:true})
  fs.writeFileSync(path.join(paths.artifacts,'performance-'+browser+'.json'),JSON.stringify(report,null,2))
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
