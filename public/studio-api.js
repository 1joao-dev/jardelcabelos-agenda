export async function api(action,values={}){
 const response=await fetch('/api/studio',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...values}),cache:'no-store'});
 if(!response.ok){let body;try{body=await response.json()}catch{}const e=Error(body?.error||'Não foi possível conectar ao studio. Tente novamente.');e.status=response.status;throw e}
 return response.json();
}
export const go=(path)=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches){location.assign(path);return}document.querySelector('main')?.classList.add('access-exit');setTimeout(()=>location.assign(path),360)};
