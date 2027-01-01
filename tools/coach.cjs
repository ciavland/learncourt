// Local assistant tool only. Never import this into the browser.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const root=path.join(__dirname,'..')
const fail=message=>{throw new Error(message)}
function cloudDatabase(){
 const account=process.env.CLOUDFLARE_ACCOUNT_ID
 if(!/^[a-f0-9]{32}$/.test(account||''))fail('CLOUDFLARE_ACCOUNT_ID fehlt.')
 const db=fs.readFileSync(path.join(root,'cloudflare/wrangler.toml'),'utf8').match(/database_id\s*=\s*"([a-f0-9-]+)"/)[1]
 let token
 try{
  token=JSON.parse(execFileSync(process.env.WRANGLER||'wrangler',['auth','token','--json'],{encoding:'utf8',stdio:['ignore','pipe','ignore']})).token
 }catch{fail('Wrangler-Anmeldung prüfen.')}
 if(!token||/[\r\n"]/.test(token))fail('Anmeldung ungültig.')
 return (sql,params=[])=>{
  const input='header = "Authorization: Bearer '+token+'"\nheader = "Content-Type: application/json"\ndata = '+JSON.stringify(JSON.stringify({sql,params}))+'\n'
  let r
  try{
   r=JSON.parse(execFileSync('curl',['--silent','--max-time','90','--config','-','https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database/'+db+'/query'],{input,maxBuffer:4*1024*1024}))
  }catch{fail('D1 nicht erreichbar. Vor einem erneuten Schreibversuch Stand prüfen.')}
  if(!r.success||!r.result?.[0]?.success)fail('D1-Abfrage fehlgeschlagen. Berechtigung und Schema prüfen.')
  return r.result[0].results
 }
}
function readPlan(query){
 const [row]=query('SELECT version,payload FROM plan WHERE id=1')
 if(!row)fail('Kein gemeinsamer Plan vorhanden.')
 return {version:row.version,plan:JSON.parse(row.payload)}
}
function getFile(query,id){
 const [file]=query('SELECT size,sha256 FROM documents WHERE id=?',[id])
 if(!file)fail('Datei fehlt.')
 const chunks=[]
 for(let part=0;part<Math.ceil(file.size/(384*1024));part++){
  const [row]=query('SELECT content FROM document_parts WHERE document_id=? AND part=?',[id,part])
  if(!row)fail('Unvollständige Datei.')
  chunks.push(Buffer.from(row.content,'base64'))
 }
 const bytes=Buffer.concat(chunks)
 if(bytes.length!==file.size||createHash('sha256').update(bytes).digest('hex')!==file.sha256)fail('Prüfsumme falsch.')
 return bytes
}
function validate(plan){
 const app=fs.readFileSync(path.join(root,'Lerncourt.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1]
 const elements=new Map()
 const context=vm.createContext({document:{getElementById(id){
  if(!elements.has(id))elements.set(id,{insertAdjacentHTML(){}})
  return elements.get(id)
 }},structuredClone,localStorage:{getItem:()=>null},setInterval(){},candidate:plan})
 context.window=context
 const valid=vm.runInContext(app+'\nvalidPlan(candidate)',context,{timeout:5000})
 if(!valid||Buffer.byteLength(JSON.stringify(plan))>800000)fail('Plan ungültig. Termine, Lernfenster und Grösse prüfen.')
}
function update(query,patch,commit=false){
 const {version,plan}=readPlan(query)
 if(version!==patch.version)fail('Stand geändert. Plan neu laden.')
 const exam=plan.ex.find(a=>a.id===patch.examId)
 if(!exam||exam.d!==patch.date||exam.s!==patch.subject)fail('Prüfung, Fach oder Datum stimmt nicht.')
 const fields=(target,changes,allowed)=>{
  for(const [key,value] of Object.entries(changes)){
   if(!allowed.includes(key)||typeof value!=='string')fail('Unzulässiges Feld.')
   target[key]=value
  }
 }
 fields(exam,patch.exam||{},['syllabus','goals','materials','format'])
 const ids=new Set()
 for(const change of patch.blocks||[]){
  let t
  if(change.id==null){
   if(!Number.isSafeInteger(change.m)||!change.d||!change.n?.trim())fail('Neuer Block benötigt Datum, Aufgabe und Dauer.')
   let id=Date.now()
   while(plan.tasks.some(t=>t.id===id))id++
   t={id,e:exam.practiceArea??exam.id,d:change.d,m:change.m}
   plan.tasks.push(t)
  }else t=plan.tasks.find(t=>t.id===change.id)
  if(!t||t.done||ids.has(t.id)||(t.e!==exam.id&&t.e!==exam.practiceArea)||(exam.d&&t.d>=exam.d))fail('Block ist erledigt, doppelt oder gehört nicht zur Prüfung.')
  ids.add(t.id)
  const {id,steps,d,m,...rest}=change
  if(d!=null&&d!==t.d||m!=null&&m!==t.m)fail('Bestehende Termine und Dauern bleiben erhalten.')
  fields(t,rest,['topic','goal','criterion','n','method','tip'])
  if(steps!=null){
   if(!Array.isArray(steps)||!steps.length||steps.some(s=>typeof s!=='string'||!s.trim())||t.steps?.some(s=>s.done))fail('Checkliste ungültig oder bereits begonnen.')
   t.steps=steps.map(text=>({text,done:false}))
  }
 }
 // Explicit attribution only. Generic templates and uploads alone are not evidence.
 if(patch.preparedBlockIds!=null){
  const marked=patch.preparedBlockIds
  if(!Array.isArray(marked)||!marked.every(id=>plan.tasks.some(t=>t.id===id&&t.e===(exam.practiceArea??exam.id))))fail('Ungültige Blockzuordnung.')
  exam.preparedBlockIds=[...new Set(marked)]
 }
 if(patch.fromMaterials===true&&ids.size)exam.preparedBlockIds=[...new Set([...(exam.preparedBlockIds||[]),...ids])]
 if(patch.preparedBlockIds==null&&!ids.size&&!Object.keys(patch.exam||{}).length)fail('Keine Änderungen.')
 validate(plan)
 const status={version,examId:exam.id,blocks:ids.size,committed:false}
 if(commit){
  const [row]=query('UPDATE plan SET payload=?,version=version+1 WHERE id=1 AND version=? RETURNING version',[JSON.stringify(plan),version])
  if(!row)fail('Konflikt. Keine Änderung geschrieben.')
  status.version=row.version
  status.committed=true
 }
 return status
}
function main(){
 const [action,arg,out]=process.argv.slice(2),query=cloudDatabase()
 const write=(file,bytes)=>{
  if(!file||!path.resolve(file).startsWith('/tmp/'))fail('Private Zieldatei in /tmp angeben.')
  fs.writeFileSync(file,bytes,{mode:0o600,flag:'wx'})
 }
 if(action==='status'){
  const {version,plan}=readPlan(query)
  validate(plan)
  return {version,documents:query('SELECT count(*) AS n FROM documents')[0].n}
 }
 if(action==='list')return query('SELECT id,exam_id,name,size,created FROM documents ORDER BY created DESC')
 if(action==='read'){write(arg,JSON.stringify(readPlan(query)));return 'Plan geladen'}
 if(action==='get'){write(out,getFile(query,arg));return 'Datei geladen und geprüft'}
 if(['check','apply'].includes(action))return update(query,JSON.parse(fs.readFileSync(arg,'utf8')),action==='apply')
 fail('status | list | read /tmp/plan.json | get ID /tmp/datei | check /tmp/patch.json | apply /tmp/patch.json')
}
if(require.main===module){
 try{console.log(JSON.stringify(main()))}catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={getFile,update,validate,cloudDatabase}
