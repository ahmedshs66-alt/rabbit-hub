(function(){
const SHEET='https://docs.google.com/spreadsheets/d/1PLNhLqtjpNXgOe1Ahdg1hbWoQ6YAubfJY3-Z33bIE5Q/gviz/tq?tqx=out:csv';
const BALANCE='https://docs.google.com/spreadsheets/d/1PLNhLqtjpNXgOe1Ahdg1hbWoQ6YAubfJY3-Z33bIE5Q/gviz/tq?tqx=out:csv&gid=1497084483';
const POINTS=[[0,15],[60,42],[120,68],[180,90],[210,95],[240,100]];
function parseCSV(t){const out=[];let row=[],cell='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'){row.push(cell);out.push(row);row=[];cell=''}else if(ch!=='\r')cell+=ch}if(cell||row.length){row.push(cell);out.push(row)}return out}
function parseDate(s){let m=String(s||'').match(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)(?::(\d+))?/);if(m)return new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5],+(m[6]||0));m=String(s||'').match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)(?::(\d+))?/);return m?new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)):null}
function percent(mins){if(mins<=0)return POINTS[0][1];for(let i=1;i<POINTS.length;i++){const[a,pa]=POINTS[i-1],[b,pb]=POINTS[i];if(mins<=b)return Math.round(pa+(pb-pa)*(mins-a)/(b-a))}return 100}
function compute(rows,now,balanceN,swaps){
 const head=rows[0]||[];const events=[];
 for(let r=1;r<rows.length;r++){
  const at=parseDate(rows[r][0]);if(!at||at>now)continue;
  const byPlace={};
  head.forEach((h,i)=>{
   const m=String(h||'').match(/^(استلام من|تسليم إلى) (.+) - N$/);if(!m)return;
   const n=parseInt(rows[r][i]||'0',10);if(!(n>0))return;
   const kind=m[1]==='استلام من'?'receipt':'delivery';const place=m[2];
   const key=kind+'|'+place;byPlace[key]=(byPlace[key]||0)+n;
  });
  Object.entries(byPlace).forEach(([key,count])=>{const[kind,place]=key.split('|');events.push({at,kind,place,count})});
 }
 (swaps||[]).forEach(sw=>{const at=new Date(sw.at);if(at<=now&&sw.count>0)events.push({at,kind:'receipt',place:'تبديل صيانة',count:sw.count,swap:true})});
 events.sort((a,b)=>a.at-b.at||(a.kind==='receipt'?-1:1));
 const batches=[];
 for(const e of events){
  if(e.kind==='receipt'){
   if(e.place==='رصيد افتتاحي أو مورد')continue;
   batches.push({place:e.place,registered:e.at,start:new Date(e.at.getTime()+(e.swap?0:10*60000)),original:e.count,remaining:e.count});
  }else{
   let left=e.count;
   for(const b of batches){
    if(left<=0)break;
    if(b.registered>e.at||b.remaining<=0)continue;
    // FIFO across every batch, including fully charged older batches:
    // deliveries consume charged stock before batteries still charging.
    const take=Math.min(left,b.remaining);b.remaining-=take;left-=take;
   }
  }
 }
 const active=batches.filter(b=>b.remaining>0&&now>=b.registered&&now.getTime()<=b.start.getTime()+240*60000)
  .map(b=>{const mins=Math.max(0,(now-b.start)/60000);return{...b,percent:percent(mins),ready90:new Date(b.start.getTime()+180*60000),full:new Date(b.start.getTime()+210*60000),remove:new Date(b.start.getTime()+240*60000)}})
  .sort((a,b)=>a.start-b.start);
 // Reconcile with the real warehouse balance: active batches can never
 // exceed the N actually in the warehouse (sheet caches can lag a delivery).
 if(Number.isFinite(balanceN)){
  let excess=active.reduce((sum,b)=>sum+b.remaining,0)-balanceN;
  for(const b of active){if(excess<=0)break;const take=Math.min(excess,b.remaining);b.remaining-=take;excess-=take}
 }
 const live=active.filter(b=>b.remaining>0);
 const sum=f=>live.filter(f).reduce((s,b)=>s+b.remaining,0);
 const total=sum(()=>true),urgent=sum(b=>b.percent>=90&&b.percent<100),charging=sum(b=>b.percent<90);
 const olderFull=Number.isFinite(balanceN)?Math.max(0,balanceN-total):0;
 return{batches:live,total,warehouseTotal:Number.isFinite(balanceN)?balanceN:total,olderFull,full:sum(b=>b.percent>=100)+olderFull,urgent,charging};
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function time(d){return d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
async function fetchSwaps(){try{const r=await fetch('/api/maintenance-swaps?t='+Date.now());if(!r.ok)return[];const d=await r.json();return d.swaps||[]}catch(e){return[]}}
async function addMaintenanceSwap(id){const input=document.getElementById('swap-count');const count=parseInt(input&&input.value,10);if(!(count>=1&&count<=100)){alert('دخل عدد صحيح من 1 إلى 100');return}if(!confirm('تبديل '+count+' بطارية N مشحونة ببطاريات فاضية من الصيانة؟'))return;const r=await fetch('/api/maintenance-swaps',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({count})});if(!r.ok){alert('مش قادر أحفظ التبديل دلوقتي');return}loadCharge(id);if(window.loadChargeTotals)loadChargeTotals('charge-totals')}
async function cancelMaintenanceSwap(id){if(!confirm('إلغاء آخر تبديل صيانة؟'))return;await fetch('/api/maintenance-swaps/last',{method:'DELETE'});loadCharge(id);if(window.loadChargeTotals)loadChargeTotals('charge-totals')}
async function fetchBalanceN(){try{const r=await fetch(BALANCE+'&t='+Date.now());if(!r.ok)return NaN;const rows=parseCSV(await r.text());const row=rows.find(x=>x[0]==='المخزن الرئيسي'&&x[3]!=='');return row?parseInt(row[3],10):NaN}catch(e){return NaN}}
async function loadCharge(id){
 const el=document.getElementById(id);if(!el)return;
 const hasContent=el.innerHTML.trim().length>0;if(!hasContent)el.innerHTML='<p class="muted">جاري قراءة حركات الشيت…</p>';
 try{
  const [r,balanceN,swaps]=await Promise.all([fetch(SHEET+'&t='+Date.now()),fetchBalanceN(),fetchSwaps()]);if(!r.ok)throw new Error('sheet');
  const data=compute(parseCSV(await r.text()),new Date(),balanceN,swaps);
  const box=(n,label,bg,fg)=>'<div style="background:'+bg+';color:'+fg+';border-radius:16px;padding:14px 4px;text-align:center"><div style="font-size:30px;font-weight:900">'+n+'</div><div style="font-weight:800;font-size:14px">'+label+'</div></div>';
  let h='<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-bottom:10px">'
   +box(data.warehouseTotal,'توتال المخزن N','#e0f2fe','#075985')+box(data.total,'على الشاحن N','#dbeafe','#1e3a8a')+'</div>'
   +'<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px;margin-bottom:12px">'
   +box(data.full,'جاهز كامل','#dcfce7','#14532d')+box(data.urgent,'جاهز مستعجل','#fef3c7','#78350f')+box(data.charging,'لسه بيشحن','#dbeafe','#1e3a8a')+'</div>'
   + '<p style="font-weight:900;font-size:18px;margin:8px 0">توتال المخزن N: '+data.warehouseTotal+' | على الشاحن: '+data.total+' | مشحون جاهز: '+(data.full+data.urgent)+'</p>'
   +'<p class="muted" style="margin-top:0">العداد يبدأ بعد 10 دقائق من تسجيل الاستلام. البطاريات الراجعة غالبًا 15% إلى 20%. النسبة تقديرية: ساعة 42%، ساعتين 68%، 3 ساعات 90%، 3 ساعات ونص 95%، 4 ساعات 100%. الدفعة تخرج من عداد الشاحن بعد 4 ساعات من بدء الشحن.</p>';
  if(!data.batches.length)h+='<p class="muted">مفيش دفعات N على الشاحن في آخر 4 ساعات حسب الشيت.</p>';
  h+=data.batches.map(b=>{
   const color=b.percent>=100?'#059669':b.percent>=90?'#f59e0b':'#10b981';
   const note=b.percent>=100?'جاهزة تطلع دلوقتي':b.percent>=90?'ينفع تطلع مستعجل دلوقتي':'يوصل للمستعجل '+time(b.ready90)+' | جاهز كامل '+time(b.full);
   return '<div style="border:1px solid #dfe9e1;border-radius:16px;padding:13px;margin-bottom:10px">'
    +'<div style="display:flex;justify-content:space-between;gap:10px"><b>'+esc(b.place)+' | '+b.remaining+' N</b><b dir="ltr">'+b.percent+'%</b></div>'
    +(b.remaining!==b.original?'<div class="muted" style="font-size:13px">أصل الدفعة '+b.original+'، والباقي على الشاحن '+b.remaining+'</div>':'')
    +'<div style="height:11px;background:#e5ece7;border-radius:99px;overflow:hidden;margin:9px 0"><div style="height:100%;width:'+b.percent+'%;background:'+color+'"></div></div>'
    +'<div class="muted" style="font-size:14px;line-height:1.7">اتسجل الاستلام '+time(b.registered)+' | بدأ الشحن '+time(b.start)+'<br>'+note+'</div></div>';
  }).join('');
  h+='<div style="border:2px solid #f59e0b;background:#fffbeb;border-radius:16px;padding:14px;margin:12px 0"><b>تبديل بطاريات صيانة</b><p class="muted">بدّلت مشحون بفاضي من غير تسجيل فورم؟ دخل العدد وهيتنقص من المشحون ويدخل على الشاحن من دلوقتي.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:9px"><input type="number" id="swap-count" min="1" max="100" placeholder="عدد N"><button class="big" onclick="addMaintenanceSwap(\''+id+'\')">تبديل صيانة</button></div><button class="ghost" onclick="cancelMaintenanceSwap(\''+id+'\')">إلغاء آخر تبديل</button></div>';
  h+='<button class="ghost" onclick="loadCharge(\''+id+'\')">تحديث النسبة</button>';
  const swapInput=document.getElementById('swap-count');const swapValue=swapInput?swapInput.value:'';const scrollY=window.scrollY;if(el.innerHTML!==h){el.innerHTML=h;const ni=document.getElementById('swap-count');if(ni&&swapValue)ni.value=swapValue;window.scrollTo(0,scrollY)}
 }catch(e){if(!hasContent)el.innerHTML='<p class="err">مش قادر أقرأ الشيت دلوقتي. اتأكد من النت ودوس تحديث.</p><button class="ghost" onclick="loadCharge(\''+id+'\')">تحديث النسبة</button>'}
}
async function loadChargeTotals(id){
 const el=document.getElementById(id);if(!el)return;
 try{
  const [r,balanceN,swaps]=await Promise.all([fetch(SHEET+'&t='+Date.now()),fetchBalanceN(),fetchSwaps()]);if(!r.ok)throw new Error('sheet');
  const d=compute(parseCSV(await r.text()),new Date(),balanceN,swaps);
  const ready=d.full+d.urgent;
  const weighted=f=>{const rows=d.batches.filter(f);const n=rows.reduce((a,b)=>a+b.remaining,0);return n?Math.round(rows.reduce((a,b)=>a+b.remaining*b.percent,0)/n):0};
  const chargingPct=weighted(b=>b.percent<90),urgentPct=ready?Math.round((d.full*100+d.batches.filter(b=>b.percent>=90&&b.percent<100).reduce((a,b)=>a+b.remaining*b.percent,0))/ready):0;
  el.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:center">'
   +'<div style="background:#dcfce7;color:#14532d;border-radius:16px;padding:14px 6px"><div style="font-weight:900;font-size:20px">المشحون</div><div style="font-size:38px;font-weight:900">'+ready+'</div><div style="font-size:14px;font-weight:800">'+d.full+' كامل / '+d.urgent+' مستعجل</div><div style="font-size:14px">نسبته '+urgentPct+'%</div></div>'
   +'<div style="background:#dbeafe;color:#1e3a8a;border-radius:16px;padding:14px 6px"><div style="font-weight:900;font-size:20px">جاري الشحن</div><div style="font-size:38px;font-weight:900">'+d.charging+'</div><div style="font-size:15px;font-weight:800">النسبة المئوية '+chargingPct+'%</div></div></div>';
 }catch(e){el.innerHTML='<p class="muted">مش قادر أقرأ توتال الشحن دلوقتي.</p>'}
}
if(typeof window!=='undefined'){window.loadCharge=loadCharge;window.loadChargeTotals=loadChargeTotals;window.addMaintenanceSwap=addMaintenanceSwap;window.cancelMaintenanceSwap=cancelMaintenanceSwap;window.__chargeCompute=compute}
if(typeof module!=='undefined')module.exports={compute,parseCSV,percent};
})();
