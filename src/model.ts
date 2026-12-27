import {patterns} from '../static/tones.js'
import type {Channel} from './twitch.ts'
export const sorts=['Most viewers','Fewest viewers','Name A–Z','Name Z–A','Longest live','Shortest live','Recently live','Oldest live','Game A–Z','Game Z–A','Popular games','Newest follow','Oldest follow','Language','Manual']
export const tabs=['Live','Favorites','Groups','Following']
const games=['Star Citizen','Just Chatting','VALORANT','Minecraft','Fortnite','No Man’s Sky','Music','Elden Ring','Marathon','Art','Grand Theft Auto V','Overwatch 2']
const titles=['Salvage runs in Pyro • Crew spots open','Late night coffee & catching up','Road to Radiant | Controller only','Building a cozy mountain village','Zero build duos with chat','The hunt for an S-class freighter','Vinyl nights • Lo-fi & soul','No summons, just patience','Trios with the usual suspects','Painting neon cityscapes','First shift at the garage | RP','Support grind • Ranked games']
const names='NovaVale lilacfm VexRush Mossbyte JunoSky orbitfox vinylWitch AshenKai PixelShift StudioLuna Driftclub KojiPlays'.split(' ')
const fixtures:Channel[]=Array.from({length:120},(_,id)=>{
  const game=id%12
  const name=names[id]??'Echo Ghost Luna Cozy Neo Moon Mist Void Solar Dust'.split(' ')[Math.floor(id/12)]+'Arc Lynx Wave Pulse Owl Rook Bloom Mode Wolf Cast Light Dash'.split(' ')[game]
  return {id,name,game:games[game],title:titles[game]+(id>=12?' • Day '+(id+1):''),language:['EN','EN','FR','ES','DE'][id%5]}
})
export let channels=fixtures
export let byId=new Map(channels.map(c=>[c.id,c]))
export let demo=true
export function useChannels(data?:Channel[]){
  demo=!data
  channels=data??fixtures
  byId=new Map(channels.map(c=>[c.id,c]))
}
export type Group={gid?:string,ids:number[],name:string,color:string,icon:string,only?:boolean,sort?:number,closed?:boolean,notify?:boolean}
export const states=['Connected','First launch','Disconnected','Connecting','Loading','Nobody live','No follows','Network failure','API failure','Rate limited','Expired','Cached offline']
export const symbols=['Orbit','Moon','Gamepad2','Music','Heart','Sparkles']
export const choices={theme:['Purple pearl','Midnight','High contrast'],cardSize:['Standard','Roomy'],tone:Object.keys(patterns),home:['Last used',...tabs],sort:sorts,secondary:sorts,state:states,interval:['Balanced · 60s','Performance · 30s','Efficiency · 2m','Battery saver \u00b7 5m','Manual'],size:['Standard','Large'],startup:['Ignore existing streams','Include existing streams']}
export type State=ReturnType<typeof initial>
export function initial(){
  const defaults={schemaVersion:2,theme:choices.theme[0],cardSize:choices.cardSize[0],thumbnails:true,clock:Date.now(),last:'',compact:false,motion:false,labels:false,offPins:false,badge:true,notify:false,desktop:false,notifyAll:false,notifyFavorites:false,notifyPins:false,muted:[] as number[],quiet:false,sound:false,tone:choices.tone[0],enableAuto:false,autoEnabled:false,autoBackground:true,autoQuiet:true,from:'22:00',to:'08:00',volume:40,cooldown:3,limit:3,interval:choices.interval[0],startup:choices.startup[0],size:'Standard',tab:'Live',home:'Live',sort:0,secondary:2,pins:[0,1],favorites:[1,2,3,25],hidden:[] as number[],alerts:[0],auto:[2],manual:channels.map(c=>c.id),
    groups:[{name:'Space crew',color:'#b194ff',icon:'Orbit',ids:[0,5,12,17,24]},{name:'After hours',color:'#ff94b2',icon:'Moon',ids:[1,6,9,22]}] as Group[],
    info:{} as Record<number,{nick:string,note:string}>,live:Object.fromEntries(channels.slice(0,18).map(({id})=>[id,{start:Date.now()-(17+id*47%300)*60000,views:[2841,914,12510,6420,4860][id]??3317-id*181}])),
    state:'Connected',priority:true,offline:true,preview:true,showTitle:true,showGame:true,viewers:true,uptime:true,avatars:true,dots:true,background:true,step:0}
  if(!demo)Object.assign(defaults,{groups:[],pins:[],favorites:[],alerts:[],auto:[],live:{}})
  return defaults
}
export function visibleLive(s:State,id:number){
  return !!s.live[id]&&!s.hidden.includes(id)&&!['Nobody live','No follows'].includes(s.state)
}
export function liveCount(s:State,ids=Object.keys(s.live).map(Number)){
  return ids.filter(id=>visibleLive(s,id)).length
}
export type Filters={status?:string,game?:string,language?:string,pinned?:boolean,starred?:boolean}
export function matches(s:State,c:Channel,needle:string){
  return !needle||[c.name,c.login,c.game,c.title,s.info[c.id]?.nick].some(x=>x?.toLowerCase().includes(needle))||
    s.groups.some(g=>g.name.toLowerCase().includes(needle)&&g.ids.includes(c.id))
}
export function select(s:State,query='',group:Group|null=null,filters:Filters={}){
  const hidden=new Set(s.hidden), favorites=new Set(s.favorites)
  const order=new Map((group?.ids??s.manual).map((id,i)=>[id,i]))
  const pins=new Map(s.pins.map((id,i)=>[id,i]))
  const needle=query.trim().toLowerCase()
  const live=(id:number)=>!!s.live[id]&&!hidden.has(id)&&!['Nobody live','No follows'].includes(s.state)
  const list=channels.filter(c=>{
    const {id}=c
    if(hidden.has(id)||s.state==='No follows')return false
    if(group){
      if(!order.has(id)||group.only&&!live(id))return false
    }else if(s.tab==='Favorites'){
      if(!favorites.has(id)||!s.offline&&!live(id))return false
    }else if(s.tab==='Live'&&!live(id)&&!(s.offPins&&pins.has(id)))return false
    if(filters.status==='Live'&&!live(id)||filters.status==='Offline'&&live(id))return false
    if(filters.pinned&&!pins.has(id)||filters.starred&&!favorites.has(id))return false
    if(filters.game&&filters.game!==c.game||filters.language&&filters.language!==c.language)return false
    return matches(s,c,needle)
  })
  const popularity=new Map<string,number>()
  for(const c of channels)if(live(c.id))popularity.set(c.game,(popularity.get(c.game)||0)+1)
  const key=({id,name,game,language}:typeof channels[number],k:number)=>{
    name=s.info[id]?.nick||name
    const follow=byId.get(id)?.followed??id
    const {views=0,start=0}=s.live[id]||{}
    return [-views,views,name,name,start,-start,-start,start,game,game,-(popularity.get(game)||0),-follow,follow,language,order.get(id)??-1][k]
  }
  const rank=(id:number)=>{
    if(!s.priority)return 0
    if(pins.has(id))return pins.get(id)!
    return pins.size+(live(id)?0:2)+(favorites.has(id)?0:1)
  }
  return list.sort((a,b)=>{
    const diff=rank(a.id)-rank(b.id)
    if(diff)return diff
    for(const k of [group?.sort??s.sort,s.secondary]){
      if([0,1,4,5,6,7,8,9,10,13].includes(k)&&live(a.id)!==live(b.id))return live(a.id)?-1:1
      const x=key(a,k),y=key(b,k)
      const d=typeof x==='string'?x.localeCompare(String(y)):x-Number(y)
      if(d)return [3,9].includes(k)?-d:d
    }
    return a.id-b.id
  })
}
export function refresh(s:State){
  const id=s.step%120
  s.step=(id+1)%120
  s.clock+=60000
  delete s.live[id]
  s.live[(id+18)%120]={views:110+s.step*19,start:s.clock}
  for(const item of Object.values(s.live))item.views=Math.max(1,Math.min(99999,item.views+(s.step%3?7:-13)))
}
export function toggle(list:number[],id:number){
  if(list.includes(id))list.splice(list.indexOf(id),1)
  else list.push(id)
}
export function move<T>(list:T[],a:T,b:T){
  const i=list.indexOf(b)
  if(i>=0&&list.includes(a))list.splice(i,0,list.splice(list.indexOf(a),1)[0])
}

export function orderedMembers(previous:number[],selected:number[]){
  const added=new Set(selected)
  const retained=previous.filter(id=>added.delete(id))
  return [...retained,...added]
}
