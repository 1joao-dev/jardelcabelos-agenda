import {api,go} from './studio-api.js';
import {stopIntro} from './motion-login.js?v=cinema1';

const $=s=>document.querySelector(s);
const cinema=$('#cinema'),entry=$('#entry'),panel=$('#auth-panel'),wrap=$('#access-form-wrap'),notice=$('#access-notice');
const replay=$('#replay-intro'),statusText=$('#connection-status'),localBack=$('#local-back'),landingLocal=$('#landing-local');
const roles={
 client:{label:'Área do cliente',title:'Seu próximo corte.',subtitle:'Entre para agendar e acompanhar seus horários.'},
 admin:{label:'Área administrativa',title:'Sua rotina, no controle.',subtitle:'Gerencie a agenda, os clientes e o caixa.'},
 owner:{label:'Dono / Developer',title:'Comando do studio.',subtitle:'Acesso à gestão do sistema e às permissões.'}
};
let mode='client',screen='login',configured=false,busy=false,recoveryToken='',connectionMessage='',exitTimer=0;
function show(msg,error=false){notice.hidden=!msg;notice.textContent=msg||'';notice.classList.toggle('error',error)}
function heading(){
 const role=roles[mode];$('#profile-label').textContent=role.label;
 $('#auth-title').textContent=screen==='signup'?'Crie seu acesso.':screen==='recover'?'Recupere seu acesso.':screen==='reset'?'Uma nova senha.':role.title;
 $('#auth-subtitle').textContent=screen==='signup'?'Preencha seus dados para começar.':screen==='recover'?'Informe o e-mail da sua conta.':screen==='reset'?'Digite uma nova senha com pelo menos 8 caracteres.':role.subtitle;
}
function form(){
 heading();
 const signup=screen==='signup',recover=screen==='recover',newPass=screen==='reset';
 wrap.innerHTML=`<form class="auth-form-cinema" id="auth-form">${signup?'<label>Nome completo<input name="name" autocomplete="name" required maxlength="100"></label><label>Telefone (opcional)<input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>':''}${!newPass?'<label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="254" placeholder="seu@email.com"></label>':''}${!recover?'<label>'+(newPass?'Nova senha':'Senha')+'<input name="password" type="password" autocomplete="'+(signup||newPass?'new-password':'current-password')+'" required minlength="'+(signup||newPass?'8':'1')+'" maxlength="128" placeholder="Digite sua senha"></label>':''}<button type="submit" class="cinema-submit" ${configured?'':'disabled'}>${newPass?'Salvar nova senha':recover?'Enviar link de recuperação':signup?(mode==='client'?'Criar minha conta':'Criar meu acesso'):'Entrar'} <span aria-hidden="true">↗</span></button><div class="cinema-form-links">${screen==='login'?(mode==='client'?'<button type="button" data-screen="signup">Criar conta de cliente</button>':'<button type="button" data-screen="signup">Primeiro acesso</button>')+'<button type="button" data-screen="recover">Esqueci a senha</button>':'<button type="button" data-screen="login">Voltar ao login</button>'}</div>${mode!=='client'&&screen==='login'?'<p class="cinema-permissions">As permissões são definidas pelo sistema, não pelo perfil escolhido.</p>':''}</form>`;
}
function chooseRole(role,next='login'){
 if(busy||!roles[role])return;
 clearTimeout(exitTimer);mode=role;screen=next;
 if(next!=='reset')recoveryToken='';
 stopIntro();cinema.dataset.scene='auth';replay.hidden=true;
 panel.classList.remove('exiting');panel.hidden=false;panel.inert=false;
 entry.inert=true;
 form();show(connectionMessage,Boolean(connectionMessage));
 const title=$('#auth-title');title.tabIndex=-1;title.focus({preventScroll:true});
}
function home(){
 if(busy||cinema.dataset.scene==='landing')return;
 clearTimeout(exitTimer);recoveryToken='';screen='login';
 panel.classList.add('exiting');panel.inert=true;entry.inert=false;
 cinema.dataset.scene='landing';replay.hidden=false;
 entry.querySelector('[data-mode="'+mode+'"]').focus({preventScroll:true});
 exitTimer=setTimeout(()=>{panel.hidden=true;panel.classList.remove('exiting')},330);
}
function route(data){
 if(data.role==='owner'||data.role==='admin')go('/');
 else if(data.role==='client')go('/cliente.html');
 else show('Sua conta ainda não está autorizada.',true);
}
entry.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)chooseRole(b.dataset.mode)});
$('#back-roles').addEventListener('click',home);
$('[data-home]').addEventListener('click',home);
wrap.addEventListener('click',e=>{
 const b=e.target.closest('[data-screen]');if(!b||busy)return;
 screen=b.dataset.screen;recoveryToken='';form();show(connectionMessage,Boolean(connectionMessage));
});
wrap.addEventListener('submit',async e=>{
 e.preventDefault();if(busy||!configured)return;
 const f=e.target;if(!f.reportValidity())return;
 busy=true;const b=f.querySelector('button[type=submit]'),original=b.innerHTML;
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
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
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
