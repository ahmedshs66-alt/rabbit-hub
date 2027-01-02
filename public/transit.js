(function(){
const URL='https://docs.google.com/spreadsheets/d/1PLNhLqtjpNXgOe1Ahdg1hbWoQ6YAubfJY3-Z33bIE5Q/gviz/tq?tqx=out:csv&sheet=%D8%A7%D9%84%D8%B4%D8%AD%D9%86%D8%A7%D8%AA';
const MOVE_URL='https://docs.google.com/spreadsheets/d/1PLNhLqtjpNXgOe1Ahdg1hbWoQ6YAubfJY3-Z33bIE5Q/gviz/tq?tqx=out:csv';
const BRANCH_URL='https://docs.google.com/spreadsheets/d/1PLNhLqtjpNXgOe1Ahdg1hbWoQ6YAubfJY3-Z33bIE5Q/gviz/tq?tqx=out:csv&sheet=Form%20responses%201';
function parseCSV(t){const out=[];let row=[],cell='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'){row.push(cell);out.push(row);row=[];cell=''}else if(ch!=='\r')cell+=ch}if(cell||row.length){row.push(cell);out.push(row)}return out}
function parseDate(s){const m=String(s||'').match(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)(?::(\d+))?/);if(m)return new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5],+(m[6]||0));const n=String(s||'').match(/(\d+)-(\d+)-(\d+) (\d+):(\d+)(?::(\d+))?/);return n?new Date(+n[1],+n[2]-1,+n[3],+n[4],+n[5],+(n[6]||0)):null}
function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function compute(rows,now){
 return rows.slice(1).filter(r=>r[8]==='في الطريق').map(r=>{
  const at=parseDate(r[2]);const counts={S:+r[4]||0,C:+r[5]||0,N:+r[6]||0,Y:+r[7]||0};
  return{id:r[0],place:r[1],at,atText:r[2],sender:r[3],counts,total:Object.values(counts).reduce((a,b)=>a+b,0),incoming:String(r[0]).startsWith('RT-'),minutes:at?Math.max(0,Math.floor((now-at)/60000)):0};
 }).filter(x=>x.at&&x.total>0).sort((a,b)=>b.at-a.at);
}
function render(list,incoming){
 const rows=list.filter(x=>x.incoming===incoming);
 if(!rows.length)return '<p class="muted">مفيش حاجة في الطريق دلوقتي.</p>';
 return rows.map(x=>{
  const types=['S','C','N','Y'].filter(t=>x.counts[t]>0).map(t=>'<span dir="ltr">'+x.counts[t]+' '+t+'</span>').join(' + ');
  const label=incoming?'عهدة سواق راجع من '+x.place:'عهدة سواق رايح إلى '+x.place;
  const time=x.at.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  return '<div class="logitem"><b>'+esc(label)+'</b><br>بطاريات: '+x.total+' — '+types+(x.devices?'<br>'+esc(x.devices):'')+'<br>اتسجلت على الفورم: '+time+'<br>بقالها في الطريق: '+x.minutes+' دقيقة<br><span class="muted">رقم الشحنة '+esc(x.id)+' | المسلِّم '+esc(x.sender)+'</span></div>';
 }).join('');
}
async function loadTransit(){
 const inn=document.getElementById('transit-in'),out=document.getElementById('transit-out');if(!inn||!out)return;
 try{
  const [r,mr,br]=await Promise.all([fetch(URL+'&t='+Date.now()),fetch(MOVE_URL+'&t='+Date.now()),fetch(BRANCH_URL+'&t='+Date.now())]);if(!r.ok)throw new Error('sheet');
  const list=compute(parseCSV(await r.text()),new Date());
  if(mr.ok){const notes={};parseCSV(await mr.text()).slice(1).forEach(row=>{if(row[13]&&row[13].includes('أجهزة'))notes[String(row[0]).trim()]=row[13].replace(/[\u2066\u2069]/g,'')});list.forEach(x=>x.devices=notes[String(x.atText).trim()]||'')}
  if(br.ok){const bnotes={};parseCSV(await br.text()).slice(1).forEach(row=>{if(row[11]&&/جهاز|أجهزة|اجهزه/.test(row[11]))bnotes[String(row[0]).trim()]=row[11]});list.forEach(x=>{if(x.incoming&&bnotes[String(x.atText).trim()]){const lines=bnotes[String(x.atText).trim()].split(/\n+/).map(v=>v.trim()).filter(Boolean);const start=lines.findIndex(v=>v.includes('تم تسليم'));x.devices='أجهزة جاية: '+(start>=0?lines.slice(start).join(' — '):lines.join(' — '))}})}
  inn.innerHTML=render(list,true);out.innerHTML=render(list,false);
 }catch(e){inn.textContent='مش قادر أقرأ شيت الشحنات دلوقتي.';out.textContent='مش قادر أقرأ شيت الشحنات دلوقتي.'}
}
if(typeof window!=='undefined'){window.loadTransit=loadTransit;window.__transitCompute=compute}
if(typeof module!=='undefined')module.exports={compute,parseCSV};
})();
