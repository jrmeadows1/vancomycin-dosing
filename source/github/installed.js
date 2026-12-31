/* ---------- installed copy: works with no signal, and says when there is a newer version ---------- */
const inApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
$('#install').hidden=inApp();
if(!inApp()&&/[?&]install\b/.test(location.search))$('#open-about').click();
let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('#add').hidden=false});
$('#add').onclick=()=>{if(ask){ask.prompt();ask=null;$('#add').hidden=true}};
addEventListener('appinstalled',()=>{$('#install').hidden=true});
if('serviceWorker' in navigator){
  const had=!!navigator.serviceWorker.controller;let last=Date.now();
  /* nothing typed: just load the new version. Otherwise ask, so a consult is never interrupted */
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;if(!typed()&&!dlg.open)location.reload();else $('#upd').hidden=false});
  $('#upd button').onclick=()=>location.reload();
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-last>36e5){last=Date.now();r.update().catch(()=>{})}})).catch(()=>{});
}
/* the phone's own share menu, with a link that opens on the install steps. Where there is no menu, the link is copied */
$('#share').onclick=async()=>{const url='https://jrmeadows1.github.io/vancomycin-dosing/?install',b=$('#share'),say=x=>{b.textContent=x;setTimeout(()=>b.textContent='Share this app',3000)};
  if(navigator.share)try{await navigator.share({title:'Vancomycin Dosing',url});return}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);say('Link copied')}catch{say('Copy didn\'t work')}};
