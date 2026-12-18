import {authorize,Failure,renew,revoke,snapshot,validate,type Session,type Snapshot,type View} from './twitch.ts'
type Store={auth?:Session,cache?:Snapshot,status?:string}
declare const chrome:{
  storage:{local:{get(keys:string[]):Promise<Store>,set(data:Store):Promise<void>,remove(keys:string[]):Promise<void>,setAccessLevel(o:{accessLevel:string}):Promise<void>}},
  identity:{getRedirectURL(path:string):string,launchWebAuthFlow(options:{url:string,interactive:boolean}):Promise<string>},
  runtime:{getURL(path:string):string,onMessage:{addListener(fn:(msg:{action:string},sender:{url?:string},send:(v:View)=>void)=>boolean):void},onStartup:{addListener(fn:()=>void):void},onInstalled:{addListener(fn:()=>void):void}},
  alarms:{create(name:string,options:{periodInMinutes:number}):void,onAlarm:{addListener(fn:(alarm:{name:string})=>void):void}}
}
const db=chrome.storage.local,redirect=chrome.identity.getRedirectURL('twitch')
const ready=db.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'})
const expired=(e:unknown)=>e instanceof Failure&&['Expired','Sign-in expired or invalid'].includes(e.message)
async function run(action:string):Promise<View>{
  await ready
  const client='5p2y62vjg6i0xbu4airmdih6hzw116'
  let {auth,cache,status=''}=await db.get(['auth','cache','status'])
  const view=():View=>({authorized:!!auth,status,snapshot:auth&&cache?.uid===auth.uid?cache:undefined})
  if(action==='disconnect'){
    const old=auth
    await db.remove(['auth','cache','status'])
    auth=undefined;cache=undefined;status=''
    if(old)try{await revoke(old)}catch{status='Disconnected locally. Check Twitch Connections to revoke access.'}
    return view()
  }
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
      await db.set({auth})
    }
    if(!auth){
      if(action==='open')status=''
      return view()
    }
    if(action==='validate'||!auth.checked||Date.now()-auth.checked>=3500000||auth.expires&&auth.expires<Date.now()+60000){
      try{await validate(auth)}
      catch(e){if(!expired(e))throw e;auth=await rotate(auth)}
      if(auth.expires&&auth.expires<Date.now()+60000)auth=await rotate(auth)
      await db.set({auth})
    }
    if(action==='validate')return view()
    if(action==='open'&&cache&&cache.uid===auth.uid&&Date.now()-cache.at<60000&&!status)return view()
    try{cache=await snapshot(auth,cache,action==='refresh')}
    catch(e){
      if(!expired(e))throw e
      auth=await rotate(auth);await db.set({auth})
      cache=await snapshot(auth,cache,true)
    }
    status=''
    await db.set({cache,status})
  }catch(e){
    status=e instanceof Failure?e.message:'Twitch unavailable. Please retry.'
    if(expired(e)){
      auth=undefined;cache=undefined;status='Expired'
      await db.remove(['auth','cache'])
    }
    await db.set({status})
  }
  return view()
}
let queue=Promise.resolve()
function schedule(action:string){
  const task=queue.then(()=>run(action))
  queue=task.then(()=>{},()=>{})
  return task
}
chrome.runtime.onMessage.addListener((msg,sender,send)=>{
  const settings=sender.url?.split('#')[0]===chrome.runtime.getURL('settings.html')
  if(!settings&&sender.url!==chrome.runtime.getURL('popup.html'))return false
  if(!['open','refresh',...(settings?['connect','disconnect']:[])].includes(msg.action))return false
  schedule(msg.action).then(send,()=>send({authorized:false,status:'Browser storage unavailable'}))
  return true
})
function startup(){
  chrome.alarms.create('validate',{periodInMinutes:55})
  void schedule('validate').catch(()=>{})
}
chrome.runtime.onStartup.addListener(startup)
chrome.runtime.onInstalled.addListener(startup)
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='validate')void schedule('validate').catch(()=>{})})
