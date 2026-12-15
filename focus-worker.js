// Mobile browsers require a service worker for system notifications.
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const url=new URL('Lerncourt.html',self.registration.scope)
  const tabs=await clients.matchAll({type:'window',includeUncontrolled:true})
  const tab=tabs.find(client=>new URL(client.url).pathname===url.pathname)
  if(tab)return tab.focus()
  return clients.openWindow(url.href)
 })())
})
