const storeKey='convertor4u.workspace.1'
const blankDB=()=>({chats:[],projects:[],prefs:{name:'Personal',theme:'Midnight',accent:'Violet',tone:'Natural',length:'Default',language:'Auto',memory:'',engine:'auto',private:false,preferLocal:true}})
let db=blankDB(),saved=true
try{let data=JSON.parse(localStorage.getItem(storeKey));if(data?.prefs&&Array.isArray(data.chats)&&Array.isArray(data.projects))db=data}catch{saved=false}
const prefs=db.prefs
Object.assign(policy,{private:prefs.private,preferLocal:prefs.preferLocal})
const uid=()=>crypto.randomUUID?.()||String(Date.now()+Math.random()).replace('.','')
let project='',temp=false,carry=false,council=[],pending=null
const makeChat=()=>({id:uid(),title:'New chat',project,turns:[],time:Date.now()})
let active=makeChat()
function persist(){
 try{localStorage.setItem(storeKey,JSON.stringify(db));saved=true}catch{saved=false;notify('Storage unavailable. Export your chats before closing.')}
}
const demoDB={projects:[{id:'sample',title:'Product launch'}],chats:['Draft a launch email','Compare two product ideas','Plan a research dashboard'].map((title,i)=>({title,project:i?'':'sample',id:uid(),pin:!i,time:Date.now()-i*3600000,turns:[{q:title,answers:[{name:'Demo',text:'Sample conversation for exploring chat history. No model was called.'}]}]}))}
const dataStore=()=>live?db:demoDB
const ordered=()=>[...dataStore().chats].sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||b.time-a.time)
const projectName=id=>dataStore().projects.find(p=>p.id===id)?.title||'Personal'
function resetThread(){
 attachments=[];active=makeChat();carry=false;promptText=reply=lastRoute='';pending=null;council=[]
}
function openChat(c){
 if(temp&&active.turns.length&&!confirm('Leave and discard this temporary chat?'))return
 temp=false;project=c?.project||'';resetThread()
 if(c)active=c
 go('Overview')
}
function chatLinks(list){
 return list.map(c=>btn('open:'+c.id,'<span class="truncate">'+esc(c.title)+'</span>',c.pin?'Pin':'MessageSquare',active===c?'active':'')).join('')||'<p class="none">No conversations yet</p>'
}
function sidebar(){
 document.body.dataset.theme=prefs.theme
 document.body.dataset.accent=prefs.accent
 let chats=ordered().filter(c=>!c.archive)
 $('side').innerHTML='<div class="between"><a href="#Overview" class="wordmark"><span>'+icon('GitFork',21)+'</span>Connect</a>'+ib('fold','PanelLeft','Collapse sidebar')+'</div>'+
 btn('nav:Studio','Production','Layers',view==='Studio'?'active':'')+btn('new','New chat','Plus',view==='Studio'?'':'primary')+btn('find','Search chats','Search')+btn('commands','Quick actions <span class="count">Ctrl K</span>','Command')+
 '<div class="label">Workspace</div>'+btn('projects','Chat folders','Folder')+btn('setup','Add AI','Boxes')+btn('pick','Models','Cpu')+btn('nav:Providers','Connections & limits','Gauge',view==='Providers'?'active':'')+btn('compare','AI Council','Layers',council.length?'active':'')+
 '<div class="between section"><span class="label">Recent chats</span>'+btn('find','All',null,'link')+'</div>'+chatLinks(chats.slice(0,9))+
 '<div class="sp"></div>'+btn('nav:Developers','Developer tools','SquareTerminal')+
 btn('nav:Settings','<span class="avatar">'+esc(prefs.name.slice(0,1).toUpperCase())+'</span><span class="truncate">'+esc(prefs.name)+'</span><span class="sp"></span>'+icon('Settings2'),null,'profile')
 $('top').innerHTML=ib('fold','PanelLeft','Toggle sidebar')+btn('nav:Overview','<span class="truncate">'+esc(view==='Studio'?'Production':project?projectName(project):'Workspace')+'</span>','','crumb')+'<span class="sp"></span>'+(live&&view!=='Studio'?btn('temp',temp?'Temporary':'Temporary chat','CirclePause',temp?'here':'quiet'):'')+btn('nav:Providers','Free only','ShieldCheck','pill')+(live?'':btn('mode:real','Exit demo',null,'exit'))+ib('nav:Settings','Settings2','Preferences')
}
function finder(){
 modal('Chat history','<input class="wide" id="query" placeholder="Search titles and messages" aria-label="Search"><div class="between"><label class="row"><input type="checkbox" id="archived"> Archived only</label>'+btn('backup','Export','Download','link')+'</div><div id="matches" class="results"></div>')
 function searchNow(){
 let term=$('query').value.toLowerCase()
 $('matches').innerHTML=chatLinks(ordered().filter(c=>!!c.archive===$('archived').checked&&(c.title+' '+JSON.stringify(c.turns)).toLowerCase().includes(term)))
 }
 $('query').oninput=$('archived').onchange=searchNow;searchNow();$('query').focus()
}
function projects(){
 modal('Projects','<form id="addProject" class="row"><input class="wide" placeholder="New project" required maxlength="60"><button class="primary">Create</button></form><div class="results">'+dataStore().projects.map(p=>btn('project:'+p.id,'<span class="truncate">'+esc(p.title)+'</span>','Folder')).join('')+'</div>')
 $('addProject').onsubmit=e=>{e.preventDefault();let title=e.target.elements[0].value.trim();if(!title)return;dataStore().projects.push({title,id:uid()});persist();projects()}
}
function chatMenu(){
 modal('Chat options','<div class="stack"><label>Chat title<input id="rename" maxlength="85" value="'+esc(active.title)+'"></label><label>Project<select id="move">'+options(Object.fromEntries([['','Personal'],...dataStore().projects.map(p=>[p.id,p.title])]),active.project)+'</select></label>'+btn('update','Save changes',null,'primary')+btn('pin',active.pin?'Unpin':'Pin chat','Pin')+btn('archive',active.archive?'Restore':'Archive','Archive')+btn('download','Export conversation','Download')+btn('delete','Delete chat','Trash2')+'</div>')
}
function transcript(){
 if(!active.turns.length)return ''
 return '<div class="between threadTitle"><h2 class="truncate">'+esc(active.title)+'</h2>'+(temp?pill('Temporary'):ib('edit','Ellipsis','Chat options'))+'</div><div id="thread">'+active.turns.map((t,i)=>'<div class="question">'+esc(t.q)+'</div><div class="responses">'+t.answers.map((a,j)=>'<article><div class="between"><b class="truncate">'+esc(a.name)+'</b>'+'<div class="row">'+ib('retry:'+i,'Repeat2','Reuse prompt')+ib('clip:'+i+':'+j,'Copy','Copy answer')+'</div>'+'</div><div class="answer">'+rich(a.text)+'</div>'+(t.answers.length>1?btn('continue:'+i+':'+j,'Continue with this answer','ArrowRight','link'):'')+'</article>').join('')+'</div>').join('')+'</div>'
}
function prefsPage(){
 function select(k,label,values){return '<label>'+label+'<select data-pref="'+k+'">'+options(Object.fromEntries(values.map(v=>Array.isArray(v)?v:[v,v])),prefs[k])+'</select></label>'}
 return heading('Preferences','Saved in this browser.',btn('nav:Overview','Done','ArrowLeft'))+'<div class="stack"><div class="box stack"><h2>Personal</h2><label>Display name<input data-pref="name" maxlength="35" value="'+esc(prefs.name)+'"></label><div class="two">'+select('theme','Theme',['Midnight','OLED','Light'])+select('accent','Accent',['Violet','Blue','Mint'])+'</div></div><div class="box stack"><h2>Model preferences</h2>'+select('engine','Default model',[['auto','Auto · Free only'],...choices().filter(a=>a[0]!=='auto').map(a=>a.slice(0,2))])+'<div class="two">'+select('tone','Tone',['Natural','Professional','Friendly','Technical'])+select('length','Length',['Default','Brief','Detailed'])+'</div>'+select('language','Language',['Auto','English','Spanish','French','Hindi','Zulu','Afrikaans'])+'<label>Personal instructions<textarea data-pref="memory" maxlength="1600" placeholder="How should models respond?">'+esc(prefs.memory)+'</textarea></label><small>Applied to AI prompts. Review the full text before any cloud request. Offline summaries use only your input.</small></div>'+simpleSettings().slice(simpleSettings().indexOf('<div class="box">'))+'<div class="box stack"><h2>Chat storage</h2><p>Saved on this browser in plain text. Temporary chats stay in memory. Exports include conversations and preferences. Only import your own files.</p><div class="group">'+btn('backup','Export workspace','Download')+btn('restore','Import','Folder')+btn('wipe','Delete saved chats','Trash2')+'</div><input hidden type="file" id="restoreFile" accept=".json"></div></div>'
}
function restore(raw){
 const src=JSON.parse(raw),out=blankDB(),ids=new Map()
 for(let p of src.projects){let id=uid();ids.set(p.id,id);out.projects.push({id,title:String(p.title).slice(0,60)})}
 for(let c of src.chats)out.chats.push({id:uid(),title:String(c.title).slice(0,85),project:ids.get(c.project)||'',time:Number(c.time)||Date.now(),pin:!!c.pin,archive:!!c.archive,turns:c.turns.map(t=>({q:String(t.q),answers:t.answers.map(a=>({name:String(a.name),text:String(a.text)}))}))})
 for(let k of Object.keys(out.prefs))if(typeof src.prefs[k]===typeof out.prefs[k])out.prefs[k]=src.prefs[k]
 out.prefs.private=true
 if(confirm('Replace this browser’s workspace including personal instructions? Device only will be enabled.')){localStorage.setItem(storeKey,JSON.stringify(out));location.reload()}
}
document.addEventListener('change',async e=>{
 const el=e.target,k=el.dataset.pref
 if(el.id==='restoreFile'){try{if(el.files[0])restore(await el.files[0].text())}catch{notify('Could not import this workspace.')}return}
 if(k){prefs[k]=el.value.trim()||(k==='name'?'Personal':'');persist()
 if(k==='engine'){council=[];selectEngine(prefs.engine)}
 if(el.tagName==='SELECT')render();else sidebar()}
 if(['private','preferLocal'].includes(el.id)){prefs[el.id]=el.checked;policy[el.id]=el.checked;council=[];persist()}
})
document.addEventListener('click',e=>{
 const [a,x,y]=(e.target.closest('[data-action]')?.dataset.action||'').split(':')
 if(busy)return
 const store=dataStore()
 switch(a){
 case 'fold':if(innerWidth<=1030)$('veil').hidden=!document.body.classList.toggle('expand');else document.body.classList.toggle('collapsed');break
 case 'new':openChat(null);break
 case 'open':openChat(store.chats.find(c=>c.id===x));break
 case 'temp':if(temp&&active.turns.length&&!confirm('Discard temporary chat?'))break;temp=!temp;project='';resetThread();go('Overview');break
 case 'find':finder();break
 case 'projects':projects();break
 case 'project':modal(esc(projectName(x)),btn('start:'+x,'New project chat','Plus','primary')+'<div class="results">'+chatLinks(ordered().filter(c=>c.project===x))+'</div>');break
 case 'start':if(temp&&active.turns.length&&!confirm('Discard temporary chat?'))break;project=x;temp=false;resetThread();go('Overview');break
 case 'edit':chatMenu();break
 case 'update':active.title=$('rename').value.trim()||active.title;active.project=project=$('move').value;persist();go('Overview');break
 case 'pin':case 'archive':active[a]=!active[a];persist();go('Overview');break
 case 'delete':if(confirm('Delete this chat?')){store.chats=store.chats.filter(c=>c!==active);persist();openChat(null)}break
 case 'wipe':if(confirm('Delete saved chats and chat folders? Productions are kept separately.')){db.chats=[];db.projects=[];project='';resetThread();persist();render()}break
 case 'retry':promptText=active.turns[x].q;render();$('prompt').focus();break
 case 'clip':copy(active.turns[x].answers[y].text);break
 case 'backup':file('Connect-workspace.json',JSON.stringify({...store,prefs}), 'application/json');break
 case 'restore':$('restoreFile').click();break
 case 'download':file('Connect-chat.json',JSON.stringify(active,null,2),'application/json');break
 case 'continue':{attachments=[];let t=active.turns[x],answer=t.answers[y];active=Object.assign(makeChat(),{title:active.title.slice(0,68)+' · Branch',turns:[...active.turns.slice(0,+x),{q:t.q,answers:[answer]}]});carry=true;council=[];go('Overview');notify('Branch started. The next prompt will include this context.');break}
 case 'compare':compareDialog();break
 case 'applyCouncil':{carry=false;let ids=[...document.querySelectorAll('#modal input:checked')].map(i=>i.value);if(ids.length<2||ids.length>3){$('compareNote').textContent='Select two or three models.';break}council=ids;go('Overview');break}
 case 'solo':council=[];go('Overview');break
 case 'engine':council=[];carry=false;render();break
 case 'include':carry=!carry;render();break
 case 'confirmSend':if(pending){let job=pending;pending=null;execute(job)}break
 }
})

