import {message} from './coach.mjs'
import {busy,bounds,add,vocabComplete,practiceAreas,progressLine,proofInfo} from './shared.generated.mjs'

const zone='Europe/Zurich'
const dayOf=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:zone})
const button=(label,custom_id)=>({type:2,style:2,label,custom_id})
const clean=s=>String(s).replace(/[@_*~`<>|\[\]\\\r\n]/g,' ').slice(0,70)
function totals(x={}){
 const {right=0,wrong=0,skipped=0,sessions=0}=x
 return sessions+' Einh. · '+right+' richtig, '+wrong+' falsch, '+skipped+' übersprungen'
}
function indicator(p,day){
 const tasks=p.tasks.filter(t=>t.d===day)
 const round=vocabComplete(p.vocab,day)
 const active=round||tasks.some(t=>t.done)||p.learning?.[day]||(p.vocab?.round?.day===day&&p.vocab.round.pos)
 const review=tasks.filter(t=>t.done&&proofInfo(t)?.pos===2&&proofInfo(t).hits<2).length
 const pending=tasks.some(t=>t.done&&proofInfo(t)?.item)
 if(!active)return '🔴 Noch keine Lernaktion erfasst'
 if(review)return '🟡 '+review+' Kurzcheck(s) mit Lücken'
 if(!round||pending||tasks.some(t=>!t.done))return '🟡 In Arbeit'
 return '🟢 Plan und Tagesrunde abgeschlossen'
}
function familyActions(parent){
 return [button('Heute','heute'),button('7 Tage','stats'),button('Alex motivieren','preview'),button('Loben','praise'),button('Eigener Text','compose'),parent.enabled?button('Bericht aus','parent_off'):button('Bericht an','parent_on')]
}
function learningWeek(p,day){
 let completed=0,hits=0,answered=0,skips=0,correct=0,checked=0
 for(let i=0;i<7;i++){
  const d=add(day,-i),log=p.learning?.[d]
  if(log?.web?.rounds||log?.discord?.rounds||vocabComplete(p.vocab,d)||p.vocab?.earned?.[d]?.done)completed++
  for(const a of Object.values(log||{})){
   hits+=a.right||0;answered+=(a.right||0)+(a.wrong||0);skips+=a.skipped||0
   correct+=a.checkRight||0;checked+=(a.checkRight||0)+(a.checkWrong||0)
  }
 }
 return completed+'/7 Tagesrunden · '+hits+'/'+answered+' Antworten richtig · '+skips+' übersprungen\nKurzchecks · '+correct+'/'+checked+' Fragen richtig'
}
function daily(p,day){
 const r=p.vocab?.round,log=p.learning?.[day]||{}
 const tasks=p.tasks.filter(t=>t.d===day)
 const complete=vocabComplete(p.vocab,day)
 const status=complete?'✅ abgeschlossen':r?.day===day&&r.pos?'🟠 begonnen':'⚪ offen'
 const lines=['**Lerncourt · '+day.split('-').reverse().join('.')+'**',
  indicator(p,day),progressLine(p,day),'🇮🇹 Tagesrunde '+status]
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
  lines.push((t.done?'✅ ':'▫️ ')+clean(subject)+' · '+clean(t.n)+(t.done&&proofInfo(t)?' · '+proofInfo(t).label:''))
 }
 lines.push('Eine Einheit beginnt je Plattform nach 15 Min. Pause. Web zählt alle Nutzer des gemeinsamen Plans. Häkchen sind Selbstauskünfte.')
 return lines.join('\n')
}
function week(p,day){
 const lines=['**Letzte 7 Tage · erfasste Lerneinheiten**','Datum · Web / Discord · Vokabeln · abgehakte Blöcke']
 for(let i=0;i<7;i++){
  const d=add(day,-i),x=p.learning?.[d]
  const rounds=x?.web?.rounds||x?.discord?.rounds||vocabComplete(p.vocab,d)
  const tasks=p.tasks.filter(t=>t.d===d)
  lines.push(d.slice(5).split('-').reverse().join('.')+' · '+(x?(x.web?.sessions||0)+' / '+(x.discord?.sessions||0):'– / –')+' · '+(rounds?'✅':x?'offen':'–')+' · '+tasks.filter(t=>t.done).length+'/'+tasks.length)
 }
 lines.push(learningWeek(p,day))
 lines.push('– bedeutet keine erfassten Aktionen. Für die Zeit vor der Einführung fehlen Verlaufsdaten.')
 return lines.join('\n')
}
export function familyReport(plan,parent,action,now){
 if(action==='parent_off')parent.enabled=false
 if(action==='parent_on')parent.enabled=true
 const text=['heute','stats','parent_off','parent_on'].includes(action)?
  (action==='stats'?week:daily)(plan,dayOf(now)):'Familienansicht · Nur Lesen. Nutze /heute oder /stats.'
 return message(text+'\n🔔 Bericht um 20 Uhr · '+(parent.enabled?'an':'aus'),
  ...familyActions(parent))
}
export function dueReport(p,s,env,now){
 const parent=s.parent
 if(!env.DISCORD_PARENT_ID||parent?.id!==env.DISCORD_PARENT_ID||!parent.enabled||!parent.channel||parent.retryAt>now)return
 const hour=Number(new Date(now).toLocaleTimeString('en-GB',{timeZone:zone,hourCycle:'h23'}).split(':')[0])
 const day=dayOf(now)
 if(!Number.isInteger(hour)||hour>=23)return
 if(hour<20){
  const time=hour*60+Number(new Date(now).toLocaleTimeString('en-GB',{timeZone:zone}).split(':')[1])
  if(hour>=19||time<Math.max(1020,bounds(day)[0]+45)||parent.warned===day||s.timer?.day===day||!indicator(p,day).startsWith('🔴'))return
  parent.warned=day
  return message('🔴 Bis jetzt keine Lernaktion erfasst. Die Tagesrunde ist offen. Offline-Fortschritt kann später eintreffen.',...familyActions(parent))
 }
 if(parent.sent===day)return
 parent.sent=day
 const result=familyReport(p,parent,'heute',now)
 if(new Date(day+'T12:00:00Z').getUTCDay()===0)result.data.content='**Wochenbericht**\n'+learningWeek(p,day)+'\n\n'+result.data.content.slice(0,1720)
 return result
}

const cheerText='**Von Papa** · Hey Alex, hast du fünf Minuten für deine Italienischrunde? Fang mit ein paar Wörtern an. Ich glaub an dich! 🙌'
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
export function personal(p,s,action,now,raw,key){
 const day=dayOf(now),parent=s.parent
 const back=button('Zurück','heute')
 if(!s.enabled||!s.channel)return message('Alex hat Erinnerungen pausiert.',back)
 if(action==='compose')return {type:9,data:{title:'Nachricht an Alex',custom_id:'draft',components:[{type:1,components:[{type:4,custom_id:'note',label:'Deine Nachricht',style:2,max_length:300,required:true}]}]}}
 if(action==='draft'||action==='praise'){
  const text=action==='praise'?'Ich sehe, dass du dir Mühe gibst. Das freut mich!':String(raw||'').trim().slice(0,300)
  if(!text)return message('Kein Text eingegeben.',back)
  parent.draft={text,key,until:now+600000}
  return message('**Vorschau · Von Papa**\n'+text,button('Jetzt senden','send:'+key),button('Abbrechen','discard'))
 }
 const draft=parent.draft
 if(action==='discard'){delete parent.draft;return message('Verworfen.',back)}
 if(!draft||draft.until<now||action!=='send:'+draft.key)return message('Vorschau abgelaufen.',back)
 const [h,m]=new Date(now).toLocaleTimeString('en-GB',{timeZone:zone}).split(':').map(Number)
 const time=h*60+m,[,,start,end,gaming,until]=busy[day]||[]
 if(time<bounds(day)[0]||time>=1320||(start&&time>=start-40&&time<end+60)||(gaming&&time>=gaming-45&&time<until))
  return message('Ruhezeit oder Termin. Nichts verschickt.',back)
 delete parent.draft
 parent.lastPersonal=key
 return message('**Von Papa**\n'+draft.text)
}
