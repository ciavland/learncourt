// Local scheduled-task helper. Never import into the web app.
const fs=require('node:fs')
const {cloudDatabase}=require('./coach.cjs')
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'})
function check(payload,day){
 const rows=payload.questions
 if(payload.day!==day||!Array.isArray(rows)||!rows.length||rows.length>30)throw Error('Datum oder Fragenzahl prüfen')
 let seconds=0,points=0
 for(const [i,q] of rows.entries()){
  const fail=()=>{throw Error('Frage '+(i+1)+' prüfen')}
  if(!['neu','wiederholung'].includes(q.kind)||!Number.isSafeInteger(q.exam)||q.exam<1||
     !Number.isInteger(q.seconds)||q.seconds<1||!Number.isFinite(q.points)||q.points<=0)fail()
  for(const key of ['subject','topic','ask','context','solution','rubric','followup']){
   if(typeof q[key]!=='string'||!q[key].trim())fail()
  }
  if(q.subject.length+q.topic.length>140||q.ask.length>1300||
    q.ask.length+q.context.length+q.solution.length+q.rubric.length+q.followup.length>1550)fail()
  seconds+=q.seconds;points+=q.points
 }
 if(seconds!==600||Math.abs(points-10)>1e-6)throw Error('Erwartet werden 600 Sekunden und 10 Punkte')
 return rows
}
function history(query,day){
 const saved=query('SELECT day,questions,grades,pdf IS NOT NULL AS printable FROM evening_checks WHERE day<=? ORDER BY day DESC LIMIT 31',[day])
 const gaps=[]
 for(const row of saved){
  const questions=JSON.parse(row.questions)
  JSON.parse(row.grades).forEach((score,i)=>{
   const {exam,topic,subject,ask}=questions[i]
   if(score<2)gaps.push({day:row.day,exam,subject,topic,ask,score})
  })
 }
 return {day,exists:saved[0]?.day===day,gaps}
}
function publish(query,payload,day,file){
 const rows=check(payload,day)
 const pdf=file?fs.readFileSync(file):null
 if(pdf&&(pdf.length>1300000||!pdf.subarray(0,5).equals(Buffer.from('%PDF-'))||!pdf.subarray(-1024).includes('%%EOF')))throw Error('PDF prüfen oder auf maximal 1,3 MB verkleinern')
 const text=JSON.stringify(rows)
 const result=query('INSERT INTO evening_checks(day,questions,pdf) VALUES(?,?,?) ON CONFLICT(day) DO NOTHING RETURNING day',[day,text,pdf?.toString('base64')||null])
 const [stored]=query('SELECT questions,length(pdf) AS size FROM evening_checks WHERE day=?',[day])
 if(!stored||stored.questions!==text||stored.size!==(pdf?.toString('base64').length??null))throw Error('Abweichender Stand, keine bestehende Abfrage überschreiben')
 return {day,created:!!result.length,count:rows.length,printable:!!pdf}
}
if(require.main===module){
 try{
  const [action,path,pdf]=process.argv.slice(2),day=today()
  if(action==='history'){
   fs.writeFileSync(path,JSON.stringify(history(cloudDatabase(),day)),{mode:0o600,flag:'wx'})
   console.log('Verlauf gespeichert')
  }else if(action==='publish'||action==='check'){
   const payload=JSON.parse(fs.readFileSync(path,'utf8'))
   console.log(action==='check'?check(payload,day).length:publish(cloudDatabase(),payload,day,pdf))
  }else throw Error('history DATEI | check JSON | publish JSON [PDF]')
 }catch(e){console.error(e instanceof SyntaxError?'JSON prüfen':e.message);process.exitCode=1}
}
module.exports={check,history,publish}
