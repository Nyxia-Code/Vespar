export const scope='user:read:follows'
const oauth='https://id.twitch.tv/oauth2/'
export type Session={client:string,token:string,refresh:string,uid:string,checked:number,expires:number}
export type Channel={id:number,name:string,login?:string,game:string,title:string,language:string,followed?:number,picture?:string,stream?:{id:string,gameId:string,thumbnail:string,start:number,views:number}}
export type Snapshot={uid:string,name:string,picture:string,channels:Channel[],at:number,metadataAt:number,profilesAt:number}
export type View={status:string,snapshot?:Snapshot,authorized:boolean}
export class Failure extends Error { retryAt=0 }
function check(ok:unknown,message='Invalid Twitch response'):asserts ok{
  if(!ok)throw new Failure(message)
}
const encode=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const nonce=()=>encode(crypto.getRandomValues(new Uint8Array(32)))
export async function authorize(client:string,redirect:string,launch:(url:string)=>Promise<string>){
  check(/^[a-z0-9]{10,64}$/i.test(client),'Enter the public Client ID from Twitch.')
  const verifier=nonce(),state=nonce()
  const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
  const params=new URLSearchParams({client_id:client,redirect_uri:redirect,response_type:'code',scope,state,code_challenge:challenge,code_challenge_method:'S256',force_verify:'true'})
  const returned=await launch(oauth+'authorize?'+params).catch(()=>{throw new Failure('Sign-in closed or blocked. Check the registered redirect URL.')})
  check(returned,'Sign-in canceled')
  const cb=new URL(returned),expected=new URL(redirect)
  check(cb.origin===expected.origin&&cb.pathname===expected.pathname&&!cb.hash&&cb.searchParams.getAll('state').length===1&&cb.searchParams.get('state')===state,'Invalid sign-in redirect')
  const code=cb.searchParams.get('code')
  check(code&&cb.searchParams.getAll('code').length===1&&!cb.searchParams.has('error'),'Authorization declined')
  return exchange(client,{grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:redirect})
}
async function request(url:string,init:RequestInit){
  const r=await fetch(url,{...init,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)}).catch(()=>{throw new Failure('Network failure')})
  if(r.status===429){
    const failure=new Failure('Rate limited')
    const reset=Number(r.headers.get('Ratelimit-Reset'))*1000
    const retry=r.headers.get('Retry-After')
    failure.retryAt=Math.max(Number.isFinite(reset)?reset:0,
      retry?(Number.isFinite(+retry)?Date.now()+1000*Number(retry):Date.parse(retry)||0):0)
    throw failure
  }
  if(!r.ok)throw new Failure(r.status===401?'Expired':r.status===400&&url===oauth+'token'?'Sign-in expired or invalid':'API failure')
  return r
}
async function exchange(client:string,body:Record<string,string>){
  const data=await (await request(oauth+'token',{method:'POST',body:new URLSearchParams({...body,client_id:client})})).json()
  check(typeof data.access_token==='string'&&data.access_token)
  return {client,token:data.access_token as string,refresh:String(data.refresh_token||body.refresh_token||''),uid:'',checked:0,expires:0}
}
export async function validate(s:Session){
  const v=await (await request(oauth+'validate',{headers:{Authorization:'OAuth '+s.token}})).json()
  check(v.client_id===s.client&&/^\d+$/.test(v.user_id)&&(!s.uid||v.user_id===s.uid)&&Array.isArray(v.scopes)&&v.scopes.length===1&&v.scopes.includes(scope),'Expired')
  s.uid=v.user_id;s.checked=Date.now();s.expires=v.expires_in?s.checked+1000*v.expires_in:0
  return s
}
export async function renew(s:Session){
  check(s.refresh,'Expired')
  const next=await exchange(s.client,{grant_type:'refresh_token',refresh_token:s.refresh})
  next.uid=s.uid
  return next
}
export async function revoke(s:Session){
  await request(oauth+'revoke',{method:'POST',body:new URLSearchParams({client_id:s.client,token:s.token})})
}
type Row=Record<string,string|number>
function str(x:unknown){return typeof x==='string'?x:''}
function image(x:unknown){
  const url=str(x)
  return /^https:\/\/(?:static-cdn|static)\.jtvnw\.net\//.test(url)?url:''
}
async function pages(s:Session,path:string,params:URLSearchParams){
  const rows:Row[]=[],seen=new Set<string>()
  for(;;){
    const res=await request('https://api.twitch.tv/helix/'+path+'?'+params,{headers:{Authorization:'Bearer '+s.token,'Client-Id':s.client}})
    const page=await res.json()
    check(Array.isArray(page.data)&&(page.pagination===undefined||page.pagination&&typeof page.pagination==='object'&&!Array.isArray(page.pagination)))
    rows.push(...page.data)
    const after=page.pagination?.cursor
    if(after===undefined||after===''){
      if(path==='channels/followed'&&page.total!==undefined)check(rows.length>=page.total)
      return rows.filter(row=>row&&typeof row==='object'&&!Array.isArray(row))
    }
    check(typeof after==='string'&&!seen.has(after))
    seen.add(after);params.set('after',after)
  }
}
export async function snapshot(s:Session,prev?:Snapshot,full=false):Promise<Snapshot>{
  const at=Date.now(),params=()=>new URLSearchParams({user_id:s.uid,first:'100'})
  const cached=prev?.uid===s.uid?prev:undefined
  const reuse=cached&&!full&&at-cached.metadataAt<900000
  const follows=reuse?cached.channels:await pages(s,'channels/followed',params()).then(rows=>rows.map(r=>({
    id:Number(r.broadcaster_id),name:str(r.broadcaster_name),login:str(r.broadcaster_login),followed:Date.parse(str(r.followed_at))
  })))
  const profiles=new Map<number,string>()
  if(cached&&at-cached.profilesAt<86400000)for(const c of cached.channels)profiles.set(c.id,c.picture??'')
  const valid=follows.filter(c=>Number.isSafeInteger(c.id)&&c.id>0&&/^[a-z0-9_]{1,25}$/i.test(c.login||'')&&Number.isFinite(c.followed))
  const unique=new Map(valid.map(c=>[c.id,c]))
  const ids=[...unique.keys()].filter(id=>!profiles.has(id))
  let name=cached?.name||'',picture=cached?.picture||''
  if(!reuse||ids.length){
    ids.unshift(Number(s.uid))
    for(let i=0;i<ids.length;i+=100){
      const query=new URLSearchParams()
      for(const id of ids.slice(i,i+100))query.append('id',String(id))
      for(const r of await pages(s,'users',query)){
        profiles.set(Number(r.id),image(r.profile_image_url))
        if(r.id===s.uid){name=str(r.display_name);picture=image(r.profile_image_url)}
      }
    }
    check(name)
  }
  const streams=new Map((await pages(s,'streams/followed',params())).filter(r=>
    /^\d+$/.test(str(r.user_id))&&str(r.id)&&Number.isFinite(Date.parse(str(r.started_at)))&&
    Number.isSafeInteger(r.viewer_count)&&Number(r.viewer_count)>=0&&
    (r.user_login===undefined||/^[a-z0-9_]{1,25}$/i.test(str(r.user_login)))
  ).map(r=>[Number(r.user_id),r]))
  const channels=Array.from(unique.values(),c=>{
    const r=streams.get(c.id)
    const ch:Channel={id:c.id,name:c.name,login:c.login,followed:c.followed,picture:profiles.get(c.id),game:'',title:'',language:''}
    if(r){
      if(r.user_login){
        check(/^[a-z0-9_]{1,25}$/i.test(str(r.user_login)))
        ch.login=str(r.user_login)
        ch.name=str(r.user_name)||ch.name
      }
      ch.game=str(r.game_name);ch.title=str(r.title);ch.language=str(r.language)
      ch.stream={id:str(r.id),gameId:str(r.game_id),thumbnail:image(r.thumbnail_url),start:Date.parse(str(r.started_at)),views:Number(r.viewer_count)}
      check(ch.stream.id&&Number.isFinite(ch.stream.start)&&Number.isInteger(ch.stream.views))
    }
    return ch
  })
  return {uid:s.uid,name,picture,channels,at,metadataAt:reuse?cached.metadataAt:at,profilesAt:cached&&at-cached.profilesAt<86400000?cached.profilesAt:at}
}
