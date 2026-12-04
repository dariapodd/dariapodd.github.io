// Hero: a live ray-marched quaternion Julia set behind the headline (WebGL2), from the
// "Site" animation in fintech-portfolio.html. Renders at 0.7x, DPR capped at 1.5, pauses when
// the hero is off-screen or the tab is hidden, one still frame for prefers-reduced-motion.
// Without WebGL2 the hero stays plain navy.
(() => {
const hero=document.querySelector('.hero');
if(!hero)return;
const cv=document.createElement('canvas');cv.className='julia';cv.setAttribute('aria-hidden','true');
const veil=document.createElement('div');veil.className='julia-veil';veil.setAttribute('aria-hidden','true');
hero.prepend(cv,veil);
// One continuous scheme by width, so nothing jumps:
//  - 600px and narrower: the left-to-right fade, with the whole fractal at 35%
//  - 600-1024px: it brightens evenly to the full left-to-right fade (veil at full strength)
//  - 1024-1440px: the fade and the veil ease off; 1440px and wider: no fade, no veil
const DIM_FROM=600,VEIL_FROM=1024,VEIL_TO=1440,DIM_MIN=.35;
// During the loading intro the fractal starts in the centre with no fade or veil; vp eases them in
let vp=window.heroIntro&&!window.heroIntro.done?0:1;
const fadeVeil=()=>{
 const w=hero.clientWidth,cl=x=>Math.max(0,Math.min(1,x));
 const b=DIM_MIN+(1-DIM_MIN)*cl((w-DIM_FROM)/(VEIL_FROM-DIM_FROM));   // overall brightness
 const t=cl((w-VEIL_FROM)/(VEIL_TO-VEIL_FROM));                       // fade and veil easing off
 veil.style.opacity=(1-t)*vp;
 const a=k=>(1+(b*(k+(1-k)*t)-1)*vp).toFixed(3);
 cv.style.webkitMaskImage=cv.style.maskImage=`linear-gradient(90deg, rgba(0,0,0,${a(.1)}) 0%, rgba(0,0,0,${a(.3)}) 38%, rgba(0,0,0,${a(1)}) 70%)`;
};
fadeVeil();new ResizeObserver(fadeVeil).observe(hero);
// Stars behind the fractal, like the stray points around the Lorenz attractor further down:
// warm grey (#dddcc8) dots, mostly tiny, a few larger and softer. Seeded, so they start in the
// same places on every load. They drift very slowly to the right with parallax (each star has a
// depth: nearer ones are larger and move faster, about 1.5-7 px/s) and wrap around. Towards the
// edges a lens-like chromatic aberration splits each star into a red copy pushed outwards and a
// cyan one pulled inwards (they add back up to the star's colour). Each star has a soft glow
// around it (a pre-drawn radial gradient, cheap to stamp every frame). Still for reduced motion;
// paused while the hero is off-screen or the tab is hidden.
(()=>{
 const st=document.createElement('canvas');st.className='julia-stars';st.setAttribute('aria-hidden','true');
 cv.before(st);
 const ctx=st.getContext('2d');if(!ctx)return;
 let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const stars=[];
 for(let i=0;i<420;i++){
  const x=rnd(),y=rnd(),big=rnd()<.035,z=big?.75+rnd()*.25:rnd()*.8;   // z: depth, 1 = nearest
  stars.push({x,y,z,r:big?1+rnd()*.9:.3+.45*z,a:big?.3+rnd()*.2:.2+.35*z});
 }
 const SPEED=[1.5,7],CA=3;   // px/s for the farthest and nearest stars; aberration at the corners, px
 let w=0,h=0;
 const size=()=>{const dpr=Math.min(devicePixelRatio||1,2);w=hero.clientWidth;h=hero.clientHeight;
  st.width=Math.round(w*dpr);st.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)};
 // Glow sprites, one per colour: a radial gradient that fades out quickly from the centre
 const GLOW=7,GLOW_A=.8;   // glow radius as a multiple of the star's, and its strength
 const sprite=rgb=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.25,`rgba(${rgb},.35)`);gr.addColorStop(.6,`rgba(${rgb},.08)`);gr.addColorStop(1,`rgba(${rgb},0)`);
  g.fillStyle=gr;g.fillRect(0,0,64,64);return c};
 const SPR={'221,220,200':sprite('221,220,200'),'221,0,0':sprite('221,0,0'),'0,220,200':sprite('0,220,200')};
 const dot=(x,y,r,rgb,a)=>{
  const gr=Math.max(4,r*GLOW);ctx.globalAlpha=a*GLOW_A;ctx.drawImage(SPR[rgb],x-gr,y-gr,gr*2,gr*2);ctx.globalAlpha=1;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=`rgba(${rgb},${a})`;ctx.fill()};
 const paint=()=>{
  ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
  const cx=w/2,cy=h/2,R=Math.hypot(cx,cy);
  for(const t of stars){
   const x=t.x*w,y=t.y*h,dx=(x-cx)/R,dy=(y-cy)/R,k=CA*(dx*dx+dy*dy);   // grows towards the edges
   if(k<.25){dot(x,y,t.r,'221,220,200',t.a);continue}
   const d=Math.hypot(dx,dy)||1,ox=dx/d*k,oy=dy/d*k;
   dot(x+ox,y+oy,t.r,'221,0,0',t.a);
   dot(x-ox,y-oy,t.r,'0,220,200',t.a);
  }
  ctx.globalCompositeOperation='source-over';
 };
 size();paint();
 new ResizeObserver(()=>{size();paint()}).observe(hero);
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let on=true,last=performance.now();
 new IntersectionObserver(e=>{on=e[0].isIntersecting}).observe(hero);
 const tick=now=>{
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(on&&!document.hidden&&w){
   for(const t of stars){t.x+=dt*(SPEED[0]+(SPEED[1]-SPEED[0])*t.z)/w;if(t.x>1.01)t.x-=1.02}
   paint();
  }
  requestAnimationFrame(tick);
 };
 requestAnimationFrame(tick);
})();
const gl=cv.getContext('webgl2',{antialias:false});
if(!gl){cv.remove();return}
const ANIM={"name": "Site", "state": {"amb": 0.35, "ao": 0.8, "bg0": "#14242f", "bg1": "#03070b", "bn": 7.75, "bright": 0.6, "cut": 0, "cutAz": 226, "cutD": 0.235, "cutEl": 90, "cw": -0.599, "cx": -0.195, "cy": 0.163, "cz": 0.56, "detail": 0.55, "dist": 3.2798138496396994, "drift": 0.17, "flip": 0, "freq": 2.13, "glow": 0.055, "glowC": "#7e8086", "itMix": 0.15, "iter": 12, "jb": 1, "lAz": 33, "lEl": 55, "lb": 2.6667, "light": "#97d8d4", "lr": 28, "ls": 10, "lspeed": 0.35, "off": 0.1, "p0": "#0b2340", "p1": "#2f7fb8", "p2": "#e8f6ff", "p3": "#f2c879", "pitch": 0.6840480957031247, "pow": 2, "psize": 2.4, "res": 0.85, "rim": 0.25, "rx": -20, "ry": 30, "rz": 65, "shad": 0.75, "shell": "#000000", "shellMix": 0, "spec": 0.45, "spin": 0, "trail": 0.4, "w": -0.307, "yaw": 4.145775390625007}, "phase": {"head": 149999, "spinA": 0, "tDrift": 63.76105500000895}};
const S=ANIM.state;
const FS=`#version 300 es
precision highp float;
uniform vec2 uRes,uShift;uniform float uExp,uRoll,uYaw,uPitch,uDist;uniform vec3 uRot;
uniform vec4 uC;uniform int uIter;uniform float uPow,uW,uBn,uJb;
uniform float uCut;uniform vec3 uCutN;uniform float uCutD,uEps;
uniform vec3 uBg0,uBg1,uShell,uP0,uP1,uP2,uP3,uLc,uGc,uLd;
uniform float uShellMix,uFreq,uOff,uItMix,uSpec,uAO,uGlow,uShad,uAmb,uRim,uSkip;
out vec4 o;
mat3 gO;float gTrap,gIt,gCutHit;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
vec4 qm(vec4 a,vec4 b){return vec4(a.x*b.x-dot(a.yzw,b.yzw),a.x*b.yzw+b.x*a.yzw+cross(a.yzw,b.yzw));}
float bulb(vec3 p){
 vec3 w=p;float dr=1.,r=length(w),tr=1e9;int n=0;
 vec3 c=uJb>.5?uC.xyz:p;
 for(int i=0;i<32;i++){
  if(i>=uIter||r>2.)break;
  float th=acos(clamp(w.y/max(r,1e-6),-1.,1.))*uBn,ph=atan(w.x,w.z)*uBn;
  dr=uBn*pow(r,uBn-1.)*dr+(uJb>.5?0.:1.);
  w=pow(r,uBn)*vec3(sin(th)*sin(ph),cos(th),sin(th)*cos(ph))+c;
  r=length(w);tr=min(tr,r*r);n=i;
 }
 gTrap=tr;gIt=float(n);
 return .5*log(max(r,1e-6))*r/max(dr,1e-8);
}
float fr(vec3 p){
 if(uPow>3.5)return bulb(p);
 vec4 z=vec4(p,uW);float dr=1.,r2=dot(z,z),tr=1e9;int n=0;
 for(int i=0;i<32;i++){
  if(i>=uIter)break;
  if(uPow<2.5){dr=2.*sqrt(r2)*dr;z=vec4(z.x*z.x-dot(z.yzw,z.yzw),2.*z.x*z.yzw)+uC;}
  else{dr=3.*r2*dr;z=qm(qm(z,z),z)+uC;}
  r2=dot(z,z);tr=min(tr,r2);n=i;
  if(r2>256.)break;
 }
 gTrap=tr;gIt=float(n);
 float r=sqrt(r2);
 return .5*r*log(r)/max(dr,1e-8);
}
float map(vec3 p){
 float d=fr(gO*p);gCutHit=0.;
 if(uCut>.5){float pd=dot(p,uCutN)-uCutD;if(pd>d){d=pd;gCutHit=1.;}}
 return d;
}
vec3 pal(float s){return s<.3333?mix(uP0,uP1,s*3.):s<.6667?mix(uP1,uP2,s*3.-1.):mix(uP2,uP3,s*3.-2.);}
float gT;
vec4 shade(vec2 fc){
 gT=1e3;
 vec2 uv=(2.*fc-uRes)/uRes.y;
 uv-=uShift;
 uv=mat2(cos(uRoll),sin(uRoll),-sin(uRoll),cos(uRoll))*uv;
 gO=rx(uRot.x)*ry(uRot.y)*rz(uRot.z);
 vec3 ro=uDist*vec3(cos(uPitch)*sin(uYaw),sin(uPitch),cos(uPitch)*cos(uYaw));
 vec3 fw=normalize(-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);
 vec3 rd=normalize(uv.x*rt+uv.y*up+2.*fw);
 vec2 q=fc/uRes;
 vec3 bg=mix(uBg1,uBg0,smoothstep(0.,1.,q.y));
 bg*=1.-.35*dot(q-.5,q-.5);
 vec3 col=bg;float glow=0.;bool hit=false;
 float b=dot(ro,rd),h=b*b-dot(ro,ro)+4.6;
 if(h>0.&&uSkip<.5){
  h=sqrt(h);float t=max(-b-h,0.),tf=-b+h,d;
  for(int i=0;i<240;i++){
   vec3 p=ro+rd*t;d=map(p);
   glow+=.02*exp(-d*25.);
   if(d<uEps*t){hit=true;break;}
   t+=d*.8;if(t>tf)break;
  }
  if(hit){
   gT=t;
   vec3 p=ro+rd*t;float e=max(uEps*t,1e-4)*.5;vec2 k=vec2(1,-1);
   vec3 n=normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));
   map(p);float cut=gCutHit,tr=gTrap,it=gIt;
   float x=log(tr+1e-5)*uFreq*.35+it*uItMix+uOff;
   vec3 pc=pal(abs(fract(x)*2.-1.));
   vec3 base=cut>.5?pc:mix(uShell,pc,uShellMix);
   vec3 sp0=p+n*e*6.;
   float sh=1.;
   if(uShad>.001){float st=.01;for(int i=0;i<56;i++){float hh=map(sp0+uLd*st);sh=min(sh,12.*hh/st);st+=clamp(hh,.006,.15);if(sh<.002||st>3.)break;}
    sh=mix(1.,clamp(sh,0.,1.),uShad);}
   float ao=0.,sc=1.;for(int i=1;i<=5;i++){float hh=.015+.05*float(i);ao+=(hh-map(p+n*hh))*sc;sc*=.65;}
   ao=clamp(1.-uAO*2.5*ao,0.,1.);
   float dif=max(dot(n,uLd),0.)*sh;
   vec3 hv=normalize(uLd-rd);float spc=pow(max(dot(n,hv),0.),40.)*uSpec*sh;
   float fre=pow(1.-max(dot(n,-rd),0.),3.);
   vec3 lin=uLc*dif*1.35+uAmb*ao*mix(uBg1+.15,vec3(1.),.5+.5*n.y);
   col=base*lin+uLc*spc+fre*uRim*ao*uGc;
   col=mix(col,bg,1.-exp(-.004*t*t*t));
  }
 }
 vec3 gc=uGc*min(glow,1.5)*uGlow*uExp;
 // The object is opaque; around it only the glow shows, so the hero's own background and the
 // headline's ruled lines show through (premultiplied alpha)
 if(hit){col=col*uExp+gc*.25;return vec4(pow(max(col,0.),vec3(1./2.2)),1);}
 vec3 g=pow(max(gc,0.),vec3(1./2.2));return vec4(g,clamp(max(g.r,max(g.g,g.b)),0.,1.));
}
// Antialiasing: one ray per pixel, then 4 more (rotated grid) only where the image has an edge:
// the outline, a fold in front of another (a jump in depth) or a sharp change in brightness
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
const vec2 AA[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(-.125,-.375),vec2(.375,-.125));
void main(){
 vec2 fc=gl_FragCoord.xy;
 vec4 c=shade(fc);
 float z=min(gT,20.),lum=dot(c.rgb,vec3(.3,.6,.1));
 float edge=fwidth(c.a)+fwidth(z)/max(z,.5)*4.+fwidth(lum)*3.;
 if(edge>.06){for(int i=0;i<4;i++)c+=shade(fc+AA[i]);c/=5.;}
 // Dithering: a little noise (about ±1.5 of 255 levels, triangular, interleaved-gradient
 // pattern) so the soft glow doesn't show bands on 8-bit and 6-bit screens. Alpha gets the same
 // noise and stays at least as bright as the colour (premultiplied)
 float n=(ign(fc)+ign(fc+vec2(47.,17.))-1.)*1.5/255.;
 c=clamp(c+n,0.,1.);c.a=max(c.a,max(c.r,max(c.g,c.b)));
 o=c;
}`;
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
// Object position: u/v = centre as a fraction of hero width/height, z = size, yaw/pitch = camera angle
const POSITION={"wide":{"roll":0.7328554841775412,"u":0.7669113243319154,"v":1.0940540640517942,"z":1.9518815291131284,"yaw":5.145425292968761,"pitch":-0.3342973632812509},"narrow":{"u":0.5,"v":0.625,"z":0.87,"yaw":4.145775390625007,"pitch":0.6840480957031247,"roll":0}};
// Exposure in stops, like a photo editor's: negative dims the object and its glow
const EXPOSURE=-0.6;
const LIGHT_GAIN=2;
// Every screen size uses the laptop position, with the fractal on the right ("narrow" is kept in
// POSITION, unused, in case phones need their own again)
const layout=()=>'wide';
// Loading intro (enterprise/intro.js sets window.heroIntro when it plays), times in ms:
//  600-2600  fades in and grows in the centre of the screen: c·real goes from -0.861 (nothing
//            there yet) to -0.017, the rest of c and the 4D slice as in START
//  2600-3600 zooms and morphs into place: position to POSITION.wide, c and w to the site's values
const INTRO={start:{cx:-.861,cy:.163,cz:.56,cw:-.599,w:-.753},grownCx:-.017,
 centre:{roll:0,yaw:4.145775390625007,pitch:.6840480957031247},size:.8,fade:[600,1100],grow:[600,2600],zoom:[2600,3600]};
const introTime=()=>{const I=window.heroIntro;if(!I||I.done)return null;const t=performance.now()-I.t0;return t<INTRO.zoom[1]?t:null};
let inIntro=false;
// Fine-tuning: open the page with #adjust. Drag moves the object, Shift-drag turns it clockwise or
// anticlockwise, Alt-drag orbits the camera, scroll zooms. "Copy position" puts the JSON on the
// clipboard: paste it over POSITION above to save it.
const POS=JSON.parse(JSON.stringify(POSITION));
for(const k in POS)POS[k].roll=POS[k].roll||0;
let redraw=()=>{},dragging=false;
function adjust(){
 const grab=document.createElement('div');grab.className='julia-grab';hero.append(grab);
 const box=document.createElement('div');box.className='julia-adjust';
 box.innerHTML=`<b>Position the fractal</b><span>Drag: move · Shift-drag: rotate · Alt-drag: orbit · Scroll: zoom</span><output></output>
  <div><button type="button" data-a="reset">Reset</button><button type="button" data-a="copy">Copy position</button></div><small role="status"></small>`;
 document.body.append(box);
 const out=box.querySelector('output'),msg=box.querySelector('small');
 const deg=r=>Math.round(r*180/Math.PI);
 const sync=()=>{const L=POS[layout()];out.textContent=`${layout()==='wide'?'Laptop':'Phone'} layout · across ${Math.round(L.u*100)}% · down ${Math.round(L.v*100)}% · size ${L.z.toFixed(2)}× · rotation ${deg(L.roll)}° · orbit ${deg(L.yaw)}°/${deg(L.pitch)}°`};
 const clamp=L=>{L.pitch=Math.min(1.45,Math.max(-1.45,L.pitch));L.z=Math.min(4,Math.max(.3,L.z));L.u=Math.min(1.3,Math.max(-.3,L.u));L.v=Math.min(1.3,Math.max(-.3,L.v))};
 let last=null,centre=null;
 grab.addEventListener('pointerdown',e=>{grab.setPointerCapture(e.pointerId);last={x:e.clientX,y:e.clientY};dragging=true;
  const r=hero.getBoundingClientRect(),L=POS[layout()];centre={x:r.left+L.u*r.width,y:r.top+L.v*r.height}});
 grab.addEventListener('pointermove',e=>{if(!last)return;const L=POS[layout()],dx=e.clientX-last.x,dy=e.clientY-last.y;
  if(e.shiftKey){   // turn around the object's centre, following the pointer
   const a0=Math.atan2(last.y-centre.y,last.x-centre.x),a1=Math.atan2(e.clientY-centre.y,e.clientX-centre.x);
   let d=a1-a0;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;L.roll+=d}
  else if(e.altKey){L.yaw-=dx*.008;L.pitch+=dy*.008}
  else{L.u+=dx/hero.clientWidth;L.v+=dy/hero.clientHeight;centre.x+=dx;centre.y+=dy}
  last={x:e.clientX,y:e.clientY};clamp(L);sync();redraw()});
 const up=()=>{last=null;dragging=false;redraw()};
 grab.addEventListener('pointerup',up);grab.addEventListener('pointercancel',up);
 grab.addEventListener('wheel',e=>{e.preventDefault();const L=POS[layout()];L.z*=Math.exp(-e.deltaY*.0015);clamp(L);sync();redraw()},{passive:false});
 box.addEventListener('click',async e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;
  if(a==='reset'){POS[layout()]=Object.assign({roll:0},POSITION[layout()]);msg.textContent='Back to the saved position.'}
  else{const txt=JSON.stringify(POS);
   try{await navigator.clipboard.writeText(txt);msg.textContent='Copied. Paste it over POSITION in enterprise/julia.js.'}
   catch(err){msg.textContent=txt}}
  sync();redraw()});
 addEventListener('resize',sync);sync();
}
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x};
 const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);gl.useProgram(p);
 const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const u=gl.getActiveUniform(p,i);U[u.name]=gl.getUniformLocation(p,u.name)}
 const bf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 const f=(k,...v)=>U[k]!=null&&gl['uniform'+v.length+'f'](U[k],...v);
 const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
 const R=Math.PI/180;
 let tDrift=+ANIM.phase.tDrift||0,last=performance.now(),visible=true;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(){
  const dpr=Math.min(devicePixelRatio||1,1.5),sc=.7;
  const W=Math.max(2,Math.round(hero.clientWidth*dpr*(dragging?.4:sc))),H=Math.max(2,Math.round(hero.clientHeight*dpr*(dragging?.4:sc)));
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  gl.viewport(0,0,W,H);
  let L=POS[layout()],c=[S.cx,S.cy,S.cz,S.cw],w=S.w;const asp=W/H;
  const it=introTime();
  if(it!=null){
   const cl=x=>Math.max(0,Math.min(1,x)),io=x=>(x=cl(x))<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,mix=(a,b,k)=>a+(b-a)*k;
   const g=io((it-INTRO.grow[0])/(INTRO.grow[1]-INTRO.grow[0])),z=io((it-INTRO.zoom[0])/(INTRO.zoom[1]-INTRO.zoom[0]));
   const A=INTRO.start,vh=innerHeight,hh=hero.clientHeight,C=INTRO.centre;
   // Centre of the screen (not of the hero, which can be taller), sized to the screen
   const cen={u:.5,v:Math.min(.5,vh/2/hh),z:INTRO.size*Math.min(vh,innerWidth*.8)/hh,roll:C.roll,yaw:C.yaw,pitch:C.pitch};
   L={};for(const k in cen)L[k]=mix(cen[k],POS[layout()][k],z);
   c=[mix(mix(A.cx,INTRO.grownCx,g),S.cx,z),mix(A.cy,S.cy,z),mix(A.cz,S.cz,z),mix(A.cw,S.cw,z)];w=mix(A.w,S.w,z);
   cv.style.opacity=cl((it-INTRO.fade[0])/(INTRO.fade[1]-INTRO.fade[0])).toFixed(3);
   vp=z;fadeVeil();inIntro=true;
  }else if(inIntro){inIntro=false;vp=1;fadeVeil();cv.style.opacity=''}
  f('uShift',(L.u-.5)*2*asp,(.5-L.v)*2);f('uRoll',L.roll);f('uExp',Math.pow(2,EXPOSURE));
  const dA=S.drift*.12;
  f('uRes',W,H);f('uYaw',L.yaw);f('uPitch',L.pitch);f('uDist',S.dist/L.z);
  f('uRot',S.rx*R,S.ry*R,S.rz*R);
  f('uC',c[0]+M.c+dA*Math.sin(tDrift*.7),c[1]+dA*Math.sin(tDrift*.53+1),c[2]+dA*Math.sin(tDrift*.31+2),c[3]+dA*Math.sin(tDrift*.43+3));
  gl.uniform1i(U.uIter,S.iter);f('uPow',S.pow);f('uW',w+M.w);f('uBn',S.bn);f('uJb',S.jb);f('uSkip',0);
  const sg=S.flip?-1:1,el=S.cutEl*R,az=S.cutAz*R;
  f('uCut',S.cut);f('uCutN',sg*Math.cos(el)*Math.sin(az),sg*Math.sin(el),sg*Math.cos(el)*Math.cos(az));f('uCutD',sg*S.cutD);
  f('uEps',Math.pow(10,-2.2-1.6*S.detail));
  ['bg0','bg1','shell','p0','p1','p2','p3'].forEach(k=>f('u'+k[0].toUpperCase()+k.slice(1),...lin(S[k])));
  f('uLc',...lin(S.light).map(v=>v*LIGHT_GAIN));f('uGc',...lin(S.glowC));
  const la=(S.lAz+LT.az)*R,le=(S.lEl+LT.el)*R;f('uLd',Math.cos(le)*Math.sin(la),Math.sin(le),Math.cos(le)*Math.cos(la));
  f('uShellMix',S.shellMix);f('uFreq',S.freq);f('uOff',S.off);f('uItMix',S.itMix);f('uSpec',S.spec);f('uAO',S.ao);f('uGlow',S.glow);f('uShad',S.shad);f('uAmb',S.amb);f('uRim',S.rim);
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 // Morphing: dragging across the hero shifts the Julia constant c (pointer x) and the 4D slice w
 // (pointer y). The shape eases towards the new values, so it changes slowly, and keeps them.
 const M={c:0,w:0,tc:0,tw:0};
 // Light follows the mouse: once the page has fully loaded (after the intro), the pointer's
 // position in the window swings the key light around the object, up to ±70° sideways and ±30°
 // up/down from its saved direction. It eases there slowly (about 1.5s to catch up) and drifts
 // back when the pointer leaves the window. Mouse only. LIGHT_GAIN: the key light at 2x.
 const LT={az:0,el:0,taz:0,tel:0};
 const LIGHT_AZ=70,LIGHT_EL=30;
 const loaded=()=>!window.heroIntro||window.heroIntro.done;
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!loaded())return;
  LT.taz=(e.clientX/innerWidth-.5)*2*LIGHT_AZ;
  LT.tel=-(e.clientY/innerHeight-.5)*2*LIGHT_EL;
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>{LT.taz=0;LT.tel=0});
 const easeLight=dt=>{const a=1-Math.exp(-dt*2);LT.az+=(LT.taz-LT.az)*a;LT.el+=(LT.tel-LT.el)*a};
 const ease=k=>{const a=1-Math.exp(-k);M.c+=(M.tc-M.c)*a;M.w+=(M.tw-M.w)*a};
 // Only the image area takes the drag: on wide screens the right part of the hero (from 45% of
 // its width), and never over text (so it can still be selected), links, logo tiles or the intro
 // (the empty space beside the logo row and the style menu line still drags).
 const overText=(x,y)=>{
  let r=null;
  if(document.caretRangeFromPoint)r=document.caretRangeFromPoint(x,y);
  else if(document.caretPositionFromPoint){const c=document.caretPositionFromPoint(x,y);if(c){r=document.createRange();r.setStart(c.offsetNode,c.offset)}}
  if(!r||r.startContainer.nodeType!==3)return false;
  const t=r.startContainer,i=r.startOffset;
  for(const k of [i-1,i]){if(k<0||k>=t.length)continue;const g=document.createRange();g.setStart(t,k);g.setEnd(t,k+1);
   for(const b of g.getClientRects())if(x>=b.left-2&&x<=b.right+2&&y>=b.top&&y<=b.bottom)return true}
  return false;
 };
 const inImage=e=>{
  if(document.documentElement.classList.contains('is-intro')||document.querySelector('.julia-grab')||e.target.closest('a,button,.logos li,.intro,.julia-adjust'))return false;
  const b=hero.getBoundingClientRect();
  if(layout()==='wide'&&(e.clientX-b.left)/b.width<.45)return false;
  return !overText(e.clientX,e.clientY);
 };
 let pull=null;
 hero.addEventListener('pointerdown',e=>{
  if(e.button!==0||!inImage(e))return;
  pull={id:e.pointerId,x:e.clientX,y:e.clientY};hero.setPointerCapture(e.pointerId);hero.classList.add('is-morphing');e.preventDefault()});
 hero.addEventListener('pointermove',e=>{
  if(!pull){if(e.pointerType==='mouse')hero.classList.toggle('is-over-fractal',inImage(e));return}
  if(e.pointerId!==pull.id)return;
  M.tc=Math.max(-.3,Math.min(.3,M.tc+(e.clientX-pull.x)*.0006));
  M.tw=Math.max(-.45,Math.min(.45,M.tw+(e.clientY-pull.y)*.0008));
  pull.x=e.clientX;pull.y=e.clientY;
  if(reduce){ease(1);draw()}});
 const release=e=>{if(pull&&e.pointerId===pull.id){pull=null;hero.classList.remove('is-morphing')}};
 hero.addEventListener('pointerup',release);hero.addEventListener('pointercancel',release);
 hero.addEventListener('pointerleave',()=>hero.classList.remove('is-over-fractal'));
 function frame(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(visible&&!document.hidden){tDrift+=dt*S.drift*1.5;ease(dt*1.5);easeLight(dt);draw()}
  requestAnimationFrame(frame);
 }
 const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting});io.observe(hero);
 redraw=()=>{if(reduce)draw()};
 if(/adjust/.test(location.hash))adjust();
 if(reduce){draw();const ro=new ResizeObserver(draw);ro.observe(hero)}else requestAnimationFrame(frame);
})();
