function productionPage(){
 if(!live)return '<h1>Project</h1><p>Exit the chat demo to work on real projects.</p>'+btn('mode:real','Exit demo')
 if(!plan.brief)return `<div class="prod" style="max-width:740px;margin:8vh auto"><div class="eyeline">CONNECT STUDIO</div><h1 style="font-size:clamp(30px,4vw,46px);margin:14px 0">What are you working on?</h1>
 <p>Describe your goal. Start with free tools and choose when to use your own ChatGPT or Claude account.</p>
 <div class="box stack"><label>Project brief<textarea style="width:100%;min-height:110px;margin-top:10px" id="pmBrief" maxlength="3000" placeholder="I want to compare three business ideas and choose one to test."></textarea></label>
 <div class="group"><select id="pmType" aria-label="Project type">${options({Auto:'Auto detect',Writing:'Writing',Research:'Research',Software:'Software'},'Auto')}</select>
 ${pb('create','Plan project','ArrowRight','primary')}</div></div><p>Planning runs in your browser. Use ChatGPT Plus or Claude by copying prompts into your own account.</p>
 <div class="group">${btn('new','New chat','MessageSquare')}${pb('connect','Set up free AI','Plus')}${pb('import','Import project','Folder')}<input type="file" id="pmImport" accept=".json" hidden></div></div>`
 const i=plan.index,[title,desc]=steps()[i],route=routingFor(i),draft=plan.drafts[i]||'',done=plan.items.filter(Boolean).length
 const handoff=portable(route)
 const routes={auto:'Auto · '+nameOf(automatic(i)),...Object.fromEntries(engines(i).map(k=>[k,nameOf(k)])),...(!policy.private&&plan.mode!=='Strictly free'?{Claude:'Claude · manual',ChatGPT:'ChatGPT · manual'}:{}),manual:'Write it yourself'}
 const count=steps().filter((s,j)=>!plan.items[j]&&portable(routingFor(j))).length
 return `<div class="prod">
 <div class="pbar"><h1>Project</h1><div class="group">${pb('list','Projects','Folder')}${pb('export','Export','Download')}${pb('new','New project','Plus','primary')}</div></div>
 <div class="projectHero">
 <div class="brief"><div class="eyeline">${esc(plan.type)}</div>
 <h2>${esc(plan.brief.slice(0,180))}${plan.brief.length>180?'…':''}</h2>
 <div class="group">${busy?pb('stop','Stop','CirclePause'):engines(i).length?pb('batch','Prepare drafts','Sparkle','primary'):pb('connect','Set up free AI','Plus')}${pb('notes','Brief & memory','SlidersHorizontal')}<select id="pmMode" aria-label="Production mode">${options(Object.fromEntries(Object.keys(modes).map(k=>[k,k])),plan.mode)}</select></div>
 <p>${modes[plan.mode]}</p></div>
 <div style="padding:24px;color:#c2b2ff" aria-hidden="true">${icon("Layers",48)}</div></div>
 <div class="pstats"><div><strong>${done} / ${steps().length}</strong> finished</div><div><strong>${count}</strong> manual AI handoff${count===1?"":"s"} left</div><div>${policy.private?'Device only':allowance()?esc(allowance().remaining)+' free requests left':engines(i).length+' available model'+(engines(i).length===1?'':'s')} ${pb('connect',connected?'Add AI':sessionKey?'Manage':'Connect AI','Plus','link')}</div></div>
 <div class="pgrid"><section class="road"><div class="pbar"><h3>Project steps</h3>${pb('log','Activity','','link')}</div>
 <progress value="${done}" max="${steps().length}"></progress>
 ${steps().map(([n],j)=>`<button data-action="pm:step:${j}" class="step ${j===i?'selected':''}"><span class="num ${plan.items[j]?'check':''}">${plan.items[j]?'✓':String(j+1).padStart(2,'0')}</span><span>${n}<small>${esc(plan.items[j]?.source||nameOf(routingFor(j)))}</small></span>${icon('ChevronRight',14)}</button>`).join('')}
 </section><section class="editor">
 <div class="eyeline">STEP ${i+1} / ${steps().length} · ${plan.items[i]?'FINISHED':draft?'DRAFT':'READY'}</div>
 <h2>${title}</h2><p>${esc(desc)}</p>
 ${planError?'<p class="warn">'+esc(planError)+'</p>':''}
 <div class="group"><select aria-label="Task route" id="pmRoute">${options(routes,plan.route[i]||'auto')}</select>
 ${busy?pb('stop','Stop','CirclePause'):handoff?pb('handoff','Prepare for '+route,'ArrowUpRight'):route==='manual'?'':pb('run','Generate draft','Sparkle','primary')}
 ${pb('prompt','View prompt','FileText','link')}</div>
 ${handoff?'<p>Copy the prompt into your own account, then paste the reply below. You can use your existing membership there.</p>':''}
 <textarea id="pmResult" aria-label="Step result" maxlength="40000" placeholder="Write or paste your result here. Only approved work goes into the next step.">${esc(draft)}</textarea>
 <div class="pbar"><small id="pmWords">${wordInfo(draft)}</small><div class="group">${pb('copy','Copy','Copy','link')}${pb('finish',i===steps().length-1?'Finish project':'Approve & continue','ArrowRight','primary')}</div></div>
 </section></div><footer>${saveOK?'Projects save in this browser. Export a backup before switching devices.':'Storage unavailable. Export a backup now.'} · ${pb('import','Import project','Folder','link')}<input type="file" id="pmImport" accept=".json" hidden></footer></div>`
}
function automatic(i){
 const old=plan.route[i];delete plan.route[i];let r=routingFor(i);if(old)plan.route[i]=old;return r
}
function wordInfo(s){
 const n=s.trim()?s.trim().split(/\s+/).length:0
 return n+' words'
}
function activatePlan(p){
 plan=p;planError='';plans=[p,...plans.filter(a=>a!==p)].filter(a=>a.brief);savePlan();close();render()
}
function planForm(edit){
 modal(edit?'Brief & memory':'New project',`<div class="stack">
 <label>What are we making?<textarea id="pmBrief" maxlength="3000" placeholder="Describe the result, audience and tone.">${edit?esc(plan.brief):''}</textarea></label>
 <select id="pmType" aria-label="Project type" ${edit?'disabled':''}>${options({Auto:'Detect project type',...Object.fromEntries(Object.keys(pipeline).map(k=>[k,k]))},edit?plan.type:'Auto')}</select>
 <label>Shared notes<textarea id="pmNotes" maxlength="4000" placeholder="Style guide, source notes, preferences…">${edit?esc(plan.memory):''}</textarea></label>
 <small>Shared notes are included in every task prompt. Changing the brief keeps existing work for review.</small>
 ${pb(edit?'update':'create',edit?'Save changes':'Plan project','ArrowRight','primary')}</div>`)
}
function detect(b){
 return /\b(app|website|code|software|python|api)\b/i.test(b)?'Software':/research|study|investigate/i.test(b)?'Research':'Writing'
}
function bundle(){
 return steps().map(([n],j)=>'## '+n+'\n\n'+(plan.items[j]?.text||('Draft\n'+(plan.drafts[j]||'Pending')))).join('\n\n')
}
function saveOutput(i,body,source){
 if(!body.trim())return notify('Add a result first.')
 if(plan.items[i]?.text!==body.trim()&&plan.items.slice(i+1).some(Boolean)){
  if(!confirm('This change clears later approved results. Continue?'))return
  reviseFrom(i)
 }
 finishStep(i,body,source);render()
}
document.addEventListener('click',async e=>{
 let [scope,a,arg]=e.target.closest('[data-action]')?.dataset.action?.split(':')||[]
 if(scope!=='pm')return
 if(a==='stop'){productionAbort?.abort();return}
 if(busy)return
 const i=plan.index,route=routingFor(i),text=plan.drafts[i]||'',prompt=taskPrompt(i)
 switch(a){
 case 'batch':return planBatch()
 case 'batchGo':return doBatch()
 case 'remove':if(confirm('Delete this project and its saved drafts?')){plans=plans.filter(p=>p!==plan);activatePlan(plans[0]||freshPlan())}return
 case 'new':return planForm(false)
 case 'notes':return planForm(true)
 case 'create':case 'update':{
 const b=$('pmBrief').value.trim(),type=$('pmType').value
 if(!b)return notify('Describe your project first.')
 const p=a==='update'?plan:freshPlan(b,type==='Auto'?detect(b):type,plan.mode)
 p.brief=b;p.memory=$('pmNotes')?.value||''
 if(a==='update'){close();savePlan();render();return}
 return activatePlan(p)}
 case 'list':return modal('Projects','<div class="stack">'+plans.map((p,j)=>pb('open:'+j,esc(p.brief.slice(0,65)),'Folder')).join('')+pb('new','New project','Plus')+pb('remove','Delete current project','Trash2','link')+'</div>')
 case 'open':return activatePlan(plans[+arg])
 case 'connect':return connected?setup():modal('OpenRouter Free',browserSetup())
 case 'key':return linkBrowser()
 case 'disconnect':sessionKey='';balance=null;browserModels=[];close();break
 case 'step':plan.index=+arg;planError='';break
 case 'copy':return copy(text)
 case 'finish':return saveOutput(i,text,plan.items[i]?.text===text?plan.items[i].source:'Approved edit')
 case 'run':if(text&&!confirm('Replace this draft after generation?'))return
 return runTask(route)
 case 'approve':{
 const r=reviewRequest;reviewRequest=null;close()
 if(r&&r.id===plan.id&&i===r.i&&prompt===r.text)return runTask(r.route,true,r.skip)
 return notify('The project changed. Review the prompt again.')}
 case 'prompt':case 'handoff':return modal('Task prompt',`<pre>${esc(prompt)}</pre><div class="group">${pb('copyPrompt','Copy prompt','Copy','primary')}${a==='handoff'&&portable(route)&&!policy.private?`<a href="${route==='Claude'?'https://claude.ai/new':'https://chatgpt.com/'}" target="_blank" rel="noopener noreferrer">Open ${route} ↗</a>`:''}</div>`)
 case 'copyPrompt':return copy(prompt)
 case 'log':return modal('Project activity','<pre>'+esc(plan.log.join('\n')||'No activity yet.')+'</pre>')
 case 'export':return modal('Export project','<p>Save your brief, notes, drafts and approved results.</p><div class="stack">'+pb('md','Project document','FileText')+pb('json','Editable project','Download')+'</div>')
 case 'md':return file('Project.md','# '+plan.type+'\n\n'+plan.brief+'\n\n'+plan.memory+'\n\n'+bundle(),'text/markdown')
 case 'json':return file('Project.json',JSON.stringify(plan,null,2),'application/json')
 case 'import':return $('pmImport').click()
 default:return
 }
 savePlan();render()
})
document.addEventListener('input',e=>{
 if(e.target.id==='pmResult'){plan.drafts[plan.index]=e.target.value;$('pmWords').textContent=wordInfo(e.target.value);savePlan();}
})
document.addEventListener('change',async e=>{
 let t=e.target,v=t.value
 if(!t.id.startsWith('pm'))return
 if(busy){render();return}
 if(t.id==='pmMode'){plan.mode=v;plan.route={}}
 else if(t.id==='pmRoute')plan.route[plan.index]=v
 else if(t.id==='pmImport'&&t.files.length){
 try{
 if(t.files[0].size>2000000)throw Error()
 const src=JSON.parse(await t.files[0].text())
 if(!Object.hasOwn(pipeline,src.type)||!Object.hasOwn(modes,src.mode)||typeof src.brief!=='string')throw Error()
 const p=freshPlan(src.brief.slice(0,3000),src.type,src.mode)
 p.memory=String(src.memory||'').slice(0,4000)
 pipeline[p.type].forEach((_,j)=>{
 if(typeof src.drafts?.[j]==='string')p.drafts[j]=src.drafts[j].slice(0,40000)
 if(typeof src.items?.[j]?.text==='string')p.items[j]={text:src.items[j].text.slice(0,40000),source:'Imported'}
 })
 p.index=pipeline[p.type].findIndex((_,j)=>!p.items[j]);if(p.index<0)p.index=0
 return activatePlan(p)
 }catch{return notify('Choose a valid Connect project JSON file.')}
 }else return
 savePlan();render()
})

