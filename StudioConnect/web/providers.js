const cloudKey=k=>k==='router'||String(k).startsWith('or:')
const websites=[
 ['ChatGPT','https://chatgpt.com/','#71e3be'],['Claude','https://claude.ai/new','#f1a17d'],
 ['Gemini','https://gemini.google.com/app','#8baaff'],['DeepSeek','https://chat.deepseek.com/','#829eff'],
 ['Grok','https://grok.com/','#dedcea'],['Mistral','https://chat.mistral.ai/','#ffc568']
]
function setup(){
 if(!live)return modal('Demo mode','<p>Leave the sample workspace to set up a connection.</p>'+btn('mode:real','Open workspace','ArrowRight','primary'))
 const ready=status.free&&status.free.remaining>0
 const action=(a,t,i,n,desc)=>'<button class="providerChoice" data-action="'+a+'"><span class="symbol">'+icon(i,20)+'</span><span><b>'+t+'</b><small>'+desc+'</small></span><span class="go">'+n+' '+icon('ChevronRight',14)+'</span></button>'
 modal('Add AI','<p>Choose where you want to run your prompts.</p><div class="providerStack">'+
 action('cloud','OpenRouter','GitFork',status.hasKey?'Manage':'Connect',status.free?status.free.remaining+' requests left · Shared across models':'One sign-in for multiple free models')+
 action('localSetup','Ollama','Cpu',installed().length?'Choose':'Set up',installed().length?installed().length+' installed on this PC':'Run models on your computer')+
 (nativeReady?action('engine:native','Browser AI','Monitor','Use','Ready on this device'):'')+
 action('engine:summary','Quick summary','FileText','Use','Offline · No account required')+'</div>'+
 '<div class="divider"></div><h3>Open your existing AI</h3><p class="mini">Website shortcuts only. No account access or automatic prompt sharing.</p><div class="websites">'+websites.map(([name,url,color])=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer"><span style="color:'+color+'">'+name+'</span>'+icon('ArrowUpRight',15)+'</a>').join('')+'</div>'+
 '<div class="between endtools">'+btn('recheck','Refresh','RefreshCw','link')+btn('nav:Developers','Advanced setup','Terminal','link')+'</div><small id="setupState" role="status"></small>')
}
function companionHelp(){
 return '<div class="hint">Open the full Windows app to connect directly.</div><ol><li>Extract Connect-Studio.zip.</li><li>Open <b>Start.cmd</b> inside the StudioConnect folder. Python 3.11+ is required.</li><li>Choose <b>Add AI</b> in the new browser tab.</li></ol><p>Your existing chats stay here. You can move them using Settings → Export workspace.</p>'+btn('setup','Back','ArrowLeft')
}
function cloudSetup(){
 const note=status.free?'<div class="hint">'+status.free.remaining+' of '+status.free.limit+' free requests left. All OpenRouter models share this allowance.</div>':'<p>Connect a free-tier account. Each cloud request needs approval and uses the same free allowance.</p>'
 modal('OpenRouter',!connected?browserSetup():note+
 (status.hasKey?'<div class="stack">'+(policy.private?'<p>Turn off Device only in Preferences to use cloud models.</p>':status.free?.remaining?btn('pick','Choose a model','Layers','primary'):'<p>Free access is paused. Check your allowance and refresh.</p>')+btn('disconnect','Disconnect from app','LockKeyhole')+'</div>':
 '<div class="stack">'+btn('signin','Continue with OpenRouter','ArrowUpRight','primary')+'<small>Sign in on OpenRouter and approve a session key. Connect holds it in memory until you disconnect or close the companion.</small><details><summary>Use an existing API key</summary><div class="row"><input class="wide" type="password" autocomplete="off" aria-label="OpenRouter key" placeholder="Paste free-tier key" id="providerKey">'+btn('verifyKey','Verify',null,'primary')+'</div></details></div>')+
 '<p id="setupState" role="status"></p><div class="between">'+btn('setup','Back','ArrowLeft')+'<a href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener noreferrer">Manage or revoke keys ↗</a></div>')
}
function localSetup(){
 modal('Ollama',!connected?companionHelp():'<div class="stack">'+
 (installed().length?btn('pick','Choose an installed model','Cpu','primary'):'')+
 (status.ollama?(installed().includes('qwen2.5:0.5b')?'<p>Qwen is installed and ready to select.</p>':'<p>Try a small local model. The download uses your internet connection and disk space.</p>'+btn('pull','Download Qwen · 398 MB','Download','primary')):'<p>Install Ollama and start it on this computer. Return here and refresh to discover your models.</p><a href="https://ollama.com/download" target="_blank" rel="noopener noreferrer">Install Ollama ↗</a>')+
 '<p id="setupState" role="status"></p><div class="between">'+btn('setup','Back','ArrowLeft')+btn('recheck','Refresh','RefreshCw')+'</div></div>')
}
async function signIn(){
 const target=$('setupState')
 if(!connected||!live||!target)return
 const popup=window.open('about:blank','_blank')
 try{
 if(!popup)throw Error()
 popup.opener=null
 target.textContent='Approve access in the OpenRouter tab. Return here when finished.'
 const {url}=await api('login')
 if(new URL(url).origin!=='https://openrouter.ai')throw Error()
 popup.location.replace(url)
 }catch{popup?.close();target.textContent='Allow pop-ups for this local app and retry, or use an existing key.'}
}
if(connected&&'BroadcastChannel' in window){
 const ch=new BroadcastChannel('connect-login')
 ch.onmessage=async e=>{
 if(!live||busy)return
 if(e.data!=='ok'){if($('setupState'))$('setupState').textContent='Sign-in did not complete. Retry or verify your free-tier key.';return}
 await sync(true)
 if(status.free?.remaining&&!policy.private)picker();else cloudSetup()
 }
}
document.addEventListener('click',e=>{
 if(busy)return
 const a=e.target.closest('[data-action]')?.dataset.action
 if(a==='cloud')cloudSetup()
 if(a==='localSetup')localSetup()
 if(a==='signin')signIn()
})
function picker(){
 modal('Choose a model','<input type="search" id="filterModels" aria-label="Filter models" placeholder="Search models…" class="wide"><div class="stack modelRows">'+choices().map(([k,t,s])=>'<button class="between" data-action="engine:'+encodeURIComponent(k)+'"><span>'+esc(t)+'</span><small>'+(k===current()?'✓ ':'')+esc(s)+'</small></button>').join('')+'<p id="noMatches" hidden>No matches. Try another model name.</p></div><div class="between">'+btn('setup','Add AI','Plus','link')+btn('scan','Refresh','RefreshCw')+'</div>')
 $('filterModels').oninput=e=>{
 let found=0
 for(let b of document.querySelectorAll('.modelRows button')){
 b.hidden=!b.textContent.toLowerCase().includes(e.target.value.trim().toLowerCase());if(!b.hidden)found++
 }
 $('noMatches').hidden=!!found
 }
}

