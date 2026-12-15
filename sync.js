// Recognise the unedited starter plan even when older versions cached it.
function starterSnapshot(){
 const plan=structuredClone(initial)
 upgradePlan(plan)
 plan.ex.sort(byDate)
 plan.tasks.sort(byDate)
 return JSON.stringify(plan)
}
const starter=starterSnapshot()
let awaitingFirstRead=!hasLocalPlan
const syncKey=key+'-cloud'
const endpoint='https://lerncourt-sync.wieland-christian.workers.dev/plan'
let connection=null, working=false, conflict=false
try {connection=JSON.parse(localStorage.getItem(syncKey))} catch {}
const syncButton=document.createElement('button')
syncButton.type='button'
syncButton.className='btn'
syncButton.id='syncButton'
syncButton.onclick=syncDialog
$('settings').before(syncButton)
function statusLabel(label){
 syncButton.textContent=label
 syncButton.title='Geräte synchronisieren'
}
function syncDialog(){
 if(working)return
 modal('Geräte synchronisieren',connection?
  '<p>'+esc(syncButton.textContent)+'. Änderungen werden lokal gespeichert und bei verfügbarer Verbindung abgeglichen.</p>'+
  btn('Jetzt abgleichen','dlg.close();syncPlan()')+btn('Gerät trennen','disconnectPlan()'):
  '<p>Gib deinen privaten Planschlüssel ein, um den gemeinsamen Plan zu laden.</p><label>Planschlüssel<input id="planKey" type="password" autocomplete="off" required></label>'+submit('Verbinden')+btn('Lokal weiterarbeiten','dlg.close()'),
  ()=>syncPlan(val('planKey')))
}
function disconnectPlan(){
 if(working)return
 localStorage.removeItem(syncKey)
 connection=null
 conflict=false
 statusLabel('Verbinden')
 dlg.close()
}
function remember(c,version,snapshot){
 const next={token:c.token,version,snapshot}
 localStorage.setItem(syncKey,JSON.stringify(next))
 awaitingFirstRead=false
 connection=next
 conflict=false
 statusLabel('Synchronisiert')
}
function resolvePlan(c,remote){
 conflict=true
 statusLabel('Stand wählen')
 modal('Zwei Planstände','<p>Auf diesem Gerät und in der Cloud liegen unterschiedliche Pläne. Sichere zuerst die lokale Version, falls du beide behalten möchtest.</p>'+
 btn('Lokale Kopie sichern','download(JSON.stringify(data),"Lernplan.json","application/json")')+
 btn('Cloud-Plan übernehmen','chooseCloud()')+btn('Lokalen Plan hochladen','chooseLocal()'))
 window.chooseCloud=()=>{
  if(working||!confirm('Lokalen Plan durch den Cloud-Plan ersetzen?'))return
  if(!validPlan(remote.plan))return error('Ungültiger Cloud-Plan')
  applyCloud(c,remote)
  dlg.close()
 }
 window.chooseLocal=()=>{
  if(!confirm('Cloud-Plan für alle Geräte durch diesen Stand ersetzen?'))return
  dlg.close()
  syncPlan(null, { ...c,version:remote.version },true)
 }
}
function applyCloud(c,remote){
 const incoming=remote.plan
 if(!validPlan(incoming))throw Error('Ungültiger Cloud-Plan')
 upgradePlan(incoming)
 localStorage.setItem(key,JSON.stringify(incoming))
 data=incoming
 filter=0
 subject=''
 undo=null
 $('toast').hidden=true
 render()
 remember(c,remote.version,JSON.stringify(data))
}
async function syncPlan(token=null,forced=null,overwrite=false){
 if(working)return
 const c=forced||(token?{token}:connection)
 if(!c)return
 working=true
 statusLabel('Abgleich …')
 try{
  async function api(body){
   const response=await fetch(endpoint,{method:body?'PUT':'GET',headers:{Authorization:'Bearer '+c.token,...(body?{'Content-Type':'application/json'}:{})},body,signal:AbortSignal.timeout(12000),cache:'no-store',redirect:'error'})
   if(!response.ok)throw Error(String(response.status))
   return response.json()
  }
  const remote=overwrite?{version:c.version}:await api()
  const snapshot=JSON.stringify(data)
  // A missing local plan must never be interpreted as an edit to a cached revision.
  if(!overwrite && (token||awaitingFirstRead) && remote.version>0 && snapshot===starter){
   if(dlg.open&&!$('planKey')){statusLabel('Update verfügbar');return}
   applyCloud(c,remote)
   if(token)dlg.close()
   return
  }
  if(!overwrite&&(awaitingFirstRead||remote.version!==c.version)){
   if(!token&&dlg.open){statusLabel('Update verfügbar');return}
   if(remote.version===0){
    if(!token||!confirm('Diesen lokalen Plan inklusive Notizen als ersten gemeinsamen Plan hochladen?')){statusLabel(connection?'Abgleich prüfen':'Verbinden');return}
   }else if(snapshot===JSON.stringify(remote.plan)){
    remember(c,remote.version,snapshot)
    if(token)dlg.close()
    return
   }else if(token||awaitingFirstRead||snapshot!==c.snapshot){
    resolvePlan(c,remote)
    return
   }else{
    if(dlg.open||drag){statusLabel('Update verfügbar');return}
    applyCloud(c,remote)
    return
   }
  }else if(!overwrite&&snapshot===c.snapshot){statusLabel('Synchronisiert');return}
  const result=await api(JSON.stringify({version:remote.version,plan:data}))
  remember(c,result.version,snapshot)
  if(token)dlg.close()
  if(snapshot!==JSON.stringify(data))setTimeout(()=>syncPlan(),0)
 }catch(e){
  const msg=e.message==='401'?'Schlüssel prüfen':e.message==='409'?'Konflikt prüfen':e.message==='413'?'Plan zu gross':'Abgleich ausstehend'
  statusLabel(msg)
  if(token&&dlg.open&&$('planKey'))error(msg)
  if(e.message==='409')setTimeout(()=>syncPlan(token||(!connection?c.token:null)),100)
 }finally{working=false}
}
window.planSaved=()=>{if(connection&&!conflict)syncPlan()}
function syncWhenReady(){if(connection&&!conflict&&!document.hidden&&!dlg.open)syncPlan()}
statusLabel(connection?'Abgleich ausstehend':'Verbinden')
if(!connection&&JSON.stringify(data)===starter&&location.origin==='https://ciavland.github.io')syncDialog()
window.addEventListener('online',syncWhenReady)
window.addEventListener('focus',syncWhenReady)
window.addEventListener('storage',event=>{if(event.key===syncKey&&!event.newValue)disconnectPlan()})
setInterval(syncWhenReady,60000)
syncWhenReady()
