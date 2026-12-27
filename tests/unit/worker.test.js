import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,useChannels} from '../../src/model.ts'
import {accountState,normalize} from '../../src/state.ts'
import {rules} from '../../src/alerts.ts'
import {automation} from '../../src/auto.ts'
import {requestView,persist} from '../../src/account.ts'
let alarm,store={},receive,removed,alarms={},calls=0
const event={addListener(){}}
const session=()=>({uid:'1',token:'mock',client:'mock',checked:Date.now()})
const send=(action,prefs)=>new Promise(resolve=>receive({action,prefs},{url:'settings.html'},resolve))
globalThis.chrome={
 storage:{local:{async setAccessLevel(){},async get(){return structuredClone(store)},
 async set(data){Object.assign(store,structuredClone(data))},async remove(keys){keys.forEach(k=>delete store[k])}}},
 alarms:{async get(k){return alarms[k]},async create(k,v){alarms[k]=v},async clear(k){delete alarms[k]},onAlarm:{addListener(fn){alarm=fn}}},
 action:{async setBadgeText(){}},permissions:{onAdded:event,onRemoved:{addListener(fn){removed=fn}},async contains(){return false}},
 runtime:{getURL:x=>x,onStartup:event,onInstalled:event,onMessage:{addListener(fn){receive=fn}},sendMessage:m=>send(m.action)},
 identity:{getRedirectURL:()=> 'https://test.chromiumapp.org/twitch',async launchWebAuthFlow({url}){
  const p=new URL(url).searchParams
  return p.get('redirect_uri')+'?code=test&state='+p.get('state')
 }}
}
store.auth=session()
await import('../../src/worker.ts')
const ok=async url=>{calls++;return Response.json({data:url.includes('/users?')?[{id:'1',display_name:'Test'}]:[]})}
test('worker wake restores both alarms without opening a popup',async()=>{
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(alarms.monitor.periodInMinutes,1)
 assert.equal(alarms.validate.periodInMinutes,55)
})
test('manual retry recovers while automatic refresh waits',async()=>{
 store={auth:session(),failures:6}
 globalThis.fetch=async()=>{throw Error('offline')}
 assert.equal((await send('open')).status,'Network failure')
 assert.equal(store.failures,7)
 globalThis.fetch=ok
 await send('open');assert.equal(calls,0)
 assert.equal((await send('refresh')).status,'')
 assert.ok(calls>0);assert.equal(store.failures,0);assert.equal(store.retryAt,0)
})
test('429 reset takes priority over manual retry',async()=>{
 store={auth:session()}
 globalThis.fetch=async()=>new Response(null,{status:429,headers:{'Retry-After':'120'}})
 await send('refresh')
 assert.ok(store.rateLimitUntil>Date.now()+110000)
 globalThis.fetch=ok;calls=0
 assert.equal((await send('refresh')).status,'Rate limited');assert.equal(calls,0)
})
for(const code of [400,401])test('connect failure '+code+' shows sign-in guidance',async()=>{
 store={}
 globalThis.fetch=async url=>code===401&&url.endsWith('/token')?Response.json({access_token:'mock'}):new Response(null,{status:code})
 const result=await send('connect')
 assert.match(result.status,/Sign-in failed/);assert.equal(result.authorized,false);assert.ok(!store.auth)
})
test('malformed settings are ignored and revoked permissions disable both options',async()=>{
 const s=initial(),prefs={uid:'1',hidden:[],badge:true,mode:2,rules:{...rules(s),enabled:true},auto:{...automation(s),enabled:true}}
 store={auth:session(),prefs:{...prefs,hidden:1}}
 globalThis.fetch=ok;assert.equal((await send('refresh')).status,'')
 await send('configure',prefs)
 await send('configure',{...prefs,auto:{enabled:true}})
 assert.deepEqual(store.prefs,prefs)
 removed();await send('open')
 assert.equal(store.prefs.auto.enabled,false);assert.equal(store.prefs.rules.enabled,false)
})
test('bad fields preserve pins, groups, notes and original bytes',()=>{
 const s=initial();s.info[1]={note:'keep',nick:''}
 const raw=JSON.stringify({...s,tone:'Unknown',cooldown:101})
 const data={account:raw}
 const next=accountState({getItem:k=>data[k],setItem:(k,v)=>data[k]=v},'account')
 for(const k of ['pins','groups','info','tone','cooldown'])assert.deepEqual(next[k],normalize(s)[k])
 assert.equal(data['account-recovery'],raw)
})
test('authorized without a snapshot never writes guest preferences',async()=>{
 store={auth:session()}
 globalThis.localStorage={getItem:()=>null,setItem:()=>assert.fail('guest write')}
 await requestView('cached');persist(initial());useChannels()
})
test('expired session remains visible across opens until disconnect',async()=>{
 store={auth:session()}
 let badge
 chrome.action.setBadgeText=async({text})=>{badge=text}
 globalThis.fetch=async()=>new Response(null,{status:401})
 assert.equal((await send('refresh')).status,'Expired')
 assert.equal((await send('open')).status,'Expired')
 assert.equal(badge,'!')
 await send('disconnect')
 assert.equal(badge,'')
 assert.equal(store.expired,undefined)
})
test('hourly validation clears only transient status without changing rate limits',async()=>{
 globalThis.fetch=async()=>Response.json({client_id:'mock',user_id:'1',scopes:['user:read:follows']})
 for(const status of ['Network failure','API failure','Rate limited']){
  store={auth:session(),status,rateLimitUntil:123}
  alarm({name:'validate'})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(store.status,status==='Rate limited'?status:'')
  assert.equal(store.rateLimitUntil,123)
 }
})
