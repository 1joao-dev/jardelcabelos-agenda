import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/studio.js';
function response(){return{headers:{},code:0,payload:null,setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(p){this.payload=p;return this}}}
const request=(body,extra={})=>({method:'POST',headers:{host:'jardelcabelos-agenda.vercel.app',origin:'https://jardelcabelos-agenda.vercel.app',...extra},body});
test('status preserves the existing local app until activation',async()=>{
 delete process.env.STUDIO_AUTH_ENABLED;const r=response();await handler(request({action:'session'}),r);assert.deepEqual(r.payload,{configured:false,role:null});
 const s=response();await handler(request({action:'login',email:'x@y.com',password:'password123'}),s);assert.equal(s.code,503);
});
test('cross-origin mutations are denied before authentication',async()=>{
 const r=response();await handler(request({action:'logout'},{origin:'https://evil.example'}),r);assert.equal(r.code,403);
});
test('authentication uses backend role, not the selected role; secrets only in secure cookies',async()=>{
 process.env.STUDIO_AUTH_ENABLED='true';process.env.SUPABASE_URL='https://test.supabase.co';process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_test';
 const original=globalThis.fetch;globalThis.fetch=async(url,opts)=>{
  if(url.includes('/auth/v1/token'))return Response.json({access_token:'access-secret',refresh_token:'refresh-secret',expires_in:3600});
  if(url.includes('/studio_me'))return Response.json({role:'client',name:'Teste',email:'cliente@example.com'});
  throw Error('Unexpected URL');
 };
 try{
  const r=response();await handler(request({action:'login',email:'cliente@example.com',password:'password123',role:'owner'}),r);
  assert.equal(r.code,200);assert.equal(r.payload.role,'client');assert.equal(JSON.stringify(r.payload).includes('secret'),false);assert.ok(r.headers['Set-Cookie'].every(v=>v.includes('HttpOnly')&&v.includes('Secure')&&v.includes('SameSite=Lax')));
  const denied=response();await handler(request({action:'staff-load'},{cookie:'__Host-jc_access=access-secret'}),denied);assert.equal(denied.code,403);
  const owner=response();await handler(request({action:'owner-admin',email:'evil@example.com',enabled:true},{cookie:'__Host-jc_access=access-secret'}),owner);assert.equal(owner.code,403);
 }finally{globalThis.fetch=original;delete process.env.STUDIO_AUTH_ENABLED;delete process.env.SUPABASE_URL;delete process.env.SUPABASE_PUBLISHABLE_KEY}
});
