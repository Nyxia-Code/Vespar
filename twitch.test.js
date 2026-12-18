import test from 'node:test'
import assert from 'node:assert/strict'
import {authorize,validate,snapshot,scope} from './src/twitch.ts'
import {useChannels,initial,select} from './src/model.ts'
import {accountState} from './src/state.ts'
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
   const storage={getItem:()=>JSON.stringify({...s,pins:[500001,500002]})}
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
   alarms:{create(){},onAlarm:{addListener(fn){alarm=fn}}}
 }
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
  batches++
  return response({data:[]},rate?429:200)
 })
 await import('./src/worker.ts')
 const sender={url:'chrome-extension://test/settings.html'}
 const run=action=>new Promise(resolve=>listener({action},sender,resolve))
 assert.equal(listener({action:'connect'},{url:'https://invalid.test'},()=>{}),false)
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
 rate=false;invalid=true;alarm({name:'validate'})
 await run('open');assert.equal(refreshes,1)
 await run('disconnect')
 assert.ok(revoked&&!store.auth&&!store.cache)
 await run('connect')
 assert.ok(store.auth)
 delete globalThis.chrome
})
