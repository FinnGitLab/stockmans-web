/* Jordana Stockmans – Systemische Beratung & Therapie
   Startseite: Navigation, Scroll-Effekte, Angebots-Akkordeon und 3D-Eukalyptus (three.js). */
(()=>{

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mqMob = matchMedia('(max-width:700px)');

/* ---------- Content ---------- */
/* ---------- Offers: accordion (one item open per list) ---------- */
document.querySelectorAll('.list').forEach(list=>list.addEventListener('click',e=>{
  const b = e.target.closest('.item>button'); if(!b) return;
  const it = b.parentElement, was = it.classList.contains('on');
  list.querySelectorAll('.item').forEach(x=>{x.classList.remove('on');x.firstElementChild.setAttribute('aria-expanded','false')});
  if(!was){it.classList.add('on');b.setAttribute('aria-expanded','true')}
}));

/* nav */
const hdr = document.getElementById('top'), menu = document.querySelector('.menu');
const closeMenu=()=>{hdr.classList.remove('open');menu.setAttribute('aria-expanded','false')};
menu.addEventListener('click',()=>{const o = hdr.classList.toggle('open');menu.setAttribute('aria-expanded',String(o))});
document.querySelector('.scrim').addEventListener('click',closeMenu);
addEventListener('resize',()=>{if(innerWidth>1100&&hdr.classList.contains('open'))closeMenu()});
document.querySelectorAll('.sheet a').forEach(a=>a.addEventListener('click',()=>{hdr.classList.remove('open');menu.setAttribute('aria-expanded','false')}));
addEventListener('keydown',e=>{if(e.key==='Escape'&&hdr.classList.contains('open')){hdr.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus()}});
const navLinks = [...document.querySelectorAll('.links a')];
/* active link follows the dominant section (set in update) */
function setCur(id){navLinks.forEach(a=>a.classList.toggle('cur', a.getAttribute('href')==='#'+id))}

/* reveal */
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
  /* focus: a section dims as its lower edge rises from 75% to 30% of the screen height:
     purely position-based, so it is continuous in both scroll directions, and only
     the section being left (the upper one) is ever dimmed */
  const dim=mqMob.matches?.5:.65;
  bands.forEach((b,i)=>{
    const k=Math.min(1,Math.max(0,(.75-bandBottoms[i])/.45));
    b.firstElementChild.style.opacity=(1-dim*ease(k)).toFixed(3);
  });
  if(best!==lastF){
    lastF=best;
    setCur(best?best.id:'');
    tint.classList.toggle('sage', !!best && best.classList.contains('band') && !best.dataset.follow);
  }
  /* Arbeitsweise: the stem grows as the reader moves down the path */
  if(tr) stem.style.setProperty('--grow',Math.min(1,Math.max(0,(h*.62-tr.top)/tr.height)).toFixed(3));
}
if(stem&&reduce) stem.style.setProperty('--grow','1');
let ticking=false;
const queue=()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update()})}};
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',queue);

/* the frosted glow behind "Gut zu wissen" only animates while it is on screen */
const glow=document.querySelector('.know-wrap');
if(glow) new IntersectionObserver(([en])=>glow.classList.toggle('live',en.isIntersecting),{rootMargin:'200px 0px'}).observe(glow);

/* ---------- 3D: one large eucalyptus branch and its mirror image ---------- */
if(window.THREE){
  const T = THREE;
  const W = ()=>innerWidth, H = ()=>innerHeight;
  let renderer;
  try{renderer = new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(err){renderer=null}
  if(renderer){
  const basePR = Math.min(devicePixelRatio, matchMedia('(max-width:700px)').matches ? 1.5 : 1.75);
  renderer.setPixelRatio(basePR);
  renderer.setSize(W(),H());
  renderer.setClearColor(0x000000,0);
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = T.SRGBColorSpace;
  sceneEl.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(30, W()/H(), .1, 80);

  scene.add(new T.HemisphereLight('#ffffff','#b9c2b0',.95));
  const key = new T.DirectionalLight('#fff4e4',2.1);
  key.position.set(-3,5,7);
  key.castShadow = true;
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
    const asp=W()/H(); cam.aspect=asp;
    const halfW = asp<.8 ? 3.4 : 6.1;
    cam.userData.d = Math.max(10.5, halfW/(Math.tan(T.MathUtils.degToRad(15))*asp));
    cam.userData.y = asp<.8 ? 1.2 : .1;
    cam.updateProjectionMatrix();
  }
  frameCam();

  let mx=0,my=0,tx=0,ty=0;
  addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;tx=e.clientX/W()-.5;ty=e.clientY/H()-.5},{passive:true});
  addEventListener('resize',()=>{renderer.setSize(W(),H());frameCam();queue()});

  const t0=performance.now();
  let lowRes=false, frame=0, visible=true;
  document.addEventListener('visibilitychange',()=>{visible=!document.hidden});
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
    sp+=(prog-sp)*.08;
    const d=cam.userData.d;
    cam.position.set(mx*2.4, cam.userData.y + .4 - my*1.3 + sp*.8, d*(1-sp*.18));
    cam.lookAt(0, cam.userData.y - .1, 0);
    renderer.render(scene,cam);
  }
  /* Once the scene starts to blur, nobody can see its resolution, shadow detail or frame
     rate: render it cheaper so scrolling (and the browser painting the page for the first
     time) gets the GPU. Every switch happens only under heavy blur (8px and more), in both
     scroll directions, so the change can't be seen; hysteresis keeps the buffer from being
     resized back and forth. */
  const lowPR=Math.min(basePR,.75);
  renderer.shadowMap.autoUpdate=false; renderer.shadowMap.needsUpdate=true;
  function loop(now){
    requestAnimationFrame(loop);
    if(!visible || prog>=1) return;
    const wantLow = lowRes ? prog>.3 : prog>.36;
    let resized=false;
    if(wantLow!==lowRes){lowRes=wantLow;renderer.setPixelRatio(lowRes?lowPR:basePR);renderer.setSize(W(),H());resized=true}
    frame++;
    /* shadows follow the swaying leaves every frame (updating them less often makes the leaves'
       shadows on each other flicker); they only freeze once the white tint all but hides the scene */
    if(prog<.6) renderer.shadowMap.needsUpdate=true;
    /* half frame rate deep in the blur; never skip right after a resize, which clears the canvas */
    if(prog>.45 && frame%2 && !resized) return;
    draw(now);
  }
  requestAnimationFrame(loop);
  requestAnimationFrame(()=>sceneEl.classList.add('on'));
  }
}
/* always start at the top: on reload and when clicking the name in the nav */
if('scrollRestoration' in history) history.scrollRestoration='manual';
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();scrollTo({top:0,behavior:reduce?'auto':'smooth'})});
/* in-page links scroll without writing #hash into the address, so a reload never jumps down */
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]'); if(!a) return;
  const t=document.querySelector(a.getAttribute('href')); if(!t) return;
  e.preventDefault(); t.scrollIntoView({behavior:reduce?'auto':'smooth'});
});
update();
const entry = location.hash && document.querySelector(location.hash.replace(/[^#\w-]/g,''));
if(location.hash) history.replaceState(null,'',location.pathname+location.search);
const settle=()=>{if(entry) entry.scrollIntoView({behavior:'auto'}); else scrollTo(0,0)};
settle();
addEventListener('load',()=>{settle();requestAnimationFrame(()=>{settle();lastF=null;update()})});
addEventListener('pageshow',()=>{lastF=null;update()});
})();
