import {content,destination} from './alerts.ts'
import type {Channel} from './twitch.ts'
declare const chrome:{
  notifications?:{
    create(id:string,options:Record<string,unknown>):Promise<string>
    clear(id:string):Promise<boolean>
    getPermissionLevel():Promise<string>
    onClicked:{addListener(fn:(id:string)=>void):void}
  }
  permissions?:{onAdded:{addListener(fn:()=>void):void}}
  runtime:{getURL(path:string):string,sendMessage(message:unknown):Promise<boolean>}
  tabs:{create(o:{url:string}):Promise<unknown>}
  offscreen:{createDocument(o:{url:string,reasons:string[],justification:string}):Promise<void>}
}
async function chime(volume:number,tone:string){
  const play=()=>chrome.runtime.sendMessage({action:'chime',volume,tone})
  try{return await play()}catch{
    await chrome.offscreen.createDocument({url:'chime.html',reasons:['AUDIO_PLAYBACK'],justification:'Play the optional live notification chime at the selected volume.'})
    return play()
  }
}
export async function deliver(uid:string,list:Channel[],volume:number,tone='Classic chime'){
  const api=chrome.notifications
  if(!api||await api.getPermissionLevel()!=='granted')return 'Allow notifications in browser settings.'
  const login=list.length===1?list[0].login:list.length?'-':'!'
  const id=['vespar',uid,login,crypto.randomUUID()].join(':')
  const icon=chrome.runtime.getURL('icon.png')
  const options={type:'basic',silent:true,...content(list)}
  const picture=list.length===1?list[0].picture:undefined
  try{
    if(picture&&/^https:\/\/static(?:-cdn)?\.jtvnw\.net\//.test(picture))
      await api.create(id,{...options,iconUrl:picture}).catch(()=>api.create(id,{...options,iconUrl:icon}))
    else await api.create(id,{...options,iconUrl:icon})
  }catch{return 'Notification failed. Check browser permissions.'}
  if(volume>0&&!await chime(volume,tone).catch(()=>false))return 'Alert sent. Audio unavailable.'
  return 'Notification sent'
}
export function listen(owner:()=>Promise<string|undefined>){
  const attached=new WeakSet<object>()
  function attach(){
    const api=chrome.notifications
    if(!api||attached.has(api))return
    attached.add(api)
    api.onClicked.addListener(id=>{
      void owner().then(async uid=>{
        const url=uid&&destination(id,uid)
        if(url)await chrome.tabs.create({url})
        await api.clear(id)
      }).catch(()=>{})
    })
  }
  attach()
  chrome.permissions?.onAdded.addListener(attach)
}
