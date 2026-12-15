/* Testet den tatsächlichen App-Code in Node mit einem minimalen DOM-Ersatz. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const app = read('Lerncourt.html').match(/<script>([\s\S]*?)<\/script>/)[1];
const elements = new Map();
const document = { getElementById(id) {
  if (!elements.has(id)) elements.set(id,{value:'',innerHTML:'',showModal(){},close(){},insertAdjacentHTML(){}});
  return elements.get(id);
}};
const ctx = vm.createContext({document,structuredClone,localStorage:{getItem:()=>null,setItem(){}},setInterval(){},console,assert});
ctx.window=ctx;
vm.runInContext(app,ctx,{filename:'Lerncourt.html'});
const result = vm.runInContext(`(()=>{
  for (let v=0;v<3;v++) {go(v); assert.ok($('board').innerHTML.length>10)}
  const ts=data.tasks;
  // Bewusste Erweiterung: 20 datierte Prüfungen plus 2 offene Vorführungen.
  assert.equal(data.ex.filter(a=>a.d).length,20);
  assert.equal(data.ex.filter(a=>!a.d).length,2);
  assert.equal(exam(20).d,'2027-01-31');
  assert.ok(exam(21).performance && exam(22).performance);
  assert.deepEqual(data.practicePending,[]);
  assert.deepEqual(data.examPending,[]);
  assert.equal(school(ts).length,78);
  assert.equal(ts.filter(isPractice).length,58);
  assert.equal(ts.length,136);
  assert.equal(sum(school(ts)),3160);
  assert.equal(sum(ts.filter(isPractice)),1160);
  assert.equal(sum(ts),4320);
  // Alle ursprünglichen 74 Karten samt Terminen, Inhalten und Startzeiten bleiben erhalten.
  for(const original of initial.tasks){
    assert.equal(JSON.stringify(task(original.id)),JSON.stringify(original));
    assert.equal(slot(task(original.id)),schedule(initial.tasks.filter(t=>t.d===original.d))[original.id]);
  }
  assert.equal(new Set(ts.map(t=>t.id)).size,ts.length);
  assert.equal(data.start,'2026-12-21');
  for (const e of data.ex) assert.ok(forEx(e.id).length>=3,e.n);
  for (const t of ts) {
    assert.ok(exam(t.e) && t.d>=data.start && t.d<deadline(exam(t.e)),t.n);
    assert.ok(Number.isInteger(slot(t)),t.n);
  }
  for (const d of new Set(ts.map(t=>t.d))) {
    let a=on(d).sort((x,y)=>slot(x)-slot(y));
    assert.ok(school(a).length<=2 && sum(school(a))<=90,d);
    assert.ok(!busy[d] || date(d).getDay()!==2,d);
    for(let i=1;i<a.length;i++) assert.ok(slot(a[i])>=slot(a[i-1])+a[i-1].m+10,d);
    for(const t of a){
      const [s,e,b,z,g]=busy[d]||[];
      if(e)assert.ok(slot(t)>=e+45,d);
      if(b)assert.ok(slot(t)+t.m<=b-40 || slot(t)>=z+60,d);
      assert.ok(slot(t)+t.m<=1380,d);
      if(g)assert.ok(slot(t)+t.m<=g-45 || slot(t)>=z+60,d);
    }
  }
  for(const [d,v] of Object.entries(busy)) {
    if(date(d).getDay()===1)assert.ok(v[4]===1000 && v[5]===1095,d);
    if(date(d).getDay()===2)assert.equal(v[1],995,d);
  }
  const practiceDays=[...new Set(ts.filter(isPractice).map(t=>t.d))].sort();
  assert.equal(practiceDays.filter(d=>d<'2027-01-04').length,9);
  const schoolDays=practiceDays.filter(d=>d>='2027-01-04');
  assert.equal(schoolDays.length,20);
  for(let i=1;i<schoolDays.length;i++)assert.ok([2,3].includes((date(schoolDays[i])-date(schoolDays[i-1]))/86400000));
  for(const d of practiceDays){
    const p=on(d).filter(isPractice);
    assert.equal(p.length,2);assert.equal(p[0].m,20);assert.equal(p[1].m,20);
    assert.notEqual(p[0].e,p[1].e);
  }
  const timeline=weekTimeline('2027-01-04',on('2027-01-04'));
  assert.ok(timeline.indexOf('Schule')<timeline.indexOf('Probeklausur'));
  assert.ok(timeline.indexOf('Probeklausur')<timeline.indexOf('Projekt Gaming'));
  assert.ok(timeline.indexOf('Merkmale')<timeline.indexOf('Projekt Gaming'));
  assert.ok(timeline.indexOf('Projekt Gaming')<timeline.indexOf('Basketball'));
  // Vor und nach Training getrennt prüfen. Training ersetzt die Pause dazwischen.
  const mo='2027-01-04',tu='2027-01-05',we='2027-01-06',th='2027-01-07';
  const pair=(d,m,n)=>schedule([{id:1,d,m},{id:2,d,m:n}]);
  assert.equal(dayBudget(mo,[]).capacity,175);
  assert.equal(dayBudget(tu,[]).capacity,150);
  assert.equal(pair(mo,115,60)[2],1320);
  assert.equal(pair(mo,115,61),null);
  assert.equal(pair(tu,60,90)[1],1040);
  assert.equal(pair(tu,60,90)[2],1290);
  assert.equal(pair(tu,61,90),null);
  assert.equal(pair(tu,90,60)[1],1290);
  assert.equal(pair(tu,60,91),null);
  assert.equal(pair(we,80,80)[2],1080);
  assert.equal(pair(we,80,81),null);
  assert.equal(eveningStart(we),null);
  assert.equal(schedule([{id:1,d:we,m:1,period:'after'}]),null);
  assert.equal(pair(th,110,90)[2],1290);
  assert.equal(schedule([{id:1,d:mo,m:61,period:'after'}]),null);
  assert.equal(schedule([{id:1,d:tu,m:61,period:'before'}]),null);
  assert.ok(schedule([{id:1,d:tu,m:40,period:'after'},{id:2,d:tu,m:40,period:'after'}]));
  assert.equal(schedule([{id:1,d:tu,m:40,period:'after'},{id:2,d:tu,m:41,period:'after'}]),null);
  // Mehr als zwei Blöcke sind bei manueller Planung erlaubt, sofern alles passt.
  assert.ok(schedule([{id:1,d:'2027-01-04',m:20},{id:2,d:'2027-01-04',m:20},{id:3,d:'2027-01-04',m:20}]));
  const legacy=[{id:1,d:'2027-01-04',m:20,at:1380},{id:2,d:'2027-01-04',m:20,at:1380}];
  const copy=JSON.stringify(legacy);assert.ok(schedule(legacy));assert.equal(JSON.stringify(legacy),copy);
  assert.equal(dayBudget('2027-01-04',legacy).remaining,125);
  assert.match(card(task(300)),/45 min/);
  assert.ok(!/\\d{2}:\\d{2}/.test(card(task(300))));
  const old=structuredClone(initial);old.tasks[0].notes='Eigene Notiz';old.tasks[0].done=true;
  assert.ok(upgradePlan(old));assert.equal(old.tasks[0].notes,'Eigene Notiz');assert.ok(old.tasks[0].done);
  const saved=JSON.stringify(old);assert.equal(upgradePlan(old),false);assert.equal(JSON.stringify(old),saved);
  old.tasks=old.tasks.filter(t=>t.id!==20000);upgradePlan(old);assert.ok(!old.tasks.some(t=>t.id===20000));
  const full=structuredClone(initial);full.tasks=full.tasks.filter(t=>t.d!=='2026-12-21');
  full.tasks.push({id:999,e:1,d:'2026-12-21',m:480,at:600,n:'Eigene Planung'});
  upgradePlan(full);assert.ok(full.practicePending.includes('2026-12-21'));assert.ok(!full.tasks.some(t=>isPractice(t)&&t.d==='2026-12-21'));
  let output;
  download=s=>{output=s};
  ics();
  return {output,data};
})()`,ctx);
const canonical=s=>s.replace(/\r/g,'').replace(/^DTSTAMP:.*$/gm,'').trim();
assert.equal((result.output.match(/BEGIN:VEVENT/g)||[]).length,136);
assert.match(result.output,/\r\nBEGIN:VEVENT\r\n/);
assert.equal((result.output.match(/^DTSTART;VALUE=DATE:\d{8}\r?$/gm)||[]).length,136);
assert.equal((result.output.match(/^DTEND;VALUE=DATE:\d{8}\r?$/gm)||[]).length,136);
assert.equal((result.output.match(/^TRANSP:TRANSPARENT\r?$/gm)||[]).length,136);
assert.equal((result.output.match(/^DESCRIPTION:\d+ Minuten\./gm)||[]).length,136);
assert.ok(!/^DTSTART:.*T/m.test(result.output));
if(process.argv.includes('--export')) {
  fs.writeFileSync(path.join(root,'Lernzeiten.ics'),result.output);
}
assert.ok(canonical(result.output)===canonical(read('Lernzeiten.ics')),'Kalender stimmt nicht mit der App überein');
for (const name of fs.readdirSync(path.join(root,'sources'))) {
  if(name.endsWith('.ics'))assert.match(read('sources/'+name),/END:VCALENDAR/);
}
console.log('OK · 20 Prüfungen, 2 offene Vorführungen, 78 Lernblöcke + 58 Klavierblöcke, flexibles Tagesbudget, Pausen, Migration und ICS ohne Uhrzeiten');
