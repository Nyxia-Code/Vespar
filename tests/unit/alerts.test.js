import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../../src/model.ts'
import {normalize} from '../../src/state.ts'
import {eligible,quiet,rules,destination,content} from '../../src/alerts.ts'
import {deliver,listen} from '../../src/desktop.ts'
const state=()=>({...initial(),desktop:true,alerts:[1],favorites:[2],pins:[3]})
const now=Date.now()
const check=(s,entries={})=>eligible(rules(s),s.hidden,[1,2,3,4,4],{1:'a',2:'b',3:'c',4:'d'},{uid:'7',entries},now)
test('legacy demo preference never grants desktop consent',()=>{
  assert.equal(normalize({notify:true}).desktop,false)
  assert.throws(()=>normalize({muted:[-1]}))
  assert.deepEqual(check({...state(),desktop:false,notifyAll:true}),[])
})
test('channel, favorite, pin and overlapping groups combine once, with mute and hide overriding',()=>{
  const s=state()
  assert.deepEqual(check(s),[1])
  s.notifyFavorites=true
  s.notifyPins=true
  s.groups=[{notify:true,ids:[1,4]},{notify:true,ids:[4]}]
  assert.deepEqual(check(s),[1,2,3,4])
  s.hidden=[1];s.muted=[4];s.notifyAll=true
  assert.deepEqual(check(s),[2,3])
})
test('quiet hours use local time with inclusive start and exclusive end',()=>{
  const r={...rules(state()),quiet:true,from:'22:00',to:'08:00'}
  const at=(h,m=0)=>quiet(r,new Date(2026,5,1,h,m))
  assert.deepEqual([at(21,59),at(22),at(0),at(7,59),at(8)],[false,true,true,true,false])
  r.from='07:00'
  assert.equal(at(7),true)
  assert.equal(at(0),false)
  r.to=r.from
  assert.equal(at(12),true)
})
test('cooldown boundary and stored broadcast key survive restarts',()=>{
  const s=state()
  assert.deepEqual(check(s,{1:{key:'a',at:0}}),[])
  assert.deepEqual(check(s,{1:{key:'old',at:now-179999}}),[])
  assert.deepEqual(check(s,{1:{key:'old',at:now-180000}}),[1])
})
test('summary and channel click targets are account scoped',()=>{
  assert.match(content([{name:'One'},{name:'Two'}]).message,/One, Two/)
  assert.equal(destination('vespar:7:-:x','7'),'https://www.twitch.tv/directory/following/live')
  assert.equal(destination('vespar:7:abc:x','8'),undefined)
  assert.equal(destination('vespar:7:../bad:x','7'),undefined)
})
test('desktop payload, image fallback, silent default and click handling',async t=>{
  let click,opened,cleared,created
  globalThis.chrome={runtime:{getURL:p=>'local/'+p},tabs:{async create({url}){opened=url}},
    notifications:{onClicked:{addListener(fn){click=fn}},async clear(id){cleared=id},async getPermissionLevel(){return 'granted'},
      async create(id,o){if(o.iconUrl.startsWith('https'))throw Error();created={id,...o}}}}
  t.after(()=>delete globalThis.chrome)
  listen(async()=>'7')
  const channel={name:'Demo',login:'demo',picture:'https://static-cdn.jtvnw.net/test.png',game:'Game',title:'Title',stream:{views:12}}
  assert.equal(await deliver('7',[channel],0),'Notification sent')
  assert.equal(created.iconUrl,'local/icon.png')
  assert.equal(created.silent,true)
  assert.match(created.message,/Game.*Title.*12 viewers/)
  click(created.id)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(cleared,created.id)
  assert.equal(opened,'https://www.twitch.tv/demo')
  chrome.notifications.getPermissionLevel=async()=>'denied'
  assert.match(await deliver('7',[channel],0),/Allow notifications/)
})

import {patterns} from '../../static/tones.js'
test('six distinct tones, legacy default, backup validation and worker selection',()=>{
  assert.equal(normalize({sound:true}).tone,'Classic chime')
  assert.equal(new Set(Object.values(patterns).map(p=>JSON.stringify(p))).size,6)
  for(const tone of Object.keys(patterns)){
    const s=normalize({tone,sound:true,volume:65})
    assert.equal(rules(s).tone,tone)
    assert.equal(rules(s).volume,65)
    assert.equal(rules({...s,sound:false}).volume,0)
  }
  assert.throws(()=>normalize({tone:'unknown'}))
})
