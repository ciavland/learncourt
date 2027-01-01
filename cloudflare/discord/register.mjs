export const commands={heute:'Tagesplan und Erinnerungen',start:'Nächsten Lernblock starten',fertig:'Aktiven Lernblock abschliessen',voci:'Fünf italienische Vokabeln üben',stats:'Fortschritt und Lernserie'}

export async function register(env){
 const id=env.DISCORD_APPLICATION_ID
 if(!/^\d{17,20}$/.test(id))throw Error('Invalid application ID')
 async function api(path,body){
  const res=await fetch('https://discord.com/api/v10/'+path,{
   method:body?'POST':'GET',redirect:'error',
   headers:{Authorization:'Bot '+env.DISCORD_TOKEN,'Content-Type':'application/json'},
   body:JSON.stringify(body)
  })
  if(!res.ok)throw Error('Discord registration HTTP '+res.status)
  return res.json()
 }
 const app=await api('applications/@me')
 if(app.id!==id||app.verify_key!==env.DISCORD_PUBLIC_KEY)throw Error('Discord app mismatch')
 const types=Object.keys(app.integration_types_config||{}).map(Number)
 const path='applications/'+id+'/commands'
 const existing=await api(path)
 if(existing.some(c=>!Object.hasOwn(commands,c.name)||c.type!==1))throw Error('Use a dedicated Discord application')
 for(const [name,description] of Object.entries(commands)){
  await api(path,{name,description,contexts:[1],integration_types:types.length?types:[0]})
 }
}
