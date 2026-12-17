import {documents} from './documents.mjs'
async function deviceToken(env){
  const bytes=new TextEncoder().encode(env.PLAN_KEY+'|lerncourt-device|'+env.PLAN_PASSWORD)
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('')
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    if (origin && origin !== env.APP_ORIGIN) return new Response(null,{status:403})
    const headers = {
      'Access-Control-Allow-Origin':env.APP_ORIGIN,
      'Access-Control-Allow-Headers':'Authorization, Content-Type',
      'Access-Control-Allow-Methods':'GET, PUT, POST, DELETE, OPTIONS',
      'Cache-Control':'no-store'
    }
    const reply = (status,body=null) => Response.json(body,{status,headers})
    const path=new URL(request.url).pathname
    const files=/^\/documents(?:\/[a-f0-9-]{36})?$/.test(path)
    if (!files&&!['/plan','/login'].includes(path)) return reply(404)
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers})
    if (!env.PLAN_KEY || !env.PLAN_PASSWORD) return reply(503)
    if (path==='/login'){
      if(request.method!=='POST')return reply(405)
      if(Number(request.headers.get('Content-Length'))>1024)return reply(413)
      const rate=await env.LOGIN_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'})
      if(!rate.success)return reply(429)
      const login=await request.json().catch(()=>null)
      if(login?.password!==env.PLAN_PASSWORD)return reply(401)
      return reply(200,{token:await deviceToken(env)})
    }
    if(request.headers.get('Authorization')!=='Bearer '+await deviceToken(env))return reply(401)
    if(files)return documents(request,env.DB,headers,reply)
    if (request.method === 'GET') {
      const row=await env.DB.prepare('SELECT version, payload FROM plan WHERE id=1').first()
      return reply(200,row ? {version:row.version,plan:JSON.parse(row.payload)} : {version:0})
    }
    if(request.method !== 'PUT') return reply(405)
    if(Number(request.headers.get('Content-Length'))>800000) return reply(413)
    const {version,plan}=await request.json().catch(()=>null) || {}
    if(!Number.isSafeInteger(version)||version<0||!Array.isArray(plan?.tasks)||!Array.isArray(plan.ex)||plan.start!=='2026-12-21') return reply(400)
    const payload=JSON.stringify(plan)
    if(new TextEncoder().encode(payload).length>800000) return reply(413)
    const result=version===0
      ? await env.DB.prepare('INSERT OR IGNORE INTO plan(id,version,payload) VALUES(1,1,?)').bind(payload).run()
      : await env.DB.prepare('UPDATE plan SET version=version+1,payload=? WHERE id=1 AND version=?').bind(payload,version).run()
    return result.meta.changes ? reply(200,{version:version+1}) : reply(409)
  }
}
