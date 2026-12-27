import type {Snapshot} from './twitch.ts'

export const periods=[1,0.5,2,5,0]
export type Preferences={uid:string,mode:number,badge:boolean,hidden:number[],auto?:import("./auto.ts").Automation,rules?:import("./alerts.ts").Rules}
export function validPrefs(p:Preferences|undefined,uid?:string):p is Preferences{
  if(!p||!uid||p.uid!==uid||!Number.isInteger(p.mode)||periods[p.mode]===undefined||typeof p.badge!=='boolean')return false
  const ids=(list:unknown)=>Array.isArray(list)&&list.every(id=>Number.isSafeInteger(id)&&id>=0)
  const flags=(...values:unknown[])=>values.every(v=>typeof v==='boolean')
  const range=(n:number,min=0)=>Number.isInteger(n)&&n>=min&&n<=100
  const {rules:r,auto:a}=p
  return ids(p.hidden)&&!!r&&!!a&&flags(r.enabled,r.all,r.quiet,a.enabled,a.background,a.existing,a.respectQuiet)
    &&ids(r.selected)&&ids(r.muted)&&ids(a.ids)&&range(a.limit,1)&&range(r.volume)&&range(r.cooldown)
    &&typeof r.tone==='string'&&Object.hasOwn(patterns,r.tone)
    &&[r.from,r.to].every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))
}
import {patterns} from '../static/tones.js'
export type History={
  uid:string,at:number,seen:Record<number,string>,started:number[],ended:number[]
}
export function transitions(prev:Snapshot|undefined,next:Snapshot,history?:History):History{
  const prior=prev?.uid===next.uid?prev:undefined
  const followed=new Set(prior?.channels.map(c=>c.id))
  const live=new Map(prior?.channels.flatMap(c=>c.stream?[[c.id,c.stream.id+'@'+c.stream.start] as const]:[]))
  const result:History={uid:next.uid,at:next.at,seen:{},started:[],ended:[]}
  const known=history?.uid===next.uid?history.seen:{}
  for(const {id,stream} of next.channels){
    const previous=known[id]??live.get(id)
    if(!stream){
      if(live.has(id))result.ended.push(id)
      if(previous)result.seen[id]=previous
      continue
    }
    const key=stream.id+'@'+stream.start
    result.seen[id]=key
    if(prior&&(followed.has(id)||known[id]!==undefined)&&previous!==key)result.started.push(id)
  }
  return result
}
export function retryTime(now:number,failures:number,reset=0){
  return Math.max(reset,now+Math.min(900000,30000*2**Math.min(5,failures)))
}
export function due(at:number,mode:number,now:number){
  const minutes=periods[mode]??1
  return minutes>0&&(at>now||now-at>=minutes*60000)
}
