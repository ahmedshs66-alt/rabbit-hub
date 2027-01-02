(function(){
const BASE='https://docs.google.com/spreadsheets/d/1PLNhLqtjpNXgOe1Ahdg1hbWoQ6YAubfJY3-Z33bIE5Q/';
const TYPES=['S','C','N','Y'];
let reportType='all',period='today',lastLines=[],lastTitle='';
function parseCSV(t){const out=[];let row=[],cell='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'){row.push(cell);out.push(row);row=[];cell=''}else if(ch!=='\r')cell+=ch}if(cell||row.length){row.push(cell);out.push(row)}return out}
function parseDate(s){let m=String(s||'').match(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)(?::(\d+))?/);if(m)return new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5],+(m[6]||0));m=String(s||'').match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)(?::(\d+))?/);return m?new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)):null}
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmt(d){return d.toLocaleString('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})}
function shiftRange(now){
 const starts=[[0,'ليلي'],[8,'صباحي'],[16,'مسائي']];let cur=starts[0];
 for(const s of starts)if(now.getHours()>=s[0])cur=s;
 const start=new Date(now);start.setHours(cur[0],0,0,0);
 return{start,end:now,label:'الشفت '+cur[1]};
}
function range(now,dateValue){
 if(period==='shift')return shiftRange(now);
 if(period==='date'&&dateValue){const start=new Date(dateValue+'T00:00:00');const end=new Date(start);end.setDate(end.getDate()+1);return{start,end,label:dateValue}}
 const start=new Date(now);start.setHours(0,0,0,0);return{start,end:now,label:'اليوم'};
}
function movements(rows){
 const head=rows[0]||[],out=[];
 for(let r=1;r<rows.length;r++){
  const at=parseDate(rows[r][0]);if(!at)continue;
  const items=[];
  head.forEach((h,i)=>{const m=String(h||'').match(/^(استلام من|تسليم إلى) (.+) - ([SCNY])$/);if(!m)return;const n=+rows[r][i]||0;if(n>0)items.push({kind:m[1]==='استلام من'?'استلام':'تسليم',place:m[2],type:m[3],count:n})});
  if(items.length)out.push({at,name:rows[r][1]||'',items,notes:rows[r][13]||''});
 }
 return out.sort((a,b)=>a.at-b.at);
}
function totals(list){
 const o={استلام:{S:0,C:0,N:0,Y:0},تسليم:{S:0,C:0,N:0,Y:0}};
 list.forEach(m=>m.items.forEach(i=>o[i.kind][i.type]+=i.count));return o;
}
function typeLine(o){return TYPES.filter(t=>o[t]).map(t=>o[t]+' '+t).join(' + ')||'0'}
async function fetchCSV(url){const r=await fetch(url+'&t='+Date.now());if(!r.ok)throw new Error('sheet');return parseCSV(await r.text())}
async function build(){
 const box=document.getElementById('reports-preview');box.innerHTML='<p class="muted">جاري تجهيز التقرير من الشيت…</p>';
 try{
  const now=new Date(),rg=range(now,document.getElementById('report-date').value);
  const [moveRows,balanceRows,shipRows]=await Promise.all([
   fetchCSV(BASE+'gviz/tq?tqx=out:csv'),
   fetchCSV(BASE+'export?format=csv&gid=1497084483'),
   fetchCSV(BASE+'gviz/tq?tqx=out:csv&sheet='+encodeURIComponent('الشحنات'))
  ]);
  const all=movements(moveRows),list=all.filter(m=>m.at>=rg.start&&m.at<=rg.end),tot=totals(list);
  const main=balanceRows.find(r=>r[0]==='المخزن الرئيسي'&&r[5]);
  const charge=window.__chargeCompute?window.__chargeCompute(moveRows,now):null;
  const transit=shipRows.slice(1).filter(r=>r[8]==='في الطريق');
  const titles={shift:'تقرير الشفت',movements:'تقرير الحركات',charge:'تقرير البطاريات والشحن',transit:'تقرير في الطريق',all:'تقرير شامل'};
  lastTitle=titles[reportType];
  const lines=[lastTitle+' — المخزن الرئيسي','الفترة: '+rg.label+' | '+fmt(rg.start)+' إلى '+fmt(rg.end),'اتجهز: '+fmt(now),''];
  if(reportType==='shift'||reportType==='all'){
   lines.push('== تقرير الشفت ==','إجمالي الاستلام: '+typeLine(tot.استلام),'إجمالي التسليم: '+typeLine(tot.تسليم));
   if(main)lines.push('رصيد المخزن الحالي: S '+main[1]+' | C '+main[2]+' | N '+main[3]+' | Y '+main[4]+' | الإجمالي '+main[5]);
   lines.push('');
  }
  if(reportType==='movements'||reportType==='all'){
   lines.push('== الحركات ('+list.length+') ==');
   if(!list.length)lines.push('مفيش حركات في الفترة دي.');
   list.forEach(m=>{lines.push(fmt(m.at)+' | '+m.name);m.items.forEach(i=>lines.push(i.kind+' '+(i.kind==='استلام'?'من ':'إلى ')+i.place+': '+i.count+' '+i.type));if(m.notes)lines.push('ملاحظات: '+m.notes)});
   lines.push('');
  }
  if(reportType==='charge'||reportType==='all'){
   lines.push('== البطاريات والشحن N ==');
   if(charge){lines.push('توتال المخزن من دفعات الشحن: '+charge.total,'مشحون جاهز: '+(charge.full+charge.urgent)+' (كامل '+charge.full+' | مستعجل '+charge.urgent+')','على الشاحن لسه بيشحن: '+charge.charging);
    charge.batches.forEach(b=>lines.push(b.place+': '+b.remaining+' N | '+b.percent+'% | بدأ الشحن '+fmt(b.start)));}
   lines.push('');
  }
  if(reportType==='transit'||reportType==='all'){
   lines.push('== في الطريق ('+transit.length+') ==');
   if(!transit.length)lines.push('مفيش شحنات في الطريق.');
   transit.forEach(r=>{const incoming=String(r[0]).startsWith('RT-');const counts=TYPES.map((t,i)=>({t,n:+r[4+i]||0})).filter(x=>x.n).map(x=>x.n+' '+x.t).join(' + ');lines.push((incoming?'راجع من ':'رايح إلى ')+r[1]+': '+counts+' | '+r[0]+' | اتسجلت '+r[2]+' | المسلِّم '+r[3])});
   lines.push('');
  }
  lines.push('Created by Ahmed Abou Hussein');
  lastLines=lines;
  box.innerHTML='<div class="rev" style="white-space:pre-wrap">'+esc(lines.join('\n'))+'</div>';
 }catch(e){box.innerHTML='<p class="err">مش قادر أجهز التقرير من الشيت دلوقتي. اتأكد من النت وحاول تاني.</p>'}
}
function downloadPDF(){
 if(!lastLines.length)return;
 const w=window.open('','_blank');if(!w){alert('اسمح بفتح صفحة جديدة عشان PDF');return}
 w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+esc(lastTitle)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:28px;color:#16342a;line-height:1.9}h1{color:#007a44}pre{white-space:pre-wrap;font-family:inherit;font-size:16px}</style></head><body><h1>Rabbit Hub</h1><pre>'+esc(lastLines.join('\n'))+'</pre><script>window.onload=()=>window.print()<\/script></body></html>');w.document.close();
}
async function shareImage(){
 if(!lastLines.length)return;
 const width=1080,lineH=42,pad=55,height=Math.max(700,pad*2+lastLines.length*lineH);
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const c=canvas.getContext('2d');
 c.fillStyle='#f4f8f5';c.fillRect(0,0,width,height);c.fillStyle='#007a44';c.fillRect(0,0,width,105);
 c.fillStyle='#fff';c.font='bold 42px Tahoma,Arial';c.textAlign='center';c.fillText('Rabbit Hub — '+lastTitle,width/2,68);
 c.fillStyle='#16342a';c.font='30px Tahoma,Arial';c.textAlign='right';
 lastLines.forEach((line,i)=>c.fillText(line,width-pad,155+i*lineH,width-pad*2));
 const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
 const file=new File([blob],'rabbit-report.png',{type:'image/png'});
 if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:lastTitle});return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='rabbit-report.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function selectReport(type,el){reportType=type;document.querySelectorAll('[data-report]').forEach(x=>x.classList.toggle('on',x===el));build()}
function selectPeriod(p,el){period=p;document.querySelectorAll('[data-period]').forEach(x=>x.classList.toggle('on',x===el));document.getElementById('report-date').style.display=p==='date'?'block':'none';build()}
function init(){
 const grid=document.querySelector('.grid');if(!grid||document.getElementById('screen-reports'))return;
 const tile=document.createElement('button');tile.className='tile';tile.innerHTML='<i style="background:#0f766e">▤</i>تقارير';tile.onclick=()=>{show('reports');build()};grid.appendChild(tile);
 const screen=document.createElement('div');screen.className='screen';screen.id='screen-reports';
 screen.innerHTML='<button class="back" onclick="show(\'home\')">→ رجوع</button><div class="card"><h3>تقارير المخزن الرئيسي</h3><p class="muted">اختر التقرير والفترة</p>'
 +[['shift','تقرير الشفت','استلامات وتسليمات وأرصدة الشفت'],['movements','تقرير الحركات','كل حركة بالوقت والمسؤول والمخزن'],['charge','تقرير البطاريات والشحن','مشحون وعلى الشاحن ونسبة الشحن N'],['transit','تقرير في الطريق','الشحنات التي لم يؤكد استلامها'],['all','تقرير شامل','كل التقارير في ملف واحد']]
 .map(x=>'<button class="ghost report-choice'+(x[0]==='all'?' on':'')+'" data-report="'+x[0]+'" onclick="selectReport(\''+x[0]+'\',this)" style="text-align:right"><b>'+x[1]+'</b><br><span class="muted">'+x[2]+'</span></button>').join('')
 +'<label>الفترة</label><div class="tabs"><button class="tab on" data-period="today" onclick="selectPeriod(\'today\',this)">اليوم</button><button class="tab" data-period="shift" onclick="selectPeriod(\'shift\',this)">الشفت الحالي</button><button class="tab" data-period="date" onclick="selectPeriod(\'date\',this)">تاريخ محدد</button></div>'
 +'<input type="date" id="report-date" style="display:none;width:100%;padding:13px;border:2px solid #d7e6da;border-radius:15px;font-size:17px" onchange="buildReport()">'
 +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="big" onclick="downloadReportPDF()">تحميل PDF</button><button class="big wa" onclick="shareReportImage()">مشاركة صورة</button></div>'
 +'<button class="ghost" onclick="buildReport()">تحديث التقرير</button><div id="reports-preview" style="margin-top:14px"></div></div>';
 document.querySelector('main').appendChild(screen);
 const style=document.createElement('style');style.textContent='.report-choice.on{background:#009646;color:#fff;border-color:#009646}.report-choice.on .muted{color:#dcf5e4}';document.head.appendChild(style);
}
if(typeof window!=='undefined'){window.selectReport=selectReport;window.selectPeriod=selectPeriod;window.buildReport=build;window.downloadReportPDF=downloadPDF;window.shareReportImage=shareImage;document.addEventListener('DOMContentLoaded',init);if(document.readyState!=='loading')init()}
if(typeof module!=='undefined')module.exports={parseCSV,parseDate,movements,totals,shiftRange};
})();
