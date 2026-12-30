let attachments=[],controller=null,loadingFiles=false
const allowed=/\.(txt|md|csv|tsv|json|js|ts|html|css|py|rs|java|log|xml|sql|yaml|yml|srt)$/i
function fileTray(){
 return '<input hidden multiple type="file" id="uploads" accept=".txt,.md,.csv,.tsv,.json,.js,.ts,.html,.css,.py,.rs,.java,.log,.xml,.sql,.yaml,.yml,.srt"><div class="group files">'+attachments.map((f,i)=>btn('removeFile:'+i,'<span class="truncate">'+esc(f.name)+'</span>','X','filechip')).join('')+'</div>'
}
async function attach(files){
 if(busy||loadingFiles)return
 let owner=active
 loadingFiles=true
 try{
 if(!files.length)return
 if(attachments.length+files.length>4)throw Error('Attach up to four text files.')
 const next=attachments.slice()
 for(const f of files){
 if(!allowed.test(f.name)||f.size>96000)throw Error('Choose small UTF-8 text, data or code files.')
 let text=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
 if(!text.trim()||text.includes('\0'))throw Error('The file is empty or binary.')
 next.push({name:f.name,text})
 }
 if(next.reduce((n,f)=>n+f.text.length,0)>22500)throw Error('Use files totalling under 22,500 characters.')
 if(owner!==active||busy)return
 attachments=next;render();$('prompt')?.focus()
 }catch(e){notify(e.message)}finally{loadingFiles=false}
}
function findEvidence(query){
 const terms=[...new Set(query.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu)||[])].filter(t=>!['the','and','for','what','which','that','was','with','are','where','how','does','from','when','who','this','is','do','to','of','in','an','on'].includes(t))
 const found=[]
 for(const f of attachments){
 f.text.split(/\r?\n/).forEach((line,i)=>{
 for(let s of line.match(/[^.!?]{1,650}[.!?]?/g)||[]){
 const score=terms.filter(t=>s.toLowerCase().includes(t)).length
 if(score)found.push({score,value:f.name+' · line '+(i+1)+'\n'+s.trim()})
 }
 })
 }
 return found.sort((a,b)=>b.score-a.score).slice(0,5).map(f=>f.value).join('\n\n')||'No matching excerpts. Try a specific keyword.'
}
async function readFeed(endpoint,body,update,signal){
 const r=await fetch('/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Connect':window.C4U_TOKEN},body:JSON.stringify(body),signal})
 if(!r.ok)throw Error()
 const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
 let rest=''
 try{
 while(true){
 const {value,done}=await reader.read()
 if(done)throw Error('Stream ended early')
 const lines=(rest+value).split('\n');rest=lines.pop()
 for(const l of lines){
 if(!l.trim())continue
 const part=JSON.parse(l)
 if(part.error)throw Error()
 if(part.done)return part
 update(part)
 }
 }
 }finally{reader.cancel().catch(()=>{})}
}
let settingUp=false
async function provision(a){
 if(settingUp||!connected||!live)return
 if(a==='pull'&&!confirm('Download Qwen 2.5 0.5B through Ollama? About 398 MB of disk space and network data are required.'))return
 const message=$('setupState')
 if(!message)return
 settingUp=true
 try{
 message.textContent='Checking connection…'
 if(a==='pull')await readFeed('pull',{model:'qwen2.5:0.5b',confirm:true},p=>message.textContent='Downloading model layer · '+p.progress+'%')
 if(a==='verifyKey'||a==='disconnect'){
 let key=$('providerKey')?.value.trim()
 if($('providerKey'))$('providerKey').value=''
 await api('configure',a==='disconnect'?{disconnect:true}:{key})
 }
 await sync(true)
 if(!promptText&&!busy&&mode==='summary'&&prefs.engine==='auto'&&choices().some(a=>a[0]==='auto')){selectEngine('auto');render()}
 if(message.isConnected){if(a==='verifyKey'&&status.free?.remaining&&!policy.private){picker();return}if(a==='pull')localSetup();else setup();$('setupState').textContent=a==='pull'?'Download complete.':a==='disconnect'?'Key disconnected.':a==='verifyKey'?'Free allowance verified.':'Connections refreshed.'}
 }catch{message.textContent=a==='pull'?'Download failed. Check Ollama and available storage.':'Could not verify a free allowance. Check the key and your connection.'}
 finally{settingUp=false}
}
function commandMenu(){
 modal('Quick actions','<input id="commandQuery" class="wide" placeholder="Search actions…" aria-label="Search actions"><div class="results">'+[['new','New chat','Plus'],['find','Search conversations','Search'],['pick','Choose model','Cpu'],['setup','Connect a provider','Boxes'],['attach','Attach files','Paperclip'],['compare','AI Council','Layers'],['projects','Projects','Folder'],['nav:Providers','Limits','Gauge'],['nav:Settings','Preferences','Settings2'],['nav:Developers','CLI and MCP','SquareTerminal']].map(([k,t,i])=>btn(k,t,i)).join('')+'</div>')
 const input=$('commandQuery');input.focus()
 input.oninput=()=>input.nextElementSibling.querySelectorAll('button').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(input.value.trim().toLowerCase()))
 input.onkeydown=e=>{if(e.key==='Enter')input.nextElementSibling.querySelector('button:not([hidden])')?.click()}
}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!busy&&!$('modal').open){e.preventDefault();commandMenu()}})
document.addEventListener('change',e=>{if(e.target.id==='uploads')attach([...e.target.files])})
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();document.querySelector('.composer')?.classList.add('drag')}})
document.addEventListener('dragleave',()=>document.querySelector('.composer')?.classList.remove('drag'))
document.addEventListener('drop',e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();if($('prompt')&&!$('modal').open)attach([...e.dataTransfer.files])})
document.addEventListener('click',e=>{
 const [a,x]=(e.target.closest('[data-action]')?.dataset.action||'').split(':')
 if(a==='stop'){controller?.abort();return}
 if(busy)return
 if(a==='commands')commandMenu()
 if(a==='attach'){close();if(!$('uploads'))go('Overview');$('uploads').click()}
 if(a==='removeFile'){attachments.splice(+x,1);render()}
 if(a==='uploadHelp')modal('Attach files','<p>Drop up to four UTF-8 text, Markdown, CSV, JSON, subtitle or source files here. Maximum 22,500 characters combined.</p><p>File contents stay out of saved prompts. Answers may quote them. Review any cloud submission before sending.</p>'+btn('attach','Choose files','Paperclip','primary'))
 if(['verifyKey','disconnect','recheck','pull'].includes(a))provision(a)
 if(a==='clear'||a==='forget'){attachments=[];render()}
 if(a==='copyCode')copy(e.target.closest('section').querySelector('code').textContent)
})
function rich(s){
 return s.split(/```/).map((line,i)=>i%2?'<section class="snippet"><div class="between"><small>Code</small>'+ib('copyCode','Copy','Copy code')+'</div><pre><code>'+esc(line.replace(/^[a-z0-9#+.-]*\r?\n/i,''))+'</code></pre></section>':esc(line).replace(/^#{1,5} (.+)$/gm,'<strong>$1</strong>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/`([^`\n]+)`/g,'<code>$1</code>')).join('')
}

