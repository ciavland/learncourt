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
 async fetch(req,env){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/interactions')return new Response(null,{status:404})
  const body=await req.text()
  if(!await signed(req,body,env.DISCORD_PUBLIC_KEY))return new Response(null,{status:401})
  const i=JSON.parse(body)
  if(i.type===1)return json({type:1})
  if((env.DISCORD_APPLICATION_ID&&i.application_id!==env.DISCORD_APPLICATION_ID)||!env.DISCORD_USER_ID||i.user?.id!==env.DISCORD_USER_ID||i.guild_id||i.channel?.type!==1||![2,3,5].includes(i.type))
   return json({type:4,data:{flags:64,content:'Nur im freigeschalteten Direktchat verfügbar.'}})
  const row=await load(env.DB)
  if(row.s.owner!==i.user.id)row.s={registered:row.s.registered}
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
  if(!s.channel||s.owner!==env.DISCORD_USER_ID||s.retryAt>Date.now())return
  const previous=structuredClone(s)
  const result=reminder(row.p,s,Date.now())
  if(!result&&JSON.stringify(previous)===JSON.stringify(s))return
  delete s.retryAt
  const rev=crypto.randomUUID()
  if(!await commit(env.DB,row,rev)||!result)return
  try{
   const res=await fetch('https://discord.com/api/v10/channels/'+s.channel+'/messages',{
    method:'POST',headers:{Authorization:'Bot '+botToken(env),'Content-Type':'application/json'},
    body:JSON.stringify({...result.data,nonce:'lc'+Math.floor(event.scheduledTime/60000),enforce_nonce:true})
   })
   if(!res.ok)throw Error('Discord HTTP '+res.status)
  }catch(error){
   previous.retryAt=Date.now()+5*60000
   await env.DB.prepare('UPDATE discord_state SET rev=?,body=? WHERE id=1 AND rev=?')
    .bind(crypto.randomUUID(),JSON.stringify(previous),rev).run()
   throw error
  }
 }
}
