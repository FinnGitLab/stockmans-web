/* Mobiles Menü, auf allen Seiten.
   Offen: Seite scrollt nicht mit, Tab bleibt im Menü, Escape oder Klick daneben schließt. */
(()=>{
const hdr = document.getElementById('top'), menu = hdr && hdr.querySelector('.menu');
if(!menu) return;
const sheet = hdr.querySelector('.sheet'), links = [...sheet.querySelectorAll('a')];
const isOpen = ()=>hdr.classList.contains('open');
function set(o, refocus){
  hdr.classList.toggle('open',o);
  document.documentElement.classList.toggle('lock',o);
  menu.setAttribute('aria-expanded',String(o));
  if(o) links[0].focus({preventScroll:true});
  else if(refocus) menu.focus();
}
menu.addEventListener('click',()=>set(!isOpen()));
hdr.querySelector('.scrim').addEventListener('click',()=>set(false,true));
links.forEach(a=>a.addEventListener('click',()=>set(false)));
addEventListener('keydown',e=>{
  if(!isOpen()) return;
  if(e.key==='Escape'){set(false,true);return}
  if(e.key!=='Tab') return;
  /* focus cycles between the menu button and the menu links */
  const ring=[menu,...links], i=ring.indexOf(document.activeElement);
  const next = e.shiftKey ? (i<=0?ring.length-1:i-1) : (i<0||i===ring.length-1?0:i+1);
  e.preventDefault(); ring[next].focus();
});
addEventListener('resize',()=>{if(innerWidth>1100&&isOpen())set(false)});
})();
