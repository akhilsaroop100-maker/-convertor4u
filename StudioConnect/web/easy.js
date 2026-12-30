let nativeReady=false,checking=false
const installed=()=>live?status.models||[]:limit.local?['Hermes • Example','Qwen • Example','DeepSeek • Example']:[]
const running=()=>live?status.running||[]:installed().slice(0,1)
function choices(){
 const list=[]
 for(const n of running())list.push(['m:'+n,n,'Running'])
 if(nativeReady&&live)list.push(['native','Browser AI','Ready'])
 for(const n of installed())if(!running().includes(n))list.push(['m:'+n,n,'Installed'])
 if(!policy.private&&(live?status.free?.remaining:limit.router)>0)list.push(['router','OpenRouter Free','Ask before sending'])
 if(live&&!policy.private&&status.free?.remaining)for(const id of status.cloudModels||[])list.push(['or:'+id,id.slice(0,-5),'OpenRouter · Free'])
 if(live&&list.length)list.unshift(['auto','Auto','Free only'])
 if(!live)list.unshift(['auto','Auto · Sample','Simulation'])
 if(attachments.length)list.push(['evidence','Search files','Offline excerpts'])
 list.push(['summary','Quick summary','Offline tool'])
 return list
}
const current=()=>mode==='local'?'m:'+selectedModel:mode
function selectEngine(k){
 if(k.startsWith('m:')){selectedModel=k.slice(2);mode='local'}else mode=k
}
function ensureEngine(){
 let list=choices()
 if(!list.some(a=>a[0]===current()))selectEngine(list[0][0])
}
async function discover(){
 if(checking||!live)return
 checking=true
 const old=current(),blank=!promptText&&!reply
 try{nativeReady=!!globalThis.LanguageModel&&await LanguageModel.availability()==='available'}catch{nativeReady=false}
 if(connected)await sync(true)
 checking=false
 if(live&&blank&&!promptText&&!reply&&(current()===old||mode==='summary')&&!busy)selectEngine(choices().some(a=>a[0]===prefs.engine)?prefs.engine:choices()[0][0])
 if(!busy){
  const focus=document.activeElement===$('prompt'),start=$('prompt')?.selectionStart
  render()
  if(focus&&$('prompt')){$('prompt').focus();$('prompt').setSelectionRange(start,start)}
 }
}
function limits(){
 const rows=providers.slice(0,3).filter(p=>!live||manual[p.key]||p.key==='router'&&status.free)
 return '<section class="compact"><div class="between"><h2>'+(live?'Free limits':'Example limits')+'</h2>'+(view==='Providers'?'':btn('nav:Providers','Manage','SlidersHorizontal','link'))+'</div>'+
 (rows.length?rows.map(p=>{let [n,u,s,f]=metric(p);return '<button class="quota" data-action="provider:'+p.key+'" style="--color:'+p.color+'">'+badge(p)+'<b>'+p.name+(live&&p.key!=='router'?' <small>Manual</small>':'')+'</b><span class="meter"><span style="width:'+f+'%"></span></span><span>'+n+u+' left</span></button>'}).join(''):'<div class="emptyrow">'+icon('Monitor')+'<span>On this device</span><b>No daily quota</b></div>')+
 (live&&status.free?'<small class="stamp">OpenRouter · Checked '+esc(lastSync)+(status.free.remaining<=5?' · Low allowance':'')+'</small>':'')+'<div class="between foot"><span class="row">'+icon('ShieldCheck',16)+' Plus stays separate</span>'+btn('nav:Usage','Activity →',null,'link')+'</div></section>'
}
function workspace(){
 const list=choices(),summaryMode=!council.length&&mode==='summary',demo=!live&&!summaryMode
 const pick=list.find(a=>a[0]===current())||list[0]
 return '<div class="focus">'+(active.turns.length?transcript():'<div class="intro"><canvas id="ribbon"></canvas><div><span class="label">'+(live?'Personal workspace':'Demo · Sample models only')+'</span><h1>'+(council.length?'Compare answers.':mode==='evidence'?'Search your files.':summaryMode?'Summarise in seconds.':'What are we working on?')+'</h1></div></div>')+
 '<div class="composer">'+fileTray()+'<textarea id="prompt" autocomplete="off" maxlength="24000" aria-label="Prompt" placeholder="'+(mode==='evidence'?'Type keywords to find excerpts…':summaryMode?'Paste your text here to extract the key sentences…':'Ask a question or describe a task…')+'">'+esc(promptText)+'</textarea>'+
 '<div class="between controls">'+ib('attach','Paperclip','Attach text or code')+'<button class="picker" data-action="'+(council.length?'compare':'pick')+'"><i class="dot mint"></i><span class="truncate">'+(council.length?'Council · '+council.length:esc(pick[1]))+'</span>'+icon('ChevronDown',15)+'</button><span class="sp"></span><small id="len" class="optional">'+promptText.length+' / 24,000</small>'+ (busy?btn('stop','Stop','X'):btn('send',busy?'Working…':mode==='evidence'?'Search':summaryMode?'Summarise':demo?'Simulate':(council.length?council.some(cloudKey):cloudKey(resolveModel()))?'Review':'Send','ArrowUpRight','primary',busy?'disabled':''))+'</div></div>'+
 '<div class="between tools"><small id="autoHint">'+(demo?'Simulation only':summaryMode?'Offline · Up to 3 sentences':council.length?'Side by side':cloudKey(resolveModel())?'Cloud · Approval required':esc(modelLabel(resolveModel()))+' · Local')+'</small><div class="row">'+(attachments.length?btn('engine:evidence','Search files',null,'link'):btn('example','Try example',null,'link'))+btn('clear','','Eraser','icon','title="Clear" aria-label="Clear"')+'</div></div>'+
 (busy?'<div class="responses" id="streaming" role="status">'+streamKeys.map((k,i)=>'<article><b>'+esc(modelLabel(k))+'</b><div class="answer" id="delta'+i+'">Connecting…</div></article>').join('')+'</div>':'')+
 (active.turns.length&&!summaryMode?btn('include',carry?'Context on · Last 4 turns, up to 10k characters':'Include previous messages','MessageSquare',carry?'primary':''):'')+
 (council.length?btn('solo','Single model','ArrowLeft'):'')+
 '<p class="storage">'+(temp?'Temporary · History off':!live?'Demo session only':saved?'Chats saved in this browser':'Storage unavailable · Export before closing')+'</p>'+
 (active.turns.length?'': '<div class="engine between"><div class="row">'+icon('Cpu',20)+'<div><b>'+(live?running().length+(nativeReady?1:0):running().length)+' '+(live?'active':'sample')+' model'+((running().length+(live&&nativeReady?1:0))===1?'':'s')+'</b><small>'+(!live?'Fictional connections':checking?'Looking for models…':installed().length?installed().length+' installed in Ollama':nativeReady?'Browser AI available':'Quick summary is ready')+'</small></div></div>'+(live&&!installed().length&&!nativeReady&&!status.free?.remaining?btn('setup','Add AI','Plus','primary'):btn('pick','Models','ChevronDown'))+'</div>'+limits())+'</div>'
}
function simpleSettings(){
 return heading('Settings','Keep things simple or explore advanced tools.')+'<div class="box">'+toggle('private','Device only','Exclude cloud models from the picker.',policy.private)+'<div class="item"><b>Connections</b>'+btn('setup','Add AI','Plus')+'</div><div class="item"><b>Sample workspace</b>'+btn(live?'mode:demo':'mode:real',live?'Try demo':'Exit demo')+'</div><details><summary>Advanced tools</summary><div class="group" style="margin-top:16px">'+btn('nav:Routing','Routing')+btn('nav:Usage','Activity')+btn('nav:Developers','CLI & MCP')+btn('forget','Clear session')+'</div></details></div>'
}
function simpleLimits(){
 return heading('Limits',live?'Select a provider to see its source or enter a manual balance.':'Sample balances only.',btn('nav:Overview','Back','ArrowLeft'))+limits()+'<div class="box stack"><h3>Manage connections</h3>'+providers.slice(0,3).map(p=>btn(live&&p.key==='router'?'cloud':'provider:'+p.key,p.name+' · '+(p.key==='router'?'Free API':'Manual balance'))).join('')+btn('setup','Add AI','Plus')+'</div>'
}
document.addEventListener('click',e=>{
 let a=e.target.closest('[data-action]')?.dataset.action
 if(!a||busy)return
 if(a==='pick')picker()
 if(a==='setup')setup()
 if(a==='scan'){close();if(live)discover();else notify('Demo uses sample models.')}
 if(a.startsWith('engine:')){council=[];selectEngine(decodeURIComponent(a.slice(7)));close();reply=lastRoute='';go('Overview')}
})
document.addEventListener('keydown',e=>{
 if(e.target.id==='prompt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}
})

