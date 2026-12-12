// Timeline seconds are authored seconds, matching a Terrarium episode at speed 1.
function validate(p) {
  const validTime = t => Number.isFinite(t) && t >= 0 && t <= p.duration;
  if (!p || !Number.isFinite(p.duration) || p.duration <= 0 || p.duration > 14400 ||
      !Array.isArray(p.shots) || !p.shots.length || p.shots.length > 5000 ||
      !Array.isArray(p.captions) || p.captions.length > 10000) throw Error("Check duration, shots and captions.");
  p.shots.forEach((s,i)=>{
    if (!validTime(s.start) || s.start >= p.duration || typeof s.name !== 'string' ||
        (i ? s.start <= p.shots[i-1].start : s.start !== 0)) throw Error("Start the first shot at zero and order the rest by time.");
  });
  for (const c of p.captions) if (!Array.isArray(c) || !validTime(c[0]) || !validTime(c[1]) ||
      c[0] >= c[1] || typeof c[2] !== 'string') throw Error("Invalid subtitle timing or text.");
  return p;
}
function fromText(text,duration,step) {
  const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  if(!lines.length) throw Error("Enter one line per shot.");
  const d=duration || lines.length*step;
  return validate({duration:d, shots:lines.map((line,i)=>({start:d*i/lines.length,name:"Scene "+(i+1)})),
    captions:lines.map((line,i)=>[d*i/lines.length,d*(i+1)/lines.length,line])});
}
function fromSrt(text) {
  const ts=s=>{const [h,m,t]=s.replace(',','.').split(':'); return Number(h)*3600+Number(m)*60+Number(t)};
  const captions=text.trim().replace(/\r/g,'').split(/\n\s*\n/).map(block=>{
    const m=block.match(/^(?:\d+\s+)?(\d+:\d\d:\d\d[,.]\d+)\s*-->\s*(\d+:\d\d:\d\d[,.]\d+)[^\n]*\n([\s\S]+)$/);
    if(!m)throw Error("Check SRT cue formatting.");
    return [ts(m[1]),ts(m[2]),m[3].trim()];
  });
  if(captions.length>5000)throw Error("Split subtitles into smaller projects.");
  return validate({duration:Math.max(...captions.map(c=>c[1])),captions,
    shots:captions.map((c,i)=>({start:i?c[0]:0,name:"Cue "+(i+1)}))});
}
function stamp(t){return new Date(Math.round(t*1000)).toISOString().slice(11,23).replace('.',',')}
function subtitles(p){return [...p.captions].sort((a,b)=>a[0]-b[0]).map((c,i)=>
  (i+1)+"\n"+stamp(c[0])+" --> "+stamp(c[1])+"\n"+c[2]+"\n").join("\n")}
if(typeof module!=="undefined") module.exports={validate,fromText,fromSrt,subtitles};
if(typeof document!=="undefined") {
const $=id=>document.getElementById(id), video=$('video'), audio=$('audio'), canvas=$('screen'), ctx=canvas.getContext('2d');
const say=text=>$('status').textContent=text, fmt=n=>stamp(n).slice(n>=3600?0:3,8);
let project,position=0,index=0,playing=false,origin=0,raf,recorder,mixer,destination,recording=false,images=new Map(),episode=false;
const media=[video,audio],themes={
  Documentary:['#102e2b','#ff9c65','#fff5dd'],Shorts:['#282040','#fabe44','#fff'],Animation:['#315b78','#ffe07a','#fff'],
  Product:['#ecebe4','#904329','#142925'],Tutorial:['#1d324e','#8ce4cc','#fff'],Podcast:['#422744','#ffaca0','#fff'],
  Music:['#2c193a','#dfb5ff','#ffeffa'],Clean:['#111','#ccc','#fff']
};
function el(tag,text){const v=document.createElement(tag);if(text!=null)v.textContent=text;return v}
function active(t){let i=project.shots.findIndex(s=>s.start>t);return i<0?project.shots.length-1:i-1}
const end=i=>project.shots[i+1]?.start??project.duration;
function draw() {
  const w=canvas.width,h=canvas.height,unit=Math.min(w,h),style=$('style').value,colors=themes[style],
    i=active(position),s=project.shots[i],img=images.get(s),source=img?.pic||(video.readyState>=2?video:null);
  const progress=(position-s.start)/(end(i)-s.start);
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,w,h);
  const portrait=source && (source.videoWidth||source.width)<(source.videoHeight||source.height);
  const side=source && portrait && w/h>1.4 && style!=='Clean' && $('labels').checked;
  if(source) {
    const a=source.videoWidth||source.width,b=source.videoHeight||source.height;
    const scale=Math.min(w/a,h/b);
    ctx.drawImage(source,side?w*.94-a*scale:(w-a*scale)/2,(h-b*scale)/2,a*scale,b*scale);
  } else {
    ctx.strokeStyle=colors[1];ctx.globalAlpha=.34;ctx.lineWidth=unit*.002;
    for(let j=1;j<23;j++){
      ctx.beginPath();ctx.ellipse(w*.83,h*.27,unit*(j+progress)*.034,unit*(j+progress)*.017,position*.07+j*.03,0,Math.PI*2);ctx.stroke()
    }
    ctx.globalAlpha=1;
  }
  function wrap(text,x,y,max,size,center=false) {
    ctx.font='bold '+size+'px Arial';ctx.textAlign=center?'center':'left';
    let line='',lines=[];
    for(const word of text.split(/\s+/)){
      if(line && ctx.measureText(line+' '+word).width>max){lines.push(line);line=''}
      line+=(line?' ':'')+word;
    }
    if(line)lines.push(line);
    lines.forEach((v,j)=>ctx.fillText(v,x,y+(j-(lines.length-1)/2)*size*1.14,max));
  }
  const wide=side?w*.55:w*.85;
  if($('labels').checked && style!=='Clean'){
    ctx.textAlign='left';
    if(source&&!side){ctx.fillStyle='#061a1ad9';ctx.fillRect(0,0,w,unit*.16)}
    ctx.fillStyle=source&&!side?'#fff':colors[1];ctx.font='bold '+unit*.028+'px monospace';
    ctx.fillText($('title').value.toUpperCase(),w*.055,source&&!side?unit*.05:h*.16,wide);
    ctx.fillStyle=source&&!side?'#fff':colors[2];ctx.font=unit*(source && !side ? .058 : .094)+'px Georgia';
    ctx.fillText(s.name,w*.055,source&&!side?unit*.123:h*.46,wide);
    if(!source||side){
      ctx.fillStyle=colors[1];ctx.font='bold '+unit*.026+'px monospace';
      ctx.fillText('SHOT  '+String(i+1).padStart(2,'0')+' / '+project.shots.length,w*.055,h*.84);
      ctx.fillRect(w*.055,h*.89,wide*position/project.duration,unit*.007)
    }
  }
  if($('burn').checked){
    const text=project.captions.filter(c=>c[0]<=position&&c[1]>position).map(c=>c[2]).join(' ');
    if(text){
      const x=side?w*.055:w/2,y=side||!source?h*.64:h*.81;
      ctx.fillStyle=source&&!side?'#fff':colors[2];
      if(source&&!side){ctx.shadowBlur=9;ctx.shadowColor='#000';ctx.shadowOffsetY=2}
      wrap(text,x,y,wide,unit*Math.min(.052,1.8/Math.sqrt(text.length*10)),!side);
      ctx.shadowBlur=ctx.shadowOffsetY=0;
    }
  }
  $('seek').value=position;$('time').textContent=fmt(position)+' / '+fmt(project.duration);
}
function resize(){
  const [w,h]={'16:9':[1280,720],'9:16':[720,1280],'1:1':[1080,1080],'4:5':[864,1080]}[$('ratio').value];
  canvas.width=w;canvas.height=h;draw()
}
function inspector(){
  let s=project.shots[index];$('shot').value=s.name;$('start').value=s.start;$('start').disabled=!index;
  $('asset').textContent=images.get(s)?.name||'No still';$('remove').disabled=!images.has(s);
  $('join').disabled=!index||episode;$('split').disabled=episode;
  $('cues').replaceChildren(el('small','Captions · start / end / text'));
  for(const c of project.captions.filter(c=>c[0]>=s.start&&c[0]<end(index))){
    let row=el('div');row.className='cue';
    for(let k=0;k<3;k++){
      let input=el('input');input.value=c[k];input.setAttribute('aria-label',['Caption start','Caption end','Caption text'][k]);
      if(k<2){input.type='number';input.step='.01'}
      input.onchange=()=>{let old=c[k];c[k]=k===2?input.value:Number(input.value);
        try{validate(project);draw();if(k===0)inspector()}catch(e){c[k]=old;input.value=old;say(e.message)}};
      row.append(input)
    }
    let del=el('button','×');del.setAttribute('aria-label','Remove caption');del.onclick=()=>{project.captions.splice(project.captions.indexOf(c),1);inspector();draw()};
    row.append(del);$('cues').append(row)
  }
}
function select(i){
  index=i;[...$('strip').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));inspector();
}
function timeline(){
  $('strip').replaceChildren();$('seek').max=project.duration;$('total').textContent=project.shots.length+' shots';
  project.shots.forEach((s,i)=>{let b=el('button');b.append(el('small',fmt(s.start)),document.createTextNode(s.name));b.onclick=()=>seek(s.start);$('strip').append(b)});
  select(active(position));draw()
}
function install(p){
  validate(p);stop();project=p;episode=p.shots.some(s=>s.from||s.to);images.clear();position=0;
  if(p.title)$('title').value=String(p.title);
  if(p.studio && Object.hasOwn(themes,p.studio.style)&&['16:9','9:16','1:1','4:5'].includes(p.studio.ratio)){
    for(const id of ['style','ratio'])$(id).value=p.studio[id];
    for(const id of ['labels','burn','mute'])$(id).checked=!!p.studio[id]
  }
  video.muted=$('mute').checked;
  resize();timeline();seek(0);
  say(episode?'Episode loaded. Pair it with its render. Camera and action data stay in the JSON.':'Timeline ready. Select a shot to customise it.')
}

function seek(t){
  stop();position=Math.max(0,Math.min(project.duration,t));
  for(const m of media)if(m.readyState)m.currentTime=Math.min(position,m.duration);
  select(active(position));draw()
}
function stop(){
  playing=false;cancelAnimationFrame(raf);media.forEach(m=>m.pause());
  if(recorder?.state==='recording')recorder.stop();
  $('play').textContent='▶ Play'
}
function tick(){
  if(!playing)return;
  position=Math.min(project.duration,(performance.now()-origin)/1000);
  const i=active(position);if(i!==index)select(i);draw();
  if(position>=project.duration){stop();return}
  raf=requestAnimationFrame(tick);
}
async function play(){
  if(playing){stop();return}
  if(position>=project.duration)seek(0);
  if(mixer)await mixer.resume();
  await Promise.all(media.filter(m=>m.readyState&&position<m.duration).map(m=>m.play()));
  playing=true;origin=performance.now()-1000*position;$('play').textContent='Ⅱ Pause';tick()
}
function safe(fn){return async e=>{try{await fn(e)}catch(err){say(err.message);stop()}}}
function download(blob,name){
  const a=el('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function lock(state){
  recording=state;
  for(const e of document.querySelectorAll('aside,.inspector,#strip,#seek,#play,#save,#srt'))e.inert=state;
  $('record').textContent=state?'Stop export':'Export video ↗'
}
$('record').onclick=safe(async()=>{
  if(recording){stop();return}
  if(!window.MediaRecorder||!canvas.captureStream)throw Error('Use a desktop browser with MediaRecorder and canvas capture.');
  if(media.some(m=>m.src&&m.readyState<2))throw Error('Wait for the media to load.');
  seek(0);
  if(!mixer){
    mixer=new AudioContext();destination=mixer.createMediaStreamDestination();
    for(const m of media){let node=mixer.createMediaElementSource(m);node.connect(destination);node.connect(mixer.destination)}
  }
  await mixer.resume();
  const stream=canvas.captureStream(30);
  stream.addTrack(destination.stream.getAudioTracks()[0]);
  const mime=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
  if(!mime)throw Error('Video recording unavailable in this browser.');
  recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6500000});
  const chunks=[];
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  recorder.onstop=()=>{
    stream.getVideoTracks().forEach(t=>t.stop());lock(false);
    if(chunks.length)download(new Blob(chunks,{type:mime}),'Convertor4U.'+(mime.includes('mp4')?'mp4':'webm'));
    say(position>=project.duration?'Export complete.':'Export stopped early. Check the partial video.')
  };
  recorder.onerror=()=>{stop();lock(false);say('Recording failed. Try a shorter project.')};
  recorder.start(1000);lock(true);draw();say('Recording in real time. Keep this tab visible until the end.');await play()
});
$('play').onclick=safe(play);$('seek').oninput=e=>seek(+e.target.value);
$('build').onclick=safe(()=>install(fromText($('script').value,audio.duration||video.duration,Number($('seconds').value))));
$('project').onchange=safe(async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value='';
  if(f.size>5000000)throw Error("Use a project smaller than 5 MB.");
  const data=await f.text();
  if(f.name.toLowerCase().endsWith('.srt')){
    const p=fromSrt(data);p.duration=Math.max(p.duration,audio.duration||video.duration||0);install(p);
  }else install(JSON.parse(data))
});
$('shot').onchange=()=>{project.shots[index].name=$('shot').value;timeline()};
$('start').onchange=safe(()=>{
  const s=project.shots[index],old=s.start;s.start=+$('start').value;
  try{validate(project)}catch(e){s.start=old;inspector();throw e}
  seek(s.start);timeline()
});
$('split').onclick=safe(()=>{
  if(position-project.shots[index].start<.05||end(index)-position<.05)throw Error('Move the slider inside a shot to split.');
  stop();project.shots.splice(index+1,0,{name:'New shot',start:position});timeline()
});
$('join').onclick=()=>{if(index&&!episode){stop();images.delete(project.shots[index]);project.shots.splice(index,1);timeline()}};
$('add').onclick=()=>{let s=project.shots[index];project.captions.push([s.start,end(index),'New caption']);inspector();draw()};
$('still').onchange=safe(async e=>{
  const f=e.target.files[0];if(!f)return;e.target.value='';const s=project.shots[index],pic=new Image();
  pic.src=URL.createObjectURL(f);try{await pic.decode()}finally{URL.revokeObjectURL(pic.src)}
  images.set(s,{pic,name:f.name});inspector();draw()
});
$('remove').onclick=()=>{images.delete(project.shots[index]);inspector();draw()};
for(const id of ['video','audio']){
  const m=$(id);
  $(id+'File').onchange=e=>{
    const f=e.target.files[0];if(!f)return;stop();
    if(m.src.startsWith('blob:'))URL.revokeObjectURL(m.src);
    m.src=URL.createObjectURL(f);m.onloadedmetadata=()=>{
      seek(0);say('Loaded '+f.name+' · '+fmt(m.duration)+'. Create timeline to fit your script, or keep the current edit.')
    }
  };
  m.onerror=()=>say('Cannot play this media. Try H.264 MP4, WAV or MP3.')
}
video.onseeked=video.onloadeddata=draw;
$('mute').onchange=()=>video.muted=$('mute').checked;
for(const id of ['style','ratio','title','burn','labels'])$(id).oninput=resize;
$('save').onclick=()=>{
  const studio={style:$('style').value,ratio:$('ratio').value,labels:$('labels').checked,burn:$('burn').checked,mute:$('mute').checked,
    stills:project.shots.map(s=>images.get(s)?.name||null)};
  download(new Blob([JSON.stringify({...project,title:$('title').value,studio},null,2)],{type:'application/json'}),'Convertor4U-project.json')
};
$('srt').onclick=()=>download(new Blob([subtitles(project)],{type:'text/plain'}),'captions.srt');
install(fromText($('script').value,0,5));
// Optional local demonstration starts here.
}
