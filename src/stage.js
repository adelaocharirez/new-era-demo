import * as THREE from 'three';
import {build,studio} from './model.js';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=t=>{t=cl(t);return t*t*t*(t*(6*t-15)+10)},seg=(p,a,b)=>ss((p-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t;
export async function create(canvas,{breathe,dpr=2,keep=false,logo}={}){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:keep});
  r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(22,1,1,80);
  scene.environment=studio(r);await breathe?.();
  const C=await build(breathe,logo);const spin=new THREE.Group();spin.add(C.root);C.root.position.y=.05;scene.add(spin);
  const key=new THREE.DirectionalLight(0xfff6ea,1.5);key.position.set(-5,6,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-4,right:4,top:6.5,bottom:-6.5,near:1,far:24});key.shadow.radius=4;key.shadow.bias=-.0006;key.shadow.normalBias=.012;scene.add(key);
  let aspect=1;const view={h:844},inset={top:0,bottom:0};
  const size=(w,h,d=dpr)=>{aspect=w/h;view.h=h;r.setPixelRatio(Math.min(d,window.devicePixelRatio||1,dpr));r.setSize(w,h,false);cam.aspect=aspect;cam.updateProjectionMatrix()};
  const pose=(p,buzz=0)=>{ // p: 0..1 through the scene. Pure function of p, so it runs the same backwards.
    const turn=seg(p,0,.3),out=seg(p,.16,.46),back=seg(p,.56,.78),E=out*(1-back);
    spin.rotation.set(mix(.10,.06,turn)+E*.05,mix(-1.15,-.42,turn)+.55*seg(p,.2,.6)-.6*seg(p,.6,.8),mix(-.34,-.2,turn)*(1-E*.93),'YXZ');
    for(const q of C.parts){const e=ss((E-q.d)/(1-.2));q.o.position.set(q.c.x+q.t.x*e,q.c.y+q.t.y*e,q.c.z+q.t.z*e);q.o.rotation.set(q.r[0]*e,q.r[1]*e,q.r[2]*e)}
    if(buzz){C.moving.position.x=Math.sin(buzz*171)*.03;spin.rotation.z+=Math.sin(buzz*133)*.0022;spin.position.x=Math.sin(buzz*149)*.006}else{C.moving.position.x=0;spin.position.x=0}
    // frame the clippers inside the clear space between the header and the price panel
    const L=1-Math.pow(1-E,2.4),free=Math.max(120,view.h-inset.top-inset.bottom),k=view.h/free,H=mix(7.35,11.3,L)*k,W=mix(3.3,5.0,L),f=Math.tan(cam.fov*Math.PI/360);
    const D=Math.max(H/(2*f),W/(2*f*aspect)),unit=2*f*D/view.h,mid=mix(-.05,.72,L);
    cam.position.set(0,mid-(inset.bottom-inset.top)/2*unit,D);cam.lookAt(0,cam.position.y,0)};
  return{r,scene,cam,spin,inset,pose,size,parts:C.parts,draw:()=>r.render(scene,cam),warm:()=>r.compileAsync(scene,cam)}}
