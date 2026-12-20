// JC · independent scene painter, coordinates measured in CSS pixels.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const angle=-Math.PI*.18, cos=Math.cos(angle), sin=Math.sin(angle);
const gold=['#855328','#efb866','#fff6cc','#cf8732','#77431c'];
function metal(g,colors=gold){colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g}
function blade(c,size){
 c.save();c.scale(size/236,size/236);
 c.shadowColor='#0009';c.shadowBlur=8;
 // Back and cutting bevel of the gold shavette
 c.fillStyle=metal(c.createLinearGradient(0,-28,0,0));
 c.beginPath();c.moveTo(-135,-25);c.lineTo(-7,-25);c.quadraticCurveTo(1,-25,0,-18);
 c.lineTo(0,0);c.lineTo(-107,0);c.quadraticCurveTo(-109,-13,-135,-14);c.closePath();c.fill();
 c.shadowBlur=0;c.fillStyle=metal(c.createLinearGradient(-106,0,0,0),['#986a34','#fffde1','#cca251','#ffe4a5','#fff']);
 c.beginPath();c.moveTo(-107,0);c.lineTo(0,0);c.lineTo(0,-6);c.lineTo(-109,-6);c.fill();
 c.fillStyle='#ffedb1';c.fillRect(-106,-1,106,1);
 // Curved lacquer handle and brass pivot
 c.fillStyle=metal(c.createLinearGradient(0,-36,0,-8),['#ffdc94','#855222','#231910','#915124','#f9cc7c']);
 c.beginPath();c.moveTo(-119,-25);c.bezierCurveTo(-173,-34,-201,-39,-230,-30);
 c.bezierCurveTo(-244,-25,-235,-11,-223,-13);c.quadraticCurveTo(-194,-21,-127,-10);
 c.bezierCurveTo(-115,-8,-108,-20,-119,-25);c.fill();
 c.strokeStyle='#ffe0a5';c.lineWidth=.9;c.stroke();
 for(const [r,col] of [[5,'#512d13'],[4,'#ffe1a1'],[2,'#966326']]){c.beginPath();c.arc(-123,-18,r,0,Math.PI*2);c.fillStyle=col;c.fill()}
 c.restore();
}
export function surface(c,w,h,img,makeCanvas=()=>document.createElement("canvas")){
 const k=Math.min(1.4,Math.max(.76,Math.min(w,h)/475));
 const bg=c.createRadialGradient(w*.47,h*.46,0,w*.5,h*.5,Math.hypot(w,h)*.61);
 bg.addColorStop(0,'#123a2c');bg.addColorStop(.53,'#072219');bg.addColorStop(1,'#020d09');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 c.save();c.translate(w/2,h/2);c.scale(k,k);
 if(img?.width){
  c.globalCompositeOperation='screen';
  const mark=makeCanvas();mark.width=960;mark.height=512;const m=mark.getContext('2d');
  m.drawImage(img,-126,-84,1280,1280*img.height/img.width);
  m.clearRect(0,450,289,62);m.clearRect(0,478,501,34);m.clearRect(501,491,459,21);m.clearRect(731,467,229,45);
  m.globalCompositeOperation='destination-in';
  for(const [dx,dy,stops] of [[960,0,[0,.27,.88,1]],[0,512,[0,.16,.95,1]]]){
   const g=m.createLinearGradient(0,0,dx,dy);
   stops.forEach((pos,i)=>g.addColorStop(pos,i===0||i===3?'transparent':'black'));
   m.fillStyle=g;m.fillRect(0,0,960,512);
  }
  c.drawImage(mark,-143,-73,255,136);
 }else{c.fillStyle='#efc486';c.textAlign='center';c.font='bold 84px Georgia,serif';c.fillText('JC',0,26)}
 c.restore();
}
export function paint(c,w,h,plate,ms){
 const len=Math.hypot(w,h), reach=(Math.abs(sin)*w+cos*h)/2+8;
 const travel=Math.min(w/cos,h/-sin)/2+12;
 const p=clamp((ms-155)/365),x=travel*(2*(p*.72+smooth(p)*.28)-1);
 const split=smooth((ms-355)/405),shift=reach*split;
 const fade=smooth(ms/136);
 c.clearRect(0,0,w,h);
 c.save();c.translate(w/2,h/2);c.globalAlpha=fade;
 if(!split)c.drawImage(plate,-w/2,-h/2,w,h);
 else for(const side of [-1,1]){
  c.save();c.rotate(angle);c.translate(0,side*shift);
  c.beginPath();c.rect(-len,0,2*len,side*len);c.clip();c.rotate(-angle);
  c.drawImage(plate,-w/2,-h/2,w,h);
  c.rotate(angle);c.fillStyle=metal(c.createLinearGradient(-travel,0,travel,0));c.fillRect(-len,0,len*2,side*1.7);
  const light=c.createLinearGradient(0,0,0,side*24);light.addColorStop(0,'#ffcb6036');light.addColorStop(1,'#ffcb6000');
  c.fillStyle=light;c.fillRect(-len,0,len*2,side*24);c.restore();
 }
 if(p>0&&ms<610){
  c.rotate(angle);c.globalAlpha=1-smooth((ms-459)/151);
  const trail=c.createLinearGradient(x-travel*1.65,0,x,0);trail.addColorStop(0,'#efb05800');trail.addColorStop(.8,'#f0ae41');trail.addColorStop(1,'#fffce7');
  c.fillStyle=trail;c.fillRect(x-travel*1.65,-.85,travel*1.65,1.7);
  c.translate(x,0);blade(c,Math.min(225,w*.42));
  const spark=c.createRadialGradient(0,0,0,0,0,34);spark.addColorStop(0,'#fffde8');spark.addColorStop(.12,'#ffcb6ad9');spark.addColorStop(1,'#ffac3300');
  c.fillStyle=spark;c.fillRect(-34,-34,68,68);
  c.fillStyle='#ffffeb';c.beginPath();c.moveTo(-21,0);c.lineTo(-1,-1);c.lineTo(0,-11);c.lineTo(1,-1);c.lineTo(21,0);c.lineTo(1,1);c.lineTo(0,11);c.lineTo(-1,1);c.fill();
 }
 c.restore();
}

let running=null,logo;
function loadMark(){
 if(!logo){logo=new Image();logo.src='/assets/jc-hero.webp'}
 return logo.naturalWidth?logo:null;
}
export function cut(change,{arrival=false}={}){
 if(running)running.finish();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden){change();return}
 const layer=document.createElement('canvas'),plate=document.createElement('canvas');
 let raf,timer,changed=false,ended=false,started;
 const swap=()=>{if(!changed){changed=true;change()}};
 function finish(){
  if(ended)return;
  ended=true;cancelAnimationFrame(raf);clearTimeout(timer);
  window.removeEventListener('resize',finish);window.removeEventListener('pagehide',finish);
  layer.remove();if(running?.finish===finish)running=null;
  swap();
 }
 try{
  const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2300000/(w*h)));
  plate.width=layer.width=Math.ceil(w*ratio);plate.height=layer.height=Math.ceil(h*ratio);
  const c=layer.getContext('2d'),b=plate.getContext('2d');
  if(!c||!b){finish();return}
  for(const ctx of [c,b])ctx.scale(layer.width/w,layer.height/h);
  surface(b,w,h,loadMark());
  layer.setAttribute('aria-hidden','true');
  layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483647;pointer-events:auto;touch-action:none';
  document.body.append(layer);
  running={finish};
  function tick(now){
   if(ended)return;
   started??=now;
   const t=now-started+(arrival?136:0);
   if(t>=760){finish();return}
   try{
    paint(c,w,h,plate,t);
    if(t>=152)swap();
    if(!ended)raf=requestAnimationFrame(tick);
   }catch(e){finish();console.error(e)}
  }
  window.addEventListener('resize',finish);window.addEventListener('pagehide',finish);
  timer=setTimeout(finish,1150);
  tick(performance.now());
 }catch(e){finish();console.error(e)}
}
export function arrive(){
 loadMark();
 try{
  const stamp=Number(sessionStorage.getItem('jc-arrival'));
  sessionStorage.removeItem('jc-arrival');
  if(Date.now()-stamp<15000){cut(()=>{},{arrival:true});return true}
 }catch{}
}
