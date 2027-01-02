(function(){
let initialHash=null;
async function hashText(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function checkVersion(){
 try{
  const r=await fetch(location.pathname+'?v='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const h=await hashText(await r.text());
  if(!initialHash){initialHash=h;return}
  const home=document.getElementById('screen-home');
  if(h!==initialHash&&home&&home.classList.contains('on'))location.reload();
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
window.loadMainBalance=window.loadMainBalance||null;
setTimeout(checkVersion,3000);
setInterval(()=>{refreshData();checkVersion()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshData();checkVersion()}});
})();
