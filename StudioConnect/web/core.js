const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const nav={Studio:'Layers',Overview:'LayoutDashboard',Chat:'MessageSquare',Providers:'Boxes',Models:'Layers',Usage:'ChartNoAxesCombined',Routing:'Route',Developers:'SquareTerminal',Settings:'Settings2'}
const connected=Boolean(window.C4U_TOKEN),fake=()=>({router:37,groq:820,tokens:4300,gemini:12,local:true})
let live=true,view='Studio',mode='auto',policy={private:false,preferLocal:true},limit=fake(),status={},manual={},selectedModel='',lastSync='',task='general',busy=false,promptText='',reply='',lastRoute='',search='',period=7,history=[],demoEvents=[],events=[]
const example='The team built a free workspace for managing AI tools. Local models can process private documents. The workspace also tracks free cloud requests. Every cloud request requires confirmation. Users can compare AI tools and review their activity. A browser summary runs entirely on the device.'
const providers=[
 ['router','OpenRouter','#b79aff','GitFork','The companion checks a free-tier API key before each approved request. Only approved free routes are used.'],
 ['groq','Groq','#ff9266','G','Track your allowance manually. No automatic requests.'],
 ['gemini','Gemini','#709fff','Sparkle','Track your allowance manually. No automatic requests.'],
 ['local','Ollama','#5cdebb','Bot','Run installed local models through the companion on this computer.'],
 ['browser','Browser','#8ed8ff','Monitor','Extract key sentences offline. No model or key required.'],
 ['plus','ChatGPT Plus','#69e0be','LockKeyhole','Reserved for personal use. Connect never signs in or spends your subscription.'],
 ['hermes','Hermes','#e0a4ff','Cpu','Use a compatible Hermes model installed in Ollama. Hermes Agent is separate.']
].map(([key,name,color,logo,detail])=>({key,name,color,logo,detail}))
const provider=k=>providers.find(p=>p.key===k),routeName=k=>provider(k)?.name||'Paused'
for(let d=0;d<14;d++)providers.slice(0,4).forEach(({key},i)=>{
 let n=[ [9,17,10,22,16,29,13],[5,10,6,12,8,16,9],[3,6,4,7,4,10,3],[2,4,2,4,6,3,5] ][i][6-d%7]
 for(let j=0;j<n;j++){let t=new Date();t.setDate(t.getDate()-d);demoEvents.push({time:t.getTime()-(3+i*7+j*42)*60000,title:['Draft email','Review Python','Plan research','Summarise notes'][i],key,ok:true})}
})
demoEvents.sort((a,b)=>b.time-a.time)
function route(){
 if(mode==='auto'&&live&&nativeReady&&policy.preferLocal)return 'browser'
 if(mode==='native')return 'browser'
 if(mode==='summary')return 'browser'
 let local=(live?status.models?.length:limit.local)?'local':null
 let cloud=policy.private?null:(live?status.free?.remaining:limit.router)>0?'router':null
 if(mode==='local'||policy.private&&mode==='auto')return local
 if(mode==='router')return cloud
 if(live)return policy.preferLocal?local||cloud:cloud||local
 let groq=limit.groq>0&&limit.tokens>=(task==='code'?1200:450)?'groq':null
 return (task==='code'?groq||cloud:cloud||groq)||local
}
const icon=(k,w=18)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICONS[k]+'</svg>'
const btn=(a,t,i,c='',attr='')=>'<button class="'+c+'" data-action="'+a+'" '+attr+'>'+(i?icon(i,16):'')+t+'</button>',ib=(a,i,t)=>btn(a,'',i,'icon','aria-label="'+t+'" title="'+t+'"')
const badge=p=>'<span class="brandIcon" style="--color:'+p.color+';--tint:'+p.color+'19">'+(p.logo==='G'?'G':icon(p.logo,21))+'</span>'
const pill=(s,c='')=>'<span class="pill '+c+'">'+s+'</span>'
const heading=(t,s,a='')=>'<div class="between title"><div><h1>'+t+'</h1><p>'+s+'</p></div>'+a+'</div>'
function metric(p){
 let k=p.key,n=live?status.models?.length:limit.local?3:0
 if(k==='local')return [n||'Offline',n?' models':'',n?'Local capacity':'Companion required',n?100:0]
 let q=live?(k==='router'?status.free:manual[k]):{remaining:limit[k],limit:{router:50,groq:1000,gemini:20}[k]}
 return q?[q.remaining,' / '+q.limit,live?(k==='router'?'Daily requests left':'Manual snapshot'):'Requests left today',100*q.remaining/q.limit]:['—','','No verified quota',0]
}
function graph(){return '<div class="box"><div class="between chartHeader"><h2>Request volume</h2><select id="period" aria-label="Activity period">'+options({7:'Last 7 days',14:'Last 14 days'},period)+'</select></div><div class="metric"><span id="total"></span> <small>completed</small></div><div class="graph"><canvas id="chart"></canvas><output hidden id="hover"></output></div><div id="chartKeys" class="group legend"></div></div>'}
function recent(n){return events.slice(0,n).map(e=>'<div class="logrow">'+badge(provider(e.key))+'<div>'+esc(e.title)+'<br><small>'+routeName(e.key)+'</small></div><div class="right"><span class="'+(e.ok?'mint':'')+'">'+(e.ok?'Completed':'Failed')+'</span><br><small>'+new Date(e.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</small></div></div>').join('')||'<p>Your first request will appear here.</p>'}
let noticeTimer
function notify(t){$('notice').textContent=t;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').textContent='',3000)}
function close(){$('modal').close()}
function modal(t,h){$('modal').innerHTML='<div class="between"><h2>'+t+'</h2>'+ib('close','X','Close')+'</div>'+h;$('modal').showModal()}
function connect(){modal('Add provider','<p>Choose a connection to review setup.</p><div class="stack">'+providers.map(p=>btn('provider:'+p.key,badge(p)+p.name)).join('')+'</div>')}
function panel(p){
 let k=p.key
 modal(p.name,'<p>'+p.detail+'</p>'+(live?'<p>'+esc(({local:status.localNote,router:status.routerNote})[k]||'')+'</p>':'<p>All provider balances in demo mode are samples.</p>')+
 (k==='browser'?btn('summary','Try summary'):!live?btn('mode:real','Leave demo mode'):['gemini','groq'].includes(k)?'<form class="stack" id="snapshot"><label>Daily limit<input type="number" min="1" max="10000000" required></label><label>Requests left<input type="number" min="0" required></label><button>Save snapshot</button></form>':k==='plus'?pill('Protected'):btn('nav:Developers','Setup instructions')+btn('sync','Check again')))
 if($('snapshot'))$('snapshot').onsubmit=e=>{e.preventDefault();let [l,r]=e.target.elements;if(+r.value>+l.value)return alert('Remaining requests exceed the limit.');manual[k]={limit:+l.value,remaining:+r.value};close();render()}
}

