const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const width of [320,1440]){
   const page=await browser.newPage({viewport:{width,height:800},isMobile:width===320,hasTouch:width===320})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('https://**/*',r=>r.request().url().endsWith('/documents')?
    r.fulfill({json:{documents:[{exam_id:2}]}}):r.abort())
   await page.goto('http://127.0.0.1:3000/Lerncourt.html')
   await page.evaluate(()=>{
    connection={token:'test'}
    exam(1).preparedBlockIds=forEx(1).map(t=>t.id)
    exam(3).preparedBlockIds=[forEx(3)[0].id]
    exam(4).materials='Buch'
    go(2)
   })
   await page.waitForSelector('[data-prep="2"].pending',{timeout:4000})
   assert.equal(await page.locator('.exam .ready').count(),1)
   assert.equal(await page.locator('.exam .pending').count(),3)
   assert.match(await page.locator('[data-prep="3"]').innerText(),/1 von/)
   assert.equal(await page.locator('[data-prep="5"]').innerText(),'Stoff fehlt')
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   await page.locator('[data-prep="1"]').click()
   assert.equal(await page.locator('#form .ready').count(),1)
   assert(await page.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1))
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width,'Prüfungsstatus OK')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
