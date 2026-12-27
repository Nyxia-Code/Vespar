import test from 'node:test'
import assert from 'node:assert/strict'
import {authorize,validate,snapshot,scope} from '../../src/twitch.ts'
import {useChannels,initial,select} from '../../src/model.ts'
import {accountState} from '../../src/state.ts'
const client='5p2y62vjg6i0xbu4airmdih6hzw116',redirect='https://example.chromiumapp.org/twitch'
const session={client,token:crypto.randomUUID(),uid:'7'}
const response=(data,status=200)=>new Response(JSON.stringify(data),{status})
test('OAuth rejects wrong state, duplicate state, wrong path or origin before exchange',async()=>{
 for(const path of ['?state=wrong','?state=S&state=S','/other?state=S','https://elsewhere.invalid/?state=S']){
  await assert.rejects(authorize(client,redirect,async url=>{
    const state=new URL(url).searchParams.get('state')
    return (path.startsWith('https')?'':redirect)+path.replaceAll('S',state)+'&code=x'
  }),/redirect/)
 }
})
test('validation rejects wrong client, scope, or user',async t=>{
 for(const mismatch of [{client_id:'other'},{user_id:'8'},{scopes:[]},{scopes:[scope,'extra']}]){
   t.mock.method(globalThis,'fetch',async()=>response({client_id:client,user_id:'7',scopes:[scope],...mismatch}))
   await assert.rejects(validate({...session}),/Expired/)
   t.mock.restoreAll()
 }
})
test('pagination, 100-user batching, cache, deduplication, 2100 channels and stable IDs',async t=>{
 const rows=Array.from({length:2100},(_,i)=>({broadcaster_id:String(500000+i),broadcaster_name:'Tester'+i,broadcaster_login:'tester'+i,followed_at:new Date(1000000000000-i*1000).toISOString()}))
 let users=0,streams=0,follows=0
 t.mock.method(globalThis,'fetch',async(url,init)=>{
   const u=new URL(url),params=u.searchParams,i=Number(params.get('after')||0)
   assert.equal(init.headers['Client-Id'],client)
   if(u.pathname.endsWith('/users')){
     users++
     const ids=params.getAll('id')
     assert.ok(ids.length<=100)
     return response({data:ids.map(id=>({id,display_name:'Tester',profile_image_url:'https://static-cdn.jtvnw.net/test.png'}))})
   }
   if(u.pathname.endsWith('/channels/followed')){
     follows++
     return response({data:rows.slice(i,i+100),pagination:i+100<rows.length?{cursor:String(i+100)}:{}})
   }
   streams++
   const stream={id:'999',game_id:'10',user_id:'500000',started_at:new Date().toISOString(),viewer_count:150000,game_name:'Music',title:'Test',language:'en'}
   return response({data:[stream],pagination:i?{}:{cursor:'1'}})
 })
 const first=await snapshot(session)
 assert.equal(first.channels.length,2100)
 assert.equal(first.channels[0].stream.views,150000)
 assert.equal(first.channels[0].stream.gameId,'10')
 await snapshot(session,first)
 assert.deepEqual([follows,users,streams],[21,22,4])
 useChannels(first.channels)
 try{
   const s=initial();s.tab='Following'
   const start=performance.now()
   assert.equal(select(s).length,2100)
   console.log('2100-channel sort in ms',Math.round(performance.now()-start))
   const storage={getItem:k=>k==='test'?JSON.stringify({...s,pins:[500001,500002]}):null,setItem(){}}
   useChannels(first.channels.slice(2))
   assert.deepEqual(accountState(storage,'test').pins,[500002])
 }finally{useChannels()}
})
test('rate limits, revoked authorization, network failure and repeated cursor are bounded',async t=>{
 for(const [status,error] of [[429,/Rate limited/],[401,/Expired/],[500,/API failure/],[0,/Network failure/],[200,/Invalid Twitch/]]){
  t.mock.method(globalThis,'fetch',async()=>{if(!status)throw Error();return response({data:[],pagination:{cursor:'loop'}},status)})
  await assert.rejects(snapshot(session),error)
  t.mock.restoreAll()
 }
})
test('worker connects with PKCE, isolates tokens, caches, refreshes, revokes and clears storage',async t=>{
 let listener,alarm,launch,challenge,rate=false,batches=0,revoked=false,refreshes=0,invalid=false
 const store={}
 const event={addListener(){}}
 globalThis.chrome={
   identity:{getRedirectURL:()=>redirect,launchWebAuthFlow:async({url})=>{
     launch=new URL(url).searchParams;challenge=launch.get('code_challenge')
     return redirect+'?state='+launch.get('state')+'&code=localtest'
   }},
   runtime:{getURL:s=>'chrome-extension://test/'+s,onMessage:{addListener(fn){listener=fn}},onStartup:event,onInstalled:event},
   storage:{local:{async setAccessLevel(o){assert.equal(o.accessLevel,'TRUSTED_CONTEXTS')},async get(){return structuredClone(store)},async set(o){Object.assign(store,structuredClone(o))},async remove(keys){keys.forEach(k=>delete store[k])}}},
   action:{async setBadgeText(){}},alarms:{async get(){},async clear(){},create(){},onAlarm:{addListener(fn){alarm=fn}}}
 }
 let offline=false
 let badVerifier=false
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  const path=new URL(url).pathname
  if(path.endsWith('/token')){
    if(init.body.has('client_secret'))badVerifier=true
    if(init.body.has('code_verifier')){
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(init.body.get('code_verifier')))
      if(Buffer.from(hash).toString('base64url')!==challenge)badVerifier=true
    }else{refreshes++;invalid=false}
    return response({access_token:crypto.randomUUID(),refresh_token:crypto.randomUUID()})
  }
  if(path.endsWith('/validate'))return response({client_id:client,user_id:'7',scopes:[scope],expires_in:7200},invalid?401:200)
  if(path.endsWith('/revoke')){revoked=true;return response({})}
  if(path.endsWith('/users'))return response({data:[{id:'7',display_name:'Test'}]})
  if(offline)throw Error("offline")
  batches++
  return response({data:[]},rate?429:200)
 })
 await import('../../src/worker.ts')
 const sender={url:'chrome-extension://test/settings.html'}
 const run=action=>new Promise(resolve=>listener({action},sender,resolve))
 assert.equal(listener({action:'connect'},{url:'https://invalid.test'},()=>{}),false)
 assert.equal(listener(null,sender,()=>{}),false)
 assert.equal(listener({action:'disconnect'},{url:'chrome-extension://test/popup.html'},()=>{}),false)
 const v=await run('connect')
 assert.equal(v.snapshot.name,'Test')
 assert.equal(launch.get('client_id'),client)
 assert.equal(launch.get('scope'),scope)
 assert.equal(launch.get('code_challenge_method'),'S256')
 assert.ok(!badVerifier)
 assert.ok(!JSON.stringify(v).includes(store.auth.token))
 await run('open');assert.equal(batches,2)
 rate=true
 const failed=await run('refresh')
 assert.equal(failed.status,'Rate limited')
 assert.equal(failed.snapshot.name,'Test')
 rate=false;invalid=true;alarm({name:'validate'});await run('configure')
 await run('open');assert.equal(refreshes,1)
 const previous=structuredClone(store.cache)
 const before=batches
 await run('refresh')
 assert.equal(batches,before,'retry deadline survives validation')
 store.retryAt=0
 store.rateLimitUntil=0
 offline=true
 assert.equal((await run('refresh')).status,'Network failure')
 assert.deepEqual(store.cache,previous)
 assert.equal(store.failures,2)
 offline=false
 store.retryAt=0
 store.cache.at-=3600000
 alarm({name:'monitor'})
 alarm({name:'monitor'})
 await run('configure')
 assert.equal(store.failures,0)
 assert.equal(store.status,'')
 assert.equal(batches,before+1,'missed alarms coalesce')
 assert.ok(store.cache.at>=previous.at)
 await run('disconnect')
 assert.ok(revoked&&!store.auth&&!store.cache)
 await run('connect')
 assert.ok(store.auth)
 delete globalThis.chrome
})

import {periods,due,retryTime,transitions} from '../../src/monitor.ts'
test('all refresh modes handle a missed alarm after sleep without catch-up polling',()=>{
  assert.deepEqual(periods,[1,.5,2,5,0])
  for(const [mode,period] of periods.entries()){
    assert.equal(due(0,mode,3600000),period>0)
    assert.equal(due(3600000,mode,3600001),false)
    if(period)assert.equal(due(0,mode,period*60000),true)
  }
})
test('broadcast baseline, direct replacement, offline, reconnect and account isolation',()=>{
  const snap=(id,start=1)=>({uid:'7',at:1,channels:[{id:3,stream:id?{id,start}:undefined}]})
  const a=snap('A'),b=snap('B'),off=snap()
  let h=transitions(undefined,a)
  assert.deepEqual(h.started,[])
  h=transitions(a,b,h)
  assert.deepEqual(h.started,[3])
  h=transitions(b,off,h)
  assert.deepEqual(h.ended,[3])
  h=transitions(off,b,structuredClone(h))
  assert.deepEqual(h.started,[])
  assert.deepEqual(transitions(b,snap('B',2),h).started,[3])
  assert.deepEqual(transitions(off,{...a,uid:'9'},h).started,[])
})
test('backoff grows, caps and honors Twitch reset and Retry-After',async t=>{
  assert.deepEqual([0,1,2,20].map(i=>retryTime(0,i)),[30000,60000,120000,900000])
  const reset=Math.ceil(Date.now()/1000)+3600
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:429,headers:{'Ratelimit-Reset':String(reset),'Retry-After':'90'}}))
  await assert.rejects(snapshot(session),e=>retryTime(0,0,e.retryAt)===reset*1000)
})

test('partial follow lists and invalid pagination never commit an offline snapshot',async t=>{
  for(const page of [{data:[],total:1},{data:[],pagination:{cursor:false}},{data:[],pagination:[]}]){
    t.mock.method(globalThis,'fetch',async()=>response(page))
    await assert.rejects(snapshot(session),/Invalid Twitch response/)
    t.mock.restoreAll()
  }
})

test('missing profile pictures stay cached across live polls and logins update',async t=>{
  let users=0
  t.mock.method(globalThis,'fetch',async url=>{
    const path=new URL(url).pathname
    if(path.endsWith('/users')){
      users++
      return response({data:[{id:'7',display_name:'Owner'}]})
    }
    if(path.endsWith('/channels/followed'))return response({data:[{broadcaster_id:'34',broadcaster_login:'original',broadcaster_name:'Original',followed_at:new Date().toISOString()}]})
    return response({data:[{id:'8',user_id:'34',user_login:'renamed',user_name:'Renamed',viewer_count:1,started_at:new Date().toISOString()}]})
  })
  const first=await snapshot(session)
  const next=await snapshot(session,first)
  assert.equal(next.channels[0].login,'renamed')
  assert.equal(next.channels[0].game,'')
  assert.equal(users,1)
})
test('timeouts preserve prior cached stream data and fail without retry loops',async t=>{
  const previous={uid:'7',at:Date.now(),metadataAt:Date.now(),profilesAt:Date.now(),channels:[]}
  const before=structuredClone(previous)
  let requests=0
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    requests++
    assert.ok(init.signal instanceof AbortSignal)
    throw new DOMException('Timed out','TimeoutError')
  })
  await assert.rejects(snapshot(session,previous),/Network failure/)
  assert.deepEqual(previous,before)
  assert.equal(requests,1)
})
test('invalid rows do not discard valid follows or streams',async t=>{
 const date=new Date().toISOString()
 t.mock.method(globalThis,'fetch',async url=>url.includes('/users?')?response({data:[{id:'7',display_name:'Owner'}]}):
 url.includes('/channels/')?response({total:3,data:[null,{broadcaster_id:'3',broadcaster_login:'',followed_at:date},{broadcaster_id:'4',broadcaster_login:'good',followed_at:date}]}):
 response({data:[{},null,{id:'1',user_id:'4',viewer_count:1,started_at:date},{user_id:'4'}]}))
 const {channels}=await snapshot(session)
 assert.equal(channels.length,1)
 assert.equal(channels[0].stream.id,'1')
})
test('newly followed live channel is a baseline',()=>{
 const live={uid:'1',at:2,channels:[{id:2,stream:{id:'s',start:1}}]}
 assert.deepEqual(transitions({...live,channels:[]},live).started,[])
 assert.deepEqual(transitions({...live,channels:[{id:2}]},live).started,[2])
})
