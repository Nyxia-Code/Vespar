import type {State} from './model.ts'
import type {Channel} from './twitch.ts'
export function rules(s:State){
  const selected=new Set([
    ...s.alerts,...(s.notifyFavorites?s.favorites:[]),...(s.notifyPins?s.pins:[]),
    ...s.groups.filter(g=>g.notify).flatMap(g=>g.ids)
  ])
  return {enabled:s.desktop,all:s.notifyAll,selected:[...selected],muted:s.muted,
    quiet:s.quiet,from:s.from,to:s.to,cooldown:s.cooldown,tone:s.tone,volume:s.sound?s.volume:0}
}
export type Rules=ReturnType<typeof rules>
export type Ledger={uid:string,entries:Record<number,{key:string,at:number}>}
export function quiet(r:Rules,date:Date){
  const time=date.toTimeString().slice(0,5)
  return r.quiet&&(r.from>=r.to?time>=r.from||time<r.to:time>=r.from&&time<r.to)
}
export function eligible(r:Rules,hidden:number[],started:number[],seen:Record<number,string>,ledger:Ledger,now:number){
  if(!r.enabled||quiet(r,new Date(now)))return []
  const excluded=new Set([...hidden,...r.muted]),selected=new Set(r.selected)
  return [...new Set(started)].filter(id=>{
    const last=ledger.entries[id]
    return seen[id]&&!excluded.has(id)&&(r.all||selected.has(id))&&
      (!last||last.key!==seen[id]&&now-last.at>=60000*r.cooldown)
  })
}
export function content(list:Channel[]){
  if(!list.length)return {title:'Vespar test',message:'Desktop notifications are enabled.'}
  if(list.length>1)return {title:list.length+' channels went live',message:list.slice(0,5).map(c=>c.name).join(', ')+(list.length>5?' and '+(list.length-5)+' more':'')}
  const c=list[0]
  return {title:c.name+' is live',message:[c.game,c.title,c.stream?.views.toLocaleString()+' viewers'].filter(Boolean).join(' | ')}
}
export function destination(id:string,uid:string){
  const [prefix,owner,login]=id.split(':')
  if(prefix!=='vespar'||owner!==uid)return
  if(login==='-')return 'https://www.twitch.tv/directory/following/live'
  if(login&&/^[a-z0-9_]+$/i.test(login))return 'https://www.twitch.tv/'+login
}
