import {zurichDay,includeEvening,attachment,evening,sendPdf} from './evening.mjs'
import {familyReport,dueReport,cheer,personal} from './family.mjs'
import {register,botToken} from './register.mjs'
import {act,reminder,message} from './coach.mjs'
const bytes=hex=>Uint8Array.from(hex.match(/../g),v=>parseInt(v,16))
async function signed(req,body,key){
 const ts=req.headers.get('x-signature-timestamp'),sig=req.headers.get('x-signature-ed25519')
 if(!/^\d{10}$/.test(ts)||Math.abs(Date.now()/1000-Number(ts))>300||
  !/^[a-f0-9]{128}$/i.test(sig)||!/^[a-f0-9]{64}$/i.test(key))return false
 const publicKey=await crypto.subtle.importKey('raw',bytes(key),'Ed25519',false,['verify'])
 return crypto.subtle.verify('Ed25519',publicKey,bytes(sig),new TextEncoder().encode(ts+body))
}
async function load(db){
 const row=await db.prepare('SELECT version,payload,rev,body FROM plan JOIN discord_state ON discord_state.id=plan.id WHERE plan.id=1').first()
 const p=JSON.parse(row.payload)
 return {...row,p,initial:JSON.stringify(p),s:JSON.parse(row.body)}
}
// D1 batches are transactional. The unique revision gates the plan update.
async function commit(db,row,rev){
 const {p,s,version}=row,payload=JSON.stringify(p)
 const statements=[db.prepare('UPDATE discord_state SET rev=?,body=? WHERE id=1 AND rev=? AND EXISTS(SELECT 1 FROM plan WHERE id=1 AND version=?)')
 .bind(rev,JSON.stringify(s),row.rev,version)]
 if(payload!==row.initial){
  if(new TextEncoder().encode(payload).length>800000)throw Error('Plan too large')
  statements.push(db.prepare('UPDATE plan SET payload=?,version=version+1 WHERE id=1 AND version=? AND EXISTS(SELECT 1 FROM discord_state WHERE id=1 AND rev=?)').bind(payload,version,rev))
 }
 const results=await db.batch(statements)
 return results.every(r=>r.meta.changes===1)
}
const json=Response.json.bind(Response)
export default {
 async fetch(req,env,ctx){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/interactions')return new Response(null,{status:404})
  const body=await req.text()
  if(!await signed(req,body,env.DISCORD_PUBLIC_KEY))return new Response(null,{status:401})
  const i=JSON.parse(body)
  if(i.type===1)return json({type:1})
  const parent=!!env.DISCORD_PARENT_ID&&i.user?.id===env.DISCORD_PARENT_ID&&env.DISCORD_PARENT_ID!==env.DISCORD_USER_ID
  if((env.DISCORD_APPLICATION_ID&&i.application_id!==env.DISCORD_APPLICATION_ID)||!env.DISCORD_USER_ID||(!parent&&i.user?.id!==env.DISCORD_USER_ID)||i.guild_id||i.channel?.type!==1||![2,3,5].includes(i.type))
   return json({type:4,data:{flags:64,content:'Nur im freigeschalteten Direktchat verfügbar.'}})
  const row=await load(env.DB)
  if(!i.channel_id)return new Response(null,{status:400})
  if(parent){
   if(row.s.parent?.id!==i.user.id)row.s.parent={id:i.user.id,enabled:true}
   const profile=row.s.parent

   const firstContact=!profile.channel
   profile.channel=i.channel_id
   if(firstContact)dueReport(row.p,row.s,env,Date.now())
   const action=i.type===2?i.data.name:i.data.custom_id
   if(i.type===3&&action.startsWith('evening:')){
    const [,day,mode]=action.split(':')
    if(mode==='pdf'&&/^\d{4}-\d{2}-\d{2}$/.test(day)){
     ctx.waitUntil(sendPdf(env,i,day))
     return json({type:5})
    }
    return json(await evening(env.DB,action))
   }
   const before=profile.cheered,last=profile.lastPersonal
   const note=i.data.components?.[0]?.components?.[0]?.value
   const result=(i.type===5&&action==='draft'||i.type===3&&(['praise','compose','discard'].includes(action)||action.startsWith('send:')))?
    personal(row.p,row.s,action,Date.now(),note,i.id):i.type===3&&(action==='preview'||action.startsWith('cheer:'))?
    cheer(row.p,row.s,action,Date.now()):familyReport(row.p,profile,action,Date.now())
   if(action==='heute')await includeEvening(result,env.DB,zurichDay(Date.now()),row.p.tasks)
   const sending=before!==profile.cheered||last!==profile.lastPersonal
   if(sending&&(row.s.owner!==env.DISCORD_USER_ID||row.s.channel===i.channel_id))return json(message('Kein passender Direktchat.'))
   if(!await commit(env.DB,row,crypto.randomUUID()))return json(message('Stand geändert. Bitte erneut öffnen.'))
   if(sending){
    try{
     const res=await fetch('https://discord.com/api/v10/channels/'+row.s.channel+'/messages',{
      method:'POST',headers:{Authorization:'Bot '+botToken(env),'Content-Type':'application/json'},
      body:JSON.stringify({...result.data,nonce:last!==profile.lastPersonal?i.id:'cheer'+profile.cheered,enforce_nonce:true})
     })
     return json(message(res.ok?'Discord hat die Nachricht für Alex angenommen.':'Discord hat die Nachricht abgelehnt.'))
    }catch{return json(message('Versand unklar. Zur Sicherheit kein zweiter Versuch heute.'))}
   }
   return json(result)
  }
  if(row.s.owner!==i.user.id)row.s={registered:row.s.registered,parent:row.s.parent}
  const s=row.s
  if(s.recent?.includes(i.id))return json(message('Schon verarbeitet.'))
  const action=i.type===2?i.data.name:i.data.custom_id
  const raw=i.data.components?.[0]?.components?.[0]?.value||''
  const result=act(row.p,s,Date.now(),action,raw,row.version,i.id)
  if(result.type===9)return json(result)
  if(!i.channel_id)return new Response(null,{status:400})
  s.owner=i.user.id
  s.channel=i.channel_id
  s.recent=[...(s.recent||[]).slice(-79),i.id]
  if(!await commit(env.DB,row,crypto.randomUUID()))return json(message('Stand geändert. Bitte nochmals öffnen.'))
  return json(result)
 },
 async scheduled(event,env){
  if(!env.DISCORD_TOKEN||!env.DISCORD_USER_ID)return
  const row=await load(env.DB),s=row.s
  if(env.DISCORD_APPLICATION_ID && s.registered!==env.DISCORD_APPLICATION_ID){
   if(s.registerAfter>Date.now())return
   // Reserve a retry window before making external requests.
   s.registerAfter=Date.now()+5*60000
   const lock=crypto.randomUUID()
   if(!await commit(env.DB,row,lock))return
   const status={}
   try{
    s.discordSetup=await register(env,status)
    delete s.registrationError
   }catch(e){
    s.registrationError=/^((auth|list|write) HTTP [0-9]+ code [0-9]+|Invalid token format|Invalid application ID|Discord app mismatch|Use a dedicated Discord application)$/.test(e.message)?e.message:status.stage+' '+e.name+' '+(['redirect','body','header','URL','network','connection','string','limit','fetch'].find(x=>e.message.toLowerCase().includes(x.toLowerCase()))||'unknown')
    await commit(env.DB,{...row,rev:lock},crypto.randomUUID())
    throw e
   }
   delete s.registerAfter
   s.registered=env.DISCORD_APPLICATION_ID
   await commit(env.DB,{...row,rev:lock},crypto.randomUUID())
   return
  }
  const previous=structuredClone(s)
  if(s.parent?.draft?.until<=Date.now())delete s.parent.draft
  const report=dueReport(row.p,s,env,Date.now())
  if(!report&&(!s.channel||s.owner!==env.DISCORD_USER_ID||s.retryAt>Date.now()))return
  const result=report||reminder(row.p,s,Date.now())
  const recipient=report?s.parent:s
  if(!result&&JSON.stringify(previous)===JSON.stringify(s))return
  delete recipient.retryAt
  const rev=crypto.randomUUID()
  if(!await commit(env.DB,row,rev)||!result)return
  try{
   const daily=report&&s.parent.sent!==previous.parent.sent
   const nonce=report?'parent'+(daily?s.parent.sent:'w'+s.parent.warned):'lc'+Math.floor(event.scheduledTime/60000)
   let pdf=null
   if(daily){
    try{
     if(await includeEvening(result,env.DB,s.parent.sent,row.p.tasks))
      pdf=await attachment(env.DB,s.parent.sent,{...result.data,nonce,enforce_nonce:true})
    }catch{result.data.content=result.data.content.slice(0,1870)+'\nAbendcheck bitte später über /heute abrufen.'}
   }
   const send=body=>fetch('https://discord.com/api/v10/channels/'+recipient.channel+'/messages',{
    method:'POST',headers:{Authorization:'Bot '+botToken(env),...(!body?{'Content-Type':'application/json'}:{})},
    body:body||JSON.stringify({...result.data,nonce,enforce_nonce:true})
   })
   let res=await send(pdf)
   if(pdf&&[400,403,413].includes(res.status))res=await send(null)
   if(!res.ok)throw Error('Discord HTTP '+res.status)
  }catch(error){
   if(report)previous.parent.retryAt=Date.now()+5*60000
   else previous.retryAt=Date.now()+5*60000
   await env.DB.prepare('UPDATE discord_state SET rev=?,body=? WHERE id=1 AND rev=?')
    .bind(crypto.randomUUID(),JSON.stringify(previous),rev).run()
   throw error
  }
 }
}
