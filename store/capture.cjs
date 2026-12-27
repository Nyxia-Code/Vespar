const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const out=path.join(__dirname,'media')
const folder=process.argv[2]||require('../scripts/paths.cjs').github
fs.mkdirSync(out,{recursive:true})
const mark='data:image/svg+xml;base64,'+fs.readFileSync(path.join(folder,'mark.svg')).toString('base64')
async function run(){
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',viewport:{width:420,height:580},ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']})
 try{
  const session=await ctx.browser().newBrowserCDPSession()
  const {id}=await session.send('Extensions.loadUnpacked',{path:path.resolve(folder)})
  const base='chrome-extension://'+id+'/'
  const p=await ctx.newPage(),sheet=await ctx.newPage()
  const click=act=>p.locator('[data-act="'+act+'"]').first().click()
  await p.goto(base+'settings.html#About')
  await click('previewMode')
  await p.waitForSelector('[data-key=state]')
  await p.goto(base+'popup.html')
  await p.waitForSelector('article')
  const capture=async(name,page)=>page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})
  async function layout(name,width,height,body){
    await sheet.setViewportSize({width,height})
    await sheet.setContent('<style>*{box-sizing:border-box}body{margin:0;overflow:hidden;color:#faf7ff;font-family:Segoe UI,Arial,sans-serif;background:radial-gradient(ellipse at 80% 40%,#422075 0%,#1d1236 38%,#0e0919 77%);height:100vh;display:flex;align-items:center;justify-content:center}body:before{content:"";position:absolute;width:76vw;height:76vw;right:-14vw;top:calc(50% - 38vw);border-radius:50%;border:1px solid #c499ff40;box-shadow:0 0 0 45px #c499ff09,0 0 0 110px #c499ff08,0 0 0 190px #c499ff06}main{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:space-evenly}section{width:510px}header{display:flex;align-items:center;gap:14px;font-size:36px;font-weight:700;letter-spacing:-1px}header img{width:52px}h1{font-size:72px;letter-spacing:-3.1px;line-height:1.06;margin:54px 0 28px}em{font-style:normal;color:#caaaff}p{color:#ddd1ed;font-size:27px;line-height:1.46;margin:0}aside{border-radius:18px;overflow:hidden;outline:1px solid #e5caff46;box-shadow:0 22px 65px #070310bb}aside img{width:475px;display:block}strong{font-size:110px;letter-spacing:-5px}small{font-size:32px;color:#d8befd}</style><main>'+body+'</main>')
    await sheet.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())))
    await capture(name,sheet)
  }
  const logo='<header><img src="'+mark+'">Vespar</header>'
  async function shot(name,headline,copy){
    await p.mouse.move(0,0)
    const png=(await p.screenshot({animations:'disabled'})).toString('base64')
    await layout(name,1280,800,'<section>'+logo+'<h1>'+headline+'</h1><p>'+copy+'</p></section><aside><img src="data:image/png;base64,'+png+'"></aside>')
  }
  await shot('01-live','See who&#8217;s<br><em>live now.</em>','Check games, viewer counts and stream uptime right from your toolbar.')
  await click('tab:2')
  await shot('02-groups','Your follows,<br><em>your groups.</em>','Group channels by game, community or mood. Each group can have its own sort order.')
  await click('tab:0')
  await click('menu:0')
  await shot('03-shortcuts','Right-click<br><em>any channel.</em>','Pin a favorite, add a personal note or choose which streams open automatically.')
  await p.setViewportSize({width:1280,height:800})
  await p.goto(base+'settings.html#Appearance')
  await p.selectOption('[data-key=theme]','Midnight')
  await p.check('[data-key=compact]')
  await p.mouse.move(0,0)
  await capture('04-appearance',p)
  await click('page:Sorting')
  await p.selectOption('[data-key=secondary]',{index:2})
  await p.mouse.move(0,0)
  await capture('05-sorting',p)
  await layout('promo-small',440,280,'<div style="text-align:center"><img width="106" src="'+mark+'"><br><strong style="font-size:62px;letter-spacing:-3px">Vespar</strong><br><small style="font-size:19px">Follow Manager for Twitch</small></div>')
  await layout('promo-marquee',1400,560,'<section style="width:650px"><strong>Vespar</strong><p style="font-size:43px;margin:12px 0 30px">Your Twitch follows, in focus.</p><small>Groups &nbsp; / &nbsp; Live alerts &nbsp; / &nbsp; Auto-open</small></section><img style="width:340px;filter:drop-shadow(0 20px 55px #b887ff50)" src="'+mark+'">')
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
