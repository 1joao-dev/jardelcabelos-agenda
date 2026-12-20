import {api,go} from './studio-api.js';
import {mountSculpture} from './sculpture.js?v=studio2';
import {STORE,STATUSES,PAYMENTS,isPaid,awaitsPayment,canReceive,recordPayment,checkManualReceipt,seed,uid,money,dateKey,fromDate,shiftDate,isDate,shortDate,longDate,timeEnd,asCents,checkAppointment,checkBackup,totals,periodRange,makeDemo} from './core.js?v=caixa3';

const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15h2m4 0h2m-8 3h2"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="7" r="4"/>',
 wallet:'<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H3m14 6h1"/><path d="M17 11h5v6h-5a3 3 0 1 1 0-6Z"/>',
 scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.1 8.1 21 21M8.1 15.9 21 3m-7 9 7-7"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.1a2 2 0 0 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3 14H3a2 2 0 0 1 0-4h.1A1.7 1.7 0 0 0 4.6 9 1.7 1.7 0 0 0 4.3 7.1l-.1-.1A2 2 0 0 1 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6 1.7 1.7 0 0 0 10 3V3a2 2 0 0 1 4 0v.1A1.7 1.7 0 0 0 15 4.6a1.7 1.7 0 0 0 1.9-.3l.1-.1A2 2 0 0 1 19.8 7l-.1.1A1.7 1.7 0 0 0 19.4 9 1.7 1.7 0 0 0 21 10h.1a2 2 0 0 1 0 4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
 sparkles:'<path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Zm7 12 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 edit:'<path d="m15 5 4 4M5 19l4-.9L20 7a2.8 2.8 0 0 0-4-4L5 14z"/>',
 trash:'<path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
 upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
 chart:'<path d="M3 3v18h18M7 15l4-4 4 3 6-7"/>',
 card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
 shield:'<path d="m12 3 9 4v5c0 5-5 8-9 10-4-2-9-5-9-10V7l9-4z"/><path d="m8 12 3 3 5-5"/>',
 phone:'<path d="m6 3 3 5-2 2a15 15 0 0 0 7 7l2-2 5 3-1 3C10 22 2 14 3 4Z"/>',
 };
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||'')+'</svg>';
const btn=(label,action,ico='plus',classes='primary',attrs='')=>'<button type="button" class="'+classes+'" data-action="'+action+'" '+attrs+'>'+icon(ico)+'<span>'+label+'</span></button>';
const icbtn=(label,action,ico,attrs='')=>'<button type="button" class="icon-button" data-action="'+action+'" aria-label="'+label+'" title="'+label+'" '+attrs+'>'+icon(ico)+'</button>';
const navs=[['home','Visão geral','home'],['agenda','Agenda','calendar'],['clients','Clientes','users'],['finance','Financeiro','wallet'],['services','Serviços','scissors']];
let storageError=false, initialWarning='',cloud=null,revision=0,cloudHours=null,saving=false;
let realDb=seed();
try{const saved=localStorage.getItem(STORE);if(saved)realDb=checkBackup(JSON.parse(saved));}catch(e){storageError=true;initialWarning='Não foi possível ler os dados locais. Não sobrescreva os dados existentes: restaure um backup em Configurações.';}
const localDb=realDb;
let db=realDb,demo=false,view='home',selected=dateKey(),period='day',statusFilter='all',query='',toastTimer,modalFocus=null;
const getClient=id=>db.clients.find(c=>c.id===id);
const receiptName=a=>a.kind==='manual'?(a.clientName||'Cliente avulso'):(getClient(a.clientId)?.name||'Cliente');
async function save(next,{restore=false}={}){
 if(demo){db=next;return true;}
 if(cloud){
  if(saving){toast('Aguarde a conclusão da operação.',true);return false}
  saving=true;
  try{const result=await api('staff-save',{data:next,revision});revision=result.revision;db=realDb=next;return true}
  catch(e){toast(e.message,true);if(e.status===409){try{await loadCloud();close();render()}catch{}}if(e.status===401||e.status===403)go('/entrar.html');return false}
  finally{saving=false}
 }

 if(storageError&&!restore){toast('Armazenamento indisponível. Restaure um backup ou revise as permissões.',true);return false}
 try{localStorage.setItem(STORE,JSON.stringify(next));db=realDb=next;storageError=false;return true}catch(e){toast('Não foi possível salvar neste navegador. Libere espaço e tente novamente.',true);return false}
}
function toast(message,error=false){const el=$('#toast');el.innerHTML=icon(error?'x':'check')+'<span>'+esc(message)+'</span>';el.classList.toggle('error',error);el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4200)}
function renderNav(){const html=navs.map(([v,label,i])=>'<button class="nav-btn '+(v===view?'active':'')+'" data-action="navigate" data-view="'+v+'" '+(v===view?'aria-current="page"':'')+'>'+icon(i)+'<span>'+label+'</span></button>').join('');$('#nav').innerHTML=html;$('#mobile-nav').innerHTML=html;$('#crumb').textContent=navs.find(n=>n[0]===view)[1];$('#today-label').textContent=fromDate(dateKey()).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'short'});$('#demo-banner').hidden=!demo;document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))}
function title(name,description,action=''){return '<div class="page-heading"><div><h1>'+name+'</h1><p>'+description+'</p></div>'+action+'</div>'}
function empty(ico,h,desc,action=''){return '<div class="empty">'+icon(ico)+'<h3>'+h+'</h3><p>'+desc+'</p>'+action+'</div>'}
function metric(label,value,detail,ico,theme=''){return '<div class="metric '+theme+'"><div class="metric-head"><span>'+label+'</span><span class="metric-icon">'+icon(ico)+'</span></div><strong class="metric-number">'+value+'</strong><span class="metric-detail">'+detail+'</span></div>'}
function statusBadge(s){return '<span class="status '+esc(s)+'"><span class="status-dot"></span>'+esc(STATUSES[s]||s)+'</span>'}
function dateControls(){return '<div class="date-actions">'+icbtn('Dia anterior','prev','left')+'<label class="date-picker">'+icon('calendar')+'<input type="date" id="selected-date" aria-label="Selecionar dia" value="'+selected+'"></label>'+icbtn('Próximo dia','next','right')+'<button class="ghost small" data-action="today">Hoje</button></div>'}
function weekStrip(){let day=fromDate(selected).getDay(),start=shiftDate(selected,-((day+6)%7));return '<div class="week-strip">'+Array.from({length:7},(_,i)=>{let s=shiftDate(start,i),a=db.appointments.filter(x=>x.date===s&&x.status!=='cancelled').length;return '<button class="day-tile '+(s===selected?'chosen':'')+(s===dateKey()?' is-today':'')+'" data-action="day" data-date="'+s+'" aria-label="'+longDate(s)+'">'+fromDate(s).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')+'<strong>'+fromDate(s).getDate()+'</strong><span class="day-indicator '+(a?'filled':'')+'">'+(a?a+' horário'+(a===1?'':'s'):'Livre')+'</span></button>'}).join('')+'</div>'}
function apptRows(list){if(!list.length)return empty('calendar','Nenhum atendimento por aqui','Adicione um horário para começar sua agenda.',btn('Novo agendamento','new-appt','plus','primary small'));
 return '<div class="appointment-list">'+list.map(a=>{const c=getClient(a.clientId);return '<article class="appointment '+a.status+'"><div class="time-slot"><strong>'+esc(a.time)+'</strong><span>'+timeEnd(a.time,a.duration)+'</span></div><div class="avatar">'+esc((c?.name||'?').split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())+'</div><div class="appointment-main"><strong>'+esc(c?.name||'Cliente')+'</strong><span>'+esc(a.service)+' · '+a.duration+' min</span></div><div class="appointment-value"><strong>'+money(a.cents)+'</strong>'+statusBadge(a.status)+(awaitsPayment(a)?'<span class="status scheduled">Pagamento pendente</span>':isPaid(a)?'<span class="status completed">Recebido</span>':'')+'</div><div class="appointment-actions">'+(a.status==='scheduled'?icbtn('Concluir atendimento','complete','check','data-id="'+a.id+'"'):'')+(awaitsPayment(a)&&canReceive(a)?icbtn('Registrar pagamento','receive','wallet','data-id="'+a.id+'"'):'')+icbtn('Editar atendimento','edit-appt','edit','data-id="'+a.id+'"')+'</div></article>'}).join('')+'</div>'}
function chart(dates){const values=dates.map(d=>totals(db,d).revenue),max=Math.max(100,...values);return '<div class="chart" role="img" aria-label="Faturamento por dia: '+dates.map((d,i)=>shortDate(d)+' '+money(values[i])).join(', ')+'">'+dates.map((d,i)=>'<div class="chart-col"><div class="bar-track"><div class="chart-bar '+(d===selected?'highlight':'')+'" style="--bar:'+Math.max(3,values[i]/max*100)+'%" title="'+money(values[i])+'"></div></div><span>'+fromDate(d).toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')+'</span><small>'+shortDate(d)+'</small></div>').join('')+'</div>'}
function dashboard(){
 const today=dateKey(),t=totals(db,today),list=db.appointments.filter(a=>a.date===today).sort((a,b)=>a.time.localeCompare(b.time)),pending=list.filter(a=>a.status==='scheduled'),next=pending.find(a=>a.time>=new Date().toTimeString().slice(0,5))||pending[0],week=totals(db,shiftDate(today,-6),today);
 const hour=new Date().getHours(),greeting=hour<12?'Bom dia':hour<18?'Boa tarde':'Boa noite';
 const day=fromDate(today).getDate(),month=fromDate(today).toLocaleDateString('pt-BR',{month:'long'}),weekday=fromDate(today).toLocaleDateString('pt-BR',{weekday:'long'});
 const progress=t.total?t.completed/t.total:0, nextClient=next?getClient(next.clientId):null;
 return `<section class="studio-heading"><div><p class="greeting">${greeting}, Jardel.</p><h1>Seu dia<span>.</span></h1></div><div class="studio-date"><div class="date-disc"><span>${day}</span></div><div><strong>${weekday}</strong><small>${month} de ${fromDate(today).getFullYear()}</small></div></div></section>
 <section class="studio-stage">
  <div class="stage-copy"><div class="stage-label"><i></i> Caixa de hoje</div><div class="stage-total" data-cents="${t.revenue}">${money(t.revenue)}</div><p class="stage-note">Recebido em ${t.receipts.length} pagamento${t.receipts.length===1?'':'s'}</p><div class="stage-balances"><div><span>Saldo do dia</span><strong>${money(t.net)}</strong></div><div><span>A receber</span><strong>${money(t.forecast)}</strong></div></div><button class="stage-link" data-action="navigate" data-view="finance">Abrir financeiro ${icon('right')}</button></div>
  <div class="stage-art" aria-hidden="true"><div class="art-glow"></div><div class="art-rings"></div><div class="art-word">JC</div><div class="art-fallback"><img alt="" src="assets/jc-hero.webp"></div><canvas id="sculpture"></canvas><div class="art-floor"></div></div>
  <div class="stage-action"><span class="stage-status">${t.scheduled} aguardando</span><strong>${t.total.toString().padStart(2,'0')}</strong><span>atendimentos hoje</span>${btn('Novo agendamento','new-today','plus','stage-add')}</div>
 </section>
 <section class="studio-work"><div class="day-board"><div class="board-head"><div><h2>Agenda de hoje</h2><span>${t.completed} de ${t.total} concluídos</span></div><button class="text-button" data-action="navigate" data-view="agenda">Ver agenda ${icon('right')}</button></div><div class="day-progress"><div style="--progress:${progress*100}%"></div></div>${apptRows(list)}</div>
  <aside class="studio-rail"><section class="next-ticket"><div class="ticket-header"><span>Próximo atendimento</span>${icon('clock')}</div>${next?`<div class="ticket-time">${esc(next.time)}<small>${next.duration} min</small></div><h3>${esc(nextClient?.name||'Cliente')}</h3><p>${esc(next.service)} · ${money(next.cents)}</p>${btn('Abrir atendimento','edit-appt','right','ticket-button','data-id="'+next.id+'"')}`:`<div class="ticket-time">—<small>sem horários</small></div><h3>Agenda livre</h3>${btn('Agendar cliente','new-today','plus','ticket-button')}`}</section>
  <section class="week-overview"><div class="board-head"><div><h2>Últimos 7 dias</h2><strong>${money(week.revenue)}</strong></div>${icon('chart')}</div>${chart(Array.from({length:7},(_,i)=>shiftDate(today,i-6)))}</section></aside></section>`;
}
function agenda(){let list=db.appointments.filter(a=>a.date===selected&&(statusFilter==='all'||a.status===statusFilter)).sort((a,b)=>a.time.localeCompare(b.time));const t=totals(db,selected);return title('Agenda','Organize seus atendimentos por dia.',btn('Novo agendamento','new-appt'))+'<div class="agenda-composition"><section class="panel calendar-panel"><div class="section-head"><div><h2>'+longDate(selected)+'</h2><p>'+t.total+' atendimento(s) · '+money(t.forecast)+' previstos</p></div>'+dateControls()+'</div>'+weekStrip()+'</section><section class="panel schedule-panel"><div class="section-head"><h2>Horários</h2><div class="filters">'+[['all','Todos'],['scheduled','Agendados'],['completed','Concluídos'],['cancelled','Cancelados']].map(([s,l])=>'<button class="filter '+(s===statusFilter?'selected':'')+'" data-action="filter" data-filter="'+s+'">'+l+'</button>').join('')+'</div></div>'+apptRows(list)+'</section></div>'}
function clientsView(){const list=db.clients.filter(c=>[c.name,c.phone].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name));return title('Clientes','Cadastre e acompanhe seus clientes.',btn('Novo cliente','new-client'))+'<section class="panel"><div class="section-head"><h2>'+db.clients.length+' cliente(s)</h2><label class="search">'+icon('search')+'<input id="client-search" placeholder="Buscar por nome ou telefone" value="'+esc(query)+'" aria-label="Buscar clientes"></label></div>'+(list.length?'<div class="client-grid">'+list.map(c=>{const visits=db.appointments.filter(a=>a.clientId===c.id&&a.status==='completed');return '<article class="client-card"><div class="avatar big">'+esc(c.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())+'</div><div class="client-info"><h3>'+esc(c.name)+'</h3><p>'+(c.phone?esc(c.phone):'Sem telefone')+'</p><small>'+visits.length+' visita(s) · '+money(visits.filter(isPaid).reduce((s,a)=>s+a.cents,0))+' recebido(s)</small></div><div class="client-actions">'+icbtn('Editar cliente','edit-client','edit','data-id="'+c.id+'"')+icbtn('Agendar cliente','client-appt','calendar','data-id="'+c.id+'"')+'</div></article>'}).join('')+'</div>':empty('users',query?'Nenhum cliente encontrado':'Sua lista de clientes começa aqui',query?'Tente outra busca.':'Cadastre um nome e telefone para facilitar os próximos agendamentos.',query?'':btn('Cadastrar cliente','new-client','plus','primary small')))+'</section>'}
function financeStatement(t,receipts,expenses){
 const scale=Math.max(t.revenue,t.expenses,100);
 return `<section class="cash-statement"><div class="cash-total"><span>Saldo do período</span><strong>${money(t.net)}</strong><small>Após despesas registradas</small></div><div class="cash-waterfall"><div class="cash-flow"><div><span>Recebimentos · ${receipts.length}</span><strong>${money(t.revenue)}</strong></div><div class="cash-track"><i style="--flow:${t.revenue/scale*100}%"></i></div></div><div class="cash-flow outflow"><div><span>Despesas · ${expenses.length}</span><strong>${money(t.expenses)}</strong></div><div class="cash-track"><i style="--flow:${t.expenses/scale*100}%"></i></div></div></div><div class="cash-forecast"><span>A receber (previsto)</span><strong>${money(t.forecast)}</strong><small>${t.scheduled} agendado(s) · ${t.pending} concluído(s) sem receber</small></div></section>`;
}
function pendingReceipts(){
 const pending=db.appointments.filter(a=>canReceive(a)).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 const due=pending.filter(awaitsPayment).reduce((n,a)=>n+a.cents,0);
 return '<section class="panel manual-receipts"><div class="section-head"><div><h2>Agendamentos a receber</h2><p>Receba no local e confirme aqui. '+money(due)+' de atendimentos concluídos a receber.</p></div></div>'+
 (pending.length?'<div class="ledger">'+pending.map(a=>'<div class="ledger-row manual-receipt-row"><div class="ledger-icon">'+icon('wallet')+'</div><div><strong>'+esc(getClient(a.clientId)?.name||'Cliente')+'</strong><span>'+esc(a.service)+' · '+shortDate(a.date)+' às '+esc(a.time)+' · '+(awaitsPayment(a)?'Pagamento pendente':'Agendado — confirme após o serviço')+'</span></div><div class="manual-receipt-action"><strong>'+money(a.cents)+'</strong>'+btn('Registrar pagamento','receive','check','primary small','data-id="'+esc(a.id)+'"')+'</div></div>').join('')+'</div>':empty('wallet','Nenhum pagamento pendente','Para um cliente sem reserva, use Registrar pagamento no topo.'))+'</section>';
}
function finance(){const [s,e]=periodRange(selected,period),t=totals(db,s,e),payments=PAYMENTS.map(p=>({name:p,cents:t.receipts.filter(a=>a.payment===p).reduce((n,a)=>n+a.cents,0)})).filter(p=>p.cents>0),expenses=db.expenses.filter(x=>x.date>=s&&x.date<=e).sort((a,b)=>b.date.localeCompare(a.date)),receipts=t.receipts.sort((a,b)=>b.paidDate.localeCompare(a.paidDate)||b.time.localeCompare(a.time));return title('Financeiro','Controle os recebimentos presenciais e as despesas.','<div class="finance-heading-actions">'+btn('Registrar pagamento','new-payment','plus','primary')+btn('Registrar despesa','new-expense','plus','secondary')+'</div>')+'<section class="panel finance-controls"><div class="section-head"><div><h2>'+shortDate(s)+(s!==e?' a '+shortDate(e):'')+'</h2><p>Receitas por data de pagamento</p></div>'+dateControls()+'</div><div class="filters">'+[['day','Dia'],['week','Semana'],['month','Mês']].map(([p,l])=>'<button class="filter '+(period===p?'selected':'')+'" data-action="period" data-period="'+p+'">'+l+'</button>').join('')+'</div></section>' +financeStatement(t,receipts,expenses)+pendingReceipts()+'<div class="dashboard-grid"><section class="panel"><div class="section-head"><h2>Pagamentos recebidos</h2>'+btn('Exportar CSV','csv','download','ghost small')+'</div>'+(receipts.length?'<div class="ledger">'+receipts.map(a=>'<div class="ledger-row"><div class="ledger-icon">'+icon('check')+'</div><div><strong>'+esc(receiptName(a))+'</strong><span>'+esc(a.service)+' · '+esc(a.payment)+' · '+shortDate(a.paidDate)+(a.kind==='manual'?' · Avulso':'')+'</span></div><strong class="positive">'+money(a.cents)+'</strong>'+(a.kind==='manual'?icbtn('Editar pagamento','edit-manual-payment','edit','data-id="'+esc(a.id)+'"'):'')+'</div>').join('')+'</div>':empty('wallet','Nenhum recebimento','Clique em Registrar pagamento para lançar o primeiro recebimento.'))+'</section><section class="panel"><div class="section-head"><h2>Formas de pagamento</h2></div>'+(payments.length?payments.map(p=>'<div class="payment-row"><div><span>'+p.name+'</span><strong>'+money(p.cents)+'</strong></div><div class="progress"><div style="width:'+p.cents/t.revenue*100+'%"></div></div></div>').join(''):empty('card','Sem pagamentos','O resumo aparece quando você recebe o primeiro pagamento.'))+'</section></div><section class="panel"><div class="section-head"><h2>Despesas registradas</h2>'+btn('Nova despesa','new-expense','plus','ghost small')+'</div>'+(expenses.length?'<div class="ledger">'+expenses.map(x=>'<div class="ledger-row"><div class="ledger-icon expense">'+icon('card')+'</div><div><strong>'+esc(x.name)+'</strong><span>'+shortDate(x.date)+'</span></div><strong class="negative">− '+money(x.cents)+'</strong>'+icbtn('Editar despesa','edit-expense','edit','data-id="'+x.id+'"')+'</div>').join('')+'</div>':empty('card','Nenhuma despesa','Registre seus gastos para acompanhar o saldo real após as despesas informadas.'))+'</section>'}
function servicesView(){return title('Serviços','Personalize os cortes, o tempo e os valores.',btn('Novo serviço','new-service'))+'<section class="service-grid">'+db.services.map(s=>'<article class="panel service-card"><span class="service-icon">'+icon('scissors')+'</span><h2>'+esc(s.name)+'</h2><p>'+s.duration+' minutos</p><strong>'+(s.cents===null?'Defina o preço':money(s.cents))+'</strong>'+btn('Editar','edit-service','edit','secondary small','data-id="'+s.id+'"')+'</article>').join('')+'</section>'}
let disposeScene=()=>{},lastView='',lastMoney=null,activeTransition=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function render(){
 renderNav();
 const main=$('#main'),changed=lastView!==view;
 disposeScene();disposeScene=()=>{};
 main.dataset.view=view;
 main.innerHTML=({home:dashboard,agenda,clients:clientsView,finance,services:servicesView})[view]();
 if(!reduced.matches&&!activeTransition){
  const nodes=[...main.children];
  nodes.forEach((node,i)=>node.animate([{opacity:0,transform:'translateY('+ (changed?22:7) +'px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:changed?550:240,delay:changed?Math.min(i*75,220):0,easing:'cubic-bezier(.18,.84,.28,1)',fill:'backwards'}));
 }
 if(view==='home'){
  disposeScene=mountSculpture($('#sculpture'));
  const el=$('.stage-total'),target=Number(el.dataset.cents);
  if(!reduced.matches&&target!==lastMoney){const start=performance.now(),from=lastMoney??0;let raf=0;const original=disposeScene;disposeScene=()=>{cancelAnimationFrame(raf);original()};const step=now=>{let p=Math.min(1,(now-start)/800);el.textContent=money(Math.round(from+(target-from)*(1-(1-p)**3)));if(p<1)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)}
  lastMoney=target;
 }
 lastView=view;
}
function navigateTo(next){
 if(next===view)return;
 if(activeTransition)activeTransition.skipTransition();
 const change=()=>{view=next;query='';if(view==='agenda'||view==='finance')selected=dateKey();render();window.scrollTo({top:0,behavior:'instant'})};
 if(document.startViewTransition&&!reduced.matches){
  const current=document.startViewTransition(change);activeTransition=current;
  current.finished.catch(()=>{}).finally(()=>{if(activeTransition===current)activeTransition=null});
  current.ready.catch(()=>{});
 }else change();
}
function modal(title,html){modalFocus=document.activeElement;$('#dialog-title').textContent=title;$('#dialog-content').innerHTML=html;$('#dialog-shell').hidden=false;document.body.classList.add('modal-open');requestAnimationFrame(()=>$('#dialog-content').querySelector('input,select,button')?.focus())}
function close(){const shell=$('#dialog-shell');if(shell.hidden)return;shell.hidden=true;document.body.classList.remove('modal-open');modalFocus?.focus()}
const input=(label,name,type,value='',extra='')=>'<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const opt=(v,l,selected)=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(l)+'</option>';
function formFooter(label='Salvar',deleteAction='',id=''){return '<div class="form-footer">'+(deleteAction?btn('Excluir',deleteAction,'trash','danger small','data-id="'+esc(id)+'"'):'')+'<span class="flex-spacer"></span><button type="button" class="secondary" data-action="close">Cancelar</button><button type="submit" class="primary">'+icon('check')+label+'</button></div>'}
function startPayment(){
 const pending=db.appointments.filter(a=>canReceive(a)).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 if(!pending.length){manualReceiptForm();return}
 modal('Registrar pagamento','<form data-form="choose-receipt"><div class="form-error" hidden></div><p class="receipt-summary">Se o cliente tinha horário agendado, selecione o atendimento para evitar lançar o mesmo pagamento duas vezes.</p><div class="field-grid"><label class="wide">Atendimento<select name="appointment"><option value="">Selecione um agendamento</option>'+pending.map(a=>opt(a.id,(getClient(a.clientId)?.name||'Cliente')+' · '+a.service+' · '+shortDate(a.date)+' '+a.time+' · '+money(a.cents),'')).join('')+'</select></label></div><div class="form-footer">'+btn('Cliente sem agendamento','manual-payment','plus','secondary')+'<span class="flex-spacer"></span><button class="primary" type="submit">Continuar</button></div></form>');
}
function manualReceiptForm(r=null){
 modal(r?'Editar pagamento avulso':'Registrar pagamento','<form data-form="manual-receipt" data-id="'+esc(r?.id||'')+'"><div class="form-error" hidden></div><div class="receipt-summary"><strong>Recebimento presencial</strong><p>Registre o valor que você já recebeu, mesmo sem agendamento.</p></div><div class="field-grid">'+input('Nome do cliente (opcional)','clientName','text',r?.clientName||'','maxlength="100"')+input('Serviço realizado','service','text',r?.service||'','maxlength="100" required list="manual-services"')+'<datalist id="manual-services">'+db.services.map(s=>'<option value="'+esc(s.name)+'"></option>').join('')+'</datalist>'+input('Valor recebido (R$)','price','number',r?(r.cents/100).toFixed(2):'','min="0.01" max="1000000" step="0.01" required')+'<label>Forma de pagamento<select name="payment" required><option value="">Selecione</option>'+PAYMENTS.map(p=>opt(p,p,r?.payment||'')).join('')+'</select></label>'+input('Data do recebimento','paidDate','date',r?.paidDate||dateKey(),'max="'+dateKey()+'" required')+'</div>'+formFooter('Confirmar recebimento',r?'delete-manual-payment':'',r?.id)+'</form>');
}
function receiptForm(a){
 if(!canReceive(a)){toast('Este atendimento não está disponível para recebimento.',true);return}
 modal('Registrar pagamento','<form data-form="receipt" data-id="'+esc(a.id)+'"><div class="form-error" hidden></div><div class="receipt-summary"><strong>'+esc(getClient(a.clientId)?.name||'Cliente')+'</strong><p>'+esc(a.service)+' · '+shortDate(a.date)+' às '+esc(a.time)+'</p><p>'+(a.status==='scheduled'?'Confirme somente se o serviço já foi realizado e o cliente pagou. O atendimento também será concluído.':'Confirme somente após receber o pagamento.')+'</p></div><div class="field-grid">'+input('Valor recebido (R$)','price','number',(a.cents/100).toFixed(2),'min="0" max="1000000" step="0.01" required')+'<label>Forma de pagamento<select name="payment" required><option value="">Selecione</option>'+PAYMENTS.map(p=>opt(p,p,'')).join('')+'</select></label>'+input('Data do recebimento','paidDate','date',dateKey(),'min="'+esc(a.date)+'" max="'+dateKey()+'" required')+'</div>'+formFooter('Confirmar recebimento')+'</form>');
}
function apptForm(a=null,clientId='',complete=false,date=selected){const status=complete?'completed':a?.status||'scheduled';const service=db.services.find(s=>s.name===a?.service)||(!a?db.services[0]:null);
 modal(complete?'Concluir atendimento':a?'Editar atendimento':'Novo agendamento','<form data-form="appointment" data-id="'+esc(a?.id||'')+'"><div class="form-error" hidden></div><div class="field-grid"><label class="wide">Cliente<select name="clientId" id="client-select"><option value="">Cadastrar novo cliente</option>'+db.clients.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(c=>opt(c.id,c.name,a?.clientId||clientId)).join('')+'</select></label><div class="wide field-grid" id="new-client-fields" '+((a?.clientId||clientId)?'hidden':'')+'>'+input('Nome do cliente','clientName','text','','maxlength="100"')+input('Telefone (opcional)','phone','tel','','maxlength="40"')+'</div><label class="wide">Serviço<select name="service" id="service-select">'+db.services.map(s=>opt(s.name,s.name,service?.name)).join('')+opt('__custom','Outro serviço',a&&!service?'__custom':'')+'</select></label><label class="wide" id="custom-service" '+((a&&!service)?'':'hidden')+'>Nome do serviço<input name="customService" maxlength="100" value="'+esc(a&&!service?a.service:'')+'"></label>'+input('Data','date','date',a?.date||date,'required')+input('Horário','time','time',a?.time||'09:00','required')+input('Duração (minutos)','duration','number',a?.duration||service?.duration||30,'min="5" max="480" step="1" required')+input('Valor (R$)','price','number',a?(a.cents/100).toFixed(2):service?.cents!=null?(service.cents/100).toFixed(2):'','min="0" max="1000000" step="0.01" required')+'<label class="wide">Status<select name="status" id="status-select">'+Object.entries(STATUSES).map(([v,l])=>opt(v,l,status)).join('')+'</select></label><div class="wide field-grid" id="payment-fields" '+(status==='completed'?'':'hidden')+'><label>Pagamento recebido?<select name="payment" id="payment-select"><option value="">Ainda não recebi</option>'+PAYMENTS.map(p=>opt(p,p,a?.payment||'')).join('')+'</select></label>'+input('Data do recebimento','paidDate','date',a?.paidDate||dateKey(),'max="'+dateKey()+'"')+'</div><label class="wide">Observações (opcional)<textarea name="note" maxlength="500" rows="2">'+esc(a?.note||'')+'</textarea></label></div>'+formFooter(complete?'Concluir atendimento':'Salvar atendimento',a?'delete-appt':'',a?.id)+'</form>');
}
function clientForm(c=null){modal(c?'Editar cliente':'Novo cliente','<form data-form="client" data-id="'+esc(c?.id||'')+'"><div class="form-error" hidden></div><div class="field-grid">'+input('Nome completo','name','text',c?.name,'required maxlength="100"')+input('Telefone','phone','tel',c?.phone,'maxlength="40"')+'<label class="wide">Observações<textarea name="note" rows="3" maxlength="500">'+esc(c?.note||'')+'</textarea></label></div>'+formFooter('Salvar cliente')+'</form>')}
function serviceForm(s=null){modal(s?'Editar serviço':'Novo serviço','<form data-form="service" data-id="'+esc(s?.id||'')+'"><div class="form-error" hidden></div><div class="field-grid">'+input('Nome do serviço','name','text',s?.name,'maxlength="100" required')+input('Duração (minutos)','duration','number',s?.duration||30,'min="5" max="480" step="1" required')+input('Preço padrão (R$)','price','number',s?.cents!=null?(s.cents/100).toFixed(2):'','min="0" max="1000000" step="0.01"')+'</div>'+formFooter('Salvar serviço',s?'delete-service':'',s?.id)+'</form>')}
function expenseForm(e=null){modal(e?'Editar despesa':'Registrar despesa','<form data-form="expense" data-id="'+esc(e?.id||'')+'"><div class="form-error" hidden></div><div class="field-grid">'+input('Descrição','name','text',e?.name,'required maxlength="100"')+input('Data','date','date',e?.date||selected,'required')+input('Valor (R$)','price','number',e?(e.cents/100).toFixed(2):'','min="0.01" max="1000000" step="0.01" required')+'</div>'+formFooter('Salvar despesa',e?'delete-expense':'',e?.id)+'</form>')}
async function loadCloud(){const data=await api('staff-load');db=realDb=checkBackup(data.data);revision=data.revision;cloudHours=data.hours;}
function hoursModal(){
 const h=cloudHours||{enabled:false,days:[1,2,3,4,5,6],open:540,close:1080};
 const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 modal('Agendamento online','<form data-form="hours"><div class="form-error" hidden></div><p class="help">Defina os dias e horários disponíveis para clientes. Serviços precisam ter preço cadastrado.</p><div class="field-grid">'+input('Abre às','open','time',fmt(h.open),'required')+input('Fecha às','close','time',fmt(h.close),'required')+'<div class="wide days-settings">'+['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((d,i)=>'<label><input type="checkbox" name="days" value="'+i+'" '+(h.days.includes(i)?'checked':'')+'>'+d+'</label>').join('')+'</div><label class="wide toggle-line"><input type="checkbox" name="enabled" '+(h.enabled?'checked':'')+'> Liberar agendamentos online</label></div>'+formFooter('Salvar horários')+'</form>');
}
async function ownerModal(){
 if(cloud?.role!=='owner')return;
 try{const members=await api('owner-list');modal('Gerenciar acessos','<p class="help">O dono pode autorizar administradores pelo e-mail. Cada pessoa cria a própria senha e confirma o e-mail.</p><div class="staff-list">'+members.map(m=>'<div class="staff-member"><div><strong>'+esc(m.email)+'</strong><small>'+(m.role==='owner'?'Dono / developer':'Administrador')+'</small></div>'+(m.role==='admin'?btn('Revogar','revoke-admin','x','danger small','data-email="'+esc(m.email)+'"'):'')+'</div>').join('')+'</div><form data-form="owner"><div class="form-error" hidden></div><div class="field-grid">'+input('E-mail do administrador','email','email','','required maxlength="254"')+'</div>'+formFooter('Autorizar administrador')+'</form>')}catch(e){toast(e.message,true)}
}
function backupModal(){
 if(!cloud){modal('Backup e privacidade','<div class="backup-info"><div class="backup-icon">'+icon('shield')+'</div><h3>Seus dados ficam neste dispositivo</h3><p>O acesso online ainda não foi ativado. Faça backups enquanto usa o modo local.</p></div><div class="backup-options">'+btn('Exportar backup JSON','export','download','secondary')+btn('Importar backup JSON','import','upload','secondary')+btn('Experimentar modo demonstração','demo','sparkles','secondary')+'<a class="login-link" href="entrar.html">Conhecer a tela de login</a></div>');return}
 modal('Conta e configurações','<div class="backup-info"><div class="backup-icon">'+icon('shield')+'</div><h3>'+esc(cloud.name||cloud.email)+'</h3><p>'+esc(cloud.email)+' · '+(cloud.role==='owner'?'Dono / desenvolvedor':'Administrador')+'</p><p>Agenda compartilhada e armazenada na nuvem.</p></div><div class="backup-options">'+btn('Horário de funcionamento','hours','calendar','secondary')+(cloud.role==='owner'?btn('Gerenciar acessos','owner','users','secondary'):'')+btn('Exportar backup JSON','export','download','secondary')+(cloud.role==='owner'?btn('Importar backup JSON','import','upload','secondary'):'')+(cloud.role==='owner'&&(localDb.clients.length||localDb.appointments.length||localDb.expenses.length)&&!realDb.clients.length&&!realDb.appointments.length&&!realDb.expenses.length&&!(realDb.manualReceipts||[]).length&&!demo?btn('Migrar dados deste navegador','migrate','upload','secondary'):'')+btn('Experimentar modo demonstração','demo','sparkles','secondary')+btn('Sair da conta','logout','x','danger')+'</div>');
}
function fileDownload(content,name,type){let url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function csv(){const[s,e]=periodRange(selected,period),t=totals(db,s,e);const cell=v=>{let str=String(v??'');if(/^[=+\-@\t\r]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"'};const rows=[['Tipo','Data','Cliente/Descrição','Serviço','Forma','Valor (R$)'],...t.receipts.map(a=>['Receita',a.paidDate,receiptName(a),a.service,a.payment,(a.cents/100).toFixed(2).replace('.',',')]),...db.expenses.filter(x=>x.date>=s&&x.date<=e).map(x=>['Despesa',x.date,x.name,'','',(x.cents/100).toFixed(2).replace('.',',')])];fileDownload('\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n'),'jardel-financeiro-'+s+'-'+e+'.csv','text/csv;charset=utf-8');toast('Relatório exportado.')}
async function removeItem(kind,id){const key={appt:'appointments',service:'services',expense:'expenses',manualReceipt:'manualReceipts'}[kind];if(!confirm('Excluir este registro? Esta ação não pode ser desfeita.'))return;const next=structuredClone(db);next[key]=(next[key]||[]).filter(x=>x.id!==id);if(await save(next)){close();render();toast('Registro excluído.')}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,id=b.dataset.id;switch(a){
 case 'navigate':navigateTo(b.dataset.view);break;
 case 'prev':case 'next':{let step=a==='prev'?-1:1;if(view==='finance'&&period==='week')selected=shiftDate(selected,step*7);else if(view==='finance'&&period==='month'){let d=fromDate(selected);selected=dateKey(new Date(d.getFullYear(),d.getMonth()+step,1));}else selected=shiftDate(selected,step);render();break}
 case 'today':selected=dateKey();render();break;
 case 'day':selected=b.dataset.date;render();break;
 case 'filter':statusFilter=b.dataset.filter;render();break;
 case 'period':period=b.dataset.period;render();break;
 case 'new-today':apptForm(null,'',false,dateKey());break;
 case 'new-appt':apptForm(null,'',false,view==='home'?dateKey():selected);break;
 case 'edit-appt':apptForm(db.appointments.find(x=>x.id===id));break;
 case 'new-payment':startPayment();break;
 case 'manual-payment':manualReceiptForm();break;
 case 'edit-manual-payment':{const r=(db.manualReceipts||[]).find(x=>x.id===id);if(r)manualReceiptForm(r);break;}
 case 'delete-manual-payment':removeItem('manualReceipt',id);break;
 case 'receive':receiptForm(db.appointments.find(x=>x.id===id));break;
 case 'complete':apptForm(db.appointments.find(x=>x.id===id),'',true);break;
 case 'client-appt':apptForm(null,id,false,dateKey());break;
 case 'new-client':clientForm();break;
 case 'edit-client':clientForm(db.clients.find(x=>x.id===id));break;
 case 'new-service':serviceForm();break;
 case 'edit-service':serviceForm(db.services.find(x=>x.id===id));break;
 case 'new-expense':expenseForm();break;
 case 'edit-expense':expenseForm(db.expenses.find(x=>x.id===id));break;
 case 'delete-appt':removeItem('appt',id);break;case 'delete-service':removeItem('service',id);break;case 'delete-expense':removeItem('expense',id);break;
 case 'close':close();break;
 case 'backup':backupModal();break;
 case 'hours':if(cloud)hoursModal();break;
 case 'owner':if(cloud?.role==='owner')await ownerModal();break;
 case 'revoke-admin':if(cloud?.role==='owner'&&confirm('Revogar o acesso administrativo de '+b.dataset.email+'?')){try{await api('owner-admin',{email:b.dataset.email,enabled:false});await ownerModal();toast('Acesso revogado.')}catch(e){toast(e.message,true)}}break;
 case 'migrate':if(cloud?.role==='owner'&&!demo&&!realDb.clients.length&&!realDb.appointments.length&&!realDb.expenses.length&&!(realDb.manualReceipts||[]).length&&confirm('Copiar os dados locais para o banco online? O original será mantido neste navegador.')){if(await save(checkBackup(structuredClone(localDb)))){close();render();toast('Dados migrados para a nuvem.')}}break;
 case 'logout':try{await api('logout');go('/entrar.html')}catch(e){toast(e.message,true)}break;
 case 'demo':close();demo=!demo;db=demo?makeDemo(dateKey()):realDb;view='home';selected=dateKey();render();toast(demo?'Demonstração iniciada. Nenhum dado real foi alterado.':'Demonstração encerrada.');break;
 case 'export':if(demo){toast('Saia da demonstração para exportar seus dados reais.',true);break}if(storageError){try{const raw=localStorage.getItem(STORE);if(raw){fileDownload(raw,'jardel-backup-recuperacao.json','application/json');break}}catch{}}fileDownload(JSON.stringify(db,null,2),'jardel-backup-'+dateKey()+'.json','application/json');toast('Backup exportado.');break;
 case 'import':if(cloud&&cloud.role!=='owner'){toast('Somente o dono pode restaurar backups.',true);break}if(demo){toast('Saia da demonstração antes de importar.',true);break}$('#import-file').click();break;
 case 'csv':csv();break;
 }});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='selected-date'&&isDate(t.value)){selected=t.value;render()}if(t.id==='client-select')$('#new-client-fields').hidden=!!t.value;if(t.id==='status-select')$('#payment-fields').hidden=t.value!=='completed';if(t.id==='service-select'){const s=db.services.find(x=>x.name===t.value);$('#custom-service').hidden=t.value!=='__custom';if(s){const f=t.form;f.elements.duration.value=s.duration;f.elements.price.value=s.cents==null?'':(s.cents/100).toFixed(2)}}});
document.addEventListener('input',e=>{if(e.target.id==='client-search'){query=e.target.value;const pos=e.target.selectionStart;$('#main').innerHTML=clientsView();const n=$('#client-search');n.focus();n.setSelectionRange(pos,pos)}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('form[data-form]'))return;e.preventDefault();let data=Object.fromEntries(new FormData(f)),id=f.dataset.id||uid(),next=structuredClone(db);const error=m=>{let el=f.querySelector('.form-error');el.textContent=m;el.hidden=false;el.scrollIntoView({block:'nearest'});};const put=(k,obj)=>{next[k]=[...(next[k]||[]).filter(x=>x.id!==id),obj]};
 try{switch(f.dataset.form){
 case 'hours':{if(!cloud||demo)return error('Saia da demonstração para configurar horários.');const mins=v=>Number(v.split(':')[0])*60+Number(v.split(':')[1]);const updated=await api('staff-settings',{days:new FormData(f).getAll('days').map(Number),open:mins(data.open),close:mins(data.close),enabled:data.enabled==='on'});db=realDb=checkBackup(updated.data);revision=updated.revision;cloudHours=updated.hours;close();render();toast('Horários atualizados.');return}
 case 'owner':{if(cloud?.role!=='owner')return error('Acesso restrito.');await api('owner-admin',{email:data.email,enabled:true});await ownerModal();toast('Administrador autorizado.');return}
 case 'choose-receipt':{const ap=next.appointments.find(x=>x.id===data.appointment);if(!ap)return error('Selecione um atendimento ou escolha Cliente sem agendamento.');receiptForm(ap);return;}
 case 'manual-receipt':{
  const r={id,clientName:data.clientName.trim(),service:data.service.trim(),cents:asCents(data.price),payment:data.payment,paidDate:data.paidDate};
  const msg=checkManualReceipt(r,dateKey());if(msg)return error(msg);put('manualReceipts',r);checkBackup(next);
  if(await save(next)){selected=r.paidDate;view='finance';close();render();toast('Pagamento registrado no caixa.')}
  return;
 }
 case 'receipt':{
  const ap=recordPayment(next.appointments.find(x=>x.id===id),{payment:data.payment,paidDate:data.paidDate,cents:asCents(data.price)});
  put('appointments',ap);checkBackup(next);
  if(await save(next)){selected=ap.paidDate;view='finance';close();render();toast('Pagamento registrado no caixa.')}
  return;
 }
 case 'appointment':{let clientId=data.clientId;if(!clientId){let name=data.clientName.trim();if(!name)return error('Informe o nome do cliente.');clientId=uid();next.clients.push({id:clientId,name,phone:data.phone.trim(),note:''})}let cents=asCents(data.price);if(cents===null)return error('Informe um valor válido.');const ap={id,clientId,service:data.service==='__custom'?data.customService.trim():data.service,date:data.date,time:data.time,duration:Number(data.duration),cents,status:data.status,payment:data.status==='completed'?data.payment:'',paidDate:data.status==='completed'&&data.payment?data.paidDate:'',note:data.note.trim()};if(ap.payment&&ap.paidDate>dateKey())return error('Informe a data real do recebimento.');
  const previous=next.appointments.find(x=>x.id===id);if(previous&&isPaid(previous)&&!isPaid(ap)&&!confirm('Remover o recebimento já registrado do caixa?'))return;
  const msg=checkAppointment(ap,next);if(msg)return error(msg);put('appointments',ap);checkBackup(next);if(await save(next)){selected=ap.date;close();view='agenda';render();toast(isPaid(ap)?'Recebimento registrado.':awaitsPayment(ap)?'Atendimento concluído. Pagamento pendente.':'Atendimento salvo.')}return;}
 case 'client':{const name=data.name.trim();if(!name)return error('Informe o nome.');put('clients',{id,name,phone:data.phone.trim(),note:data.note.trim()});break}
 case 'service':{const name=data.name.trim(),duration=Number(data.duration),cents=data.price===''?null:asCents(data.price);if(!name||!Number.isInteger(duration)||duration<5||duration>480||(data.price!==''&&cents===null))return error('Revise os dados do serviço.');if(next.services.some(s=>s.id!==id&&s.name.toLowerCase()===name.toLowerCase()))return error('Já existe um serviço com esse nome.');put('services',{id,name,duration,cents});break}
 case 'expense':{const cents=asCents(data.price),name=data.name.trim();if(!name||!isDate(data.date)||cents===null||cents<=0)return error('Informe uma despesa válida.');put('expenses',{id,name,date:data.date,cents});break}
 }checkBackup(next);if(await save(next)){close();render();toast('Registro salvo.')}}catch(ex){error(ex.message||'Não foi possível salvar.')}
});
$('#import-file').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>20*1024*1024)return toast('Arquivo muito grande.',true);try{const imported=checkBackup(JSON.parse(await file.text())); if(cloud&&cloud.role!=='owner')return toast('Somente o dono pode restaurar backups.',true);if(!confirm(cloud?'Substituir TODOS os dados da agenda online pelo backup selecionado?':'Substituir todos os dados locais pelo backup selecionado?'))return;if(!Object.hasOwn(imported,'manualReceipts'))imported.manualReceipts=structuredClone(db.manualReceipts||[]);if(await save(imported,{restore:true})){close();render();toast('Backup restaurado.')}}catch(err){toast('Não foi possível restaurar: '+err.message,true)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Tab'&&!$('#dialog-shell').hidden){const focus=[...$('.dialog').querySelectorAll('button,input,select,textarea')].filter(x=>!x.disabled&&x.getClientRects().length);if(focus.length){const first=focus[0],last=focus.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}});
window.addEventListener('storage',e=>{if(e.key===STORE&&!demo&&!cloud){try{realDb=db=e.newValue?checkBackup(JSON.parse(e.newValue)):seed();render();toast('Dados atualizados em outra aba.')}catch{toast('Não foi possível sincronizar esta aba.',true)}}});
async function boot(){
 const splash=$('#splash');
 try{
  let session;
  try{session=await api('session')}catch(e){if(location.hostname==='localhost'||location.hostname==='127.0.0.1')session={configured:false};else throw e}
  if(session.configured){
   if(!session.role){location.replace('/entrar.html');return}
   if(session.role==='client'){location.replace('/cliente.html');return}
   if(!['admin','owner'].includes(session.role))throw Error('Acesso inválido.');
   cloud=session;await loadCloud();storageError=false;initialWarning='';
   $('#role-label').textContent=session.role==='owner'?'Dono / Dev':'Administrador';$('#role-label').hidden=false;$('#login-link').hidden=true;$('#sync-label').textContent='Agenda online';
  }
  $('#app').hidden=false;render();
  if(initialWarning)toast(initialWarning,true);
  let seen=false;try{seen=sessionStorage.getItem('jc-account-intro')==='1';sessionStorage.setItem('jc-account-intro','1')}catch{}
  if(seen||reduced.matches)splash.remove();else setTimeout(()=>{splash.classList.add('leaving');setTimeout(()=>splash.remove(),450)},650);
  if(cloud)setInterval(async()=>{if(document.hidden||demo||saving||!$('#dialog-shell').hidden)return;try{const r=await api('staff-load');if(r.revision!==revision){db=realDb=checkBackup(r.data);revision=r.revision;cloudHours=r.hours;render()}}catch(e){if(e.status===401||e.status===403)location.replace('/entrar.html')}},25000);
 }catch(e){splash.remove();$('#startup-error').hidden=false}
}
boot();
