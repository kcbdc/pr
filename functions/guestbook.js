async function handle(req,env){
 const origin=env.ALLOWED_ORIGIN||'https://hyuk-village.pages.dev';
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Vary':'Origin'};
 const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(new URL(req.url).pathname!='/guestbook')return out({error:'Not found'},404);
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==origin)return out({error:'허용되지 않은 출처'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(!['GET','POST'].includes(req.method))return out({error:'Method not allowed'},405);
 if(!env.DB)return out({error:'D1 DB 바인딩 필요'},503);
 try{
 if(req.method==='GET'){const [list,count]=await env.DB.batch([env.DB.prepare('SELECT id,nick,msg,date FROM guestbook ORDER BY date DESC,id DESC LIMIT 100'),env.DB.prepare('SELECT COUNT(*) AS total FROM guestbook')]);return out({entries:list.results,total:count.results[0].total});}
 if(req.headers.get('Origin')!==origin)return out({error:'허용되지 않은 출처'},403);
 if(!(req.headers.get('Content-Type')||'').startsWith('application/json'))return out({error:'JSON required'},415);
 const raw=await req.text();if(raw.length>4096)return out({error:'입력 초과'},413);
 let b;try{b=JSON.parse(raw)}catch{return out({error:'잘못된 입력'},400)}
 const nick=typeof b?.nick==='string'?b.nick.trim():'',msg=typeof b?.msg==='string'?b.msg.trim():'',id=b?.id;
 if(!nick||nick.length>24||!msg||msg.length>300||typeof id!=='string'||! /^[a-f0-9-]{36}$/.test(id))return out({error:'닉네임 24자, 메시지 300자 이내로 입력하세요.'},400);
 const date=new Date().toISOString(), cutoff=new Date(Date.now()-60000).toISOString();
 const result=await env.DB.prepare('INSERT OR IGNORE INTO guestbook(id,nick,msg,date) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM guestbook WHERE nick=? AND msg=? AND date>?)').bind(id,nick,msg,date,nick,msg,cutoff).run();
 if(result.meta.changes)return out({ok:true},201);
 const existing=await env.DB.prepare('SELECT id FROM guestbook WHERE id=? AND nick=? AND msg=?').bind(id,nick,msg).first();
 return existing?out({ok:true}):out({error:'동일 메시지는 잠시 후 등록하세요.'},429);
 }catch(e){console.error(String(e));return out({error:'D1 연결 오류. 관리자에게 문의하세요.'},502);}
}
export function onRequest(context){return handle(context.request,context.env);}
