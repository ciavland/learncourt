require('../cloudflare/discord/build.cjs')
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const engine=process.argv[2]||'chromium'
 const browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  let cloud={version:0},errors=[]
  const page=async (width,deep=false)=>{
   const p=await browser.newPage({viewport:{width,height:740},isMobile:width<600,hasTouch:true})
   p.setDefaultTimeout(6000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('https://**/*',async route=>{
    const req=route.request()
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'PUT,GET,OPTIONS'}
    if(req.method()==='OPTIONS')return route.fulfill({headers,status:204})
    if(req.method()==='PUT'){
     const obj=req.postDataJSON()
     assert.equal(obj.version,cloud.version)
     cloud={version:obj.version+1,plan:obj.plan}
    }
    return route.fulfill({json:cloud,headers})
   })
   await p.goto('http://127.0.0.1:3000/Lerncourt.html'+(deep?'#vokabeln':''))
   await p.evaluate(()=>syncPlan('test'))
   if(deep)assert.equal(await p.evaluate(()=>view),3)
   else await p.locator('#nav button').last().tap()
   return p
  }
  const a=await page(1400)
  const initial=structuredClone(cloud.plan)
  assert.equal(await a.evaluate(()=>vocabDeck.length),500)
  assert(await a.evaluate(()=>vocabDeck.every(c=>c.de&&c.example&&c.translation&&c.answers.every(x=>x&&vocabGrade(c,x)==='yes'))))
  assert.deepEqual(await a.evaluate(()=>[[54,'le scarpe'],[54,'scarpe'],[54,'i scarpe'],[54,'le scrape'],[74,'meglio'],[80,'gia'],[22,"L'acqua"],[54,'']].map(([id,s])=>vocabGrade(vocabDeck[id-1],s))),['yes','article','article','spelling','yes','accent','yes','skip'])
  assert(await a.evaluate(()=>{
   let v={words:{}}
   for(let i=0;i<5;i++){
    const day=v.words[1]?.due||'2027-01-01'
    v.round={ids:[1,1],day,misses:[],hits:0,pos:0}
    vocabRecord(v,true);vocabRecord(v,true)
    if(v.words[1].level!==i+1||v.words[1].due!==add(day,[1,3,7,14,30][i])||!validVocab(v))return false
   }
   return !validVocab({words:{},round:{ids:[501]}})&&validPlan(JSON.parse(JSON.stringify(data)))
  }))
  await a.getByText('Runde starten',{exact:true}).tap()
  await a.waitForFunction(()=>!working)
  const first=cloud.plan.vocab.round.ids[0]
  await a.locator('.vSkip').tap()
  await a.waitForFunction(()=>!working)
  assert.equal(cloud.plan.vocab.words[first].errors,1)
  assert.equal(cloud.plan.vocab.round.ids[4],first)
  const {act}=await import('../cloudflare/discord/coach.mjs')
  const state={}
  const prompt=act(cloud.plan,state,Date.now(),'daily','',cloud.version)
  assert(prompt.data.content.includes("2/"+cloud.plan.vocab.round.ids.length))
  const skip=prompt.data.components[0].components[1].custom_id
  act(cloud.plan,state,Date.now(),skip,'',cloud.version++)
  const b=await page(320,true)
  assert.equal(await b.evaluate(()=>data.vocab.round.pos),2)
  await b.evaluate(()=>{connection=null;localStorage.removeItem(syncKey)})
  await b.locator('#vAnswer').fill('<img src=x>')
  await b.locator('.vTrainer .primary').tap()
  assert.equal(await b.locator('.vResult img').count(),0)
  await b.locator('#vNext').tap()
  await b.reload()
  await b.locator('#nav button').last().tap()
  assert.equal(await b.evaluate(()=>data.vocab.round.pos),3)
  await b.evaluate(()=>{
   connection=null
   while(document.getElementById('vAnswer')){
    const r=data.vocab.round
    $('vAnswer').value=vocabDeck[r.ids[r.pos]-1].answers[0]
    answerVocab();answerVocab()
   }
  })
  assert(await b.getByText('Runde geschafft!').isVisible())
  await b.locator('.vTrainer summary').tap()
  await b.locator('#vSearch').fill('Schuhe')
  assert.equal(await b.locator('#vList div').count(),1)
  assert(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&validPlan(JSON.parse(JSON.stringify(data)))))
  const expected=await b.evaluate(()=>data.vocab)
  assert.equal(expected.completedDay,expected.round.day)
  assert.match(act({...cloud.plan,vocab:expected},state,Date.now(),'daily','',cloud.version).data.content,/bereits erledigt/)
  b.on('dialog',dialog=>dialog.accept())
  await b.evaluate(()=>config())
  const [backup]=await Promise.all([b.waitForEvent('download'),b.getByText('Plan als JSON sichern',{exact:true}).click()])
  await b.evaluate(()=>delete data.vocab)
  await b.getByLabel('Sicherung laden').setInputFiles(await backup.path())
  await b.waitForFunction(()=>!!data.vocab)
  assert.deepEqual(await b.evaluate(()=>data.vocab),expected)
  const [copy]=await Promise.all([b.waitForEvent('download'),b.evaluate(()=>offline())])
  const offlinePage=await browser.newPage()
  await offlinePage.setContent(require('node:fs').readFileSync(await copy.path(),'utf8'))
  await offlinePage.evaluate(()=>go(3))
  assert.deepEqual(await offlinePage.evaluate(()=>data.vocab),expected)
  assert.equal(await offlinePage.locator('script[src]').count(),0)
  const {vocab,learning,...rest}=cloud.plan
  assert(Object.values(learning).some(d=>d.web.skipped===1&&d.discord.skipped===1))
  assert.deepEqual(rest,initial)
  assert.deepEqual(errors,[])
  console.log(engine,'500 words · grading · intervals · mobile · sync · reload · completed round OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
