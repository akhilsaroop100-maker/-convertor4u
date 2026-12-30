function productionPage(){
 if(!live)return '<h1>Production</h1><p>Exit the chat demo to work on real projects.</p>'+btn('mode:real','Exit demo')
 const i=plan.index,[title,desc]=steps()[i],route=routingFor(i),draft=plan.drafts[i]||'',done=plan.items.filter(Boolean).length
 const handoff=portable(route),movie=title==='Render',captions=title==='Captions'
 const routes={auto:'Auto · '+nameOf(automatic(i)),...Object.fromEntries(engines(i).map(k=>[k,nameOf(k)])),...(!policy.private&&plan.mode!=='Strictly free'?{Claude:'Claude · manual',ChatGPT:'ChatGPT · manual'}:{}),manual:'Write it yourself'}
 const count=steps().filter((s,j)=>!plan.items[j]&&portable(routingFor(j))).length
 return `<div class="prod">
 <div class="pbar"><h1>Production</h1><div class="group">${pb('list','Projects','Folder')}${pb('export','Export','Download')}${pb('new','New project','Plus','primary')}</div></div>
 <div class="projectHero">
 <div class="brief"><div class="eyeline">${esc(plan.type)} ${isVideo()?' · '+plan.seconds+' SEC · 9:16':''}</div>
 <h2>${esc(plan.brief.slice(0,180))}${plan.brief.length>180?'…':''}</h2>
 <div class="group">${busy?pb('stop','Stop','CirclePause'):pb('batch','Prepare drafts','Sparkle','primary')}${pb('notes','Brief & memory','SlidersHorizontal')}<select id="pmMode" aria-label="Production mode">${options(Object.fromEntries(Object.keys(modes).map(k=>[k,k])),plan.mode)}</select></div>
 <p>${modes[plan.mode]}</p></div>
 <div class="preview">${isVideo()?(filmURL?`<video src="${filmURL}" controls playsinline></video>`:'<canvas width="324" height="576" id="poster"></canvas>'):icon('Layers',72)}</div></div>
 <div class="pstats"><div><strong>${done} / ${steps().length}</strong> finished</div><div><strong>${count}</strong> manual AI handoff${count===1?"":"s"} left</div><div>${policy.private?'Device only':allowance()?esc(allowance().remaining)+' free requests left':engines(i).length+' available model'+(engines(i).length===1?'':'s')} ${pb('connect',connected?'Add AI':sessionKey?'Manage':'Connect AI','Plus','link')}</div></div>
 <div class="pgrid"><section class="road"><div class="pbar"><h3>Timeline</h3>${pb('log','Activity','','link')}</div>
 <progress value="${done}" max="${steps().length}"></progress>
 ${steps().map(([n],j)=>`<button data-action="pm:step:${j}" class="step ${j===i?'selected':''}"><span class="num ${plan.items[j]?'check':''}">${plan.items[j]?'✓':String(j+1).padStart(2,'0')}</span><span>${n}<small>${esc(plan.items[j]?.source||nameOf(routingFor(j)))}</small></span>${icon('ChevronRight',14)}</button>`).join('')}
 </section><section class="editor">
 <div class="eyeline">STEP ${i+1} / ${steps().length} · ${plan.items[i]?'FINISHED':draft?'DRAFT':'READY'}</div>
 <h2>${title}</h2><p>${esc(desc)}</p>
 ${planError?'<p class="warn">'+esc(planError)+'</p>':''}
 ${movie?movieControls():`
 <div class="group">${captions?'':`<select aria-label="Task route" id="pmRoute">${options(routes,plan.route[i]||'auto')}</select>`}
 ${busy?pb('stop','Stop','CirclePause'):captions||route==='starter'?pb('draft',captions?'Generate SRT':'Use template','Sparkle'):handoff?pb('handoff','Prepare for '+route,'ArrowUpRight'):route==='manual'?'':pb('run','Generate draft','Sparkle','primary')}
 ${pb('prompt','View prompt','FileText','link')}</div>
 ${handoff?'<p>Copy the prompt and paste the response below. Your subscription stays under your control.</p>':''}
 <textarea id="pmResult" aria-label="Step result" maxlength="40000" placeholder="Write or paste your result here. Only approved work goes into the next step.">${esc(draft)}</textarea>
 <div class="pbar"><small id="pmWords">${wordInfo(draft)}</small><div class="group">${captions?pb('srt','Save SRT','Download'):pb('copy','Copy','Copy','link')}${pb('finish',i===steps().length-1?'Approve review':'Approve & continue','ArrowRight','primary')}</div></div>`}
 ${filmURL?`<p><a class="saveFilm" download="Connect-Short.webm" href="${filmURL}">Download video · WebM ↓</a></p>`:''}
 </section></div><footer>${saveOK?'Projects save in this browser. Export a backup before switching devices.':'Storage unavailable. Export a backup now.'} · ${pb('import','Import project','Folder','link')}<input type="file" id="pmImport" accept=".json" hidden></footer></div>`
}
function automatic(i){
 const old=plan.route[i];delete plan.route[i];let r=routingFor(i);if(old)plan.route[i]=old;return r
}
function wordInfo(s){
 const n=s.trim()?s.trim().split(/\s+/).length:0
 return n+' words'+(isVideo()&&plan.index===1?' · ~'+Math.round(n/2.25)+'s spoken':'')
}
function movieControls(){
 return `<p>Animated text over a moving landscape. Captions follow the script using estimated timings. Storyboard notes are for external editors.</p>
 <div class="group"><select id="pmTheme" aria-label="Landscape palette">${options({Moonlight:'Moonlight',Ember:'Ember',Ocean:'Ocean'},plan.theme)}</select>${pb('audio','Add narration','Plus')}<input id="voice" type="file" accept="audio/*" hidden></div>
 <p>${voiceFile?esc(voiceFile.name)+' · '+voiceSeconds.toFixed(1)+' s '+pb('mute','Remove','','link'):'Silent until you add a voice recording.'}</p>
 <p id="movieState" role="status">1080 × 1920 · WebM · 30 fps target</p>
 ${busy?pb('stop','Cancel render','CirclePause'):pb('movie','Render video','ArrowRight','primary')} ${pb('srt','Save timed SRT','Download','link')}`
}
function activatePlan(p){
 forgetMedia();plan=p;planError='';plans=[p,...plans.filter(a=>a!==p)];savePlan();close();render()
}
function planForm(edit){
 modal(edit?'Brief & memory':'New project',`<div class="stack">
 <label>What are we making?<textarea id="pmBrief" maxlength="3000" placeholder="Describe the result, audience and tone.">${edit?esc(plan.brief):''}</textarea></label>
 <select id="pmType" aria-label="Project type" ${edit?'disabled':''}>${options({Auto:'Detect project type',...Object.fromEntries(Object.keys(pipeline).map(k=>[k,k]))},edit?plan.type:'Auto')}</select>
 <label>Video duration in seconds <input type="number" id="pmSeconds" min="3" max="180" value="${edit?plan.seconds:20}"></label>
 <label>Shared notes<textarea id="pmNotes" maxlength="4000" placeholder="Style guide, source notes, preferences…">${edit?esc(plan.memory):''}</textarea></label>
 <small>Shared notes are included in every task prompt. Changing the brief keeps existing work for review.</small>
 ${pb(edit?'update':'create',edit?'Save changes':'Build timeline','ArrowRight','primary')}</div>`)
}
function detect(b){
 return /shorts?|youtube|video|reel|tiktok/i.test(b)?'YouTube Short':/\b(app|website|code|software|python|api)\b/i.test(b)?'Software':/research|study|investigate/i.test(b)?'Research':'Writing'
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
 if(a==='stop'){productionAbort?.abort();movieStop=true;return}
 if(busy)return
 const i=plan.index,route=routingFor(i),text=plan.drafts[i]||'',prompt=taskPrompt(i)
 switch(a){
 case 'batch':return planBatch()
 case 'batchGo':return doBatch()
 case 'remove':if(confirm('Delete this production and its saved drafts?')){plans=plans.filter(p=>p!==plan);activatePlan(plans[0]||freshPlan())}return
 case 'new':return planForm(false)
 case 'notes':return planForm(true)
 case 'create':case 'update':{
 const b=$('pmBrief').value.trim(),type=$('pmType').value,seconds=Number($('pmSeconds').value)
 if(!b||!Number.isFinite(seconds)||seconds<3||seconds>180)return notify('Add a brief and choose 3–180 seconds.')
 const p=a==='update'?plan:freshPlan(b,type==='Auto'?detect(b):type,plan.mode,seconds)
 const match=b.match(/\b(\d{1,3})[ -]?(?:s|sec|seconds?)\b/i)
 p.brief=b;p.memory=$('pmNotes').value;p.seconds=a==='create'&&seconds===20&&match?Math.max(3,Math.min(180,+match[1])):seconds
 if(a==='update'){close();savePlan();render();return}
 return activatePlan(p)}
 case 'list':return modal('Productions','<div class="stack">'+plans.map((p,j)=>pb('open:'+j,esc(p.brief.slice(0,65)),'Folder')).join('')+pb('new','New project','Plus')+pb('remove','Delete current production','Trash2','link')+'</div>')
 case 'open':return activatePlan(plans[+arg])
 case 'connect':return connected?setup():cloudSetup()
 case 'key':return linkBrowser()
 case 'disconnect':sessionKey='';balance=null;browserModels=[];close();break
 case 'step':plan.index=+arg;planError='';break
 case 'draft':if(text&&!confirm('Replace the current draft?'))return
 plan.drafts[i]=offline(i)||'';if(!plan.drafts[i])notify('Add a script first.');break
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
 case 'movie':return renderMovie()
 case 'audio':return $('voice').click()
 case 'mute':voiceFile=null;voiceSeconds=0;break
 case 'srt':{
 const s=i===3&&text?text:srtFile(cuts(productionScript(),voiceSeconds||plan.seconds))
 return s?file('Captions.srt',s,'text/plain'):notify('Add a script first.')}
 case 'log':return modal('Production activity','<pre>'+esc(plan.log.join('\n')||'No activity yet.')+'</pre>')
 case 'export':return modal('Export production','<p>Save the brief, shared notes, drafts and approved results. Download your video separately. Audio files and keys stay out of project backups.</p><div class="stack">'+pb('md','Production document','FileText')+pb('json','Editable project','Download')+(isVideo()?pb('srt','Script captions','Download'):'')+'</div>')
 case 'md':return file('Production.md','# '+plan.type+'\n\n'+plan.brief+'\n\n'+plan.memory+'\n\n'+bundle(),'text/markdown')
 case 'json':return file('Production.json',JSON.stringify(plan,null,2),'application/json')
 case 'import':return $('pmImport').click()
 default:return
 }
 savePlan();render()
})
document.addEventListener('input',e=>{
 if(e.target.id==='pmResult'){plan.drafts[plan.index]=e.target.value;$('pmWords').textContent=wordInfo(e.target.value);savePlan();showPoster()}
})
document.addEventListener('change',async e=>{
 let t=e.target,v=t.value
 if(!t.id.startsWith('pm')&&t.id!=='voice')return
 if(busy){render();return}
 if(t.id==='pmMode'){plan.mode=v;plan.route={}}
 else if(t.id==='pmRoute')plan.route[plan.index]=v
 else if(t.id==='pmTheme')plan.theme=v
 else if(t.id==='voice'&&t.files.length){
 const f=t.files[0],p=plan,url=URL.createObjectURL(f),audio=new Audio(url)
 audio.onloadedmetadata=()=>{URL.revokeObjectURL(url);if(plan!==p)return;if(!Number.isFinite(audio.duration)||audio.duration<1||audio.duration>180)return notify('Choose a recording between 1 and 180 seconds.');voiceFile=f;voiceSeconds=audio.duration;render()}
 audio.onerror=()=>{URL.revokeObjectURL(url);notify('Unsupported audio. Try MP3 or WAV.')};return
 }else if(t.id==='pmImport'&&t.files.length){
 try{
 if(t.files[0].size>2000000)throw Error()
 const src=JSON.parse(await t.files[0].text())
 if(!Object.hasOwn(pipeline,src.type)||!Object.hasOwn(modes,src.mode)||typeof src.brief!=='string')throw Error()
 const p=freshPlan(src.brief.slice(0,3000),src.type,src.mode,Math.min(180,Math.max(3,+src.seconds||20)))
 p.memory=String(src.memory||'').slice(0,4000)
 if(['Moonlight','Ocean','Ember'].includes(src.theme))p.theme=src.theme
 pipeline[p.type].forEach((_,j)=>{
 if(typeof src.drafts?.[j]==='string')p.drafts[j]=src.drafts[j].slice(0,40000)
 if(typeof src.items?.[j]?.text==='string')p.items[j]={text:src.items[j].text.slice(0,40000),source:'Imported'}
 })
 p.index=pipeline[p.type].findIndex((_,j)=>!p.items[j]);if(p.index<0)p.index=0
 return activatePlan(p)
 }catch{return notify('Choose a valid Connect production JSON file.')}
 }else return
 savePlan();render()
})

