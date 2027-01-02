(function(){
let initialHash=null;
const FILES=[location.pathname,'/transit.js','/charge-n.js','/reports.js','/code-lookup.js','/presence.js','/drivers.js','/auto-refresh.js'];
async function hashText(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function currentHash(){
 const parts=[];
 for(const f of FILES){const r=await fetch(f+'?v='+Date.now(),{cache:'no-store'});parts.push(r.ok?await r.text():'')}
 return hashText(parts.join('\n---FILE---\n'));
}
async function checkVersion(){
 try{
  const h=await currentHash();
  if(!initialHash){initialHash=h;return}
  if(h===initialHash)return;
  const move=document.getElementById('screen-move');
  if(move&&move.classList.contains('on'))return; // never interrupt entering a movement
  const current=document.querySelector('.screen.on');
  if(current)sessionStorage.setItem('restore-screen',current.id.replace('screen-',''));
  location.reload();
 }catch(e){}
}
function refreshData(){
 try{if(window.loadMainBalance)loadMainBalance()}catch(e){}
 try{if(window.loadSharedLog)loadSharedLog()}catch(e){}
 try{if(window.loadChargeTotals)loadChargeTotals('charge-totals')}catch(e){}
 const charge=document.getElementById('screen-charge');
 if(charge&&charge.classList.contains('on')&&window.loadCharge)loadCharge('charge-box');
 const transit=document.getElementById('screen-transit');
 if(transit&&transit.classList.contains('on')&&window.loadTransit)loadTransit();
 const reports=document.getElementById('screen-reports');
 if(reports&&reports.classList.contains('on')&&window.buildReport)buildReport();
}
function restore(){
 const s=sessionStorage.getItem('restore-screen');
 if(s){sessionStorage.removeItem('restore-screen');setTimeout(()=>{try{show(s);refreshData()}catch(e){}},300)}
}
setTimeout(()=>{restore();checkVersion()},1500);
setInterval(()=>{refreshData();checkVersion()},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshData();checkVersion()}});
})();
