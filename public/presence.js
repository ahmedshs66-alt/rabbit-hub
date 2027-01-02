(function(){
let id=localStorage.getItem('mw_presence_id');
if(!id){id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);localStorage.setItem('mw_presence_id',id)}
const screenNames={home:'الرئيسية',move:'الاستلامات والتسليمات',transit:'في الطريق',charge:'نسبة شحن البطاريات N',reports:'تقارير',code:'اسأل مشمش عن الكود',log:'سجل الشفت',inventory:'جرد البطاريات',handover:'تسليم الشفت',trips:'جدول الطلعات',alarm:'منبه الطلعات',presence:'آخر ظهور'};
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function currentName(){const el=document.getElementById('name');return (el&&el.value)||localStorage.getItem('mw_name')||'زائر'}
function currentScreen(){const el=document.querySelector('.screen.on');return el?el.id.replace('screen-',''):'home'}
async function heartbeat(){
 try{await fetch('/api/presence',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,name:currentName(),version:location.pathname.includes('colleagues')?'نسخة الزملاء':'لينك أحمد',screen:screenNames[currentScreen()]||currentScreen()})})}catch(e){}
}
async function loadPresence(){
 const box=document.getElementById('presence-box');if(!box)return;
 try{
  const r=await fetch('/api/presence?t='+Date.now());const d=await r.json();const people=d.people||[];
  if(!people.length){box.innerHTML='<p class="muted">مفيش حد فاتح دلوقتي.</p>';return}
  box.innerHTML=people.map(p=>{const secs=Math.max(0,Math.round((Date.now()-new Date(p.at))/1000));const ago=secs<60?'من '+secs+' ثانية':'من '+Math.round(secs/60)+' دقيقة';
   return '<div class="logitem"><b>'+esc(p.name)+'</b><br>'+esc(p.version)+' — '+esc(p.screen)+'<br><span class="muted">آخر ظهور '+ago+'</span></div>'}).join('');
 }catch(e){box.innerHTML='<p class="err">مش قادر أقرأ آخر ظهور دلوقتي.</p>'}
}
function init(){
 heartbeat();setInterval(heartbeat,30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)heartbeat()});
 if(location.pathname.includes('colleagues'))return;
 const grid=document.querySelector('.grid');if(!grid||document.getElementById('screen-presence'))return;
 const tile=document.createElement('button');tile.className='tile';tile.innerHTML='<i style="background:#0891b2">◉</i>آخر ظهور';
 tile.onclick=()=>{show('presence');loadPresence()};grid.appendChild(tile);
 const screen=document.createElement('div');screen.className='screen';screen.id='screen-presence';
 screen.innerHTML='<button class="back" onclick="show(\'home\')">→ رجوع</button><div class="card"><h3>آخر ظهور</h3><p class="muted">اللي فاتحين اللينك حاليًا، وآخر نشاط لهم خلال دقيقتين.</p><div id="presence-box"></div><button class="ghost" onclick="loadPresence()">تحديث</button></div>';
 document.querySelector('main').appendChild(screen);
 setInterval(()=>{const s=document.getElementById('screen-presence');if(s&&s.classList.contains('on'))loadPresence()},20000);
}
window.loadPresence=loadPresence;
document.addEventListener('DOMContentLoaded',init);if(document.readyState!=='loading')init();
})();
