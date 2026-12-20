import {quiet} from './alerts.ts'
import type {State} from './model.ts'
import type {Preferences,History} from './monitor.ts'
import type {Snapshot} from './twitch.ts'

export const origins=['www.twitch.tv','twitch.tv','m.twitch.tv','player.twitch.tv'].map(h=>'https://'+h+'/*')
export function automation(s:State){
  return {enabled:s.autoEnabled,ids:s.auto,background:s.autoBackground,limit:s.limit,
    existing:s.startup==='Include existing streams',respectQuiet:s.autoQuiet}
}
export type Automation=ReturnType<typeof automation>
export type Opened={uid:string,handled:Record<number,string>,tabs:Record<number,string>}
type Tab={status?:string,id?:number,url?:string,pendingUrl?:string,incognito?:boolean}
type Tabs={query(q:object):Promise<Tab[]>,create(o:{url:string,active:boolean}):Promise<Tab>}
declare const chrome:{permissions:{contains(o:{origins:string[]}):Promise<boolean>},tabs:Tabs}

function login(value?:string){
  return value&&/^[a-z0-9_]{1,25}$/i.test(value)?value.toLowerCase():''
}
export function tabLogin(raw?:string){
  if(!raw)return ''
  try{
    const u=new URL(raw)
    if(!origins.includes(u.origin+'/*'))return ''
    if(u.hostname==='player.twitch.tv')return login(u.searchParams.get('channel')??'')
    const parts=u.pathname.split('/')
    if(parts[1]==='popout'||parts[1]==='embed')return ''
    if(parts[1]==='videos'||parts[1]==='directory')return ''
    return login(parts[1])
  }catch{return ''}
}
export function plan(snapshot:Snapshot,history:History,prefs:Preferences|undefined,opened:Opened,startup:boolean,date:Date){
  const rule=prefs?.auto
  const candidates:string[]=[]
  if(!prefs||!rule?.enabled||prefs.uid!==snapshot.uid||opened.uid!==snapshot.uid||history.uid!==snapshot.uid)return candidates
  const selected=new Set(rule.ids),hidden=new Set(prefs.hidden),started=new Set(history.started)
  const silent=rule.respectQuiet&&prefs.rules&&quiet(prefs.rules,date)
  for(const c of snapshot.channels){
    if(!c.stream||!selected.has(c.id)||!(startup?rule.existing:started.has(c.id)))continue
    if(opened.handled[c.id]===c.stream.id)continue
    // Consume even suppressed starts. A later refresh must not reopen a closed tab.
    opened.handled[c.id]=c.stream.id
    const name=login(c.login)
    if(name&&!hidden.has(c.id)&&!silent)candidates.push(name)
  }
  return candidates
}
export async function openStreams(names:string[],rule:Automation,opened:Opened,save:()=>Promise<void>){
  if(!names.length||!rule.enabled||!Number.isInteger(rule.limit)||rule.limit<1||rule.limit>100)return
  if(!await chrome.permissions.contains({origins}))return
  const active=new Set<string>()
  const tracked:Record<number,string>={}
  const previous=new Set(Object.values(opened.tabs))
  let tabs=await chrome.tabs.query({})
  // A new window can expose a loading tab before its Twitch URL is readable.
  for(let attempt=0;attempt<4&&tabs.some(t=>t.status==='loading'&&!t.pendingUrl&&!tabLogin(t.url));attempt++){
    await new Promise(resolve=>setTimeout(resolve,125))
    tabs=await chrome.tabs.query({})
  }
  for(const tab of tabs){
    if(tab.incognito)continue
    for(const url of [tab.url,tab.pendingUrl]){
      const name=tabLogin(url)
      if(!name)continue
      active.add(name)
      if(tab.id!==undefined&&previous.has(name))tracked[tab.id]=name
    }
  }
  opened.tabs=tracked
  let remaining=rule.limit-Object.keys(tracked).length
  for(const name of names){
    if(remaining<=0)break
    if(!login(name)||active.has(name))continue
    try{
      const tab=await chrome.tabs.create({url:'https://www.twitch.tv/'+name,active:!rule.background})
      if(tab.id!==undefined)opened.tabs[tab.id]=name
      active.add(name)
      remaining--
    }catch{continue}
    await save()
  }
}
