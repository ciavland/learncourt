const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 try{
  for(const granted of [true,false]){
   const context=await browser.newContext({permissions:granted?['notifications']:[]})
   const page=await context.newPage()
   page.setDefaultTimeout(6000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto('http://127.0.0.1:3000/Lerncourt.html')
   const button=page.getByRole('button',{name:'Fokus starten'}).first()
   assert(await button.locator('svg').isVisible())
   await button.click()
   const choice=page.locator('#notifyEnd')
   assert(!await choice.isChecked())
   if(granted){
    await choice.check()
    await page.waitForFunction(()=>alertsEnabled)
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.reload()
    await button.click()
    assert(await choice.isChecked())
    await page.evaluate(()=>{
     window.calls=0
     const show=ServiceWorkerRegistration.prototype.showNotification
     ServiceWorkerRegistration.prototype.showNotification=function(...args){
      window.calls++
      return show.apply(this,args)
     }
    })
   }else assert(await choice.isDisabled())
   await page.click('#start')
   await page.click('#start')
   assert.equal(await page.evaluate(()=>end),0)
   await page.click('#start')
   await page.evaluate(()=>{end=Date.now()-1;tick();tick()})
   assert.match(await page.innerText('#timerResult'),/Fokuszeit beendet/)
   if(granted){
    await page.waitForFunction(()=>window.calls===1)
    await page.waitForFunction(async()=> (await (await navigator.serviceWorker.ready).getNotifications()).length>0)
    const titles=await page.evaluate(async()=>{
     const notes=await (await navigator.serviceWorker.ready).getNotifications()
     for(const n of notes)n.close()
     return notes.map(n=>n.title)
    })
    assert.deepEqual(titles,['Lerncourt · Fokuszeit beendet'])
    await choice.uncheck()
    await page.click('#start')
    await page.evaluate(()=>{end=Date.now()-1;tick()})
    assert.equal(await page.evaluate(()=>window.calls),1)
   }
   assert.deepEqual(errors,[])
   console.log(granted?'OK: Systemmeldung, Pause, Neustart, Abwahl':'OK: blockierte Meldungen und In-App-Hinweis')
   await context.close()
  }
 }finally{await browser.close()}
})()
