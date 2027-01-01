import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import bot from './worker.mjs'
import {act,reminder} from './coach.mjs'
import {vocabDeck} from './shared.generated.mjs'
const now=Date.parse('2027-01-07T15:30Z'),day='2027-01-07'
const p={tasks:[{d:day,id:1,m:20,e:1,n:'Test'},{d:day,id:2,m:25,e:1,n:'Later',period:'after'}],ex:[{id:1,s:'Fach'}]}
let s={enabled:true}
const run=(a,key='abc')=>act(p,s,now,a,'',1,key)
assert(!reminder(p,s,now-60000))
assert(reminder(p,s,now))
assert(!reminder(p,s,now+60000))
run('later')
assert(!reminder(p,s,now+19*60000))
assert(reminder(p,s,now+20*60000))
assert(!reminder(p,s,now+85*60000))
assert(!reminder(p,{enabled:true},Date.parse('2027-01-07T17:15Z')))
assert(!reminder(p,{enabled:true},Date.parse('2027-01-07T20:29Z')))
assert(reminder(p,{enabled:true},Date.parse('2027-01-07T20:30Z')))
run('start:1')
assert(!reminder(p,s,now+19*60000))
assert(reminder(p,s,now+20*60000))
assert(!reminder(p,s,now+21*60000))
run('fertig:old')
assert(!p.tasks[0].done)
run('fertig:abc')
assert(p.tasks[0].done)
assert.match(run('stats').data.content,/1 Lerntage/)
assert(!reminder(p,s,Date.parse('2027-01-07T22:00Z')))
const db=new DatabaseSync(':memory:')
for(const path of ['../schema.sql','schema.sql'])db.exec(readFileSync(new URL(path,import.meta.url),'utf8'))
db.prepare('INSERT INTO plan VALUES (1,1,?)').run(JSON.stringify(p))
const DB={prepare(sql){const q=db.prepare(sql);return {first:()=>q.get(),bind:(...args)=>Object.assign(()=>({meta:q.run(...args)}),{first:()=>q.get(...args),run:()=>({meta:q.run(...args)})})}},batch:arr=>arr.map(f=>f())}
const keys=await crypto.subtle.generateKey('Ed25519',true,['verify','sign'])
const env={DB,DISCORD_USER_ID:'2',DISCORD_PUBLIC_KEY:Buffer.from(await crypto.subtle.exportKey('raw',keys.publicKey)).toString('hex')}
async function send(type,data,extra={}){
 const body=JSON.stringify({type,data,id:crypto.randomUUID(),channel:{type:1},channel_id:'123',user:{id:'2'},...extra})
 const ts=String(Math.floor(Date.now()/1000))
 const sig=Buffer.from(await crypto.subtle.sign('Ed25519',keys.privateKey,Buffer.from(ts+body))).toString('hex')
 const req=new Request('https://example.org/interactions',{method:'POST',body,headers:{'x-signature-timestamp':ts,'x-signature-ed25519':sig}})
 return (await bot.fetch(req,env)).json()
}
assert.equal((await bot.fetch(new Request('https://example.org/interactions',{method:'POST'}),env)).status,401)
assert.equal((await send(1)).type,1)
assert.equal((await send(2,{name:'heute'},{user:{id:'3'}})).data.flags,64)
assert.equal((await send(2,{name:'heute'},{guild_id:'42'})).data.flags,64)
const plan=()=>JSON.parse(db.prepare('SELECT payload FROM plan').get().payload)
let q=await send(2,{name:'voci'})
for(let i=0;i<5;i++){
 const r=plan().vocab.round,card=vocabDeck[r.ids[i]-1]
 const modal=await send(3,q.data.components[0].components[0])
 assert.equal(modal.type,9)
 const data={custom_id:modal.data.custom_id,components:[{components:[{value:card.answers[0]}]}]}
 q=await send(5,data)
 assert.equal(plan().vocab.round.pos,i+1)
 assert.match((await send(5,data)).data.content,/geändert/)
}
assert.match(q.data.content,/5 von 5/)
assert.deepEqual(plan().tasks,p.tasks)
console.log('OK · Signatur, privater Zugriff, Tagesplan, Puffer, Erinnerungen, Timer, Abschluss, Serie, fünf Antworten in SQLite, veraltete Buttons')
const originalFetch=globalThis.fetch,clock=Date.now
try{
 Date.now=()=>Date.parse('2027-01-07T20:30Z')
 const sent=[]
 globalThis.fetch=async (url,options)=>{sent.push({url,data:JSON.parse(options.body)});return new Response('{}')}
 env.DISCORD_TOKEN='test'
 await send(3,{custom_id:'on'})
 const tick=()=>bot.scheduled({scheduledTime:Date.now()},env)
 await Promise.all([tick(),tick()])
 assert.equal(sent.length,1)
 assert.equal(sent[0].url,'https://discord.com/api/v10/channels/123/messages')
 await send(2,{name:'start'})
 Date.now=()=>Date.parse('2027-01-07T20:56Z')
 await tick();await tick()
 assert.equal(sent.length,2)
 await send(3,sent[1].data.components[0].components[0])
 assert(plan().tasks.every(t=>t.done))
 await tick()
 assert.equal(sent.length,2)
 console.log('OK · Cron, Parallelaufruf, privater Timer, Erledigt in der gemeinsamen Tabelle')
}finally{globalThis.fetch=originalFetch;Date.now=clock}
try{
 const calls=[]
 env.DISCORD_APPLICATION_ID='123456789012345678'
 env.DISCORD_PUBLIC_KEY='test'
 globalThis.fetch=async (url,options)=>{
  if(url.endsWith('@me'))return Response.json({id:env.DISCORD_APPLICATION_ID,verify_key:'test',integration_types_config:{0:{},1:{}}})
  if(options.method==='GET')return Response.json([])
  calls.push(JSON.parse(options.body))
  return Response.json({})
 }
 await bot.scheduled({},env)
 await bot.scheduled({},env)
 assert.deepEqual(calls.map(c=>c.name),['heute','start','fertig','voci','stats'])
 assert(calls.every(c=>c.contexts.join()==='1'&&c.integration_types.join()==='0,1'))
 console.log('OK · einmalige Registrierung aller fünf Befehle für Direktchats')
}finally{globalThis.fetch=originalFetch}
{
 const {register,commands}=await import('./register.mjs')
 const app={id:env.DISCORD_APPLICATION_ID,verify_key:env.DISCORD_PUBLIC_KEY,integration_types_config:{1:{}},
  interactions_endpoint_url:'https://lerncourt-discord.wieland-christian.workers.dev/interactions'}
 const existing=Object.entries(commands).slice(0,4).map(([name,description])=>({type:1,name,description,contexts:[1],integration_types:[1]}))
 const writes=[]
 try{
  globalThis.fetch=async (url,options)=>{
   assert.equal(options.redirect,"manual")
   if(url.endsWith('@me'))return Response.json(app)
   if(options.method==='GET')return Response.json(existing)
   writes.push(JSON.parse(options.body).name)
   return Response.json({})
  }
  assert.deepEqual(await register(env),{endpoint:true,userInstall:true})
  assert.deepEqual(writes,['stats'])
  globalThis.fetch=async ()=>Response.json({message:'private',code:123},{status:401})
  await assert.rejects(register(env),{message:'auth HTTP 401 code 123'})
  console.log('OK · Teilregistrierung fortsetzen und Fehler ohne private Inhalte melden')
 }finally{globalThis.fetch=originalFetch}
}
{
 const sunday=Date.parse('2027-01-03T09:00Z')
 const p={tasks:[],ex:[]},s={enabled:true}
 assert(!reminder(p,{},sunday))
 assert(!reminder(p,s,sunday-60000))
 const first=reminder(p,s,sunday)
 assert(first.data.components.flatMap(row=>row.components).some(b=>b.url?.endsWith('#vokabeln')))
 assert(!reminder(p,s,sunday+3600000))
 let version=1
 let next=act(p,s,sunday,'daily','',version++)
 for(let i=0;i<20;i++){
  const modal=act(p,s,sunday,next.data.components[0].components[0].custom_id,'',version)
  assert.equal(modal.type,9)
  const r=p.vocab.round
  next=act(p,s,sunday,modal.data.custom_id,vocabDeck[r.ids[r.pos]-1].answers[0],version++)
 }
 assert.match(next.data.content,/Tagesziel erreicht/)
 assert.equal(p.vocab.completedDay,'2027-01-03')
 assert(!reminder(p,{enabled:true},sunday))
 assert.match(act(p,s,sunday,'daily','',version).data.content,/bereits erledigt/)
 act(p,s,sunday,'voci','',version)
 assert(!reminder(p,{enabled:true},sunday))
 assert(reminder(p,s,sunday+86400000+4*3600000))
 console.log('OK · Vokabeltag ohne Blöcke, 20 Antworten, Tagesabschluss, Extrarunde, Folgetag')
}
{
 const {recordLearning}=await import('./shared.generated.mjs')
 const {dueReport}=await import('./family.mjs')
 const log={tasks:[],ex:[]}
 recordLearning(log,'web','right',now)
 recordLearning(log,'web','wrong',now+60000)
 recordLearning(log,'web','skipped',now+960000)
 assert.equal(log.learning[day].web.sessions,2)
 const state={parent:{id:'9',channel:'1234',enabled:true}}
 const config={DISCORD_PARENT_ID:'9'}
 assert(!dueReport(log,state,config,Date.parse('2027-07-01T17:59Z')))
 assert(dueReport(log,state,config,Date.parse('2027-07-01T18:00Z')))
 assert(!dueReport(log,state,config,Date.parse('2027-07-01T18:01Z')))
 delete env.DISCORD_APPLICATION_ID
 env.DISCORD_PUBLIC_KEY=Buffer.from(await crypto.subtle.exportKey('raw',keys.publicKey)).toString('hex')
 env.DISCORD_PARENT_ID='9'
 const father={user:{id:'9'},channel_id:'999'}
 const before=plan()
 const profile=()=>JSON.parse(db.prepare('SELECT body FROM discord_state').get().body)
 const child=profile()
 assert.match((await send(2,{name:'heute'},father)).data.content,/Tagesrunde/)
 assert.match((await send(3,{custom_id:'fertig'},father)).data.content,/Nur Lesen/)
 assert.match((await send(2,{name:'stats'},father)).data.content,/7 Tage/)
 assert.deepEqual(before,plan())
 const {parent,...same}=profile()
 assert.deepEqual(same,child)
 assert.equal(parent.channel,'999')
 try{
  const sent=[]
  globalThis.fetch=async url=>{sent.push(url);return new Response('{}')}
  Date.now=()=>Date.parse('2027-01-07T19:00Z')
  await bot.scheduled({scheduledTime:Date.now()},env)
  await bot.scheduled({scheduledTime:Date.now()},env)
  assert.deepEqual(sent,['https://discord.com/api/v10/channels/999/messages'])
  await send(3,{custom_id:'parent_off'},father)
  assert.equal(profile().parent.enabled,false)
  assert.equal(profile().enabled,child.enabled)
 }finally{globalThis.fetch=originalFetch;Date.now=clock}
 console.log('OK · Vater nur lesend, separater Chat, 20 Uhr Sommer/Winter, Versand einmalig, Einheiten')
}
{
 const {cheer}=await import('./family.mjs')
 const p={tasks:[]},s={channel:'123',enabled:true,parent:{}}
 const preview=cheer(p,s,'preview',now)
 const action=preview.data.components[0].components[0].custom_id
 assert.match(action,/^cheer:/)
 assert(!s.parent.cheered)
 assert.match(cheer({...p,learning:{[day]:{web:{right:1}}}},s,action,now).data.content,/Lernfortschritt/)
 assert(!s.parent.cheered)
 assert.match(cheer(p,s,action,now).data.content,/Von Papa/)
 assert.match(cheer(p,s,action,now).data.content,/bereits/)
 console.log('OK · Vorschau, Fortschrittsprüfung und Tagesgrenze')
}
{
 const {progressInfo}=await import('./shared.generated.mjs')
 const {dueReport,personal}=await import('./family.mjs')
 const now=Date.parse('2027-01-03T16:00Z'),d='2027-01-03'
 const task={id:45,d,m:20,e:1,n:'Test',proof:{exam:1,answers:[],questions:[0,1].map(key=>({text:'Test',key,options:['A','B','C'],why:'Erklärung'}))}}
 const p={tasks:[task],ex:[]},s={enabled:true,channel:'child',parent:{id:'9',enabled:true,channel:'parent'}}
 const config={DISCORD_PARENT_ID:'9'}
 assert(!dueReport(p,s,config,now-60000))
 assert.match(dueReport(p,s,config,now).data.content,/keine Lernaktion/)
 assert(!dueReport(p,s,config,now+60000))
 const action=a=>act(p,s,now,a,'',1,'123')
 action('start')
 assert.match(action('fertig').data.content,/Frage 1/)
 assert.match(action('proof:45:0:0').data.content,/Frage 2/)
 assert.match(action('proof:45:0:0').data.content,/Schon/)
 assert.match(action('proof:45:1:0').data.content,/1\/2 richtig/)
 assert.equal(progressInfo(p,d).xp,5)
 assert.match(dueReport(p,s,config,now+3*3600000).data.content,/Wochenbericht/)
 assert(!dueReport(p,s,config,now+3*3600000+60000))
 const preview=personal(p,s,'draft',now,'Sehr gut!','123')
 assert(!s.parent.lastPersonal)
 assert.match(personal(p,s,preview.data.components[0].components[0].custom_id,now,'','456').data.content,/Sehr gut/)
 assert(!s.parent.draft)
 assert.match(personal(p,s,'send:123',now,'','789').data.content,/abgelaufen/)
 assert.equal(personal(p,s,'compose',now).type,9)
 console.log('OK · Kurzcheck, Doppelantwort, XP, Frühwarnung, Wochenbericht, persönlicher Text')
}
{
 const {default:tool}=await import('../../tools/evening.cjs')
 const {writeFileSync,mkdtempSync,unlinkSync,rmdirSync}=await import('node:fs')
 const day='2027-01-08'
 const query=(sql,args)=>db.prepare(sql).all(...args)
 const questions=['neu','wiederholung'].map((kind,i)=>({
  exam:1,subject:'Test',topic:'Teil '+i,kind,ask:'Neue Frage '+i,context:'Kontext',solution:'Geheime Lösung',rubric:'Bewertung',followup:'Nachfrage',points:i?4:6,seconds:300
 }))
 const temp=mkdtempSync('/tmp/lc-test-'),file=temp+'/test.pdf'
 const before=plan()
 const father={user:{id:'9'},channel_id:'999'}
 const click=custom_id=>send(3,{custom_id},father)
 try{
  Date.now=()=>Date.parse(day+'T19:00Z')
  await click('parent_on')
  assert.throws(()=>tool.check({day,questions:questions.slice(0,1)},day))
  writeFileSync(file,'%PDF-1.4\n%%EOF')
  assert(tool.publish(query,{day,questions},day,file).created)
  assert(!tool.publish(query,{day,questions},day,file).created)
  const sent=[]
  globalThis.fetch=async (url,o)=>{sent.push([url,o.body]);return new Response('{}')}
  await bot.scheduled({scheduledTime:Date.now()},env)
  await bot.scheduled({scheduledTime:Date.now()},env)
  assert.equal(sent.length,1)
  assert(sent[0][0].endsWith('/999/messages'))
  const form=sent[0][1],data=JSON.parse(form.get('payload_json'))
  assert.equal(form.get('files[0]').name,'Abendcheck-'+day+'.pdf')
  assert(!JSON.stringify(data).includes('Geheime Lösung'))
  const first=data.components[0].components[0].custom_id
  const start=await click(first)
  assert.match(start.data.content,/Neue Frage 0/)
  assert(!start.data.content.includes('Geheime Lösung'))
  const solution=start.data.components[0].components[0].custom_id
  assert(!JSON.stringify(await send(3,{custom_id:solution})).includes('Geheime Lösung'))
  const answer=await click(solution)
  assert.match(answer.data.content,/Geheime Lösung/)
  const mark=answer.data.components[0].components[1].custom_id
  assert.match((await click(mark)).data.content,/Neue Frage 1/)
  assert.match((await click(mark)).data.content,/nicht mehr aktuell/)
  const next=await click(first)
  const final=await click(next.data.components[0].components[0].custom_id)
  const summary=await click(final.data.components[0].components[0].custom_id)
  assert.match(summary.data.content,/7\/10/)
  assert.match(summary.data.content,/Wiederholung · 4\/4/)
  assert.equal(tool.history(query,day).gaps.length,1)
  assert.deepEqual(plan(),before)
 }finally{Date.now=clock;globalThis.fetch=originalFetch;unlinkSync(file);rmdirSync(temp)}
 console.log('OK · privater Abendcheck, PDF, Wiederaufnahme, Bewertung, keine Planänderung')
}
