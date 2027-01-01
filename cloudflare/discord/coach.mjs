import {add,practiceAreas,bounds,eveningStart,fitDay,bedtime,vocabDeck,vocabGrade,vocabRound,vocabRecord} from './shared.generated.mjs'

const zone='Europe/Zurich', minute=60000
const button=(label,custom_id,style=2)=>({type:2,label,custom_id,style})
const home=button('Heute','heute'), vocab=button('5 Vokabeln','voci'), stats=button('Statistik','stats')
export const message=(content,...buttons)=>({type:4,data:{content:content.slice(0,1990),allowed_mentions:{parse:[]},
 components:buttons.length?[{type:1,components:buttons}]:[]}})
const safe=s=>String(s).replace(/[@_*~`<>|\[\]\\\r\n]/g,' ').slice(0,100)
const stamp=ms=>'<t:'+Math.floor(ms/1000)+':R>'
export function context(p,s,now){
 const date=new Date(now),day=date.toLocaleDateString('sv-SE',{timeZone:zone})
 const [h,m]=date.toLocaleTimeString('de-CH',{timeZone:zone,hourCycle:'h23'}).split(':').map(Number)
 const time=h*60+m
 const tasks=p.tasks.filter(t=>t.d===day),open=tasks.filter(t=>!t.done)
 const [start,end]=bounds(day),late=eveningStart(day),slots=fitDay(day,tasks)?.slots
 const possible=t=>slots && (late && slots[t.id]>=late ?
   time>=late && time+t.m<=bedtime : time>=start && time+t.m<=end)
 const next=open.find(possible)
 const title=t=>safe([...p.ex,...practiceAreas].find(a=>a.id===t.e)?.s||'Block')+' · '+t.m+' min · '+safe(t.n)
 const running=open.find(t=>t.id===s.timer?.id && s.timer.day===day)
 if(!running) delete s.timer
 if(s.day!==day)Object.assign(s,{day,alerts:0,snooze:0,hits:0,total:0})
 const r=p.vocab?.round
 if(r?.pos && !s.vdays?.includes(r.day))s.vdays=[...(s.vdays||[]),r.day]
 return {day,time,tasks,open,next,title,running}
}
function summary(c,s){
 const {tasks,open,next,title,running}=c
 const lines=tasks.map(t=>(t.done?'✅ ':'▫️ ')+title(t))
 const buttons=[]
 if(running){
  lines.unshift('⏱️ '+title(running)+' · '+stamp(s.timer.end))
  buttons.push(button('Fertig','fertig:'+s.timer.key,3),button('Timer stoppen','stop:'+s.timer.key))
 }else if(next)buttons.push(button('Start · '+next.m+' min','start:'+next.id,3))
 else if(open.length)lines.unshift('Aktuell passt kein ganzer Block ins Lernfenster. Mit /start kannst du manuell starten.')
 buttons.push(vocab,stats)
 if(!running&&open.length&&s.enabled&&s.alerts<2)buttons.push(button('In 20 Min.','later'))
 buttons.push(s.enabled?button('Erinnerungen aus','off'):button('Erinnerungen an','on'))
 return message('🏀 **Heute · '+open.reduce((a,t)=>a+t.m,0)+' min offen**\n'+(lines.join('\n')||'Keine Blöcke geplant.'),...buttons)
}
function score(p,c,s){
 const done=c.tasks.filter(t=>t.done)
 const days=new Set(p.tasks.filter(t=>t.done).map(t=>t.d))
 for(const d of s.vdays||[])days.add(d)
 for(const w of Object.values(p.vocab?.words||{}))if(w.tries)days.add(w.last)
 let d=days.has(c.day)?c.day:add(c.day,-1),n=0
 while(days.has(d)){n++;d=add(d,-1)}
 const r=p.vocab?.round
 return message('🏀 **Tagesstatistik**\n✅ '+done.length+'/'+c.tasks.length+' Blöcke · '+done.reduce((a,t)=>a+t.m,0)+' geplante Minuten abgehakt\n🇮🇹 Discord heute · '+s.hits+'/'+s.total+' richtig'+
 (r?.day===c.day?'\nAktuelle gemeinsame Runde · '+r.hits+'/'+r.pos+' richtig':'')+
 '\n🔥 '+n+' Lerntage in Folge',home,vocab)
}
function quiz(p,s,c,action,raw,version){
 const v=p.vocab??={words:{}}
 let r=v.round
 let [kind,rev,left,points]=action.split(':')
 let info='',newRound=false
 if(kind==='voci'){
  if(!r||r.day!==c.day||r.pos>=r.ids.length){
   newRound=true
   r=v.round=vocabRound(v.words,c.day)
   if(!r)r=v.round=vocabRound(v.words,c.day,true)
   if(!r)return message('Heute ist alles erledigt.',home)
  }
  left=5;points=0
 }else{
  if(+rev!==version||r?.day!==c.day||!r.ids[r.pos])return message('Runde geändert. Bitte erneut öffnen.',vocab)
  if(kind==='ask')return {type:9,data:{title:'Italienisch · '+(6-left)+'/5',custom_id:action.replace('ask:','answer:'),
   components:[{type:1,components:[{type:4,custom_id:'it',label:vocabDeck[r.ids[r.pos]-1].de.slice(0,45),style:1,max_length:100,required:true}]}]}}
  const card=vocabDeck[r.ids[r.pos]-1],grade=vocabGrade(card,kind==='skip'?'':raw)
  const ok=grade==='yes'
  vocabRecord(v,ok)
  s.total++;s.hits+=Number(ok)
  s.vdays=[...new Set([...(s.vdays||[]),c.day])]
  points=Number(points)+Number(ok);left--
  info=({yes:'✅ Richtig',article:'Artikel prüfen',accent:'Akzent prüfen',spelling:'Schreibweise prüfen',no:'Nochmals üben',skip:'Zum Wiederholen'})[grade]+
   ' · '+card.de+' → **'+card.answers.join(' / ')+'**\n'+card.example+'\n'+card.translation+'\n\n'
 }
 if(!left||r.pos===r.ids.length)return message(info+'🏀 '+points+' von '+(5-left)+' richtig.',vocab,home,stats)
 const key=':'+(version+Number(kind!=='voci'||newRound))+':'+left+':'+points
 return message(info+'🇮🇹 **'+(6-left)+'/5 · '+vocabDeck[r.ids[r.pos]-1].de+'**',button('Antwort eingeben','ask'+key,1),button('Weiss ich nicht','skip'+key))
}
export function act(p,s,now,action,raw,version,key){
 const c=context(p,s,now),[kind,id]=action.split(':')
 if(['voci','ask','answer','skip'].includes(kind))return quiz(p,s,c,action,raw,version)
 if(kind==='stats')return score(p,c,s)
 if(kind==='on'||kind==='off'){
  s.enabled=kind==='on';s.snooze=0
  return message(s.enabled?'Erinnerungen aktiv · höchstens zwei pro Tag.':'Erinnerungen pausiert. Gestartete Timer laufen weiter.',home)
 }
 if(kind==='later'){
  if(!s.enabled||s.alerts>=2||!c.open.length)return message('Keine weitere Erinnerung vorgesehen.',home)
  s.snooze=now+20*minute
  return message('Frühestens in 20 Minuten, wenn noch ein Block ins Lernfenster passt.',home)
 }
 if(kind==='start'&&!c.running){
  const t=c.next||c.open[0]
  if(!t||id&&String(t.id)!==id)return message('Der Plan hat sich geändert oder ist erledigt.',home)
  s.timer={id:t.id,key,day:c.day,end:now+t.m*minute}
  return message('⏱️ **'+c.title(t)+'** · Ende '+stamp(s.timer.end)+'\n'+safe(t.goal||'')+'\n'+(t.steps||[]).filter(x=>!x.done).map(x=>'• '+safe(x.text)).join('\n'),
   button('Fertig','fertig:'+key,3),button('Timer stoppen','stop:'+key))
 }
 if(kind==='fertig'||kind==='stop'){
  if(!c.running||id&&s.timer.key!==id)return message('Kein passender Timer aktiv.',home)
  delete s.timer
  if(kind==='stop')return message('Timer gestoppt. Der Block bleibt offen.',home)
  c.running.done=true;s.snooze=now+10*minute
  return message('✅ '+c.title(c.running)+' erledigt. Zeit für eine Pause!',home,stats)
 }
 return summary(c,s)
}
export function reminder(p,s,now){
 const c=context(p,s,now)
 if(c.running){
  if(s.timer.end>now||s.timer.notified||c.time>=bedtime)return
  s.timer.notified=true
  return message('⏱️ Zeit um · '+c.title(c.running)+'\nHast du den Block abgeschlossen?',button('Fertig','fertig:'+s.timer.key,3),home)
 }
 if(!s.enabled||!c.next||s.alerts>=2||now<s.snooze)return
 s.alerts++;s.snooze=now+60*minute
 return summary(c,s)
}
