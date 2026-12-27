import {automation} from './auto.ts'
import {rules} from './alerts.ts'
import {pruneReturned,accountState,loadState} from './state.ts'
import {initial,choices,channels,demo,useChannels,type State} from './model.ts'
import type {View} from './twitch.ts'

declare const chrome:{
  storage:{onChanged:{addListener(fn:(changes:Record<string,unknown>,area:string)=>void):void}}
  runtime:{sendMessage(o:{action:string,prefs?:unknown}):Promise<View>}}
export let view:View={status:'',authorized:false}
export let key='vesper'
export let busy=false
export function read(){
  if(demo)return loadState(localStorage)
  const s=view.snapshot?accountState(localStorage,key):initial()
  for(const c of channels)if(c.stream)s.live[c.id]={views:c.stream.views,start:c.stream.start}
  s.state=!view.authorized?(view.status==='Expired'?'Expired':'Disconnected'):
    view.status?(['Rate limited','Network failure'].includes(view.status)?view.status:'API failure'):
    channels.length?'Connected':'No follows'
  return s
}
export function persist(s:State){
  if(!demo&&!view.snapshot)return
  localStorage.setItem(key,JSON.stringify(demo?s:{...s,live:{},clock:0,last:''}))
  if(!demo)pruneReturned(localStorage,key)
}
export async function requestView(action:string){
  busy=true
  try{
    view=await chrome.runtime.sendMessage({action})
    if(action==='connect'&&view.authorized||action==='disconnect')localStorage.removeItem('vesper-demo')
    if(view.authorized||localStorage.getItem('vesper-demo')!=='yes'){
      useChannels(view.snapshot?.channels??[])
      key='vesper-account-'+(view.snapshot?.uid??'guest')
    }else{useChannels();key='vesper'}
  }finally{busy=false}
}


let sent=''
export function configure(s:State){
  const uid=view.snapshot?.uid
  if(demo||!uid){sent='';return}
  const prefs={uid,mode:choices.interval.indexOf(s.interval),badge:s.badge,hidden:s.hidden,auto:automation(s),rules:rules(s)}
  const stamp=JSON.stringify(prefs)
  if(sent===stamp)return
  sent=stamp
  void chrome.runtime.sendMessage({action:'configure',prefs}).catch(()=>{sent=''})
}
export function watch(apply:()=>boolean){
  let timer=0
  function attempt(){
    if(!apply())timer=window.setTimeout(attempt,500)
  }
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&('cache' in changes||'status' in changes)){
      clearTimeout(timer)
      timer=window.setTimeout(attempt,100)
    }
  })
}
