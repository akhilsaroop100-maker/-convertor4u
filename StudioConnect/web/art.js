// Generate the hero on this device. Fixed seed keeps redraws stable.
function ribbon(){
 const c=$('ribbon'); if(!c)return
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(2,Math.max(devicePixelRatio,1.5))
 c.width=w*d;c.height=h*d
 const g=c.getContext('2d');g.scale(d*w/1000,d*h/240)
 let seed=71;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 g.globalCompositeOperation='lighter'
 function glow(x,y,r,color){
  let fill=g.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,color);fill.addColorStop(1,'#180b5200');g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2)
 }
 glow(765,112,155,'#4f1da950');glow(865,114,115,'#152d9144')
 for(let n=0;n<820;n++){
  let x=270+rnd()*740,y=rnd()*240,r=rnd()**4*1.15+.22
  g.fillStyle='rgba(190,178,255,'+(rnd()*.51)+')';g.beginPath();g.arc(x,y,r,0,7);g.fill()
 }
 function wave(x,u,layer){
  let a=(x-445)/530
  if(layer===1)return 146+68*Math.sin(7.6*a-1.25+u*1.8)+35*Math.cos(4*a+u*2.2)+35*u
  return 128+79*Math.sin(a*7.9-.5+u*1.45)+22*Math.cos(a*11-1.5*u)-37*Math.sin(u*3.14)*Math.cos(7*a+1)+u*24-29
 }
 const grad=g.createLinearGradient(300,0,1020,0)
 ;['#6133bb00','#6544ee','#b18eff','#6534ff','#ca8eff','#5051ff','#686cff','#ad5dfc'].forEach((s,i)=>grad.addColorStop(i/7,s))
 for(let layer of [1,0]){
  for(let j=0;j<116;j++){
   let u=j/115
   g.globalAlpha=layer?.065:.125;g.strokeStyle=grad;g.lineWidth=.48
   g.beginPath();for(let x=280;x<=1010;x+=3)g.lineTo(x,wave(x,u,layer));g.stroke()
   g.fillStyle=grad;g.globalAlpha=(layer?.21:.51)*(.6+Math.cos(u*13)*.33)
   for(let x=315+j%3;x<1004;x+=4.3){
    let y=wave(x,u,layer),r=.6+rnd()*.75
    g.fillRect(x,y,r,r)
   }
  }
 }
 g.globalAlpha=.88
 for(let j=0;j<1400;j++){
  let x=430+rnd()*580,y=wave(x,rnd(),0)+(rnd()-.5)*rnd()*115,r=.22+rnd()**5*1.25
  g.fillStyle='rgba(166,145,255,'+rnd()*.87+')';g.beginPath();g.arc(x,y,r,0,7);g.fill()
 }
 for(let [x,y] of [[640,141],[782,59],[872,123],[564,116],[962,75]]){
  glow(x,y,19,'#8652efb0');g.fillStyle='#e7e0ff';g.beginPath();g.arc(x,y,2.2,0,7);g.fill()
 }
}
function chart(){
 const c=$('chart');if(!c)return
 const w=c.clientWidth,h=c.clientHeight,d=2
 c.width=w*d;c.height=h*d
 let g=c.getContext('2d');g.scale(d,d)
 let period=+$('period').value
 const series=providers.filter(p=>p.key!=='plus'&&p.key!=='hermes'&&(!live||['local','router','browser'].includes(p.key))&&(live||p.key!=='browser'||events.some(e=>e.key==='browser')))
 let day=new Date();day.setHours(0,0,0,0)
 let dates=Array.from({length:period},(_,i)=>{let a=new Date(day);a.setDate(day.getDate()-period+1+i);return a})
 let data=series.map(p=>dates.map(a=>events.filter(e=>e.key===p.key&&new Date(e.time).toDateString()===a.toDateString()&&e.ok).length))
 let max=Math.max(4,Math.ceil(Math.max(...data.flat())/4)*4)
 let X=i=>29+(w-49)*i/(period-1),Y=n=>h-26-(h-40)*n/max
 function paint(idx=-1){
  g.clearRect(0,0,w,h);g.font='11px Segoe UI, Arial';g.fillStyle='#9999ac'
  for(let i=0;i<=4;i++){
   let y=Y(i*max/4);g.textAlign='left';g.fillText(i*max/4,0,y+4);g.strokeStyle='#30303a';g.setLineDash([3,4]);g.beginPath();g.moveTo(29,y);g.lineTo(w-18,y);g.stroke()
  }
  dates.forEach((a,i)=>{if(i%(w<390?2:1)===0){g.textAlign='center';g.fillText(a.toLocaleDateString('en-US',{weekday:'short'}),X(i),h-5)}})
  g.setLineDash([])
  data.forEach((line,k)=>{
   if(!line.some(Boolean))return
   let color=series[k].color
   g.beginPath();g.moveTo(X(0),Y(line[0]))
   for(let i=1;i<line.length;i++){let mid=(X(i-1)+X(i))/2;g.bezierCurveTo(mid,Y(line[i-1]),mid,Y(line[i]),X(i),Y(line[i]))}
   g.lineWidth=2.2;g.strokeStyle=color;g.stroke()
   let a=g.createLinearGradient(0,0,0,h-25);a.addColorStop(0,color+'37');a.addColorStop(1,color+'00')
   g.lineTo(X(period-1),Y(0));g.lineTo(X(0),Y(0));g.fillStyle=a;g.fill()
   if(idx!==-1){g.fillStyle=color;g.beginPath();g.arc(X(idx),Y(line[idx]),4,0,7);g.fill()}
  })
  if(!data.flat().some(Boolean)){g.fillStyle='#cac8db';g.textAlign='center';g.fillText('Run a task to see activity here',w/2,h/2)}
 }
 paint()
 c.onpointermove=e=>{let i=Math.min(period-1,Math.max(0,Math.round((e.offsetX-29)/(w-49)*(period-1))));paint(i);let out=$('hover');out.hidden=false;out.style.left=Math.min(w-144,X(i)+6)+'px';out.innerHTML=dates[i].toLocaleDateString()+'<br>'+series.map((p,j)=>p.name+' · '+data[j][i]).join('<br>')}
 c.onpointerleave=()=>{paint();$('hover').hidden=true}
 $('chartKeys').innerHTML=series.map(p=>'<span><i class="dot" style="color:'+p.color+'"></i>'+p.name+'</span>').join('')
 $('total').textContent=data.flat().reduce((a,b)=>a+b,0).toLocaleString()
}


