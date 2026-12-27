import test from 'node:test'
import assert from 'node:assert/strict'
import {automation,plan,tabLogin,openStreams} from '../../src/auto.ts'
import {normalize} from '../../src/state.ts'
import {rules} from '../../src/alerts.ts'
import {transitions} from '../../src/monitor.ts'
const uid='7'
function fixture(){
  const s=normalize({auto:[1,2,3],autoEnabled:true})
  const prefs={uid,auto:automation(s),hidden:[],rules:rules(s)}
  const snap={uid,channels:['one','two','three','four'].map((login,i)=>({id:i+1,login,stream:{id:'s'+i,start:100}}))}
  const history=transitions({uid,channels:snap.channels.map(({id})=>({id}))},snap)
  const opened={uid,tabs:{},handled:{}}
  const decide=(boot=false)=>plan(snap,history,prefs,opened,boot,new Date(2026,11,18,23))
  return {prefs,snap,history,opened,decide}
}
test('legacy demo switches cannot authorize opening real tabs',()=>{
  const s=normalize({enableAuto:true,autoBg:false})
  assert.deepEqual(automation(s),{enabled:false,ids:[2],background:true,existing:false,limit:3,respectQuiet:true})
})
test('selection, visibility, startup choice and broadcast claims survive restart',()=>{
  const {prefs,snap,decide,opened,history}=fixture()
  assert.deepEqual(decide(true),[])
  prefs.auto.existing=true
  prefs.hidden=[2]
  assert.deepEqual(decide(true),['one','three'])
  assert.deepEqual(plan(snap,history,prefs,structuredClone(opened),true,new Date()),[])
  snap.channels[0].login='renamed'
  assert.deepEqual(decide(),[])
  snap.channels[0].stream.id='new'
  assert.deepEqual(decide(),['renamed'])
})
test('global off, stale account, malformed logins and quiet hours fail closed',()=>{
  const {prefs,snap,decide}=fixture()
  prefs.auto.enabled=false
  assert.deepEqual(decide(),[])
  prefs.auto.enabled=true
  prefs.uid='other'
  assert.deepEqual(decide(),[])
  prefs.uid=uid
  snap.channels[0].login='../evil'
  prefs.rules.quiet=true
  assert.deepEqual(decide(),[])
  prefs.auto.respectQuiet=false
  assert.deepEqual(decide(),[])
  for(const c of snap.channels)c.stream.id+='next'
  assert.deepEqual(decide(),['two','three'])
})
test('existing stream identification excludes lookalikes and navigation pages',()=>{
  for(const url of ['https://www.twitch.tv/One?x','https://m.twitch.tv/ONE/','https://player.twitch.tv/?channel=one','https://twitch.tv/one'])assert.equal(tabLogin(url),'one')
  for(const url of ['https://twitch.tv.example/one','https://www.twitch.tv/directory/following','https://www.twitch.tv/popout/one/chat','malformed'])assert.equal(tabLogin(url),'')
})
test('all windows, pending URLs, simultaneous limit, background and permission loss',async t=>{
  const {prefs,opened}=fixture(),created=[]
  let allowed=false
  globalThis.chrome={permissions:{contains:async()=>allowed},tabs:{
    query:async()=>[{id:4,windowId:3,url:'https://www.twitch.tv/one'},{id:2,windowId:8,pendingUrl:'https://www.twitch.tv/two'}],
    create:async o=>{created.push(o);return {id:9}}}}
  t.after(()=>delete globalThis.chrome)
  opened.tabs[42]='one'
  prefs.auto.limit=2
  const run=()=>openStreams(['one','two','three','three','four','../evil'],prefs.auto,opened,async()=>{})
  await run()
  assert.equal(created.length,0)
  allowed=true
  await run()
  assert.deepEqual(created,[{url:'https://www.twitch.tv/three',active:false}])
  prefs.auto.background=false
  await run()
  assert.equal(created.at(-1).active,true)
})

test('a loading window that reveals a Twitch URL on recheck blocks a duplicate',async t=>{
  let reads=0,creates=0
  globalThis.chrome={permissions:{contains:async()=>true},tabs:{
    query:async()=>++reads===1?[{id:2,status:'loading'}]:[{id:2,url:'https://www.twitch.tv/one'}],
    create:async()=>{creates++;return {id:3}}}}
  t.after(()=>delete globalThis.chrome)
  const {prefs,opened}=fixture()
  await openStreams(['one'],prefs.auto,opened,async()=>{})
  assert.equal(reads,2)
  assert.equal(creates,0)
})
test('baseline, startup opt-in, offline return, and replacement broadcast',()=>{
  const {snap,prefs,opened}=fixture()
  const baseline=transitions(undefined,snap)
  assert.deepEqual(plan(snap,baseline,prefs,opened,false,new Date()),[])
  prefs.auto.existing=true
  assert.equal(plan(snap,baseline,prefs,opened,true,new Date()).length,3)
  const offline={uid,channels:snap.channels.map(({id})=>({id}))}
  const history=transitions(snap,offline,baseline)
  const back=transitions(offline,snap,history)
  assert.deepEqual(plan(snap,back,prefs,opened,false,new Date()),[])
  snap.channels[0].stream.id='replacement'
  assert.deepEqual(plan(snap,transitions(offline,snap,history),prefs,opened,false,new Date()),['one'])
})
