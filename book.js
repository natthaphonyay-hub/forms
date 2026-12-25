'use strict';
/* สมุดข้อมูลในเครื่อง ใช้ร่วมกันทุกแบบ โหลดหลัง form.js และ word.js (ใช้ el val stored deliver zip)
   แบบที่จะใช้ ประกาศ BOOK ก่อนโหลดไฟล์นี้
     BOOK={groups:[{kind:'people'|'places', pairs:[[ช่องชื่อ,ช่องคู่ (ไม่มีก็ได้ หรือเป็นช่องซ่อน)]], ask:มีปุ่มจำไหม, once:เลือกซ้ำในใบเดียวไม่ได้}]}
   เก็บใน localStorage ชื่อ panaBook ของเครื่องผู้ใช้ ไม่มีการส่งออก · "ข้อมูลของฉัน" ใช้ที่จำเดิมของ form.js (KEY) ไม่เก็บซ้ำ */
{
const BK='panaBook',LEN=200,ROWS=2000,
 KINDS={people:{sheet:'คน',unit:'คน',it:'คนนี้',a:'คำนำหน้า ชื่อ สกุล',b:'ตำแหน่ง'},places:{sheet:'สถานที่',unit:'แห่ง',it:'สถานที่นี้',a:'สถานที่',b:'จังหวัด'}},
 ME=[['fullname','คำนำหน้า ชื่อ สกุล'],['position','ตำแหน่ง'],['unit','กลุ่มงาน/หน่วยงาน'],['head','ชื่อหัวหน้ากลุ่มงาน'],['headpos','ตำแหน่งหัวหน้า']];
const make=(tag,props={},...kids)=>{const x=document.createElement(tag);for(const[k,v]of Object.entries(props))k in x?x[k]=v:x.setAttribute(k,v);x.append(...kids.filter(k=>k!=null&&k!==''));return x};
{const s=document.currentScript.src;document.head.append(make('link',{rel:'stylesheet',href:s.replace(/book\.js/,'book.css')}))}

/* ---------- ข้อมูล: ทุกแถวเป็น {a:ชื่อ, b:ตำแหน่งหรือจังหวัด} · ของที่อ่านกลับมาไม่เชื่อ ล้างและตัดความยาวทุกครั้ง ---------- */
const clean=s=>(typeof s==='string'||typeof s==='number'?String(s):'').replace(/\u0e4d\u0e32/g,'\u0e33').replace(/[\u0000-\u001f\u007f\u00a0\u200b-\u200f\u2028\u2029\ufeff]/g,' ').replace(/\s+/g,' ').trim().slice(0,LEN);
const row=(k,a,b)=>({a:clean(a),b:k==='places'?clean(b).replace(/^(จังหวัด|จ\.)\s*/,''):clean(b)});
const TITLE=/^(นางสาว|นางแพทย์|นายแพทย์|นาง|นาย|น\.\s?ส\.|ว่าที่\s?ร้อย(ตรี|โท|เอก)(หญิง)?|ว่าที่\s?ร\.\s?(ต|ท|อ)\.(หญิง)?|ดร\.|(แพทย์|เภสัชกร|ทันตแพทย์)หญิง|(เภสัชกร|ทันตแพทย์)(?=\s|[ก-ฮเ-ไ])|ภก\.|ภญ\.|นพ\.|พญ\.|ทพ\.|ทพญ\.|พท\.(ป\.)?)\s*/;
const bare=s=>{let t=s;while(TITLE.test(t)&&t.replace(TITLE,''))t=t.replace(TITLE,'');return t};
const squash=s=>s.replace(/\s/g,'').toLowerCase(),core=(k,s)=>squash(k==='people'?bare(s):s);
const sex=s=>/^(นางสาว|นาง(?!แพทย์)|น\.\s?ส\.|พญ|ภญ|ทพญ)|^[^ ]*หญิง/.test(s.slice(0,s.length-bare(s).length))?'f':/^(นาย|นพ|ภก|ทพ\.)/.test(s)?'m':'';
/* คนเดียวกัน = ชื่อสกุลตรงกัน คำนำหน้าไม่ขัดกัน (นาย กับ นางสาว เป็นคนละคน) · สถานที่เดียวกัน = ชื่อตรงกัน จังหวัดไม่ขัดกัน */
const same=(k,x,y)=>core(k,x.a)===core(k,y.a)&&(k==='people'?!sex(x.a)||!sex(y.a)||sex(x.a)===sex(y.a):!x.b||!y.b||squash(x.b)===squash(y.b));
const is=(x,y)=>x.a===y.a&&x.b===y.b;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function load(){const o={v:1,people:[],places:[],saved:'',changed:false};let d;try{d=JSON.parse(localStorage.getItem(BK)||'null')}catch(e){}
 if(!d||d.v!==1)return o;for(const k in KINDS)if(Array.isArray(d[k]))o[k]=d[k].slice(0,ROWS).map(r=>row(k,r&&r.a,r&&r.b)).filter(r=>r.a);
 o.saved=/^\d{4}-\d\d-\d\d$/.test(d.saved)?d.saved:'';o.changed=!!d.changed;return o}
function store(d){try{localStorage.setItem(BK,JSON.stringify(d));return true}catch(e){return false}}
const NOSTORE='เครื่องนี้ไม่ยอมให้เก็บข้อมูล อาจเปิดแบบส่วนตัวอยู่ หรือที่เก็บเต็ม';
const sortTh=a=>a.sort((x,y)=>bare(x.a).localeCompare(bare(y.a),'th'));
/* เทียบแถวใหม่กับสมุด d ยังไม่แก้อะไร · แถวใหม่ที่ไม่มีคำนำหน้าหรือช่องคู่ว่าง ไม่ลบของเดิม · from เป็นแถวใน d ตัวนั้น ต้อง apply กับ d เดียวกัน */
const mix=(k,o,r)=>({a:k==='people'&&bare(r.a)===r.a&&core(k,o.a)===core(k,r.a)?o.a:r.a,b:r.b||o.b});
function compare(k,rows,d){const group=a=>{const m=new Map();for(const x of a){const c=core(k,x.a);m.has(c)?m.get(c).push(x):m.set(c,[x])}return m},have=group(d[k]),seen=new Map(),uniq=[],twice=[];
 for(const x of rows){const c=core(k,x.a),L=seen.get(c)||seen.set(c,[]).get(c),y=L.find(y=>same(k,x,y));if(y){if(!is(x,y))twice.push(x.a);Object.assign(y,mix(k,y,x))}else{const n={...x};L.push(n);uniq.push(n)}}
 const out={add:[],edit:[],same:0,twice};
 for(const x of uniq){const L=have.get(core(k,x.a))||[],o=L.find(y=>is(x,y))||L.find(y=>same(k,x,y));if(!o){out.add.push(x);continue}const to=mix(k,o,x);is(o,to)?out.same++:out.edit.push({from:o,to})}
 return out}
function apply(k,c,d){const e=new Map(c.edit.map(x=>[x.from,x.to]));d[k]=sortTh([...d[k].map(x=>e.get(x)||x),...c.add]);if(c.add.length||c.edit.length)d.changed=true}
const from2=(k,x)=>[x.from.a!==x.to.a?x.from.a+' เป็น '+x.to.a:x.to.a,x.from.b!==x.to.b?KINDS[k].b+' '+(x.from.b||'ว่าง')+' เป็น '+x.to.b:''].filter(Boolean).join(' ');

/* ---------- ช่องพิมพ์แล้วเลือก (combobox ตามแบบ W3C APG) ---------- */
const live=make('p',{className:'bk-sr',role:'status'});document.body.append(live);
const groups=BOOK.groups.map(g=>({...g}));let quiet=false,openBox=null;
const inUse=(g,id)=>new Set(g.once?[...g.pairs.map(p=>p[0]).filter(x=>x!==id),'fullname'].filter(x=>el(x)&&val(x)).map(x=>core('people',val(x))):[]);
function find(k,text,skip){const q=squash(text),n=squash(bare(clean(text))),hit=[];
 for(const r of load()[k]){if(k==='people'&&skip.has(core(k,r.a)))continue;const full=squash(r.a),parts=bare(r.a).split(' ').map(squash);
  const s=!q||!n?1:parts.some(p=>p.startsWith(n))||squash(bare(r.a)).startsWith(n)?0:full.includes(q)||full.includes(n)?1:-1;if(s>=0)hit.push([s,r])}
 return hit.sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
function combo(g,[aId,bId]){
 const k=g.kind,a=el(aId),b=bId&&el(bId),far=!b||b.type==='hidden',vb=()=>b?val(bId):'',host=a.closest('.f'),ul=make('ul',{className:'bk-list',id:aId+'-list',role:'listbox',hidden:true,'aria-label':k==='people'?'ชื่อในสมุดข้อมูล':'สถานที่ในสมุดข้อมูล'});
 let items=[],at=-1,chosen=null,wiped=false;host.classList.add('bk-host');host.append(ul);
 for(const[n,v]of[['role','combobox'],['aria-autocomplete','list'],['aria-expanded','false'],['aria-controls',ul.id]])a.setAttribute(n,v);
 const close=()=>{ul.hidden=true;at=-1;a.setAttribute('aria-expanded','false');a.removeAttribute('aria-activedescendant');if(openBox===close)openBox=null};
 const mark=i=>{at=i;[...ul.children].forEach((li,j)=>li.setAttribute('aria-selected',j===i));if(i<0){a.removeAttribute('aria-activedescendant');return}a.setAttribute('aria-activedescendant',ul.children[i].id);ul.children[i].scrollIntoView({block:'nearest'})};
 const show=()=>{const exact=load()[k].some(r=>r.a===val(aId)&&(!b||r.b===val(bId)));items=exact?[]:find(k,val(aId),inUse(g,aId));if(!items.length){close();return}
  if(openBox&&openBox!==close)openBox();openBox=close;ul.replaceChildren(...items.map((r,i)=>make('li',{id:ul.id+i,role:'option','aria-selected':'false'},make('span',{textContent:r.a}),r.b?make('span',{textContent:r.b}):null)));
  ul.style.top=a.offsetTop+a.offsetHeight+'px';ul.hidden=false;ul.scrollTop=0;at=-1;a.removeAttribute('aria-activedescendant');a.setAttribute('aria-expanded','true');live.textContent='มี '+items.length+' รายการในสมุด กดลูกศรลงเพื่อเลือก';fitList()};
 /* รายการต้องอยู่ในจอเสมอ รวมตอนแป้นพิมพ์มือถือขึ้นมา */
 const fitList=()=>{if(ul.hidden)return;const V=visualViewport,h=V?V.offsetTop+V.height:innerHeight,over=ul.getBoundingClientRect().bottom+8-h,room=host.getBoundingClientRect().top-8;if(over>0&&room>0)scrollBy({top:Math.min(over,room)})};if(window.visualViewport)visualViewport.addEventListener('resize',fitList);
 const put=(x,v)=>{x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))};
 const pick=r=>{quiet=true;put(a,r.a);if(b)put(b,r.b);quiet=false;chosen=r;wiped=false;close();live.textContent='เลือก '+r.a+(r.b?' '+KINDS[k].b+' '+r.b:'');if(!r.b&&!far)b.focus()};
 a.addEventListener('focus',()=>{const m=load()[k].find(r=>core(k,r.a)===core(k,val(aId))&&r.b&&r.b===vb());if(m){chosen=m;wiped=false}else if(!wiped)chosen=b&&far&&val(aId)&&vb()?{a:val(aId),b:vb()}:null;if(!quiet)show()});
 a.addEventListener('click',()=>{if(ul.hidden)show()});
 a.addEventListener('input',()=>{if(quiet)return;
  /* ชื่อไม่ตรงคนที่เลือกไว้แล้ว ตำแหน่งของคนนั้นต้องไม่ค้าง · พิมพ์กลับมาตรงก็คืนให้ · แก้แค่คำนำหน้าไม่นับ */
  if(b&&chosen&&chosen.b){const hit=core(k,val(aId))===core(k,chosen.a),set=v=>{quiet=true;put(b,v);quiet=false};if(!hit&&val(bId)===chosen.b){set('');wiped=true}else if(hit&&wiped&&!val(bId)){set(chosen.b);wiped=false}}
  show()});
 a.addEventListener('blur',close);
 a.addEventListener('keydown',e=>{if(e.isComposing)return;const n=items.length;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(ul.hidden)show();if(ul.hidden)return;e.preventDefault();mark(e.key==='ArrowDown'?(at+1)%n:(at<=0?n:at)-1)}
  else if(e.key==='Enter'&&!ul.hidden&&at>=0){e.preventDefault();pick(items[at])}
  else if(e.key==='Escape'&&!ul.hidden){e.preventDefault();close()}});
 ul.addEventListener('mousedown',e=>e.preventDefault());
 ul.addEventListener('click',e=>{const li=e.target.closest('li');if(li)pick(items[[...ul.children].indexOf(li)])});
 return a}
for(const g of groups)g.inputs=g.pairs.map(p=>combo(g,p));

/* ---------- ปุ่มจำไว้ในสมุด: กลุ่มละปุ่มเดียว ขึ้นเมื่อมีชื่อใหม่ที่กรอกครบคู่แล้ว ---------- */
const keepOn=()=>el('keep').checked;
/* ต่างแค่คำนำหน้า ไม่ชวนแก้สมุด (น.ส. กับ นางสาว) */
const fresh=(g,d)=>{const c=compare(g.kind,g.pairs.filter(([a,b])=>val(a)&&val(b)&&!el(a).closest('[hidden]')).map(([a,b])=>row(g.kind,val(a),val(b))),d);c.edit=c.edit.filter(x=>x.from.b!==x.to.b).map(x=>({from:x.from,to:{a:x.from.a,b:x.to.b}}));return c};
for(const g of groups)if(g.ask){g.box=make('div',{className:'bk-ask',hidden:true});el(g.pairs.at(-1)[1]).closest('.g2').after(g.box)}
function offer(){for(const g of groups)if(g.box){const c=keepOn()?fresh(g,load()):{add:[],edit:[]},sig=JSON.stringify([c.add,c.edit]),k=g.kind,K=KINDS[k];if(sig===g.sig)continue;g.sig=sig;
  if(!c.add.length&&!c.edit.length){if(!g.done)g.box.hidden=true;continue}g.done=false;
  const go=(t,part)=>{const b=make('button',{type:'button',className:'small',textContent:t});b.addEventListener('click',()=>{const d=load();apply(k,part(fresh(g,d)),d);const ok=store(d),p=make('p',{textContent:ok?'จำไว้ในสมุดแล้ว ครั้งหน้าพิมพ์แล้วเลือกได้':NOSTORE,tabIndex:-1});g.done=true;g.sig='';g.box.replaceChildren(p);p.focus();live.textContent=p.textContent;counts();later()});return b};
  g.box.replaceChildren(...(c.add.length?[go('จำ '+(c.add.length===1?(k==='people'?bare(c.add[0].a).split(' ')[0]:c.add[0].a):c.add.length+' '+K.unit+'ใหม่')+' ไว้ในสมุด',c=>({add:c.add,edit:[]}))]:[]),
   ...c.edit.map(x=>go('แก้'+K.b+'ของ '+x.to.a+' ในสมุด จาก '+(x.from.b||'ว่าง')+' เป็น '+x.to.b,c=>({add:[],edit:c.edit.filter(y=>y.to.a===x.to.a&&y.to.b===x.to.b)}))));g.box.hidden=false}}
/* รอให้หยุดพิมพ์และไม่ได้กดค้างอยู่ ปุ่มที่โผล่มาจะได้ไม่ดันปุ่มที่กำลังกด */
let wait,held=false;const later=()=>{clearTimeout(wait);wait=setTimeout(()=>held?later():offer(),350)};
addEventListener('pointerdown',()=>held=true,true);for(const t of['pointerup','pointercancel'])addEventListener(t,()=>setTimeout(()=>held=false,60),true);
form.addEventListener('input',e=>{for(const g of groups)if(g.done&&g.pairs.flat().includes(e.target.id)){g.done=false;g.box.hidden=true}later()});form.addEventListener('click',later);

/* ---------- อ่านและเขียน Excel ในเครื่อง ไม่ใช้ไลบรารี ---------- */
const bad=t=>Object.assign(new Error(t),{say:true}),esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function unzip(buf){const v=new DataView(buf),n=v.byteLength,dec=new TextDecoder(),out={};if(n>=4&&v.getUint32(0)===0xd0cf11e0)throw bad('ไฟล์นี้เป็น Excel รุ่นเก่า (.xls) หรือใส่รหัสผ่านไว้ เปิดใน Excel แล้วบันทึกเป็น .xlsx แบบไม่ใส่รหัส');
 let e=n-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw bad('ไฟล์นี้ไม่ใช่ Excel แบบ .xlsx');
 if(typeof DecompressionStream==='undefined')throw bad('เบราว์เซอร์รุ่นนี้เปิด Excel ไม่ได้ ให้ก๊อปตารางมาวางแทน');
 let p=v.getUint32(e+16,true),left=2e7;for(let i=v.getUint16(e+10,true);i>0;i--){const m=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),at=v.getUint32(p+42,true),name=dec.decode(new Uint8Array(buf,p+46,nl));p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  if(!/^xl\/(workbook|sharedStrings|_rels\/workbook|worksheets\/[^/]+)\.xml(\.rels)?$/.test(name))continue;const data=new Uint8Array(buf,at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),size);
  if(m===0){out[name]=dec.decode(data);continue}if(m!==8)throw bad('เปิดไฟล์นี้ไม่ได้ ลองบันทึกใหม่เป็น .xlsx');
  const r=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[];for(;;){const{done,value}=await r.read();if(done)break;left-=value.length;if(left<0){r.cancel();throw bad('ไฟล์ใหญ่เกินไป คัดเฉพาะรายชื่อไว้ในไฟล์ใหม่')}parts.push(value)}
  out[name]=dec.decode(await new Blob(parts).arrayBuffer())}
 return out}
async function readXlsx(file){if(file.size>5e6)throw bad('ไฟล์ใหญ่เกิน 5 MB คัดเฉพาะรายชื่อไว้ในไฟล์ใหม่');
 const z=await unzip(await file.arrayBuffer()),xml=s=>new DOMParser().parseFromString(s||'<x/>','application/xml'),all=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
 const text=n=>all(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join(''),ss=all(xml(z['xl/sharedStrings.xml']),'si').map(text);
 const rel=new Map(all(xml(z['xl/_rels/workbook.xml.rels']),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target').replace(/^\/?(xl\/)?/,'xl/')]));
 return all(xml(z['xl/workbook.xml']),'sheet').map(s=>{const id=[...s.attributes].find(x=>x.localName==='id'&&x.name!=='id'),src=id&&z[rel.get(id.value)];
  return{name:clean(s.getAttribute('name')),rows:src?all(xml(src),'row').slice(0,ROWS*3).map(r=>{const o=[];all(r,'c').forEach((c,i)=>{const L=(c.getAttribute('r')||'').match(/^[A-Z]+/);let x=i;if(L){x=0;for(const ch of L[0])x=x*26+ch.charCodeAt(0)-64;x--}if(x>60)return;const t=c.getAttribute('t'),w=all(c,'v')[0];o[x]=clean(t==='inlineStr'?text(c):!w||t==='e'?'':t==='s'?ss[+w.textContent]:w.textContent)});return Array.from(o,x=>x||'')}):[]}})}
/* ตารางเป็นแถวของสมุด: มีหัวตารางใช้ตามหัว เลือกหัวที่ตรงที่สุดก่อน (ชื่อเล่น ชื่อตำแหน่ง ชื่อหน่วยงาน ตำแหน่งเลขที่ ไม่นับ) แยกคำนำหน้า ชื่อ สกุล คนละช่องก็ได้ · ไม่มีหัวใช้สองช่องแรก */
const flat=c=>(c||'').replace(/[\s\-–—/.:*]|\(.*?\)/g,''),
 HEAD={people:[/^(คำนำหน้า(นาม)?)?ชื่อ(ตัว)?(และ)?(นาม)?สกุล/,/^ชื่อ(ตัว)?$/,/^(ราย)?ชื่อ(ผู้|บุคลากร|เจ้าหน้าที่|พนักงาน|ข้าราชการ|$)/],places:[/^(ชื่อ)?สถานที่(จัดงาน|ไปราชการ|ปฏิบัติราชการ|ประชุม)?$/]},
 PAIR={people:[/^ตำแหน่ง$/,/^(ชื่อ)?ตำแหน่ง(?!เลข|ที่|ประเภท|ระดับ)/],places:[/^จังหวัด/]},
 best=(H,list)=>{for(const re of list){const i=H.findIndex(c=>re.test(c));if(i>=0)return i}return-1},
 headAt=(k,rows)=>rows.slice(0,10).findIndex(r=>best(r.map(flat),HEAD[k])>=0),pureTitle=s=>!!s&&(s+' ก').replace(TITLE,'')==='ก';
function toRows(k,rows){const h=headAt(k,rows);let get;
 if(h>=0){const H=rows[h].map(flat),n=best(H,HEAD[k]),b=best(H,PAIR[k]),t=k==='people'?H.findIndex((c,j)=>j!==n&&/^คำนำหน้า(นาม|ชื่อ)?$/.test(c)):-1,l=k==='people'?H.findIndex((c,j)=>j!==n&&/^(นาม)?สกุล$/.test(c)):-1;get=r=>[(r[n]?(r[t]||'')+r[n]+(r[l]?' '+r[l]:''):''),r[b]]}
 else{const w=Math.max(0,...rows.map(r=>r.length)),u=[...Array(w).keys()].filter(j=>rows.some(r=>r[j])&&!rows.every(r=>/^[\d๐-๙.]*$/.test(r[j]||''))),T=k==='people'&&u.length>1&&rows.every(r=>!r[u[0]]||pureTitle(r[u[0]]));
  get=!T?r=>[r[u[0]],r[u[1]]]:u.length>3?r=>[(r[u[0]]||'')+(r[u[1]]||'')+' '+(r[u[2]]||''),r[u[3]]]:r=>[(r[u[0]]||'')+(r[u[1]]||''),r[u[2]]]}
 const out=[];let skip=0;rows.slice(h+1).forEach(r=>{if(!r.some(Boolean))return;const x=row(k,...get(r));x.a&&!pureTitle(x.a)?out.push(x):skip++});return{rows:out,skip}}
const toMe=rows=>{const h=rows.findIndex(r=>r.some(c=>/^(คำนำหน้า)?ชื่อ(นาม)?สกุล$/.test(flat(c)))),r=h<0?null:rows.slice(h+1).find(r=>r.some(Boolean));if(!r)return null;const o={};
 rows[h].map(flat).forEach((c,j)=>{const k=/^ชื่อหัวหน้า/.test(c)?'head':/^ตำแหน่งหัวหน้า/.test(c)?'headpos':/^(คำนำหน้า)?ชื่อ(นาม)?สกุล$/.test(c)?'fullname':/^ตำแหน่ง$/.test(c)?'position':/^(กลุ่มงาน|หน่วยงาน)/.test(c)?'unit':'';if(k&&clean(r[j]))o[k]=clean(r[j])});return o.fullname?o:null};
const meNow=()=>{const s=stored();return Object.fromEntries(ME.map(([k])=>[k,el(k)?val(k):clean(s[k])]))};
function xlsx(sheets){const NS='http://schemas.openxmlformats.org/',X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',M='xmlns="'+NS+'spreadsheetml/2006/main"',R=NS+'officeDocument/2006/relationships',P=NS+'package/2006/',col='ABCDEFGH';
 const cell=(t,x,y,s)=>'<c r="'+col[x]+y+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+esc(t)+'</t></is></c>';
 const sheet=rows=>X+'<worksheet '+M+'><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="8" width="34" style="2" customWidth="1"/></cols><sheetData>'+rows.map((r,y)=>'<row r="'+(y+1)+'">'+r.map((t,x)=>cell(t,x,y+1,y?2:1)).join('')+'</row>').join('')+'</sheetData></worksheet>';
 return new Blob(zip([['[Content_Types].xml',X+'<Types xmlns="'+P+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
  ['_rels/.rels',X+'<Relationships xmlns="'+P+'relationships"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',X+'<workbook '+M+' xmlns:r="'+R+'"><sheets>'+sheets.map((s,i)=>'<sheet name="'+s[0]+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',X+'<Relationships xmlns="'+P+'relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId9" Type="'+R+'/styles" Target="styles.xml"/></Relationships>'],
  ['xl/styles.xml',X+'<styleSheet '+M+'><fonts count="2"><font><sz val="12"/><name val="Tahoma"/></font><font><b/><sz val="12"/><name val="Tahoma"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE8FF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf/><xf numFmtId="49" fontId="1" fillId="2" applyNumberFormat="1" applyFont="1" applyFill="1"/><xf numFmtId="49" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
  ...sheets.map((s,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',sheet(s[1])])]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}

/* ---------- หน้าต่างสมุด ---------- */
const $b=id=>dlg.querySelector('#'+id),dlg=make('dialog',{id:'book','aria-labelledby':'bkH'});
dlg.innerHTML=`<div class="bk-head"><div><h2 id="bkH">สมุดข้อมูลในเครื่องนี้</h2><button type="button" class="small" id="bkX">ปิด</button></div><p id="bkMsg" role="status" tabindex="-1"></p></div>
<p class="hint">อยู่ในเบราว์เซอร์นี้เท่านั้น ไม่ถูกส่งออก คนที่ใช้เบราว์เซอร์เดียวกันเปิดดูได้ อย่าใส่เลขบัตรประชาชนหรือเลขบัญชี</p>
<div id="bkMain">
<div class="bk-io"><button type="button" class="small solid" id="bkIn">นำเข้าจาก Excel</button><button type="button" class="small" id="bkOut"></button><button type="button" class="small" id="bkClear">ล้างสมุดทั้งหมด</button><input type="file" id="bkFile" accept=".xlsx" aria-label="เลือกไฟล์ Excel" hidden></div>
<p class="hint" id="bkSaved"></p>
<div class="types pair" role="radiogroup" aria-label="ดูรายการ"><label><input type="radio" name="bkKind" value="people" checked><span id="bkN1"></span></label><label><input type="radio" name="bkKind" value="places"><span id="bkN2"></span></label></div>
<form class="bk-add" id="bkAdd" novalidate><div class="g2"><div class="f"><label for="bkA" id="bkAL"></label><input id="bkA" autocomplete="off" maxlength="200"><p class="err" id="bkAE"></p></div><div class="f"><label for="bkB" id="bkBL"></label><input id="bkB" autocomplete="off" maxlength="200"></div></div><div class="bk-io"><button type="submit" class="small" id="bkGo"></button><button type="button" class="small" id="bkNo" hidden>ไม่แก้แล้ว</button></div></form>
<details><summary>วางตารางที่ก๊อปจาก Excel</summary><div class="f"><label for="bkT" id="bkTL"></label><textarea id="bkT" rows="4"></textarea></div><button type="button" class="small" id="bkPaste">ตรวจรายการที่วาง</button></details>
<div class="f" id="bkQF" hidden style="margin-top:.9rem"><label for="bkQ">ค้นในสมุด</label><input id="bkQ" type="search" autocomplete="off"></div>
<ul id="bkItems"></ul>
</div><div id="bkPlan" hidden></div>`;
document.body.append(dlg);
let kind='people',editing=null,told=false; /* told = กดล้างที่จำไว้แล้ว ต้องบอกว่าสมุดยังอยู่ */
const say=(t,isBad,btn)=>{const m=$b('bkMsg');m.className=isBad?'bad':'';m.replaceChildren(...(t?[make('span',{textContent:t}),btn||'']:[]).filter(Boolean))};
const count=d=>d.people.length+' คน '+d.places.length+' สถานที่';
function counts(){const d=load(),any=d.people.length+d.places.length>0;
 for(const g of groups)for(const i of g.inputs)if(d[g.kind].length)i.autocomplete='off';
 keepNote.hidden=(keepOn()&&!told)||!any;keepNote.textContent='สมุดข้อมูลยังมี '+count(d)+' ยังไม่ได้ล้าง ถ้าเป็นเครื่องที่ใช้ร่วมกัน ให้ล้างในสมุดข้อมูลด้วย';return any}
const keepNote=make('p',{className:'hint',id:'bkKeep',hidden:true});el('keep').closest('.keep').append(keepNote);el('keep').addEventListener('change',()=>{counts();offer()});
function render(){const d=load(),any=counts(),K=KINDS[kind],q=squash($b('bkQ').value);$b('bkMain').hidden=false;$b('bkPlan').hidden=true;
 $b('bkOut').textContent=any?'บันทึกเป็น Excel':'โหลดแม่แบบ Excel';
 $b('bkSaved').textContent=!any?'ยังไม่มีข้อมูล โหลดแม่แบบไปกรอกแล้วนำเข้า หรือเพิ่มทีละรายการข้างล่าง':(d.saved?'บันทึกเป็น Excel ล่าสุด '+thai(d.saved)+(d.changed?' มีรายการเปลี่ยนหลังจากนั้น':''):'ยังไม่เคยบันทึกเป็น Excel')+(IOS||SAFARI?' Safari อาจลบสมุดเองถ้าไม่ได้เปิดเว็บนี้เกิน 7 วัน ควรมีไฟล์ Excel เก็บไว้':'');
 $b('bkN1').textContent='คน ('+d.people.length+')';$b('bkN2').textContent='สถานที่ ('+d.places.length+')';$b('bkAL').textContent=K.a;$b('bkBL').textContent=K.b;$b('bkGo').textContent=editing?'บันทึกที่แก้':'+ เพิ่ม'+K.sheet;$b('bkNo').hidden=!editing;$b('bkTL').textContent='สองช่อง '+K.a+' และ '+K.b;
 $b('bkQF').hidden=d[kind].length<=8;$b('bkClear').hidden=!any;
 const list=d[kind].filter(r=>$b('bkQF').hidden||!q||squash(r.a+r.b).includes(q));
 $b('bkItems').replaceChildren(...(list.length?list.map(r=>{const e=make('button',{type:'button',className:'small',textContent:'แก้','aria-label':'แก้ '+r.a}),x=make('button',{type:'button',className:'small',textContent:'ลบ','aria-label':'ลบ '+r.a});
  e.addEventListener('click',()=>{editing=r;$b('bkA').value=r.a;$b('bkB').value=r.b;$b('bkAE').textContent='';render();$b('bkA').focus()});
  x.addEventListener('click',()=>{const d=load(),k=kind;d[k]=d[k].filter(y=>!is(y,r));d.changed=true;if(!store(d)){say(NOSTORE,1);return}if(editing&&is(editing,r))stop();render();
   const u=make('button',{type:'button',className:'small',textContent:'เอากลับ'});u.addEventListener('click',()=>{const d=load();if(!d[k].some(y=>is(y,r))){d[k]=sortTh([...d[k],r]);d.changed=true}store(d);say('เอา '+r.a+' กลับมาแล้ว');render();$b('bkMsg').focus()});say('ลบ '+r.a+' แล้ว',0,u);u.focus({preventScroll:true})});
  return make('li',{},make('span',{},make('b',{textContent:r.a}),r.b||'ยังไม่มี'+K.b),e,x)}):[make('li',{className:'none',textContent:d[kind].length?'ไม่พบ "'+$b('bkQ').value.trim()+'" ในสมุด':'ยังไม่มี'+K.sheet+'ในสมุด'})]))}
const stop=()=>{editing=null;$b('bkA').value=$b('bkB').value='';$b('bkAE').textContent='';$b('bkA').removeAttribute('aria-invalid')};
function open(){say('');stop();$b('bkQ').value='';render();if(openBox)openBox();dlg.showModal();$b('bkX').focus()}
$b('bkX').addEventListener('click',()=>dlg.close());dlg.addEventListener('close',()=>{offer();counts();openBtn.focus()});
/* กดนอกหน้าต่างเพื่อปิด ต้องเริ่มกดข้างนอกด้วย ลากคลุมข้อความแล้วปล่อยข้างนอกไม่นับ */
const outside=e=>{const r=dlg.getBoundingClientRect();return e.target===dlg&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};let downOut=false;
dlg.addEventListener('pointerdown',e=>downOut=outside(e));dlg.addEventListener('click',e=>{if(downOut&&outside(e))dlg.close()});
dlg.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(document.activeElement===$b('bkQ')&&$b('bkQ').value){e.preventDefault();$b('bkQ').value='';render()}else if(editing){e.preventDefault();stop();render();$b('bkA').focus()}});
$b('bkA').addEventListener('input',()=>{$b('bkAE').textContent='';$b('bkA').removeAttribute('aria-invalid')});
dlg.addEventListener('change',e=>{if(e.target.name==='bkKind'){kind=e.target.value;stop();say('');$b('bkQ').value='';render()}});
$b('bkQ').addEventListener('input',render);$b('bkNo').addEventListener('click',()=>{stop();render();$b('bkA').focus()});
$b('bkAdd').addEventListener('submit',e=>{e.preventDefault();const r=row(kind,$b('bkA').value,$b('bkB').value),K=KINDS[kind];
 if(!r.a){$b('bkAE').textContent='กรอก'+K.a;$b('bkA').setAttribute('aria-invalid','true');$b('bkA').setAttribute('aria-describedby','bkAE');$b('bkA').focus();return}
 const d=load(),err=t=>{$b('bkAE').textContent=t;$b('bkA').focus()};
 if(editing){const o=d[kind].find(x=>is(x,editing));if(!o){stop();render();say('รายการนี้ถูกแก้หรือลบไปแล้วในอีกแท็บ ยังไม่ได้บันทึก',1);return}if(d[kind].some(x=>x!==o&&same(kind,x,r))){err('มี'+K.it+'ในสมุดแล้ว');return}
  d[kind]=sortTh(d[kind].map(x=>x===o?r:x));d.changed=true;if(!store(d)){say(NOSTORE,1);return}say('แก้ '+r.a+' แล้ว')}
 else{const c=compare(kind,[r],d),x=c.edit[0];
  if(x){const u=make('button',{type:'button',className:'small',textContent:'เปลี่ยนตามที่พิมพ์'});u.addEventListener('click',()=>{const d=load();apply(kind,compare(kind,[r],d),d);if(!store(d)){say(NOSTORE,1);return}stop();render();say('แก้ '+x.to.a+' แล้ว');$b('bkMsg').focus()});say('มีในสมุดแล้ว จะเปลี่ยน '+from2(kind,x)+' ไหม',0,u);u.focus();return}
  if(c.add.length&&d[kind].length>=ROWS){say('สมุดเต็มแล้ว เก็บได้ '+ROWS+' '+K.unit,1);return}
  apply(kind,c,d);if(!store(d)){say(NOSTORE,1);return}say(c.add.length?'เพิ่ม '+r.a+' แล้ว':'มี'+K.it+'ในสมุดแล้ว')}
 stop();render();$b('bkA').focus()});
$b('bkIn').addEventListener('click',()=>$b('bkFile').click());
$b('bkFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;say('กำลังอ่าน '+f.name);
 try{const p={people:[],places:[],me:null,skip:0,miss:[],head:0};for(const s of await readXlsx(f)){if(!s.rows.some(r=>r.some(Boolean)))continue;if(s.name==='ฉัน'){p.me=toMe(s.rows);continue}
   const k=s.name===KINDS.places.sheet?'places':s.name===KINDS.people.sheet?'people':headAt('places',s.rows)>=0?'places':headAt('people',s.rows)>=0?'people':'';if(!k){p.miss.push(s.name);continue}p.head++;const r=toRows(k,s.rows);p[k].push(...r.rows);p.skip+=r.skip}
  plan(p,f.name)}catch(x){say(x.say?x.message:'เปิดไฟล์นี้ไม่ได้ ลองบันทึกใหม่เป็น .xlsx หรือก๊อปตารางมาวางแทน',1)}});
$b('bkPaste').addEventListener('click',()=>{const rows=$b('bkT').value.split(/\r?\n/).map(l=>l.split('\t').map(clean)).filter(r=>r.some(Boolean));if(!rows.length){say('ยังไม่ได้วางตาราง',1);$b('bkT').focus();return}
 const other=kind==='people'?'places':'people',k=headAt(kind,rows)<0&&headAt(other,rows)>=0?other:kind,r=toRows(k,rows);plan({people:[],places:[],me:null,skip:r.skip,miss:[],head:1,[k]:r.rows},'ตารางที่วาง')});
/* ให้ดูก่อนว่าจะเปลี่ยนอะไร แล้วค่อยลงสมุด · นำเข้าไม่เคยลบของเดิม */
function plan(p,name){const d0=load(),c={people:compare('people',p.people,d0),places:compare('places',p.places,d0)},box=$b('bkPlan'),dl=make('dl'),both=['people','places'],changes=both.reduce((n,k)=>n+c[k].add.length+c[k].edit.length,0),found=p.people.length+p.places.length;
 for(const k of both)if(d0[k].length+c[k].add.length>ROWS){say('รวมแล้วเกิน '+ROWS+' '+KINDS[k].unit+' ที่สมุดเก็บได้ ยังไม่ได้นำเข้า คัดเฉพาะที่ใช้แล้วลองใหม่',1);return}
 if(!changes&&!p.me){say(found?'ทุกรายการมีในสมุดแล้ว ไม่มีอะไรเปลี่ยน':p.head?'ยังไม่มีรายชื่อใน '+name+' กรอกใต้หัวตารางแล้วลองใหม่':'ไม่พบรายชื่อหรือสถานที่ใน '+name+' ตารางต้องมีหัว ชื่อ หรือ สถานที่',!found);return}
 say('');const dt=(t,list)=>{const dd=make('dd',{textContent:list.slice(0,5).join('\n')});if(list.length>5)dd.append(make('details',{},make('summary',{textContent:'ดูอีก '+(list.length-5)+' รายการ'}),make('p',{textContent:list.slice(5).join('\n')})));dl.append(make('dt',{textContent:t}),dd)};
 for(const k of both){const x=c[k],K=KINDS[k];if(x.edit.length)dt('แก้ของเดิม '+x.edit.length+' '+K.unit,x.edit.map(y=>from2(k,y)));if(x.add.length)dt('เพิ่ม'+K.sheet+' '+x.add.length+' '+K.unit,x.add.map(y=>y.a+', '+(y.b||'ไม่มี'+K.b)));if(x.same)dt('เหมือนเดิม '+x.same+' '+K.unit,[]);if(x.twice.length)dt('ซ้ำในไฟล์ '+x.twice.length+' แถว ใช้แถวล่างสุด',x.twice)}
 if(p.skip)dt('ข้าม '+p.skip+' แถว',['ไม่มีชื่อ']);if(p.miss.length)dt('ข้ามแผ่นงาน '+p.miss.join(', '),['ไม่มีหัวตาราง ชื่อ หรือ สถานที่']);
 const B=(t,solid)=>make('button',{type:'button',className:'small'+(solid?' solid':''),textContent:t}),h=make('h3',{textContent:'ตรวจก่อนนำเข้า '+name,tabIndex:-1}),ok=B(p.me&&!changes?'ไม่ใช้ข้อมูลผู้กรอก':p.me?'นำเข้าแต่รายชื่อ':'นำเข้าตามนี้',!p.me),mine=p.me&&B('นำเข้า และใช้เป็นข้อมูลของฉัน',1),no=B('ยกเลิก');
 box.replaceChildren(h,dl,...(p.me?[make('p',{className:'bk-me',textContent:'ในไฟล์มีข้อมูลผู้กรอก '+[p.me.fullname,p.me.position].filter(Boolean).join(' ')+' ถ้าเป็นตัวคุณเอง เลือกปุ่มแรก'})]:[]),make('div',{className:'bk-io'},mine,ok,no));$b('bkMain').hidden=true;box.hidden=false;dlg.scrollTop=0;h.focus({preventScroll:true});
 no.addEventListener('click',()=>{render();say('ยังไม่ได้นำเข้า');$b('bkIn').focus()});
 const go=me=>{const d=load();for(const k of both)apply(k,compare(k,p[k],d),d);if(!store(d)){say(NOSTORE,1);return}if(me)useMe(p.me);$b('bkT').value='';render();say('นำเข้าแล้ว ในสมุดมี '+count(d)+(me?keepOn()?' และเติมข้อมูลของฉันแล้ว':' เติมข้อมูลของฉันในใบนี้แล้ว แต่ไม่ได้จำไว้ เพราะไม่ได้ติ๊ก '+el('keep').closest('label').textContent.trim():''));$b('bkMsg').focus()};
 ok.addEventListener('click',()=>go(false));if(mine)mine.addEventListener('click',()=>go(true))}
/* ข้อมูลของฉันลงที่จำเดิมของทุกแบบ และช่องของแบบที่เปิดอยู่ · ย้ายกลุ่มงานแล้วไฟล์ไม่มีชื่อหัวหน้า ไม่เอาหัวหน้าคนเดิมมาใช้ */
function useMe(m){const s=stored(),now=meNow();if(m.unit&&m.unit!==now.unit&&!m.head){m={...m,head:'',headpos:''}}
 for(const[k]of ME)if(k in m){if(m[k])s[k]=m[k];else delete s[k]}if(keepOn())try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}
 quiet=true;for(const k of['unit','fullname','position','head','headpos'])if(k in m&&el(k)){el(k).value=m[k];el(k).dispatchEvent(new Event('input',{bubbles:true}))}quiet=false}
$b('bkOut').addEventListener('click',async()=>{const d=load(),any=d.people.length+d.places.length>0,m=meNow(),body=k=>[[KINDS[k].a,KINDS[k].b],...d[k].map(r=>[r.a,r.b])];
 await deliver(xlsx([['ฉัน',[ME.map(x=>x[1]),...(any?[ME.map(([k])=>m[k])]:[])]],[KINDS.people.sheet,body('people')],[KINDS.places.sheet,body('places')]]),any?'สมุดข้อมูล_'+today():'แม่แบบ-สมุดข้อมูล','xlsx','Excel');
 const t=el('msg').textContent;el('msg').textContent='';if(/^ยังไม่/.test(t)){say(t,1);return}if(any){d.saved=today();d.changed=false;store(d)}render();say(any?'บันทึกเป็น Excel แล้ว ไฟล์มีชื่อคน เก็บและส่งต่อเท่าที่จำเป็น':'ได้แม่แบบแล้ว กรอกแผ่น ฉัน คน สถานที่ แล้วกลับมากดนำเข้า')});
$b('bkClear').addEventListener('click',()=>{const d=load(),box=$b('bkPlan'),h=make('h3',{textContent:'ล้างสมุด '+count(d),tabIndex:-1}),ok=make('button',{type:'button',className:'small solid',textContent:'ล้างทั้งหมด'}),no=make('button',{type:'button',className:'small',textContent:'ไม่ล้าง'});say('');
 box.replaceChildren(h,make('p',{textContent:'ลบออกจากเครื่องนี้และเอากลับไม่ได้ '+(d.saved&&!d.changed?'ไฟล์ Excel ที่บันทึกไว้ยังอยู่':'ยังมีรายการที่ไม่ได้บันทึกเป็น Excel')}),make('div',{className:'bk-io'},no,ok));$b('bkMain').hidden=true;box.hidden=false;h.focus();
 no.addEventListener('click',()=>{render();$b('bkClear').focus()});ok.addEventListener('click',()=>{try{localStorage.removeItem(BK)}catch(e){}stop();render();say('ล้างสมุดแล้ว');$b('bkMsg').focus()})});
/* ปุ่มเปิดสมุด: ป้ายเล็กบนขอบแฟ้มข้างไก่ ที่เดียวกันทุกแบบ */
const openBtn=make('button',{type:'button',id:'bkOpen'});openBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM3 8h4M3 12h4M3 16h4"/><circle cx="12.500" cy="9.500" r="2"/><path d="M9.300 16a3.200 3.200 0 0 1 6.400 0"/></svg><span>สมุดข้อมูล</span>';openBtn.addEventListener('click',open);
document.querySelector('header .logo').before(openBtn);
el('reset').addEventListener('click',()=>{told=true;counts()});
counts();
}
