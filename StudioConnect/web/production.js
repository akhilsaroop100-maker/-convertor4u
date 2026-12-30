const plansKey='c4u.projects.v2'
const pipeline={
 'Software':[['Scope','Define users, inputs and testable acceptance criteria.'],['Architecture','Design components, data flow and error handling.','ChatGPT'],['Implementation','Write an implementation with filenames and setup instructions.','Claude'],['Tests','Write executable tests and edge cases. Never claim tests ran.'],['Release review','Review for bugs and produce a launch checklist.','ChatGPT']],
 'Research':[['Questions','Write three precise research questions.'],['Source notes','List sources to check. Mark unverified claims and never invent citations.'],['Analysis','Analyse supplied notes and explain limitations.','Claude'],['Report','Draft a report from the approved evidence.','ChatGPT'],['Fact check','Identify unsupported claims for human verification.']],
 'Writing':[['Angle','Pick an audience and a specific angle.'],['Outline','Build a clear outline.'],['Draft','Write the complete first draft.','Claude'],['Edit','Revise for clarity and consistency.','ChatGPT'],['Delivery','Write a title and short summary.']]
}
const modes={'Economy':'Try available free models first. If none are ready, copy a prompt into your own AI account.','Balanced':'Use your chosen assistants for specialist tasks and free tools for the rest.','Maximum quality':'Suggest a manual assistant for each step.','Strictly free':'Use only local tools, verified free models or your own edits.'}
function freshPlan(brief='',type='Writing',mode='Economy'){
 return {id:uid(),brief,type,mode,items:[],index:0,memory:'',log:[],route:{},drafts:{}}
}
let plans=[],plan,sessionKey='',browserModels=[],balance=null,productionAbort,planError='',saveOK=true
try{plans=JSON.parse(localStorage.getItem(plansKey)??localStorage.getItem('c4u.production.v1')??'[]').filter(x=>Object.hasOwn(pipeline,x.type)&&x.items&&x.route&&x.drafts)}catch{}
plan=plans[0]||freshPlan()
function savePlan(){
 try{localStorage.setItem(plansKey,JSON.stringify(plans));saveOK=true}catch{saveOK=false;notify('Storage full. Export your project before closing.')}
}
const steps=()=>pipeline[plan.type]
const pb=(id,title,ico='',style='')=>btn('pm:'+id,title,ico,style)
const allowance=()=>connected?status.free:balance
function engines(i){
 let locals=live?[...new Set([...running(),...installed()])].map(n=>'m:'+n):[]
 if(nativeReady&&live)locals.push('native')
 if(/Implementation|Tests/.test(steps()[i][0]))locals.sort((a,b)=>Number(/code/i.test(b))-Number(/code/i.test(a)))
 if(live&&!policy.private&&allowance()?.remaining>0)locals.push('router',...(connected?status.cloudModels||[]:browserModels).map(n=>'or:'+n))
 return locals
}
const portable=k=>['Claude','ChatGPT'].includes(k)
const nameOf=k=>({native:'Browser AI',router:'OpenRouter Free',manual:'Write it yourself',tool:'On this device',starter:'Offline template',auto:'Automatic'}[k]||k.replace(/^(or:|m:)/,''))
function routingFor(i){
 let [title,_,expert]=steps()[i],free=engines(i),special=!policy.private&&plan.mode!=='Strictly free'
 let r=plan.route[i]
 if(free.includes(r)||r==='manual'||(special&&portable(r)))return r
 if(special&&(plan.mode==='Maximum quality'||(plan.mode==='Balanced'&&expert)))return expert||'ChatGPT'
 if(free.length)return free[0]
 return special&&plan.mode==='Economy'?(expert||'ChatGPT'):'manual'
}
function taskPrompt(i){
 const previous=steps().slice(0,i).map(([t],j)=>plan.items[j]?t+'\n'+plan.items[j].text:'').filter(Boolean).join('\n\n')
 return [plan.type+' project',plan.brief,plan.memory?'Shared notes\n'+plan.memory:'',previous?'Approved work for reference\n'+previous:'','Current task\n'+steps()[i][1]].filter(Boolean).join('\n\n')
}
function finishStep(i,text,source){
 if(i<0||!text.trim())return
 plan.items[i]={text:text.trim(),source,time:Date.now()}
 plan.drafts[i]=text.trim()
 plan.log.unshift(steps()[i][0]+' · '+source)
 plan.index=Math.min(i+1,steps().length-1)
 planError='';savePlan()
}
function reviseFrom(i){
 for(let j=i+1;j<steps().length;j++)if(plan.items[j])delete plan.drafts[j]
 plan.items.length=Math.min(plan.items.length,i)
 savePlan()
}
function browserSetup(){
 return '<p>Use a free-tier OpenRouter API key for projects. It stays in this tab until you disconnect or reload. Chat and Council require the Windows companion for cloud access.</p>'+
 (sessionKey?pb('disconnect','Disconnect','LockKeyhole'):'<label>OpenRouter key<input id="directKey" class="wide" autocomplete="off" type="password" placeholder="sk-or-…"></label><p><a href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener noreferrer">Open key settings ↗</a></p>'+pb('key','Verify free allowance','ShieldCheck','primary'))+'<p role="status" id="keyMsg"></p>'
}
async function cloudRequest(path,key,body,signal){
 const res=await fetch('https://openrouter.ai/api/v1/'+path,{method:body?'POST':'GET',redirect:'error',credentials:'omit',cache:'no-store',signal:signal||AbortSignal.timeout(15000),headers:{...(key?{Authorization:'Bearer '+key}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
 if(!res.ok)throw Error('Provider returned '+res.status)
 return res.json()
}
async function checkFree(key){
 let {data:d}=await cloudRequest('key',key)
 let q=d.free_model_daily_requests
 if(!key||d.is_free_tier!==true||!q||![q.remaining,q.used,q.limit].every(n=>Number.isInteger(n)&&n>=0)||q.remaining+q.used!==q.limit)throw Error()
 return q
}
async function linkBrowser(){
 let key=$('directKey').value.trim(),msg=$('keyMsg');$('directKey').value=''
 msg.textContent='Checking free allowance…'
 try{
 const q=await checkFree(key)
 let list=[]
 try{list=(await cloudRequest('models')).data.filter(m=>/^[\w.-]+\/[\w.-]+:free$/.test(m.id)&&m.architecture?.output_modalities?.includes('text')&&[m.pricing?.prompt,m.pricing?.completion,m.pricing?.request??'0'].every(x=>/^0(\.0+)?$/.test(String(x)))).map(m=>m.id)}catch{}
 if(!msg.isConnected||!$('modal').open)return
 browserModels=list;sessionKey=key;balance=q;close();render();notify('Free account verified')
 }catch{msg.textContent='Could not verify free access. Check the key or try OpenRouter.cmd in the Windows package.'}
}
async function generateText(k,text,signal){
 if(k==='native'){
  const model=await LanguageModel.create({signal})
  try{return await model.prompt(text,{signal})}finally{model.destroy()}
 }
 const remote=cloudKey(k)
 if(remote&&policy.private)throw Error()
 if(!connected&&remote){
  const key=sessionKey
  balance=null
  balance=await checkFree(key)
  if(!balance.remaining||signal.aborted||key!==sessionKey||policy.private)throw Error()
  const model=k==='router'?'openrouter/free':k.slice(3)
  if(model!=='openrouter/free'&&!browserModels.includes(model))throw Error()
  balance.remaining--
  const res=await cloudRequest('chat/completions',key,{model,messages:[{role:'user',content:text}],max_tokens:1200},signal)
  return res.choices[0].message.content
 }
 if(!connected)throw Error()
 let out=''
 await readFeed('stream',{target:remote?'router':'local',model:k.slice(2),cloudModel:k.startsWith('or:')?k.slice(3):'',text,approve:remote,private:policy.private},p=>out+=p.text,signal)
 return out
}
let reviewRequest=null
async function runTask(route,approved=false,skip=[]){
 const i=plan.index,text=taskPrompt(i)
 if(busy||!live||!engines(i).includes(route))return notify('Refresh your connections and choose a model.')
 if(text.length>24000)return notify('Shorten the project notes or earlier results to fit 24,000 characters.')
 if(cloudKey(route)&&!approved){
  reviewRequest={route,text,i,id:plan.id,skip}
  return modal('Send one free request?',`<p>${esc(nameOf(route))} will receive this exact text, including earlier work.</p><pre>${esc(text)}</pre>${pb('approve','Send once','ArrowUpRight','primary')}`)
 }
 busy=true;productionAbort=new AbortController();planError='';render()
 let next=''
 try{
  const result=await generateText(route,text,productionAbort.signal)
  if(!result?.trim()||productionAbort.signal.aborted)throw Error()
  plan.drafts[i]=result.trim();plan.log.unshift('Draft · '+nameOf(route));savePlan()
  record(cloudKey(route)?'router':route==='native'?'browser':'local','Project draft',true)
 }catch{
  skip.push(route)
  if(!productionAbort.signal.aborted){
   next=engines(i).find(k=>!skip.includes(k)&&!cloudKey(k))||engines(i).find(k=>!skip.includes(k)&&cloudKey(k))||''
   planError=nameOf(route)+' unavailable. '+(next?'Next option — '+nameOf(next):'No other free model available. Keep editing or choose a manual handoff.')
   plan.log.unshift(planError);savePlan()
  }
 }finally{busy=false;productionAbort=null;render()}
 if(next)return runTask(next,false,skip)
 if(connected&&cloudKey(route))await sync(true)
}

