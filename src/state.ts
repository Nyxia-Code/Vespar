import {initial,channels,byId,choices,tabs,sorts,symbols,type State} from './model.ts'

function ensure(ok:unknown):asserts ok {
  if(!ok)throw new Error('Invalid preferences')
}
function ids(value:unknown){
  ensure(Array.isArray(value)&&value.length<=channels.length&&new Set(value).size===value.length)
  ensure(value.every(i=>Number.isInteger(i)&&byId.has(i)))
  return value as number[]
}
function index(key:string){
  ensure(String(Number(key))===key&&Number.isInteger(+key)&&byId.has(+key))
  return +key
}
export function normalize(value:unknown,backup=false):State{
  ensure(value&&typeof value==='object'&&!Array.isArray(value))
  const raw={...value} as Record<string,unknown>
  ensure(raw.schemaVersion===undefined||raw.schemaVersion===1||raw.schemaVersion===2)
  if(raw.schemaVersion!==2){
    raw.thumbnails=raw.thumbnails??raw.preview??true
    raw.cardSize=raw.cardSize??choices.cardSize[0]
  }
  raw.schemaVersion=2
  if(backup)for(const k of ['tab','live','info','groups','favorites','pins','manual','state','sort','secondary','hidden','alerts','auto','step'])ensure(Object.hasOwn(raw,k))
  const d=initial()
  for(const k of Object.keys(d) as (keyof State)[]){
    if(!Object.hasOwn(raw,k))continue
    ensure(typeof raw[k]===typeof d[k])
    Object.assign(d,{[k]:raw[k]})
  }
  for(const k of ['manual','pins','hidden','auto','favorites','alerts','muted'] as const)ids(d[k])
  ensure(d.manual.length===channels.length&&tabs.includes(d.tab))
  for(const k of ['state','home','theme','cardSize','interval','size','startup','tone'] as const)ensure(choices[k].includes(d[k]))
  const order=(v:number)=>Number.isInteger(v)&&!!sorts[v]
  ensure(order(d.sort)&&order(d.secondary))
  ensure(Number.isSafeInteger(d.step)&&d.step>=0)
  d.step%=120
  ensure(Number.isSafeInteger(d.clock)&&d.clock>0&&d.clock<1e14)
  for(const t of [d.from,d.to])ensure(/^([01]\d|2[0-3]):[0-5]\d$/.test(t))
  for(const k of ['limit','volume','cooldown'] as const)ensure(Number.isInteger(d[k])&&d[k]>=(k==='limit'?1:0)&&d[k]<=100)
  const canonical=(n:number)=>n===6?5:n===7?4:n
  d.sort=canonical(d.sort);d.secondary=canonical(d.secondary)
  d.last=d.last.slice(0,100)
  ensure(Array.isArray(d.groups))
  const gids=new Set<string>()
  d.groups=d.groups.map(g=>{
    ensure(typeof g.name==='string'&&g.name.trim()&&typeof g.color==='string'&&/^#[a-f0-9]{6}$/i.test(g.color)&&symbols.includes(g.icon))
    ensure(g.sort===undefined||order(g.sort))
    for(const flag of [g.closed,g.only,g.notify])ensure(flag===undefined||typeof flag==='boolean')
    if(g.gid!==undefined){
      ensure(typeof g.gid==='string'&&/^[a-f0-9-]{36}$/i.test(g.gid)&&!gids.has(g.gid))
      gids.add(g.gid)
    }
    return {...(g.gid?{gid:g.gid}:{}),name:g.name.trim().slice(0,40),ids:ids(g.ids),color:g.color,icon:g.icon,sort:g.sort===undefined?undefined:canonical(g.sort),closed:!!g.closed,only:!!g.only,notify:!!g.notify}
  })
  ensure(d.info&&d.live&&!Array.isArray(d.info)&&!Array.isArray(d.live))
  d.info=Object.fromEntries(Object.entries(d.info).map(([k,v])=>{
    ensure(typeof v.nick==='string'&&typeof v.note==='string')
    return [index(k),{nick:v.nick.slice(0,60),note:v.note.slice(0,500)}]
  }))
  d.live=Object.fromEntries(Object.entries(d.live).map(([k,v])=>{
    ensure(Number.isInteger(v.views)&&v.views>=0&&Number.isSafeInteger(v.start))
    return [index(k),{views:Math.min(99999,v.views),start:Math.min(d.clock,Math.max(d.clock-86400000,v.start))}]
  }))
  return d
}
export function loadState(storage:Storage,key="vesper"){
  const raw=storage.getItem(key)
  let result:State
  try{result=normalize(JSON.parse(raw??'{}'))}
  catch{result=initial()}
  if(JSON.stringify(result)!==raw)storage.setItem(key,JSON.stringify(result))
  return result
}
export function merge(base:State,local:State,current:State){
  // Merge independent channel edits from concurrently open popup and settings pages.
  for(const k of ['pins','favorites','hidden','auto','alerts','muted'] as const){
    const before=new Set(base[k]),after=new Set(local[k]),latest=new Set(current[k])
    if(JSON.stringify(base[k])===JSON.stringify(local[k]))continue
    for(const id of before)if(!after.has(id))latest.delete(id)
    for(const id of after)if(!before.has(id))latest.add(id)
    const reordered=base[k].filter(id=>after.has(id)).join()!==local[k].filter(id=>before.has(id)).join()
    current[k]=reordered?[...local[k].filter(id=>latest.has(id)),...[...latest].filter(id=>!after.has(id))]:[...latest]
  }
  for(const k of Object.keys(base) as (keyof State)[]){
    if(['pins','favorites','hidden','auto','alerts','muted'].includes(k))continue
    if(JSON.stringify(base[k])!==JSON.stringify(local[k]))Object.assign(current,{[k]:local[k]})
  }
  return normalize(current)
}

type Orphan={flags:string[],groups:string[],info?:State['info'][number]}
function orphans(storage:Storage,key:string):Record<string,Orphan>{
  const raw=storage.getItem(key+'-orphans')
  if(!raw)return {}
  try{return parseOrphans(raw)}
  catch{
    storage.setItem(key+'-orphans-recovery',raw)
    storage.removeItem(key+'-orphans')
    return {}
  }
}
export function clearSavedExtras(storage:Storage,key:string){
  for(const suffix of ['-recovery','-orphans','-orphans-recovery'])storage.removeItem(key+suffix)
}
function parseOrphans(raw:string):Record<string,Orphan>{
  const entries=JSON.parse(raw)
  ensure(entries&&typeof entries==='object'&&!Array.isArray(entries))
  for(const [id,row] of Object.entries<Orphan>(entries)){
    ensure(Number.isSafeInteger(+id)&&String(+id)===id&&Array.isArray(row.flags)&&Array.isArray(row.groups))
  }
  return entries
}
// Only discard restored entries after saving the active preferences.
export function pruneReturned(storage:Storage,key:string){
  const stash=orphans(storage,key)
  const returned=Object.keys(stash).filter(id=>byId.has(+id))
  if(!returned.length)return
  for(const id of returned)delete stash[id]
  if(Object.keys(stash).length)storage.setItem(key+'-orphans',JSON.stringify(stash))
  else storage.removeItem(key+'-orphans')
}

export function accountState(storage:Storage,key:string):State{
  const raw=storage.getItem(key)
  if(!raw)return initial()
  const preserve=()=>{
    if(storage.getItem(key+'-recovery')!==raw)storage.setItem(key+'-recovery',raw)
  }
  let data
  try{data=JSON.parse(raw)}catch{preserve();return initial()}
  if(!data||typeof data!=='object'||Array.isArray(data)){preserve();return initial()}
  const keep=(id:number)=>byId.has(id)
  const stash=orphans(storage,key)
  const removed:Record<number,Orphan>={}
  const entry=(id:number)=>removed[id]??={flags:[],groups:[]}
  const absent=(id:number)=>Number.isSafeInteger(id)&&id>=0&&!keep(id)
  const flags=['pins','favorites','hidden','auto','alerts','muted']
  for(const field of flags)if(Array.isArray(data[field])){
    for(const id of data[field])if(absent(id))entry(id).flags.push(field)
  }
  if(data.info&&typeof data.info==='object')for(const id of Object.keys(data.info)){
    if(absent(+id)&&String(+id)===id)entry(+id).info=data.info[id]
  }
  const groups:State['groups']=Array.isArray(data.groups)?data.groups:[]
  let migrated=false
  for(const g of groups)if(Array.isArray(g?.ids)){
    for(const id of g.ids)if(absent(id)){
      if(!g.gid){g.gid=crypto.randomUUID();migrated=true}
      entry(id).groups.push(g.gid)
    }
  }
  if(migrated)storage.setItem(key,JSON.stringify(data))
  if(Object.keys(removed).length)storage.setItem(key+'-orphans',JSON.stringify({...stash,...removed}))
  for(const [id,row] of Object.entries(stash)){
    if(!keep(+id)||Array.isArray(data.manual)&&data.manual.includes(+id))continue
    for(const field of flags)if(row.flags.includes(field)&&Array.isArray(data[field])&&!data[field].includes(+id))data[field].push(+id)
    if(row.info&&data.info&&typeof data.info==='object')data.info[id]=row.info
    for(const g of groups)if(g?.gid&&row.groups.includes(g.gid)&&Array.isArray(g.ids)&&!g.ids.includes(+id))g.ids.push(+id)
  }
  for(const field of ['manual','pins','favorites','hidden','auto','alerts','muted']){
    if(Array.isArray(data[field]))data[field]=data[field].filter(keep)
  }
  if(Array.isArray(data.manual))data.manual=[...new Set([...data.manual,...initial().manual])]
  if(Array.isArray(data.groups))for(const g of data.groups)if(Array.isArray(g?.ids))g.ids=g.ids.filter(keep)
  if(data.info&&typeof data.info==='object')for(const k in data.info)if(!keep(+k))delete data.info[k]
  const candidate={...data,live:{},clock:Date.now(),state:'Connected'}
  try{return normalize(candidate)}catch{
    preserve()
    // Only local recovery is tolerant. Imported backups still require strict validation.
    const result=initial()
    for(const field of Object.keys(result) as (keyof State)[]){
      if(!Object.hasOwn(candidate,field))continue
      try{Object.assign(result,{[field]:normalize({schemaVersion:2,[field]:candidate[field]})[field]})}
      catch{ /* Keep this field's default. */ }
    }
    return result
  }
}

export function backup(s:State,account:string){
  const {live,clock,last,step,state,...data}=normalize(s)
  return {version:2,account,data:structuredClone(data)}
}
// Frozen 1.0.0 export fields. Later preferences inherit initial() defaults.
export const requiredV2=Object.freeze((
  'schemaVersion theme cardSize thumbnails compact motion labels offPins badge notify desktop notifyAll notifyFavorites '+
  'notifyPins muted quiet sound tone enableAuto autoEnabled autoBackground autoQuiet from to volume cooldown limit '+
  'interval startup size tab home sort secondary pins favorites hidden alerts auto manual groups info priority offline '+
  'preview showTitle showGame viewers uptime avatars dots background'
).split(' '))
export function restore(input:unknown,account:string,current:State){
  ensure(input&&typeof input==='object')
  const {version,account:owner,data}=input as ReturnType<typeof backup>
  ensure(version===1||version===2)
  ensure(data&&typeof data==='object'&&!Array.isArray(data))
  if(version===1)ensure(data.schemaVersion===undefined||data.schemaVersion===1)
  if(version===2){
    ensure(owner===account&&data.schemaVersion===2)
    for(const k of requiredV2)ensure(Object.hasOwn(data,k))
  }
  // Validate saved references against the original roster before reconciling it.
  const original=data.manual
  ensure(Array.isArray(original)&&original.every(id=>Number.isSafeInteger(id)&&id>=0))
  const roster=new Set(original)
  ensure(roster.size===original.length)
  const keep=(id:number)=>byId.has(id)
  function reconcile(list:number[]){
    ensure(Array.isArray(list)&&list.every(id=>roster.has(id))&&new Set(list).size===list.length)
    return list.filter(keep)
  }
  const next=structuredClone(data)
  for(const k of ['favorites','pins','hidden','alerts','auto','muted'] as const){
    next[k]=reconcile(version===1&&k==='muted'&&!Object.hasOwn(data,k)?[]:data[k])
  }
  next.manual=[...original.filter(keep),...channels.map(c=>c.id).filter(id=>!roster.has(id))]
  ensure(Array.isArray(next.groups))
  for(const g of next.groups)g.ids=reconcile(g.ids)
  ensure(next.info&&typeof next.info==='object'&&!Array.isArray(next.info))
  for(const k of Object.keys(next.info)){
    ensure(String(+k)===k&&roster.has(+k))
    if(!keep(+k))delete next.info[+k]
  }
  const restored=normalize({...next,live:{},clock:Date.now(),step:0,state:'Connected',last:''},true)
  restored.desktop=current.desktop&&restored.desktop
  restored.autoEnabled=current.autoEnabled&&restored.autoEnabled
  return {...restored,live:current.live,state:current.state,clock:current.clock,step:current.step}
}
