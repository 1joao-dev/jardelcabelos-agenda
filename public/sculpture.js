// Original procedural clipper sculpture. No model download, network request or library.
const VERTEX=`
attribute vec3 aPos,aNormal,aColor;
attribute float aMetal;
uniform mat3 uRotation;
uniform vec2 uResolution;
uniform float uFloat;
varying vec3 vNormal,vPosition,vColor;
varying float vMetal;
void main(){
 vec3 p=uRotation*aPos; p.y+=uFloat;
 vNormal=uRotation*aNormal;vPosition=p;vColor=aColor;vMetal=aMetal;
 float depth=6.8-p.z;
 float scale=4.15/depth;
 gl_Position=vec4(p.x*scale*uResolution.y/uResolution.x,p.y*scale,(depth-7.0)*.13,1.0);
}`;
const FRAGMENT=`
precision mediump float;
varying vec3 vNormal,vPosition,vColor;
varying float vMetal;
void main(){
 vec3 n=normalize(vNormal),v=normalize(vec3(0.,0.,7.)-vPosition);
 vec3 a=normalize(vec3(-2.8,4.,4.)),b=normalize(vec3(3.,-1.,2.)),c=normalize(vec3(.5,2.,-3.));
 float d=max(dot(n,a),0.),fill=max(dot(n,b),0.),rim=max(dot(n,c),0.);
 vec3 h=normalize(a+v),h2=normalize(b+v);
 float spec=pow(max(dot(n,h),0.),mix(22.,65.,vMetal)),spec2=pow(max(dot(n,h2),0.),32.);
 float fres=pow(1.-max(dot(n,v),0.),3.);
 float bands=pow(abs(sin(n.x*4.7+n.z*3.4+n.y*1.8)),12.);
 vec3 ambient=vec3(.17,.21,.19);
 vec3 col=vColor*(ambient+(d*.88+fill*.32+rim*.47))+
   vec3(1.,.88,.68)*(spec*.72+bands*vMetal*.15)+
   vec3(.6,.81,.73)*(spec2*.36+fres*.22)+vec3(.9,.72,.42)*rim*.16;
 col=pow(clamp(col,0.,1.),vec3(.82));
 gl_FragColor=vec4(col,1.);
}`;
const gold=[.81,.59,.31],champagne=[.95,.79,.53],dark=[.075,.12,.105],black=[.027,.038,.033],chrome=[.72,.75,.72],rubber=[.11,.16,.14],green=[.32,.50,.37];
// Rounded rectangular cross-section; rings with varying sizes create curved bevels.
function model(quality=32){
 const data=[];
 const push=(p,n,c,m)=>data.push(...p,...n,...c,m);
 const ring=(p,i,N)=>{const a=i/N*Math.PI*2,co=Math.cos(a),si=Math.sin(a);return [p[3]+Math.sign(co)*Math.pow(Math.abs(co),.30)*p[1],p[0],p[4]+Math.sign(si)*Math.pow(Math.abs(si),.30)*p[2]]};
 const part=(profiles,color,metal,N=32)=>{
  N=Math.min(N,quality);
  const normal=(i,N,dy=0)=>{const a=i/N*Math.PI*2,l=Math.hypot(Math.cos(a),dy,Math.sin(a));return [Math.cos(a)/l,dy/l,Math.sin(a)/l]};
  for(let j=0;j<profiles.length-1;j++){
   const p=profiles[j],q=profiles[j+1],dy=Math.max(-2,Math.min(2,(p[1]-q[1]+p[2]-q[2])/Math.max(.01,(q[0]-p[0])*2)));
   for(let i=0;i<N;i++){const k=(i+1)%N,a=ring(p,i,N),b=ring(p,k,N),c=ring(q,k,N),d=ring(q,i,N),u=normal(i,N,dy),v=normal(k,N,dy);push(a,u,color,metal);push(b,v,color,metal);push(c,v,color,metal);push(a,u,color,metal);push(c,v,color,metal);push(d,u,color,metal)}
  }
  for(const [p,sign] of [[profiles[0],-1],[profiles.at(-1),1]]){for(let i=0;i<N;i++){const n=[0,sign,0];push([p[3],p[0],p[4]],n,color,metal);push(ring(p,i,N),n,color,metal);push(ring(p,(i+1)%N,N),n,color,metal)}}
 };
 const box=(x,y,z,w,h,d,c,m,bevel=.07,N=24)=>{let b=Math.min(bevel,w*.4,h*.25,d*.4);part([[y-h/2,w/2-b,d/2-b,x,z],[y-h/2+b,w/2,d/2,x,z],[y+h/2-b,w/2,d/2,x,z],[y+h/2,w/2-b,d/2-b,x,z]],c,m,N)};
 // Anodized metal outer unibody.
 part([[-1.31,.34,.16,0,0],[-1.27,.47,.24,0,0],[-1.08,.53,.27,0,0],[-.68,.55,.29,0,0],[.25,.56,.30,0,0],[.62,.53,.28,0,0],[.86,.41,.22,0,0],[.94,.35,.18,0,0]],gold,.95);
 // Deep green inset grip and recessed metallic faceplate.
 part([[-1.19,.32,.075,0,.225],[-1.13,.45,.12,0,.225],[-.70,.48,.125,0,.225],[.23,.49,.12,0,.225],[.55,.44,.11,0,.225],[.72,.28,.075,0,.225]],dark,.3);
 box(0,-.22,.365,.60,1.27,.08,black,.16,.035);
 box(0,.32,.42,.21,.31,.07,champagne,.8,.028);
 box(0,.37,.46,.095,.09,.025,black,.35,.01);
 box(0,-.1,.417,.05,.23,.025,green,.3,.009);
 // Fine metallic lines on the grip.
 for(let i=0;i<8;i++)box(0,-.50-i*.061,.39,.41-i*.025,.014,.035,gold,.7,.005,12);
 // Neck, polished blade plate and comb teeth.
 box(0,.91,.012,.88,.34,.44,black,.6,.07);
 box(0,1.13,.04,1.24,.34,.26,chrome,.95,.045);
 box(0,1.28,.12,1.18,.14,.19,champagne,.95,.025);
 for(let i=0;i<15;i++)box((i-7)*.078,1.42,.12,.061,.26,.13,chrome,.99,.014,12);
 for(let i=0;i<2;i++)box(i? .33:-.33,1.10,.194,.105,.105,.045,black,.6,.02,16);
 box(.55,.75,0,.15,.45,.20,gold,.9,.04);
 box(.64,.91,0,.16,.12,.23,chrome,.95,.04);
 // Bottom collar and charging socket.
 box(0,-1.27,0,.74,.15,.41,black,.45,.04);
 box(0,-1.35,0,.29,.045,.14,chrome,.65,.009);
 return new Float32Array(data);
}
const rotation=(x,y,z)=>{
 const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
 return new Float32Array([c*e,c*f,-d,b*d*e-a*f,b*d*f+a*e,b*c,a*d*e+b*f,a*d*f-b*e,a*c]);
};
// Software projection: the exact same volumetric mesh, even when GPU rendering is disabled.
function mountSoftware(oldCanvas){
 const canvas=oldCanvas.cloneNode(false);oldCanvas.replaceWith(canvas);
 const parent=canvas.parentElement,ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)return ()=>{};
 const mesh=model(12),motion=matchMedia('(prefers-reduced-motion: reduce)'),faces=[];
 for(let i=0;i<mesh.length;i+=30){
  const v=(j)=>Array.from(mesh.subarray(i+j*10,i+j*10+3));
  const n=[(mesh[i+3]+mesh[i+13]+mesh[i+23])/3,(mesh[i+4]+mesh[i+14]+mesh[i+24])/3,(mesh[i+5]+mesh[i+15]+mesh[i+25])/3];
  faces.push({a:v(0),b:v(1),c:v(2),n,color:Array.from(mesh.subarray(i+6,i+9)),metal:mesh[i+9]});
 }
 const transform=(r,v)=>[r[0]*v[0]+r[3]*v[1]+r[6]*v[2],r[1]*v[0]+r[4]*v[1]+r[7]*v[2],r[2]*v[0]+r[5]*v[1]+r[8]*v[2]];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 let frame=0,stopped=false,visible=true,last=0,ready=false,px=0,py=0,rx=0,ry=0,start=performance.now();
 const pointer=e=>{if(e.pointerType==='touch'||motion.matches)return;const r=parent.getBoundingClientRect();px=Math.max(-.6,Math.min(.6,(e.clientX-r.left)/r.width-.5));py=Math.max(-.6,Math.min(.6,(e.clientY-r.top)/r.height-.5))};
 const leave=()=>{px=py=0};
 const stage=parent.parentElement;
 stage.addEventListener('pointermove',pointer);stage.addEventListener('pointerleave',leave);
 function draw(now){
  frame=0;if(stopped)return;
  const r=canvas.getBoundingClientRect();
  if(visible&&r.width&&r.height&&(now-last>38||!ready||motion.matches)){
   last=now;const ratio=Math.min(devicePixelRatio||1,1.3,680/Math.max(r.width,r.height)),w=Math.max(1,Math.round(r.width*ratio)),h=Math.max(1,Math.round(r.height*ratio));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   ctx.clearRect(0,0,w,h);
   const t=motion.matches?0:(now-start)/1000;rx+=(px-rx)*.12;ry+=(py-ry)*.12;
   const rot=rotation(.10+ry*.25,.38+Math.sin(t*.65)*.52+rx*.65,-.44+Math.cos(t*.7)*.075+rx*.08),floating=Math.sin(t*1.35)*.065;
   const project=v=>{const scale=2.075*h/(6.8-v[2]);return [w/2+v[0]*scale,h/2-(v[1]+floating)*scale]};
   const rendered=[];
   for(const f of faces){
    const n=transform(rot,f.n),len=Math.hypot(...n)||1;n[0]/=len;n[1]/=len;n[2]/=len;
    if(n[2]<-.12)continue;
    const a=transform(rot,f.a),b=transform(rot,f.b),c=transform(rot,f.c),depth=(a[2]+b[2]+c[2])/3;
    const d=Math.max(0,dot(n,[-.46,.65,.60])),fill=Math.max(0,dot(n,[.78,-.26,.56])),rim=Math.max(0,dot(n,[.13,.56,-.82]));
    const spec=Math.pow(Math.max(0,dot(n,[-.26,.37,.89])),f.metal>.6?32:15),edge=Math.pow(1-Math.max(0,n[2]),3);
    const col=f.color.map((v,i)=>Math.round(255*Math.pow(Math.min(1,v*(.20+.98*d+.44*fill+.35*rim)+spec*[.72,.64,.48][i]+edge*.07),.82)));
    rendered.push({a:project(a),b:project(b),c:project(c),depth,color:'rgb('+col.join(',')+')'});
   }
   rendered.sort((a,b)=>a.depth-b.depth);
   for(const f of rendered){ctx.fillStyle=f.color;ctx.strokeStyle=f.color;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(...f.a);ctx.lineTo(...f.b);ctx.lineTo(...f.c);ctx.closePath();ctx.fill();ctx.stroke()}
   if(!ready){ready=true;parent.classList.add('art-ready','art-software')}
  }
  if(!motion.matches&&visible&&!document.hidden)frame=requestAnimationFrame(draw);
 }
 const wake=()=>{if(!frame&&!stopped&&visible)frame=requestAnimationFrame(draw)};
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0}else wake()};
 document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',wake);
 const ro='ResizeObserver'in window?new ResizeObserver(wake):null;ro?.observe(canvas);
 const io='IntersectionObserver'in window?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0}else wake()}):null;io?.observe(canvas);
 wake();
 return ()=>{stopped=true;cancelAnimationFrame(frame);ro?.disconnect();io?.disconnect();stage.removeEventListener('pointermove',pointer);stage.removeEventListener('pointerleave',leave);motion.removeEventListener('change',wake);document.removeEventListener('visibilitychange',visibility)};
}
export function mountSculpture(canvas){
 if(!canvas)return ()=>{};
 let gl,program,buffer,frame=0,observer,visible=true,stopped=false,ready=false,cleanupFns=[];
 const parent=canvas.parentElement,motion=matchMedia('(prefers-reduced-motion: reduce)');
 try{
  gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl)return mountSoftware(canvas);
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('Shader unavailable')}return s}
  const vs=shader(gl.VERTEX_SHADER,VERTEX),fs=shader(gl.FRAGMENT_SHADER,FRAGMENT);
  program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('3D unavailable');
  gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);const vertices=model();gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  for(const [name,count,offset] of [['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aMetal',1,9]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,count,gl.FLOAT,false,40,offset*4)}
  const uR=gl.getUniformLocation(program,'uRotation'),uRes=gl.getUniformLocation(program,'uResolution'),uFloat=gl.getUniformLocation(program,'uFloat');
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  let px=0,py=0,rx=0,ry=0,last=0,start=performance.now();
  const listen=(el,name,fn)=>{el.addEventListener(name,fn);cleanupFns.push(()=>el.removeEventListener(name,fn))};
  function draw(now){
   if(stopped)return;frame=0;
   const rect=canvas.getBoundingClientRect();
   if(rect.width&&rect.height&&visible){
    const ratio=Math.min(devicePixelRatio||1,1.6,850/Math.max(rect.width,rect.height)),w=Math.max(1,Math.round(rect.width*ratio)),h=Math.max(1,Math.round(rect.height*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
    if(now-last>24||motion.matches||!ready){last=now;const t=motion.matches?0:(now-start)/1000;rx+=(px-rx)*.08;ry+=(py-ry)*.08;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(uRes,w,h);gl.uniformMatrix3fv(uR,false,rotation(.10+ry*.25,.38+Math.sin(t*.65)*.52+rx*.65,-.44+Math.cos(t*.7)*.075+rx*.08));gl.uniform1f(uFloat,Math.sin(t*1.35)*.065);gl.drawArrays(gl.TRIANGLES,0,vertices.length/10);if(!ready){ready=true;parent.classList.add('art-ready')}}
   }
   if(!motion.matches&&visible&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  const wake=()=>{if(!frame&&!stopped&&visible)frame=requestAnimationFrame(draw)};
  listen(parent.parentElement,'pointermove',e=>{if(motion.matches||e.pointerType==='touch')return;const r=parent.getBoundingClientRect();px=Math.max(-.6,Math.min(.6,(e.clientX-r.left)/r.width-.5));py=Math.max(-.6,Math.min(.6,(e.clientY-r.top)/r.height-.5))});
  listen(parent.parentElement,'pointerleave',()=>{px=py=0});
  listen(document,'visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0}else wake()});
  listen(motion,'change',wake);
  listen(canvas,'webglcontextlost',e=>{e.preventDefault();stopped=true;cancelAnimationFrame(frame);parent.classList.remove('art-ready')});
  if('ResizeObserver'in window){const ro=new ResizeObserver(wake);ro.observe(canvas);cleanupFns.push(()=>ro.disconnect())}
  if('IntersectionObserver'in window){observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0}else wake()});observer.observe(canvas)}
  wake();
 }catch(e){parent.classList.remove('art-ready');return mountSoftware(canvas)}
 return ()=>{stopped=true;cancelAnimationFrame(frame);observer?.disconnect();cleanupFns.forEach(fn=>fn());if(gl){try{if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}};
}
