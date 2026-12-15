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
  await page.screenshot({path:`/workspace/learncourt/verification/${name}-${view}.png`,fullPage:true});
 }
 await page.getByRole('button',{name:'Wochenplan',exact:true}).click();
 await page.evaluate(()=>{week='2026-12-28';render()});
 await page.getByRole('button',{name:'Nächste Woche',exact:true}).click();
 assert.equal(await page.evaluate(()=>week),'2027-01-04');
 // Auf dem Bildschirm stehen Lern- und Klavierkarten vor dem abendlichen Training.
 const monday=await page.locator('#board > section').first().innerText();
 assert(monday.indexOf('Schule')<monday.indexOf('Probeklausur'));
 assert(monday.indexOf('Merkmale')<monday.indexOf('Projekt Gaming'));
 assert(monday.indexOf('Projekt Gaming')<monday.indexOf('Basketball'));
 const wednesday=await page.locator('#board > section').nth(2).innerText();
 assert(wednesday.indexOf('Klavierstücke für EnZ')<wednesday.indexOf('Basketball'));
 assert.match(wednesday,/40 min Klavier/);
 assert(await page.locator('#board .card .meta').evaluateAll(es=>es.every(e=>! /\d{2}:\d{2}/.test(e.textContent))));
 assert.match(monday,/25 min frei/);
 assert.match(wednesday,/20 min Pausen/);
 await page.screenshot({path:`/workspace/learncourt/verification/${name}-school-week.png`,fullPage:true});
 // Eine weitere kurze Klaviereinheit passt trotz mehr als zwei vorhandenen Karten.
 // Anschliessend muss ein zu grosser Block vollständig am bisherigen Tag bleiben.
 await page.evaluate(()=>{drag=20000;drop({preventDefault(){},currentTarget:{classList:{remove(){}}}},'2027-01-06')});
 assert.equal(await page.evaluate(()=>task(20000).d),'2027-01-06');
 await page.getByRole('button',{name:'Rückgängig',exact:true}).click();
 assert.equal(await page.evaluate(()=>task(20000).d),'2026-12-21');
 const moving=await page.evaluate(()=>on('2027-01-08').find(t=>t.m===50).id);
 await page.evaluate(id=>{drag=id;drop({preventDefault(){},currentTarget:{classList:{remove(){}}}},'2027-01-06')},moving);
 assert.equal(await page.evaluate(id=>task(id).d,moving),'2027-01-08');
 assert.match(await page.locator('#toast').innerText(),/Nicht verschoben/);
 // Drag-and-drop im tatsächlichen Browser, nicht nur über die Planungsfunktion.
 if(name==='desktop'){
  const original=await page.evaluate(()=>task(319).d);
  const from=page.locator('#board .card').filter({has:page.getByRole('heading',{name:'Merkmale an Textbeispielen erklären',exact:true})}).first();
  await from.dragTo(page.locator('#board > section').nth(5).locator('.day'));
  assert.equal(await page.evaluate(()=>task(319).d),'2027-01-09');
  await page.getByRole('button',{name:'Rückgängig',exact:true}).click();
  assert.equal(await page.evaluate(()=>task(319).d),original);
 }
 await page.getByRole('button',{name:'Prüfungen',exact:true}).click();
 assert.equal(await page.getByText('Datum offen',{exact:true}).count(),2);
 await page.locator('.exam').filter({has:page.getByRole('heading',{name:'Vorführung IU',exact:true})}).click();
 assert.equal(await page.getByLabel('Termin',{exact:true}).inputValue(),'');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 await page.locator('.exam').filter({has:page.getByRole('heading',{name:'Vorführung EnZ',exact:true})}).click();
 await page.getByLabel('Termin',{exact:true}).fill('2027-02-06');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 assert.equal(await page.evaluate(()=>exam(22).d),'2027-02-06');
 await page.locator('.exam').filter({has:page.getByRole('heading',{name:'Vorführung IU',exact:true})}).click();
 await page.getByRole('button',{name:'Im Board',exact:true}).click();
 assert(await page.locator('#board .card').count()>0);
 assert(await page.locator('#board .tag').evaluateAll(es=>es.every(e=>e.textContent==='Klavier · IU')));
 await page.evaluate(()=>{filter=0;subject='';go(1);week='2027-01-04';render()});
 await page.evaluate(()=>block(20000));
 assert.equal(await page.getByLabel('Prüfung oder Übungsbereich').inputValue(),'-101');
 await page.getByLabel('Stoff, Lernziele und Notizen').fill('Test: IU-Stück');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 assert.equal(await page.evaluate(()=>task(20000).notes),'Test: IU-Stück');
 await page.evaluate(()=>{week='2027-01-04';render()});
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
 assert.equal(await page.locator('input[type=time]').count(),0);
 await page.getByLabel('Minuten',{exact:true}).fill('480');
 await page.getByRole('button',{name:'Speichern',exact:true}).click();
 assert.match(await page.locator('#err').innerText(),/Tagesbudget überschritten/);
 await page.getByLabel('Minuten',{exact:true}).fill('45');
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
 await page.evaluate(()=>config());
 const old=await page.evaluate(()=>{const x=structuredClone(initial);x.tasks[0].notes='Alte Sicherung';x.tasks[0].done=true;x.tasks[0].at=1380;return JSON.stringify(x)});
 await page.getByLabel('Sicherung laden').setInputFiles({name:'alt.json',mimeType:'application/json',buffer:Buffer.from(old)});
 await page.waitForFunction(()=>task(300).notes==='Alte Sicherung');
 assert.equal(await page.evaluate(()=>data.tasks.length),136);
 assert(await page.evaluate(()=>task(300).done));
 assert.equal(await page.evaluate(()=>task(300).at),1380);
 await page.reload();assert.equal(await page.evaluate(()=>data.tasks.length),136);
 // Offline-Export enthält den migrierten Plan samt noch offenen Vorführungen.
 await page.evaluate(()=>config());
 const offlinePromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Offline-App herunterladen',exact:true}).click();
 const offline=await offlinePromise;const offlinePath=await offline.path();
 const offlinePage=await context.newPage();await offlinePage.setContent(require('node:fs').readFileSync(offlinePath,'utf8'));
 assert.equal(await offlinePage.evaluate(()=>data.tasks.length),136);
 assert.equal(await offlinePage.evaluate(()=>exam(21).d),null);
 assert.equal(await offlinePage.evaluate(()=>task(300).at),1380);
 await offlinePage.close();
 await page.evaluate(()=>{localStorage.removeItem(key)});await page.reload();
 assert.equal(await page.evaluate(()=>JSON.stringify(data)),baseline);
 assert.deepEqual(errors,[]);
 console.log(name+': Ansichten, flexibler Wochenplan, Tagesbudget und Verschieben, IU/EnZ-Bearbeitung, offene Vorführungen/Terminvergabe, Jahreswechsel, Filter, Konflikte, Speicherung, Timer, JSON alt/neu und Offline-Export OK');
 await context.close();
}
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
