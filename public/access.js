import {api,go} from './studio-api.js';
import {stopIntro} from './motion-login.js?v=experience2';

const $=s=>document.querySelector(s);
const cinema=$('#cinema'),panel=$('#auth-panel'),wrap=$('#access-form-wrap'),notice=$('#access-notice');
const replay=$('#replay-intro'),statusText=$('#connection-status'),localBack=$('#local-back'),landingLocal=$('#landing-local');
const roles={
 client:{label:'Área do cliente',title:'Seu próximo corte.',subtitle:'Entre para agendar e acompanhar seus horários.'},
 admin:{label:'Área administrativa',title:'Sua rotina, no controle.',subtitle:'Gerencie a agenda, os clientes e o caixa.'},
 owner:{label:'Dono / Developer',title:'Comando do studio.',subtitle:'Acesso à gestão do sistema e às permissões.'}
};
let mode='client',screen='login',configured=false,busy=false,recoveryToken='',connectionMessage='',exitTimer=0,lastTrigger=null;
function show(msg,error=false){notice.hidden=!msg;notice.textContent=msg||'';notice.classList.toggle('error',error)}
function heading(){
 const role=roles[mode];$('#profile-label').textContent=role.label;
 $('#auth-title').textContent=screen==='signup'?'Crie seu acesso.':screen==='recover'?'Recupere seu acesso.':screen==='reset'?'Uma nova senha.':role.title;
 $('#auth-subtitle').textContent=screen==='signup'?'Preencha seus dados para começar.':screen==='recover'?'Informe o e-mail da sua conta.':screen==='reset'?'Escolha sua nova senha.':role.subtitle;
}
function passwordField(fresh,reset){
 return `<div style="position:relative">
 <label for="jc-password">${reset?'Nova senha':'Senha'}</label>
 <div style="position:relative;margin-top:6px">
 <input id="jc-password" name="password" type="password" autocomplete="${fresh?'new-password':'current-password'}" required minlength="${fresh?8:1}" maxlength="128" placeholder="Digite sua senha" style="padding-right:84px" ${fresh?'aria-describedby="password-help"':''}>
 <button type="button" data-visibility aria-controls="jc-password" aria-label="Mostrar senha" style="position:absolute;right:4px;top:0;height:100%;padding:0 10px;background:transparent;border:0;color:#efcf91;cursor:pointer;font-size:13px;font-weight:600">Mostrar</button>
 </div>
 ${fresh?'<small id="password-help" style="display:block;color:#d5ddcd;margin-top:6px;line-height:1.4">Use pelo menos 8 caracteres, uma letra maiúscula, um número e um símbolo.</small>':''}</div>`;
}
function hidePassword(){
 const input=wrap.querySelector('#jc-password');
 if(input?.type==='text')wrap.querySelector('[data-visibility]').click();
}
wrap.addEventListener('pointerdown',e=>{if(e.target.closest('[data-visibility]'))e.preventDefault()});
wrap.addEventListener('click',e=>{
 const toggle=e.target.closest('[data-visibility]');
 if(!toggle)return;
 const input=wrap.querySelector('#jc-password');
 const show=input.type==='password';
 input.type=show?'text':'password';
 toggle.textContent=show?'Ocultar':'Mostrar';
 toggle.setAttribute('aria-label',toggle.textContent+' senha');
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)hidePassword()});
function form(){
 heading();
 const signup=screen==='signup',recover=screen==='recover',newPass=screen==='reset';
 wrap.innerHTML=`<form class="auth-form-cinema" id="auth-form">${signup?'<label>Nome completo<input name="name" autocomplete="name" required maxlength="100"></label><label>Telefone (opcional)<input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>':''}${!newPass?'<label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="seu@email.com"></label>':''}${recover?"":passwordField(signup||newPass,newPass)}<button type="submit" class="cinema-submit" ${configured?'':'disabled'}>${newPass?'Salvar nova senha':recover?'Enviar link de recuperação':signup?(mode==='client'?'Criar minha conta':'Criar meu acesso'):'Entrar'} <span aria-hidden="true">↗</span></button><div class="cinema-form-links">${screen==='login'?(mode==='client'?'<button type="button" data-screen="signup">Criar conta de cliente</button>':'<button type="button" data-screen="signup">Primeiro acesso</button>')+'<button type="button" data-screen="recover">Esqueci a senha</button>':'<button type="button" data-screen="login">Voltar ao login</button>'}</div>${mode!=='client'&&screen==='login'?'<p class="cinema-permissions">As permissões são definidas pelo sistema, não pelo perfil escolhido.</p>':''}</form>`;
}
function chooseRole(role,next='login',trigger=null){
 if(busy||!roles[role])return;
 clearTimeout(exitTimer);mode=role;screen=next;lastTrigger=trigger||document.activeElement;
 if(next!=='reset')recoveryToken='';
 stopIntro();cinema.dataset.scene='auth';replay.hidden=true;
 panel.classList.remove('exiting');panel.hidden=false;panel.inert=false;
 form();show(connectionMessage,Boolean(connectionMessage));
 if(!panel.open)panel.showModal();
 document.body.classList.add('modal-open');
 const title=$('#auth-title');title.tabIndex=-1;title.focus({preventScroll:true});
}
function finishClose(){
 if(panel.open)panel.close();
 panel.hidden=true;panel.classList.remove('exiting');
 cinema.dataset.scene='landing';document.body.classList.remove('modal-open');stopIntro();
 if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});
}
function home(){
 if(busy||!panel.open)return;
 hidePassword();clearTimeout(exitTimer);recoveryToken='';screen='login';
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishClose();return}
 panel.classList.add('exiting');
 exitTimer=setTimeout(finishClose,310);
}
function route(data){
 if(['owner','admin','client'].includes(data.role)){
  try{sessionStorage.setItem('jc-arrival',String(Date.now()))}catch{}
 }
 if(data.role==='owner'||data.role==='admin')go('/');
 else if(data.role==='client')go('/cliente.html');
 else show('Sua conta ainda não está autorizada.',true);
}
cinema.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)chooseRole(b.dataset.mode,'login',b)});
$('#back-roles').addEventListener('click',home);
panel.addEventListener('cancel',e=>{e.preventDefault();home()});
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)home()}});
wrap.addEventListener('click',e=>{
 const b=e.target.closest('[data-screen]');if(!b||busy)return;
 screen=b.dataset.screen;recoveryToken='';form();show(connectionMessage,Boolean(connectionMessage));
});
wrap.addEventListener('submit',async e=>{
 e.preventDefault();if(busy||!configured)return;
 const f=e.target;if(!f.reportValidity())return;
 hidePassword();busy=true;const b=f.querySelector('button[type=submit]'),original=b.innerHTML;
 const fields=Object.fromEntries(new FormData(f));b.disabled=true;b.textContent='Aguarde…';f.setAttribute('aria-busy','true');show('');
 try{
  const action=screen==='signup'?'signup':screen==='recover'?'recover':screen==='reset'?'reset':'login';
  const data=await api(action,{...fields,token:screen==='reset'?recoveryToken:undefined});
  if(action==='login')route(data);
  else if(action==='signup'){screen='login';form();show('Conta solicitada. Confira seu e-mail para confirmar o cadastro e entre com a senha.')}
  else if(action==='recover'){screen='login';form();show('Se o e-mail estiver cadastrado, você receberá um link.')}
  else{recoveryToken='';screen='login';form();show('Senha alterada. Entre novamente.')}
 }catch(err){show(err.message,true)}
 finally{busy=false;if(b.isConnected){b.disabled=!configured;b.innerHTML=original;f.removeAttribute('aria-busy')}}
});
const fragment=new URLSearchParams(location.hash.slice(1));
const recovering=fragment.get('type')==='recovery'&&fragment.get('access_token');
if(recovering){recoveryToken=fragment.get('access_token');chooseRole('client','reset')}
else if(fragment.get('type')==='signup')chooseRole('client');
if(fragment.has('type'))history.replaceState(null,'',location.pathname+location.search);
function updateConnection(){
 statusText.textContent=configured?'Acesso online':'Acesso online ainda não ativado';
 landingLocal.hidden=localBack.hidden=configured;
 if(!panel.hidden){const submit=wrap.querySelector('button[type=submit]');if(submit)submit.disabled=!configured||busy;show(connectionMessage,Boolean(connectionMessage))}
}
try{
 const status=await api('session');configured=status.configured===true;
 connectionMessage=configured?'':'O login será liberado quando o banco de dados estiver conectado.';
 if(configured&&status.role&&!recoveryToken)route(status);
 else{updateConnection();if(configured&&fragment.get('type')==='signup')show('E-mail confirmado. Entre com sua conta.')}
}catch{
 connectionMessage='Não foi possível verificar a conexão. Recarregue para tentar novamente.';
 updateConnection();statusText.textContent='Conexão indisponível';
}
