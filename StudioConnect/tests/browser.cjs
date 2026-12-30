const {chromium}=require('playwright'),assert=require('node:assert/strict'),cp=require('node:child_process')
process.chdir(require('path').join(__dirname,'..'))
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
let child
try{
const ctx=await b.newContext({viewport:{width:1300,height:980}}),p=await ctx.newPage(),errors=[]
p.setDefaultTimeout(16000)
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
const click=a=>p.locator('[data-action="'+a+'"]:visible').first().click()
await p.addInitScript(()=>Object.defineProperty(window,'LanguageModel',{value:undefined}))
await p.goto(require('url').pathToFileURL(require('path').resolve('index.html')).href)
await p.click('[data-action=new]');await p.keyboard.press('Control+k');await p.fill('#commandQuery','provider');await p.press('#commandQuery','Enter');await p.waitForSelector('dialog[open]');await click('close')
await p.setInputFiles('#uploads',{name:'notes.md',mimeType:'text/plain',buffer:Buffer.from('Line one.\nThe calibration score was 79 percent.')})
await click('engine:evidence');await p.fill('#prompt','calibration');await click('send')
assert.match(await p.innerText('.answer'),/line 2/)
await click('new')
await click('projects');await p.fill('#addProject input','Launch');await p.click('#addProject button')
await p.click('[data-action^="project:"]');await p.click('[data-action^="start:"]')
await click('example');await p.press('#prompt','Enter')
assert.match(await p.innerText('.answer'),/workspace|cloud/)
await click('edit');await p.fill('#rename','Saved idea');await click('update')
await click('edit');await click('pin');await p.reload()
await click('find');await p.fill('#query','saved');await p.click('#matches button')
assert.equal(await p.innerText('.threadTitle h2'),'Saved idea')
await click('temp');await p.fill('#prompt','Temporary only.');await click('send')
assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('Temporary only')))
await p.reload();await click('nav:Settings')
await p.selectOption('[data-pref=accent]','Blue')
await p.reload();assert.equal(await p.getAttribute('body','data-accent'),'Blue')
await click('mode:demo');await click('compare')
await p.locator('dialog input').first().check();await p.locator('dialog input').nth(1).check()
await click('applyCouncil');await click('send');await p.waitForSelector('.responses article:nth-child(2)')
await click('continue:0:0');assert.equal(await p.locator('.answer').count(),1)
await click('mode:real')
for(let width of [1280,390,340]){
 await p.setViewportSize({width,height:850})
 for(let a of ['nav:Providers','nav:Settings','nav:Overview','pick','close']){
  await click(a)
  assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),a+width)
 }
}
await p.click('header [data-action=fold]');await click('find');await click('close')
await p.click('aside [data-action=fold]');await p.setViewportSize({width:1280,height:900})
await click('nav:Providers');await click('provider:groq')
await p.locator('#snapshot input').first().fill('100');await p.locator('#snapshot input').last().fill('69')
await p.locator('#snapshot button').click()
assert.match(await p.innerText('.compact'),/69/)
child=cp.spawn(process.env.PY||'python',['-u','connect.py','serve','--no-browser'],{windowsHide:true,env:{...process.env,OPENROUTER_API_KEY:''}})
const url=await new Promise((resolve,reject)=>{child.once('error',reject);child.stdout.once('data',d=>resolve(String(d).trim()));child.once('exit',()=>reject(Error('companion exited')))})
console.log(url);p.on("requestfailed",r=>console.log(r.failure()));const response=p.waitForResponse(r=>r.url().endsWith('/api/status'),{timeout:45000}).catch(()=>null)
await p.setViewportSize({width:390,height:800})
await p.goto(url+'#openrouter',{timeout:10000,waitUntil:'domcontentloaded'});console.log('page ready')
await p.evaluate(()=>{
 
 window.open=()=>{
 const mock={location:{replace:u=>window.handoff=u}}
 return mock
 }
})
await click('signin')
await p.waitForFunction(()=>window.handoff)
const target=new URL(await p.evaluate(()=>window.handoff))
assert.equal(target.origin,'https://openrouter.ai')
const q=target.searchParams
const tab=await p.context().newPage()
assert.equal(q.get('code_challenge_method'),'S256')
assert.equal(new URL(q.get('callback_url')).origin,new URL(url).origin)
assert(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth))
await tab.goto(q.get('callback_url')+'?error=access_denied')
await p.waitForFunction(()=>document.querySelector('#setupState')?.textContent.includes('did not complete'))
await tab.close()
await p.setViewportSize({width:1280,height:900})
await p.reload();await click('new');console.log(await p.title());assert.equal((await response).status(),200)
await click('setup');await click('cloud');assert.equal(await p.locator('#providerKey').count(),1);await click('close')
assert.equal(await p.evaluate(async()=> (await fetch('/api/status',{method:'POST'})).status),403)
await p.route('**/api/status',r=>r.fulfill({json:{models:['cold','ready:7b','test-coder'],running:['ready:7b'],free:{remaining:0,limit:50}}}))
await p.reload();await p.waitForFunction(()=>document.querySelector('.tools').textContent.includes('ready:7b'))
await p.fill('#prompt','debug Python code');assert.match(await p.innerText('#autoHint'),/test-coder/);await p.fill('#prompt','');await click('pick');assert.doesNotMatch(await p.innerText('dialog'),/OpenRouter/)
await click('engine:m%3Acold');assert.match(await p.innerText('.picker'),/cold/)
let calls=[]
await p.route('**/api/stream',r=>{calls.push(r.request().postDataJSON());return r.fulfill({contentType:'application/x-ndjson',body:'{"text":"fixture "}\n{"text":"reply"}\n{"done":true,"model":"mock"}\n'})})
await p.fill('#prompt','private input');await click('send');await p.waitForSelector('#thread .answer')
assert.equal(calls[0].model,'cold');assert.match(await p.innerText('#thread .answer'),/fixture reply/)
await p.route('**/api/status',r=>r.fulfill({json:{models:['cold'],running:['cold'],cloudModels:['org/test:free'],free:{remaining:10,limit:50}}}))
await click('pick');await click('scan');await p.waitForFunction(()=>status.free?.remaining===10&&!checking)
await click('pick');await p.fill('#filterModels','org/test');await click('engine:or%3Aorg%2Ftest%3Afree');await p.setInputFiles('#uploads',{name:'report.csv',mimeType:'text/csv',buffer:Buffer.from('amount,95')});await p.waitForSelector('.filechip');await p.fill('#prompt','public input');await click('send')
assert.match(await p.innerText('dialog pre'),/amount,95/);assert.doesNotMatch(await p.innerText('dialog pre'),/private input/);assert.equal(calls.length,1)
await click('close');await click('include');await click('send')
assert.match(await p.innerText('dialog pre'),/private input/);await click('confirmSend')
await p.waitForSelector('.responses:nth-child(4)');assert.equal(calls.length,2);assert.equal(calls[1].approve,true);assert.equal(calls[1].cloudModel,'org/test:free')
assert.deepEqual(errors,[]);console.log('All browser checks passed')
}finally{if(child)child.kill();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})






