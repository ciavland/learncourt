import {message} from './coach.mjs'
import {busy,bounds,add,vocabComplete,practiceAreas} from './shared.generated.mjs'

const zone='Europe/Zurich'
const dayOf=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:zone})
const button=(label,custom_id)=>({type:2,style:2,label,custom_id})
const clean=s=>String(s).replace(/[@_*~`<>|\[\]\\\r\n]/g,' ').slice(0,70)
function totals(x={}){
 const {right=0,wrong=0,skipped=0,sessions=0}=x
 return sessions+' Einh. · '+right+' richtig, '+wrong+' falsch, '+skipped+' übersprungen'
}
function daily(p,day){
 const r=p.vocab?.round,log=p.learning?.[day]||{}
 const tasks=p.tasks.filter(t=>t.d===day)
 const complete=vocabComplete(p.vocab,day)
 const status=complete?'✅ abgeschlossen':r?.day===day&&r.pos?'🟠 begonnen':'⚪ offen'
 const lines=['🏀 **Lerncourt · '+day.split('-').reverse().join('.')+'**',
  '🇮🇹 Tagesrunde '+status]
 if(r?.day===day)lines.push('Aktuelle Runde · '+r.pos+'/'+r.ids.length+' bearbeitet, '+r.hits+' richtig')
 lines.push('**Lernaktionen heute**')
 for(const [source,name] of [['web','Web'],['discord','Discord']]){
  const x=log[source]
  lines.push(name+' · '+totals(x))
  if(x)lines.push('↳ '+(x.timer?.length||0)+' Blöcke mit Timer · '+(x.step?.length||0)+' Schritte abgehakt · '+(x.done?.length||0)+' Blöcke abgehakt')
 }
 lines.push('**Tagesplan · '+tasks.filter(t=>t.done).length+'/'+tasks.length+' abgehakt**')
 for(const t of tasks){
  const subject=[...p.ex,...practiceAreas].find(e=>e.id===t.e)?.s||'Block'
  lines.push((t.done?'✅ ':'▫️ ')+clean(subject)+' · '+clean(t.n))
 }
 lines.push('Eine Einheit beginnt je Plattform nach 15 Min. Pause. Web zählt alle Nutzer des gemeinsamen Plans. Häkchen sind Selbstauskünfte.')
 return lines.join('\n')
}
function week(p,day){
 const lines=['🏀 **Letzte 7 Tage · erfasste Lerneinheiten**','Datum · Web / Discord · Vokabeln · abgehakte Blöcke']
 for(let i=0;i<7;i++){
  const d=add(day,-i),x=p.learning?.[d]
  const rounds=x?.web?.rounds||x?.discord?.rounds||vocabComplete(p.vocab,d)
  const tasks=p.tasks.filter(t=>t.d===d)
  lines.push(d.slice(5).split('-').reverse().join('.')+' · '+(x?(x.web?.sessions||0)+' / '+(x.discord?.sessions||0):'– / –')+' · '+(rounds?'✅':x?'offen':'–')+' · '+tasks.filter(t=>t.done).length+'/'+tasks.length)
 }
 lines.push('– bedeutet keine erfassten Aktionen. Für die Zeit vor der Einführung fehlen Verlaufsdaten.')
 return lines.join('\n')
}
export function familyReport(plan,parent,action,now){
 if(action==='parent_off')parent.enabled=false
 if(action==='parent_on')parent.enabled=true
 const text=['heute','stats','parent_off','parent_on'].includes(action)?
  (action==='stats'?week:daily)(plan,dayOf(now)):'Familienansicht · Nur Lesen. Nutze /heute oder /stats.'
 return message(text+'\n🔔 Bericht um 20 Uhr · '+(parent.enabled?'an':'aus'),
  button('Heute','heute'),button('7 Tage','stats'),button('Alex motivieren','preview'),parent.enabled?button('Bericht aus','parent_off'):button('Bericht an','parent_on'))
}
export function dueReport(p,s,env,now){
 const parent=s.parent
 if(!env.DISCORD_PARENT_ID||parent?.id!==env.DISCORD_PARENT_ID||!parent.enabled||!parent.channel||parent.retryAt>now)return
 const hour=Number(new Date(now).toLocaleTimeString('en-GB',{timeZone:zone,hourCycle:'h23'}).split(':')[0])
 const day=dayOf(now)
 if(!Number.isInteger(hour)||hour<20||hour>=23||parent.sent===day)return
 parent.sent=day
 return familyReport(p,parent,'heute',now)
}

const cheerText='🏀 **Von Papa** · Hey Alex, hast du fünf Minuten für deine Italienischrunde? Fang mit ein paar Wörtern an. Ich glaub an dich! 🙌'
export function cheer(p,s,action,now){
 const day=dayOf(now)
 const back=button('Zurück','heute')
 if(!s.enabled||!s.channel)return message('Alex hat keine aktiven Erinnerungen.',back)
 if(s.parent.cheered===day)return message('Heute wurde bereits eine Motivation ausgelöst.',back)
 const r=p.vocab?.round
 if(p.learning?.[day]||s.timer?.day===day||p.tasks.some(t=>t.d===day&&t.done)||vocabComplete(p.vocab,day)||(r?.day===day&&r.pos))
  return message('Heute ist schon Lernfortschritt erfasst. Keine Nachricht gesendet.',back)
 const [h,m]=new Date(now).toLocaleTimeString('en-GB',{timeZone:zone,hourCycle:'h23'}).split(':').map(Number)
 const time=h*60+m
 const [,,start,end,gaming,until]=busy[day]||[]
 if(time<bounds(day)[0]||time>=1320||(start&&time>=start-40&&time<end+60)||(gaming&&time>=gaming-45&&time<until))
  return message('Gerade ist Ruhezeit oder ein Termin. Keine Nachricht gesendet.',back)
 if(action==='preview')return message('**Vorschau für Alex**\n'+cheerText,button('Jetzt senden','cheer:'+day),back)
 if(action!=='cheer:'+day)return message('Diese Vorschau ist abgelaufen.',back)
 s.parent.cheered=day
 return message(cheerText,button('5 Vokabeln','voci'),button('Tagesrunde','daily'))
}
