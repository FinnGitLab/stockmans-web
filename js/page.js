/* Unterseiten (Impressum, Datenschutz, 404): nur das mobile Menü */
(()=>{
const hdr = document.getElementById('top'), menu = hdr && hdr.querySelector('.menu');
if(!menu) return;
const set = o=>{hdr.classList.toggle('open',o);menu.setAttribute('aria-expanded',String(o))};
menu.addEventListener('click',()=>set(!hdr.classList.contains('open')));
hdr.querySelector('.scrim').addEventListener('click',()=>set(false));
hdr.querySelectorAll('.sheet a').forEach(a=>a.addEventListener('click',()=>set(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&hdr.classList.contains('open')){set(false);menu.focus()}});
addEventListener('resize',()=>{if(innerWidth>1100)set(false)});
})();
