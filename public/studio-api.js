const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('jc-session'):null;
let protectedPage=false;
function lock(){
 if(!protectedPage)return;
 document.documentElement.style.visibility='hidden';
 location.replace('/entrar.html');
}
if(channel)channel.onmessage=lock;
window.addEventListener('pagehide',()=>{if(protectedPage)document.documentElement.style.visibility='hidden'});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
export async function api(action,values={}){
 const response=await fetch('/api/studio',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...values}),cache:'no-store'});
 if(!response.ok){
 if(response.status===401||response.status===403)lock();
 if(action==='logout'){channel?.postMessage('logout');lock()}
 let body;try{body=await response.json()}catch{}const e=Error(body?.error||'Não foi possível conectar ao studio. Tente novamente.');e.status=response.status;throw e}
 const data=await response.json();
 if(action==='session'&&data.role&&!location.pathname.endsWith('/entrar.html'))protectedPage=true;
 if(['login','logout','reset'].includes(action))channel?.postMessage('changed');
 if(action==='logout')lock();
 return data;
}
export const go=(path)=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches){location.assign(path);return}document.querySelector('main')?.classList.add('access-exit');setTimeout(()=>location.assign(path),360)};
