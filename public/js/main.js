/* Jordana Stockmans – Systemische Beratung
   Startseite: Scroll-Effekte, Akkordeons, Sprungmarken und rankender Eukalyptus (SVG).
   Das mobile Menü steckt in nav.js (für alle Seiten). */
(()=>{

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mqMob = matchMedia('(max-width:700px)');

/* ---------- Accordions (Angebote, Fragen): one item open per list ----------
   Closed texts are hidden="until-found": screen readers skip them, and the browser's
   find-in-page still finds them and opens the item (beforematch). */
const inner = it=>it.querySelector('.body>div');
function setItem(it,o){
  it.firstElementChild.setAttribute('aria-expanded',String(o));
  const d=inner(it);
  if(o){d.removeAttribute('hidden');it.classList.add('on');return}
  if(!it.classList.contains('on')) return;
  it.classList.remove('on');
  /* hide once the close animation has run */
  setTimeout(()=>{if(!it.classList.contains('on')) d.setAttribute('hidden','until-found')},reduce?0:600);
}
document.querySelectorAll('.list').forEach(list=>{
  const items=[...list.querySelectorAll('.item')];
  const open=it=>{const was=it.classList.contains('on');items.forEach(x=>setItem(x,false));if(!was)setItem(it,true)};
  items.forEach(it=>{
    inner(it).setAttribute('hidden','until-found');
    inner(it).addEventListener('beforematch',()=>{if(!it.classList.contains('on'))open(it)});
  });
  list.addEventListener('click',e=>{const b=e.target.closest('.item>button');if(b)open(b.parentElement)});
});

const navList = document.querySelector('.links');
const navLinks = [...document.querySelectorAll('.links a')];
let curLink = null;
/* the highlight pill (.links::before) is moved to the current link's box */
function placePill(){
  if(!navList) return;
  if(!curLink || !curLink.offsetWidth){navList.classList.remove('has');return}
  const wasHidden = !navList.classList.contains('has');
  /* coming from "no section" (hero): appear in place instead of sliding in from the left */
  if(wasHidden) navList.classList.add('snap');
  navList.style.setProperty('--px', curLink.parentElement.offsetLeft+'px');
  navList.style.setProperty('--pw', curLink.offsetWidth+'px');
  navList.classList.add('has');
  if(wasHidden){navList.offsetWidth; navList.classList.remove('snap')}
}
/* active link follows the dominant section (set in update) */
let pillHold = false;
function setCur(id){
  if(pillHold) id='';
  curLink = null;
  navLinks.forEach(a=>{
    const on = a.getAttribute('href')==='#'+id;
    a.classList.toggle('cur', on);
    if(on){a.setAttribute('aria-current','location');curLink=a} else a.removeAttribute('aria-current');
  });
  placePill();
}
/* link widths change once the web font has loaded and on resize */
if(document.fonts) document.fonts.ready.then(placePill);
addEventListener('resize', placePill);
/* "back to top" (brand): the pill only fades out, it does not tour the sections passed on the way up.
   Released at the top, or as soon as the reader scrolls on their own. */
function releasePill(){if(!pillHold) return; pillHold=false; setCur(lastF?lastF.id:'')}
['wheel','touchstart','keydown'].forEach(t=>addEventListener(t,releasePill,{passive:true}));

/* reveal: also everything above the viewport (e.g. after a reload mid-page), so nothing stays hidden */
const rev = new IntersectionObserver(es=>es.forEach(en=>{
  if(en.isIntersecting || en.boundingClientRect.bottom<0){en.target.classList.add('in');rev.unobserve(en.target)}
}),{rootMargin:'0px 0px -10% 0px'});
document.querySelectorAll('[data-r]').forEach(el=>rev.observe(el));

/* ---------- Scroll: scene recedes into a soft frosted background ---------- */
const heroIn = document.querySelector('.hero-in');
const sceneEl = document.getElementById('scene'), tint = document.getElementById('tint');
let prog = 0;
let lastF=null, lastE=-1, lastT=-1;
const bandOp=[];
const bands=[...document.querySelectorAll('section.band')];
const secs=[...document.querySelectorAll('main > section')];
const trail=document.querySelector('.trail'), stem=trail&&trail.querySelector('.stem');
const ease=x=>x*x*(3-2*x);
/* One pass per frame: every layout read first, then every style write, so the browser
   never has to recalculate styles mid-frame (that forced work was a cause of scroll jank). */
function update(){
  const h=innerHeight, y=scrollY;
  /* --- read --- */
  let best=null, bestVis=-1;
  secs.forEach(sec=>{
    const r=sec.getBoundingClientRect();
    const v=Math.max(0,Math.min(r.bottom,h)-Math.max(r.top,0));
    if(v>bestVis){bestVis=v;best=sec}
  });
  const bandBottoms=bands.map(b=>b.getBoundingClientRect().bottom/h);
  const tr=stem&&!reduce?trail.getBoundingClientRect():null;
  /* --- write: scene recedes into a soft frosted background --- */
  prog=Math.min(1,Math.max(0,y/(h*.9)));
  const e=1-Math.pow(1-prog,2);
  if(e!==lastE){
    lastE=e;
    tint.style.opacity=e.toFixed(3);
    /* the vines recede with a fade and a slight zoom: both are done by the compositor.
       (An animated blur here had to repaint and re-blur the whole picture every frame.)
       Once the white layer fully covers them, they are not drawn at all. */
    if(vineBox){
      vineBox.style.visibility = e>=1 ? 'hidden' : 'visible';
      if(e<1){vineBox.style.opacity=(1-.55*e).toFixed(3);vineBox.style.transform=`scale(${(1+e*.04).toFixed(4)})`}
    }
  }
  const t=Math.min(1,y/(h*.5));
  if(t!==lastT){
    lastT=t;
    heroIn.style.opacity=1-t;
    heroIn.style.transform=`translateY(${t*-30}px)`;
  }
  /* focus: the section being left fades gently once its lower edge rises from 50% to 15%
     of the screen height, i.e. only when its last lines are near the top and the next
     section fills the screen; never below 90% opacity, so even the grey small print keeps
     a contrast of 4.5:1 (WCAG AA). Only changed values are written. */
  bands.forEach((b,i)=>{
    const k=Math.min(1,Math.max(0,(.5-bandBottoms[i])/.35));
    const o=(1-.1*ease(k)).toFixed(3);
    if(bandOp[i]!==o){bandOp[i]=o;b.firstElementChild.style.opacity=o}
  });
  if(pillHold && y<2) releasePill();
  if(best!==lastF){
    lastF=best;
    setCur(best?best.id:'');
    tint.classList.toggle('sage', !!best && best.classList.contains('band') && !best.dataset.follow);
  }
  /* Arbeitsweise: the stem grows as the reader moves down the path */
  if(tr) stem.style.setProperty('--grow',Math.min(1,Math.max(0,(h*.62-tr.top)/tr.height)).toFixed(3));
  if(wakeVines) wakeVines();
}
let wakeVines=null;
if(stem&&reduce) stem.style.setProperty('--grow','1');
let ticking=false;
const queue=()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update()})}};
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',queue);

/* the frosted glow behind "Gut zu wissen" only animates while it is on screen */
const glow=document.querySelector('.know-wrap');
if(glow) new IntersectionObserver(([en])=>glow.classList.toggle('live',en.isIntersecting),{rootMargin:'200px 0px'}).observe(glow);

/* ---------- Eucalyptus vines (2D, SVG) ----------
   A few eucalyptus tendrils creep in from the edges of the screen and frame the hero:
   each stem grows from the edge, its round leaves unfold in pairs as the stem reaches
   them, and the tip ends in a small curl. Afterwards the tendrils sway slowly and the
   leaves stir. Everything is drawn once as SVG (no library); the motion is plain CSS
   animation, the pointer and scroll only shift the tendrils a little.
   Reduced motion: the finished picture, without growth or swaying. */
const NS='http://www.w3.org/2000/svg';
const mk=(tag,at,parent)=>{const el=document.createElementNS(NS,tag);for(const k in at)el.setAttribute(k,at[k]);if(parent)parent.appendChild(el);return el};
/* round juvenile eucalyptus leaf, base at 0,0, pointing up (same shape as the logo) */
const LEAF='M0 0C6.5-2.6 9.6-9 6.8-14.6 4.6-19-4.6-19-6.8-14.6-9.6-9-6.5-2.6 0 0Z';
const LEAF_H=18;
const TAU=Math.PI*2;
/* stem growth: eases out, so each tendril slows as it arrives; leaves follow the same curve */
const growE=x=>1-Math.pow(1-x,2.2);
const growInv=y=>1-Math.pow(1-y,1/2.2);
const linearEase=(()=>{const s=[];for(let i=0;i<=24;i++)s.push(growE(i/24).toFixed(4));return `linear(${s.join(',')})`})();
const hasLinear=window.CSS&&CSS.supports&&CSS.supports('animation-timing-function','linear(0,1)');

/* Layouts in units u (1u ≈ 1% of the smaller screen side). Each tendril: root on the edge
   (fractions of the screen), heading (deg, 0 = right, 90 = down), length, how much it
   meanders, which way the tip curls, its depth (parallax, shade) and side shoots.
   Lengths are the most a tendril may grow: each is shortened as needed so that it keeps
   clear of the hero text (see keepOut). */
const LAYOUTS={
  wide:[
    {at:[0,.92],dir:-66,len:64,amp:.022,waves:1.3,ph:.4,curl:1,depth:1,start:.2,
      shoots:[{s:.34,dir:56,len:24,amp:.03,waves:1,ph:2,curl:-1},{s:.62,dir:-62,len:17,amp:.03,waves:.8,ph:1,curl:-1}]},
    {at:[.9,0],dir:118,len:58,amp:.026,waves:1.1,ph:2.6,curl:1,depth:.75,start:.9,
      shoots:[{s:.42,dir:-55,len:20,amp:.03,waves:.9,ph:.3,curl:1}]},
    {at:[1,.84],dir:-160,len:40,amp:.03,waves:1,ph:1.2,curl:1,depth:.55,start:1.5,
      shoots:[{s:.5,dir:58,len:13,amp:.03,waves:.8,ph:1.4,curl:1}]},
    {at:[0,.14],dir:24,len:38,amp:.03,waves:1,ph:1.8,curl:1,depth:.6,start:1.1,
      shoots:[{s:.46,dir:62,len:14,amp:.03,waves:.8,ph:.6,curl:-1}]},
    {at:[.68,1],dir:-98,len:24,amp:.035,waves:.9,ph:2.4,curl:-1,depth:.45,start:2,shoots:[]}
  ],
  tall:[
    {at:[0,.2],dir:8,len:46,amp:.03,waves:1.1,ph:3.6,curl:1,depth:1,start:.2,
      shoots:[{s:.38,dir:-70,len:16,amp:.03,waves:.8,ph:1,curl:1}]},
    {at:[1,.9],dir:-150,len:44,amp:.028,waves:1.2,ph:.9,curl:1,depth:.8,start:.8,
      shoots:[{s:.45,dir:62,len:16,amp:.03,waves:.8,ph:2,curl:-1}]},
    {at:[.08,1],dir:-72,len:26,amp:.04,waves:.8,ph:2,curl:1,depth:.55,start:1.4,shoots:[]},
    {at:[1,.13],dir:172,len:30,amp:.03,waves:1,ph:2.2,curl:-1,depth:.6,start:1.1,shoots:[]},
    {at:[0,.62],dir:-18,len:18,amp:.04,waves:.8,ph:.8,curl:-1,depth:.45,start:1.8,shoots:[]}
  ]
};

let vineBox=null, vineSets=[], built=false, vineW=0, vineH=0;
let mx=0,my=0,tx=0,ty=0,sp=0,moving=false;
const rand=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;

/* walk along a meandering curve; the last stretch winds into a tightening curl */
function walk(x,y,deg,len,amp,waves,ph,curl,u){
  const ds=.4, n=Math.ceil(len/ds), curlL=Math.min(13,len*.32);
  const pts=[]; let a=deg*Math.PI/180;
  for(let i=0;i<=n;i++){
    const s=i*ds;
    pts.push({x,y,a,s});
    let k=amp*Math.sin(TAU*waves*s/len+ph);
    const c=(s-(len-curlL))/curlL;
    if(c>0) k+=curl*(.04+.75*Math.pow(c,2.4));
    a+=k*ds; x+=Math.cos(a)*ds*u; y+=Math.sin(a)*ds*u;
  }
  return pts;
}
/* tapered stem outline around the centre line */
function stemOutline(pts,w0,w1){
  const L=pts[pts.length-1].s, l=[], r=[];
  pts.forEach(p=>{const w=(w0+(w1-w0)*Math.pow(p.s/L,.8))/2, nx=-Math.sin(p.a)*w, ny=Math.cos(p.a)*w;
    l.push(`${(p.x+nx).toFixed(1)} ${(p.y+ny).toFixed(1)}`); r.push(`${(p.x-nx).toFixed(1)} ${(p.y-ny).toFixed(1)}`)});
  return 'M'+l.join('L')+'L'+r.reverse().join('L')+'Z';
}
const line=pts=>'M'+pts.map(p=>`${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L');

/* Areas the tendrils keep clear of, in screen coordinates as at the top of the page:
   every line of the hero text and each button (plus room for the leaves, lf), and the
   navigation bar. Measured per line, so a tendril may reach beside a short line. */
function keepOut(u){
  const out=[], dy=scrollY+Math.min(1,scrollY/(innerHeight*.5))*30, gap=2*u;
  const add=(r,dy,p,lf)=>{if(r.width&&r.height)out.push({l:r.left-p,t:r.top+dy-p,r:r.right+p,b:r.bottom+dy+p,lf})};
  const rg=document.createRange();
  heroIn.querySelectorAll('h1,p').forEach(el=>{rg.selectNodeContents(el);for(const r of rg.getClientRects())add(r,dy,gap,true)});
  heroIn.querySelectorAll('.acts>a').forEach(a=>add(a.getBoundingClientRect(),dy,gap,true));
  const nav=document.querySelector('.nav');
  if(nav) add(nav.getBoundingClientRect(),0,u,false);
  return out;
}
const hits=(pts,zones,reach)=>pts.some(p=>zones.some(q=>{const m=q.lf?reach:0;return p.x>q.l-m&&p.x<q.r+m&&p.y>q.t-m&&p.y<q.b+m}));
/* a tendril that would reach the text grows shorter (same shape, scaled down);
   one that would end up a mere stub is left out */
function fit(x,y,deg,S,u,zones,reach,minLen){
  for(let len=S.len;len>=minLen;len*=.88){
    const pts=walk(x,y,deg,len,S.amp,S.waves,S.ph,S.curl,u);
    if(!hits(pts,zones,reach)) return pts;
  }
  return null;
}

function buildVines(){
  const W=innerWidth, H=innerHeight;
  vineW=W; vineH=H;
  const tall=W/H<.9;
  const u=Math.max(Math.min(W,H),.55*Math.max(W,H))/100;
  const R=rand(7);
  const zones=keepOut(u);
  if(vineBox) vineBox.remove();
  const box=document.createElement('div');
  box.className='vines'+(built||reduce?' grown':'');
  /* shared leaf shape and shades: blue-green eucalyptus with a waxy, paler tip */
  const dsvg=mk('svg',{class:'vdefs',width:0,height:0,focusable:'false'});
  box.appendChild(dsvg);
  const defs=mk('defs',{},dsvg);
  [['lf0','#5f7d70','#8fab9f'],['lf1','#6b8977','#9cb5a6'],['lf2','#4f6b5d','#7a9787']].forEach(([id,a,b])=>{
    const g=mk('linearGradient',{id,x1:0,y1:1,x2:.25,y2:0},defs);
    mk('stop',{offset:0,'stop-color':a},g); mk('stop',{offset:1,'stop-color':b},g);
  });
  mk('path',{id:'leaf',d:LEAF},defs);
  vineSets=[];
  let maskId=0;
  LAYOUTS[tall?'tall':'wide'].forEach(V=>{
    const rx=V.at[0]*W, ry=V.at[1]*H;
    const speed=26; /* u per second */
    const stems=[], leaves=[];
    const grow=(pts,t0,w0,main)=>{
      const L=pts[pts.length-1].s, dur=L/speed;
      stems.push({pts,t0,dur,w0});
      /* leaf pairs: closer and smaller toward the tip, none on the curl */
      const curlL=Math.min(13,L*.32);
      let s=main?3.2:2.4, side=R()<.5?1:-1;
      while(s<L-curlL*.55){
        const f=s/L, p=pts[Math.round(s/.4)];
        const size=(main?5.4:4.3)*(1-.5*f)*(.9+R()*.2)*u;
        const spread=58+R()*20;
        [1,-1].forEach((sd,j)=>{
          leaves.push({x:p.x,y:p.y,a:p.a*180/Math.PI+sd*spread*side,size:size*(j?.9:1),
            t:t0+growInv(f)*dur, back:j===1, sq:.88+R()*.2});
        });
        side=-side;
        s+=(main?6.2:5)*(1-.42*f)*(.9+R()*.2);
      }
      /* two small leaves where the curl begins */
      const q=pts[Math.round((L-curlL*.5)/.4)];
      leaves.push({x:q.x,y:q.y,a:q.a*180/Math.PI-70,size:1.9*u,t:t0+growInv(1-curlL*.5/L)*dur,back:false,sq:1});
      return {L,dur};
    };
    const mainPts=fit(rx,ry,V.dir,V,u,zones,6.4*u,14);
    if(!mainPts) return;
    const m=grow(mainPts,V.start,.62*u,true);
    V.shoots.forEach(S=>{
      const p=mainPts[Math.round(S.s*m.L/.4)];
      const pts=fit(p.x,p.y,p.a*180/Math.PI+S.dir,S,u,zones,5.2*u,8);
      if(pts) grow(pts,V.start+growInv(S.s)*m.dur,.42*u,false);
    });

    /* Each tendril is its own small layer: swaying (CSS) and drifting (pointer, scroll)
       only move that layer, so the browser composites it without repainting the drawing. */
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    stems.forEach(st=>st.pts.forEach(p=>{if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.y<y0)y0=p.y;if(p.y>y1)y1=p.y}));
    const pad=7*u;
    x0=Math.floor(x0-pad); y0=Math.floor(y0-pad); x1=Math.ceil(x1+pad); y1=Math.ceil(y1+pad);
    const bw=x1-x0, bh=y1-y0;
    const vn=document.createElement('div');
    vn.className='vn';
    vn.style.cssText=`left:${x0}px;top:${y0}px;width:${bw}px;height:${bh}px`;
    const svg=mk('svg',{viewBox:`0 0 ${bw} ${bh}`,width:bw,height:bh,focusable:'false'});
    vn.appendChild(svg);
    svg.style.transformOrigin=`${(rx-x0).toFixed(1)}px ${(ry-y0).toFixed(1)}px`;
    svg.style.animationDuration=(11+R()*5).toFixed(1)+'s';
    svg.style.animationDelay=(-R()*10).toFixed(1)+'s';
    const sdefs=mk('defs',{},svg);
    /* the drawing keeps screen coordinates; this group shifts it into the layer */
    const art=mk('g',{transform:`translate(${-x0} ${-y0})`,opacity:(.78+.22*V.depth).toFixed(2)},svg);
    box.appendChild(vn);
    /* outward direction (away from the screen centre): scroll pushes the tendril back there */
    const ox=V.at[0]-.5, oy=V.at[1]-.5, ol=Math.hypot(ox,oy)||1;
    vineSets.push({el:vn,depth:V.depth,ox:ox/ol,oy:oy/ol});

    /* back leaves first, then stems, then front leaves */
    const back=mk('g',{},art), stemG=mk('g',{fill:'#86604a'},art), front=mk('g',{},art);
    stems.forEach(st=>{
      const outline=mk('path',{d:stemOutline(st.pts,st.w0,.12*u)},stemG);
      if(reduce||built) return;
      /* the stem is revealed by a growing stroke along its centre line */
      const id='vm'+(maskId++);
      const mask=mk('mask',{id,maskUnits:'userSpaceOnUse',x:x0,y:y0,width:bw,height:bh},sdefs);
      const mp=mk('path',{d:line(st.pts),fill:'none',stroke:'#fff','stroke-width':(st.w0*4).toFixed(1),'stroke-linecap':'round','stroke-linejoin':'round',pathLength:1,class:'draw'},mask);
      mp.style.animationDuration=st.dur.toFixed(2)+'s';
      mp.style.animationDelay=st.t0.toFixed(2)+'s';
      if(hasLinear) mp.style.animationTimingFunction=linearEase;
      outline.setAttribute('mask',`url(#${id})`);
      mp.addEventListener('animationend',()=>{outline.removeAttribute('mask');mask.remove()},{once:true});
    });
    leaves.forEach(Lf=>{
      const k=Lf.size/LEAF_H;
      const pos=mk('g',{transform:`translate(${Lf.x.toFixed(1)} ${Lf.y.toFixed(1)}) rotate(${(Lf.a+90).toFixed(1)})`},Lf.back?back:front);
      const g=mk('g',{class:'g'},pos);
      g.style.animationDelay=Lf.t.toFixed(2)+'s';
      const f=mk('g',{class:'f'},g);
      f.style.animationDuration=(3.2+R()*2.6).toFixed(1)+'s';
      f.style.animationDelay=(-R()*6).toFixed(1)+'s';
      /* short leaf stalk, then the blade with a pale midrib */
      const shade=Lf.back?'lf2':(R()<.5?'lf0':'lf1');
      mk('path',{d:`M0 0L0 ${(-1.4*u*.32).toFixed(1)}`,stroke:'#86604a','stroke-width':(.18*u).toFixed(1),'stroke-linecap':'round'},f);
      mk('use',{href:'#leaf',fill:`url(#${shade})`,transform:`translate(0 ${(-.45*u).toFixed(1)}) scale(${(k*Lf.sq).toFixed(3)} ${k.toFixed(3)})`},f);
      mk('path',{d:`M0 ${(-.45*u).toFixed(1)}Q${(-.04*Lf.size).toFixed(1)} ${(-.45*u-Lf.size*.45).toFixed(1)} 0 ${(-.45*u-Lf.size*.82).toFixed(1)}`,fill:'none',stroke:'rgba(236,232,208,.5)','stroke-width':(.11*u).toFixed(2),'stroke-linecap':'round'},f);
    });
  });
  sceneEl.appendChild(box);
  vineBox=box;
  if(!built && !reduce){
    /* once the last leaf has unfolded, the picture counts as grown (a resize then redraws it finished) */
    const end=Math.max(0,...[...box.querySelectorAll('.g')].map(g=>parseFloat(g.style.animationDelay)))+1.6;
    setTimeout(()=>{box.classList.add('grown')},end*1000);
  }
  built=true;
  lastE=-1;
  moveVines();
}

/* pointer and scroll: tendrils drift a few pixels (deeper ones less) and draw back toward
   their edge as the page scrolls; smoothed in a short animation-frame loop */
function moveVines(){
  mx+=(tx-mx)*.08; my+=(ty-my)*.08; sp+=(prog-sp)*.12;
  vineSets.forEach(v=>{
    const d=v.depth, out=sp*70*d;
    v.el.style.transform=`translate(${(mx*14*d+v.ox*out).toFixed(1)}px,${(my*10*d+v.oy*out).toFixed(1)}px)`;
  });
  moving=Math.abs(tx-mx)>.001||Math.abs(ty-my)>.001||Math.abs(prog-sp)>.001;
  if(moving) requestAnimationFrame(moveVines);
}
const nudgeVines=()=>{if(!moving&&!reduce){moving=true;requestAnimationFrame(moveVines)}};
wakeVines=()=>{
  nudgeVines();
  /* swaying is invisible under the white layer: pause it there */
  if(vineBox) vineBox.classList.toggle('rest',prog>.3);
};
if(!reduce) addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5;nudgeVines()},{passive:true});
/* phones fire resize when the address bar shows or hides: only redraw for real size changes */
let rsT=0;
addEventListener('resize',()=>{
  if(innerWidth===vineW && Math.abs(innerHeight-vineH)<160) return;
  clearTimeout(rsT); rsT=setTimeout(buildVines,150);
});
buildVines();

/* ---------- Jumps and scroll position ---------- */
/* in-page links scroll without writing #hash into the address (so a reload never jumps
   down) and move keyboard focus to the target, as a normal link would */
function jump(t,smooth){
  t.scrollIntoView({behavior:smooth&&!reduce?'smooth':'auto'});
  if(!t.hasAttribute('tabindex')) t.setAttribute('tabindex','-1');
  t.focus({preventScroll:true});
}
document.querySelector('.brand').addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  if(scrollY>1){pillHold=true; setCur('')}
  scrollTo({top:0,behavior:reduce?'auto':'smooth'});
  document.getElementById('inhalt').focus({preventScroll:true});
});
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]'); if(!a) return;
  const t=document.getElementById(a.getAttribute('href').slice(1)); if(!t) return;
  e.preventDefault(); jump(t,true);
});
/* a reload starts at the top; "back" from Impressum or Datenschutz returns to where you were
   (the position is kept in the browser history entry, nothing is stored on the device) */
if('scrollRestoration' in history) history.scrollRestoration='manual';
const navType=(performance.getEntriesByType('navigation')[0]||{}).type;
const backY = navType==='back_forward' && history.state && typeof history.state.y==='number' ? history.state.y : null;
addEventListener('pagehide',()=>history.replaceState({y:scrollY},''));
update();
const entry = location.hash ? document.getElementById(location.hash.slice(1)) : null;
if(location.hash) history.replaceState(null,'',location.pathname+location.search);
/* arriving from a subpage link like ./#fragen: keyboard focus goes to the section, as with in-page jumps */
if(entry && backY===null){if(!entry.hasAttribute('tabindex')) entry.setAttribute('tabindex','-1'); entry.focus({preventScroll:true})}
const settle=()=>{if(backY!==null) scrollTo(0,backY); else if(entry) entry.scrollIntoView({behavior:'auto'}); else scrollTo(0,0)};
settle();
addEventListener('load',()=>{settle();requestAnimationFrame(()=>{settle();lastF=null;update()})});
addEventListener('pageshow',()=>{lastF=null;update()});
})();
