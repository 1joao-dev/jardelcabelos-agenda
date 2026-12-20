export const STORE='jc-agenda-v1';
export const STATUSES={scheduled:'Agendado',completed:'Concluído',cancelled:'Cancelado'};
export const PAYMENTS=['Pix','Dinheiro','Cartão de crédito','Cartão de débito','Outro'];
export const seed=()=>({version:1,clients:[],appointments:[],expenses:[],manualReceipts:[],services:[{id:'cut',name:'Corte',duration:30,cents:null},{id:'beard',name:'Barba',duration:20,cents:null},{id:'combo',name:'Corte + barba',duration:50,cents:null}]});
export const uid=()=>crypto.randomUUID();
export const money=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const fromDate=s=>new Date(s+'T12:00:00');
export const shiftDate=(s,n)=>{const d=fromDate(s);d.setDate(d.getDate()+n);return dateKey(d)};
export const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&dateKey(fromDate(s))===s;
export const shortDate=s=>fromDate(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
export const longDate=s=>fromDate(s).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
export const toMinutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
export const timeEnd=(t,d)=>{let m=toMinutes(t)+d;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
export const asCents=value=>{let s=String(value??'').trim().replace(',','.');if(!/^\d+(\.\d{1,2})?$/.test(s))return null;let n=Math.round(Number(s)*100);return Number.isSafeInteger(n)&&n>=0&&n<=100000000?n:null};
const text=(v,max=150)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const opt=(v,max=500)=>typeof v==='string'&&v.length<=max;
const centsOk=n=>Number.isInteger(n)&&n>=0&&n<=100000000;
const durationOk=n=>Number.isInteger(n)&&n>=5&&n<=480;
const idOk=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id);
export const isPaid=a=>a.status==='completed'&&PAYMENTS.includes(a.payment)&&isDate(a.paidDate);
export const awaitsPayment=a=>a.status==='completed'&&!isPaid(a);
export const canReceive=(a,today=dateKey())=>!!a&&!isPaid(a)&&['scheduled','completed'].includes(a.status)&&a.date<=today;
export function recordPayment(a,{payment,paidDate,cents},today=dateKey()){
 if(!canReceive(a,today))throw Error('Este atendimento não está disponível para recebimento.');
 if(!PAYMENTS.includes(payment))throw Error('Escolha a forma de pagamento.');
 if(!isDate(paidDate)||paidDate<a.date||paidDate>today)throw Error('Informe a data real do recebimento, a partir da data do serviço.');
 if(!centsOk(cents))throw Error('Informe um valor válido.');
 return {...a,status:'completed',payment,paidDate,cents};
}
export function checkAppointment(a,db){
 if(!idOk(a.id)||!db.clients.some(c=>c.id===a.clientId))return 'Selecione ou cadastre um cliente.';
 if(!text(a.service,100)||!isDate(a.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time)||!durationOk(a.duration)||toMinutes(a.time)+a.duration>1440||!centsOk(a.cents)||!Object.hasOwn(STATUSES,a.status)||!opt(a.note,500))return 'Preencha os dados do atendimento corretamente.';
 if(a.status==='completed'&&(a.payment!==''||a.paidDate!=='')){
  if(!PAYMENTS.includes(a.payment))return 'Escolha a forma de pagamento.';
  if(!isDate(a.paidDate)||a.paidDate<a.date)return 'Informe a data do recebimento, a partir do dia do serviço.';
 }
 if(a.status!=='completed'&&(a.payment||a.paidDate))return 'Conclua o atendimento para registrar o recebimento.';
 if(a.status!=='cancelled'&&db.appointments.some(x=>x.id!==a.id&&x.status!=='cancelled'&&x.date===a.date&&toMinutes(x.time)<toMinutes(a.time)+a.duration&&toMinutes(a.time)<toMinutes(x.time)+x.duration))return 'Este horário já está ocupado. Escolha outro horário.';
 return '';
}
export function checkManualReceipt(r,today){
 if(!r||!idOk(r.id)||!opt(r.clientName,100)||!text(r.service,100))return 'Informe o serviço realizado.';
 if(!centsOk(r.cents)||r.cents<=0)return 'Informe um valor recebido maior que zero.';
 if(!PAYMENTS.includes(r.payment))return 'Escolha a forma de pagamento.';
 if(!isDate(r.paidDate)||(today&&r.paidDate>today))return 'Informe a data do recebimento.';
 return '';
}
export function checkBackup(d){
 if(!d||d.version!==1||!['clients','appointments','expenses','services'].every(k=>Array.isArray(d[k])&&d[k].length<=20000))throw Error('Arquivo incompatível.');
 for(const k of ['clients','appointments','expenses','services'])if(new Set(d[k].map(x=>x?.id)).size!==d[k].length)throw Error('Registros duplicados no arquivo.');
 for(const c of d.clients)if(!c||!idOk(c.id)||!text(c.name,100)||!opt(c.phone,40)||!opt(c.note,500))throw Error('Cadastro de cliente inválido.');
 for(const s of d.services)if(!s||!idOk(s.id)||!text(s.name,100)||!durationOk(s.duration)||!(s.cents===null||centsOk(s.cents)))throw Error('Serviço inválido.');
 for(const e of d.expenses)if(!e||!idOk(e.id)||!text(e.name,100)||!isDate(e.date)||!centsOk(e.cents)||e.cents===0)throw Error('Despesa inválida.');
 if(Object.hasOwn(d,'manualReceipts')){
  if(!Array.isArray(d.manualReceipts)||d.manualReceipts.length>20000)throw Error('Lista de recebimentos inválida.');
  if(new Set(d.manualReceipts.map(x=>x?.id)).size!==d.manualReceipts.length)throw Error('Recebimentos duplicados.');
  for(const r of d.manualReceipts){const err=checkManualReceipt(r);if(err)throw Error(err);}
 }
 for(const a of d.appointments)if(!a||checkAppointment(a,d))throw Error('Atendimento inválido ou em conflito.');
 return d;
}
export function totals(db,start,end=start) {
 const inRange=s=>s>=start&&s<=end;
 const ap=db.appointments.filter(a=>inRange(a.date));
 const receipts=[...db.appointments.filter(a=>isPaid(a)&&inRange(a.paidDate)),...(db.manualReceipts||[]).filter(r=>inRange(r.paidDate)).map(r=>({...r,kind:'manual',time:''}))];
 const revenue=receipts.reduce((sum,a)=>sum+a.cents,0);
 const expenses=db.expenses.filter(e=>inRange(e.date)).reduce((sum,e)=>sum+e.cents,0);
 return {scheduled:ap.filter(a=>a.status==='scheduled').length,completed:ap.filter(a=>a.status==='completed').length,cancelled:ap.filter(a=>a.status==='cancelled').length,total:ap.filter(a=>a.status!=='cancelled').length,pending:ap.filter(awaitsPayment).length,forecast:ap.filter(a=>a.status==='scheduled'||awaitsPayment(a)).reduce((sum,a)=>sum+a.cents,0),revenue,expenses,net:revenue-expenses,receipts};
}
export function periodRange(date,period){if(period==='week'){const day=fromDate(date).getDay();const start=shiftDate(date,-((day+6)%7));return [start,shiftDate(start,6)]}if(period==='month'){const d=fromDate(date);return [dateKey(new Date(d.getFullYear(),d.getMonth(),1)),dateKey(new Date(d.getFullYear(),d.getMonth()+1,0))]}return[date,date]}
export function makeDemo(day){
 let d=seed();
 d.clients=['Lucas Pereira','Rafael Sousa','Matheus Lima','Diego Alves','Henrique Costa'].map((name,i)=>({id:'demo-client-'+i,name,phone:'',note:''}));
 d.services.forEach((s,i)=>s.cents=[3500,2500,5500][i]);
 d.appointments=[['09:00',0,0,'completed','Pix'],['10:00',1,2,'completed','Dinheiro'],['11:30',2,1,'completed','Cartão de débito'],['14:00',3,0,'scheduled',''],['15:30',4,2,'scheduled','']].map(([time,i,j,status,payment],k)=>({id:'demo-ap-'+k,clientId:d.clients[i].id,service:d.services[j].name,date:day,time,duration:d.services[j].duration,cents:d.services[j].cents,status,payment,paidDate:status==='completed'?day:'',note:''}));
 d.expenses=[{id:'demo-expense',name:'Materiais de corte',date:day,cents:1500}];
 return d;
}
