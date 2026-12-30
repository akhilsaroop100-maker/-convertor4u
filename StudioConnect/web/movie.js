let filmURL='',movieStop=false,voiceFile=null,voiceSeconds=0
const guardian="My guardian angel quit this morning. I asked for a sign he was serious. He sent me his résumé. Under work experience, he put twenty-three years of keeping one idiot alive. Under references, he listed every driver who ever slammed on the brakes for me."
function cuts(script,seconds){
 let lines=[]
 for(const sentence of script.trim().split(/(?<=[.!?,])\s+|\n+/)){
  let line=''
  for(const w of sentence.split(/\s+/)){
   if(line&&(line.length+w.length>32||line.split(' ').length>=6)){lines.push(line);line=''}
   line+=(line?' ':'')+w
  }
  if(line)lines.push(line)
 }
 const weights=lines.map(l=>Math.max(2,l.split(' ').length)+Number(/[.!?]$/.test(l))*.7)
 const total=weights.reduce((a,b)=>a+b,0)
 let t=0
 return lines.map((l,i)=>{let start=t;t+=seconds*weights[i]/total;return {l,start,end:t}})
}
function srtFile(frames){
 const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')
 return frames.map(({l,start,end},i)=>`${i+1}\n${stamp(start)} --> ${stamp(end)}\n${l}\n`).join('\n')
}
function drawFilm(canvas,frames,t,duration,theme){
 const c=canvas.getContext('2d'),gold=theme==='Ember',ice=theme==='Ocean'
 const light=gold?'#ffc37e':ice?'#8affeb':'#e5d9ff'
 const g=c.createLinearGradient(0,0,0,1920)
 g.addColorStop(0,'#070b20');g.addColorStop(.49,gold?'#b44e48':ice?'#197787':'#6751b5');g.addColorStop(.84,'#0b1022')
 c.save();c.scale(canvas.width/1080,canvas.height/1920);c.fillStyle=g;c.fillRect(0,0,1080,1920)
 const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 c.fillStyle='#fff'
 for(let i=1;i<165;i++){c.globalAlpha=.56+.36*Math.sin(t*2+i);circle((i*717.11+t*4)%1080,i*i*17%940,1+i%3*.5)}
 c.globalAlpha=1
 const x=540+32*Math.sin(t*.16),y=556+40*Math.cos(t*.17)
 c.fillStyle=light;c.shadowColor=light;c.shadowBlur=canvas.width*.07;circle(x,y,212);c.shadowBlur=0
 c.strokeStyle=light+'88';c.lineWidth=2
 for(let i=0;i<3;i++){c.beginPath();c.ellipse(x,y,269+i*74,265+i*32,t*.08+i,0,Math.PI*2);c.stroke()}
 for(let i=0;i<6;i++){
  c.fillStyle=['#4a396d','#372f5b','#242546','#191a36','#10152d','#090e20'][i]
  c.beginPath();c.moveTo(0,1920)
  for(let k=0;k<=1090;k+=8){
   let z=k+t*(i+1)*4
   c.lineTo(k,790+i*101+Math.sin(z*.008+i)*83+Math.cos(z*.015+i*4)*38+Math.sin(z*.061+i)*7+144*Math.sin(k/1080*Math.PI))
  }c.lineTo(1090,1920);c.fill()
 }
 const f=frames.find(v=>v.end>t)||frames.at(-1)
 if(f){
  const words=f.l.split(' '),lines=['']
  for(let w of words){
   if(lines.at(-1)&&lines.at(-1).length+w.length>15)lines.push('')
   lines[lines.length-1]+=(lines.at(-1)?' ':'')+w
  }
  c.textAlign='center';c.font='900 86px Arial';c.shadowColor='#070b22';c.shadowBlur=20
  lines.forEach((l,i)=>{c.fillStyle=i===lines.length-1?light:'white';c.fillText(l,520,1140+i*102-12*Math.min(1,(t-f.start)*7),865)})
 }
 c.restore()
}
function showPoster(){
 const poster=$('poster')
 if(!poster)return
 const script=productionScript()||plan.drafts[0]||(plan.brief===exampleBrief?'My guardian angel quit.':plan.brief)||'Your next story'
 drawFilm(poster,cuts(script,plan.seconds),0,plan.seconds,plan.theme)
}
function forgetMedia(){
 if(filmURL)URL.revokeObjectURL(filmURL)
 filmURL='';voiceFile=null;voiceSeconds=0
}
async function renderMovie(){
 const script=productionScript()
 if(!script.trim())return notify('Add your narration in the script step first.')
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return notify('Open this file in desktop Chrome or Edge to render.')
 const seconds=voiceSeconds||plan.seconds,frames=cuts(script,seconds)
 if(seconds>180||frames.length>seconds*2.5)return notify('Shorten your script or increase the duration for readable captions.')
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920
 let ctx,src,stream,recorder,parts=[],timer
 busy=true;movieStop=false
 try{
  if(voiceFile){
   ctx=new AudioContext();await ctx.resume()
   const dest=ctx.createMediaStreamDestination()
   src=ctx.createBufferSource();src.buffer=await ctx.decodeAudioData(await voiceFile.arrayBuffer());src.connect(dest)
   stream=canvas.captureStream(30);stream.addTrack(dest.stream.getAudioTracks()[0])
  }else stream=canvas.captureStream(30)
  recorder=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:8000000})
  let done=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=reject})
  recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
  drawFilm(canvas,frames,0,seconds,plan.theme)
  recorder.start(500);src?.start()
  let start=performance.now()
  timer=setInterval(()=>{
   let t=(performance.now()-start)/1000
   if(movieStop||t>=seconds||document.hidden){if(document.hidden)movieStop=true;clearInterval(timer);if(recorder.state==='recording')recorder.stop();return}
   drawFilm(canvas,frames,t,seconds,plan.theme)
   if($('movieState'))$('movieState').textContent='Rendering '+Math.floor(t/seconds*100)+'% · Keep this tab visible'
  },1000/30)
  await done
  if(movieStop)return notify('Render stopped. Keep this tab visible and retry.')
  let blob=new Blob(parts,{type:'video/webm'})
  if(!blob.size)throw Error()
  if(filmURL)URL.revokeObjectURL(filmURL)
  filmURL=URL.createObjectURL(blob)
  finishStep(steps().findIndex(s=>s[0]==='Render'),`1080 × 1920 WebM · ${seconds.toFixed(1)} s · ${voiceFile?'Narrated':'Silent'}. Save the video before closing this tab.`,'Browser renderer')
 }catch{notify('Render failed. Try desktop Chrome and a supported audio file.')}
 finally{clearInterval(timer);stream?.getTracks().forEach(t=>t.stop());ctx?.close();busy=false;render()}
}
