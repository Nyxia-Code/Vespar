import {accountState,loadState} from './state.ts'
import {channels,demo,useChannels,type State} from './model.ts'
import type {View} from './twitch.ts'

declare const chrome:{runtime:{sendMessage(o:{action:string}):Promise<View>}}
export let view:View={status:'',authorized:false}
export let key='vesper'
export let busy=false
export function read(){
  if(demo)return loadState(localStorage)
  const s=accountState(localStorage,key)
  for(const c of channels)if(c.stream)s.live[c.id]={views:c.stream.views,start:c.stream.start}
  s.state=!view.authorized?(view.status==='Expired'?'Expired':'Disconnected'):
    view.status?(['Rate limited','Network failure'].includes(view.status)?view.status:'API failure'):
    channels.length?'Connected':'No follows'
  return s
}
export function persist(s:State){
  localStorage.setItem(key,JSON.stringify(demo?s:{...s,live:{},clock:0,last:''}))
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

