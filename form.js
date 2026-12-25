'use strict';
/* ส่วนกลางของทุกแบบ: วาดตัวหนังสือลงใบ ทำ PDF จำชื่อในเครื่อง เตือนช่อง
   แต่ละแบบต้องมี draw(full) check() pdfName() KEEP และเรียก boot() ท้ายสคริปต์
   ใบหลายหน้า: ประกาศ const PAGES=จำนวนหน้า หรือฟังก์ชันที่คืนจำนวนหน้า แล้วรับ draw(full,หน้า) · แบบที่ไม่มีช่องหัวหน้า: ประกาศ moreText() บอกข้อความใต้ส่วนที่พับ */
const DIR={dir:'นายอมรธีร์ ศรีสะอาด',dir1:'นายแพทย์ชำนาญการพิเศษ รักษาการในตำแหน่ง',dir2:'ผู้อำนวยการโรงพยาบาลพนา'};
/* ค่าเริ่มต้นของกลุ่มงานเจ้าของเว็บ ใช้เมื่อชื่อกลุ่มงานตรงกับ unit เท่านั้น เปลี่ยนกลุ่มงานแล้วช่องที่เหลือจะว่าง */
const GROUP={unit:'การแพทย์แผนไทยและการแพทย์ทางเลือก',office:'ศูนย์แพทย์แผนไทยพนา',noPrefix:'อจ 0033.308',head:'นางสาวฐิติมา ทวีท้าว',headpos:'เภสัชกรชำนาญการ'};
const MONTHS=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const DOW=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const el=id=>document.getElementById(id), val=id=>el(id).value.trim().replace(/\s+/g,' ');
const KEY='panaLeaveForm'; /* ใช้ร่วมกันทุกแบบ กรอกชื่อครั้งเดียวใช้ได้ทุกใบ ห้ามเปลี่ยนชื่อ */
const utc=s=>new Date(s+'T00:00:00Z');
const thai=(s,dow)=>{if(!s)return'';const d=utc(s);return(dow?'วัน'+DOW[d.getUTCDay()]+'ที่ ':'')+d.getUTCDate()+' '+MONTHS[d.getUTCMonth()]+' '+(d.getUTCFullYear()+543)};
let dirty=false;

/* ---------- วาดใบ (หน่วย pt บน A4) ใช้ภาพเดียวกันทั้งตัวอย่าง พิมพ์ และ PDF ---------- */
const cv=el('c'),g=cv.getContext('2d',{alpha:false}),L=56.7,R=538.6;
const font=(z,b)=>{g.font=(b?'700 ':'400 ')+z+'px Form'};
/* ตัวเลขทุกตัวในใบเป็นเลขไทย แปลงตอนวาด ช่องกรอกพิมพ์เลขแบบไหนก็ได้ */
const thNum=t=>String(t).replace(/[0-9]/g,c=>'๐๑๒๓๔๕๖๗๘๙'[c]),arNum=t=>t.replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c));
const width=(t,z=16,b)=>{font(z,b);return g.measureText(thNum(t)).width};
let overflow=new Set();
/* REC = รายการที่ word.js ใช้จดว่าใบมีอะไรตรงไหน ปกติเป็น null */
let REC=null;const note=o=>{if(REC)REC.push(o)};
function ink(t,x,y,o={}){if(REC){const w=width(t,o.z||16,o.b),l=o.a==='center'?x-w/2:o.a==='right'?x-w:x;note({k:'ink',t,x,y,z:o.z||16,b:o.b,a:o.a,l,r:l+w})}font(o.z||16,o.b);g.textAlign=o.a||'left';g.fillText(thNum(t),x,y)}
function dots(x1,x2,y){note({k:'dots',l:x1,r:x2,y});g.save();g.lineWidth=.9;g.setLineDash([.9,1.5]);g.beginPath();g.moveTo(x1,y+4.8);g.lineTo(x2,y+4.8);g.stroke();g.restore()}
function fit(t,max,min=11){let z=16;while(z>min&&width(t,z)>max)z-=.5;return{z,ok:width(t,z)<=max}}
function field(id,t,x1,x2,y){dots(x1,x2,y);if(!t)return;const f=fit(t,x2-x1-6);if(!f.ok)overflow.add(id);ink(t,x1+4,y,{z:f.z})}
function pieces(t){return typeof Intl!=='undefined'&&Intl.Segmenter?[...new Intl.Segmenter('th',{granularity:'word'}).segment(t)].map(s=>s.segment):t.split(/(?<= )/)}
function wrap(id,t,w1,w2){ // ไม่เกิน 2 บรรทัด
 if(!t)return{z:16,lines:['']};
 for(let z=16;z>=12;z-=.5){const lines=[''];for(const p of pieces(t)){const max=(lines.length===1?w1:w2)-6;if(width(lines.at(-1)+p,z)>max&&lines.at(-1)){lines.push(p.trimStart())}else lines[lines.length-1]+=p}
  if(lines.length<=2&&lines.every((l,i)=>width(l,z)<=(i?w2:w1)-6))return{z,lines};
  if(z===12){overflow.add(id);return{z,lines:lines.slice(0,2)}}}}
function box(x,y,on){note({k:'box',l:x,r:x+10,y,on});g.lineWidth=.8;g.strokeRect(x,y-8,8,8);if(on){g.save();g.lineWidth=1.6;g.beginPath();g.moveTo(x+1.2,y-4.5);g.lineTo(x+3.6,y-1.4);g.lineTo(x+8.8,y-10);g.stroke();g.restore()}}
function person(t,x,y,max){if(t){const f=fit('( '+t+' )',max);ink('( '+t+' )',x,y,{a:'center',z:f.z});return f.ok}ink('( ........................................ )',x,y,{a:'center'});return true}
const FULL=2480;
/* เตรียมกระดาษเปล่าก่อนวาดทุกครั้ง · land = หน้านี้เป็น A4 แนวนอน (841.89 x 595.28 pt) */
function sheet(full,land){
 const W=land?3508:FULL,w=full===true?W:Math.min(W,Math.max(600,Math.round(cv.clientWidth*(devicePixelRatio||1)))),h=Math.round(land?w*2480/3508:w*3508/2480);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 cv.style.aspectRatio=land?'297/210':'';if(land)note({k:'land'});
 overflow=new Set();const s=cv.width/(land?841.89:595.28);g.setTransform(s,0,0,s,0,0);g.fillStyle='#fff';g.fillRect(0,0,land?843:596,land?596:843);g.fillStyle=g.strokeStyle='#000';}
let timer;function redraw(){clearTimeout(timer);timer=setTimeout(()=>draw(),80)}

/* ---------- ตรวจช่อง ---------- */
function errBox(id){let e=el(id+'-err');if(!e){e=document.createElement('p');e.className='err';e.id=id+'-err';el(id).closest('.f').append(e)}return e}
function setErr(id,m){errBox(id).textContent=m||'';const i=el(id);if(m){i.setAttribute('aria-invalid','true');i.setAttribute('aria-describedby',id+'-err')}else{i.removeAttribute('aria-invalid');i.removeAttribute('aria-describedby')}}
/* แสดงข้อผิดทุกช่อง เปิดส่วนที่ซ่อนถ้ามีช่องผิดอยู่ข้างใน แล้วพาไปช่องแรก */
function report(e,ALL){
 ALL.forEach(k=>setErr(k,e[k]));const bad=ALL.filter(k=>e[k]);
 if(bad.length){if(bad.some(k=>el('more').contains(el(k))))el('more').open=true;el('msg').textContent='ยังไม่ครบหรือไม่ถูก '+bad.length+' ช่อง ดูข้อความสีแดงใต้ช่อง';el(bad[0]).focus();return false}
 el('msg').textContent='';return true}

/* ---------- PDF A4 จากภาพใบ หน้าละภาพ ---------- */
const pageCount=()=>typeof PAGES==='undefined'?1:typeof PAGES==='function'?PAGES():PAGES;
function makePdf(){
 const pages=pageCount(),enc=new TextEncoder(),out=[],off=[];let n=0;
 const put=d=>{const b=typeof d==='string'?enc.encode(d):d;out.push(b);n+=b.length},obj=(i,d)=>{off[i]=n;put(i+' 0 obj\n'+d+'\nendobj\n')};
 put('%PDF-1.4\n');obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids['+Array.from({length:pages},(_,i)=>3+i*3+' 0 R').join(' ')+']/Count '+pages+'>>');
 for(let p=0;p<pages;p++){const k=3+p*3;draw(true,p+1);const A=cv.width>cv.height?'841.89 595.28':'595.28 841.89';
  const jpg=Uint8Array.from(atob(cv.toDataURL('image/jpeg',.92).split(',')[1]),c=>c.charCodeAt(0));
  obj(k,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+A+']/Resources<</XObject<</I '+(k+2)+' 0 R>>>>/Contents '+(k+1)+' 0 R>>');
  const c='q '+A.replace(' ',' 0 0 ')+' 0 0 cm /I Do Q';obj(k+1,'<</Length '+c.length+'>>\nstream\n'+c+'\nendstream');
  off[k+2]=n;put((k+2)+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+cv.width+'/Height '+cv.height+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+jpg.length+'>>\nstream\n');put(jpg);put('\nendstream\nendobj\n')}
 const x=n,size=3+pages*3;put('xref\n0 '+size+'\n0000000000 65535 f \n'+off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<</Size '+size+'/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF');draw();
 return new Blob(out,{type:'application/pdf'})}
async function savePdf(){
 if(pageCount()>3){el('msg').textContent='กำลังทำ PDF '+pageCount()+' ใบ';await new Promise(r=>setTimeout(r,60))}
 return deliver(makePdf(),pdfName(),'pdf','PDF')}
/* ส่งไฟล์ให้ผู้ใช้: มือถือเปิดหน้าต่างแชร์ คอมดาวน์โหลด ใช้ทั้ง PDF และ Word */
async function deliver(blob,base,ext,kind){
 const name=base.replace(/[\\/:*?"<>|\s]+/g,'-')+'.'+ext,file=new File([blob],name,{type:blob.type});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){
  try{await navigator.share({files:[file]});el('msg').textContent='ส่งไฟล์ '+kind+' ให้แล้ว';return}catch(e){if(e.name==='AbortError'){el('msg').textContent='ยังไม่ได้บันทึก กดบันทึก '+kind+' อีกครั้งได้';return}}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);
 el('msg').textContent='บันทึก '+kind+' แล้ว เปิดไฟล์ในโฟลเดอร์ดาวน์โหลดเพื่อ'+(ext==='pdf'?'พิมพ์':'แก้หรือพิมพ์')+' ชื่อ '+name}

/* ---------- จำข้อมูลในเครื่อง (เก็บรวมทุกแบบ แบบหนึ่งไม่ลบช่องของอีกแบบ) ---------- */
const stored=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){return{}}};
function remember(){try{localStorage.setItem(KEY+'Keep',el('keep').checked?'1':'0');if(!el('keep').checked){localStorage.removeItem(KEY);return}
 const d=stored();for(const k of KEEP){if(val(k)===DIR[k]||own()&&val(k)===GROUP[k])delete d[k];else d[k]=val(k)}localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
function recall(){Object.entries(DIR).forEach(([k,v])=>{if(el(k))el(k).value=v});try{el('keep').checked=localStorage.getItem(KEY+'Keep')!=='0'}catch(e){}const d=stored();const mine=!d.unit||d.unit===GROUP.unit;
 KEEP.forEach(k=>{if(k in GROUP)el(k).value=d[k]||(mine?GROUP[k]:'');else if(typeof d[k]==='string')el(k).value=d[k]});wasOwn=own()}
const own=()=>!el('unit')||val('unit')===GROUP.unit;let wasOwn=true;
/* เปลี่ยนเป็นกลุ่มงานอื่น: ล้างชื่อหัวหน้าและหัวกระดาษที่ยังเป็นค่าเริ่มต้น · เปลี่ยนกลับ: เติมช่องที่ว่าง */
function groupChanged(){if(own()===wasOwn)return;wasOwn=own();for(const k in GROUP)if(k!=='unit'&&el(k)){if(wasOwn){if(!val(k))el(k).value=GROUP[k]}else if(val(k)===GROUP[k])el(k).value=''}
 if(!wasOwn)el('more').open=true}
/* ส่วนที่พับไว้ บอกชื่อที่จะลงใบตอนนี้เสมอ */
function moreNow(){if(typeof moreText==='function'){el('moreNow').textContent=moreText();return}const self=el('self')&&el('self').checked;el('moreNow').textContent=(self?'ผู้ชี้แจงเป็นหัวหน้าเอง':val('head')||'ยังไม่ใส่ชื่อหัวหน้า')+' และ '+(val('dir')||'ยังไม่ใส่ชื่อผู้อำนวยการ')}

const form=el('form');
form.addEventListener('input',e=>{if(e.target.id==='unit')groupChanged();moreNow()});
/* พิมพ์ปี พ.ศ. ในช่องวันที่ แปลงเป็น ค.ศ. ให้ */
form.addEventListener('input',e=>{if(e.target.type==='date'&&+e.target.value.slice(0,4)>=2400)e.target.value=(+e.target.value.slice(0,4)-543)+e.target.value.slice(4)},true);
form.addEventListener('submit',e=>{e.preventDefault();if(check()){remember();dirty=false;savePdf()}});
/* Safari พิมพ์หน้าเว็บนี้ออกมาเป็นหน้าว่าง (พบ 2026-12-25) จึงไม่มีปุ่มพิมพ์ ให้พิมพ์จาก PDF */
const UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1),SAFARI=!IOS&&/Safari\//.test(UA)&&!/Chrome|Chromium|Edg|Firefox/.test(UA);
/* กด Command + P ที่หน้านี้เองใน Safari: ใช้ภาพที่เตรียมไว้แทน canvas */
if(IOS||SAFARI){document.documentElement.classList.add('safari');const im=new Image();im.id='pimg';im.alt='';im.hidden=true;cv.after(im);let pt;const prep=()=>{draw(true);im.src=cv.toDataURL('image/jpeg',.92);draw()};
 form.addEventListener('input',()=>{clearTimeout(pt);pt=setTimeout(prep,500)});document.fonts.ready.then(()=>setTimeout(prep,300))}
if(!IOS&&!SAFARI){addEventListener('beforeprint',()=>{clearTimeout(timer);draw(true)});addEventListener('afterprint',()=>draw())}addEventListener('resize',redraw);
form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.preventDefault()});
addEventListener('beforeunload',e=>{if(dirty)e.preventDefault()});
if(/\bLine\//.test(navigator.userAgent)&&location.protocol.startsWith('http')){const u=new URL(location.href);u.searchParams.set('openExternalBrowser','1');el('lineLink').href=u;el('line').hidden=false}
/* ช่อง data-one ตัดบรรทัดบนจอได้ แต่ค่าต้องเป็นบรรทัดเดียว */
for(const x of document.querySelectorAll('[data-one]')){x.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault()});x.addEventListener('input',()=>{if(/\n/.test(x.value))x.value=x.value.replace(/\s*\n\s*/g,' ')},true)}
{const pa=document.querySelector('.paper');new ResizeObserver(()=>pa.style.setProperty('--h',pa.offsetHeight+'px')).observe(pa)}
/* ล้างที่จำไว้ในเครื่องนี้ กลับเป็นค่าเริ่มต้น ช่องอื่นที่กรอกอยู่ (วันที่ เหตุผล) ไม่หาย */
{const b=document.createElement('button');b.type='button';b.className='small';b.id='reset';b.textContent='ล้างที่จำไว้ กลับค่าเริ่มต้น';el('keep').closest('.keep').append(b);
 b.addEventListener('click',()=>{try{localStorage.removeItem(KEY)}catch(e){}
  for(const k of KEEP){{const i=el(k);i.value=DIR[k]||GROUP[k]||(i.tagName==='SELECT'?([...i.options].find(o=>o.defaultSelected)||i.options[0]).value:i.type==='hidden'?'':i.defaultValue)}if(el(k+'-err'))setErr(k)}if(el('self'))el('self').checked=false;wasOwn=true;
  (el('unit')||el(KEEP[0])).dispatchEvent(new Event('input',{bubbles:true}));el('msg').textContent='';b.textContent='กลับค่าเริ่มต้นแล้ว';setTimeout(()=>b.textContent='ล้างที่จำไว้ กลับค่าเริ่มต้น',2500)})}
function boot(){recall();moreNow();draw();Promise.all([document.fonts.load('400 16px Form','ก'),document.fonts.load('700 16px Form','ก')]).then(()=>draw())}
