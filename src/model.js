// Barber clippers (no maker's name, just the shop's logo), built entirely from code. y = up (blade end), z = front.
import * as THREE from 'three';
const {sin,cos,abs,pow,sign,PI,min,max,sqrt,exp}=Math;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const KEYS=[[-3.25,.50,.37,2.5],[-2.9,.585,.45,2.6],[-2.1,.635,.495,2.7],[-1.0,.60,.47,2.8],[.2,.625,.485,3],[1.1,.715,.50,3.3],[1.75,.79,.455,3.7],[2.4,.80,.33,4.2]];
function prof(y){let i=0;while(i<KEYS.length-2&&y>KEYS[i+1][0])i++;
  const g=j=>KEYS[max(0,min(KEYS.length-1,j))],a=g(i),b=g(i+1),h=b[0]-a[0],t=(y-a[0])/h;
  const m=(j,k)=>{const p=g(j-1),q=g(j+1);return(q[k]-p[k])/(q[0]-p[0])};
  const v=k=>{const t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*h*m(i,k)+(-2*t3+3*t2)*b[k]+(t3-t2)*h*m(i+1,k)};
  return{w:v(1),d:v(2),n:v(3),z:-.022*(y+.4)*(y+.4)+.03}}
const ring=(p,a,o=0)=>{const c=cos(a),s=sin(a),e=2/p.n;return[(p.w+o)*sign(c)*pow(abs(c),e),p.z+(p.d+o)*sign(s)*pow(abs(s),e)]};
const frontZ=(x,y)=>{const p=prof(y);return p.z+p.d*pow(max(0,1-pow(abs(x)/p.w,p.n)),1/p.n)};
function geo(pos,uv,idx){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function grid(nu,nv,f,flip){const p=[],u=[],x=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const r=f(i/nu,j/nv);p.push(r[0],r[1],r[2]);u.push(r[3]??r[0],r[4]??r[1])}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?x.push(a,c,b,b,c,d):x.push(a,b,c,b,d,c)}return geo(p,u,x)}
// spacing that puts more vertices at both ends, so edges round off cleanly
const ends=t=>{const s=.5-.5*cos(PI*t);return s*.75+t*.25};

function shell(y0,y1,a0){ // half housing, with wall thickness and a rounded parting line
  const T=.055,g=new THREE.Group(),N=88,M=110;
  const A=u=>a0+PI*ends(u),Y=v=>y0+(y1-y0)*ends(v);
  const round=(a,y)=>{const e=min(a-a0,a0+PI-a)*.55,q=min(y-y0,y1-y),r=.028,f=t=>t<r?r-sqrt(max(0,r*r-(r-t)*(r-t))):0;return-max(f(e),f(q))-.004};
  const outer=grid(N,M,(u,v)=>{const a=A(u),y=Y(v),r=ring(prof(y),a,round(a,y));return[r[0],y,r[1],a*.6,y]},true);
  const inner=grid(48,50,(u,v)=>{const a=a0+PI*u,y=y0+(y1-y0)*v,r=ring(prof(y),a,-T);return[r[0],y,r[1],a*.6,y]});
  const rims=[];
  for(const[a,f]of[[a0,false],[a0+PI,true]])rims.push(grid(1,60,(u,v)=>{const y=y0+(y1-y0)*v,r=ring(prof(y),a,-.032-(T-.032)*u);return[r[0],y,r[1]]},f));
  for(const[y,f]of[[y0,false],[y1,true]])rims.push(grid(48,1,(u,v)=>{const a=a0+PI*u,r=ring(prof(y),a,-.032-(T-.032)*v);return[r[0],y,r[1]]},f));
  return{outer,inner,rims}}
function band(y0,y1,o,r=.02,cap){ // closed ring of the body's own section, rounded edges
  return grid(128,24,(u,v)=>{const s=ends(v),y=y0+(y1-y0)*s,q=min(y-y0,y1-y),k=q<r?r-sqrt(max(0,r*r-(r-q)*(r-q))):0,a=2*PI*u,p=prof(y),t=ring(p,a,o-k);return[t[0],y,t[1],a*.6,y]},true)}
function plug(y,o,up){return grid(64,1,(u,v)=>{const t=ring(prof(y),2*PI*u,o),p=prof(y);return[t[0]*v,y,p.z+(t[1]-p.z)*v]},up)}

function plate(y0,y1,W){ // metal face plate that follows the housing's curve
  const H=.032,b=.03,r=W*.98;
  const hw=y=>{const q=min(y-y0,y1-y);const w=W*(1+.16*(y-y0)/(y1-y0));return q<r?w*sqrt(max(0,1-pow((r-q)/r,2))):w};
  const Y=v=>{const s=.5-.5*cos(PI*v);return y0+(y1-y0)*(s*.8+v*.2)};
  return grid(80,150,(u,v)=>{const y=Y(v),s=2*ends(ends(u))-1,h=max(hw(y),1e-4),x=s*h;
    const e=min(h-abs(x),min(y-y0,y1-y)*1.0+.0),k=e<b?sqrt(max(0,1-pow(1-e/b,2))):1;return[x,y,frontZ(x,y)-.006+H*k+0]})}

function toothed(hw,yb,yt,root,tip,n,duty,th,thTip){ // blade: solid plate + tapered, ground teeth
  const P=2*hw/n,s=new THREE.Shape();s.moveTo(-hw,yt);
  for(let i=0;i<n;i++){const x=-hw+i*P,g=P*(1-duty)/2,edge=i===0||i===n-1,t=tip-(edge?.05:0),l=x+(i===0?0:g),r=x+P-(i===n-1?0:g),c=(r-l)*.28;
    s.lineTo(l,root);s.lineTo(l+c*.55,t-.035);s.lineTo(l+c*1.25,t);s.lineTo(r-c*1.25,t);s.lineTo(r-c*.55,t-.035);s.lineTo(r,root);if(i<n-1){s.lineTo(r+g*.6,root-.02);s.lineTo(r+g*1.4,root-.02)}}
  s.lineTo(hw,yt);s.closePath();
  const G=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:1});
  const p=G.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=max(0,min(1,(y-yt)/(tip-yt)));p.setZ(i,p.getZ(i)*(1-k*(1-thTip/th)))}
  G.computeVertexNormals();
  const q=new THREE.Shape();rr(q,-hw,yb,2*hw,yt-yb,.05,true);
  const B=new THREE.ExtrudeGeometry(q,{depth:th,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:2});
  return[G,B]}
function rr(s,x,y,w,h,r,flatTop){const t=flatTop?.001:r;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-t);s.quadraticCurveTo(x+w,y+h,x+w-t,y+h);s.lineTo(x+t,y+h);s.quadraticCurveTo(x,y+h,x,y+h-t);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const ext=(s,d,b=.012,seg=4)=>new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:seg,curveSegments:24});
const box=(w,h,d,r=.03,b=.012)=>{const g=ext(rr(new THREE.Shape(),-w/2,-h/2,w,h,r),d,b);g.translate(0,0,-d/2+b);return g};
const lathe=(pts,n=72)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n);

function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const im=x.createImageData(w,h);draw(im.data,w,h);x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.anisotropy=8;return t}
const brushed=(rep)=>canvasTex(512,512,(d,w,h)=>{ // long scratches running up the metal
  const a=new Float32Array(w*h).fill(.5);
  for(let x=0;x<w;x++){const b=(rnd()-.5)*.13;for(let y=0;y<h;y++)a[y*w+x]+=b}
  for(let i=0;i<5200;i++){const x=rnd()*w|0,y=rnd()*h|0,l=40+rnd()*260|0,v=(rnd()-.5)*.2;for(let k=0;k<l;k++)a[((y+k)%h)*w+x]+=v*sin(PI*k/l)}
  for(let i=0;i<w*h;i++){const v=max(0,min(1,a[i]))*255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}},rep);
const grain=rep=>canvasTex(256,256,(d,w,h)=>{for(let i=0;i<w*h;i++){const v=105+rnd()*100;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}},rep);

export function studio(renderer){ // softboxes that the metal actually reflects
  const s=new THREE.Scene();s.background=new THREE.Color(.012,.013,.015);
  const L=(w,h,x,y,z,i,c=[1,1,1])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c[0]*i,c[1]*i,c[2]*i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)};
  L(3.2,9,-7,2.5,4,7,[1,.98,.95]);     // key softbox, left
  L(.7,10,7.5,1,1.5,16,[.93,.97,1]);   // thin strip, right edge
  L(7,2.6,0,8,2.5,6);                  // overhead
  L(1.1,8,-5,0,-7,11,[.93,.97,1]);     // back rim left
  L(1.6,8,5.5,2,-6,8);                 // back rim right
  L(5,1.2,1.5,-6.5,5,1.1);             // floor bounce
  {const g=new THREE.PlaneGeometry(13,13,10,10),q=g.attributes.position,c=[];for(let i=0;i<q.count;i++){const u=q.getX(i)/13+.5,v=q.getY(i)/13+.5,k=.03+1.75*pow(max(0,1-u),2.3)*(.25+.75*v)+.28*pow(v,3);c.push(k,k*.995,k*.98)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));m.position.set(1.5,1.5,10);s.add(m)} // big front card, bright left to dark right
  const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.012,.1,60).texture;p.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return t}

export async function build(breathe=async()=>{},logoURL='media/logo-decal.webp'){
  const ASPECT=2.3244;
  seed=7;const root=new THREE.Group(),parts=[];
  const br=brushed([1.5,.3]),brX=brushed([1.6,.7]),gr=grain([9,9]);await breathe();
  const P=o=>new THREE.MeshPhysicalMaterial(o);
  const M={
    black:P({color:0x17181b,metalness:.82,roughness:.4,bumpMap:gr,bumpScale:.12,roughnessMap:gr,clearcoat:.25,clearcoatRoughness:.35}),
    inner:P({color:0x1b1d20,metalness:0,roughness:.62,side:THREE.DoubleSide}),
    plate:P({color:0xd2d4d7,metalness:1,roughness:.5,roughnessMap:br,bumpMap:br,bumpScale:.3,anisotropy:.8}),
    steel:P({color:0xc6c9cd,metalness:1,roughness:.55,roughnessMap:brX,bumpMap:brX,bumpScale:.2,anisotropy:.55}),
    blade:P({color:0xa9adb2,metalness:1,roughness:.44,roughnessMap:brX,bumpMap:brX,bumpScale:.1}),
    cutter:P({color:0x6f747a,metalness:1,roughness:.40,roughnessMap:brX,bumpMap:brX,bumpScale:.1}),
    screw:P({color:0xb4b8bd,metalness:1,roughness:.24}),
    dark:P({color:0x050506,metalness:.2,roughness:.7}),
    red:P({color:0xd00c16,metalness:.9,roughness:.24,clearcoat:.6,clearcoatRoughness:.12}),
    copper:P({color:0xc8703a,metalness:1,roughness:.3}),
    brass:P({color:0xd3a550,metalness:1,roughness:.26}),
    wrap:P({color:0x23262b,metalness:.1,roughness:.38,clearcoat:.5,clearcoatRoughness:.25}),
    pcb:P({color:0x145238,metalness:.1,roughness:.42,clearcoat:.5,clearcoatRoughness:.2})};
  const mesh=(g,m,to,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o};
  // each part pivots about its own centre c; t = travel, r = turn when burst, d = stagger
  const part=(name,c,t,r,d)=>{const pivot=new THREE.Group(),g=new THREE.Group();pivot.position.set(...c);g.position.set(-c[0],-c[1],-c[2]);pivot.add(g);root.add(pivot);parts.push({name,o:pivot,c:new THREE.Vector3(...c),t:new THREE.Vector3(...t),r,d});return g};

  // screw: chamfered head, star recess, threaded shank
  const star=new THREE.Path();for(let i=0;i<=96;i++){const a=i/96*2*PI,r=.040+.0065*cos(6*a);star[i?'lineTo':'moveTo'](r*cos(a),r*sin(a))}
  const hs=new THREE.Shape();hs.absarc(0,0,.082,0,2*PI);hs.holes.push(star);
  const headG=new THREE.ExtrudeGeometry(hs,{depth:.022,bevelEnabled:true,bevelThickness:.012,bevelSize:.008,bevelOffset:-.008,bevelSegments:4,curveSegments:40});
  const th=[];for(let i=0;i<=26;i++)th.push([i%2?.030:.043,-.02-i*.0125]);th.push([.012,-.38],[0,-.40]);const shankG=lathe(th,28);shankG.rotateX(PI/2);
  const floorG=new THREE.CircleGeometry(.05,24);
  const screw=(to,x,y,z,s=1,len=1)=>{const g=new THREE.Group();mesh(headG,M.screw,g);mesh(floorG,M.dark,g,0,0,.004);const k=mesh(shankG,M.screw,g);k.scale.z=len;g.position.set(x,y,z);g.scale.setScalar(s);to.add(g);return g};

  // housing
  const Y0=-3.2,Y1=1.78;
  const F=shell(Y0,Y1,0),R=shell(Y0,Y1,PI);await breathe();
  const front=part('front',[0,-.7,.3],[-1.32,-.55,.9],[.05,-.5,.05],.12),rear=part('rear',[0,-.7,-.3],[1.32,-.55,-.7],[-.05,.42,-.05],.12);
  for(const[S,to]of[[F,front],[R,rear]]){mesh(S.outer,M.black,to);mesh(S.inner,M.inner,to);S.rims.forEach(r=>mesh(r,M.inner,to))}
  const boss=lathe([[.045,0],[.045,.3],[.085,.3],[.085,0]],28);boss.rotateX(PI/2);
  for(const[x,y]of[[.36,1.3],[-.36,1.3],[.3,-2.75],[-.3,-2.75]])mesh(boss,M.inner,rear,x,y,prof(y).z-prof(y).d*.84);
  for(const y of[.35,-.25,-2.1]){const p=prof(y),s=new THREE.Shape();s.moveTo(-p.w*.86,0);s.lineTo(p.w*.86,0);s.lineTo(p.w*.7,-p.d*.72);s.lineTo(-p.w*.7,-p.d*.72);const h=new THREE.Path();h.absarc(0,.02,.36,PI,2*PI);s.holes.length=0;
    const rib=new THREE.Shape();rib.moveTo(-p.w*.88,-.02);rib.lineTo(-.36,-.02);rib.absarc(0,-.02,.36,PI,2*PI,false);rib.lineTo(p.w*.88,-.02);rib.lineTo(p.w*.74,-p.d*.8);rib.lineTo(-p.w*.74,-p.d*.8);
    const g=new THREE.ExtrudeGeometry(rib,{depth:.035,bevelEnabled:false,curveSegments:24});g.rotateX(PI/2);mesh(g,M.inner,rear,0,y,p.z)}
  mesh(plate(-2.55,1.5,.485),M.plate,front);
  const LW=.93,LH=LW/ASPECT,ly=-.42,logoG=grid(48,24,(u,v)=>{const x=(u-.5)*LW,y=ly+(v-.5)*LH;return[x,y,frontZ(x,y)+.0275,u,v]});
  const tx=await new THREE.TextureLoader().loadAsync(logoURL).catch(()=>null);
  if(tx){tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const o=mesh(logoG,P({map:tx,transparent:true,metalness:0,roughness:.5,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:.32,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),front);o.castShadow=false}await breathe();
  // thumb switch in its slot
  const sy=.72,sz=frontZ(0,sy)+.022;
  const slot=new THREE.Mesh(ext(rr(new THREE.Shape(),-.115,-.33,.23,.66,.114),.02,.006),M.dark);slot.position.set(0,sy,sz-.004);front.add(slot);
  const lip=new THREE.Shape();rr(lip,-.135,-.35,.27,.70,.134);const lh=new THREE.Path();rr(lh,-.112,-.327,.224,.654,.111);lip.holes.push(lh);mesh(ext(lip,.03,.006),M.steel,front,0,sy,sz-.002);
  const knob=new THREE.Group();knob.position.set(0,sy+.1,sz+.045);front.add(knob);mesh(box(.185,.33,.09,.09,.022),M.black,knob);
  for(let i=-3;i<=3;i++)mesh(box(.125,.014,.03,.006,.004),M.black,knob,0,i*.034,.05);

  // end cap with charge contacts
  const cap=part('cap',[0,-3.3,0],[0,-1.15,.1],[-.75,.25,0],.2);
  mesh(grid(128,28,(u,v)=>{const p=prof(Y0),a=2*PI*u,k=v*PI/2,s=cos(k)*.985+.0,y=Y0-.012-.17*sin(k),q={...p,w:p.w*pow(s,.45)-.004,d:p.d*pow(s,.45)-.004};const t=ring(q,a);return[v===1?0:t[0],y,v===1?p.z:t[1],a*.6,y]}),M.black,cap);
  mesh(plug(Y0-.012,-.006,true),M.inner,cap);
  for(const x of[-.1,.1]){const c=mesh(lathe([[0,0],[.034,0],[.034,.012],[.026,.02],[0,.02]],28),M.brass,cap,x,Y0-.180,prof(Y0).z);c.rotation.x=PI}

  // red accent ring, steel collar
  const redP=part('ring',[0,1.83,0],[0,.55,0],[.22,.1,0],.08);mesh(band(1.785,1.862,.012,.018),M.red,redP);mesh(band(1.785,1.862,-.05,.004),M.red,redP);mesh(plug(1.80,-.045,true),M.inner,redP);mesh(plug(1.85,-.045,false),M.inner,redP);
  const col=part('collar',[0,2.1,0],[0,1.02,0],[.16,.2,0],.06);
  mesh(band(1.868,2.34,-.002,.03),M.steel,col);mesh(plug(2.335,-.028,false),M.screw,col);mesh(plug(1.872,-.028,true),M.inner,col);
  await breathe();

  // blades: wide fixed blade behind, sliding cutter in front, held by a clamp and two screws
  const zc=prof(2.34).z;
  const fb=part('fixed',[0,2.8,zc-.1],[0,2.75,-.25],[-.28,.18,.03],0);toothed(.89,2.2,2.86,2.93,3.24,29,.62,.12,.03).forEach(g=>mesh(g,M.blade,fb,0,0,zc-.16));
  const mb=part('moving',[0,2.8,zc+.05],[0,1.8,.2],[-.2,-.12,-.03],.03);toothed(.70,2.36,2.80,2.88,3.13,25,.56,.085,.022).forEach(g=>mesh(g,M.cutter,mb,0,0,zc-.03));
  const cl=part('clamp',[0,2.5,zc+.1],[0,1.28,.75],[.12,.15,0],.05);
  const cs=new THREE.Shape();cs.moveTo(-.60,2.36);cs.lineTo(.60,2.36);cs.quadraticCurveTo(.65,2.36,.64,2.41);cs.lineTo(.56,2.60);cs.quadraticCurveTo(.54,2.65,.48,2.65);cs.lineTo(-.48,2.65);cs.quadraticCurveTo(-.54,2.65,-.56,2.60);cs.lineTo(-.64,2.41);cs.quadraticCurveTo(-.65,2.36,-.60,2.36);
  mesh(ext(cs,.075,.016),M.black,cl,0,0,zc+.075);
  [-1,1].forEach((s,i)=>screw(part('bs'+i,[s*.36,2.5,zc+.14],[s*.62,1.55,1.0],[.5,s*.6,s*2.2],0),s*.36,2.5,zc+.142,1.05,.6));

  // taper lever
  const lv=part('lever',[.84,1.5,0],[.62,1.0,.3],[.2,.5,-.35],.05);
  const lx=prof(1.45).w-.005,ls=new THREE.Shape();ls.absarc(0,0,.15,-.35,PI+.1,false);ls.bezierCurveTo(-.17,-.4,-.1,-.7,-.075,-1.02);ls.absarc(.0,-1.04,.075,PI,2*PI,false);ls.bezierCurveTo(.07,-.7,.12,-.4,.141,-.05);
  const lg=ext(ls,.055,.014,5);lg.rotateY(PI/2);{const p=lg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)-.10*pow(max(0,min(1,-y/1.1)),1.6))}lg.computeVertexNormals()}
  mesh(lg,M.screw,lv,lx+.035,1.5,-.02);{const s=screw(lv,lx+.09,1.5,-.02,1.15,.8);s.rotation.y=PI/2}
  mesh(lathe([[0,0],[.1,0],[.1,.07],[0,.07]],32).rotateZ(-PI/2),M.screw,lv,lx-.02,1.5,-.02);
  await breathe();

  // motor: steel can, copper windings, end bell, shaft and cam
  const mo=part('motor',[0,1,0],[0,.52,.35],[.12,.9,.1],.1);const mz=prof(1).z;
  mesh(lathe([[0,.62],[.30,.62],[.335,.65],[.335,1.34],[.325,1.375],[.29,1.39],[.13,1.39],[.13,1.43],[.115,1.445],[0,1.445]],96),M.steel,mo,0,0,mz);
  for(const y of[.72,1.28])mesh(new THREE.TorusGeometry(.334,.007,10,96).rotateX(PI/2),M.screw,mo,0,y,mz);
  const cu=[[.2,.46]];for(let i=0;i<=22;i++)cu.push([i%2?.300:.287,.465+i*.0068]);cu.push([.2,.62]);mesh(lathe(cu,72),M.copper,mo,0,0,mz);
  mesh(lathe([[0,.36],[.25,.36],[.30,.375],[.318,.40],[.318,.455],[.30,.468],[0,.468]],72),M.wrap,mo,0,0,mz);
  for(const x of[-.14,.14])mesh(box(.07,.12,.014,.01,.004),M.brass,mo,x,.32,mz);
  mesh(lathe([[0,1.44],[.075,1.44],[.075,1.465],[.06,1.48],[0,1.48]],32),M.brass,mo,0,0,mz);mesh(lathe([[0,1.4],[.036,1.4],[.036,1.72],[.028,1.735],[0,1.735]],32),M.screw,mo,0,0,mz);
  mesh(lathe([[0,1.54],[.12,1.54],[.13,1.55],[.13,1.63],[.12,1.64],[0,1.64]],48),M.steel,mo,.02,0,mz);

  // battery and control board
  const ba=part('battery',[0,-1.5,0],[0,-1.55,.35],[.1,.5,-.12],.16);const bz=prof(-1.5).z-.06;
  mesh(lathe([[0,-2.24],[.25,-2.24],[.268,-2.225],[.27,-2.2],[.27,-.86],[.268,-.835],[.25,-.82],[.19,-.82]],72),M.wrap,ba,0,0,bz);
  mesh(lathe([[.19,-.822],[.18,-.815],[.1,-.815],[.095,-.78],[.08,-.77],[0,-.77]],48),M.screw,ba,0,0,bz);mesh(lathe([[0,-2.255],[.2,-2.255],[.21,-2.238]],48),M.screw,ba,0,0,bz);
  const pc=part('board',[0,-.35,.25],[0,-.62,.75],[-.1,.35,.08],.14);const pz=.30;
  mesh(box(.5,.95,.03,.04,.004),M.pcb,pc,0,-.35,pz);
  for(const[x,y,w,h,d]of[[-.08,-.2,.17,.17,.045],[.13,-.52,.12,.18,.05],[-.12,-.62,.1,.1,.06]])mesh(box(w,h,d,.008,.006),M.wrap,pc,x,y,pz+.035);
  const pad=box(.022,.04,.012,.003,.002);for(let i=0;i<5;i++)for(const s of[-1,1]){const o=mesh(pad,M.brass,pc,-.08+s*.1,-.26+i*.03,pz+.02);o.rotation.z=PI/2}
  for(let i=0;i<6;i++)mesh(pad,M.brass,pc,-.15+i*.06,.07,pz+.018);
  for(const[x,y]of[[.16,-.1],[.16,-.2],[.05,-.42],[-.02,-.75],[.08,-.75],[.18,-.75]])mesh(box(.05,.028,.024,.004,.003),M.screw,pc,x,y,pz+.022);

  // housing screws (go in from behind)
  [[.36,1.3],[-.36,1.3],[.3,-2.75],[-.3,-2.75]].forEach(([x,y],i)=>{const p=prof(y),z=p.z-p.d*.93;const g=part('hs'+i,[x,y,z],[(x>0?.62:2.55),(y>0?.55:-.75),(x>0?.9:.2)],[.7,(x>0?-.9:.7),2.4],.02);const s=screw(g,x,y,z,.85,.7);s.rotation.y=PI});
  return{root,parts,moving:mb}}
