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
// [name, category, format, seconds per shot, palette, title, shot headings, sample narration]
const presets = [
  ["Field Notes","Documentary","16:9",5,["#103e39","#fda374","#fff7df"],"Where the tide goes",
    "Low tide|The shoreline|Incoming water|The turning point|A new edge|Return",
    "At dawn, the shore looks almost empty.|A line of shells marks the last high tide.|Water slips back across the sand.|The same rocks slowly disappear.|The beach feels smaller now.|Tomorrow we will see a different shore."],
  ["Midnight Files","Documentary","16:9",6,["#131937","#dab3ff","#fff3da"],"The 12:12 mystery",
    "12:12|An ordinary day|A pattern|A small experiment|One last look",
    "Why does this time feel familiar?|Think of every clock you saw today.|Repeated numbers stand out.|Write down every time you check tomorrow.|Which numbers will you remember?"],
  ["Quick Take","Social","9:16",3,["#351648","#ff845d","#ffefa3"],"A better first cut",
    "Start here|Cut the pause|Show the result|Add context|Replay",
    "Watch the first three seconds.|Trim the silence before the action.|Show the finished shot first.|Now explain how you got there.|Play it again and compare."],
  ["Studio Launch","Brand","16:9",4,["#f1eede","#d04e26","#202925"],"Introducing Sol",
    "A softer start|Meet Sol|One touch|After dark|Make it yours",
    "Your desk light sets the mood.|A simple light for a quieter workspace.|Turn the dial to change the warmth.|Dim the room and keep the page bright.|Find your favourite setting."],
  ["3D Blender","Animation","9:16",4,["#163d39","#f19d51","#fff0ce"],"Under the canopy",
    "A tiny world|First steps|A discovery|Back home",
    "A small creature stirs under the leaves.|It steps into a patch of sunlight.|A single drop hangs above the moss.|Then it slips back under cover."],
  ["Paper Classroom","Learn","16:9",5,["#fae7b9","#ad4825","#233c38"],"Seeing fractions",
    "One whole|Two pieces|One half|Four pieces|Same amount",
    "Begin with a single sheet of paper.|Fold it into two equal parts.|Shade just one side.|Fold it once more.|Two quarters cover the same area as one half."],
  ["On Air","Audio","1:1",6,["#492438","#fbbfa3","#fff1cf"],"After hours",
    "A question|The answer|A surprise|One takeaway",
    "When did you decide to change direction?|It started with a tiny experiment.|Then someone asked for a second episode.|You can begin with a single conversation."],
  ["Signal","Audio","16:9",4,["#201245","#c8fc61","#fff6fa"],"Night drive",
    "Intro|Verse|Lift|Chorus|Outro",
    "Streetlights draw a line.|The city drifts behind us.|Turn the volume up.|Follow the rhythm home.|Let the last note fade."],
  ["Travel Journal","Social","4:5",5,["#153857","#fec65e","#fff7e1"],"A morning in Durban",
    "First light|The promenade|A pause|Along the shore|One last frame",
    "Begin where the sea meets the city.|Follow the curve of the promenade.|Stop for coffee before the crowds.|Listen to the waves roll in.|Keep a little of that morning."],
  ["Step by Step","Learn","16:9",5,["#182e55","#76d5fc","#fff8ed"],"Edit your first clip",
    "Import|Trim|Caption|Review|Export",
    "Choose your source clip.|Set the first frame on the action.|Add a line of readable text.|Play it back with the sound off.|Export a short test first."],
  ["Gallery Edit","Brand","4:5",5,["#471f26","#f69a95","#fff1d3"],"The autumn collection",
    "First impression|Texture|Detail|In motion|The collection",
    "Start with the silhouette.|Move close enough to see the weave.|Hold on the finishing details.|Show how the fabric moves.|Bring the full collection into view."],
  ["After Dark","Documentary","16:9",7,["#190f13","#fb6848","#ffe3c2"],"The last train",
    "11:58 PM|Empty platform|A sound|The tunnel|Silence",
    "There were no trains left on the board.|Only a coat hung on the bench.|Then the rails began to hum.|Two lights appeared around the bend.|And just as suddenly, they went out."]
].map(([name,group,ratio,step,palette,title,headings,lines],id)=>({
  id,name,group,ratio,step,palette,title,headings:headings.split('|'),lines:lines.split('|')
}));

function makePreset(p) {
  const edit=fromText(p.lines.join('\n'),0,p.step);
  edit.title=p.title;
  edit.shots.forEach((s,i)=>s.name=p.headings[i]);
  edit.studio={style:p.name,ratio:p.ratio,labels:true,burn:true,mute:false};
  return edit;
}

// Each cover and its corresponding timeline use the same drawing routine.
function artwork(c,p,w,h,t,cover=false) {
  const [base,accent,ink]=p.palette, tau=Math.PI*2;
  c.save();
  c.fillStyle=base;c.fillRect(0,0,w,h);
  const size=Math.min(w*.56,h*.94);
  c.translate(w*(cover ? .77 : .80),h*(cover ? .49 : .24));
  c.scale(size,size);
  if(!cover)c.globalAlpha=.42;
  const disk=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
  const line=(points,col,width=.006,close=false)=>{
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(close){c.closePath();c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=width;c.stroke()}
  };
  const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
  const ring=(r,col,th=.008)=>{c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle=col;c.lineWidth=th;c.stroke()};
  const wobble=Math.sin(t*1.4);
  switch(p.id){
    case 0:
      disk(.02,-.12+wobble*.025,.205,accent);
      for(let k=0;k<10;k++){
        const pts=Array.from({length:65},(_,j)=>[j/66-.52,.04+k*.036+.045*Math.sin(j*.17+t+k*.32)]);
        line(pts,base,.04);line(pts,ink,.006)
      }break;
    case 1:
      for(let j=0;j<46;j++)disk(Math.sin(j*45)*.5,Math.cos(j*11)*.5,.005+.003*Math.sin(j+t),ink);
      c.rotate(-.25+t*.03);ring(.35,accent);ring(.39,ink,.003);disk(0,0,.26,ink);disk(.09,-.05,.23,base);
      for(let j=0;j<12;j++){c.rotate(tau/12);rect(-.006,.32,.012,.04,accent)}break;
    case 2:
      c.rotate(-.1);for(let j=0;j<3;j++){const x=j*.22-.34+wobble*.03;line([[x,-.29],[x+.18,0],[x,.29]],j===1?ink:accent,.12)}break;
    case 3:
      for(let j=0;j<22;j++){c.beginPath();c.ellipse(0,.22-j*.018,.29-j*.003,.096,.18*wobble,0,tau);c.fillStyle=j===21?accent:base;c.fill();c.strokeStyle=ink;c.lineWidth=.005;c.stroke()}break;
    case 4:
      c.rotate(.14*wobble);
      for(let j=2;j>=0;j--){const y=j*.155-.2;
        line([[-.31,y],[0,y-.15],[.31,y],[0,y+.15]],j===0?ink:accent,0,true);
        line([[-.31,y],[0,y+.15],[0,y+.26],[-.31,y+.11]],'#ba5c2f',0,true);
        line([[0,y+.15],[.31,y],[.31,y+.11],[0,y+.26]],'#da823f',0,true)
      }break;
    case 5:
      for(let j=-5;j<=5;j++){line([[-.5,j*.1],[.5,j*.1]],'#d7c397',.003);line([[j*.1,-.5],[j*.1,.5]],'#d7c397',.003)}
      c.rotate(t*.08);disk(0,0,.29,accent);rect(0,-.3,.30,.30,base);ring(.29,ink,.014);line([[-.33,0],[.33,0]],ink);line([[0,-.33],[0,.33]],ink);break;
    case 6:
      for(let j=-12;j<=12;j++){const a=.045+.27*Math.abs(Math.sin(t*2+j*.63)*Math.cos(j*.12));rect(j*.036,-a,.021,2*a,j%3?accent:ink)}break;
    case 7:
      c.rotate(t*.5);disk(0,0,.4,'#100c1f');for(let j=1;j<13;j++)ring(.12+j*.021,j%3?'#52407e':ink,.003);
      disk(0,0,.13,accent);disk(0,0,.026,base);rect(-.012,-.35,.025,.06,accent);break;
    case 8:
      disk(.08,-.06,.24,accent);line([[-.6,.31],[-.15,-.12],[.05,.08],[.29,-.17],[.62,.31]],'#467891',0,true);
      line([[-.62,.33],[-.23,.02],[.04,.21],[.34,0],[.7,.33]],'#09253c',0,true);
      for(let j=0;j<4;j++)rect(-.35+j*.05+wobble*.025,.36+j*.035,.62-j*.1,.008,ink);break;
    case 9:
      for(let j=0;j<3;j++){let x=j*.08-.32,y=j*.15-.26;rect(x,y,.48,.119,accent);rect(x+.02,y+.021,.075,.075,base);rect(x+.13,y+.05,.27,.014,base)}
      c.translate(.12+wobble*.05,.04);line([[0,0],[.09,.25],[.13,.135],[.26,.12]],ink,0,true);break;
    case 10:
      c.rotate(.4+t*.04);for(let j=0;j<8;j++){c.rotate(tau/8);c.beginPath();c.ellipse(.18,0,.195,.069,0,0,tau);c.fillStyle=j%2?ink:accent;c.fill()}disk(0,0,.07,base);break;
    case 11:
      c.rotate(.12*wobble);for(let j=0;j<14;j++){let r=.48-j*.031;
        line([[-r,r],[-r,-r],[r,-r],[r,r]],j%3?'#863426':accent,.009)}
      disk(-.041,.01,.023,ink);disk(.041,.01,.023,ink);break;
  }
  c.restore();
  if(cover){
    c.fillStyle=ink;c.textAlign='left';c.font='bold 21px monospace';c.fillText(p.group.toUpperCase(),32,45);
    c.font='52px Georgia';p.name.split(' ').forEach((word,i)=>c.fillText(word,30,147+i*52,w*.47));
    c.font='bold 19px monospace';c.fillText(p.ratio+'   /   '+p.step*p.lines.length+' SEC',32,h-28)
  }
}

if(typeof module!=="undefined") module.exports={validate,fromText,fromSrt,subtitles,presets,makePreset,artwork};
if(typeof document!=="undefined") {
const $=id=>document.getElementById(id), video=$('video'), audio=$('audio'), canvas=$('screen'), ctx=canvas.getContext('2d');
const say=text=>$('status').textContent=text, fmt=n=>stamp(n).slice(n>=3600?0:3,8);
let project,position=0,index=0,playing=false,origin=0,raf,recorder,mixer,destination,recording=false,images=new Map(),episode=false;
const media=[video,audio],themes={
  Documentary:['#102e2b','#ff9c65','#fff5dd'],Shorts:['#282040','#fabe44','#fff'],Animation:['#315b78','#ffe07a','#fff'],
  Product:['#ecebe4','#904329','#142925'],Tutorial:['#1d324e','#8ce4cc','#fff'],Podcast:['#422744','#ffaca0','#fff'],
  Music:['#2c193a','#dfb5ff','#ffeffa'],Clean:['#111','#ccc','#fff']
};
for(const p of presets)themes[p.name]=p.palette;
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
  } else if(presets.some(p=>p.name===style)) {
    artwork(ctx,presets.find(p=>p.name===style),w,h,position);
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
  templateInfo(presets.find(t=>t.name===$('style').value));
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
  recording=state;$('browse').disabled=state;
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
let currentTemplate=0;
const library=$('library'),editor=$('editor');
function openGallery(){
  if(recording)return;
  stop();library.hidden=false;editor.hidden=true;
  $('save').hidden=$('record').hidden=true;
  $('browse').textContent='Back to editor';window.scrollTo(0,0)
}
function openEditor(){
  delete editor.dataset.initial;
  library.hidden=true;editor.hidden=false;
  $('save').hidden=$('record').hidden=false;
  $('browse').textContent='Templates';window.scrollTo(0,0);resize()
}
function clearMedia(){
  stop();
  for(const m of media){
    m.onloadedmetadata=null;
    if(m.src.startsWith('blob:'))URL.revokeObjectURL(m.src);
    m.removeAttribute('src');m.load()
  }
  for(const k of ['videoFile','audioFile','project','still'])$(k).value=''
}
function templateInfo(p){
  $('templateName').textContent=p?p.name:'Custom project';
  $('blenderHelp').hidden=!(p?.id===4||episode)
}
function startTemplate(p){
  if(currentTemplate!==null && !editor.dataset.initial && !window.confirm('Start a new project? Unsaved changes and attached media will be cleared. Choose “Look only” to keep this edit.'))return;
  clearMedia();currentTemplate=p.id;
  $('script').value=p.lines.join('\n');$('seconds').value=p.step;
  install(makePreset(p));templateInfo(p);openEditor();
  if(p.id===4){
    say('Pair a Blender episode JSON with its rendered MP4. The sample cards are placeholders for your render.');
    // PRIVATE_EXAMPLE
  }
}
function useLook(p){
  currentTemplate=p.id;$('style').value=p.name;
  templateInfo(p);openEditor();
  say('Applied '+p.name+'. Your media, frame size, captions and timings are unchanged.')
}
function gallery(group='All'){
  const q=$('filter').value.trim().toLowerCase();
  library.dataset.group=group;
  for(const b of $('groups').children)b.setAttribute('aria-pressed',b.textContent===group);
  const list=presets.filter(p=>(group==='All'||p.group===group)&&
    [p.name,p.title,p.group,p.ratio,p.id===4?'3d blender animation terrarium':'',p.id===1?'mystery':p.id===2?'shorts reels tiktok':p.id===3?'product launch':p.id===6?'podcast':p.id===7?'music':p.id===9?'tutorial':p.id===11?'horror':''].join(' ').toLowerCase().includes(q));
  $('cards').replaceChildren();
  for(const p of list){
    const card=el('article'),cover=el('canvas'),heading=el('h3',p.name),controls=el('div');
    cover.width=640;cover.height=360;cover.setAttribute('aria-label',p.name+' preview');
    artwork(cover.getContext('2d'),p,640,360,0,true);
    const use=el('button','Use template'),look=el('button','Look only');
    use.className='accent';use.onclick=()=>startTemplate(p);look.onclick=()=>useLook(p);
    for(const b of [use,look])b.setAttribute('aria-label',b.textContent+' · '+p.name);
    controls.append(use,look);card.append(cover,heading,el('p',p.title+' · '+p.lines.length+' shots'),controls);$('cards').append(card)
  }
  $('found').textContent=list.length?list.length+' of '+presets.length+' templates':'No matches. Try another category or search term.'
}
for(const g of ['All',...new Set(presets.map(p=>p.group))]){
  const b=el('button',g);b.onclick=()=>{$('filter').value='';gallery(g)};$('groups').append(b)
}
$('filter').oninput=()=>gallery(library.dataset.group);
$('browse').onclick=()=>library.hidden?openGallery():openEditor();
for(const p of presets)$('style').add(new Option(p.name,p.name));
$('style').addEventListener('change',()=>templateInfo(presets.find(p=>p.name===$('style').value)));
install(makePreset(presets[0]));$('script').value=presets[0].lines.join('\n');
templateInfo(presets[0]);gallery();openGallery();

}
