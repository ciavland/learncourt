export const commands={heute:'Tagesplan und Erinnerungen',start:'Nächsten Lernblock starten',fertig:'Aktiven Lernblock abschliessen',voci:'Fünf italienische Vokabeln üben',stats:'Fortschritt und Lernserie'}

export const botToken=env=>env.DISCORD_TOKEN.trim().replace(/^Bot\s+/i,'')
export async function register(env,status={}){
 status.stage='configuration'
 const id=env.DISCORD_APPLICATION_ID
 if(!/^[a-zA-Z0-9_.-]+$/.test(botToken(env)))throw Error('Invalid token format')
 if(!/^\d{17,20}$/.test(id))throw Error('Invalid application ID')
 async function api(path,body){
  status.stage=body?'write '+body.name:path.endsWith('@me')?'auth':'list'
  const res=await fetch('https://discord.com/api/v10/'+path,{
   method:body?'POST':'GET',redirect:'manual',
   headers:{'User-Agent':'DiscordBot (https://github.com/ciavland/learncourt, 1.0)',Authorization:'Bot '+botToken(env),'Content-Type':'application/json'},
   ...(body ? {body:JSON.stringify(body)} : {})
  })
  if(!res.ok){
   const detail=await res.json().catch(()=>({}))
   const stage=body?'write':path.endsWith('@me')?'auth':'list'
   const code=Number.isInteger(detail?.code)?detail.code:0
   throw Error(stage+' HTTP '+res.status+' code '+code)
  }
  status.stage+=' response'
  return res.json()
 }
 const app=await api('applications/@me')
 if(app.id!==id||app.verify_key!==env.DISCORD_PUBLIC_KEY)throw Error('Discord app mismatch')
 const types=Object.keys(app.integration_types_config||{}).map(Number)
 const path='applications/'+id+'/commands'
 const existing=await api(path)
 if(existing.some(c=>!Object.hasOwn(commands,c.name)||c.type!==1))throw Error('Use a dedicated Discord application')
 for(const [name,description] of Object.entries(commands)){
  const current=existing.find(c=>c.name===name)
  if(current?.description===description&&current.contexts?.join()==='1'&&current.integration_types?.join()===types.join())continue
  await api(path,{name,description,contexts:[1],integration_types:types.length?types:[0]})
 }
 return {endpoint:app.interactions_endpoint_url==='https://lerncourt-discord.wieland-christian.workers.dev/interactions',userInstall:types.includes(1)}
}
