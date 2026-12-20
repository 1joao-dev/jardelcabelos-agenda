const experience=document.querySelector('#cinema');
const stage=document.querySelector('#product-stage');
const journey=document.querySelector('#como-funciona');
const replay=document.querySelector('#replay-intro');
const skip=document.querySelector('#skip-intro');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let introTimer=0;
export function stopIntro(){
 clearTimeout(introTimer);
 experience.classList.remove('is-opening');skip.hidden=true;
 replay.hidden=experience.dataset.scene==='auth'||reduce.matches;
}
function startIntro(){
 if(experience.dataset.scene==='auth'||reduce.matches){stopIntro();return}
 clearTimeout(introTimer);
 // Replay starts from the product scene, not from an arbitrary scroll position.
 if(window.scrollY>1)window.scrollTo({top:0,behavior:'instant'});
 experience.classList.remove('is-opening');void experience.offsetWidth;
 experience.classList.add('is-opening');replay.hidden=true;skip.hidden=false;
 introTimer=setTimeout(stopIntro,3650);
}
skip.addEventListener('click',()=>{stopIntro();if(!replay.hidden)replay.focus()});
replay.addEventListener('click',startIntro);
let first=true;try{first=!sessionStorage.getItem('jc-experience-opening');sessionStorage.setItem('jc-experience-opening','1')}catch{}
if(first&&!location.hash&&!reduce.matches)startIntro();else stopIntro();

// Each chapter is revealed only when it enters the viewport.
const reveals=[...document.querySelectorAll('.reveal')];
if('IntersectionObserver' in window&&!reduce.matches){
 experience.classList.add('motion-ready');
 const observer=new IntersectionObserver(entries=>{
  for(const item of entries)if(item.isIntersecting){item.target.classList.add('revealed');observer.unobserve(item.target)}
 },{threshold:.13,rootMargin:'0px 0px -12px 0px'});
 reveals.forEach(element=>observer.observe(element));
}else reveals.forEach(element=>element.classList.add('revealed'));

// A single requestAnimationFrame coordinates pointer parallax and scroll transforms.
// No libraries or remote media are required.
let targetX=0,targetY=0,x=0,y=0,frame=0;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function update(){
 frame=0;
 if(reduce.matches||document.hidden)return;
 x+=(targetX-x)*.13;y+=(targetY-y)*.13;
 experience.style.setProperty('--px',x.toFixed(3));experience.style.setProperty('--py',y.toFixed(3));
 const h=innerHeight;
 const heroRect=stage.getBoundingClientRect(),journeyRect=journey.getBoundingClientRect();
 experience.style.setProperty('--scroll',clamp(-heroRect.top/h,0,1).toFixed(3));
 experience.style.setProperty('--read',clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h),0,1).toFixed(4));
 journey.style.setProperty('--journey',clamp((h-journeyRect.top)/(h+journeyRect.height),0,1).toFixed(3));
 if(Math.abs(targetX-x)+Math.abs(targetY-y)>.003)requestTick();
}
function requestTick(){if(!frame&&!reduce.matches&&!document.hidden)frame=requestAnimationFrame(update)}
stage.addEventListener('pointermove',event=>{
 if(event.pointerType!=='mouse')return;
 const rect=stage.getBoundingClientRect();
 targetX=clamp((event.clientX-rect.left)/rect.width*2-1,-1,1);
 targetY=clamp((event.clientY-rect.top)/rect.height*2-1,-1,1);
 requestTick();
},{passive:true});
stage.addEventListener('pointerleave',()=>{targetX=targetY=0;requestTick()});
window.addEventListener('scroll',requestTick,{passive:true});
window.addEventListener('resize',requestTick,{passive:true});
document.addEventListener('visibilitychange',requestTick);
reduce.addEventListener('change',()=>{
 if(reduce.matches){stopIntro();reveals.forEach(el=>el.classList.add('revealed'));experience.style.setProperty('--px','0');experience.style.setProperty('--py','0');if(frame)cancelAnimationFrame(frame);frame=0}
 else{stopIntro();requestTick()}
});
requestTick();
