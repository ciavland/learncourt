const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const url='http://127.0.0.1:8791'
 const testFile={name:'Übung & Ziele.txt',mimeType:'text/plain',buffer:Buffer.from('Übung\n'.repeat(80000))}
 const before=await fetch(url+'/documents')
 assert.equal(before.status,401)
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
 const errors=[]
 try{
 for(const width of [320,1440]){
  const p=await browser.newPage({viewport:{width,height:700},isMobile:width===320,hasTouch:true})
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('dialog',d=>d.accept())
  await p.route('**/sync.js*',r=>r.fulfill({contentType:'text/javascript',body:"document.documentElement.classList.add('locked');\n"+fs.readFileSync('sync.js','utf8').replace(/^const endpoint=.*$/m,'const endpoint="'+url+'/plan"')}))
  await p.goto('http://127.0.0.1:3001/Lerncourt.html')
  await p.fill('#password','test-password')
  await p.tap('#form .primary')
  await p.waitForFunction(()=>syncButton.textContent==='Synchronisiert')
  await p.evaluate(()=>examUI(1))
  await p.tap('.documents summary')
  if(width===320){
   const send=()=>p.setInputFiles('.documents input',testFile)
   await send()
   await p.waitForSelector('.doc-download')
   await send()
   await p.getByText('bereits vorhanden.',{exact:false}).waitFor()
   assert.equal(await p.locator('.doc-download').count(),1)
   await p.setInputFiles('.documents input',{...testFile,name:'unzulässig.html'})
   await p.getByText('nicht unterstützt.',{exact:false}).waitFor()
   assert(await p.evaluate(()=>dlg.scrollWidth<=dlg.clientWidth+1))
  }else{
   await p.waitForSelector('.doc-download')
   await p.evaluate(()=>{dlg.close();timerUI(300)})
   await p.tap('.documents summary')
   assert.equal(await p.locator('.documents input').count(),0)
   const [file]=await Promise.all([p.waitForEvent('download'),p.tap('.doc-download')])
   assert.equal(file.suggestedFilename(),testFile.name)
   assert(fs.readFileSync(await file.path()).equals(testFile.buffer))
   await p.evaluate(()=>{dlg.close();examUI(2)})
   await p.tap('.documents summary')
   await p.getByText('Noch keine Unterlagen.').waitFor()
   await p.evaluate(()=>{dlg.close();config()})
   await p.tap('.documents summary')
   await p.tap('.doc-list .warning')
   await p.getByText('Datei gelöscht.').waitFor()
   assert.equal(await p.locator('.doc-download').count(),0)
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('OK: Auth, mobiler Upload, Duplikat, Typprüfung, Zuordnung, Download in Fokus, Löschen')
 }finally{await browser.close()}
})()
