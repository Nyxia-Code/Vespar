import {view,key,read,persist,requestView,busy} from './account.ts'
import {byId,demo,useChannels,matches,type Filters} from './model.ts'
import {normalize,merge} from './state.ts'
import {states,choices,symbols,liveCount,channels,initial,select,sorts,tabs,refresh,toggle,move} from './model.ts'
import type {State,Group} from './model.ts'
const $=(q:string)=>document.querySelector<HTMLElement>(q)!
const main=$('main'), dlg=document.querySelector('dialog')!
const api=(globalThis as typeof globalThis & {chrome?:{
 action?:{setBadgeText(o:{text:string}):void},tabs?:{create(o:{url:string,active:boolean}):void},runtime?:{openOptionsPage():void}
}}).chrome
type Flag='pins'|'favorites'|'alerts'|'auto'|'hidden'
const flag=(key:string):key is Flag=>Object.hasOwn(flags,key)
const element=(e:Event)=>e.target as HTMLElement
const settings=document.body.classList.contains('settings')
function recover(){
  if(dlg.open)dlg.close()
  main.innerHTML='<div class="empty"><h3>Something went wrong</h3><p>Reload the extension or reset this demo.</p><button class="accent" id="recover">Reset demo data</button></div>'
  document.getElementById('recover')!.onclick=()=>{localStorage.removeItem(key);location.reload()}
}
window.addEventListener('error',recover)
window.addEventListener('unhandledrejection',recover)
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
General:{home:'Open on',background:'Open streams in background',interval:'Refresh mode',badge:'Toolbar count at last save'},
Appearance:{compact:'Compact cards',size:'Text size',motion:'Reduce motion',preview:'Hover preview',showTitle:'Stream title',showGame:'Game',viewers:'Viewers',uptime:'Uptime',avatars:'Avatars',dots:'Live dots',labels:'Group labels'},
Sorting:{sort:'Primary',secondary:'Then by',priority:'Pins and favorites first',offline:'Offline favorites',offPins:'Offline pins on Live'},
Notifications:{notify:'Enable demo alerts',quiet:'Quiet hours',from:'Start',to:'End',sound:'Play test sound',volume:'Volume',cooldown:'Cooldown (minutes)'},
'Auto-open':{enableAuto:'Simulate auto-open',autoBg:'Background tabs',limit:'Maximum tabs',startup:'On startup'},
'Twitch Account':{state:'Preview state'}}
function toast(t:string){
  $('output').textContent=t
  clearTimeout(timer)
  timer=setTimeout(()=>$('output').textContent='',2400)
}
function save(replace=false){
  if(!replace){const current=read();s=merge(base,s,current);if(!demo){s.live=current.live;s.clock=current.clock;s.state=current.state}}
  base=structuredClone(s)
  persist(s)
  api?.action?.setBadgeText({text:s.badge?String(count()):''})
}
function count(){return liveCount(s)}
function avatar(id:number){
  const picture=id===-1?view.snapshot?.picture:byId.get(id)?.picture
  if(!demo&&picture)return `<span class="avatar"><img loading="lazy" referrerpolicy="no-referrer" width="100%" height="100%" alt="" src="${esc(picture)}"></span>`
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
  const mins=live?Math.floor(((demo?s.clock:Date.now())-live.start)/60000):0
  const time=Math.floor(mins/60)+'h '+mins%60+'m'
  const star=s.favorites.includes(id)
  return `<article draggable="true" data-id="${id}" data-group="${g}">
  <button class="channel" data-act="open:${id}" title="${esc([name,live?game+' • '+title:'Offline',s.info[id]?.note].filter(Boolean).join(' — '))}">
  ${s.avatars?avatar(id):''}<span class="details"><strong>${esc(nick||name)}</strong>${['pins','alerts','auto'].map(k=>s[k as Flag].includes(id)?icon(flags[k as Flag][0]):'').join('')}
  ${live&&s.showGame?`<small>${esc(game)}</small>`:''}${live&&s.showTitle?`<em>${esc(title)}</em>`:''}
  ${s.labels?`<em>${esc(s.groups.filter(a=>a.ids.includes(id)).map(a=>a.name).join(', '))}</em>`:''}</span>
  <span class="stats">${live?(s.dots?'<i></i>':'')+(s.viewers?live.views.toLocaleString('en-US'):'Live')+(s.uptime?`<em>${time}</em>`:''):'Offline'}</span></button>
  ${btn('favorites:'+id,star?'Remove favorite':'Favorite','Star',star?'gold':'')}${btn('menu:'+id,'Manage '+name,'Ellipsis')}</article>`
}
function empty(label:string,tip:string){return `<div class="empty">${icon('Orbit')}<h3>${label}</h3>${tip}</div>`}
function groupList(){
  return `<div class="line">${btn('group:new','Create group','Plus','accent','New group')}</div>`+s.groups.map((a,i)=>{
    const list=select(s,q,a,settings?{}:filters)
    return `<section draggable="true" data-index="${i}"><div class="line"><button data-act="fold:${i}" style="color:${esc(a.color)}">${icon(a.icon)}${esc(a.name)} ${a.closed?'▸':'▾'}</button>
    <span>${liveCount(s,a.ids)} live / ${a.ids.length}</span>${i?btn('raise:'+i,'Move group up','ChevronDown','raise'):''}${i<s.groups.length-1?btn('lower:'+i,'Move group down','ChevronDown'):''}${btn('group:'+i,'Edit group','Pencil')}</div>
    ${a.closed?'':list.map(c=>card(c,i)).join('')||empty('No matching members','Edit the group to add channels.')}</section>`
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
  return list.map(c=>card(c)).join('')||empty(q?'No results':s.tab==='Live'?'Nobody live':s.tab==='Favorites'?'No favorites yet':'No channels',q?btn('clear','Clear search'):'Try another tab or refresh.')
}
const search=()=>`<label class="search">${icon('Search')}<input type="search" aria-label="Search channels" value="${esc(q)}" placeholder="Search channels or games" autocomplete="off"></label>`
function popup(){
  const blocked=['First launch','Disconnected','Connecting','Loading','Expired'].includes(s.state)
  const warning=['Network failure','API failure','Rate limited','Cached offline'].includes(s.state)
  return `<header>${brand}<span class="pill"><i></i>${count()} live</span><div></div>${btn('refresh',demo?'Simulate live changes':'Refresh Twitch','RefreshCw')}${btn('settings','Settings','Settings')}${btn('account',demo?'Mock account':'Twitch Account','','',avatar(-1))}</header>
  ${!demo&&blocked?empty(s.state==='Expired'?'Reconnect Twitch':'Connect Twitch',btn('account','Open Twitch settings','','accent')):blocked?empty(s.state,btn('resetState',s.state==='First launch'?'Explore demo':s.state!=='Expired'?'Connect demo account':'Reconnect demo','','accent')):`<nav>${tabs.map((t,i)=>btn('tab:'+i,t,['Radio','Star','LayoutGrid','Users'][i],s.tab===t?'active':'',t)).join('')}</nav>
  <div class="tools">${search()}<label class="sort">${icon('ArrowDownUp')}<select aria-label="Sort channels" data-key="sort">${opt(sorts,s.sort)}</select></label>${btn('filters','Filter & sort','SlidersHorizontal',filtered()?'filter active':'filter')}</div>
  ${warning?btn('resetState',s.state+(demo||view.snapshot?' · Cached data':'')+' · Retry','CircleAlert','warn',s.state+(demo||view.snapshot?' · Cached data':'')+' · Retry'):''}
  <div id="list">${!demo&&warning&&!view.snapshot?empty('Unable to load Twitch','Check your connection and retry.'):results()}</div>`}
  <footer>${btn('account','Twitch Account','Sparkles','',demo?'Demo mode':esc(view.snapshot?.name||'Twitch'))}<span>${esc(demo?s.last||'Simulated Twitch data':view.snapshot?'Updated '+new Date(view.snapshot.at).toLocaleTimeString():view.status||'Not connected')}</span></footer>`
}
function table(){
  return channels.filter(c=>(!hiddenOnly||s.hidden.includes(c.id))&&matches(s,c,q.trim().toLowerCase())).map(({name,id})=>`<div class="line" data-channel-row="${id}"><b>${esc(s.info[id]?.nick||name)}${s.hidden.includes(id)?' · Hidden':''}</b><small>${esc(s.groups.filter(g=>g.ids.includes(id)).map(g=>g.name).join(', '))}</small>${Object.entries(flags).map(([k,[i,a,b]])=>btn(k+':'+id,s[k as Flag].includes(id)?b:a,i,s[k as Flag].includes(id)?'on':'')).join('')}${btn('menu:'+id,'Manage '+name,'Ellipsis')}</div>`).join('')||empty('No results',btn('clear','Clear search'))
}
function field([k,label]:[string,string]){
  const type=['from','to'].includes(k)?'time':k==='volume'?'range':['limit','cooldown'].includes(k)?'number':'checkbox'
  return `<label class="line">${esc(label)}${['interval','autoBg','limit','cooldown','startup'].includes(k)?' (not active yet)':''}${choices[k as keyof typeof choices]?`<select data-key="${k}">${opt(choices[k as keyof typeof choices],s[k as keyof State])}</select>`:`<input data-key="${k}" type="${type}" ${['range','number'].includes(type)?`min="${k==='limit'?1:0}" max="100"`:''} value="${s[k as keyof State]??(type==='time'?(k==='from'?'22:00':'08:00'):k==='volume'?40:3)}" ${s[k as keyof State]===true?'checked':''}>`}</label>`
}
function options(){
  let extra=''
  switch(page){
    case 'Twitch Account':extra=accountPanel();break
    case 'Groups':extra=groupList();break
    case 'Channels':extra='<div class="tools">'+search()+btn('hiddenOnly',hiddenOnly?'Show all':'Hidden only','EyeOff',hiddenOnly?'active':'',hiddenOnly?'Show all':'Hidden only')+'</div>'+'<div id="list">'+table()+'</div>';break
    case 'Notifications':case 'Auto-open':extra='<p>Rules run only in the demo. No desktop alerts or automatic tabs. One transition per refresh. Startup, cooldown and tab policies are saved for later testing.</p>'+btn('channels','Edit channel rules')+(page==='Notifications'?btn('test','Test alert','','accent'):'');break
    case 'Privacy':extra='<p>Preferences, notes, groups and Twitch cache stay in this browser. Tokens are stored separately in local extension storage. Disconnect in Twitch Account to clear credentials.</p>'+btn('reset','Reset appearance')+btn('delete','Reset preferences','','warn');break
    case 'Backup and Restore':extra=btn('export','Export preferences','','accent')+'<label class="line">Restore preferences<input type="file" accept=".json"></label>';break
    case 'About':extra='<h3>Vespar 0.4.0</h3><p>Connect Twitch to load your follows. Right-click any channel for shortcuts. Demo mode uses fictional names.</p><p>Twitch data is requested directly from Twitch. No repository or support site published.</p><a href="Lucide-LICENSE.txt">Lucide icon license</a>'+(view.authorized?'':btn('previewMode',demo?'Exit demo':'Explore demo'));break
  }
  return `<aside><header>${brand}</header>${Object.entries(pages).map(([p,i])=>btn('page:'+p,p,i,page===p?'active':'',p)).join('')}</aside><div class="panel"><small>VESPER &nbsp; / &nbsp; SETTINGS</small><h1>${page}</h1>${page==='Twitch Account'&&!view.authorized?'':'<p>Changes save locally. '+(demo?'All account and stream data is simulated.':'Twitch access is read-only.')+'</p>'}<section>${Object.entries(page==='Twitch Account'?{}:page==='About'&&demo?rows['Twitch Account']:rows[page]||{}).map(field).join('')}${extra}</section></div>`
}
function render(){
  const y=$('#list')?.scrollTop||0
  document.body.classList.toggle('compact',!!s.compact)
  document.body.classList.toggle('still',!!s.motion)
  document.body.classList.toggle('large',s.size==='Large')
  $('.preview')?.remove();clearTimeout(hover)
  main.innerHTML=settings?options():popup()
  if($('#list'))$('#list').scrollTop=y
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
  modal(c.name,`<div class="menu">${reorder}${Object.entries(flags).map(([k,[i,a,b]])=>{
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
  modal(a.name?'Edit group':'New group',`<form data-index="${i}"><input name="name" aria-label="Group name" required pattern=".*\u005cS.*" maxlength="40" placeholder="Group name" value="${esc(a.name)}">
  <div class="line"><input name="color" aria-label="Group color" type="color" value="${esc(a.color)}"><select aria-label="Icon" name="icon">${opt(symbols,a.icon)}</select><select name="order" aria-label="Group order">${opt(['Default',...sorts],(a.sort??-1)+1)}</select></div>
  <label class="line">Live only<input type="checkbox" name="only" ${a.only?'checked':''}></label><label class="line">Group notifications<input type="checkbox" name="notify" ${a.notify?'checked':''}></label>
  <input type="search" placeholder="Find members" aria-label="Find members"><div class="members">${channels.map(c=>`<label class="line">${esc(c.name)}<input type="checkbox" name="ids" value="${c.id}" ${a.ids.includes(c.id)?'checked':''}></label>`).join('')}</div>
  <button class="accent">Save group</button>${a.name?btn('remove:'+i,'Delete group','','warn'):''}</form>`)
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
    const g:Group={name:String(f.get('name')??'').trim(),color:String(f.get('color')??''),icon:String(f.get('icon')??''),ids:[...old.filter(id=>ids.includes(id)),...ids.filter(id=>!old.includes(id))],only:f.has('only'),notify:f.has('notify'),sort:(form.elements.namedItem('order') as HTMLSelectElement).selectedIndex-1}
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
  const quiet=s.quiet&&(a>b?now>=a||now<b:now>=a&&now<b)
  const alert=s.notify&&(s.alerts.includes(id)||s.groups.some(g=>g.notify&&g.ids.includes(id)))
  s.last=byId.get(id)!.name+' live'+(quiet?' · Quiet hours':(alert?' · Alert':'')+(s.enableAuto&&s.auto.includes(id)?' · Auto-open':''))
}
function changePage(p:string){page=p;q='';history.replaceState(null,'','#'+p);window.scrollTo(0,0);render()}
document.onclick=e=>{
  const b=element(e).closest<HTMLElement>('[data-act]')
  if(!b?.dataset.act)return
  const [act,arg]=b.dataset.act.split(':'),id=Number(arg)
  if(act==='remove'&&!confirm('Remove this group? Channels will stay followed.'))return
  if(dlg.open)dlg.close()
  if(flag(act))toggle(s[act],id)
  else switch(act){
    case 'up':case 'down':move(reorderList,id,neighbors[neighbors.indexOf(id)+(act==='up'?-1:1)]);break
    case 'close':return
    case 'filters':return showFilters()
    case 'clearFilters':filters={};render();$('#list').scrollTop=0;return
    case 'hiddenOnly':hiddenOnly=!hiddenOnly;render();return
    case 'tab':filters={};s.tab=tabs[id];q='';break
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
    case 'test':{
      if(s.sound){
        const ctx=new AudioContext(),o=ctx.createOscillator(),g=ctx.createGain()
        g.gain.value=(s.volume??40)/500;o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.15);o.onended=()=>ctx.close()
      }
      return toast('Demo alert · NovaVale is live')
    }
    case 'reset':for(const k in rows.Appearance)Object.assign(s,{[k]:initial()[k as keyof State]});break
    case 'delete':if(confirm('Erase current preferences, groups and notes?')){s=demo?initial():{...initial(),live:s.live,state:s.state};save(true)}break
    case 'export':{
      const a=document.createElement('a')
      a.download='vespar-preferences.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,data:demo?s:{...s,live:{}}})]))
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
  if(e.target.type!=='search')return
  const text=e.target.value
  if(dlg.open){
    for(const label of dlg.querySelectorAll<HTMLElement>('.members label'))label.hidden=!label.textContent.toLowerCase().includes(text.toLowerCase())
  }else{
    q=text;$('#list').innerHTML=results();$('#list').scrollTop=0
  }
}
document.onchange=async e=>{
  const t=e.target as HTMLInputElement|HTMLSelectElement,k=t.dataset.key
  if(t instanceof HTMLInputElement&&t.type==='file'){
    if(!t.files?.length)return
    try{
      if(t.files[0].size>2000000)throw Error()
      const {version,data}=JSON.parse(await t.files[0].text())
      if(version!==1)throw Error()
      const restored=normalize(data,true)
      if(confirm('Replace current settings, groups and notes?')){s=demo?restored:{...restored,live:s.live,clock:s.clock,state:s.state};save(true);render();toast('Restored')}
    }catch{toast('Invalid backup')}
  }
  if(!k)return
  if(t.type==='number'&&!t.value){t.value=String(s[k as keyof State]);return}
  const value=t instanceof HTMLInputElement&&t.type==='checkbox'?t.checked:t instanceof HTMLSelectElement&&['sort','secondary'].includes(k)?t.selectedIndex:['number','range'].includes(t.type)?Math.max(k==='limit'?1:0,Math.min(100,Math.round(+t.value))):t.value
  Object.assign(s,{[k]:value})
  update();if(k==='sort')$('#list')?.scrollTo(0,0);document.querySelector<HTMLElement>('[data-key="'+k+'"]')?.focus()
}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
dlg.onclose=()=>{if(!dlg.open&&demo&&localStorage.vesper!==JSON.stringify(base))sync();if(!dlg.open&&origin)document.querySelector<HTMLElement>('[data-act="'+origin+'"]')?.focus()}
document.onkeydown=e=>{
  if(e.key==='Escape'&&!dlg.open&&q){q='';render();return}
  if(!['ArrowDown','ArrowUp'].includes(e.key)||element(e).closest<HTMLElement>('select,textarea,form'))return
  const items=[...document.querySelectorAll<HTMLElement>(dlg.open?'.menu button':'.channel')]
  if(items.length){e.preventDefault();const i=items.indexOf(document.activeElement as HTMLElement);items[(i<0?0:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length)].focus()}
}
document.ondragstart=e=>{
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
main.onmouseover=e=>{
  const card=element(e).closest<HTMLElement>('.channel')
  if(!card||!s.preview||card.contains(e.relatedTarget as Node))return
  const id=+card.closest('article')!.dataset.id!,c=byId.get(id)!
  if(!count()||!s.live[id])return
  hover=setTimeout(()=>{
    if(!card.matches(':hover')||dlg.open)return
    const p=document.createElement('div')
    p.className='preview'
    const thumb=c.stream?.thumbnail.replace('{width}','320').replace('{height}','180')
    p.innerHTML=(thumb?`<img referrerpolicy="no-referrer" width="100%" height="86" alt="" src="${esc(thumb)}">`:avatar(id))+'<b>'+esc(c.game)+'</b><p>'+esc(c.title)+'</p>'
    const r=card.getBoundingClientRect()
    p.style.left=r.left+'px';p.style.top=(r.top>200?r.top-174:r.bottom+3)+'px'
    document.body.append(p)
  },700)
}
main.onmouseout=e=>{
  const card=element(e).closest<HTMLElement>('.channel')
  if(card&&!card.contains(e.relatedTarget as Node)){clearTimeout(hover);$('.preview')?.remove()}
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

function start(){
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
  if(first)main.innerHTML=empty('Loading…','Checking Twitch connection')
  if(!first)toast(action==='connect'?'Waiting for Twitch…':'Updating…')
  if(action==='connect'){
    const button=$('[data-act=signin]') as HTMLButtonElement
    button.disabled=true;button.textContent='Waiting for Twitch…'
  }
  try{
    await requestView(action)
    if(dlg.open)dlg.close()
    s=read();base=structuredClone(s)
    if(!settings)s.tab=first?(s.home==='Last used'?s.tab:s.home):previous
    if(!first&&['connect','disconnect'].includes(action))localStorage.setItem('vesper-session',crypto.randomUUID())
    if(!view.authorized&&view.status)$('output').textContent=''
    else if(!first)toast(view.status|| (action==='disconnect'?'Disconnected':'Updated'))
    render()
    if(!demo)api?.action?.setBadgeText({text:s.badge?String(count()):''})
  }catch{recover()}
}
