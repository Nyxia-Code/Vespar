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
  const raw=value as Record<string,unknown>
  ensure(raw.schemaVersion===undefined||raw.schemaVersion===1)
  if(backup)for(const k of ['tab','live','info','groups','favorites','pins','manual','state','sort','secondary','hidden','alerts','auto','step'])ensure(Object.hasOwn(raw,k))
  const d=initial()
  for(const k of Object.keys(d) as (keyof State)[]){
    if(!Object.hasOwn(raw,k))continue
    ensure(typeof raw[k]===typeof d[k])
    Object.assign(d,{[k]:raw[k]})
  }
  for(const k of ['manual','pins','hidden','auto','favorites','alerts'] as const)ids(d[k])
  ensure(d.manual.length===channels.length&&tabs.includes(d.tab))
  for(const k of ['state','home','interval','size','startup'] as const)ensure(choices[k].includes(d[k]))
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
  d.groups=d.groups.map(g=>{
    ensure(typeof g.name==='string'&&g.name.trim()&&typeof g.color==='string'&&/^#[a-f0-9]{6}$/i.test(g.color)&&symbols.includes(g.icon))
    ensure(g.sort===undefined||order(g.sort))
    for(const flag of [g.closed,g.only,g.notify])ensure(flag===undefined||typeof flag==='boolean')
    return {name:g.name.trim().slice(0,40),ids:ids(g.ids),color:g.color,icon:g.icon,sort:g.sort===undefined?undefined:canonical(g.sort),closed:!!g.closed,only:!!g.only,notify:!!g.notify}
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
  for(const k of ['pins','favorites','hidden','auto','alerts'] as const){
    const before=new Set(base[k]),after=new Set(local[k]),latest=new Set(current[k])
    if(JSON.stringify(base[k])===JSON.stringify(local[k]))continue
    for(const id of before)if(!after.has(id))latest.delete(id)
    for(const id of after)if(!before.has(id))latest.add(id)
    const reordered=base[k].filter(id=>after.has(id)).join()!==local[k].filter(id=>before.has(id)).join()
    current[k]=reordered?[...local[k].filter(id=>latest.has(id)),...[...latest].filter(id=>!after.has(id))]:[...latest]
  }
  for(const k of Object.keys(base) as (keyof State)[]){
    if(['pins','favorites','hidden','auto','alerts'].includes(k))continue
    if(JSON.stringify(base[k])!==JSON.stringify(local[k]))Object.assign(current,{[k]:local[k]})
  }
  return normalize(current)
}

export function accountState(storage:Storage,key:string):State{
  const state=initial()
  try{
    const data=JSON.parse(storage.getItem(key)??'{}')
    const keep=(id:number)=>byId.has(id)
    for(const field of ['manual','pins','favorites','hidden','auto','alerts']){
      if(data[field])data[field]=data[field].filter(keep)
    }
    if(data.manual)data.manual=[...new Set([...data.manual,...state.manual])]
    for(const g of data.groups??[])g.ids=g.ids.filter(keep)
    for(const k in data.info)if(!keep(+k))delete data.info[k]
    return normalize({...data,live:{},clock:Date.now(),state:'Connected'})
  }catch{return state}
}
