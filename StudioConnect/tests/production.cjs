require('node:fs').mkdirSync('../work',{recursive:true})
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
try{
 const p=await b.newPage({viewport:{width:1440,height:1000}}),errors=[]
 p.setDefaultTimeout(6000);p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 const click=a=>p.locator('[data-action="pm:'+a+'"]:visible').first().click()
 const link=require('url').pathToFileURL(require('path').resolve('index.html')).href
 await p.goto(link);await p.waitForSelector('#pmResult')
 await p.screenshot({path:'../work/desktop-studio.png'})
 for(let width of [390,340,820,1280]){
 await p.setViewportSize({width,height:850})
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),'overflow '+width)
 if(width===390)await p.screenshot({path:'../work/phone-studio.png'})
 }
 await click('batch');await click('batchGo')
 assert.equal(await p.evaluate(()=>Object.keys(plan.drafts).length),5)
 assert(!await p.evaluate(()=>document.body.innerText.includes('${')))
 for(let i=0;i<4;i++){
 assert((await p.inputValue('#pmResult')).length>0)
 await click('finish')
 }
 await click('movie')
 await p.waitForSelector('.saveFilm',{timeout:36000})
 const dl=p.waitForEvent('download');await p.click('.saveFilm');await (await dl).saveAs('../work/Studio-demo.webm')
 console.log('video',fs.statSync('../work/Studio-demo.webm').size,await p.evaluate(()=>[document.querySelector('video').videoWidth,document.querySelector('video').videoHeight]))
 await click('finish')
 await p.fill('#pmResult','Ready for human review');await click('finish')
 await click('export');const f=p.waitForEvent('download');await click('json');const path=await (await f).path()
 await p.click('[data-action=close]');await click('new')
 await p.fill('#pmBrief','Build an app for grocery shopping');await click('create')
 assert.equal(await p.evaluate(()=>plan.type),'Software')
 await p.selectOption('#pmMode','Strictly free')
 assert.equal(await p.evaluate(()=>routingFor(1)),'manual')
 await p.setInputFiles('#pmImport',path)
 await p.waitForFunction(()=>plan.type==='YouTube Short')
 await p.reload();assert.equal(await p.evaluate(()=>plan.items.length),7)
 console.log('export/import OK')
 await click('new');await p.fill('#pmBrief','A 15 second Short about a lost dog');await click('create')
 await p.evaluate(()=>{window.fetch=async(url,init)=>{
 if(url.endsWith('/key'))return Response.json({data:{is_free_tier:true,free_model_daily_requests:{limit:3,remaining:2,used:1}}})
 if(url.endsWith('/models'))return Response.json({data:[]})
 window.sent=init.body;return Response.json({choices:[{message:{content:'Test model draft'}}]})
 }})
 await click('connect');await p.fill('#directKey','fixture-only');await click('key')
 await click('run');assert(!await p.evaluate(()=>window.sent));await click('approve');await p.waitForFunction(()=>document.querySelector('#pmResult').value==='Test model draft')
 assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('fixture-only')))
 assert.deepEqual(errors,[]);console.log('production OK')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
