/* Jordana Stockmans – Systemische Beratung
   Startseite: Scroll-Effekte, Akkordeons, Sprungmarken und 3D-Eukalyptus (three.js, nachgeladen).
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
let lastF=null, lastE=-1, canvas=null;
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
  canvas=canvas||sceneEl.querySelector('canvas');
  if(canvas && e!==lastE){
    lastE=e;
    /* once the white layer fully covers it, stop compositing the blurred canvas */
    canvas.style.visibility = e>=1 ? 'hidden' : 'visible';
    if(e<1){canvas.style.filter=`blur(${(e*16).toFixed(1)}px)`;canvas.style.transform=`scale(${1+e*.04})`}
  }
  tint.style.opacity=e.toFixed(3);
  const t=Math.min(1,y/(h*.5));
  heroIn.style.opacity=1-t;
  heroIn.style.transform=`translateY(${t*-30}px)`;
  /* focus: the section being left fades gently once its lower edge rises from 50% to 15%
     of the screen height, i.e. only when its last lines are near the top and the next
     section fills the screen; never below 90% opacity, so even the grey small print keeps
     a contrast of 4.5:1 (WCAG AA) */
  bands.forEach((b,i)=>{
    const k=Math.min(1,Math.max(0,(.5-bandBottoms[i])/.35));
    b.firstElementChild.style.opacity=(1-.1*ease(k)).toFixed(3);
  });
  if(pillHold && y<2) releasePill();
  if(best!==lastF){
    lastF=best;
    setCur(best?best.id:'');
    tint.classList.toggle('sage', !!best && best.classList.contains('band') && !best.dataset.follow);
  }
  /* Arbeitsweise: the stem grows as the reader moves down the path */
  if(tr) stem.style.setProperty('--grow',Math.min(1,Math.max(0,(h*.62-tr.top)/tr.height)).toFixed(3));
  if(wake3D) wake3D();
}
let wake3D=null;
if(stem&&reduce) stem.style.setProperty('--grow','1');
let ticking=false;
const queue=()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update()})}};
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',queue);

/* the frosted glow behind "Gut zu wissen" only animates while it is on screen */
const glow=document.querySelector('.know-wrap');
if(glow) new IntersectionObserver(([en])=>glow.classList.toggle('live',en.isIntersecting),{rootMargin:'200px 0px'}).observe(glow);

/* ---------- 3D: one large eucalyptus branch and its mirror image ----------
   three.js (~480 KB) is loaded only after the page has finished loading, so navigation,
   accordions and texts never wait for it; with "Datensparmodus" or on low-end devices it is skipped.
   Phones get a lighter version: no shadows, lower resolution, 30 frames per second. */
function start3D(){
  if(!window.THREE) return;
  const T = THREE;
  const W = ()=>innerWidth, H = ()=>innerHeight;
  const mob = mqMob.matches;
  let renderer;
  try{renderer = new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:mob?'default':'high-performance'})}catch(err){return}
  const basePR = Math.min(devicePixelRatio, mob ? 1.25 : 1.75);
  renderer.setPixelRatio(basePR);
  let sizeW=0, sizeH=0;
  function size(){sizeW=W(); sizeH=H(); renderer.setSize(sizeW,sizeH)}
  size();
  renderer.setClearColor(0x000000,0);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = !mob;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = T.SRGBColorSpace;
  sceneEl.appendChild(renderer.domElement);
  /* if the GPU drops the context (e.g. a phone after switching apps), fade the blank canvas out;
     three.js restores its state, then it fades back in */
  renderer.domElement.addEventListener('webglcontextlost',()=>sceneEl.classList.remove('on'));
  renderer.domElement.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;if(reduce)draw(performance.now());sceneEl.classList.add('on')});

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, W()/H(), .1, 80);

  scene.add(new T.HemisphereLight('#ffffff','#b9c2b0',.95));
  const key = new T.DirectionalLight('#fff4e4',2.1);
  key.position.set(-3,5,7);
  key.castShadow = !mob;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:25});
  key.shadow.bias=-.0005; key.shadow.radius=7;
  scene.add(key);
  const fill = new T.DirectionalLight('#e4eef2',.55); fill.position.set(4,-1,5); scene.add(fill);

  /* leaf texture: blue-green eucalyptus with waxy bloom, pale midrib */
  function leafTex(){
    const S=512, c=document.createElement('canvas'); c.width=c.height=S;
    const g=c.getContext('2d');
    const gr=g.createLinearGradient(0,S,0,0);
    gr.addColorStop(0,'#5f7d72');gr.addColorStop(.5,'#7d988c');gr.addColorStop(1,'#93ab9f');
    g.fillStyle=gr; g.fillRect(0,0,S,S);
    const bloom=g.createRadialGradient(S*.45,S*.5,S*.05,S*.5,S*.5,S*.55);
    bloom.addColorStop(0,'rgba(214,228,224,.38)');bloom.addColorStop(.7,'rgba(190,208,202,.12)');bloom.addColorStop(1,'rgba(70,90,80,.35)');
    g.fillStyle=bloom; g.fillRect(0,0,S,S);
    for(let i=0;i<2600;i++){g.fillStyle=`rgba(${Math.random()<.6?'225,236,232':'60,82,72'},${Math.random()*.05})`;g.fillRect(Math.random()*S,Math.random()*S,2,2)}
    g.strokeStyle='rgba(226,220,190,.6)';g.lineWidth=4;g.beginPath();g.moveTo(S/2,S);g.quadraticCurveTo(S/2-6,S*.5,S/2,S*.03);g.stroke();
    g.strokeStyle='rgba(214,226,214,.2)';g.lineWidth=1.6;
    for(let i=0;i<8;i++){const y=S*.9-i*S*.105;[-1,1].forEach(s=>{g.beginPath();g.moveTo(S/2,y);g.quadraticCurveTo(S/2+s*S*.2,y-S*.07,S/2+s*S*.38,y-S*.2+i*6);g.stroke()})}
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t;
  }
  const lt = leafTex();

  /* round eucalyptus leaf with a slight cup and twist */
  function leafGeo(){
    const nu=18,nv=12,pos=[],uv=[],idx=[];
    for(let i=0;i<=nu;i++){const u=i/nu;const w=Math.pow(Math.sin(Math.PI*Math.pow(u,.8)),.68);
      for(let j=0;j<=nv;j++){const v=j/nv*2-1;const x=v*w*.52;const y=u;
        const z=(v*v)*w*.06 - .08*u*u + .05*v*u*u;
        pos.push(x,y,z);uv.push((v*w+1)/2,u)}}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  const LG = leafGeo();

  const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(11);
  const Z=new T.Vector3(0,0,1);
  function spec(pts,nodes,size,start=.06){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const leaves=[];
    for(let k=0;k<nodes;k++){const t=start+k/(nodes-1)*(.93-start);const sc=size*(1-t*.55)*(.92+rnd()*.16);
      [-1,1].forEach(s=>leaves.push({t,s,k,sc:sc*(s>0?1:.94),tilt:(rnd()-.5)*.5,ph:rnd()*6.28}))}
    leaves.push({t:.995,s:0,k:-1,sc:size*.36,tilt:0,ph:2});
    return {curve,leaves};
  }
  const mainB = spec([[.05,-3.6,0],[.9,-2.95,.25],[2.0,-2.05,.35],[2.95,-.85,.25],[3.45,.55,.05],[3.55,1.85,-.2],[3.25,2.9,-.35]],9,.95);
  const sideB = spec([[2.0,-2.05,.35],[2.85,-1.75,.6],[3.75,-1.2,.7],[4.45,-.45,.6]],5,.66,.14);

  function build(sp,leafMat,stemMat,store){
    const g=new T.Group();
    const stem=new T.Mesh(new T.TubeGeometry(sp.curve,80,.04,7),stemMat);stem.castShadow=true;g.add(stem);
    sp.leaves.forEach(L=>{
      const tt=Math.min(L.t,.999),P=sp.curve.getPointAt(tt),Tn=sp.curve.getTangentAt(tt);
      const inPlane=new T.Vector3(-Tn.y,Tn.x,0).normalize();
      let dir,nrm;
      if(!L.s){dir=Tn.clone();nrm=Z.clone();}
      else if(L.k%2===0){dir=inPlane.clone().multiplyScalar(L.s).addScaledVector(Tn,.45).normalize();nrm=Z.clone();}
      else{dir=Z.clone().multiplyScalar(L.s).addScaledVector(Tn,.55).addScaledVector(inPlane,.25).normalize();nrm=inPlane.clone().addScaledVector(Z,.35);}
      nrm.addScaledVector(dir,-nrm.dot(dir)).normalize();
      nrm.applyAxisAngle(dir,L.tilt);
      const xa=new T.Vector3().crossVectors(dir,nrm).normalize();
      const pv=new T.Group();pv.position.copy(P);
      pv.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xa,dir,nrm));
      const m=new T.Mesh(LG,leafMat);m.scale.setScalar(L.sc);m.castShadow=true;m.receiveShadow=true;
      pv.add(m);g.add(pv);store.push({m,ph:L.ph});
    });
    return g;
  }

  const root=new T.Vector3(.05,-3.6,0);
  const copies=[];
  [1,-1].forEach(sgn=>{
    const plane=new T.Plane(new T.Vector3(sgn,0,0),0);
    const lm=new T.MeshStandardMaterial({map:lt,roughness:.58,side:T.DoubleSide,clippingPlanes:[plane],clipShadows:true});
    const sm=new T.MeshStandardMaterial({color:'#8c5d3f',roughness:.65,clippingPlanes:[plane],clipShadows:true});
    const mirror=new T.Group(); mirror.scale.x=sgn;
    const pose=new T.Group(); pose.position.copy(root);
    const inner=new T.Group(); inner.position.copy(root).multiplyScalar(-1);
    const leaves=[];
    inner.add(build(mainB,lm,sm,leaves), build(sideB,lm,sm,leaves));
    pose.add(inner); mirror.add(pose); scene.add(mirror);
    copies.push({pose,leaves});
  });

  function frameCam(){
    const asp=sizeW/sizeH; cam.aspect=asp;
    const halfW = asp<.8 ? 3.4 : 6.1;
    cam.userData.d = Math.max(10.5, halfW/(Math.tan(T.MathUtils.degToRad(15))*asp));
    cam.userData.y = asp<.8 ? 1.2 : .1;
    cam.updateProjectionMatrix();
  }
  frameCam();

  /* with reduced motion the camera follows neither the mouse nor the scroll */
  let mx=0,my=0,tx=0,ty=0;
  if(!reduce) addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;tx=e.clientX/W()-.5;ty=e.clientY/H()-.5},{passive:true});
  /* On phones the address bar shows and hides while scrolling, which fires resize with only the
     height changed. Resizing the canvas then would clear it and move the branches mid-scroll,
     so small height-only changes are ignored there; the canvas simply stretches a little. */
  addEventListener('resize',()=>{
    if(mob && W()===sizeW && Math.abs(H()-sizeH)<160) return;
    size();frameCam();queue();if(reduce)draw(performance.now());
  });

  const t0=performance.now();
  let lowRes=false, frame=0, running=false;
  let sp=0;
  function draw(now){
    mx+=(tx-mx)*.06; my+=(ty-my)*.06;
    const t=(now-t0)/1000;
    const intro = reduce?1:1-Math.pow(1-Math.min(1,t/3.6),4);
    const s = reduce?0:t;
    copies.forEach(c=>{
      /* mouse turns the branches (mirrored, so they open and close together); scroll spreads them */
      c.pose.rotation.z = .55*(1-intro) + .035*Math.sin(s*.22) - sp*.32 + my*.08;
      c.pose.rotation.y = .16*Math.sin(s*.17) + mx*.55;
      c.pose.rotation.x = .05*Math.sin(s*.13+1) - my*.3 + sp*.25;
      c.pose.position.x = root.x - .12 + .14*Math.sin(s*.11);
      c.leaves.forEach(L=>{L.m.rotation.y=.1*Math.sin(s*.8+L.ph);L.m.rotation.x=.05*Math.sin(s*.6+L.ph*1.3)});
    });
    if(!reduce) sp+=(prog-sp)*.08;
    const d=cam.userData.d;
    cam.position.set(mx*2.4, cam.userData.y + .4 - my*1.3 + sp*.8, d*(1-sp*.18));
    cam.lookAt(0, cam.userData.y - .1, 0);
    renderer.render(scene,cam);
  }
  /* Once the scene starts to blur, nobody can see its resolution or frame rate: render it
     cheaper so scrolling (and the browser painting the page for the first time) gets the
     GPU. Every switch happens only under heavy blur (8px and more), in both scroll
     directions, so the change can't be seen; hysteresis keeps the buffer from being
     resized back and forth. */
  const lowPR=Math.min(basePR,.75);
  renderer.shadowMap.autoUpdate=false; renderer.shadowMap.needsUpdate=true;
  /* the loop stops while the white tint fully covers the scene and is woken by update() on scroll
     (hidden tabs need nothing: the browser pauses requestAnimationFrame there) */
  function loop(now){
    if(prog>=1){running=false;return}
    requestAnimationFrame(loop);
    const wantLow = lowRes ? prog>.3 : prog>.36;
    let resized=false;
    if(wantLow!==lowRes){lowRes=wantLow;renderer.setPixelRatio(lowRes?lowPR:basePR);size();resized=true}
    frame++;
    /* shadows follow the swaying leaves every frame (updating them less often makes the leaves'
       shadows on each other flicker); they only freeze once the white tint all but hides the scene */
    if(prog<.6) renderer.shadowMap.needsUpdate=true;
    /* half frame rate on phones and deep in the blur; never skip right after a resize,
       which clears the canvas */
    if((mob || prog>.45) && frame%2 && !resized) return;
    draw(now);
  }
  /* reduced motion: one still image, redrawn only on resize */
  if(reduce) draw(t0); else wake3D=()=>{if(!running && prog<1){running=true;requestAnimationFrame(loop)}};
  update();
  requestAnimationFrame(()=>sceneEl.classList.add('on'));
}
function load3D(){
  if(navigator.connection && navigator.connection.saveData) return;
  /* low-end devices keep the calm gradient background instead of the 3D scene */
  if((navigator.deviceMemory && navigator.deviceMemory<4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency<4)) return;
  const s=document.createElement('script');
  s.src='js/vendor/three.custom.min.js';
  s.onload=start3D;
  document.head.appendChild(s);
}
if(document.readyState==='complete') setTimeout(load3D); else addEventListener('load',()=>setTimeout(load3D),{once:true});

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
