let draftPack=null
function planBatch(){
 const ids=steps().map((s,i)=>i).filter(i=>!plan.items[i]&&!plan.drafts[i]&&!portable(routingFor(i)))
 const tasks=ids.filter(i=>routingFor(i)!=='manual')
 const k=tasks.length?routingFor(tasks[0]):null
 const targets=tasks.filter(i=>routingFor(i)===k)
 if(!targets.length)return notify('No empty automatic steps. Choose a model or complete the next handoff.')
 const message=[plan.type,plan.brief,plan.memory,bundle(),'Produce a coherent draft for these steps. Return only a JSON object whose keys are exactly the titles below and whose values are plain strings. No Markdown fences.',...targets.map(i=>steps()[i][0]+' — '+steps()[i][1])].filter(Boolean).join('\n\n')
 if(message.length>24000)return notify('Shorten project context or generate one step at a time.')
 draftPack={id:plan.id,k,message,targets}
 modal('Prepare project drafts',`<p>${esc(nameOf(k))} · ${esc(targets.map(i=>steps()[i][0]).join(', '))}</p><p>Existing work is preserved. Review each draft before approving it. You handle manual prompts separately.</p>${`<p>${cloudKey(k)?'One free cloud request. Review all text below.':'Runs on this device.'}</p><pre>${esc(message)}</pre>`}${pb('batchGo',cloudKey(k)?'Send once':'Prepare drafts','Sparkle','primary')}`)
}
async function doBatch(){
 const p=draftPack;draftPack=null;close()
 if(!p||p.id!==plan.id||!live||busy)return
 const {k,message,targets}=p
 if(!engines(targets[0]).includes(k))return notify('Route unavailable. Refresh models.')
 busy=true;productionAbort=new AbortController();render()
 try{
 let data={}
 {
 const raw=await generateText(k,message,productionAbort.signal)
 if(productionAbort.signal.aborted)throw Error()
 try{data=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1))}
 catch{modal('Review unstructured response','<p>The model did not separate the steps. Copy useful text into the editor.</p><textarea readonly>'+esc(raw)+'</textarea>');return}
 }
 let added=0
 for(let i of targets){
 const value=data[steps()[i][0]]
 if(typeof value==='string'&&value.trim()&&!plan.drafts[i]&&!plan.items[i]){plan.drafts[i]=value.trim();added++}
 }
 if(!added)throw Error()
 plan.index=targets.find(i=>plan.drafts[i])??plan.index
 plan.log.unshift('Draft package · '+nameOf(k));planError='';savePlan()
 }catch{planError='Draft preparation stopped. Your saved work is unchanged. Try a single step.'}
 finally{busy=false;productionAbort=null;render();if(connected&&cloudKey(k))await sync(true)}
}

