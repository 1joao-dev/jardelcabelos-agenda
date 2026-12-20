const cinema=document.getElementById('cinema');
const replay=document.getElementById('replay-intro');
const skip=document.getElementById('skip-intro');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let introTimer=0;
export function stopIntro(){
 clearTimeout(introTimer);
 cinema.classList.remove('is-opening');
 skip.hidden=true;
 replay.hidden=cinema.dataset.scene!=='landing';
}
export function startIntro(){
 if(cinema.dataset.scene!=='landing'||reduce.matches){stopIntro();return}
 clearTimeout(introTimer);cinema.classList.remove('is-opening');
 void cinema.offsetWidth;
 cinema.classList.add('is-opening');
 replay.hidden=true;skip.hidden=false;
 introTimer=setTimeout(stopIntro,2550);
}
replay.addEventListener('click',startIntro);
skip.addEventListener('click',()=>{stopIntro();replay.focus()});
reduce.addEventListener('change',()=>{if(reduce.matches)stopIntro()});
let first=true;
try{first=!sessionStorage.getItem('jc-cinema-seen');sessionStorage.setItem('jc-cinema-seen','1')}catch{}
if(first&&!location.hash)startIntro();

// Depth-sorted atmospheric dust: a single, resolution-capped canvas.
const canvas=document.getElementById('motion-dust');
const context=canvas.getContext('2d');
if(context){
 let width=0,height=0,dpr=1,particles=[],frame=0,last=0,elapsed=0,targetX=0,targetY=0,x=0,y=0;
 let seed=293;
 const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646};
 function resize(){
  const bounds=canvas.getBoundingClientRect();width=bounds.width;height=bounds.height;
  dpr=Math.min(devicePixelRatio||1,1.35);
  canvas.width=Math.ceil(width*dpr);canvas.height=Math.ceil(height*dpr);
  context.setTransform(dpr,0,0,dpr,0,0);
  seed=293;particles=Array.from({length:width<760?28:65},()=>({u:random(),v:random(),depth:.15+random()*.85,r:.35+random()*1.6,phase:random()*Math.PI*2,speed:2+random()*8})).sort((a,b)=>a.depth-b.depth);
 }
 function animate(now){
  frame=0;
  if(document.hidden||reduce.matches)return;
  if(now-last>=31){
   const dt=Math.min((now-last)/1000,.066);last=now;elapsed+=dt;
   x+=(targetX-x)*.12;y+=(targetY-y)*.12;
   cinema.style.setProperty('--camera-x',(x*10).toFixed(2)+'px');
   cinema.style.setProperty('--camera-y',(y*7).toFixed(2)+'px');
   context.clearRect(0,0,width,height);
   for(const p of particles){
    const px=p.u*width+Math.sin(elapsed*.19+p.phase)*15+x*p.depth*18;
    const py=((p.v*height-elapsed*p.speed*p.depth)%height+height)%height+y*p.depth*12;
    const alpha=(.12+.34*(.5+.5*Math.sin(elapsed*.7+p.phase)))*p.depth;
    context.fillStyle='rgba(237,199,124,'+alpha.toFixed(3)+')';
    context.beginPath();context.arc(px,py,p.r*p.depth,0,2*Math.PI);context.fill();
    if(p.depth>.83){context.fillStyle='rgba(239,198,123,'+(alpha*.15).toFixed(3)+')';context.beginPath();context.arc(px,py,p.r*2.8,0,2*Math.PI);context.fill()}
   }
  }
  frame=requestAnimationFrame(animate);
 }
 function sync(){if(frame)cancelAnimationFrame(frame);frame=0;last=performance.now();if(!document.hidden&&!reduce.matches)frame=requestAnimationFrame(animate);else{cinema.style.setProperty('--camera-x','0px');cinema.style.setProperty('--camera-y','0px')}}
 resize();new ResizeObserver(resize).observe(canvas);
 cinema.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){targetX=e.clientX/innerWidth*2-1;targetY=e.clientY/innerHeight*2-1}},{passive:true});
 cinema.addEventListener('pointerleave',()=>{targetX=targetY=0});
 document.addEventListener('visibilitychange',sync);reduce.addEventListener('change',sync);
 sync();
}
