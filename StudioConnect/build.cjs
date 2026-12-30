const fs=require('fs'),lucide=require('lucide'),path=require('path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')
const names='GitFork Gauge Sparkle Cpu ShieldCheck Bot Monitor LayoutDashboard MessageSquare Layers Boxes ChartNoAxesCombined Route SquareTerminal Settings2 UserRound Settings Menu ChevronDown CircleHelp RefreshCw Ellipsis Plus MessageSquarePlus SlidersHorizontal ArrowRight ArrowUpRight FileText ChevronRight Terminal Repeat2 Eraser Copy Download ArrowLeft LockKeyhole CirclePause Trash2 FlaskConical X Folder Search Paperclip Command Pin PanelLeft Archive'.split(' ')
const icons=Object.fromEntries(names.map(n=>[n,lucide[n].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')]))
const out=read('web/page.html').replace('/*STYLE*/',()=>read('web/style.css')+read('web/easy.css')+read('web/studio.css')+read('web/production.css')).replace('/*ICONS*/',()=> '/* '+read('LUCIDE-LICENSE.txt')+' */\nconst ICONS='+JSON.stringify(icons)).replace('/*APP*/',()=>read('web/core.js')+'\n'+read('web/art.js')+'\n'+read('web/easy.js')+'\n'+read('web/library.js')+'\n'+read('web/council.js')+'\n'+read('web/live.js')+'\n'+read('web/providers.js')+'\n'+read('web/movie.js')+'\n'+read('web/production.js')+'\n'+read('web/desk.js')+'\n'+read('web/batch.js')+'\n'+read('web/app.js'))
fs.writeFileSync('index.html',out)



