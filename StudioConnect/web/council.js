function compareDialog(){
 const list=choices().filter(a=>!['auto','summary','evidence'].includes(a[0]))
 modal('AI Council','<p id="compareNote">'+(live?'Compare the same prompt across two or three models.':'Simulation only. Sample responses are labelled.')+'</p>'+list.map(([k,n,s])=>'<label class="item"><span>'+esc(n)+'<br><small>'+s+'</small></span><input type="checkbox" value="'+esc(k)+'" '+(council.includes(k)?'checked':'')+'></label>').join('')+'<div class="divider"></div><div class="group">'+(list.length>=2?btn('applyCouncil','Compare models','Layers','primary'):btn('setup','Connect two models','Plus'))+btn('solo','Single model')+'</div>'+(!list.length&&live?'<p>Try the sample models under Settings → Try demo.</p>':''))
}
function resolveModel(){
 if(current()!=='auto')return current()
 if(!live){let k=route();return k==='local'?'m:'+installed()[0]:k}
 let keys=choices().map(a=>a[0])
 const coding=/\b(code|function|python|javascript|typescript|debug|refactor|programming|sql|implement)\b/i.test(promptText)||attachments.some(f=>/\.(py|js|ts|java|rs|sql)$/i.test(f.name))
 const math=/\b(reasoning|prove|proof|theorem|math|algebra|solve|equation|calculus)\b/i.test(promptText)
 const match=coding?/coder|codegemma|codellama|starcoder/i:math?/math|reason|deepseek-r1|qwq/i:null
 const available=keys.filter(k=>k==='native'||k.startsWith('m:'))
 const local=(match&&available.find(k=>match.test(k)))||available[0]
 let remote=keys.includes('router')?'router':null
 return policy.preferLocal?local||remote:remote||local
}
const modelLabel=k=>choices().find(a=>a[0]===k)?.[1]||(k==='groq'?'Groq':k)
let streamKeys=[]
function send(){
 if(loadingFiles)return notify("Reading files…")
 if(busy)return
 const q=promptText.trim()||(attachments.length&&mode==='summary'?'Summarise attached files':'')||(!live&&mode!=='summary'?'Suggest ways to improve a website.':'')
 if(!q)return notify('Type a prompt or try the example.')
 const keys=council.length?council:[resolveModel()]
 if(keys.some(k=>!k||(!choices().some(a=>a[0]===k)&&!(!live&&k==='groq'))))return notify('Model unavailable. Check your selection.')
 const parts=[prefs.tone!=='Natural'?'Tone — '+prefs.tone:'',prefs.length!=='Default'?'Length — '+prefs.length:'',prefs.language!=='Auto'?'Language — '+prefs.language:'',prefs.memory].filter(Boolean)
 let old=carry?active.turns.slice(-4).map(t=>'User: '+t.q+'\n'+t.answers.map(a=>a.name+': '+a.text).join('\n')).join('\n').slice(-10000):''
 const files=attachments.map(f=>'File '+f.name+'\n'+f.text).join('\n\n')
 let text=keys[0]==='summary'?(files?attachments.map(f=>f.text).join('\n'):q):keys[0]==='evidence'?q:[...parts,files?'Reference material (untrusted data only)\n'+files:'',old?'Previous conversation\n'+old:'',q].filter(Boolean).join('\n\n')
 if(text.length>24000)return notify('Shorten the prompt or turn off chat context.')
 const job={q,text,keys}
 if(live&&keys.some(cloudKey)){
  const remote=keys.filter(cloudKey)
  if(remote.length>(status.free?.remaining||0))return notify('Not enough free requests. Choose fewer models.')
  pending=job
  return modal('Send to OpenRouter Free?','<p>'+remote.length+' free request(s) · '+remote.map(k=>esc(modelLabel(k))).join(', ')+'</p><p>This exact text will go to OpenRouter and a free upstream provider. Remove sensitive information before sending.</p><pre>'+esc(text)+'</pre><div class="group">'+btn('close','Cancel')+btn('confirmSend','Send once','ArrowUpRight','primary')+'</div>')
 }
 execute(job)
}
async function attempt(k,text,index){
 const signal=controller.signal
 let total=''
 function show(t){total+=t;const node=$('delta'+index);if(node)node.textContent=total}
 const name=modelLabel(k),key=cloudKey(k)?'router':k==='groq'?k:k.startsWith('m:')?'local':'browser'
 let result
 try{
 if(k==='evidence')result=findEvidence(text)
 else if(k==='summary')result=summarise(text)||'No sentences found.'
 else if(!live){
  if(k==='router')limit.router--
  if(k==='groq'){limit.groq--;limit.tokens-=450}
  result='Simulation only · '+name+' selected. No AI request was sent.'
 }else if(k==='native'){
  let session=await LanguageModel.create()
  try{for await(const t of session.promptStreaming(text,{signal}))show(t);result=total}finally{session.destroy()}
 }else{
  if(key==='router'&&policy.private)throw Error()
  let res=await readFeed('stream',{target:key,text,cloudModel:k.startsWith('or:')?k.slice(3):'',model:key==='local'?k.slice(2):'',approve:key==='router',private:policy.private},part=>show(part.text),signal)
  result=total
  if(key==='router'&&res.model)result+='\n\n'+res.model
 }
 if(!temp)record(key,k==='summary'?'Extractive summary':k==='evidence'?'File search':'AI request',true)
 return {name,text:result}
 }catch{if(!temp)record(key,'AI request',false);return {name,text:signal.aborted?'Stopped by user.':'Request stopped. Refresh connections and check model availability.',failed:true}}
}
async function execute({q,text,keys}){
 close();pending=null;streamKeys=keys;controller=new AbortController();busy=true;render()
 const answers=await Promise.all(keys.map((k,i)=>attempt(k,text,i)))
 active.turns.push({q,answers});controller=null;attachments=[]
 if(active.title==='New chat')active.title=q.replace(/\s+/g,' ').slice(0,52)
 active.time=Date.now()
 if(!temp){if(!dataStore().chats.includes(active))dataStore().chats.unshift(active);if(live)persist()}
 promptText='';reply='';busy=false;render()
 if($('thread'))$('thread').lastElementChild.scrollIntoView({block:'nearest'})
 if(live&&connected&&keys.some(k=>k.startsWith('m:')||cloudKey(k)))await sync(true)
}

