// Base64 chunks stay below the D1 row limit, including on the largest upload.
const partSize=384*1024, maxSize=10*1024*1024, quota=150*1024*1024
const formats=['pdf','png','jpg','jpeg','webp','heic','heif','txt','md','docx','pptx','xlsx']
const metadata='id,exam_id,name,size,sha256,created'
function encode(bytes){
 if(bytes.toBase64)return bytes.toBase64()
 let text=''
 for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(text)
}
export async function documents(request,db,headers,reply){
 const url=new URL(request.url),id=url.pathname.split('/')[2],method=request.method
 if(id){
  if(method==='DELETE'){
   const result=await db.prepare('DELETE FROM documents WHERE id=?').bind(id).run()
   return reply(result.meta.changes?200:404,{deleted:!!result.meta.changes})
  }
  if(method!=='GET')return reply(405)
  const meta=await db.prepare('SELECT size FROM documents WHERE id=?').bind(id).first()
  if(!meta)return reply(404)
  const parts=[]
  for(let i=0;i<Math.ceil(meta.size/partSize);i+=6){
   const {results}=await db.prepare('SELECT content FROM document_parts WHERE document_id=? AND part>=? ORDER BY part LIMIT 6').bind(id,i).all()
   for(const row of results){
    parts.push(Uint8Array.fromBase64?Uint8Array.fromBase64(row.content):Uint8Array.from(atob(row.content),c=>c.charCodeAt(0)))
   }
  }
  const file=new Blob(parts)
  if(file.size!==meta.size)return reply(409)
  return new Response(file,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Disposition':'attachment','X-Content-Type-Options':'nosniff'}})
 }
 const exam=Number(url.searchParams.get('exam'))
 if(method==='GET'){
  const sql='SELECT '+metadata+' FROM documents'+(exam?' WHERE exam_id=?':'')+' ORDER BY created DESC'
  const statement=db.prepare(sql)
  const {results}=await (exam?statement.bind(exam):statement).all()
  return reply(200,{documents:results})
 }
 if(method!=='POST')return reply(405)
 const name=(url.searchParams.get('name')||'').trim()
 if(!Number.isSafeInteger(exam)||!exam||name.length>180||/[\/\\\x00-\x1f]/.test(name)||!name.includes('.')||!formats.includes(name.split('.').pop().toLowerCase()))return reply(400)
 const size=Number(request.headers.get('content-length'))
 if(!Number.isSafeInteger(size)||size<=0||size>maxSize)return reply(413)
 const bytes=new Uint8Array(await request.arrayBuffer())
 if(bytes.length!==size)return reply(400)
 const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')
 const file={id:crypto.randomUUID(),exam_id:exam,name,size,sha256,created:Date.now()}
 // Check the exam, duplicates and total storage atomically alongside all parts.
 const insert=db.prepare(`INSERT OR IGNORE INTO documents (${metadata})
 SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM plan,json_each(plan.payload,'$.ex') e
 WHERE plan.id=1 AND json_extract(e.value,'$.id')=?)
 AND (SELECT coalesce(sum(size),0) FROM documents)+?<=?
 AND (SELECT count(*) FROM documents)<500`).bind(...Object.values(file),exam,size,quota)
 const parts=[insert]
 for(let i=0;i<size;i+=partSize){
  parts.push(db.prepare('INSERT INTO document_parts SELECT id,?,? FROM documents WHERE id=?')
   .bind(i/partSize,encode(bytes.subarray(i,i+partSize)),file.id))
 }
 const [result]=await db.batch(parts)
 if(result.meta.changes)return reply(201,file)
 const existing=await db.prepare('SELECT '+metadata+' FROM documents WHERE exam_id=? AND sha256=?').bind(exam,sha256).first()
 if(existing)return reply(200,existing)
 const saved=await db.prepare("SELECT 1 FROM plan,json_each(plan.payload,'$.ex') e WHERE plan.id=1 AND json_extract(e.value,'$.id')=?").bind(exam).first()
 return reply(saved?507:409)
}
