import {message} from './coach.mjs'
export const zurichDay=now=>new Date(now).toLocaleDateString('sv-SE',{timeZone:'Europe/Zurich'})
const button=(label,id,style=2)=>({label,type:2,style,custom_id:'evening:'+id})
const num=n=>Number(n.toFixed(2)).toLocaleString('de-CH')
const get=(db,day)=>db.prepare('SELECT questions,grades,pdf IS NOT NULL AS printable FROM evening_checks WHERE day=?').bind(day).first()
export async function includeEvening(result,db,day,tasks){
 const saved=await get(db,day)
 if(!saved&&!tasks.some(t=>t.d===day&&t.e>0))return
 const id=day+':start'
 const buttons=[button(saved?'Abendcheck starten':'Abendcheck prüfen',id,1)]
 let info='Abendcheck noch nicht hinterlegt. Später erneut prüfen.'
 if(saved){
  const n=JSON.parse(saved.grades).length,total=JSON.parse(saved.questions).length
  if(n)buttons[0].label=n===total?'Auswertung':'Abendcheck fortsetzen'
  info='Abendcheck · 10 Minuten · 10 Punkte · '+n+'/'+total+' bewertet'
  if(saved.printable)buttons.push(button('Arbeitsblätter als PDF',day+':pdf'))
 }
 result.data.content=result.data.content.slice(0,1840)+'\n\n**'+info+'**'
 result.data.components.unshift({type:1,components:buttons})
 return !!saved?.printable
}
export async function attachment(db,day,data){
 const row=await db.prepare('SELECT pdf FROM evening_checks WHERE day=?').bind(day).first()
 if(!row?.pdf)return null
 const bytes=Uint8Array.from(atob(row.pdf),c=>c.charCodeAt(0))
 const filename='Abendcheck-'+day+'.pdf'
 const form=new FormData()
 form.set('payload_json',JSON.stringify({...data,attachments:[{id:0,filename}]}))
 form.set('files[0]',new Blob([bytes],{type:'application/pdf'}),filename)
 return form
}
export async function sendPdf(env,i,day){
 const url='https://discord.com/api/v10/webhooks/'+env.DISCORD_APPLICATION_ID+'/'+i.token+'/messages/@original'
 try{
  const body=await attachment(env.DB,day,{content:'Arbeitsblätter · '+day,allowed_mentions:{parse:[]}})
  if(body&&(await fetch(url,{method:'PATCH',body,redirect:'manual'})).ok)return
 }catch{}
 await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:'PDF konnte nicht geladen werden. Die Druckblätter findest du im ChatGPT-Chat.'})})
}
function score(questions,grades){
 const lines=[],weak=new Set()
 let total=0
 for(const kind of ['neu','wiederholung']){
  let earned=0,max=0
  questions.forEach((q,i)=>{
   if(q.kind!==kind)return
   max+=q.points
   earned+=q.points*grades[i]/2
   if(grades[i]<2)weak.add(q.subject+' · '+q.topic)
  })
  if(max)lines.push((kind==='neu'?'Tagesstoff':'Wiederholung')+' · '+num(earned)+'/'+num(max))
  total+=earned
 }
 return message('**Abendcheck · '+num(total)+'/10 Punkte**\n'+lines.join('\n')+
  (weak.size?'\n\nNoch einmal üben\n'+[...weak].join('\n'):'\nAlle Fragen richtig beantwortet.'))
}
export async function evening(db,action){
 const [,day,mode,index,value]=action.split(':')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return message('Ungültiges Datum.')
 const saved=await get(db,day)
 if(!saved)return message('Für diesen Tag liegt noch kein Abendcheck vor. Du kannst diesen Button später erneut verwenden.')
 const questions=JSON.parse(saved.questions),grades=JSON.parse(saved.grades)
 const resume=button('Aktueller Stand',day+':start')
 if(mode==='grade'){
  if(Number(index)!==grades.length||!questions[index]||!['0','1','2'].includes(value))return message('Diese Bewertung ist nicht mehr aktuell.',resume)
  grades.push(Number(value))
  const r=await db.prepare('UPDATE evening_checks SET grades=? WHERE day=? AND grades=?').bind(JSON.stringify(grades),day,saved.grades).run()
  if(!r.meta.changes)return message('Schon bewertet.',resume)
 }
 const n=grades.length,q=questions[n]
 if(!q)return score(questions,grades)
 const head='**'+(n+1)+'/'+questions.length+' · '+q.subject+' · '+q.topic+'**\n'+
  (q.kind==='neu'?'Tagesstoff':'Wiederholung')+' · '+q.seconds+' s · '+num(q.points)+' P.\n\n'+q.ask
 if(mode==='solution'&&Number(index)===n){
  const grade=day+':grade:'+n+':'
  return message(head+'\n\n**Hintergrund**\n'+q.context+'\n**Lösung**\n'+q.solution+
   '\n**Bewertung**\n'+q.rubric+'\n**Nachfrage mit Antwort**\n'+q.followup,
   button('Richtig',grade+'2',3),button('Teilweise',grade+'1'),button('Falsch',grade+'0',4))
 }
 return message(head,button('Lösung anzeigen',day+':solution:'+n,1))
}
