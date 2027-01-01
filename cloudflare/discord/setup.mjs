// One-use local form. Discord token travels only to Discord and Wrangler via stdin.
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const commands={heute:'Tagesplan und Erinnerungen',start:'Nächsten Lernblock starten',fertig:'Aktiven Lernblock abschliessen',voci:'Fünf italienische Vokabeln üben',stats:'Fortschritt und Lernserie'}
const host='127.0.0.1:39857',path='/'+randomBytes(24).toString('hex')
const page=`<!doctype html><meta charset=utf-8><title>Lerncourt · Discord verbinden</title>
<style>body{background:#112e46;color:white;font:18px system-ui;max-width:510px;margin:10vh auto;padding:20px}input,button{display:block;width:100%;padding:14px;margin:8px 0 24px;box-sizing:border-box;border-radius:10px;border:none;font:inherit}button{background:#79ecc9;color:#112e46;font-weight:bold}small{color:#a5eddd}</style>
<small>LERNCOURT　/　DISCORD</small><h1>🏀 Coach verbinden</h1>
<p>Verwende eine eigene neue Discord-App für Lerncourt. Der Bot registriert fünf Befehle und speichert die Konfiguration in Cloudflare als Worker-Secrets.</p>
<form method=post autocomplete=off>
<label>Application ID aus General Information<input name=app required pattern="[0-9]{17,20}"></label>
<label>Bot-Token aus Bot → Reset Token<input name=token type=password autocomplete=new-password required></label>
<label>Freigeschaltete Discord-Benutzer-ID<input name=user required pattern="[0-9]{17,20}"></label>
<button>Mit Cloudflare verbinden</button></form><small>Nur lokal geöffnet · Keine Ablage im Projekt</small>`
function setup(data){
 const token=data.get('token')?.trim(),id=data.get('app')?.trim(),user=data.get('user')?.trim()
 if(!/^\d{17,20}$/.test(id)||!/^\d{17,20}$/.test(user)||!/^[-\w.]{30,200}$/.test(token))return 'Eingaben prüfen.'
 function api(route,body){
  const config='header = "Authorization: Bot '+token+'"\n'
  const args=['--silent','--fail','--max-time','15','--config','-','https://discord.com/api/v10/'+route]
  if(body)args.push('--json',JSON.stringify(body))
  return JSON.parse(execFileSync('curl',args,{input:config,stdio:['pipe','pipe','ignore']}))
 }
 const app=api('applications/@me')
 if(app.id!==id||!/^([a-f0-9]{64})$/i.test(app.verify_key))return 'Application ID und Token passen nicht zusammen.'
 const route='applications/'+id+'/commands'
 if(api(route).some(c=>!Object.hasOwn(commands,c.name)))return 'Bitte eine eigene, leere Anwendung verwenden.'
 const types=Object.keys(app.integration_types_config||{}).map(Number)
 for(const [name,description] of Object.entries(commands)){
  api(route,{name,description,contexts:[1],integration_types:types.length?types:[0]})
 }
 execFileSync('wrangler',['secret','bulk'],{cwd:fileURLToPath(new URL('.',import.meta.url)),stdio:['pipe','ignore','ignore'],
  input:JSON.stringify({DISCORD_TOKEN:token,DISCORD_PUBLIC_KEY:app.verify_key,DISCORD_USER_ID:user})})
 return null
}
const server=createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 if(req.headers.host!==host||req.url!==path){res.writeHead(404);return res.end()}
 if(req.method==='GET')return res.end(page)
 if(req.method!=='POST'||req.headers.origin!=='http://'+host){res.writeHead(403);return res.end()}
 let body=''
 req.on('data',chunk=>{body+=chunk;if(body.length>2048)req.destroy()})
 req.on('end',()=>{
  try{
   const error=setup(new URLSearchParams(body))
   if(error)return res.end(error)
   res.end('Verbunden. Jetzt die Interactions Endpoint URL im Discord Developer Portal speichern.')
   server.close()
  }catch{res.end('Einrichtung fehlgeschlagen. Token, Verbindung und Wrangler-Anmeldung prüfen.')}
 })
})
server.listen(39857,'127.0.0.1',()=>console.log('http://'+host+path))
setTimeout(()=>server.close(),30*60*1000).unref()
