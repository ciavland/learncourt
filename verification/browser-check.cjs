const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
 const context=await browser.newContext({viewport:{width,height},timezoneId:'Europe/Zurich',locale:'de-CH',acceptDownloads:true});
 const page=await context.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:3000/Lerncourt.html');
 const baseline=await page.evaluate(()=>JSON.stringify(data));
 for(const [i,view] of ['board','week','exams'].entries()){
  await page.getByRole('button',{name:['Lernboard','Wochenplan','Prüfungen'][i],exact:true}).click();
  assert(await page.locator('#board > *').count()>0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+view);
  await page.screenshot({path:`/workspace/lerncourt/verification/${name}-${view}.png`,fullPage:true});
 }
 await page.getByRole('button',{name:'Wochenplan',exact:true}).click();
 await page.evaluate(()=>{week='2026-12-28';render()});
 await page.getByRole('button',{name:'Nächste Woche',exact:true}).click();
 assert.equal(await page.evaluate(()=>week),'2027-01-04');
 await page.getByRole('button',{name:'Vorherige Woche',exact:true}).click();
 assert.equal(await page.evaluate(()=>week),'2026-12-28');
 await page.getByLabel('Fach',{exact:true}).selectOption('Physik');
 assert(await page.locator('#board .tag').evaluateAll(es=>es.every(e=>e.textContent==='Physik')));
 await page.getByLabel('Fach',{exact:true}).selectOption('');
 await page.evaluate(()=>block(300));
 await page.getByLabel('Datum',{exact:true}).fill('2027-01-08');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 assert.match(await page.locator('#err').innerText(),/Bitte wähle/);
 await page.getByLabel('Datum',{exact:true}).fill('2026-12-21');
 await page.getByLabel('Startzeit · leer für automatische Planung').fill('23:00');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 assert.match(await page.locator('#err').innerText(),/Kein Platz/);
 await page.getByLabel('Startzeit · leer für automatische Planung').fill('');
 await page.getByLabel('Stoff, Lernziele und Notizen').fill('Browserprüfung – Testnotiz');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 await page.reload();assert.equal(await page.evaluate(()=>task(300).notes),'Browserprüfung – Testnotiz');
 await page.evaluate(()=>toggle(300));assert(await page.evaluate(()=>task(300).done));
 await page.getByRole('button',{name:'Rückgängig',exact:true}).click();assert(!await page.evaluate(()=>task(300).done));
 await page.evaluate(()=>timerUI(300));await page.getByRole('button',{name:'Start',exact:true}).click();
 await page.waitForFunction(()=>end>0&&seconds<2700,{},{timeout:5000});
 await page.getByRole('button',{name:'Pause',exact:true}).click();assert.equal(await page.evaluate(()=>end),0);
 await page.getByRole('button',{name:'Schliessen',exact:true}).click();
 await page.evaluate(()=>config());
 const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Plan als JSON sichern',exact:true}).click();
 const dl=await downloadPromise;const file=await dl.path();
 const exported=JSON.parse(require('node:fs').readFileSync(file,'utf8'));
 assert.equal(exported.tasks.find(t=>t.id===300).notes,'Browserprüfung – Testnotiz');
 await page.evaluate(()=>{task(300).notes='geändert';save();config()});
 await page.getByLabel('Sicherung laden').setInputFiles(file);
 await page.waitForFunction(()=>task(300).notes==='Browserprüfung – Testnotiz');
 await page.evaluate(()=>{localStorage.removeItem(key)});await page.reload();
 assert.equal(await page.evaluate(()=>JSON.stringify(data)),baseline);
 assert.deepEqual(errors,[]);
 console.log(name+': 3 Ansichten ohne Überbreite, Jahreswechsel, Fachfilter, Prüfungsgrenze, Zeitkonflikt, Notizen/Neuladen, Rückgängig, Timer, JSON-Rundlauf OK');
 await context.close();
}
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
