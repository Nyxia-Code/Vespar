import {origins} from './auto.ts'
import {playTone} from '../static/tones.js'
import {due} from './monitor.ts'
import {configure,watch,view,key,read,persist,requestView,busy} from './account.ts'
import {byId,demo,useChannels,matches,type Filters} from './model.ts'
import {backup,restore,merge} from './state.ts'
import {states,choices,symbols,liveCount,channels,initial,select,sorts,tabs,refresh,toggle,move,orderedMembers} from './model.ts'
import type {State,Group} from './model.ts'
const $=(q:string)=>document.querySelector<HTMLElement>(q)!
const main=$('main'), dlg=document.querySelector('dialog')!
const api=(globalThis as typeof globalThis & {chrome?:{
 permissions:{onRemoved:{addListener(fn:()=>void):void},contains(o:{permissions?:string[],origins?:string[]}):Promise<boolean>,request(o:{permissions?:string[],origins?:string[]}):Promise<boolean>},
 tabs?:{create(o:{url:string,active:boolean}):void},runtime?:{getManifest():{version:string},sendMessage(o:{action:string}):Promise<{status:string}>,openOptionsPage():void}
}}).chrome
type Flag='pins'|'favorites'|'alerts'|'auto'|'hidden'
const flag=(key:string):key is Flag=>Object.hasOwn(flags,key)
const element=(e:Event)=>e.target as HTMLElement
const settings=document.body.classList.contains('settings')
function recover(){
  if(dlg.open)dlg.close()
  const reset=demo&&key==='vesper'
  main.innerHTML='<div class="empty"><h3>Something went wrong</h3><button class="accent" id="recover">'+(reset?'Reset demo data':'Reload Vespar')+'</button></div>'
  document.getElementById('recover')!.onclick=()=>{
    if(reset)localStorage.removeItem('vesper')
    location.reload()
  }
}
let starting=true
function reportFailure(){
  console.error('Vespar encountered an unexpected error')
  if(starting)recover()
}
window.addEventListener('error',reportFailure)
window.addEventListener('unhandledrejection',reportFailure)
function hashPage(){
  try{return decodeURIComponent(location.hash.slice(1))||'General'}catch{return 'General'}
}
useChannels([])
let s=read(),base=structuredClone(s),q='',page=hashPage(),timer=0,drag:HTMLElement|null=null,origin=''
if(!settings&&s.home!=='Last used')s.tab=s.home
const esc=(x:unknown)=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const icon=(n:string)=>n?`<svg aria-hidden="true"><use href="#${esc(n)}"/></svg>`:''
function pressed(action:string){
  const [key,arg]=action.split(':')
  if(key==='page'&&arg===page)return 'aria-current="page"'
  if(key==='tab')return 'aria-pressed="'+(s.tab===tabs[+arg])+'"'
  if(flag(key))return 'aria-pressed="'+s[key].includes(+arg)+'"'
  return ''
}
const btn=(action:string,label:string,i='',cls='',content='')=>`<button type="button" data-act="${esc(action)}" ${pressed(action)} aria-label="${esc(label)}" title="${esc(label)}" class="${cls}">${icon(i)}${content||(!i?esc(label):'')}</button>`
const opt=(list:string[],v:unknown)=>list.map((a,i)=>`<option ${['Recently live','Oldest live'].includes(a)?'hidden':''} ${(typeof v==='number'?i:a)===v?'selected':''}>${esc(a==='Shortest live'?'Shortest live / newest':a==='Longest live'?'Longest live / oldest':a)}</option>`).join('')
const brand=`<img width="32" src="mark.svg" alt=""><b class="brand">Vespar</b>`

const pages={'General':'Settings','Twitch Account':'User',Appearance:'Palette',Sorting:'ArrowDownUp',Notifications:'Bell','Auto-open':'ExternalLink',Groups:'LayoutGrid',Channels:'Users',Privacy:'Shield','Backup and Restore':'Download',About:'Info'}
const flags={pins:['Pin','Pin channel','Unpin channel'],favorites:['Star','Favorite','Remove favorite'],alerts:['Bell','Enable notifications','Disable notifications'],auto:['ExternalLink','Enable auto-open','Disable auto-open'],hidden:['EyeOff','Hide channel','Unhide channel']}

const rows:Record<string,Record<string,string>>={
General:{home:'Open on',background:'Open streams in background',interval:'Refresh mode',badge:'Show live count on toolbar'},
Appearance:{theme:'Theme',cardSize:'Card size',thumbnails:'Stream thumbnails',compact:'Compact cards',size:'Text size',motion:'Reduce motion',preview:'Stream previews',showTitle:'Stream title',showGame:'Game',viewers:'Viewers',uptime:'Uptime',avatars:'Avatars',dots:'Live dots',labels:'Group labels'},
Sorting:{sort:'Primary',secondary:'Then by',priority:'Pins and favorites first',offline:'Offline favorites',offPins:'Offline pins on Live'},
Notifications:{desktop:'Desktop notifications',notifyAll:'All followed channels',notifyFavorites:'Favorites',notifyPins:'Pinned channels',quiet:'Quiet hours',from:'Start',to:'End',sound:'Play notification sound',tone:'Alert sound',volume:'Volume',cooldown:'Cooldown (minutes)'},
'Auto-open':{autoEnabled:'Enable auto-open',autoBackground:'Open in background',limit:'Maximum automatic tabs',startup:'On browser startup',autoQuiet:'Respect quiet hours'},
'Twitch Account':{state:'Preview state'}}
function toast(t:string){
  $('output').textContent=t
  clearTimeout(timer)
  timer=setTimeout(()=>$('output').textContent='',5000)
}
function save(replace=false){
  if(!replace){const current=read();s=merge(base,s,current);if(!demo){s.live=current.live;s.clock=current.clock;s.state=current.state}}
  base=structuredClone(s)
  persist(s)
  configure(s)
}
function count(){return liveCount(s)}
function avatar(id:number){
  const picture=id===-1?view.snapshot?.picture:byId.get(id)?.picture
  if(!demo&&picture&&/^https:\/\/static(?:-cdn)?\.jtvnw\.net\//.test(picture))return `<span class="avatar"><img loading="lazy" referrerpolicy="no-referrer" width="100%" height="100%" alt="" src="${esc(picture)}"></span>`
  if(id<0)id=6
  const hue=[256,335,184,107,27,210,314,12][id%8]
  const art=[
    '',
    '<path fill="#ffecd7" d="M29 5a17 17 0 1 0 12 29A19 19 0 0 1 29 5"/><path fill="#fff" d="M34 7l2 7 6 2-6 2-2 6-2-6-6-2 6-2Z"/>',
    '<path fill="#101428" d="M4 7l20 11L44 7l-7 27-13 9-14-9Z"/><path fill="white" d="M11 19l10 5-2 5Zm26 0-10 5 2 5Z"/>',
    '<path fill="#142330" d="M0 41L13 10l12 31H0M16 43L30 4l18 39Z"/><circle fill="#ffeabe" cx="11" cy="10" r="6"/>',
    '<circle cx="24" cy="24" r="14" fill="#503256"/><ellipse cx="24" cy="24" rx="23" ry="5" transform="rotate(-30 24 24)" stroke="#fff1d9" stroke-width="3"/>'
  ][id%5]
  if(art)return '<span class="avatar" style="--h:'+hue+'"><svg viewBox="0 0 48 48">'+art+'</svg></span>'
  return `<span class="avatar" style="--h:${hue}"><svg viewBox="0 0 48 48"><circle cx="${id%2?16:30}" cy="17" r="10" fill="#fff7cd"/><path fill="#251941" opacity=".6" d="M0 30L14 ${12+id%9} 26 29 38 19 48 27V48H0Z"/><path fill="#110f23" d="M0 36L${12+id%25} 25 48 37V48H0Z"/><path d="M8 12h4m-2-2v4m26-6h3" stroke="white"/></svg></span>`
}
function card(c:typeof channels[number],g=-1){
  const {id,name,title,game}=c, live=!['Nobody live','No follows'].includes(s.state)&&s.live[id], nick=s.info[id]?.nick
  const mins=live?Math.max(0,Math.floor(((demo?s.clock:Date.now())-live.start)/60000)):0
  const time=Math.floor(mins/60)+'h '+mins%60+'m'
  const star=s.favorites.includes(id)
  return `<article draggable="true" data-id="${id}" data-group="${g}">
  <button class="channel" data-act="open:${id}" title="${esc([name,live?game+' • '+title:'Offline',s.info[id]?.note].filter(Boolean).join(' — '))}">
  ${s.avatars?avatar(id):''}<span class="details"><strong>${esc(nick||name)}</strong>${['pins','alerts','auto'].map(k=>s[k as Flag].includes(id)?icon(flags[k as Flag][0]):'').join('')}
  ${live&&s.showGame?`<small>${esc(game)}</small>`:''}${live&&s.showTitle?`<em>${esc(title)}</em>`:''}
  ${s.labels?`<em class="labels">${esc(s.groups.filter(a=>a.ids.includes(id)).map(a=>a.name).join(', '))}</em>`:''}</span>
  <span class="stats">${live?(s.dots?'<i></i>':'')+(s.viewers?live.views.toLocaleString('en-US'):'Live')+(s.uptime?`<em>${time}</em>`:''):'Offline'}</span></button>
  ${btn('favorites:'+id,star?'Remove favorite':'Favorite','Star',star?'gold':'')}${btn('menu:'+id,'Manage '+name,'Ellipsis')}</article>`
}
function empty(label:string,tip:string){return `<div class="empty">${icon('Orbit')}<h3>${label}</h3>${tip}</div>`}
// Search and sort the full roster, but create DOM nodes only as needed.
const batchSize=120
const displayed=new Map<number,number>()
const batches=new Map<number,()=>string>()
function batch<T>(list:T[],row:(value:T)=>string,group=-1){
  let index=0
  function chunk(end:number){
    const html=list.slice(index,end).map(row).join('')
    index=Math.min(end,list.length)
    if(index===list.length)return html
    return html+btn('more:'+group,'Show more channels ('+index+' of '+list.length+')','','more')
  }
  batches.set(group,()=>{
    displayed.set(group,index+batchSize)
    return chunk(index+batchSize)
  })
  return chunk(displayed.get(group)??batchSize)
}
function appendBatch(button:HTMLElement,focus=false){
  const id=Number(button.dataset.act?.split(':')[1])
  const next=batches.get(id)
  if(!button.isConnected||!next)return
  const previous=button.previousElementSibling
  observer.unobserve(button)
  button.insertAdjacentHTML('beforebegin',next())
  button.remove()
  const start=previous?.nextElementSibling
  if(focus)start?.querySelector<HTMLElement>('button')?.focus()
  const more=start?.parentElement?.querySelector<HTMLElement>('.more')
  if(more)observer.observe(more)
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting)appendBatch(entry.target as HTMLElement)
},{rootMargin:'240px'})
function observeBatches(){
  main.querySelectorAll('.more').forEach(button=>observer.observe(button))
}
function resetBatches(){
  observer.disconnect()
  batches.clear()
}
function groupList(){
  return `<div class="line">${btn('group:new','Create group','Plus','accent','New group')}</div>`+s.groups.map((a,i)=>{
    const list=a.closed?[]:select(s,q,a,settings?{}:filters)
    return `<section draggable="true" data-index="${i}"><div class="line"><button class="group-title" aria-expanded="${!a.closed}" data-act="fold:${i}" style="color:${esc(a.color)}">${icon(a.icon)}<b>${esc(a.name)}</b> ${a.closed?'▸':'▾'}</button>
    <span>${liveCount(s,a.ids)} live / ${a.ids.length}</span>${i?btn('raise:'+i,'Move group up','ChevronDown','raise'):''}${i<s.groups.length-1?btn('lower:'+i,'Move group down','ChevronDown'):''}${btn('group:'+i,'Edit group','Pencil')}</div>
    ${a.closed?'':batch(list,c=>card(c,i),i)||empty('No matching members','Edit the group to add channels.')}</section>`
  }).join('')||''
}
let filters:Filters={}
let hiddenOnly=false
const filtered=()=>Object.values(filters).some(Boolean)
function showFilters(){
  const visible=channels.filter(c=>s.live[c.id]&&!s.hidden.includes(c.id))
  function choice(label:string,name:string,values:string[],value?:string){
    const items=['',...new Set(values.filter(Boolean).sort())]
    return '<label class="line">'+label+'<select name="'+name+'">'+items.map(x=>
      '<option value="'+esc(x)+'" '+(value===x?'selected':'')+'>'+esc(x||'All')+'</option>'
    ).join('')+'</select></label>'
  }
  modal('Filter & sort',`<form id="filters">
  ${s.tab==='Live'?'':choice('Status','status',['Live','Offline'],filters.status)}
  ${choice('Game','game',visible.map(c=>c.game),filters.game)}
  ${choice('Language','language',visible.map(c=>c.language),filters.language)}
  <label class="line">Pinned only<input name="pinned" type="checkbox" ${filters.pinned?'checked':''}></label>
  <label class="line">Favorites only<input name="starred" type="checkbox" ${filters.starred?'checked':''}></label>
  <label class="line">Sort by<select name="sort">${opt(sorts,s.sort)}</select></label>
  <label class="line">Then by<select name="secondary">${opt(sorts,s.secondary)}</select></label>
  <label class="line">Pins and favorites first<input name="priority" type="checkbox" ${s.priority?'checked':''}></label>
  <button class="accent">Apply</button>${btn('clearFilters','Clear filters')}</form>`)
}
function results(){
  if(settings&&page==='Channels')return table()
  if(s.state==='No follows')return empty('No followed channels','Follow channels on Twitch or change your preview state.')
  if(s.tab==='Groups')return groupList()+(!s.groups.length?empty('No groups yet','Create a group to organize your follows.'):'')
  const list=select(s,q,null,filters)
  if(!list.length&&filtered())return empty('No matching channels',btn('clearFilters','Clear filters'))
  return batch(list,c=>card(c))||empty(q?'No results':s.tab==='Live'?'Nobody live':s.tab==='Favorites'?'No favorites yet':'No channels',q?btn('clear','Clear search'):'Try another tab or refresh.')
}
const search=()=>`<label class="search">${icon('Search')}<input type="search" aria-label="Search channels" value="${esc(q)}" placeholder="Search channels or games" autocomplete="off"></label>`
function popup(){
  const blocked=['First launch','Disconnected','Connecting','Loading','Expired'].includes(s.state)
  const warning=['Network failure','API failure','Rate limited','Cached offline'].includes(s.state)
  return `<header>${brand}<span class="pill" role="status"><i></i>${count()} live</span><div></div>${btn('refresh',demo?'Simulate live changes':'Refresh Twitch','RefreshCw')}${btn('settings','Settings','Settings')}${btn('account',demo?'Mock account':'Twitch Account','','',avatar(-1))}</header>
  ${!demo&&blocked?empty(s.state==='Expired'?'Reconnect Twitch':'Connect Twitch',btn('account','Open Twitch settings','','accent')):blocked?empty(s.state,btn('resetState',s.state==='First launch'?'Explore demo':s.state!=='Expired'?'Connect demo account':'Reconnect demo','','accent')):`<nav>${tabs.map((t,i)=>btn('tab:'+i,t,['Radio','Star','LayoutGrid','Users'][i],s.tab===t?'active':'',t)).join('')}</nav>
  <div class="tools">${search()}<label class="sort">${icon('ArrowDownUp')}<select aria-label="Sort channels" data-key="sort">${opt(sorts,s.sort)}</select></label>${btn('filters','Filter & sort','SlidersHorizontal',filtered()?'filter active':'filter')}</div>
  ${warning?btn('resetState',s.state+(demo||view.snapshot?' · Cached data':'')+' · Retry','CircleAlert','warn',s.state+(demo||view.snapshot?' · Cached data':'')+' · Retry'):''}
  <div id="list">${!demo&&warning&&!view.snapshot?empty('Unable to load Twitch','Check your connection and retry.'):results()}</div>`}
  <footer>${btn('account','Twitch Account','Sparkles','',demo?'Demo mode':esc(view.snapshot?.name||'Twitch'))}<span>${esc(demo?s.last||'Simulated Twitch data':view.snapshot?(view.status||s.interval==='Manual'||due(view.snapshot.at,choices.interval.indexOf(s.interval),Date.now())?'Cached ':'Updated ')+new Date(view.snapshot.at).toLocaleTimeString():view.status||'Not connected')}</span></footer>`
}
function table(){
  return batch(channels.filter(c=>(!hiddenOnly||s.hidden.includes(c.id))&&matches(s,c,q.trim().toLowerCase())),({name,id})=>`<div class="line" data-channel-row="${id}"><b>${esc(s.info[id]?.nick||name)}${s.hidden.includes(id)?' · Hidden':''}</b><small>${esc(s.groups.filter(g=>g.ids.includes(id)).map(g=>g.name).join(', '))}</small>${Object.entries(flags).map(([k,[i,a,b]])=>btn(k+':'+id,s[k as Flag].includes(id)?b:a,i,s[k as Flag].includes(id)?'on':'')).join('')}${btn('menu:'+id,'Manage '+name,'Ellipsis')}</div>`)||empty('No results',btn('clear','Clear search'))
}
function field([k,label]:[string,string]){
  if(k==='tone')return '<div class="line">Alert sound<span><select aria-label="Alert sound" data-key="tone">'+opt(choices.tone,s.tone)+'</select></span>'+btn('previewTone','Preview sound')+'</div>'
  if(demo&&k==='autoEnabled'){k='enableAuto';label='Simulate auto-open'}
  if(demo&&k==='desktop'){k='notify';label='Enable demo alerts'}
  const type=['from','to'].includes(k)?'time':k==='volume'?'range':['limit','cooldown'].includes(k)?'number':'checkbox'
  return `<label class="line">${esc(label)}${choices[k as keyof typeof choices]?`<select data-key="${k}">${opt(choices[k as keyof typeof choices],s[k as keyof State])}</select>`:`<input data-key="${k}" type="${type}" ${['range','number'].includes(type)?`min="${k==='limit'?1:0}" max="100"`:''} value="${s[k as keyof State]??(type==='time'?(k==='from'?'22:00':'08:00'):k==='volume'?40:3)}" ${s[k as keyof State]===true?'checked':''}>`}</label>`
}
function sample(){
  const c=demo?channels.find(c=>s.live[c.id]):undefined
  const name=c?.name||'NovaVale'
  return '<div class="sample"><div class="line"><b>Card preview</b>'+btn('reset','Reset appearance')+'</div>'+
    '<article inert><div class="channel">'+(s.avatars?avatar(c?.id??-2):'')+
    '<span class="details"><strong>'+esc(name)+'</strong>'+
    (s.showGame?'<small>'+esc(c?.game||'Star Citizen')+'</small>':'')+
    (s.showTitle?'<em>'+esc(c?.title||'Exploring the stars')+'</em>':'')+
    (s.labels?'<em class="labels">Space crew</em>':'')+'</span>'+
    '<span class="stats">'+(s.dots?'<i></i>':'')+(s.viewers?'2,841':'Live')+
    (s.uptime?'<em>1h 24m</em>':'')+'</span></div>'+icon('Star')+icon('Ellipsis')+'</article></div>'
}
function options(){
  let extra=''
  switch(page){
    case 'Appearance':extra=sample();break
    case 'General':extra=demo?'<p>Background refresh requires a connected Twitch account.</p>':'<p>Refresh continues with the popup closed. Manual updates only when you refresh. Browser sleep and Twitch limits can delay updates.</p>';break
    case 'Twitch Account':extra=accountPanel();break
    case 'Groups':extra=groupList();break
    case 'Channels':extra='<div class="tools">'+search()+btn('hiddenOnly',hiddenOnly?'Show all':'Hidden only','EyeOff',hiddenOnly?'active':'',hiddenOnly?'Show all':'Hidden only')+'</div>'+'<div id="list">'+table()+'</div>';break
    case 'Notifications':
      extra='<p>'+ (demo?'Demo previews only. Connect Twitch for desktop alerts.':'Choose any combination above, enable a group or use a channel bell. Hidden and muted channels stay silent.')+'</p><p>Quiet hours use local time. Equal times mute all day. Cooldowns apply per channel.</p>'+btn('channels','Edit channel rules')+btn('page:Groups','Edit group rules')+btn('test','Test alert','','accent')
      break
    case 'Auto-open':{
      const selected=new Set(s.auto)
      extra='<p>'+(demo?'Demo mode simulates starts without opening tabs.':'Select channels below or right-click a channel. Twitch site access lets Vespar check open tabs across windows. Turning off background opening switches to the new tab.')+'</p>'+
        '<p>Hidden channels are skipped. Closing a stream keeps it closed for that broadcast. Starts during quiet hours or above the limit are skipped.</p>'+
        btn('page:Notifications',s.quiet?'Quiet hours '+s.from+' to '+s.to:'Set quiet hours')+
        '<h3>Selected channels ('+selected.size+')</h3>'+
        channels.filter(c=>selected.has(c.id)).map(c=>'<div class="line"><b>'+esc(c.name)+'</b>'+btn('auto:'+c.id,'Remove')+'</div>').join('')
      break
    }
    case 'Privacy':extra='<p>Preferences, notes, groups and Twitch cache stay in this browser. Tokens are stored separately in local extension storage. Disconnect in Twitch Account to clear credentials.</p><p><a href="privacy.txt" target="_blank" rel="noopener">Read the privacy policy</a></p>'+btn('reset','Reset appearance')+btn('delete','Reset preferences','','warn');break
    case 'Backup and Restore':extra='<h3>Save your setup</h3><p>Includes groups, channel notes and preferences. Excludes credentials and live data. Keep the file private and restore it on the same account.</p>'+btn('export','Export preferences','','accent')+'<label class="line">Restore preferences<input type="file" accept=".json"></label>';break
    case 'About':extra='<h3>Vespar '+esc(api?.runtime?.getManifest?.().version??'')+'</h3><p>Connect Twitch to load your follows. Right-click any channel for shortcuts. Demo mode uses fictional names.</p><p>Twitch data is requested directly from Twitch. Developed by Yelixx at Nyxia. Independent of Twitch.</p><p><a target="_blank" rel="noopener noreferrer" href="https://github.com/Nyxia-Code/Vespar">GitHub</a> &middot; <a target="_blank" rel="noopener noreferrer" href="https://github.com/Nyxia-Code/Vespar/issues">Support</a> &middot; <a target="_blank" rel="noopener noreferrer" href="https://github.com/Nyxia-Code/Vespar/blob/main/CHANGELOG.md">Changelog</a></p><a href="Lucide-LICENSE.txt">Lucide icon license</a>'+(view.authorized?'':btn('previewMode',demo?'Exit demo':'Explore demo'));break
  }
  return `<aside><header>${brand}</header>${Object.entries(pages).map(([p,i])=>btn('page:'+p,p,i,page===p?'active':'',p)).join('')}</aside><div class="panel"><small>VESPAR &nbsp; / &nbsp; SETTINGS</small><h1>${page}</h1>${page==='Twitch Account'&&!view.authorized?'':'<p>Changes save locally. '+(demo?'All account and stream data is simulated.':'Twitch access is read-only.')+'</p>'}<section>${page==='Auto-open'?btn('channels','Choose channels','','accent'):''}${Object.entries(page==='Twitch Account'?{}:page==='About'&&demo?rows['Twitch Account']:rows[page]||{}).map(field).join('')}${extra}</section></div>`
}
let lastPage=''
function render(){
  try{renderContent();starting=false}
  catch{recover()}
}
function renderContent(){
  resetBatches()
  document.body.dataset.theme=s.theme
  document.body.classList.toggle('roomy',s.cardSize==='Roomy')
  const y=$('#list')?.scrollTop||0
  document.body.classList.toggle('compact',!!s.compact)
  document.body.classList.toggle('still',!!s.motion)
  document.body.classList.toggle('large',s.size==='Large')
  dismissPreview()
  const pill=main.querySelector('.pill')
  main.innerHTML=settings?options():popup()
  const next=main.querySelector('.pill')
  if(pill&&next){
    next.replaceWith(pill)
    if(pill.textContent!==next.textContent)pill.replaceChildren(...Array.from(next.childNodes))
  }
  if(settings&&page!==lastPage){
    $('.panel').classList.add('enter')
    lastPage=page
  }
  if(page==='Appearance'&&settings){
    const panel=$('.panel section')
    panel.classList.add('appearance')
    panel.prepend($('.sample'))
    const size=panel.querySelector<HTMLSelectElement>('[data-key=cardSize]')!
    size.disabled=s.compact
    size.title=s.compact?'Turn off compact cards to change size':''
  }
  if($('#list'))$('#list').scrollTop=y
  observeBatches()
}
function update(){save();render()}
function modal(title:string,body:string){
  $('.preview')?.remove();clearTimeout(hover)
  origin=(document.activeElement as HTMLElement)?.dataset.act||origin
  dlg.innerHTML=`<div class="line"><h3 id="dialog-title">${esc(title)}</h3>${btn('close','Close','X')}</div>`+body
  dlg.showModal()
}
let reorderList:number[]=[],neighbors:number[]=[]
function menu(id:number,group=-1){
  const c=byId.get(id)!
  const g=s.groups[group]
  reorderList=s.pins.includes(id)&&s.priority?s.pins:(g?.sort??s.sort)===14?(g?.ids??s.manual):[]
  const shown=new Set(Array.from(document.querySelectorAll<HTMLElement>('article[data-id]')).filter(row=>Number(row.dataset.group)===group).map(row=>Number(row.dataset.id)))
  neighbors=reorderList.filter(other=>settings&&page==='Channels'||shown.has(other)&&(reorderList===s.pins||!s.priority||!s.pins.includes(other)&&s.favorites.includes(other)===s.favorites.includes(id)&&!!s.live[id]===!!s.live[other]))
  const i=neighbors.indexOf(id)
  const reorder=(i>0?btn('up:'+id,'Move up'):'')+(i>=0&&i<neighbors.length-1?btn('down:'+id,'Move down'):'')
  modal(c.name,`<div class="menu">${reorder}${btn('mute:'+id,s.muted.includes(id)?'Unmute channel':'Mute all alerts for channel')}${Object.entries(flags).map(([k,[i,a,b]])=>{
    const label=s[k as Flag].includes(id)?b:a
    return btn(k+':'+id,label,i,'',label)
  }).join('')}${[['edit','Nickname, groups & notes','Pencil'],['copy','Copy channel URL','Copy'],['chat','Open chat','MessageCircle'],['open','Open channel','ExternalLink'],['bg','Background tab','Plus']].map(([k,t,i])=>btn(k+':'+id,t,i,'',t)).join('')}</div>`)
}
function edit(id:number){
  const info=s.info[id]||{}
  modal('Edit '+byId.get(id)!.name,`<form data-channel="${id}"><label>Nickname<input name="nick" maxlength="60" value="${esc(info.nick)}"></label><label>Personal note<textarea name="note" maxlength="500">${esc(info.note)}</textarea></label>Groups
  ${s.groups.map((g,i)=>`<label class="line">${esc(g.name)}<input name="member" value="${i}" type="checkbox" ${g.ids.includes(id)?'checked':''}></label>`).join('')||'<p>Create a group on the Groups tab.</p>'}<button class="accent">Save changes</button></form>`)
}

function group(i:number){
  const a=s.groups[i]||{ids:[],color:'#ba9aff'}
  const members=new Set(a.ids)
  modal(a.name?'Edit group':'New group',`<form data-index="${i}"><input name="name" aria-label="Group name" required pattern=".*\u005cS.*" maxlength="40" placeholder="Group name" value="${esc(a.name)}">
  <div class="line"><input name="color" aria-label="Group color" type="color" value="${esc(a.color)}"><select aria-label="Icon" name="icon">${opt(symbols,a.icon)}</select><select name="order" aria-label="Group order">${opt(['Default',...sorts],(a.sort??-1)+1)}</select></div>
  <label class="line">Live only<input type="checkbox" name="only" ${a.only?'checked':''}></label><label class="line">Group notifications<input type="checkbox" name="notify" ${a.notify?'checked':''}></label>
  <input type="search" placeholder="Find members" aria-label="Find members">
  <div class="line bulk"><button type="button" data-act="bulk:add">Select shown</button><button type="button" data-act="bulk:clear">Clear shown</button><small role="status"></small></div>
  <div class="members">${channels.map(c=>`<label class="line">${esc(c.name)}<input type="checkbox" name="ids" value="${c.id}" ${members.has(c.id)?'checked':''}></label>`).join('')}</div>
  <button class="accent">Save group</button>${a.name?btn('remove:'+i,'Delete group','','warn'):''}</form>`)
  updateMembers()
}
function updateMembers(action?:string){
  let shown=0,selected=0
  for(const box of dlg.querySelectorAll<HTMLInputElement>('.members input')){
    if(!box.closest('label')!.hidden){
      shown++
      if(action)box.checked=action==='add'
    }
    if(box.checked)selected++
  }
  dlg.querySelector<HTMLElement>('.bulk small')!.textContent=selected+' selected / '+shown+' shown'
  for(const button of dlg.querySelectorAll<HTMLButtonElement>('.bulk button'))button.disabled=!shown
}
dlg.onsubmit=e=>{
  e.preventDefault()
  const form=e.target as HTMLFormElement,f=new FormData(form),{channel,index}={channel:form.dataset.channel,index:Number(form.dataset.index)}
  if(form.id==='filters'){
    filters={status:String(f.get('status')||''),game:String(f.get('game')||''),language:String(f.get('language')||''),pinned:f.has('pinned'),starred:f.has('starred')}
    s.sort=(form.elements.namedItem('sort') as HTMLSelectElement).selectedIndex
    s.secondary=(form.elements.namedItem('secondary') as HTMLSelectElement).selectedIndex
    s.priority=f.has('priority')
    dlg.close();update();$('#list').scrollTop=0
    return
  }
  if(channel!=null){
    const id=Number(channel)
    s.info[id]={nick:String(f.get('nick')??'').trim(),note:String(f.get('note')??'')}
    s.groups.forEach((g,i)=>{if(g.ids.includes(id)!==f.getAll('member').includes(String(i)))toggle(g.ids,id)})
  }else{
    const ids=f.getAll('ids').map(Number),old=s.groups[index]?.ids||[]
    const g:Group={gid:s.groups[index]?.gid??crypto.randomUUID(),name:String(f.get('name')??'').trim(),color:String(f.get('color')??''),icon:String(f.get('icon')??''),closed:!!s.groups[index]?.closed,ids:orderedMembers(old,ids),only:f.has('only'),notify:f.has('notify'),sort:(form.elements.namedItem('order') as HTMLSelectElement).selectedIndex-1}
    if(!g.name)return
    if(g.sort===-1)delete g.sort
    if(s.groups[index])s.groups[index]=g
    else s.groups.push(g)
  }
  dlg.close();update()
}
function openChannel(id:number,mode:string){
  const url='https://www.twitch.tv/'+(byId.get(id)!.login||byId.get(id)!.name).toLowerCase()
  if(mode==='copy')return navigator.clipboard.writeText(url).then(()=>toast('Copied channel URL'),()=>toast('Clipboard unavailable'))
  if(demo&&!confirm('This demo uses fictional names. Open '+url+' on Twitch? It may belong to a real person.'))return
  const target=mode==='chat'?url+'/chat':url
  if(api?.tabs)api.tabs.create({url:target,active:mode!=='bg'&&!s.background})
  else window.open(target,'_blank','noopener')
}
function simulate(){
  const id=(s.step+18)%120
  refresh(s)
  const now=new Date().toTimeString().slice(0,5),a=s.from||'22:00',b=s.to||'08:00'
  const quiet=s.quiet&&(a>=b?now>=a||now<b:now>=a&&now<b)
  const alert=s.notify&&!s.hidden.includes(id)&&!s.muted.includes(id)&&(s.notifyAll||s.notifyPins&&s.pins.includes(id)||s.notifyFavorites&&s.favorites.includes(id)||s.alerts.includes(id)||s.groups.some(g=>g.notify&&g.ids.includes(id)))
  s.last=byId.get(id)!.name+' live'+(quiet?' · Quiet hours':(alert?' · Alert':'')+(s.enableAuto&&s.auto.includes(id)?' · Auto-open':''))
}
function changePage(p:string){displayed.clear();page=p;q='';history.replaceState(null,'','#'+p);window.scrollTo(0,0);render()}
document.onclick=e=>{
  const b=element(e).closest<HTMLElement>('[data-act]')
  if(!b?.dataset.act)return
  const [act,arg]=b.dataset.act.split(':'),id=Number(arg)
  if(act==='more')return appendBatch(b,true)
  if(act==='bulk')return updateMembers(arg)
  if(act==='remove'&&!confirm('Remove this group? Channels will stay followed.'))return
  if(dlg.open)dlg.close()
  if(flag(act)){
    toggle(s[act],id)
    if(act==='auto'&&!demo&&!s.autoEnabled&&s.auto.includes(id))toast('Channel selected. Enable Auto-open in Settings.')
  }
  else switch(act){
    case 'mute':toggle(s.muted,id);break
    case 'up':case 'down':move(reorderList,id,neighbors[neighbors.indexOf(id)+(act==='up'?-1:1)]);break
    case 'close':return
    case 'filters':return showFilters()
    case 'clearFilters':filters={};render();$('#list').scrollTop=0;return
    case 'hiddenOnly':hiddenOnly=!hiddenOnly;render();return
    case 'tab':displayed.clear();filters={};s.tab=tabs[id];q='';break
    case 'settings':case 'account':{
      const url='settings.html'+(act==='account'?'#Twitch%20Account':'')
      if(api?.runtime?.openOptionsPage){
        if(act==='account')localStorage.setItem('vesper-page','Twitch Account')
        api.runtime.openOptionsPage()
      }
      else window.open(url)
      return
    }
    case 'signin':return void fetchView('connect')
    case 'signout':return void fetchView('disconnect')
    case 'previewMode':
      if(view.authorized)return
      if(demo)localStorage.removeItem('vesper-demo')
      else localStorage.setItem('vesper-demo','yes')
      return void fetchView('open')
    case 'refresh':if(!demo)return void fetchView('refresh');simulate();break
    case 'resetState':if(!demo)return void fetchView('refresh');s.state='Connected';break
    case 'connect':s.state=s.state==='Connected'?'Disconnected':'Connected';break
    case 'page':return changePage(arg)
    case 'channels':return changePage('Channels')
    case 'menu':return menu(id,Number(b.closest('article')?.dataset.group))
    case 'edit':return edit(id)
    case 'group':return group(arg==='new'?-1:id)
    case 'raise':case 'lower':move(s.groups,s.groups[id],s.groups[id+(act==='raise'?-1:1)]);break
    case 'fold':s.groups[id].closed=!s.groups[id].closed;break
    case 'remove':s.groups.splice(id,1);break
    case 'clear':q='';break
    case 'open':case 'copy':case 'bg':case 'chat':return openChannel(id,act)
    case 'previewTone':
      if(!s.volume)return toast('Increase volume to preview')
      void playTone(s.tone,s.volume).then(ok=>{if(!ok)toast('Audio unavailable')}).catch(()=>toast('Audio unavailable'))
      return
    case 'test':{
      if(!demo){
        if(!s.desktop)return toast('Enable desktop notifications first')
        void api?.runtime?.sendMessage({action:'testAlert'}).then(v=>toast(v.status)).catch(()=>toast('Unable to send test'))
        return
      }
      if(s.sound)void playTone(s.tone,s.volume).catch(()=>toast('Audio unavailable'))
      return toast('Demo alert · NovaVale is live')
    }
    case 'reset':for(const k in rows.Appearance)Object.assign(s,{[k]:initial()[k as keyof State]});break
    case 'delete':if(confirm('Erase current preferences, groups and notes?')){s=demo?initial():{...initial(),live:s.live,state:s.state};save(true);localStorage.removeItem(key+'-recovery');localStorage.removeItem(key+'-orphans')}break
    case 'export':{
      const a=document.createElement('a')
      a.download='vespar-preferences.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(backup(s,key))],{type:'application/json'}))
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return
    }
    default:return
  }
  update()
  if(act==='tab'||act==='clear'||act==='pins')$('#list')?.scrollTo(0,0)
  document.querySelector<HTMLElement>('[data-act="'+b.dataset.act+'"]')?.focus({preventScroll:true})
}
document.oncontextmenu=e=>{
  const managed=element(e).closest<HTMLElement>('[data-channel-row]')
  if(managed){e.preventDefault();menu(Number(managed.dataset.channelRow));return}
  const row=element(e).closest<HTMLElement>('article')
  if(row){e.preventDefault();row.querySelector<HTMLElement>('.channel')?.focus();menu(+row.dataset.id!,Number(row.dataset.group))}
}
document.onauxclick=e=>{
  const row=element(e).closest<HTMLElement>('.channel')
  if(e.button===1&&row){e.preventDefault();openChannel(+row.closest('article')!.dataset.id!,'bg')}
}
document.oninput=e=>{
  if(!(e.target instanceof HTMLInputElement))return
  if(e.target.name==='ids')return updateMembers()
  if(e.target.type!=='search')return
  const text=e.target.value
  if(dlg.open){
    for(const label of dlg.querySelectorAll<HTMLElement>('.members label'))label.hidden=!label.textContent.toLowerCase().includes(text.trim().toLowerCase())
    if(dlg.querySelector(".bulk"))updateMembers()
  }else{
    resetBatches();displayed.clear();dismissPreview()
    q=text;$('#list').innerHTML=results();$('#list').scrollTop=0
    observeBatches()
  }
}
document.onchange=async e=>{
  const t=e.target as HTMLInputElement|HTMLSelectElement,k=t.dataset.key
  if(t instanceof HTMLInputElement&&t.type==='file'){
    if(!t.files?.length)return
    try{
      if(t.files[0].size>2000000)throw Error()
      const destination=key
      const parsed=JSON.parse(await t.files[0].text())
      if(destination!==key)throw Error()
      if(parsed?.version===2&&typeof parsed.account==='string'&&parsed.account!==key){
        toast('This backup belongs to a different account.')
        return
      }
      const restored=restore(parsed,key,s)
      if(confirm('Replace preferences and notes with '+restored.groups.length+' groups and '+restored.favorites.length+' favorites?')){
        s=restored;save(true);render();toast('Preferences restored')
      }
    }catch{toast('Invalid backup')}finally{t.value=''}
  }
  if(!k)return
  if(t.type==='number'&&!t.value){t.value=String(s[k as keyof State]);return}
  const value=t instanceof HTMLInputElement&&t.type==='checkbox'?t.checked:t instanceof HTMLSelectElement&&['sort','secondary'].includes(k)?t.selectedIndex:['number','range'].includes(t.type)?Math.max(k==='limit'?1:0,Math.min(100,Math.round(+t.value))):t.value
  if(k==='autoEnabled'&&value){
    if(!view.snapshot){(t as HTMLInputElement).checked=false;return toast('Connect Twitch first')}
    const granted=await api?.permissions.request({origins}).catch(()=>false)
    if(!granted){(t as HTMLInputElement).checked=false;return toast('Twitch site access is required to check open tabs')}
  }
  if(k==='desktop'&&value){
    if(!view.snapshot){(t as HTMLInputElement).checked=false;return toast('Connect Twitch first')}
    const granted=await api?.permissions.request({permissions:['notifications']}).catch(()=>false)
    if(!granted){(t as HTMLInputElement).checked=false;return toast('Notification permission declined')}
  }
  if((k==='from'||k==='to')&&!value){render();return}
  Object.assign(s,{[k]:value})
  update();if(k==='sort')$('#list')?.scrollTo(0,0);document.querySelector<HTMLElement>('[data-key="'+k+'"]')?.focus()
}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
dlg.onclose=()=>{if(!dlg.open&&demo&&localStorage.vesper!==JSON.stringify(base))sync();if(!dlg.open&&origin)document.querySelector<HTMLElement>('[data-act="'+origin+'"]')?.focus()}
document.onkeydown=e=>{
  if(e.key==='Escape'&&$('.preview')){dismissPreview();return}
  if(e.key==='Escape'&&!dlg.open&&q){q='';render();return}
  if(!['ArrowDown','ArrowUp'].includes(e.key)||element(e).closest<HTMLElement>('select,textarea,form,input:not([type=search])'))return
  if(!dlg.open&&settings&&page==='Appearance')return
  const items=[...document.querySelectorAll<HTMLElement>(dlg.open?'.menu button':'.channel')]
  if(items.length){e.preventDefault();const i=items.indexOf(document.activeElement as HTMLElement);items[(i<0?0:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length)].focus()}
}
document.ondragstart=e=>{
  dismissPreview()
  drag=element(e).closest<HTMLElement>('[draggable]')
  if(drag)e.dataTransfer?.setData('text/plain','vesper')
}
document.ondragover=e=>{if(drag||e.dataTransfer?.types.includes('Files'))e.preventDefault()}
document.ondrop=e=>{
  e.preventDefault()
  if(!drag||e.dataTransfer?.types.includes('Files'))return
  const a=drag.dataset
  if(a.index!=null){
    const target=element(e).closest<HTMLElement>('section[data-index]')
    if(target)move(s.groups,s.groups[+a.index],s.groups[+target.dataset.index!])
  }else{
    const target=element(e).closest<HTMLElement>('article')?.dataset
    if(target&&a.group===target.group){
      const g=s.groups[+a.group!],from=+a.id!,to=+target.id!
      if(s.priority&&s.pins.includes(from)&&s.pins.includes(to))move(s.pins,from,to)
      else if(s.priority&&(s.pins.includes(from)||s.pins.includes(to)||s.favorites.includes(from)!==s.favorites.includes(to)||!!s.live[from]!==!!s.live[to]))toast('Disable priority to move across sections')
      else if((g?.sort??s.sort)===14)move(g?.ids??s.manual,from,to)
      else toast('Select Manual sorting or drag between pins')
    }
  }
  drag=null;update()
}
document.ondragend=()=>drag=null
let hover=0
function dismissPreview(){
  clearTimeout(hover)
  $('.preview')?.remove()
  main.querySelector('[aria-describedby="stream-preview"]')?.removeAttribute('aria-describedby')
}
function queuePreview(e:MouseEvent|FocusEvent,keyboard:boolean){
  const card=element(e).closest<HTMLElement>('.channel')
  if(!card||!s.preview||card.contains(e.relatedTarget as Node)||card.closest('[inert]'))return
  dismissPreview()
  const id=Number(card.closest('article')!.dataset.id),c=byId.get(id)
  if(!c||!s.live[id]||!count())return
  hover=window.setTimeout(()=>{
    if(!card.isConnected||dlg.open||drag||!card.matches(keyboard?':focus-visible':':hover'))return
    const p=document.createElement('div')
    p.className='preview'
    p.id='stream-preview'
    p.setAttribute('role','tooltip')
    const thumb=c.stream?.thumbnail?.replace('{width}','480').replace('{height}','270')
    const show=s.thumbnails&&thumb&&/^https:\/\/static(?:-cdn)?\.jtvnw\.net\//.test(thumb)
    p.innerHTML='<b>'+esc(c.name)+'</b><small>'+esc(c.game)+'</small><p>'+esc(c.title)+'</p>'
    if(show){
      const img=new Image()
      img.alt=''
      img.referrerPolicy='no-referrer'
      img.onerror=()=>img.remove()
      img.src=thumb!
      p.prepend(img)
    }
    document.body.append(p)
    card.setAttribute('aria-describedby',p.id)
    const r=card.getBoundingClientRect(),h=p.offsetHeight
    p.style.left=Math.max(6,Math.min(r.left,innerWidth-p.offsetWidth-6))+'px'
    p.style.top=Math.max(6,Math.min(innerHeight-h-6,r.bottom+h+10<=innerHeight?r.bottom+5:r.top-h-5))+'px'
  },keyboard?400:550)
}
main.onmouseover=e=>queuePreview(e,false)
main.addEventListener('focusin',e=>queuePreview(e,true))
main.addEventListener('focusout',dismissPreview)
main.addEventListener('scroll',dismissPreview,true)
main.onmouseout=e=>{
  const card=element(e).closest<HTMLElement>('.channel')
  if(card&&!card.contains(e.relatedTarget as Node))dismissPreview()
}
function sync(){
  s=read();base=structuredClone(s)
  if(settings&&localStorage.getItem('vesper-page')){
    localStorage.removeItem('vesper-page')
    changePage('Twitch Account')
  }else render()
}
window.onstorage=e=>{if(e.key==='vesper-session'||e.key==='vesper-demo'){location.reload();return}if(!dlg.open&&(e.key===key||e.key===null||settings&&e.key==='vesper-page'&&e.newValue))sync()}
if(!Object.hasOwn(pages,page))page='General'
if(settings&&localStorage.getItem('vesper-page')){localStorage.removeItem('vesper-page');page='Twitch Account'}

async function checkPermissions(){
  if(demo||!view.snapshot||!api?.permissions)return
  const current=s
  const [desktop,auto]=await Promise.all([
    !s.desktop||api.permissions.contains({permissions:['notifications']}),
    !s.autoEnabled||api.permissions.contains({origins})
  ])
  if(current!==s||desktop&&auto)return
  if(!desktop)s.desktop=false
  if(!auto)s.autoEnabled=false
  save()
}
function start(){
  api?.permissions?.onRemoved.addListener(()=>void checkPermissions().then(render).catch(reportFailure))
  watch(()=>{
    if(busy||drag||dlg.open||document.activeElement?.matches('input,select,textarea'))return false
    if(!demo)void fetchView('cached')
    return true
  })
  void fetchView('open')
}
// Let Brave finish loading the toolbar document before creating channel cards.
if(settings||document.readyState==='complete')start()
else window.addEventListener('load',start,{once:true})
function accountPanel(){
  const status=view.status||(view.authorized?'Connected':'Disconnected')
  if(!view.authorized){
    const error=view.status&&view.status!=='Expired'?'<p role="alert">'+esc(view.status)+'</p>':''
    return '<div class="connect-only">'+error+btn('signin','Connect','','accent')+'</div>'
  }
  return `<div class="line">${avatar(-1)}<b>${esc(view.snapshot?.name||'Twitch')}</b><span role="status">${esc(status)}</span></div>
  ${btn('refresh','Refresh Twitch','','accent')+btn('signout','Disconnect Twitch')}`
}
async function fetchView(action:string){
  if(busy)return
  const first=action==='open',previous=s.tab
  const focused=(document.activeElement as HTMLElement)?.dataset.act
  if(first)main.innerHTML='<div class="loading" role="status">Checking Twitch connection…</div>'
  main.setAttribute('aria-busy','true')
  if(action==='refresh')main.querySelector('[data-act="refresh"]')?.setAttribute('disabled','')
  if(!first&&action!=='cached')toast(action==='connect'?'Waiting for Twitch…':'Updating…')
  if(action==='connect'){
    const button=$('[data-act=signin]') as HTMLButtonElement
    button.disabled=true;button.textContent='Waiting for Twitch…'
  }
  try{
    await requestView(action)
    if(dlg.open)dlg.close()
    s=read();base=structuredClone(s)
    await checkPermissions()
    if(!settings)s.tab=first?(s.home==='Last used'?s.tab:s.home):previous
    if(!first&&['connect','disconnect'].includes(action))localStorage.setItem('vesper-session',crypto.randomUUID())
    if(!view.authorized&&view.status)$('output').textContent=''
    else if(!first&&action!=='cached')toast(view.status|| (action==='disconnect'?'Disconnected':'Updated'))
    render()
    if(focused&&document.activeElement===document.body)main.querySelector<HTMLElement>('[data-act="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true})
    configure(s)
  }catch{reportFailure()}finally{main.removeAttribute('aria-busy')}
}
