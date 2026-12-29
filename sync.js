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
let connection=null, working=false, conflict=false, pendingSave=false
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
const root=document.documentElement
if(connection?.authVersion!==2){
 connection=null
 try{localStorage.removeItem(syncKey)}catch{}
}
dlg.addEventListener('cancel',event=>{if(root.classList.contains('locked'))event.preventDefault()})
function loginDialog(message=''){
 root.classList.add('locked')
 modal('Lerncourt','<p>Mit dem Passwort öffnest du den gemeinsamen Lernplan. Dieser Browser bleibt angemeldet.</p><label>Passwort<input id="password" type="password" autocomplete="current-password" required autofocus></label>'+submit('Anmelden'),login)
 if(message)error(message)
}
async function login(){
 if(working)return
 working=true
 const button=$('form').querySelector('.primary')
 button.disabled=true
 try{
  const response=await fetch(new URL('/login',endpoint),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('password').value}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)})
  if(!response.ok)return error(response.status===429?'Bitte eine Minute warten.':response.status===401?'Passwort stimmt nicht.':'Anmeldung nicht verfügbar.')
  const {token}=await response.json()
  $('password').value=''
  working=false
  await syncPlan(token)
 }catch{error('Anmeldung fehlgeschlagen. Bitte Verbindung prüfen.')}
 finally{working=false;button.disabled=false}
}
function syncDialog(){
 if(working)return
 if(!connection)return loginDialog()
 modal('Gemeinsamer Plan','<p>'+esc(syncButton.textContent)+'. Alle angemeldeten Geräte teilen diesen Plan.</p>'+
  btn('Jetzt abgleichen','dlg.close();syncPlan()')+btn('Abmelden','disconnectPlan()'))
}
function disconnectPlan(){
 connection=null
 conflict=false
 localStorage.removeItem(syncKey)
 statusLabel('Anmelden')
 loginDialog()
}
function remember(c,version,snapshot){
 const next={authVersion:2,token:c.token,version,snapshot}
 localStorage.setItem(syncKey,JSON.stringify(next))
 awaitingFirstRead=false
 connection=next
 root.classList.remove('locked')
 if($('password'))dlg.close()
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
  if(working||!confirm('Cloud-Plan für alle Geräte durch diesen Stand ersetzen?'))return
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
  if(!token&&!connection)return
  const snapshot=JSON.stringify(data)
  // A missing local plan must never be interpreted as an edit to a cached revision.
  if(!overwrite && (token||awaitingFirstRead) && remote.version>0 && snapshot===starter){
   if(dlg.open&&!$('password')){statusLabel('Update verfügbar');return}
   applyCloud(c,remote)
   if(token)dlg.close()
   return
  }
  if(!overwrite&&(awaitingFirstRead||remote.version!==c.version)){
   if(!token&&dlg.open&&!$('password')){statusLabel('Update verfügbar');return}
   if(remote.version===0){
    if(!token||(snapshot!==starter&&!confirm('Diesen lokalen Plan inklusive Notizen als ersten gemeinsamen Plan hochladen?'))){statusLabel(connection?'Abgleich prüfen':'Verbinden');return}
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
  }else if(!overwrite&&snapshot===c.snapshot){root.classList.remove('locked');statusLabel('Synchronisiert');return}
  const result=await api(JSON.stringify({version:remote.version,plan:data}))
  remember(c,result.version,snapshot)
  if(token)dlg.close()
  if(snapshot!==JSON.stringify(data))setTimeout(()=>syncPlan(),0)
 }catch(e){
  const msg=e.message==='401'?'Schlüssel prüfen':e.message==='409'?'Konflikt prüfen':e.message==='413'?'Plan zu gross':'Abgleich ausstehend'
  statusLabel(msg)
  if(e.message==='401'){disconnectPlan();return}
  if(token&&dlg.open&&$('password'))error('Plan konnte nicht geladen werden. Bitte erneut anmelden.')
  else if(root.classList.contains('locked'))loginDialog('Plan konnte nicht geladen werden. Bitte Verbindung prüfen.')
  if(e.message==='409')setTimeout(()=>syncPlan(token||(!connection?c.token:null)),100)
 }finally{
  working=false
  if(pendingSave&&!conflict){pendingSave=false;setTimeout(()=>syncPlan(),0)}
 }
}
window.planSaved=()=>{
 if(!connection||conflict)return
 if(working)pendingSave=true
 else syncPlan()
}
function syncWhenReady(){
 if(!connection||conflict||document.hidden||dlg.open)return
 syncPlan()
 if(view===2)window.checkUploads?.()
}
statusLabel(connection?'Abgleich ausstehend':'Anmelden')
if(!connection&&root.classList.contains('locked'))loginDialog()
if(connection&&root.classList.contains('locked'))syncPlan()
dlg.addEventListener('close',()=>{
 if(connection&&!conflict&&!working&&JSON.stringify(data)!==connection.snapshot)syncWhenReady()
})
document.addEventListener('visibilitychange',syncWhenReady)
window.addEventListener('online',syncWhenReady)
window.addEventListener('focus',syncWhenReady)
window.addEventListener('storage',event=>{if(event.key===syncKey&&!event.newValue){connection=null;loginDialog()}})
setInterval(syncWhenReady,30000)
syncWhenReady()

// Only fetch metadata, never file contents, for the exam badges.
let uploadIds,uploadRequest=0
window.hasUploads=id=>connection?uploadIds===null?null:uploadIds?.has(id):undefined
function updatePrepBadges(){
 for(const el of document.querySelectorAll('[data-prep]')){
  const a=exam(Number(el.dataset.prep))
  if(a)el.outerHTML=prepBadge(a,forEx(a.id))
 }
}
window.checkUploads=async()=>{
 if(!connection)return
 const request=++uploadRequest
 if(!uploadIds)uploadIds=null
 updatePrepBadges()
 try{
  const {documents}=await (await documentRequest('')).json()
  if(request!==uploadRequest)return
  uploadIds=new Set(documents.map(f=>Number(f.exam_id)))
 }catch{
  if(request!==uploadRequest)return
  uploadIds=undefined
 }
 updatePrepBadges()
}
window.documentPanel=(examId,edit=false)=>{
 if(!connection)return ''
 const input=edit&&examId?`<label class="btn upload-picker">+ Dateien auswählen<input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.heif,.txt,.md,.docx,.pptx,.xlsx" onchange="uploadDocuments(this)"></label>
 <small>PDF, Bilder, Text oder Office · je 10 MB. Der Upload wird sofort gespeichert. Die KI liest die Dateien erst auf Anfrage im Chat.</small>`:''
 return `<details class="setup documents" data-exam="${examId||''}" data-edit="${edit}" ontoggle="if(this.open)loadDocuments(this)">
 <summary>${examId?'Unterlagen'+(edit?' hochladen und ansehen':' ansehen'):'Alle Unterlagen'}</summary>
 <div class="study-box">${input}<div class="doc-status muted" role="status"></div><div class="doc-list"></div></div></details>`
}
async function documentRequest(path,method='GET',body){
 if(!connection)throw Error('Bitte neu anmelden.')
 const response=await fetch(new URL('/documents'+path,endpoint),{method,body,headers:{Authorization:'Bearer '+connection.token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(90000)})
 if(!response.ok)throw Error(({400:'Dateityp oder Name nicht unterstützt.',401:'Bitte neu anmelden.',404:'Datei nicht mehr vorhanden.',409:'Bitte zuerst die Prüfung speichern und synchronisieren.',413:'Die Datei muss zwischen 1 Byte und 10 MB gross sein.',507:'Speicher voll. Lösche alte Unterlagen.'})[response.status]||'Verbindung fehlgeschlagen.')
 return response
}
function docStatus(panel,message){
 panel.querySelector('.doc-status').textContent=message
}
async function loadDocuments(panel,info=''){
 if(panel.dataset.busy)return
 const id=panel.dataset.exam
 const list=panel.querySelector('.doc-list')
 docStatus(panel,'Unterlagen werden geladen …')
 try{
  const {documents}=await (await documentRequest(id?'?exam='+id:'')).json()
  if(!panel.isConnected||panel.dataset.busy)return
  if(id&&uploadIds){
   if(documents.length)uploadIds.add(Number(id))
   else uploadIds.delete(Number(id))
   updatePrepBadges()
  }else window.checkUploads()
  list.replaceChildren()
  docStatus(panel,info||(documents.length?'':'Noch keine Unterlagen.'))
  for(const file of documents){
   const row=document.createElement('div')
   const button=document.createElement('button')
   button.type='button'
   button.className='doc-download'
   const a=exam(file.exam_id)
   const label=id?'':(a?a.n+(a.d?' · '+fmt(a.d):''):'Ohne Prüfung')+' · '
   button.textContent=label+file.name+' ↓ ('+Math.ceil(file.size/1024)+' KB)'
   button.onclick=async()=>{
    button.disabled=true
    try{
     const response=await documentRequest('/'+file.id)
     download(await response.blob(),file.name,'application/octet-stream')
    }catch(e){docStatus(panel,e.message)}
    finally{button.disabled=false}
   }
   row.append(button)
   if(panel.dataset.edit==='true'){
    const remove=document.createElement('button')
    remove.type='button'
    remove.className='warning'
    remove.textContent='Löschen'
    remove.onclick=async()=>{
     if(!confirm('«'+file.name+'» für alle Geräte endgültig löschen?'))return
     remove.disabled=true
     try{await documentRequest('/'+file.id,'DELETE');await loadDocuments(panel,'Datei gelöscht.')}
     catch(e){docStatus(panel,e.message);remove.disabled=false}
    }
    row.append(remove)
   }
   list.append(row)
  }
 }catch(e){docStatus(panel,e.message)}
}
async function uploadDocuments(input){
 const panel=input.closest('details'),files=Array.from(input.files)
 if(!files.length||panel.dataset.busy)return
 input.disabled=true
 panel.dataset.busy='1'
 const messages=[]
 for(const file of files){
  try{
   docStatus(panel,'Lade '+file.name+' …')
   if(!file.size||file.size>10485760)throw Error('Leere Datei oder grösser als 10 MB.')
   const query=new URLSearchParams({exam:panel.dataset.exam,name:file.name})
   const response=await documentRequest('?'+query,'POST',file)
   messages.push(file.name+(response.status===201?' gespeichert.':' bereits vorhanden.'))
  }catch(e){messages.push(file.name+' · '+e.message)}
 }
 input.value=''
 input.disabled=false
 delete panel.dataset.busy
 await loadDocuments(panel,messages.join(' '))
}
