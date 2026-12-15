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
const ctx = vm.createContext({document,structuredClone,localStorage:{getItem:()=>null},setInterval(){},console,assert});
ctx.window=ctx;
vm.runInContext(app,ctx,{filename:'Lerncourt.html'});
const result = vm.runInContext(`(()=>{
  for (let v=0;v<3;v++) {go(v); assert.ok($('board').innerHTML.length>10)}
  const ts=data.tasks;
  assert.equal(data.ex.length,19);
  assert.equal(ts.length,74);
  assert.equal(sum(ts),3000);
  assert.equal(new Set(ts.map(t=>t.id)).size,ts.length);
  assert.equal(data.start,'2026-12-21');
  for (const e of data.ex) assert.ok(forEx(e.id).length>=3,e.n);
  for (const t of ts) {
    assert.ok(exam(t.e) && t.d>=data.start && t.d<exam(t.e).d,t.n);
    assert.ok(Number.isInteger(slot(t)),t.n);
  }
  for (const d of new Set(ts.map(t=>t.d))) {
    let a=on(d).sort((x,y)=>slot(x)-slot(y));
    assert.ok(a.length<=2 && sum(a)<=90,d);
    assert.ok(!busy[d] || date(d).getDay()!==2,d);
    for(let i=1;i<a.length;i++) assert.ok(slot(a[i])>=slot(a[i-1])+a[i-1].m+10,d);
    for(const t of a){
      const [s,e,b,z,g]=busy[d]||[];
      if(e)assert.ok(slot(t)>=e+45,d);
      if(b)assert.ok(slot(t)+t.m<=b-60,d);
      if(g)assert.ok(slot(t)+t.m<=g-45,d);
    }
  }
  for(const [d,v] of Object.entries(busy)) {
    if(date(d).getDay()===1)assert.ok(v[4]===1000 && v[5]===1095,d);
    if(date(d).getDay()===2)assert.equal(v[1],995,d);
  }
  let output;
  download=s=>{output=s};
  ics();
  return {output,data};
})()`,ctx);
const canonical=s=>s.replace(/\r/g,'').replace(/^DTSTAMP:.*$/gm,'').trim();
assert.equal((result.output.match(/BEGIN:VEVENT/g)||[]).length,74);
if(process.argv.includes('--export')) {
  fs.writeFileSync(path.join(root,'Lernzeiten.ics'),result.output);
}
assert.ok(canonical(result.output)===canonical(read('Lernzeiten.ics')),'Kalender stimmt nicht mit der App überein');
for (const name of fs.readdirSync(path.join(root,'sources'))) {
  if(name.endsWith('.ics'))assert.match(read('sources/'+name),/END:VCALENDAR/);
}
console.log('OK · 19 Termine, 74 Lernblöcke, 50 Stunden, Zeitfenster, Pausen, Projekt Gaming und ICS-Abgleich');
