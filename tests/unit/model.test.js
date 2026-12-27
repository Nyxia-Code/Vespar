import test from 'node:test'
import assert from 'node:assert/strict'
import {select,initial,refresh,move,toggle,sorts} from '../../src/model.ts'
test('all sort modes stable and unique',()=>{
  const s=initial()
  s.tab='Following'
  for(const [i] of sorts.entries()){
    s.sort=i
    const ids=select(s).map(c=>c.id)
    assert.equal(new Set(ids).size,120)
    assert.deepEqual(ids.slice(0,2),[0,1])
    assert.deepEqual(ids,select(s).map(c=>c.id))
  }
})
test('manual pins, independent favorites and search',()=>{
  const s=initial()
  move(s.pins,1,0)
  toggle(s.favorites,1)
  assert.equal(select(s)[0].id,1)
  assert.equal(select(s,'space crew').length,4)
  toggle(s.hidden,0)
  assert.equal(select(s,'NovaVale').length,0)
})
test('two full rotations keep live total and support empty states',()=>{
  const s=initial()
  for(let i=0;i<240;i++){refresh(s);assert.equal(select(s).length,18)}
  s.state='Nobody live'
  assert.equal(select(s).length,0)
  s.state='No follows'
  s.tab='Following'
  assert.equal(select(s).length,0)
})
test('strict priority disabled and offline favorites',()=>{
  const s=initial()
  s.priority=false
  assert.equal(select(s)[0].id,2)
  s.tab='Favorites'
  assert.equal(select(s).length,4)
  s.offline=false
  assert.equal(select(s).length,3)
})

import {loadState,normalize,merge} from '../../src/state.ts'
import {liveCount} from '../../src/model.ts'
import {existsSync} from 'node:fs'
test('only built UI is loadable, source has no manifest',()=>{
  assert.equal(existsSync('src/manifest.json'),false)
  assert.equal(existsSync('static/manifest.json'),false)
  assert.ok(existsSync('manifest.template.json'))
})
test('broken storage recovers and migrates partial data',()=>{
  for(let raw of ['{not json','{}','undefined','{"tab":"Live","sort":0,"favorites":[1],"pins":[0]}']){
    const s=loadState({getItem:()=>raw,setItem:(_,next)=>raw=next})
    assert.equal(select(s).length,18)
    assert.equal(JSON.parse(raw).schemaVersion,2)
  }
})
test('hidden channels excluded from list and group counts',()=>{
  const s=initial()
  s.hidden=[0]
  assert.equal(liveCount(s),17)
  assert.equal(liveCount(s,s.groups[0].ids),3)
  assert.equal(select(s).length,liveCount(s))
})
test('refresh preserves warnings and advances only demo clock',()=>{
  const s=initial(),clock=s.clock
  s.state='Rate limited'
  for(let i=0;i<150;i++)refresh(s)
  assert.equal(s.state,'Rate limited')
  assert.equal(s.clock,clock+150*60000)
  assert.equal(s.step,30)
})
test('intentional aliases: recent = shortest, oldest = longest',()=>{
  const s=initial()
  const order=sort=>select({...s,sort}).map(c=>c.id)
  assert.deepEqual(order(4),order(7))
  assert.deepEqual(order(5),order(6))
  assert.notDeepEqual(order(4),order(5))
})
test('restore validates group fields and drops unknown keys',()=>{
  const s=initial()
  assert.throws(()=>normalize({},true))
  assert.throws(()=>normalize({...s,volume:-1},true))
  s.groups[0].notify='false'
  assert.throws(()=>normalize(s,true))
  s.groups[0].notify=true
  s.groups[0].name='a'.repeat(80)
  const out=normalize({...s,extra:3},true)
  assert.equal(out.groups[0].name.length,40)
  assert.equal(out.extra,undefined)
})
test('independent settings survive stale dialog saves',()=>{
  const s=initial()
  const next=merge(s,{...s,pins:[7]},{...s,compact:true})
  assert.equal(next.compact,true)
  assert.deepEqual(next.pins,[7])
})

import {accountState,clearSavedExtras} from '../../src/state.ts'
import {useChannels} from '../../src/model.ts'
test('combined filters exclude hidden matches and distinguish offline favorites',()=>{
  const s=initial()
  s.tab='Following'
  assert.deepEqual(select(s,'',null,{status:'Offline',starred:true}).map(c=>c.id),[25])
  assert.deepEqual(select(s,'',null,{starred:true,pinned:true}).map(c=>c.id),[1])
  s.hidden=[1]
  assert.equal(select(s,'',null,{starred:true,pinned:true}).length,0)
})
test('simultaneous pin and favorite edits merge without resurrecting removals',()=>{
  const base=initial(),other=initial(),local=initial()
  other.pins=[1,5]; local.pins.push(7)
  local.favorites.push(8);other.favorites.push(9)
  const next=merge(base,local,other)
  assert.deepEqual(next.pins,[1,5,7])
  assert.ok(next.favorites.includes(8)&&next.favorites.includes(9))
})
test('strict manual ordering, secondary order and nickname sorting',()=>{
  const s=initial()
  s.priority=false;s.sort=8;s.secondary=0
  const ids=select(s,'Star Citizen').map(c=>c.id)
  assert.deepEqual(ids,[0,12])
  s.secondary=1
  assert.deepEqual(select(s,'Star Citizen').map(c=>c.id),[12,0])
  s.sort=2;s.info[5]={nick:'AAA',note:''}
  assert.equal(select(s)[0].id,5)
  s.sort=14;s.tab='Following';move(s.manual,119,0)
  assert.equal(select(s)[0].id,119)
})
test('preferences follow Twitch IDs across renames and remain account scoped',()=>{
  const row={name:'New',login:'new_login',game:'',title:'',language:''}
  useChannels(Array.from({length:350},(_,i)=>({...row,id:800+i})))
  try{
    const s=initial()
    s.tab='Following';s.pins=s.manual.slice(0,300).reverse();s.hidden=[1149];s.favorites=[1100]
    const storage={getItem:k=>k==='a'?JSON.stringify(s):null}
    const restored=accountState(storage,'a')
    assert.deepEqual(select(restored,'new_login').slice(0,300).map(c=>c.id),s.pins)
    assert.deepEqual(accountState(storage,'b').pins,[])
    assert.equal(select(restored).length,349)
  }finally{useChannels()}
})

import {orderedMembers,liveCount as groupCount} from '../../src/model.ts'
test('bulk edit retains manual order without mutating other memberships',()=>{
  const previous=[9,4,2]
  assert.deepEqual(orderedMembers(previous,[2,3,9,6]),[9,2,3,6])
  assert.deepEqual(orderedMembers(previous,[]),[])
  assert.deepEqual(previous,[9,4,2])
})
test('overlapping groups have independent ordering, visibility and live counts',()=>{
  const s=initial()
  s.priority=false
  const [a,b]=s.groups
  a.ids=[24,5,0]
  b.ids=[0,5,24]
  a.sort=14
  b.sort=2
  b.only=true
  assert.deepEqual(select(s,'',a).map(c=>c.id),[24,5,0])
  assert.deepEqual(select(s,'',b).map(c=>c.id),[0,5])
  assert.equal(groupCount(s,a.ids),2)
  s.hidden=[5]
  assert.equal(groupCount(s,a.ids),1)
  delete s.live[0]
  assert.deepEqual(select(s,'',b),[])
  assert.equal(groupCount(s,b.ids),0)
})

import {backup,restore} from '../../src/state.ts'
test('v1 migration keeps layout and preview privacy, rejects unknown versions',()=>{
  const old=normalize({schemaVersion:1,compact:true,preview:false})
  assert.equal(old.thumbnails,false)
  assert.equal(old.compact,true)
  assert.equal(old.schemaVersion,2)
  assert.throws(()=>normalize({schemaVersion:3}))
})
test('versioned preferences exclude credentials and transient data and isolate accounts',()=>{
  const s=initial()
  s.info[0]={nick:'Friend',note:'Remember'}
  const file=backup({...s,desktop:true,autoEnabled:true,token:'secret',theme:'Midnight'},'demo')
  assert.ok(!JSON.stringify(file).includes('secret'))
  assert.ok(!('live' in file.data))
  const out=restore(file,'demo',s)
  assert.equal(out.theme,'Midnight')
  assert.equal(out.info[0].note,'Remember')
  assert.equal(out.autoEnabled||out.desktop,false)
  assert.throws(()=>restore(file,'other',s))
  assert.throws(()=>restore({...file,version:9},'demo',s))
  assert.equal(restore({version:1,data:{...s,schemaVersion:1}},'demo',s).theme,'Purple pearl')
})
test('restore reconciles changed follows and rejects foreign references',()=>{
  const s=initial(),file=backup(s,'demo')
  file.data.manual.pop()
  file.data.manual.push(500)
  file.data.groups[0].ids.push(500)
  const out=restore(file,'demo',s)
  assert.deepEqual(out.manual,s.manual)
  assert.deepEqual(out.groups,s.groups.map(g=>({...g,sort:undefined,closed:false,notify:false,only:false})))
  file.data.hidden=[501]
  assert.throws(()=>restore(file,'demo',s))
})
test('missing follows retain account data through save and group reorder',()=>{
 const db=new Map(),store={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
 try{
  useChannels([{id:9}])
  const s=initial()
  for(const k of ['pins','favorites','hidden','alerts','auto','muted'])s[k]=[9]
  s.info[9]={nick:'x',note:'keep'}
  s.groups=[{name:'A',ids:[9],color:'#aaaaaa',icon:'Orbit'},{name:'B',ids:[],color:'#bbbbbb',icon:'Orbit'}]
  store.setItem('a',JSON.stringify(s))
  useChannels([])
  const absent=accountState(store,'a')
  absent.groups.reverse();absent.groups[1].name='C'
  store.setItem('a',JSON.stringify(absent))
  useChannels([{id:9}])
  const back=accountState(store,'a')
  assert.deepEqual(back.info,s.info)
  for(const k of ['pins','favorites','hidden','alerts','auto','muted'])assert.deepEqual(back[k],[9])
  assert.deepEqual(back.groups.map(g=>g.ids),[[],[9]])
  store.setItem('a',JSON.stringify(initial()))
  clearSavedExtras(store,'a')
  assert.deepEqual(accountState(store,'a').info,{})
 }finally{useChannels()}
})
test('v2 requires the frozen 1.0.0 field set, not later defaults',async()=>{
 const {requiredV2}=await import('../../src/state.ts')
 const file=backup(initial(),'owner')
 assert.ok(requiredV2.every(k=>Object.hasOwn(file.data,k)))
 assert.equal(requiredV2.includes('futureSetting'),false)
 assert.doesNotThrow(()=>restore(file,'owner',initial()))
 delete file.data.pins
 assert.throws(()=>restore(file,'owner',initial()))
})
test('damaged missing-channel data does not block account preferences or reset',()=>{
 const db=new Map([['a',JSON.stringify(initial())],['a-orphans','{'],['a-recovery','old'],['b-orphans','other']])
 const storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
 assert.deepEqual(accountState(storage,'a').pins,initial().pins)
 clearSavedExtras(storage,'a')
 assert.equal(db.has('a-orphans'),false)
 assert.equal(db.has('a-recovery'),false)
 assert.equal(db.get('b-orphans'),'other')
})
