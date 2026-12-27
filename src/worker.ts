import {origins,plan,openStreams,type Opened} from './auto.ts'
import {eligible,quiet,type Ledger} from './alerts.ts'
import {deliver,listen} from './desktop.ts'
import {authorize,Failure,renew,revoke,snapshot,validate,type Session,type Snapshot,type View} from './twitch.ts'
import {validPrefs,periods,transitions,retryTime,due,type Preferences,type History} from './monitor.ts'
type Message={action:string,prefs?:Preferences}
type Store={expired?:boolean,opened?:Opened,boot?:boolean,ledger?:Ledger,prefs?:Preferences,history?:History,failures?:number,rateLimitUntil?:number,retryAt?:number,auth?:Session,cache?:Snapshot,status?:string}
declare const chrome:{
  storage:{local:{get(keys:string[]):Promise<Store>,set(data:Store):Promise<void>,remove(keys:string[]):Promise<void>,setAccessLevel(o:{accessLevel:string}):Promise<void>}},
  permissions:{onRemoved:{addListener(fn:()=>void):void},contains(o:{origins?:string[],permissions?:string[]}):Promise<boolean>}
  identity:{getRedirectURL(path:string):string,launchWebAuthFlow(options:{url:string,interactive:boolean}):Promise<string>},
  runtime:{getURL(path:string):string,onMessage:{addListener(fn:(msg:Message,sender:{url?:string},send:(v:View)=>void)=>boolean):void},onStartup:{addListener(fn:()=>void):void},onInstalled:{addListener(fn:()=>void):void}},
  action:{setBadgeText(o:{text:string}):Promise<void>}
  alarms:{get(name:string):Promise<{periodInMinutes?:number}|undefined>,clear(name:string):Promise<boolean>,create(name:string,options:{periodInMinutes:number}):void,onAlarm:{addListener(fn:(alarm:{name:string})=>void):void}}
}
const db=chrome.storage.local,redirect=chrome.identity.getRedirectURL('twitch')
const ready=db.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
const expired=(e:unknown)=>e instanceof Failure&&['Expired','Sign-in expired or invalid'].includes(e.message)
async function run(action:string,input?:Preferences):Promise<View>{
  await ready
  const client='5p2y62vjg6i0xbu4airmdih6hzw116'
  let {expired:needsLogin,opened,boot=false,ledger,auth,cache,status='',prefs,history,failures=0,retryAt=0,rateLimitUntil=0}=await db.get(
    ['expired','opened','boot','ledger','auth','cache','status','prefs','history','failures','retryAt','rateLimitUntil'])
  if(!validPrefs(prefs,auth?.uid))prefs=undefined
  if(!auth||cache?.uid!==auth.uid||!Array.isArray(cache?.channels)||!Number.isFinite(cache.at))cache=undefined
  if(action==='configure'&&validPrefs(input,auth?.uid)){
    prefs=input
    await db.set({prefs})
  }
  const mode=prefs?.mode??0
  const view=():View=>({authorized:!!auth,status,snapshot:auth&&cache?.uid===auth.uid?cache:undefined})
  if(action==='startup'&&auth){
    boot=mode!==4
    await db.set({boot})
  }
  if(action==='disconnect'){
    const old=auth
    await db.remove(['expired','opened','boot','ledger','auth','cache','status','prefs','history','retryAt','failures'])
    auth=undefined;cache=undefined;status=''
    if(old)try{await revoke(old)}catch{status='Disconnected locally. Check Twitch Connections to revoke access.'}
    return view()
  }
  if(action==='testAlert'){
    const rules=prefs?.rules
    if(!auth||!rules?.enabled)status='Enable desktop notifications first.'
    else if(quiet(rules,new Date()))status='Quiet hours are active.'
    else status=await deliver(auth.uid,[],rules.volume,rules.tone)
    return view()
  }
  if(action==='configure')return view()
  if(action==='poll'&&(!auth||mode===4))return view()
  if(action!=='validate'&&Date.now()<rateLimitUntil)return {...view(),status:'Rate limited'}
  if(auth&&action!=='refresh'&&action!=='validate'&&action!=='startup'&&Date.now()<retryAt)return view()
  async function rotate(old:Session){
    const next=await renew(old)
    await db.set({auth:next})
    return validate(next)
  }
  try{
    if(action==='connect'){
      if(auth)throw new Failure('Disconnect before switching accounts.')

      const next=await authorize(client,redirect,url=>chrome.identity.launchWebAuthFlow({url,interactive:true}))
      try{auth=await validate(next)}catch(e){await revoke(next).catch(()=>{});throw e}
      await db.set({auth,expired:false,status:''})
      status=''
    }
    if(!auth){
      if(needsLogin)status='Expired'
      else if(action==='open')status=''
      return view()
    }
    if(action==='startup'||action==='install'||action==='validate'||!auth.checked||Date.now()-auth.checked>=3500000||auth.expires&&auth.expires<Date.now()+60000){
      try{await validate(auth)}
      catch(e){if(!expired(e))throw e;auth=await rotate(auth)}
      if(auth.expires&&auth.expires<Date.now()+60000)auth=await rotate(auth)
      if(action==='validate'&&(status==='Network failure'||status==='API failure'))status=''
      await db.set({auth,status})
    }
    if(action==='validate'||action==='startup'&&Date.now()<retryAt)return view()
    if(['open','startup','poll','install'].includes(action)){
      if(mode===4||!boot&&cache&&!status&&!due(cache.at,mode,Date.now())&&action!=='poll')return view()
      if(action==='poll'&&!boot&&cache&&!status&&!due(cache.at,mode,Date.now()+1500))return view()
    }
    const previous=cache
    try{cache=await snapshot(auth,cache,action==='refresh')}
    catch(e){
      if(!expired(e))throw e
      auth=await rotate(auth);await db.set({auth})
      cache=await snapshot(auth,cache,true)
    }
    status=''
    const next=transitions(boot||action==='install'?undefined:previous,cache,history)
    const now=Date.now()
    if(ledger?.uid!==auth.uid)ledger={uid:auth.uid,entries:{}}
    const ids=new Set(prefs?.rules?eligible(prefs.rules,prefs.hidden,next.started,next.seen,ledger,now):[])
    const matched=cache.channels.filter(c=>ids.has(c.id))
    for(const id of ids)ledger.entries[id]={key:next.seen[id],at:now}
    for(const id of Object.keys(ledger.entries))if(!(id in next.seen))delete ledger.entries[+id]
    // Claim broadcasts before delivery so a restarted worker cannot replay them.
    if(opened?.uid!==auth.uid)opened={uid:auth.uid,handled:{},tabs:{}}
    const names=plan(cache,next,prefs,opened,boot&&mode!==4,new Date(now))
    await db.set({cache,status,history:next,ledger,opened,boot:false,failures:0,retryAt:0,rateLimitUntil:0})
    if(prefs?.auto&&names.length){
      await openStreams(names,prefs.auto,opened,()=>db.set({opened})).catch(()=>{})
    }
    if(matched.length)await deliver(auth.uid,matched,prefs!.rules!.volume,prefs!.rules!.tone).catch(()=>{})
  }catch(e){
    status=e instanceof Failure?e.message:'Twitch unavailable. Please retry.'
    if(e instanceof Failure&&e.message==='Rate limited'){
      await db.set({rateLimitUntil:e.retryAt>Date.now()?e.retryAt:Date.now()+30000})
    }
    if(expired(e)){
      auth=undefined;cache=undefined;status=action==='connect'?'Sign-in failed. Check the redirect URL registered in Twitch.':'Expired'
      if(action!=='connect')await db.set({expired:true})
      await db.remove(['opened','boot','ledger','auth','cache','prefs','history','retryAt','failures'])
    }
    if(auth&&action!=='validate'){
      await db.set({status,failures:failures+1,retryAt:retryTime(Date.now(),failures,e instanceof Failure?e.retryAt:0)})
    }else await db.set({status})
  }
  return view()
}

async function reconcile(){
  const {auth,prefs,cache,expired}=await db.get(['auth','prefs','cache','expired'])
  const config=validPrefs(prefs,auth?.uid)?prefs:undefined
  const version=Number(globalThis.navigator?.userAgent.match(/Chrome\/(\d+)/)?.[1]??120)
  const target=periods[config?.mode??0]??1
  const period=auth&&target?Math.max(target,version<120?1:0.5):0
  const alarm=await chrome.alarms.get('monitor')
  if(!period){
    if(alarm)await chrome.alarms.clear('monitor')
  }else if(alarm?.periodInMinutes!==period){
    await chrome.alarms.create('monitor',{periodInMinutes:period})
  }
  const hidden=new Set(config?.hidden)
  const count=config?.badge&&cache?.uid===config.uid&&Array.isArray(cache.channels)
    ?cache.channels.filter(c=>c.stream&&!hidden.has(c.id)).length:null
  await chrome.action.setBadgeText({text:expired&&!auth?'!':count===null?'':String(count)})
}
let queue=ready.then(async()=>{
  if(!await chrome.alarms.get('validate'))await chrome.alarms.create('validate',{periodInMinutes:55})
  await reconcile()
}).catch(()=>{})
chrome.permissions?.onRemoved?.addListener(()=>{
  queue=queue.then(async()=>{
    const {auth,prefs}=await db.get(['auth','prefs'])
    if(!validPrefs(prefs,auth?.uid))return
    if(prefs.rules?.enabled&&!await chrome.permissions.contains({permissions:['notifications']}))prefs.rules.enabled=false
    if(prefs.auto?.enabled&&!await chrome.permissions.contains({origins}))prefs.auto.enabled=false
    await db.set({prefs})
  }).catch(()=>{})
})
let pending:Promise<View>|undefined,manual:Promise<View>|undefined
function schedule(action:string,input?:Preferences){
  const refresh=['refresh','poll','open'].includes(action)
  if(action==='refresh'&&manual)return manual
  if(refresh&&pending&&action!=='refresh')return pending
  const task=queue.then(async()=>{
    const result=await run(action,input)
    await reconcile()
    return result
  })
  const done=()=>{if(pending===task)pending=undefined;if(manual===task)manual=undefined}
  queue=task.then(done,done)
  if(refresh)pending=task
  if(action==='refresh')manual=task
  return task
}
async function cached():Promise<View>{
  await ready
  const {auth,cache,status=''}=await db.get(['auth','cache','status'])
  const snapshot=auth&&cache?.uid===auth.uid&&Array.isArray(cache.channels)&&Number.isFinite(cache.at)?cache:undefined
  return {authorized:!!auth,status,snapshot}
}
chrome.runtime.onMessage.addListener((msg,sender,send)=>{
  if(!msg||typeof msg.action!=='string')return false
  const settings=sender.url?.split('#')[0]===chrome.runtime.getURL('settings.html')
  if(!settings&&sender.url!==chrome.runtime.getURL('popup.html'))return false
  if(!['open','cached','configure','refresh',...(settings?['connect','disconnect','testAlert']:[])].includes(msg.action))return false
  const error=()=>send({authorized:false,status:'Browser storage unavailable'})
  if(msg.action==='cached'||msg.action==='open'){
    cached().then(v=>{
      if(msg.action==='cached')send(v)
      else if(!v.snapshot)schedule('open').then(send,error)
      else{
        send(v)
        void schedule('open').catch(()=>{})
      }
    },error)
  }else schedule(msg.action,msg.prefs).then(send,error)
  return true
})
function startup(action:string){
  chrome.alarms.create('validate',{periodInMinutes:55})
  void schedule(action).catch(()=>{})
}
chrome.runtime.onStartup.addListener(()=>startup('startup'))
chrome.runtime.onInstalled.addListener(()=>startup('install'))
chrome.alarms.onAlarm.addListener(a=>{
  if(a.name==='validate'||a.name==='monitor')void schedule(a.name==='validate'?'validate':'poll').catch(()=>{})
})

listen(async()=> (await db.get(['auth'])).auth?.uid)
