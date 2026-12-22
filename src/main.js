import {create} from './stage.js';
export async function start({box,deal,head,canvas,onFail}){
  const wait=()=>new Promise(r=>setTimeout(r)); // build in small steps so scrolling never stalls
  const S=await create(canvas,{breathe:wait,dpr:2});
  const want={top:0,bottom:0};let W=0,H=0,top=0,len=1,dpr=2;
  const pin=canvas.parentElement;
  const measure=()=>{const w=pin.clientWidth,h=pin.clientHeight;if(!w||!h)return;const b=box.getBoundingClientRect();top=b.top+scrollY;len=Math.max(1,box.offsetHeight-h);if(w!==W||h!==H){W=w;H=h;S.size(w,h,dpr)}want.top=head.offsetHeight+10;want.bottom=h-deal.offsetTop+10;dirty=true;wake()};
  let cur=0,last=0,dirty=true,raf=0,seen=true,dead=false,buzzT=-1,done=false,slow=0,n=0;
  const target=()=>Math.min(1,Math.max(0,(scrollY-top)/len));
  const BUZZ=.8,REARM=.76;
  function frame(now){raf=0;if(dead||!seen){last=0;return}
    const dt=last?Math.min(.1,(now-last)/1000):.016,was=last;last=now;
    const t=target(),d=t-cur;cur=Math.abs(d)<.0002?t:cur+d*(1-Math.exp(-dt*14)); // tight follow, no jitter
    for(const k of['top','bottom']){const g=want[k]-S.inset[k];if(Math.abs(g)<.5)S.inset[k]=want[k];else{S.inset[k]+=g*(1-Math.exp(-dt*12));dirty=true}}
    // one second of buzz once it is back together, then the button lands
    if(cur>=BUZZ&&buzzT<0&&!done)buzzT=now;
    if(cur<REARM&&(buzzT>=0||done)){buzzT=-1;done=false;deal.classList.remove('on')}
    let b=0;if(buzzT>=0){b=(now-buzzT)/1000;if(b>=1){buzzT=-1;b=0;done=true;deal.classList.add('on')}}
    if(cur>.985&&!done){done=true;buzzT=-1;b=0;deal.classList.add('on')} // fast flick: never miss the button
    const moving=cur!==t||b>0||dirty;
    const easing=['top','bottom'].some(k=>S.inset[k]!==want[k]);if(moving){dirty=easing;S.pose(cur,b);S.draw()}
    if(was&&moving){n++;slow+=(now-was);if(n===24){const a=slow/n;n=0;slow=0;if(a>95&&dpr<=1){fail();return}if(a>30&&dpr>1){dpr=dpr>1.5?1.5:1;S.size(W,H,dpr);dirty=true}}}
    if(moving||buzzT>=0||dirty)raf=requestAnimationFrame(frame);else last=0}
  function wake(){if(!raf&&seen&&!dead)raf=requestAnimationFrame(frame)}
  function fail(){if(dead)return;dead=true;cancelAnimationFrame(raf);onFail()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
  measure();Object.assign(S.inset,want);cur=target();S.pose(cur);await S.warm();S.draw();
  box.classList.add('live3');dirty=true;
  addEventListener('scroll',wake,{passive:true});addEventListener('resize',measure);new ResizeObserver(measure).observe(document.body);
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen){dirty=true;wake()}}).observe(box);
  wake();window.__clip=()=>({cur,dpr,done,buzz:buzzT>=0,dead})}
