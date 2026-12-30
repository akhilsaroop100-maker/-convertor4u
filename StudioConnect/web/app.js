function summarise(s){
 let rows=s.trim().match(/[^.!?\n]+[.!?]*|[^\n]+$/g)||[s.trim()]
 rows=rows.map(line=>line.trim()).filter(Boolean)
 let terms=rows.map(line=>line.toLowerCase().match(/[\p{L}\d]{4,}/gu)||[])
 let freq=new Map()
 for(let words of terms)for(let w of new Set(words))freq.set(w,(freq.get(w)||0)+1)
 return rows.map((s,i)=>({s,i,score:[...new Set(terms[i])].reduce((v,w)=>v+freq.get(w),0)/Math.sqrt(terms[i].length||1)})).sort((a,b)=>b.score-a.score).slice(0,3).sort((a,b)=>a.i-b.i).map(x=>x.s).join('\n\n')
}
function options(obj,value){return Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===String(value)?'selected':'')+'>'+esc(v)+'</option>').join('')}
function toggle(key,title,note,value){return '<label class="item"><span><b>'+title+'</b><p>'+note+'</p></span><input class="switch" id="'+key+'" type="checkbox" '+(value?'checked':'')+'></label>'}
function routing(){
 return heading('Routing rules','Every route stays inside the free-only policy.')+
 '<div class="two"><div class="box"><h2>Controls</h2>'+toggle('private','Private mode','Only the browser and local models can run.',policy.private)+
 (live?toggle('preferLocal','Local first','Prefer installed models when a cloud connection is also available.',policy.preferLocal):toggle('available','Simulate a local model','Allow an offline fallback when free quotas run out.',limit.local))+
 '<div class="item"><div><b>Premium access</b><p>Paid models are always excluded.</p></div>'+pill(icon('LockKeyhole',13)+'Reserved')+'</div>'+
 (!live?'<div class="divider"></div><div class="group">'+btn('empty','Exhaust cloud limits')+btn('renew','Refresh token window')+btn('reset','Reset sample')+'</div>':'')+'</div><div class="box"><h2>Decision preview</h2><p>'+esc(mode==='summary'?'Browser summary':mode==='local'?'Local request':mode==='router'?'Free cloud request':'Automatic request')+'</p><div class="row">'+(route()?badge(provider(route())):icon('CirclePause'))+'<h2>'+routeName(route())+'</h2></div><div class="divider"></div><p>'+(live?'Auto uses model names to prioritise local coding and maths specialists for matching tasks. Other tasks prefer running models. Cloud prompts require explicit approval. Unknown quota, paid accounts and empty balances stop cloud inference.':'Demo code tasks prefer Groq when tokens allow. Other tasks try OpenRouter first. Unverified providers are skipped.')+'</p><p>When no eligible route exists, the task pauses. You can still run a browser summary.</p>'+btn('nav:Chat','Open chat','MessageSquare','primary')+'</div></div>'
}
function developers(){
 return heading('Developers','Use the same workspace from a terminal or an MCP client.')+'<div class="stack"><div class="box"><h2>Local companion</h2><p>Extract the Connect package and run Start.cmd on Windows, or run the commands below from its directory with Python 3.11+. The local service binds to this PC. Keep keys out of the public site.</p><pre>python connect.py serve\npython connect.py status\npython connect.py summary &lt; notes.txt\npython connect.py ask "Write a short introduction"</pre><p>The ask command only uses a local model. For optional OpenRouter access launch Start.cmd and choose Add AI.</p></div><div class="box"><h2>MCP · Standard input and output</h2><p>Use this configuration in a compatible desktop client. Replace the example path with the full path to connect.py. Only status and local text extraction are exposed.</p><pre id="mcp">'+esc(JSON.stringify({mcpServers:{convertor4u:{command:'python',args:['C:/Connect/connect.py','mcp']}}},null,2))+'</pre>'+btn('mcp','Copy configuration','Copy')+'</div></div>'
}
function page(){
 if(view==='Studio')return productionPage()
 if(['Chat','Overview','Models'].includes(view))return workspace()
 if(view==='Providers')return simpleLimits()
 if(view==='Settings')return prefsPage()
 switch(view){
 case 'Usage':return heading('Usage',live?'Session metadata only. Prompts are excluded.':'Illustrative events. No live balance is implied.',btn('export','Export JSON','Download'))+'<div class="stack">'+graph()+'<div class="box"><div class="between"><h2>Latest 30 requests</h2>'+btn('history','Clear activity','Trash2','link')+'</div>'+recent(30)+'</div></div>'
 case 'Routing':return routing()
 case 'Developers':return developers()
 }
}
const modeName=()=>live?(connected?'Local app':'Browser mode'):'Demo mode'
function render(){ensureEngine();events=live?history:demoEvents;sidebar();document.body.classList.toggle('producing',view==='Studio');$('main').innerHTML=page();ribbon();chart();if(view==='Studio')showPoster();if($('prompt'))$('prompt').disabled=busy}
function go(name){close();view=name;location.hash=name;document.body.classList.remove('expand');$('veil').hidden=true;render();window.scrollTo(0,0)}
function clock(){return new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
async function api(endpoint,body={}){
 let res=await fetch('/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Connect':window.C4U_TOKEN},body:JSON.stringify(body)})
 let data=await res.json();if(!res.ok)throw Error(data.error||'Service unavailable');return data
}
async function sync(silent=false){
 if(!live){if(!silent)notify('Sample data only. Reset limits in Routing rules.');return}
 if(!connected){if(!silent)notify('Launch the companion to detect models.');return}
 try{status=await api('status');lastSync=clock();if(!status.models.includes(selectedModel)&&mode!=='local')selectedModel=status.models[0]||'';if(!silent)notify('Connections checked')}
 catch{status={};notify('Companion unavailable. Restart the local app.')}
 render()
}
function record(key,title,ok){events.unshift({key,title,ok,time:Date.now()});if(live&&history.length>500)history.pop()}
function file(name,text,type){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function copy(text){if(!text)return notify('No result to copy yet.');try{await navigator.clipboard.writeText(text);notify('Copied')}catch{modal('Copy text','<textarea readonly>'+esc(text)+'</textarea>');$('modal').querySelector('textarea').select()}}
document.addEventListener('click',e=>{
 let action=e.target.closest('[data-action]')?.dataset.action;if(!action)return
 let [a,x]=action.split(':');if(a==='stop')return
 if(busy&&!['close','menu'].includes(a))return notify('Wait for the current request to finish.')
 switch(a){
 case 'menu':$('veil').hidden=!document.body.classList.toggle('expand');break
 case 'nav':go(x);break
 case 'close':close();break
 case 'connect':setup();break
 case 'provider':if(live&&x==='router')cloudSetup();else panel(provider(x));break
 case 'switch':modal('Workspace mode','<p>Demo mode uses fictional activity. Live tools keep their own session history.</p><div class="stack">'+btn('mode:demo','Demo mode · simulate quotas','FlaskConical')+btn('mode:real',connected?'Local app · check connections':'Browser mode · offline tools','Monitor','primary')+'</div>');break
 case 'mode':project='';temp=false;resetThread();live=x==='real';mode='auto';reply=lastRoute=promptText='';go('Overview');if(live)discover();break
 case 'info':modal('About Connect','<p>Connect by Convertor4U is a personal workspace for managing AI access. '+(live?'Only connected tools can run.':'The dashboard shows invented data. Browser summaries are real even in the demo.')+'</p><p>Use the Python companion for live Ollama and OpenRouter Free. Groq and Gemini support manual snapshots. ChatGPT Plus stays separate.</p>'+btn('nav:Developers','Setup guide','Terminal'));break
 case 'sync':close();sync();break
 case 'choose':selectedModel=decodeURIComponent(x);mode='local';go('Chat');break
 case 'reset':limit=fake();render();notify('Example limits reset');break
 case 'empty':limit.router=limit.groq=limit.gemini=limit.tokens=0;render();break
 case 'renew':limit.tokens=6000;render();notify('Token window refreshed. Daily caps unchanged.');break
 case 'summary':mode='summary';reply=lastRoute='';go('Chat');break
 case 'example':promptText=mode==='summary'?example:'Suggest three ways to make a website easier to navigate.';render();break
 case 'clear':attachments=[];reply=lastRoute=promptText='';render();break
 case 'copy':copy(reply);break
 case 'mcp':copy($('mcp').textContent);break
 case 'textfile':file('Connect-result.txt',reply,'text/plain');break
 case 'send':send();break
 
 case 'export':file('Connect-activity.json',JSON.stringify({mode:modeName(),events},null,2),'application/json');break
 case 'history':events.length=0;render();break
 case 'forget':if(confirm('Clear drafts, results, manual snapshots and activity from this tab?')){history=[];demoEvents=[];manual={};resetThread();promptText=reply=lastRoute='';limit=fake();render();notify('Session cleared')}break
 }
})
document.addEventListener('input',e=>{
 if(e.target.id==='prompt'){promptText=e.target.value;if(live&&mode==='auto'&&!council.length&&$('autoHint'))$('autoHint').textContent=resolveModel()==='router'?'Cloud · Approval required':modelLabel(resolveModel())+' · Local';$('len').textContent=promptText.length+' / 24,000'}
 if(e.target.id==='search'){search=e.target.value;render();$('search').focus();$('search').setSelectionRange(search.length,search.length)}
})
document.addEventListener('change',e=>{
 let id=e.target.id,v=e.target.value
 if(id==='mode'){mode=v;reply=lastRoute=''}
 else if(id==='task')task=v
 else if(id==='period')period=+v
 else if(id==='model')selectedModel=v
 else if(id==='available')limit.local=e.target.checked
 else if(id==='private'||id==='preferLocal')policy[id]=e.target.checked
 else return
 render()
})
function fromHash(){let k=location.hash.slice(1);if(Object.hasOwn(nav,k)&&k!==view){view=k;render()}}
window.onhashchange=fromHash;let resizeTimer
window.onresize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{ribbon();chart()},100)}
selectEngine(prefs.engine);fromHash();render();discover().then(()=>{
 if(connected&&location.hash==='#openrouter'){
  window.history.replaceState(null,'','/')
  cloudSetup()
 }
})


