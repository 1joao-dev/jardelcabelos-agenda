// Vercel server endpoint; tokens are held in HttpOnly cookies, never localStorage.
import {checkBackup} from '../public/core.js';
const ACCESS='__Host-jc_access',REFRESH='__Host-jc_refresh';
const enabled=()=>process.env.STUDIO_AUTH_ENABLED==='true'&&!!(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL)&&!!(process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const settings=()=>({url:(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/$/,''),key:process.env.SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY});
class ApiError extends Error{constructor(status,message){super(message);this.status=status}}
const fail=(status,message)=>{throw new ApiError(status,message)};
const readCookie=(req,name)=>{for(const pair of (req.headers.cookie||'').split(';')){const [k,...v]=pair.trim().split('=');if(k===name){try{return decodeURIComponent(v.join('='))}catch{return ''}}}return ''};
const cookie=(name,value,age)=>name+'='+encodeURIComponent(value)+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
function setSession(res,t){res.setHeader('Set-Cookie',[cookie(ACCESS,t.access_token,Math.max(60,Math.min(Number(t.expires_in)||3600,3600))),cookie(REFRESH,t.refresh_token,60*60*24*30)])}
function clearSession(res){res.setHeader('Set-Cookie',[cookie(ACCESS,'',0),cookie(REFRESH,'',0)])}
async function sup(path,{method='GET',body,token}={}){
 const {url,key}=settings();const headers={apikey:key,'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;else if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
 let r;try{r=await fetch(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)})}catch{fail(503,'Serviço de autenticação temporariamente indisponível.')}
 let data;try{data=await r.json()}catch{data=null}
 if(!r.ok){const err=new ApiError(r.status>=500?503:r.status,'Não foi possível concluir a solicitação.');err.code=data?.code||data?.error_code||'';err.detail=data?.message||data?.msg||'';throw err}
 return data;
}
const auth=(path,body,token,method='POST')=>sup('/auth/v1/'+path,{method,body,token});
const rpc=(name,body,token)=>sup('/rest/v1/rpc/'+name,{method:'POST',body,token});
const cleanEmail=v=>typeof v==='string'?v.trim().toLowerCase():'';
const validEmail=v=>v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const validPassword=(v,n=8)=>typeof v==='string'&&v.length>=n&&v.length<=128;
function checkNewPassword(v){
 if(!validPassword(v)||[...v].length<8||!/\p{Lu}/u.test(v)||!/[0-9]/.test(v)||!/[\p{P}\p{S}]/u.test(v))
  fail(400,'Use pelo menos 8 caracteres, uma letra maiúscula, um número e um símbolo.');
}
const staff=role=>role==='owner'||role==='admin';
function origin(req){return 'https://'+req.headers.host}
async function roleFor(token){return rpc('studio_me',{},token)}
async function current(req,res){
 let token=readCookie(req,ACCESS);const refresh=readCookie(req,REFRESH);
 if(token){try{const profile=await roleFor(token);if(profile?.role)return {token,...profile}}catch(e){if(e.status!==401&&e.status!==403)throw e}}
 if(!refresh)return null;
 let refreshed;try{refreshed=await auth('token?grant_type=refresh_token',{refresh_token:refresh})}catch(e){if([400,401,403].includes(e.status)){clearSession(res);return null}throw e}
 const profile=await roleFor(refreshed.access_token);if(!profile?.role){clearSession(res);return null}setSession(res,refreshed);return {token:refreshed.access_token,...profile};
}
const publicSession=s=>s?{configured:true,role:s.role,name:s.name,email:s.email}:{configured:true,role:null};
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store, private');res.setHeader('Vary','Cookie');
 if(req.method!=='POST')return res.status(405).json({error:'Método inválido.'});
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return res.status(415).json({error:'Formato inválido.'});
 const incoming=req.headers.origin;if(!incoming||incoming!==origin(req)||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return res.status(403).json({error:'Origem inválida.'});
 try{
  let b=req.body;if(typeof b==='string'){try{b=JSON.parse(b)}catch{fail(400,'Solicitação inválida.')}}if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'Solicitação inválida.');
  const action=b.action;if(action==='session'&&!enabled())fail(503,'Acesso online indisponível.');
  if(!enabled())fail(503,'A autenticação do studio ainda não foi ativada.');
  if(action==='login'||action==='signup'||action==='recover'){
   const email=cleanEmail(b.email);if(!validEmail(email))fail(400,'Informe um e-mail válido.');
   if(action==='recover'){try{await auth('recover?redirect_to='+encodeURIComponent(origin(req)+'/entrar.html'),{email})}catch(e){if(e.status===429)fail(429,'Muitas solicitações. Aguarde e tente novamente.');if(e.status>=500)throw e}return res.status(200).json({ok:true})}
   if(action==='signup')checkNewPassword(b.password);
   else if(!validPassword(b.password,1))fail(400,'Informe sua senha.');
   if(action==='signup'){
    const name=String(b.name||'').trim(),phone=String(b.phone||'').trim();if(!name||name.length>100||phone.length>40)fail(400,'Revise seu nome e telefone.');
    try{await auth('signup?redirect_to='+encodeURIComponent(origin(req)+'/entrar.html'),{email,password:b.password,data:{name,phone}})}catch(e){if(e.status===429)fail(429,'Muitos cadastros. Tente novamente mais tarde.');if(e.status>=500)throw e;fail(400,'Não foi possível cadastrar. Confira os dados ou use uma senha mais forte.')}
    return res.status(200).json({ok:true});
   }
   let t;try{t=await auth('token?grant_type=password',{email,password:b.password})}catch(e){if(e.status===429)fail(429,'Muitas tentativas. Aguarde antes de tentar novamente.');if(e.status>=500)throw e;fail(401,'E-mail ou senha inválidos, ou e-mail ainda não confirmado.')}
   const profile=await roleFor(t.access_token);if(!profile?.role)fail(403,'Confirme seu e-mail antes de entrar.');setSession(res,t);return res.status(200).json(publicSession(profile));
  }
  if(action==='reset'){
   checkNewPassword(b.password);
   if(typeof b.token!=='string'||!b.token||b.token.length>8192)fail(400,'Link inválido ou senha muito curta.');
   try{await auth('user',{password:b.password},b.token,'PUT')}catch(e){if(e.status>=500)throw e;fail(400,'O link expirou ou a senha não atende aos requisitos.')}try{await auth('logout?scope=global',{},b.token)}catch{}clearSession(res);return res.status(200).json({ok:true})
  }
  if(action==='logout'){try{
    const session=await current(req,res);
    if(session)await auth('logout?scope=global',{},session.token);
   }finally{clearSession(res)}return res.status(200).json({ok:true})}
  const s=await current(req,res);if(action==='session')return res.status(200).json(publicSession(s));if(!s)fail(401,'Sua sessão expirou. Entre novamente.');
  let result;
  switch(action){
   case 'staff-load':if(!staff(s.role))fail(403,'Acesso restrito à equipe.');result=await rpc('studio_staff_load',{},s.token);break;
   case 'owner-restore':
   case 'staff-save':if(action==='owner-restore'&&s.role!=='owner')fail(403,'Somente o dono pode restaurar backups.');if(!staff(s.role))fail(403,'Acesso restrito à equipe.');if(!Number.isSafeInteger(b.revision)||JSON.stringify(b.data||{}).length>3000000)fail(400,'Dados inválidos.');try{checkBackup(b.data)}catch(e){fail(400,e.message)}result=await rpc(action==='owner-restore'?'studio_owner_restore':'studio_staff_save',{p_data:b.data,p_revision:b.revision},s.token);break;
   case 'staff-settings':if(!staff(s.role))fail(403,'Acesso restrito à equipe.');result=await rpc('studio_staff_settings',{p_days:b.days,p_open:b.open,p_close:b.close,p_enabled:b.enabled},s.token);break;
   case 'owner-list':if(s.role!=='owner')fail(403,'Somente o dono pode gerenciar acessos.');result=await rpc('studio_owner_list',{},s.token);break;
   case 'owner-admin':if(s.role!=='owner')fail(403,'Somente o dono pode gerenciar acessos.');if(!validEmail(cleanEmail(b.email))||typeof b.enabled!=='boolean')fail(400,'Informe um e-mail válido.');result=await rpc('studio_owner_admin',{p_email:cleanEmail(b.email),p_enabled:b.enabled},s.token);break;
   case 'customer':if(s.role!=='client')fail(403,'Acesso exclusivo de clientes.');result=await rpc('studio_customer',{},s.token);break;
   case 'slots':if(s.role!=='client')fail(403,'Acesso exclusivo de clientes.');result=await rpc('studio_slots',{p_service:b.serviceId,p_date:b.date},s.token);break;
   case 'book':if(s.role!=='client')fail(403,'Acesso exclusivo de clientes.');result=await rpc('studio_book',{p_service:b.serviceId,p_date:b.date,p_time:b.time},s.token);break;
   case 'cancel':if(s.role!=='client')fail(403,'Acesso exclusivo de clientes.');result=await rpc('studio_cancel',{p_id:b.id},s.token);break;
   default:fail(400,'Ação desconhecida.');
  }
  return res.status(200).json(result??{ok:true});
 }catch(e){
  let status=e.status||500,message=e instanceof ApiError?e.message:'Falha temporária. Tente novamente.';
  if(e.code==='40001'){status=409;message='A agenda mudou em outro dispositivo. Atualize e tente novamente.'}
  if(e.code==='P0001'&&['book','cancel','slots','staff-save','owner-restore','staff-settings','owner-admin'].includes(req.body?.action)){status=409;message=e.detail||'Não foi possível concluir.'}
  if(e.code==='42501'){status=403;message='Você não tem permissão para esta ação.'}
  if(status>=500)message='Serviço temporariamente indisponível. Tente novamente.';
  return res.status(status>=400&&status<=599?status:500).json({error:message});
 }
}
