(function(){
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let drivers=[],map=null,markers=[];
const AREAS={'المخزن الرئيسي':[30.0444,31.2357],'وسط البلد':[30.0444,31.2357],'المعادي':[29.9602,31.2569],'المعادي / زهراء':[29.9602,31.2569],'المقطم':[30.0100,31.3100],'مصر الجديدة':[30.0910,31.3220],'شبرا':[30.1100,31.2450]};
function ago(at){if(!at)return'مش مفعّل';const s=Math.max(0,Math.round((Date.now()-new Date(at))/1000));return s<60?'آخر تحديث من '+s+' ثانية':s<3600?'آخر تحديث من '+Math.round(s/60)+' دقيقة':'آخر تحديث من '+Math.round(s/3600)+' ساعة'}
function active(d){return d.at&&(Date.now()-new Date(d.at))<5*60*1000}
async function fetchDrivers(){try{const r=await fetch('/api/drivers');const j=await r.json();drivers=j.drivers||[]}catch(e){drivers=[]}return drivers}
function driverLink(d){return location.origin+'/driver.html?t='+encodeURIComponent(d.token)}
function renderDrivers(){
 const el=document.getElementById('drivers-list');if(!el)return;
 el.innerHTML=drivers.length?drivers.map(d=>{
  const a=d.assignment;const wa='https://wa.me/'+d.phone.replace(/^0/,'20')+'?text='+encodeURIComponent('افتح اللينك ده ودوس بدء مشاركة الموقع مرة واحدة: '+driverLink(d));
  return '<div style="border:1px solid #dfe9e1;border-radius:16px;padding:14px;margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:10px"><b style="font-size:19px">'+esc(d.name)+'</b><b style="color:'+(active(d)?'#16a34a':'#dc2626')+'">'+(active(d)?'● GPS شغال':'● مش شغال')+'</b></div><div class="muted" dir="ltr" style="text-align:right">'+esc(d.phone)+'</div><div class="muted">'+ago(d.at)+(a?' | '+(a.direction==='return'?'جاي من ':'رايح ')+esc(a.place)+' | '+esc(a.counts):'')+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px"><a class="ghost" style="text-align:center;text-decoration:none;padding:12px" target="_blank" href="'+wa+'">ابعت لينك التفعيل واتساب</a><button class="ghost" onclick="deleteDriver(\''+d.id+'\')">حذف السواق</button></div>'+(a?'<button class="ghost" onclick="clearAssignment(\''+d.id+'\')">إنهاء الرحلة</button>':'')+'</div>'}).join(''):'<p class="muted">لسه مفيش سواقين. ضيف الاسم ورقم التليفون.</p>';
 renderMap();fillDriverSelect();
}
async function loadDrivers(){await fetchDrivers();renderDrivers()}
async function addDriver(){
 const name=document.getElementById('driver-name').value.trim(),phone=document.getElementById('driver-phone').value.trim();
 if(!name||phone.replace(/\D/g,'').length<10){alert('دخل اسم السواق ورقم تليفون صحيح');return}
 const r=await fetch('/api/drivers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,phone})});
 if(!r.ok){alert('مش قادر أضيف السواق دلوقتي');return}
 document.getElementById('driver-name').value='';document.getElementById('driver-phone').value='';loadDrivers();
}
async function deleteDriver(id){if(!confirm('حذف السواق ده؟'))return;await fetch('/api/drivers/'+encodeURIComponent(id),{method:'DELETE'});loadDrivers()}
async function clearAssignment(id){await fetch('/api/driver-assignment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({driverId:id,assignment:null})});loadDrivers()}
function fillDriverSelect(){
 const sel=document.getElementById('movement-driver');if(!sel)return;const cur=sel.value;
 sel.innerHTML='<option value="">اختار السواق (للتسليم)</option>'+drivers.map(d=>'<option value="'+d.id+'">'+esc(d.name)+(active(d)?' — GPS شغال':' — GPS مش شغال')+'</option>').join('');
 if(cur)sel.value=cur;
}
function ensureLeaflet(cb){
 if(window.L)return cb();
 const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
 const js=document.createElement('script');js.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';js.onload=cb;document.head.appendChild(js);
}
function hav(a,b){const R=6371,dLa=(b[0]-a[0])*Math.PI/180,dLo=(b[1]-a[1])*Math.PI/180,x=Math.sin(dLa/2)**2+Math.cos(a[0]*Math.PI/180)*Math.cos(b[0]*Math.PI/180)*Math.sin(dLo/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function renderMap(){
 const box=document.getElementById('drivers-map');if(!box)return;
 ensureLeaflet(()=>{
  if(!map){map=L.map('drivers-map').setView([30.0444,31.2357],11);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map)}
  markers.forEach(m=>map.removeLayer(m));markers=[];
  const pts=[];
  Object.entries(AREAS).slice(0,6).forEach(([name,ll])=>{const m=L.marker(ll).addTo(map).bindPopup(name);markers.push(m)});
  drivers.filter(d=>d.lat&&d.lng).forEach(d=>{
   const ll=[d.lat,d.lng];pts.push(ll);
   const dest=d.assignment?(d.assignment.direction==='return'?AREAS['المخزن الرئيسي']:(AREAS[d.assignment.place]||AREAS['المخزن الرئيسي'])):AREAS['المخزن الرئيسي'];
   const km=hav(ll,dest).toFixed(1);
   const m=L.marker(ll).addTo(map).bindPopup('<b>'+esc(d.name)+'</b><br>'+(d.assignment?(d.assignment.direction==='return'?'جاي من ':'رايح ')+esc(d.assignment.place)+'<br>'+esc(d.assignment.counts)+'<br>':'')+'فاضل تقريبًا '+km+' كم<br>'+ago(d.at));
   markers.push(m);
   const line=L.polyline([ll,dest],{color:'#2563eb',weight:5}).addTo(map);markers.push(line);
   fetch('https://router.project-osrm.org/route/v1/driving/'+ll[1]+','+ll[0]+';'+dest[1]+','+dest[0]+'?overview=full&geometries=geojson').then(r=>r.json()).then(j=>{
    const coords=j.routes&&j.routes[0]&&j.routes[0].geometry.coordinates;if(!coords)return;
    map.removeLayer(line);const route=L.polyline(coords.map(c=>[c[1],c[0]]),{color:'#2563eb',weight:6}).addTo(map);markers.push(route);
   }).catch(()=>{});
  });
  if(pts.length)map.fitBounds(pts.concat([[30.0444,31.2357]]),{padding:[30,30]});
  setTimeout(()=>map.invalidateSize(),200);
 });
}
function inject(){
 const grid=document.querySelector('.grid');
 if(grid&&!document.getElementById('drivers-tile')){
  const b=document.createElement('button');b.className='tile';b.id='drivers-tile';
  b.innerHTML='<i style="background:#2563eb">◎</i>تتبع السواقين GPS';
  b.onclick=()=>{show('drivers');loadDrivers()};grid.appendChild(b);
 }
 const main=document.querySelector('main');
 if(main&&!document.getElementById('screen-drivers')){
  const s=document.createElement('div');s.className='screen';s.id='screen-drivers';
  s.innerHTML='<button class="back" onclick="show(\'home\')">→ رجوع</button><div class="card"><h3>تتبع السواقين GPS</h3><div id="drivers-map" style="height:360px;border-radius:16px;overflow:hidden;margin-bottom:12px;background:#e5f0e8"></div><p class="muted">السواق يفعّل الموقع مرة واحدة من لينك الواتساب، ويخلي الداتا والـGPS شغالين. الخريطة تتحدث كل 20 ثانية.</p><label>اسم السواق</label><input id="driver-name" placeholder="اسم السواق"><label>رقم التليفون</label><input id="driver-phone" inputmode="tel" placeholder="01xxxxxxxxx"><button class="big" onclick="addDriver()">+ إضافة سواق</button></div><div class="card"><h3>قائمة السواقين</h3><div id="drivers-list">جاري التحميل…</div></div>';
  main.appendChild(s);
 }
 const notes=document.getElementById('notes');
 if(notes&&!document.getElementById('movement-driver')){
  const label=document.createElement('label');label.textContent='السواق اللي طالع بالشحنة';
  const sel=document.createElement('select');sel.id='movement-driver';
  sel.style.cssText='width:100%;padding:13px;border:2px solid #d7e6da;border-radius:15px;font-size:17px;font-family:inherit;background:#fbfdfb;color:#16342a;margin-bottom:10px';
  notes.parentNode.insertBefore(label,notes);notes.parentNode.insertBefore(sel,notes);
 }
 loadDrivers();
 setInterval(()=>{const s=document.getElementById('screen-drivers');if(s&&s.classList.contains('on'))loadDrivers()},20000);
}
window.loadDrivers=loadDrivers;window.addDriver=addDriver;window.deleteDriver=deleteDriver;window.clearAssignment=clearAssignment;
document.addEventListener('DOMContentLoaded',inject);if(document.readyState!=='loading')inject();
// After a successful delivery send, bind the chosen driver to the trip.
const origConfirm=window.confirmSend;
if(typeof origConfirm==='function'&&!window.__driverWrap){
 window.__driverWrap=true;
 window.confirmSend=async function(){
  const sel=document.getElementById('movement-driver');const driverId=sel?sel.value:'';
  let place='',counts='';
  try{const b=(window.blocks&&blocks.delivery||[]).find(x=>x.place);if(b){place=b.place;counts=['S','C','N','Y'].filter(t=>+b.counts[t]>0).map(t=>b.counts[t]+' '+t).join(' + ')}}catch(e){}
  await origConfirm.apply(this,arguments);
  const btn=document.getElementById('modal-send');
  if(driverId&&place&&btn&&btn.textContent.includes('اتبعتت')){
   try{await fetch('/api/driver-assignment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({driverId,assignment:{place,counts,direction:'out'}})})}catch(e){}
  }
 };
}
})();
