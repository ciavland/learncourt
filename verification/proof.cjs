const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const engine=process.argv[2]||'chromium'
 const browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const width of [320,1366]){
   const page=await browser.newPage({viewport:{width,height:720}})
   page.setDefaultTimeout(5000)
   await page.route('https://**/*',r=>r.abort())
   await page.goto('http://127.0.0.1:3000/Lerncourt.html')
   await page.evaluate(()=>{
    connection=null
    document.querySelector('#gate')?.remove()
    dlg.close()
    const t=data.tasks.find(t=>t.e>0)
    t.proof={exam:t.e,answers:[],questions:[0,1].map(key=>({text:'Welche Antwort ist richtig?',why:'Erklärung',key,options:['A','B','Längere Antwort zum Testen der Darstellung auf dem Smartphone']}))}
    t.done=false
    toggle(t.id)
   })
   await page.locator('.check-option').first().click()
   await page.locator('.check-option').nth(1).click()
   assert.match(await page.locator('dialog').innerText(),/2\/2 richtig/)
   assert(await page.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1&&validPlan(data)&&progressInfo(data,vocabDay()).xp===10))
   await page.close()
  }
  console.log(engine,'OK · mobile und Desktop · zwei Fragen und XP')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
