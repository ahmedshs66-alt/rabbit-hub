(function(){
let DATA=null,stream=null,scanTimer=null,lastResult='';
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
async function loadData(){if(DATA)return DATA;const r=await fetch('/battery-codes.json');DATA=await r.json();return DATA}
function stopCamera(){if(scanTimer)clearInterval(scanTimer);scanTimer=null;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}const v=document.getElementById('code-video');if(v)v.style.display='none'}
async function startCamera(){
 const msg=document.getElementById('code-msg'),video=document.getElementById('code-video');
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  video.srcObject=stream;video.style.display='block';await video.play();
  msg.textContent='وجّه الكاميرا على الباركود…';
  if('BarcodeDetector' in window){
   const detector=new BarcodeDetector({formats:['code_128','code_39','qr_code','ean_13','ean_8']});
   scanTimer=setInterval(async()=>{try{const found=await detector.detect(video);if(found.length){stopCamera();lookupCode(found[0].rawValue)}}catch(e){}},500);
  }else{
   msg.textContent='الكاميرا فتحت، لكن المتصفح مش بيدعم قراءة الباركود مباشرة. صوّر صورة وارفعها أو اكتب الكود.';
  }
 }catch(e){msg.textContent='مش قادر أفتح الكاميرا. اسمح بالكاميرا أو ارفع صورة أو اكتب الكود.'}
}
async function decodeImage(file){
 const msg=document.getElementById('code-msg');msg.textContent='بقرأ الكود من الصورة…';
 try{
  if('BarcodeDetector' in window){
   const bmp=await createImageBitmap(file);const detector=new BarcodeDetector({formats:['code_128','code_39','qr_code','ean_13','ean_8']});
   const found=await detector.detect(bmp);if(found.length){lookupCode(found[0].rawValue);return}
  }
  msg.textContent='مش قادر أقرأ الباركود من الصورة دي. قرّب الصورة وخلي الكود واضح، أو اكتبه يدويًا.';
 }catch(e){msg.textContent='مش قادر أقرأ الصورة. جرّب صورة أوضح أو اكتب الكود.'}
}
function renderPage(page,highlight){
 const items=(DATA.pages[String(page)]||[]).slice().sort((a,b)=>a[1]-b[1]||a[2]-b[2]);
 const maxRow=Math.max(...items.map(x=>x[1]),1);
 let h='<div style="background:#fff;border:2px solid #d7e6da;border-radius:16px;padding:12px;margin-top:12px"><div style="font-weight:900;color:#b45309;font-size:22px;text-align:left" dir="ltr">BR'+page+'</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:10px">';
 for(let r=1;r<=maxRow;r++)for(let c=1;c<=3;c++){
  const item=items.find(x=>x[1]===r&&x[2]===c);const hl=item&&item[0]===highlight;
  h+='<div style="min-height:58px;border:'+(hl?'4px solid #dc2626;background:#fee2e2':'1px solid #d7e6da;background:#fbfdfb')+';border-radius:8px;padding:5px;text-align:center;overflow:hidden">'
   +(item?'<div style="height:28px;background:repeating-linear-gradient(90deg,#111 0 2px,#fff 2px 5px,#111 5px 6px,#fff 6px 10px)"></div><div dir="ltr" style="font-size:9px;font-weight:'+(hl?'900':'400')+';margin-top:4px;word-break:break-all">'+esc(item[0])+'</div>':'')
   +'</div>';
 }
 return h+'</div></div>';
}
async function lookupCode(raw){
 const code=String(raw||'').trim().toUpperCase();const box=document.getElementById('code-result'),msg=document.getElementById('code-msg');
 if(!code){msg.textContent='اكتب الكود الأول.';return}
 document.getElementById('code-input').value=code;msg.textContent='بدور على الكود…';
 await loadData();const found=DATA.codes[code];
 if(!found){box.innerHTML='<p class="err">الكود ده مش موجود في الشيت: '+esc(code)+'</p>';msg.textContent='';lastResult='';return}
 msg.textContent='';
 lastResult=code+'\n'+found.map(x=>'صفحة '+x[0]).join('\n');
 box.innerHTML=found.map(x=>'<div class="rev" style="text-align:center"><div dir="ltr" style="font-weight:900;font-size:20px">'+esc(code)+'</div><div style="font-size:34px;font-weight:900;color:#009646">صفحة '+x[0]+'</div><div class="muted">الصف '+x[1]+' — العمود '+x[2]+'</div></div>'+renderPage(x[0],code)).join('')
  +(found.length>1?'<p class="err">تنبيه: الكود ده متكرر في أكتر من صفحة، وكل الصفحات ظاهرة فوق.</p>':'')
  +'<button class="big wa" onclick="copyCodeResult()">نسخ الكود والصفحة</button>';
}
async function copyCodeResult(){try{await navigator.clipboard.writeText(lastResult);alert('اتنسخ الكود والصفحة')}catch(e){alert(lastResult)}}
function init(){
 const grid=document.querySelector('.grid');if(!grid||document.getElementById('screen-code'))return;
 const tile=document.createElement('button');tile.className='tile';tile.innerHTML='<i style="background:#dc2626">▦</i>اسأل مشمش عن الكود';tile.onclick=()=>{show('code');loadData()};grid.appendChild(tile);
 const screen=document.createElement('div');screen.className='screen';screen.id='screen-code';
 screen.innerHTML='<button class="back" onclick="stopCodeCamera();show(\'home\')">→ رجوع</button><div class="card"><h3>اسأل مشمش عن الكود</h3><p class="muted">صوّر كود البطارية أو ارفع صورة أو اكتبه، وأنا أقولك صفحته وأعلّم عليه بالأحمر.</p>'
 +'<video id="code-video" playsinline muted style="display:none;width:100%;border-radius:16px;background:#111"></video>'
 +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="big" onclick="startCodeCamera()">افتح الكاميرا</button><label class="big" style="background:#073b2c;text-align:center;cursor:pointer">ارفع صورة<input type="file" accept="image/*" capture="environment" style="display:none" onchange="decodeCodeImage(this.files[0])"></label></div>'
 +'<label>أو اكتب الكود</label><input type="text" id="code-input" dir="ltr" placeholder="TB0D..." style="text-align:left">'
 +'<button class="ghost" onclick="lookupBatteryCode(document.getElementById(\'code-input\').value)">ابحث عن الكود</button>'
 +'<p class="muted" id="code-msg"></p><div id="code-result"></div></div>';
 document.querySelector('main').appendChild(screen);
}
if(typeof window!=='undefined'){window.startCodeCamera=startCamera;window.stopCodeCamera=stopCamera;window.decodeCodeImage=decodeImage;window.lookupBatteryCode=lookupCode;window.copyCodeResult=copyCodeResult;document.addEventListener('DOMContentLoaded',init);if(document.readyState!=='loading')init()}
if(typeof module!=='undefined')module.exports={};
})();
