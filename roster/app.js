/* หน้าจอของโปรแกรมจัดเวร: ตาราง รายชื่อ ตั้งค่ากะและกติกา สำรองข้อมูล · ส่วนเอกสารอยู่ docs.js · ลำดับขั้น 1 ถึง 6 และปุ่มถัดไปอยู่ steps.js
   ทุกอย่างเก็บใน localStorage ของเครื่องนี้ (panaRoster) ไม่มีคำสั่งส่งข้อมูลออก */
(function(){
'use strict';
const C=Core,KEY='panaRoster',el=id=>document.getElementById(id),$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const h=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const now=()=>new Date(),todayIso=()=>{const n=now();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
/* ตั้งแต่วันที่ 20 เปิดเดือนหน้าให้เลย เพราะเป็นช่วงจัดเวรเดือนถัดไป */
const startMonth=()=>{const t=todayIso(),ym=t.slice(0,7);return+t.slice(8)>=20?C.addMonth(ym,1):ym};
/* ทีมตั้งต้นเป็นชื่อสมมติทุกคน ห้ามใส่ชื่อคนจริงในไฟล์ พิมพ์ชื่อจริงทับได้ที่ขั้น 1 */
const TEAM=[['นางสาวกานดา','เภสัชกรชำนาญการ'],['นายขจร','เภสัชกรชำนาญการ'],['นางสาวจิตรา','เภสัชกร'],['นางสาวชบา','แพทย์แผนไทยชำนาญการ'],['นายดนัย','เจ้าพนักงานเกษตรพื้นฐาน'],['นายเดช','เจ้าพนักงานบริการ'],['นายตะวัน','ผู้ช่วยการพยาบาล'],['นายทองดี','เจ้าหน้าที่ผลิต'],['นางนภา','เจ้าหน้าที่ผลิต'],['นางสาวนารี','เจ้าหน้าที่ผลิต'],['นายบุญมี','เจ้าหน้าที่ผลิต'],['นางสาวผกา','เจ้าหน้าที่ผลิต'],['นายพร้อม','เจ้าหน้าที่ผลิต'],['นางมะลิ','พนักงานทั่วไป']].map(([n,pos],i)=>({name:n+' สมมติ',pos,group:i<4?'lead':'prod',set:i<8?'staff':'daily'}));
const SIGNER={sup:TEAM[3].name,supPos:TEAM[3].pos,rev:TEAM[0].name,revPos:TEAM[0].pos};
/* team = เริ่มจากทีมสมมติแล้ว (ดู ข้อมูลเดิม ข้างล่าง) */
const fresh=()=>{const b=C.factory({people:TEAM});b.sign={...SIGNER};return{v:1,team:1,cur:'b1',books:{b1:b},ym:startMonth(),backup:''}};
/* รหัสภายในต้องเป็นตัวอักษรกับเลขเท่านั้น เพราะใส่ลงหน้าเว็บตรงๆ (ไฟล์สำรองอาจถูกแก้มา) */
const ID=/^[\w-]+$/,CODE=/^[ก-๙A-Za-z0-9]{1,3}$/,TIME=/^\d\d:\d\d$/;
const valid=x=>!!(x&&x.v===1&&/^\d{4}-\d\d$/.test(x.ym)&&x.books&&x.books[x.cur]&&Object.entries(x.books).every(([id,b])=>ID.test(id)&&[b.people,b.setup,b.groups,b.sets].every(Array.isArray)&&b.groups.length&&[...b.people,...b.groups,...b.sets].every(q=>ID.test(q.id))&&b.people.every(p=>Array.isArray(p.set)&&p.rate&&Object.values(p.rate).every(Array.isArray))&&b.setup.length&&b.setup[0].from===''&&b.setup.every(v=>v.rules&&v.shifts.length&&v.shifts.every(s=>CODE.test(s.code)&&TIME.test(s.start)&&TIME.test(s.end)&&Array.isArray(s.auto)&&s.need))&&b.months));
/* เปิดข้อมูลเดิมไม่ได้ (ไฟล์เสียหรือโครงเก่า): เก็บสำเนาไว้ที่ panaRoster-old ก่อนเริ่มใหม่ ไม่เขียนทับหาย */
let canSave=true,lost=false,S=(()=>{let raw=null;try{raw=localStorage.getItem(KEY);const x=JSON.parse(raw);if(valid(x))return x}catch(e){}if(raw){lost=true;try{localStorage.setItem(KEY+'-old',raw)}catch(e){}}return fresh()})();
/* ย้อนกลับ 5 ครั้งล่าสุดจำข้ามการเปิดใหม่ ใช้ได้เฉพาะเมื่อข้อมูลยังเป็นชุดเดียวกับตอนจำ (at) */
const UKEY=KEY+'-undo',sum=t=>{let x=5381;for(let i=0;i<t.length;i++)x=x*33^t.charCodeAt(i);return t.length+':'+x};
let undo=(()=>{try{const x=JSON.parse(localStorage.getItem(UKEY));if(x&&x.cur===S.cur&&x.at===sum(JSON.stringify(S.books))&&x.a.every(u=>typeof u.name==='string'&&/^\d{4}-\d\d$/.test(u.ym)&&[u.was,u.now].every(j=>valid({v:1,ym:u.ym,cur:S.cur,books:JSON.parse(j)}))))return x.a}catch(e){}return[]})();
function keepUndo(){try{const a=undo.filter(u=>u.now).slice(-5);while(a.length&&a.reduce((n,u)=>n+u.was.length+u.now.length,0)>2e6)a.shift();if(a.length)localStorage.setItem(UKEY,JSON.stringify({at:sum(JSON.stringify(S.books)),cur:S.cur,a}));else localStorage.removeItem(UKEY)}catch(e){try{localStorage.removeItem(UKEY)}catch(x){}}}
let view='roster',brush='leave',calMode='',busy=false,last=null,moved=null,first=null;
const B=()=>S.books[S.cur];
/* กะที่ใช้ในเดือนที่เปิดอยู่ */
const SH=b=>C.at(b,S.ym).shifts;
const poke=()=>{if(window.Steps)Steps.poke()},home=()=>window.Steps?Steps.start():go('roster');
function save(){poke();const u=undo.at(-1);if(u&&!u.now&&!busy)u.now=JSON.stringify(S.books);stale();const t=JSON.stringify(S);try{localStorage.setItem(KEY,t);canSave=true}catch(e){try{localStorage.removeItem(UKEY);localStorage.setItem(KEY,t);canSave=true}catch(x){canSave=false}}keepUndo()}
/* ข้อมูลเดิมในเบราว์เซอร์ที่จำไว้ก่อนเปลี่ยนเป็นทีมสมมติ ยังเป็นชื่อคนจริง เปลี่ยนให้ครั้งเดียวตอนเปิด (บันทึกทับที่ท้ายไฟล์) เวร วันลา และเงินคงเดิม */
if(!S.team){S.team=1;const b=S.books.b1;if(b&&b.kind==='factory'){for(const p of b.people){const t=TEAM[+p.id.slice(1)-1];if(t&&/^t\d+$/.test(p.id))p.name=t.name}b.sign={...b.sign,...SIGNER};delete b.sign.dir}}
const thaiDate=s=>{const[y,m,d]=s.split('-').map(Number);return d+' '+C.MONTH[m-1]+' '+(y+543)};
/* จำสภาพก่อนแก้ ย้อนกลับได้ 30 ครั้ง · save() จำสภาพหลังแก้ให้ ตอนย้อนจึงคืนเฉพาะสิ่งที่การกดครั้งนั้นเปลี่ยน อัตราเงินหรือเลขคำสั่งที่กรอกทีหลังไม่หาย
   tag = แก้ช่องเดิมต่อเนื่อง (พิมพ์เวลาทีละหลัก) นับเป็นครั้งเดียว ถ้าไม่มีอย่างอื่นเปลี่ยนคั่นกลาง */
function snap(name,tag=''){moved=null;C.ensure(B(),S.ym);const u=undo.at(-1),was=JSON.stringify(S.books);if(tag&&u&&u.tag===tag&&u.now===was){u.now='';return}undo.push({name,tag,ym:S.ym,was});if(undo.length>30)undo.shift();stale()}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x),listed=a=>Array.isArray(a)&&a.every(x=>plain(x)&&x.id);
/* cur = ตอนนี้ · was = ก่อนการกดครั้งนั้น · now = หลังการกดครั้งนั้น */
function revert(cur,was,now){
 if(same(was,now))return cur;
 if(plain(cur)&&plain(was)&&plain(now)){for(const k of new Set([...Object.keys(was),...Object.keys(now)])){if(same(was[k],now[k]))continue;if(!(k in was))delete cur[k];else cur[k]=k in cur?revert(cur[k],was[k],now[k]):was[k]}return cur}
 if(listed(cur)&&listed(was)&&listed(now)){const f=(a,id)=>a.find(x=>x.id===id);return[...was.map(x=>{const c=f(cur,x.id),n=f(now,x.id);return c?n?revert(c,x,n):c:x}),...cur.filter(x=>!f(was,x.id)&&!f(now,x.id))]}
 return was}
const say=(t,ym=S.ym)=>{last=t?{t,ym,cur:S.cur}:null};
/* ตารางที่ส่งให้ทีมไปแล้ว ย้อนไม่ได้ จึงคง ref ที่ส่งแล้วไว้เสมอ */
function back(){const u=undo.pop();if(!u)return;const r=C.month(B(),u.ym).ref;revert(S.books,JSON.parse(u.was),u.now?JSON.parse(u.now):S.books);if(r&&r.sent)C.ensure(B(),u.ym).ref=r;moved=null;S.ym=u.ym;tell('');say('ย้อนกลับแล้ว ('+u.name+')');commit()}
/* ผลของการกดที่เอาของออก ขึ้นล่างจอพร้อมปุ่มย้อนกลับ เพราะกล่องผลด้านบนมักอยู่นอกจอตอนทำแถวล่าง */
/* ปุ่มบนแถบย้อนได้เฉพาะเรื่องที่แถบบอก มีการกดอย่างอื่นตามมาแล้วต้องซ่อน (stale) ไม่งั้นย้อนผิดเรื่อง */
let toastId,toastFor=null;const stale=()=>{if(toastFor&&undo.at(-1)!==toastFor)tell('')};function tell(t,undoable=false){clearTimeout(toastId);toastFor=t&&undoable?undo.at(-1):null;el('toast').hidden=!t;el('toastT').textContent=t;el('toastU').hidden=!undoable;if(t)toastId=setTimeout(()=>{el('toast').hidden=true},8000)}

/* ---------- วาดโดยแก้เฉพาะจุดที่ต่าง ---------- */
/* ช่องที่กำลังพิมพ์และปุ่มที่กำลังถูกกดต้องเป็นชิ้นเดิม ไม่งั้นคลิกแรกหลังแก้ช่องไม่ติด และช่องเวลารับเลขได้ตัวเดียว */
function sync(a,z){const A=[...a.childNodes],Z=[...z.childNodes];
 Z.forEach((n,i)=>{const o=A[i];if(!o)return a.append(n);if(o.nodeName!==n.nodeName||o.id!==n.id)return o.replaceWith(n);if(n.nodeType!==1){if(o.data!==n.data)o.data=n.data;return}
  for(const x of[...o.attributes])if(!n.hasAttribute(x.name))o.removeAttribute(x.name);for(const x of n.attributes)if(o.getAttribute(x.name)!==x.value)o.setAttribute(x.name,x.value);
  sync(o,n);
  if(o.type==='checkbox'||o.type==='radio')o.checked=n.checked;else if(o.tagName==='SELECT'||/^(INPUT|TEXTAREA)$/.test(o.tagName)&&o!==document.activeElement){if(o.value!==n.value)o.value=n.value}});
 for(const o of A.slice(Z.length))o.remove()}
const put=(box,html)=>{const t=document.createElement(box.tagName);t.innerHTML=html;sync(box,t)};
/* กล่องผลเหนือตารางสูงไม่เท่าเดิม ตารางต้องไม่เลื่อนใต้นิ้ว */
function steady(f){const g=el('grid'),y=g.getBoundingClientRect().top;f();const dy=g.getBoundingClientRect().top-y;if(dy)scrollBy(0,dy)}

/* ---------- กล่องถามก่อนทำเรื่องใหญ่ ---------- */
/* input = มีช่องให้กรอก คืนข้อความในช่อง · ไม่มี คืน true หรือ false */
function ask(title,text,yes,input){return new Promise(r=>{const d=el('ask0'),i=el('askI');i.hidden=input===undefined;i.value=input??'';el('askT').textContent=title;el('askP').textContent=text;el('askY').textContent=yes;d.returnValue='no';d.onclose=()=>r(d.returnValue==='yes'?i.hidden||i.value:false);d.showModal();if(!i.hidden)i.select()})}
function download(text,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}

/* ---------- ตาราง ---------- */
const shiftClass=(b,code)=>'s'+Math.min(3,SH(b).findIndex(s=>s.code===code)+1);
/* กะที่ใช้อยู่จริง: เปิดเองตามวัน หรือเคยเปิดในเดือนใดเดือนหนึ่ง */
const usedShifts=b=>SH(b).filter(s=>s.auto.length||s.hol||Object.values(b.months).some(m=>Object.values(m.open||{}).some(o=>o.includes(s.code))||Object.values(m.duty||{}).some(x=>Object.values(x).includes(s.code))));
const dayName=(ym,d)=>C.DAY2[C.dow(ym,d)]+'.\u00a0'+d;
const listDays=(a,ym)=>a.length>8?a.length+' วัน':a.map(d=>dayName(ym,d)).join('  ');
const WISH={leave:['ลา','ลา'],off:['ขอหยุด','ขอ'],can:['มาได้','ได้']};
function renderBrush(){const b=B(),list=[...usedShifts(b).filter(s=>C.openDays(b,S.ym).some(d=>C.openOn(b,S.ym,d).includes(s.code))).map(s=>['=' +s.code,'เวร '+s.code,shiftClass(b,s.code)]),['leave','ลา','leave'],['off','ขอหยุด','off'],['can','มาได้','can'],['pin','ตรึง','pin'],['none','ลบ','none'],...(anyDuty()||brush==='swap'?[['swap','สลับเวร','swap']]:[])];
 if(brush==='=')brush=list[0][0][0]==='='?list[0][0]:'leave';if(!list.some(x=>x[0]===brush))brush='leave';
 const a=picked(),st=el('swapT');st.hidden=brush!=='swap';st.textContent=brush!=='swap'?'':a?C.shorts(b)[a.p]+' '+dayName(S.ym,a.d)+' สลับกับใคร แตะเวรของอีกคน หรือแตะช่องว่างวันเดียวกันให้ขึ้นแทน':'แตะเวรของคนที่จะสลับ';
 put(el('brush'),list.map(([v,t,k])=>'<label class="k-'+k+'"'+(!window.Steps||Steps.can(v)?'':' hidden')+'><input type="radio" name="brush" value="'+h(v)+'"'+(v===brush?' checked':'')+'>'+h(t)+'</label>').join(''))}
/* ตารางพอดีจอ: หัววันที่ติดใต้แถบเลือกด้วย CSS · กว้างเกินจอ: เลื่อนข้างในกรอบ หัววันที่ต้องเลื่อนตามเอง (follow) เพราะกรอบที่เลื่อนข้างได้ทำให้ sticky ไม่ทำงานกับทั้งหน้า */
function fit(){const s=el('scroll');if(!s.clientWidth)return;s.classList.remove('fit');s.style.setProperty('--bh',$('.brushes').offsetHeight+'px');s.classList.toggle('fit',el('grid').offsetWidth<=s.clientWidth+1);follow()}
function follow(){const s=el('scroll'),t=$('thead',s);if(!t||!s.clientWidth)return;const r=s.getBoundingClientRect(),y=s.classList.contains('fit')?0:Math.max(0,Math.min($('.brushes').getBoundingClientRect().bottom-r.top,r.height-t.offsetHeight-90));s.style.setProperty('--dy',Math.round(y)+'px')}
function renderGrid(keep){
 const a1=picked(),chg=new Set(changed().flatMap(x=>[...x.in,...x.out].map(p=>p+'|'+x.d))),b=B(),ym=S.ym,days=C.openDays(b,ym),wide=days.length<=8,people=C.team(b,ym),name=C.shorts(b),issues=C.check(b,ym),bad=new Set(issues.filter(x=>x.pid&&x.d&&C.BROKEN.includes(x.k)).map(x=>x.pid+'|'+x.d)),codes=SH(b).filter(s=>days.some(d=>C.openOn(b,ym,d).includes(s.code)));
 const t=el('grid');t.className=wide?'wide':'dense';
 if(!days.length){put(t,'<tbody><tr><td class="empty">เดือนนี้ยังไม่มีวันเปิดเวร กดเลือกวันในช่อง วันที่เปิดเวร</td></tr></tbody>');return issues}
 const any=people.some(p=>C.hasDuty(b,ym,p.id));
 const vol=d=>C.at(b,ym).rules.sunVol&&C.dow(ym,d)===0;
 let o='<thead><tr><th class="n" scope="col">ชื่อ</th>'+days.map(d=>{const hol=C.holiday(b,ym,d);return'<th scope="col" class="d'+(C.isOff(b,ym,d)?' off':'')+'"><span>'+C.DAY2[C.dow(ym,d)]+'.</span><b>'+d+'</b>'+(vol(d)?'<small>สมัครใจ</small>':hol?'<small>วันหยุด</small>':'')+'</th>'}).join('')+'<th scope="col" class="tot">เดือนนี้<small>ปีงบ</small></th><th scope="col" class="tot fy">ปีงบ '+C.fiscal(ym)+'</th></tr></thead>';
 for(const g of b.groups){const P=people.filter(p=>p.group===g.id);
  o+='<tbody><tr class="gh"><th colspan="'+(days.length+3)+'" scope="colgroup"><span>'+h(g.name)+'</span></th></tr>';
  if(!P.length)o+='<tr><td class="empty" colspan="'+(days.length+3)+'">ยังไม่มีคนในกลุ่มนี้ เพิ่มที่ขั้น 1</td></tr>';
  for(const p of P){o+='<tr><th scope="row" class="n"><button type="button" tabindex="-1" class="who" data-cap="'+p.id+'" aria-label="'+h(name[p.id]+' ตั้งว่าเดือนละไม่เกินกี่เวร')+'">'+h(name[p.id])+'</button>'+(C.active(p,ym)?'':' <small>พักชื่อ</small>')+'</th>'+days.map(d=>{const c=C.duty(b,ym,p.id,d),w=C.wish(b,ym,p.id,d),pin=C.pinned(b,ym,p.id,d),err=bad.has(p.id+'|'+d);
    const text=c?h(c)+(w==='off'&&wide?' <small>ขอหยุด<span class="long">ไว้</span></small>':''):w?WISH[w][wide?0:1]:pin?(wide?'ไม่ขึ้น':'–'):'';
    const say=[name[p.id],C.DAY[C.dow(ym,d)]+'ที่ '+d,c?'ขึ้นเวร '+c+(pin?' ตรึงไว้':''):pin?'เอาออกไว้ ไม่จัดให้':'ไม่มีเวร',w?WISH[w][0]:'',err?'ผิดกติกา':'',chg.has(p.id+'|'+d)?'เพิ่งเปลี่ยน':'',a1&&a1.p===p.id&&a1.d===d?'เลือกไว้สลับ':''].filter(Boolean).join(' ');
    return'<td><button type="button" tabindex="-1" class="cell '+(c?'on '+shiftClass(b,c)+(w==='off'?' against':''):w||(pin?'out':'nil'))+(pin?' pin':'')+(err?' err':'')+(chg.has(p.id+'|'+d)?' chg':'')+(a1&&a1.p===p.id&&a1.d===d?' sel':'')+'" data-p="'+p.id+'" data-d="'+d+'" aria-label="'+h(say)+'">'+text+'</button></td>'}).join('')+'<td class="tot">'+C.count(b,ym,p.id).all+'<small>'+C.total(b,ym,p.id)+'</small></td><td class="tot fy">'+C.total(b,ym,p.id)+'</td></tr>'}
  for(const s of codes){if(!days.some(d=>C.openOn(b,ym,d).includes(s.code)&&(C.need(b,ym,d,s.code,g.id)||P.length)))continue;
   o+='<tr class="need"><th scope="row" class="n">'+(codes.length>1?'เวร '+h(s.code)+' ':'')+'ได้ / ต้องการ</th>'+days.map(d=>{if(!C.openOn(b,ym,d).includes(s.code))return'<td class="shut">ปิด</td>';const n=C.need(b,ym,d,s.code,g.id),got=P.filter(p=>C.duty(b,ym,p.id,d)===s.code).length;
    return'<td><span class="nd '+(any&&got<n?'lack':'full')+'"><b>'+got+'</b><i> / </i><input type="number" min="0" max="40" inputmode="numeric" value="'+n+'" data-need="'+h(d+'|'+s.code+'|'+g.id)+'" aria-label="'+h('ต้องการ'+g.name+'กี่คน '+C.DAY[C.dow(ym,d)]+'ที่ '+d+' เวร '+s.code)+'"></span><em>'+(any&&got<n?'ขาด '+(n-got):'')+'</em></td>'}).join('')+'<td class="tot"></td><td class="tot fy"></td></tr>'}
  o+='</tbody>'}
 put(t,o);const f=keep&&$('.cell[data-p="'+keep[0]+'"][data-d="'+keep[1]+'"]',t)||$('.cell',t);if(f){f.tabIndex=0;if(keep)f.focus({preventScroll:true})}
 return issues}

/* ---------- ใครมาแทนใคร ---------- */
/* ส่งตารางให้ทีมแล้ว: เทียบกับที่ส่ง จนกว่าจะส่งใหม่ · ยังไม่ส่ง: บอกเฉพาะผลของการจัดหรือเติมครั้งล่าสุด (moved) */
const isSent=()=>!!(C.month(B(),S.ym).ref||{}).sent,anyDuty=()=>C.team(B(),S.ym).some(p=>C.hasDuty(B(),S.ym,p.id));
const changed=()=>!anyDuty()?[]:isSent()?C.diff(B(),S.ym,C.month(B(),S.ym).ref.duty||{}):moved&&moved.ym===S.ym&&moved.cur===S.cur?moved.list:[];
/* หลายคนเปลี่ยนวันเดียวกัน บอกทีละคู่ตามที่จดตอนสลับ ที่ไม่รู้คู่บอกแค่ใครเข้าใครออก ไม่เดาว่าใครแทนใคร */
function swapList(x,n){const m=C.month(B(),S.ym),{pairs:P,rest:r}=C.pairs(x,(m.swaps||[]).slice(isSent()?m.ref.swaps||0:0)),a=r.in.map(i=>n[i]).join(', '),z=r.out.map(i=>n[i]).join(', ');return[...P.map(([i,o])=>n[i]+' แทน '+n[o]),...(a&&z?['เข้า '+a+' ออก '+z]:a?['เพิ่ม '+a]:z?['เอา '+z+' ออก']:[])]}
const swapText=(x,n)=>swapList(x,n).join(' และ ');
function renderDiff(){const b=B(),ym=S.ym,L=changed(),n=C.shorts(b),g=id=>b.groups.find(q=>q.id===id).name,many=usedShifts(b).length>1,k=L.reduce((s,x)=>s+Math.max(x.in.length,x.out.length),0);el('diff').hidden=!L.length;
 put(el('diff'),L.length?'<b>'+(isSent()?'เปลี่ยนจากตารางที่ส่งแล้ว ':'เปลี่ยนจากเดิม ')+k+' ช่อง</b><ul>'+L.slice(0,5).map(x=>'<li><b>'+h(dayName(ym,x.d))+'</b> '+h(g(x.g)+(many?' เวร '+x.code:'')+' '+swapText(x,n))+'</li>').join('')+(L.length>5?'<li>และอีก '+(L.length-5)+' รายการ ดูช่องที่มีจุดเหลือง</li>':'')+'</ul><button type="button" class="small" data-news>คัดลอกเฉพาะที่เปลี่ยน</button>':'')}
function newsText(){const b=B(),ym=S.ym,n=C.shorts(b),many=usedShifts(b).length>1,out=['แก้ตารางเวร'+b.name+' '+C.monthName(ym)];let was='';
 for(const x of changed()){const s=C.shift(b,ym,x.code),t=C.DAY[C.dow(ym,x.d)]+' '+x.d+(s?(many?' เวร'+s.name:'')+' ('+s.start.replace(':','.')+' ถึง '+s.end.replace(':','.')+' น.)':'');if(t!==was)out.push('',was=t);for(const l of swapList(x,n))out.push(b.groups.find(g=>g.id===x.g).name+' '+l)}return out.join('\n')}
/* จดว่าตารางนี้ส่งให้ทีมแล้ว · พิมพ์ซ้ำไม่ขยับ (again=false) เพราะทีมอาจยังไม่รู้เรื่องที่เปลี่ยน คัดลอกลงไลน์จึงนับใหม่ */
function markSent(again){const m=C.ensure(B(),S.ym);if(!anyDuty()||!again&&isSent())return;m.ref={duty:JSON.parse(JSON.stringify(m.duty)),sent:1,swaps:(m.swaps||[]).length};moved=null}

/* ---------- สลับเวร: แตะคนแรก แตะคนที่สอง ---------- */
const picked=()=>first&&brush==='swap'&&first.ym===S.ym&&first.cur===S.cur&&C.duty(B(),S.ym,first.p,first.d)?first:(first=null);
function swapLine(x){const n=C.shorts(B()),many=usedShifts(B()).length>1,at=(p,d,c)=>(n[p]||'(ลบแล้ว)')+' '+dayName(S.ym,d)+(many&&c?' เวร '+c:'');return x.z?at(x.p,x.d,x.c)+' สลับกับ '+at(x.q,x.e,x.z):(n[x.q]||'(ลบแล้ว)')+' ขึ้นแทน '+at(x.p,x.d,x.c)}
function renderSwaps(){const L=C.month(B(),S.ym).swaps||[];el('swaps').hidden=!L.length;put(el('swaps'),L.length?'<b>สลับเวรเดือนนี้ '+L.length+' ครั้ง</b><ul>'+L.map(x=>'<li>'+h(swapLine(x))+' <small>จดเมื่อ '+h(thaiDate(x.on))+'</small></li>').join('')+'</ul>':'')}
async function swapTap(q,e){const b=B(),ym=S.ym,n=C.shorts(b),a=picked(),pick=()=>{first={p:q,d:e,ym,cur:S.cur};tell('');steady(()=>render([q,e]))};
 if(!a)return C.duty(b,ym,q,e)?pick():tell('ช่องนี้ไม่มีเวร แตะช่องที่มีเวรก่อน');
 if(a.p===q){if(a.d!==e)return C.duty(b,ym,q,e)?pick():tell('แตะช่องของอีกคน');first=null;return steady(()=>render([q,e]))}
 let x=C.swapPlan(b,ym,a.p,a.d,q,e);
 if(x.err)return tell(x.err==='same'?n[a.p]+' กับ '+n[q]+' ขึ้นเวรเดียวกันอยู่แล้ว':x.err==='busy'?n[x.pid]+' มีเวร '+dayName(ym,x.d)+' อยู่แล้ว สลับคู่นี้ไม่ได้':n[q]+' ไม่มีเวร '+dayName(ym,e)+' ถ้าให้ขึ้นแทน แตะช่อง '+dayName(ym,a.d)+' ของ '+n[q]);
 const bad=C.swapTrouble(b,ym,x),t=swapLine(x.log);
 if(bad.length&&!await ask('สลับแล้วมีเรื่องต้องรู้',t+'\n'+bad.map(i=>troubleText(i,b,ym,n)).join('\n'),'สลับเลย'))return;
 /* ระหว่างกล่องถาม แท็บอื่นอาจแก้ตาราง จึงคิดใหม่จากข้อมูลล่าสุด */
 x=C.swapPlan(B(),ym,a.p,a.d,q,e);if(x.err||S.ym!==ym)return;snap('สลับเวร');C.swapApply(B(),ym,x,todayIso());first=null;say('');steady(()=>commit([q,e]));tell(t+' แล้ว',true)}

/* ---------- ผลการจัดและเหตุที่ยังไม่ครบ ---------- */
const REASON={leave:'ลา',busy:'ขึ้นเวรอื่นวันเดียวกัน',only:'ขึ้นกะนี้ไม่ได้',vol:'ยังไม่ได้แจ้งว่ามาได้',max:'ครบจำนวนเวรของเดือนแล้ว',run:'ทำงานติดกันครบแล้ว',rest:'พักไม่พอ',office:'เลิกเวรแล้วพักไม่พอก่อนเริ่มงานปกติ',night:'ดึกติดกันครบแล้ว',away:'พักชื่ออยู่',out:'เอาออกไว้',free:'ยังว่าง',asked:'ขอหยุดไว้'};
/* เรื่องค้าง 1 เรื่องเป็นคำพูด ใช้ในกล่องถาม */
const troubleText=(i,b,ym,n)=>i.k==='short'?dayName(ym,i.d)+' '+b.groups.find(g=>g.id===i.g).name+' ขาด '+(i.need-i.got)+' คน':n[i.pid]+(i.d?' '+dayName(ym,i.d):'')+' '+(i.k==='order'?'ไม่มีชื่อในคำสั่งที่ออกแล้ว':i.k==='max'?'ขึ้น '+i.n+' เวร เกินที่ตั้งไว้':RULE_TEXT[i.k](i));
/* เรื่องที่ต้องแก้ก่อนส่ง: ผิดกติกา และคนขาดในวันที่ยังไม่ถึง */
const pending=(b,ym)=>C.check(b,ym).filter(i=>C.BROKEN.includes(i.k)||i.k==='short'&&C.iso(ym,i.d)>=todayIso());
const RULE_TEXT={leave:()=>'ลาอยู่แต่มีเวร',vol:()=>'เป็นวันอาทิตย์ แต่ยังไม่ได้ใส่ มาได้',only:()=>'ขึ้นกะนี้ไม่ได้',rest:x=>x.office?'เลิกเวรแล้วได้พักแค่ '+x.n+' ชั่วโมงก่อนเริ่มงานปกติ':'ได้พักแค่ '+x.n+' ชั่วโมงหลังเวรก่อน',run:x=>'ทำงานติดกัน '+x.n+' วัน (นับวันทำงานปกติด้วย)',night:x=>'ดึกติดกัน '+x.n+' คืน',closed:()=>'มีเวรในวันที่ปิด'};
function renderIssues(issues){
 const b=B(),ym=S.ym,name=C.shorts(b),any=C.team(b,ym).some(p=>C.hasDuty(b,ym,p.id)),open=C.openDays(b,ym).length,past=x=>x.k==='short'&&C.iso(ym,x.d)<todayIso(),none=C.nobody(b,ym,todayIso()),noDays=[...new Set(none.map(x=>x.d))],short=issues.filter(x=>x.k==='short'&&!past(x)),gone=issues.filter(x=>past(x)&&!none.some(y=>y.d===x.d&&y.code===x.code)),empty=issues.filter(x=>x.k==='empty'&&C.iso(ym,x.d)>=todayIso()),broken=issues.filter(x=>C.BROKEN.includes(x.k)),off=issues.filter(x=>x.k==='off'),gname=id=>b.groups.find(g=>g.id===id).name,some=a=>a.slice(0,6).join(', ')+(a.length>6?' และอีก '+(a.length-6)+' รายการ':'');
 const st=el('status'),names=a=>a.map(i=>name[i]).join(', ');let head,k='';
 if(!open)head='เดือนนี้ยังไม่มีวันเปิดเวร';
 else if(!any)head=noDays.length===open?'เดือนนี้ผ่านแล้ว ยังไม่มีชื่อคนที่มา':'เปิดเวร '+open+' วัน ยังไม่ได้จัดเวร';
 else if(!short.length&&!empty.length&&!broken.length&&!none.length){head=gone.length?'ไม่มีเรื่องต้องแก้':'คนครบทุกวัน และไม่ผิดกติกา';k='good'}
 else{head=[short.length+empty.length?'คนยังไม่ครบ '+new Set([...short,...empty].map(x=>x.d)).size+' วัน':'',broken.length?'ผิดกติกา '+broken.length+' จุด':'',none.length?'วันที่ผ่านแล้วยังไม่มีชื่อคนที่มา '+noDays.length+' วัน':''].filter(Boolean).join(' และ');k='lack'}
 const extra=last&&last.ym===ym&&last.cur===S.cur?last:null;
 /* เรื่องที่ควรรู้แต่ไม่ต้องแก้: ตั้งจำนวนไว้ต่ำกว่าปกติ วันที่ผ่านแล้วคนไม่ครบ เปิดเวรทับเวลางานปกติ */
 const less=[],over=[];for(const d of C.openDays(b,ym))for(const c of C.openOn(b,ym,d)){if(C.clash(b,ym,d,c))over.push(dayName(ym,d)+' เวร '+c);for(const g of b.groups){const n=C.need(b,ym,d,c,g.id),n0=C.shift(b,ym,c).need[g.id]||0;if(n<n0)less.push(dayName(ym,d)+' '+g.name+' '+n+' จาก '+n0)}}
 const note=(t,a)=>any&&a.length?'<span>'+h(t+some(a))+'</span>':'';
 st.className=k+(extra||over.length||!canSave?' tell':'');put(st,'<b>'+h(head)+'</b>'+(extra?'<span>'+h(extra.t)+'</span>':'')+(any&&off.length?'<span>ขอหยุดไว้แต่มีเวร '+off.length+' ช่อง: '+h(off.map(x=>name[x.pid]+' '+dayName(ym,x.d)).join(', '))+'</span>':'')+note('มีเวรแต่ไม่มีชื่อในคำสั่งที่ออกแล้ว: ',C.orderGaps(b,ym,'').extra.map(i=>name[i]))+note('ตั้งจำนวนไว้น้อยกว่าปกติ: ',less)+note('วันที่ผ่านไปแล้วคนไม่ครบ (นับตามที่มาจริง): ',gone.map(x=>dayName(ym,x.d)+' '+gname(x.g)+' '+x.got+' จาก '+x.need))+(over.length?'<span>'+h('ทับเวลางานปกติ 8.00 ถึง 16.00: '+some(over)+' ถ้าเป็นวันหยุด ให้ตั้งวันหยุดราชการที่ขั้น 2 วันที่เปิดเวร')+'</span>':'')+(canSave?'':'<span class="err">เบราว์เซอร์นี้ไม่ยอมให้จำข้อมูล บันทึกไฟล์สำรองที่ ตั้งค่า ก่อนปิดหน้านี้</span>'));
 let o='',can=false;if(any){
  for(const x of broken){const who=x.pid?name[x.pid]:'';o+='<li><div><b>'+h(who+(x.d?' '+dayName(ym,x.d):''))+'</b> '+h(x.k==='max'?'ขึ้น '+x.n+' เวร เกินที่ตั้งไว้':RULE_TEXT[x.k](x))+'</div>'+(x.d?'<button type="button" class="small" data-take="'+x.pid+'|'+x.d+'">เอาออก</button>':x.k==='max'?'<button type="button" class="small" data-over="'+x.pid+'">ให้คนอื่นขึ้นแทน</button>':'')+'</li>'}
  for(const x of none)o+='<li><div><b>'+h(dayName(ym,x.d)+(usedShifts(b).length>1?' เวร '+x.code:''))+'</b> ผ่านแล้ว ยังไม่มีชื่อคนที่มา แตะช่องของคนที่มาจริง</div><button type="button" class="small" data-shut="'+h(x.d+'|'+x.code)+'">วันนั้นไม่ได้เปิดเวร</button></li>'
  let shown=broken.length+none.length;for(const x of short){const w=shown++<4||el('issues').dataset.all?C.why(b,ym,x.d,x.code,x.g):{},g=gname(x.g),fill=w.free||w.asked,parts=Object.entries(w).sort((p,q)=>(q[0]==='free')-(p[0]==='free')||(q[0]==='asked')-(p[0]==='asked')).map(([r,a])=>REASON[r]+': '+names(a));if(fill)can=true;
   o+='<li><div><b>'+h(dayName(ym,x.d))+' '+h(g)+(usedShifts(b).length>1?' เวร '+h(x.code):'')+' ขาด '+(x.need-x.got)+' คน</b> <span class="why">'+h(parts.join(' · ')||'กลุ่มนี้ขึ้นครบทุกคนแล้ว')+'</span></div>'+(fill?'<button type="button" class="small" data-fill>เติมที่ขาด</button>':w.vol?'<button type="button" class="small" data-can>เลือกคนที่มาได้</button>':'<button type="button" class="small" data-less="'+h(x.d+'|'+x.code+'|'+x.g)+'">'+(x.got?'ใช้ '+x.got+' คนวันนี้':'วันนี้ไม่ใช้'+h(g))+'</button>')+'</li>'}
  for(const x of empty)o+='<li><div><b>'+h(dayName(ym,x.d)+(usedShifts(b).length>1?' เวร '+x.code:''))+'</b> เปิดเวรไว้แต่ไม่มีใครขึ้น</div><button type="button" class="small" data-shut="'+h(x.d+'|'+x.code)+'">ปิดเวรวันนี้</button></li>'}
 /* ยังมีคนว่างให้เติมไหม · รายการที่ไม่ได้แสดงดูต่อไม่เกิน 30 ms ไม่ทันให้ถือว่ายังมี */
 if(!can&&any){const t=performance.now();can=short.slice(4).some(x=>performance.now()-t>30||(w=>w.free||w.asked)(C.why(b,ym,x.d,x.code,x.g)))}
 const items=o?o.split('</li>').length-1:0,box=el('issues'),many=items>4&&!box.dataset.all;put(box,o+(many?'<li class="more"><button type="button" class="small" data-all>ดูทั้งหมด '+items+' เรื่อง</button></li>':''));box.classList.toggle('many',many);return can}

/* ---------- ปฏิทินวันเปิดเวร ---------- */
function renderCal(){
 const b=B(),ym=S.ym,days=C.openDays(b,ym),D=C.daysIn(ym),used=usedShifts(b);if(!calMode||calMode!=='hol'&&!C.shift(b,ym,calMode))calMode=(used[0]||SH(b)[0]).code;
 el('calNow').textContent=days.length?listDays(days,ym):'ยังไม่ได้เลือก';
 put(el('calMode'),[...SH(b).map(s=>[s.code,'เปิดปิดเวร '+s.code,s.name+' '+s.start.replace(':','.')+' ถึง '+s.end.replace(':','.')]),['hol','ตั้งวันหยุดราชการ','']].map(([v,t,n])=>'<label><input type="radio" name="calMode" value="'+h(v)+'"'+(v===calMode?' checked':'')+'><span>'+h(t)+(n?'<small>'+h(n)+'</small>':'')+'</span></label>').join(''));
 let o=C.DAY2.map(x=>'<span class="dw">'+x+'</span>').join('')+'<i></i>'.repeat(C.dow(ym,1));
 for(let d=1;d<=D;d++){const c=C.openOn(b,ym,d),hol=C.holiday(b,ym,d),on=calMode==='hol'?!!hol:c.includes(calMode);
  o+='<button type="button" tabindex="-1" class="day'+(C.isOff(b,ym,d)?' off':'')+(c.length?' open':'')+'" data-cal="'+d+'" aria-pressed="'+on+'" aria-label="'+h(C.DAY[C.dow(ym,d)]+'ที่ '+d+(hol?' '+hol:'')+(c.length?' เปิดเวร '+c.join(' '):' ไม่เปิดเวร'))+'" title="'+h(hol)+'"><b>'+d+'</b><small>'+(c.length?h(c.join(' ')):hol?'หยุด':'')+'</small></button>'}
 put(el('cal'),o);el('cal').className=calMode==='hol'?'hol':'';const f1=$('.day',el('cal'));if(f1)f1.tabIndex=0;const hs=[];for(let d=1;d<=D;d++)if(C.holiday(b,ym,d))hs.push('วันที่ '+d+' '+C.holiday(b,ym,d));
 el('calHint').textContent=(hs.length?hs.join('  ')+' ':'')+(ym<C.HOL_FROM||ym>C.HOL_TO?'เดือนนี้โปรแกรมยังไม่มีวันหยุดราชการ กดตั้งเองได้':ym.startsWith(C.HOL_GUESS)?'(ปี 2570 ยังไม่ใช่ฉบับที่ ครม. ประกาศ โปรดตรวจอีกครั้ง)':'')}

/* บอกว่าแก้ตอนนี้มีผลเดือนไหน: ถึงก่อนเดือนถัดไปที่จัดเวรแล้ว หรือที่เคยตั้งค่าใหม่ไว้ (starts) */
const since=(b,starts)=>{const n=[...starts,...Object.keys(b.months).filter(k=>b.people.some(p=>C.hasDuty(b,k,p.id)))].filter(k=>k>S.ym).sort()[0],end=n&&C.addMonth(n,-1),m=k=>'<b>'+C.monthName(k)+'</b>';return'มีผล'+(!n?'ตั้งแต่ '+m(S.ym)+' เป็นต้นไป':end===S.ym?'เฉพาะ '+m(S.ym):'ตั้งแต่ '+m(S.ym)+' ถึง '+m(end))+' เดือนอื่นที่จัดเวรแล้วไม่เปลี่ยน'};

/* ---------- คนและเงิน ---------- */
const bahtText=v=>v===null||v===undefined||v===''?'':(v/100).toFixed(2).replace(/\.00$/,'');
const parseBaht=t=>{t=t.replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).replace(/[,\s฿]|บาท/g,'');if(!t)return null;return/^\d+(\.\d{1,2})?$/.test(t)?Math.round(+t*100):NaN};
/* อัตราที่เพิ่งใส่ เสนอให้คนที่ยังว่างในกลุ่มเดียวกัน ไม่เติมเอง ต้องกด */
let lastRate=null;const noRate=(g,code)=>B().people.filter(p=>p.group===g&&C.active(p,S.ym)&&C.rateOf(B(),S.ym,p,code)===null);
const sameRate=g=>{const r=lastRate;if(!r||r.g!==g||r.v===null||!C.shift(B(),S.ym,r.code))return'';const n=noRate(g,r.code).length;return n?'<button type="button" class="small" data-same>ใส่ '+bahtText(r.v)+' บาท ให้อีก '+n+' คนที่ยังว่าง</button>':''};
function renderPeople(){
 const b=B(),used=usedShifts(b).filter(s=>s.pay!=='none'),multi=usedShifts(b).length>1;put(el('rateLead'),'ชุดเบิกและอัตราเงินที่แก้ '+since(b,b.people.flatMap(p=>[p.set,...Object.values(p.rate)].flatMap(a=>a.map(x=>x[0])))));const gap=C.gaps(b,S.ym).length;el('gap').hidden=!gap;el('gapT').textContent='เดือนนี้มี '+gap+' ช่องที่ยังว่าง แต่เดือนอื่นใส่ไว้แล้ว';
 const opt=(a,v,none)=>(none?'<option value="">'+none+'</option>':'')+a.map(x=>'<option value="'+h(x.id)+'"'+(x.id===v?' selected':'')+'>'+h(x.name)+'</option>').join('');
 const F=(p,k,t,html,c='')=>'<div class="f '+c+'"><label for="'+k+p.id+'">'+h(t)+'</label>'+html+'</div>';
 el('people').style.setProperty('--cols','minmax(0,1.7fr) minmax(0,1.5fr) minmax(0,1fr) minmax(0,1.15fr) '+used.map(()=>'minmax(0,.75fr)').join(' ')+(multi?' minmax(0,1fr)':'')+' minmax(0,.75fr) 11.5rem');
 put(el('people'),b.groups.concat(b.people.some(p=>!b.groups.some(g=>g.id===p.group))?[{id:null,name:'ยังไม่ได้เลือกกลุ่ม'}]:[]).map(g=>{const P=b.people.filter(p=>g.id===null?!b.groups.some(q=>q.id===p.group):p.group===g.id);if(!P.length)return'';
  return'<h3>'+h(g.name)+' <small>'+P.filter(p=>C.active(p,S.ym)).length+' คน</small>'+sameRate(g.id)+'</h3>'+P.map((p,i)=>{const on=C.active(p,S.ym),used1=Object.keys(b.months).some(k=>C.hasDuty(b,k,p.id)||(b.months[k].swaps||[]).some(x=>x.p===p.id||x.q===p.id));
   return'<div class="person'+(on||!p.name?'':' away')+'" data-pid="'+p.id+'">'+F(p,'name','ชื่อ สกุล','<input id="name'+p.id+'" data-k="name" value="'+h(p.name)+'"'+(p.name?'':' class="todo" placeholder="ใส่ชื่อก่อน จึงจะจัดเวรให้"')+'>','nm')+F(p,'pos','ตำแหน่ง','<input id="pos'+p.id+'" data-k="pos" value="'+h(p.pos)+'">','ps')
    +F(p,'group','กลุ่ม','<select id="group'+p.id+'" data-k="group">'+opt(b.groups,p.group,b.groups.some(q=>q.id===p.group)?'':'เลือกกลุ่ม')+'</select>')+F(p,'set','ชุดเบิก','<select id="set'+p.id+'" data-k="set"'+(C.setOf(p,S.ym)?'':' class="todo"')+'>'+opt(b.sets,C.setOf(p,S.ym),'ยังไม่เลือก')+'</select>')
    +used.map(s=>F(p,'r'+SH(b).indexOf(s),'เวร '+s.code+' บาทต่อ'+(s.pay==='hour'?'ชั่วโมง':'วัน'),'<input id="r'+SH(b).indexOf(s)+p.id+'" data-rate="'+h(s.code)+'" inputmode="decimal" class="money" value="'+bahtText(C.rateOf(b,S.ym,p,s.code))+'">')).join('')
    +(multi?F(p,'only','ขึ้นได้','<select id="only'+p.id+'" data-k="only">'+opt(usedShifts(b).map(s=>({id:s.code,name:'เฉพาะเวร '+s.code})),p.only,'ทุกกะ')+'</select>'):'')
    +F(p,'max','เดือนละไม่เกิน (เวร)','<input id="max'+p.id+'" data-k="max" inputmode="numeric" value="'+h(p.max)+'" placeholder="ไม่จำกัด">')
    +'<div class="pb"><button type="button" class="small" data-up="'+p.id+'"'+(i?'':' disabled')+' aria-label="เลื่อน '+h(C.bare(p.name))+' ขึ้น">เลื่อนขึ้น</button><button type="button" class="small" data-'+(used1||!on&&p.name?'rest':'del')+'="'+p.id+'">'+(on||!p.name?used1?'พักชื่อ':'ลบ':'กลับมาขึ้นเวร')+'</button></div>'+(on||!p.name?'':'<p class="hint away-t">'+(p.to&&p.to<=S.ym?'พักชื่อตั้งแต่ '+C.monthName(p.to):'เริ่มขึ้นเวร '+C.monthName(p.from))+'</p>')+'</div>'}).join('')}).join('')||'<p class="notice">ยังไม่มีรายชื่อ กด เพิ่มคน</p>')}

/* ---------- กะและกติกา ---------- */
const clock=t=>t.replace(/^0(?=\d)/,'').replace(':','.');
/* เวลาของกะเป็นคำพูด ให้เห็นทันทีถ้าพิมพ์เวลาผิด */
const spanText=s=>{const n=C.hours(s);return clock(s.start)+' ถึง '+clock(s.end)+(C.span(s)[1]>1440?' ของวันถัดไป':'')+' รวม '+(Number.isInteger(n)?n:n.toFixed(2).replace(/0$/,''))+' ชั่วโมง'};
function renderRules(){
 const b=B(),{shifts,rules}=C.at(b,S.ym),num=(id,v,t,unit,hint='')=>'<div class="f"><label for="'+id+'">'+h(t)+'</label><div class="unit"><input id="'+id+'" data-rule="'+id+'" inputmode="numeric" value="'+(v||'')+'" placeholder="ไม่จำกัด"><span>'+h(unit)+'</span></div>'+(hint?'<p class="hint">'+h(hint)+'</p>':'')+'</div>';
 put(el('rules'),'<p class="lead">กะและกติกาที่แก้ '+since(b,b.setup.map(v=>v.from))+'</p><fieldset><legend>กะ</legend>'+shifts.map((s,i)=>'<div class="shift" data-s="'+i+'"><h3><span class="chip '+shiftClass(b,s.code)+'">'+h(s.code)+'</span>'+h(s.name)+'</h3><div class="sf">'
   +'<div class="f"><label for="sc'+i+'">ตัวย่อในตาราง</label><input id="sc'+i+'" data-sk="code" maxlength="3" value="'+h(s.code)+'"></div><div class="f"><label for="sn'+i+'">ชื่อกะ</label><input id="sn'+i+'" data-sk="name" value="'+h(s.name)+'"></div>'
   +'<div class="f"><label for="ss'+i+'">เริ่ม</label><input type="time" id="ss'+i+'" data-sk="start" value="'+s.start+'"></div><div class="f"><label for="se'+i+'">เลิก</label><input type="time" id="se'+i+'" data-sk="end" value="'+s.end+'"></div><p class="hint span">'+h(spanText(s))+'</p>'
   +'<div class="f"><label for="sp'+i+'">จ่ายเงิน</label><select id="sp'+i+'" data-sk="pay">'+[['day','เป็นวัน'],['hour','เป็นชั่วโมง'],['none','ไม่จ่าย']].map(([v,t])=>'<option value="'+v+'"'+(s.pay===v?' selected':'')+'>'+t+'</option>').join('')+'</select></div>'
   +b.groups.map(g=>'<div class="f"><label for="sq'+i+g.id+'">ต้องการ'+h(g.name)+'</label><div class="unit"><input id="sq'+i+g.id+'" data-sneed="'+h(g.id)+'" inputmode="numeric" value="'+(s.need[g.id]||0)+'"><span>คน</span></div></div>').join('')+'</div>'
   +'<div class="f"><span class="lab">เปิดให้เองทุกวัน</span><div class="wd">'+[1,2,3,4,5,6,0].map(w=>'<label><input type="checkbox" data-auto="'+w+'"'+(s.auto.includes(w)?' checked':'')+'>'+C.DAY2[w]+'</label>').join('')+'<label class="lg"><input type="checkbox" data-hol'+(s.hol?' checked':'')+'>วันหยุดราชการ</label></div></div>'
   +(shifts.length>1&&!Object.keys(b.months).some(k=>k>=S.ym&&Object.values(b.months[k].duty||{}).some(x=>Object.values(x).includes(s.code)))?'<button type="button" class="small" data-sdel="'+i+'">ลบกะนี้</button>':'')+'</div>').join('')+(shifts.length<4?'<button type="button" class="small" id="addS">เพิ่มกะ</button>':'')+'</fieldset>'
  +'<fieldset><legend>กติกา</legend><div class="rf">'+num('maxRun',rules.maxRun,'ทำงานติดกันไม่เกิน','วัน')+num('minRest',rules.minRest,'พักระหว่างเวรอย่างน้อย','ชั่วโมง')+(shifts.some(C.isNight)?num('maxNight',rules.maxNight,'ดึกติดกันไม่เกิน','คืน'):'')+'</div>'
  +'<label class="check"><input type="checkbox" data-rule="workweek"'+(rules.workweek?' checked':'')+'>นับวันทำงานปกติ จันทร์ถึงศุกร์ 8.00 ถึง 16.00 ด้วย ทั้งวันที่ทำงานติดกันและเวลาพัก</label><label class="check"><input type="checkbox" data-rule="sunVol"'+(rules.sunVol?' checked':'')+'>วันอาทิตย์จัดเฉพาะคนที่ใส่ว่า มาได้</label></fieldset>'
  +'<fieldset><legend>กลุ่มคน</legend><div class="rf">'+b.groups.map(g=>'<div class="f"><label for="g'+g.id+'">ชื่อกลุ่ม</label><div class="with"><input id="g'+g.id+'" data-gname="'+h(g.id)+'" value="'+h(g.name)+'">'+(b.groups.length>1&&!b.people.some(p=>p.group===g.id)?'<button type="button" data-gdel="'+h(g.id)+'" aria-label="ลบกลุ่ม '+h(g.name)+'">✕</button>':'')+'</div></div>').join('')+'</div>'+(b.groups.length<4?'<button type="button" class="small" id="addG">เพิ่มกลุ่ม</button>':'')+'</fieldset>'
  +'<fieldset><legend>ตารางของแต่ละงาน</legend><ul class="books">'+Object.entries(S.books).map(([id,x])=>'<li><div class="f"><label for="bn'+id+'">'+(id===S.cur?'กำลังเปิดอยู่':'ชื่อตาราง')+'</label><input id="bn'+id+'" data-bname="'+id+'" value="'+h(x.name)+'"></div>'+(id===S.cur?'':'<button type="button" class="small" data-book="'+id+'">เปิดตารางนี้</button><button type="button" class="small quiet" data-bdel="'+id+'">ลบ</button>')+'</li>').join('')+'</ul>'
  +'<div class="f"><label for="unit">ชื่อหน่วยงานบนหัวตาราง</label><textarea id="unit" rows="1" data-unit>'+h(b.unit)+'</textarea></div>'
  +'<button type="button" class="small" id="addPh">เพิ่มตารางเวรเภสัช (เช้า บ่าย ดึก)</button></fieldset>'
  +'<fieldset><legend>สำรองข้อมูล</legend><p class="hint">'+(S.backup?'สำรองล่าสุด '+thaiDate(S.backup):'ยังไม่เคยสำรอง')+' ล้างประวัติเบราว์เซอร์แล้วข้อมูลหาย ให้บันทึกไฟล์สำรองเดือนละครั้ง</p><div class="acts"><button type="button" class="small" data-backup>บันทึกไฟล์สำรอง</button><button type="button" class="small" id="restore">เปิดไฟล์สำรอง</button><button type="button" class="small quiet" id="wipe">ล้างข้อมูลในเครื่องนี้</button></div><p id="bmsg" role="status"></p></fieldset>')}

/* ---------- วาดทั้งหน้า ---------- */
function notice(){const n=B().people.filter(p=>C.fake(p.name)).length;el('sample').hidden=!n&&!lost;el('sample').textContent=lost?'เปิดข้อมูลเดิมในเครื่องนี้ไม่ได้ จึงเริ่มใหม่ ของเดิมยังไม่ถูกลบ ถ้ามีไฟล์สำรอง เปิดได้ที่ ตั้งค่า':'ตอนนี้เป็นชื่อสมมติ '+n+' คน ใส่ชื่อจริงได้ที่ขั้น 1';el('sample').classList.toggle('lost',lost)}
function render(keep){
 const b=B(),sl=el('scroll').scrollLeft;el('bookT').textContent=b.name;el('monT').textContent=C.monthName(S.ym);document.title='จัดตารางเวร '+b.name;
 for(const v of['roster','people','rules','docs'])el('v-'+v).hidden=v!==view;
 notice();
 if(view==='roster'){renderBrush();const i=renderGrid(keep);fit();el('scroll').scrollLeft=sl;const can=renderIssues(i);renderDiff();renderSwaps();renderCal();const any=C.team(b,S.ym).some(p=>C.hasDuty(b,S.ym,p.id)),u=undo.at(-1);el('fill').hidden=!can;el('solve').hidden=!C.openDays(b,S.ym).some(d=>C.iso(S.ym,d)>=todayIso())&&!!C.openDays(b,S.ym).length;el('clear').hidden=el('toLine').hidden=!any;el('solve').textContent=busy?'กำลังจัด':any?'จัดใหม่ทั้งเดือน':'จัดเวรให้';el('solve').className=any?'small':'';el('keep0').hidden=!any||!old();el('keepT').textContent='ข้อมูลเก็บในเบราว์เซอร์ของเครื่องนี้ที่เดียว '+(S.backup?'สำรองล่าสุด '+thaiDate(S.backup)+' เกิน 30 วันแล้ว':'ยังไม่เคยสำรอง')+' ถ้าล้างประวัติเบราว์เซอร์จะหาย';el('undo').disabled=!u;put(el('undo'),'<span class="nb">ย้อนกลับ</span>'+(u?'<span class="what"> ('+h(u.ym===S.ym?u.name:C.monthName(u.ym))+')</span>':''));
  el('legend').textContent=any&&!(window.Steps&&Steps.at==='leave')?'ขีดเหลืองใต้ช่อง = แก้เองหรือตรึงไว้ โปรแกรมจะไม่ย้าย\n'+(C.openDays(b,S.ym).length>8?'–':'ไม่ขึ้น')+' = เอาออกเอง โปรแกรมจะไม่ใส่กลับ กด ลบ ซ้ำที่ช่องนั้นถ้าให้จัดได้'+(changed().length?'\nจุดเหลืองมุมช่อง = เพิ่งเปลี่ยน':''):'ลา = ห้ามจัดลงวันนั้น\nขอหยุด = เลี่ยงให้ก่อน จัดลงเมื่อคนไม่พอจริง\nมาได้ = แจ้งว่ามาได้ (วันอาทิตย์จัดเฉพาะคนกลุ่มนี้)'}
 if(view==='people')renderPeople();if(view==='rules')renderRules();if(view==='docs'&&window.Docs)Docs.show();poke()}
/* คนที่ยังขึ้นเวรแต่ไม่มีชุดเบิก หรือไม่มีอัตราเงิน */
const lacks=()=>{const b=B(),P=b.people.filter(p=>C.active(p,S.ym)),U=usedShifts(b).filter(s=>s.pay!=='none');return{set:b.sets.length?P.filter(p=>!C.setOf(p,S.ym)).length:0,rate:P.filter(p=>U.some(s=>(!p.only||p.only===s.code)&&C.rateOf(b,S.ym,p,s.code)===null)).length}};
const old=()=>!S.backup||Date.parse(todayIso())-Date.parse(S.backup)>30*864e5;
const commit=keep=>{save();render(keep)};
function go(v){view=v;if(window.Steps)Steps.land(v);tell('');render()}

/* ---------- จัดเวร ---------- */
const score=(b,ym)=>{const i=C.check(b,ym);return[i.filter(x=>C.BROKEN.includes(x.k)).length,i.filter(x=>x.k==='short'&&C.iso(ym,x.d)>=todayIso()).reduce((n,x)=>n+x.need-x.got,0),i.filter(x=>x.k==='off').length]};
/* เอาเวรที่เกินจำนวนที่ตั้งไว้ของคนนี้ออก เลือกวันที่มีคนว่างมาแทนก่อน วันที่ผ่านแล้วไม่ขยับ */
function shed(b,ym,m,pid){const p=b.people.find(q=>q.id===pid);let over=C.count(b,ym,pid).all-(+p.max||0);
 while(over-->0){const L=Object.keys(m.duty[pid]).map(Number).filter(d=>C.iso(ym,d)>=todayIso()).map(d=>{const w=C.why(b,ym,d,m.duty[pid][d],p.group);return{d,s:(w.free?0:w.asked?2:4)+(C.pinned(b,ym,pid,d)?1:0)}}).sort((x,y)=>x.s-y.s||y.d-x.d);if(!L.length)return;delete m.duty[pid][L[0].d];(m.pin[pid]||(m.pin[pid]={}))[L[0].d]=1}}
/* แตะชื่อในตาราง ตั้งว่าเดือนละไม่เกินกี่เวร (ช่องเดียวกับในขั้น 1) */
async function capOf(pid){const p=B().people.find(q=>q.id===pid),n=C.count(B(),S.ym,pid).all,v=await ask(C.bare(p.name),'เดือนนี้ขึ้น '+n+' เวร ปีงบนี้ '+C.total(B(),S.ym,pid)+' เวร\nอยากให้ขึ้นเดือนละไม่เกินกี่เวร ใส่เลขข้างล่าง เว้นว่าง = ไม่จำกัด ใช้ทุกเดือนจนกว่าจะแก้','ตกลง',p.max||'');if(v===false)return;
 const k=whole(v,60);if(k===null)return tell('กรอกเลข 0 ถึง 60 หรือเว้นว่าง');const q=B().people.find(z=>z.id===pid);if((q.max||0)===k)return;snap('ไม่เกินกี่เวร');q.max=k||'';say('');steady(commit);tell(C.bare(q.name)+(k?' ขึ้นเดือนละไม่เกิน '+k+' เวร'+(n>k?' ตอนนี้เกินอยู่ กดปุ่มในรายการเหนือตาราง':''):' ไม่จำกัดจำนวนเวร'),true)}
async function solve(mode,prep){
 if(busy)return;const b=B(),ym=S.ym;if(!C.openDays(b,ym).length){say('เลือกวันเปิดเวรก่อน');el('calBox').open=true;return render()}
 snap(mode==='fill'?'เติมที่ขาด':'จัดเวร');busy=true;for(const x of['solve','fill','undo','clear'])el(x).disabled=true;el('solve').textContent='กำลังจัด';if(window.Steps)Steps.busy(true);
 const m=C.ensure(b,ym),old=JSON.stringify([m.duty,m.pin]),grid=()=>JSON.stringify(C.team(b,ym).map(p=>Object.entries(m.duty[p.id]||{}))),was=grid(),before=score(b,ym),had=C.team(b,ym).some(p=>C.hasDuty(b,ym,p.id));m.seed=(m.seed||0)+1;if(prep)prep(m);
 try{const P=C.problem(b,ym,{mode,today:todayIso()}),s=Solver.make(P,m.seed+ +ym.replace('-',''));let t=performance.now();
  while(!s.step())if(performance.now()-t>28){el('status').innerHTML='<b>กำลังจัด '+Math.round(s.progress*100)+'%</b>';await new Promise(r=>setTimeout(r));t=performance.now()}
  C.apply(b,ym,P,s.result());const after=score(b,ym),worse=had&&after.some((x,i)=>x>before[i]&&after.slice(0,i).every((y,j)=>y===before[j]));
  if(worse){[m.duty,m.pin]=JSON.parse(old);say('แบบเดิมดีที่สุดแล้ว จึงคงไว้',ym)}else if(mode==='fill'&&after[1]){say(after[1]<before[1]?'เติมได้ '+(before[1]-after[1])+' คน ยังขาดอีก '+after[1]+' คน เพราะคนที่เหลือติดเหตุตามรายการข้างล่าง':'เติมเพิ่มไม่ได้แล้ว คนที่เหลือติดเหตุตามรายการข้างล่าง',ym)}else{const G=b.groups.map(g=>{const n=C.team(b,ym).filter(p=>p.group===g.id).map(p=>C.count(b,ym,p.id).all);if(!n.length)return'';const a=Math.min(...n),z=Math.max(...n);return g.name+'ได้คนละ '+(a===z?a:a+' ถึง '+z)+' เวร'}).filter(Boolean);
   say(G.join('  ')+(had&&mode==='all'&&grid()===was?' (ได้แบบเดิม ไม่มีแบบอื่นที่ดีเท่า)':''),ym)}
  if(grid()===was&&!prep)undo.pop();else if(!isSent()){const pre=JSON.parse(old)[0],ref=m.ref,copy=()=>({duty:JSON.parse(JSON.stringify(m.duty))});if(mode==='all'||!ref)m.ref=mode==='all'||!had?copy():{duty:pre};if(had)moved={ym,cur:S.cur,list:C.diff(b,ym,mode==='all'||!ref?pre:ref.duty)}}}
 finally{busy=false;if(window.Steps)Steps.busy(false);for(const x of['solve','fill','clear'])el(x).disabled=false;el('issues').dataset.all='';commit()}}
/* เอาเวรในวันที่ปิดแล้วออก คืนจำนวนที่เอาออก */
function dropClosed(){const b=B(),ym=S.ym,m=C.ensure(b,ym);let n=0;for(const p in m.duty)for(const d in m.duty[p])if(!C.openOn(b,ym,+d).includes(m.duty[p][d])){delete m.duty[p][d];n++}for(const p in m.pin)for(const d in m.pin[p])if(!C.openOn(b,ym,+d).length)delete m.pin[p][d];return n}
function paint(pid,d,v=brush){
 const b=B(),ym=S.ym,name=C.shorts(b)[pid],m=C.ensure(b,ym),D=m.duty[pid]||(m.duty[pid]={}),W=m.wish[pid]||(m.wish[pid]={}),P=m.pin[pid]||(m.pin[pid]={}),had=D[d],old=JSON.stringify([had,W[d],P[d]]),was=JSON.stringify(S.books),who=name+' '+dayName(ym,d),wrong=()=>C.check(b,ym).filter(i=>i.pid===pid&&C.BROKEN.includes(i.k)),key=i=>i.k+i.d+'|'+i.n,before=new Set(wrong().map(key));let can=false;
 /* เอาเวรออกเอง = ตรึงว่าง กดเติมหรือจัดใหม่แล้วคนเดิมไม่กลับมา */
 if(v[0]==='='){const c=v.slice(1);if(had===c){delete D[d];P[d]=1}else if(C.openOn(b,ym,d).includes(c)){D[d]=c;P[d]=1;if(C.at(b,ym).rules.sunVol&&C.dow(ym,d)===0&&!W[d]){W[d]='can';can=true}}else return tell(dayName(ym,d)+' ไม่ได้เปิดเวร '+c)}
 else if(v==='pin'){if(P[d])delete P[d];else P[d]=1}
 else if(v==='none'){if(had)P[d]=1;else delete P[d];delete D[d];delete W[d]}
 else if(W[d]===v)delete W[d];else{W[d]=v;if(v!=='can')delete D[d];if(!D[d])delete P[d]}
 if(JSON.stringify([D[d],W[d],P[d]])!==old){moved=null;undo.push({name:who,ym,was});if(undo.length>30)undo.shift()}
 say('');const err=D[d]&&D[d]!==had?wrong().find(i=>!before.has(key(i))):null;
 if(err)tell(who+' '+(err.k==='max'?'ขึ้น '+err.n+' เวร เกินที่ตั้งไว้':RULE_TEXT[err.k](err)),true);else if(can)tell(who+' ใส่เวรแล้ว และจดว่า มาได้',true);else tell(had&&!D[d]?who+' เอาเวร '+had+' ออกแล้ว':'',true);steady(()=>commit([pid,d]))}
function lineText(){const b=B(),ym=S.ym,n=C.shorts(b),used=usedShifts(b),out=['ตารางเวร'+b.name+' '+C.monthName(ym)];
 for(const d of C.openDays(b,ym))for(const c of C.openOn(b,ym,d)){const g=b.groups.map(g=>{const w=C.team(b,ym).filter(p=>p.group===g.id&&C.duty(b,ym,p.id,d)===c).map(p=>n[p.id]);return w.length?g.name+' '+w.join(' '):''}).filter(Boolean);if(g.length){const s=C.shift(b,ym,c);out.push('',C.DAY[C.dow(ym,d)]+' '+d+(used.length>1?' เวร'+s.name:'')+' ('+s.start.replace(':','.')+' ถึง '+s.end.replace(':','.')+' น.)',...g)}}return out.join('\n')}
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();return ok}}

/* ข้อความตอบกลับ: หน้าตารางขึ้นในกล่องผล หน้าอื่นไม่มีกล่องนั้น จึงขึ้นล่างจอ */
const reply=t=>{if(view==='roster'){say(t);render()}else tell(t)};
async function share(news){const L=news?[]:pending(B(),S.ym),n0=C.shorts(B());
 if(L.length&&!await ask('ตารางยังมีเรื่องค้าง '+L.length+' เรื่อง',L.slice(0,6).map(i=>troubleText(i,B(),S.ym,n0)).join('\n')+(L.length>6?'\nและอีก '+(L.length-6)+' เรื่อง':''),'ส่งทั้งที่ยังค้าง'))return;
 const t=news?newsText():lineText(),ok=await copy(t);
 /* เบราว์เซอร์ในแอปบางตัวไม่ให้คัดลอก แสดงข้อความให้คัดลอกเอง จะได้ไม่ติดอยู่ที่ขั้นนี้ */
 if(!ok&&!await ask('คัดลอกให้ไม่ได้ในเบราว์เซอร์นี้','แตะค้างที่ข้อความข้างล่างเพื่อคัดลอกเอง วางในไลน์แล้วกด ส่งแล้ว\n\n'+t,'ส่งแล้ว'))return;
 markSent(true);save();if(view==='docs')render();reply(ok?'คัดลอกแล้ว วางในไลน์ได้เลย':'จดว่าส่งให้ทีมแล้ว')}
function backup(){S.backup=todayIso();save();download(JSON.stringify(S),'สำรองเวร_'+S.backup+'.json','application/json');const m='บันทึกไฟล์สำรองแล้ว อยู่ในโฟลเดอร์ดาวน์โหลด';if(view==='rules'){renderRules();el('bmsg').textContent=m}else reply(m)}

/* ---------- การกด ---------- */
addEventListener('scroll',follow,{passive:true});
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const b=B(),ym=S.ym,x=t.dataset;
 if(x.view)return go(x.view);
 if(t.id==='prevM'||t.id==='nextM'){S.ym=C.addMonth(ym,t.id==='prevM'?-1:1);say('');el('issues').dataset.all='';return commit()}
 if(busy)return;
 if(x.p){return brush==='swap'?swapTap(x.p,+x.d):paint(x.p,+x.d)}
 if(t.id==='solve'){if(isSent()&&anyDuty()&&!await ask('จัดใหม่ทั้งเดือน','ตารางเดือนนี้คัดลอกหรือพิมพ์ไปแล้ว จัดใหม่อาจย้ายวันของคนที่รู้เวรแล้ว ถ้าแค่มีคนลา ให้กดยกเลิก แล้วกด เติมเฉพาะที่ขาด','จัดใหม่'))return;return solve('all')}if(t.id==='fill'||'fill'in x)return solve('fill');
 if(t.id==='undo'){const u=undo.at(-1);if(u&&u.ym!==ym&&!await ask('ย้อนกลับเรื่องของ '+C.monthName(u.ym),'การกดล่าสุดคือ '+u.name+' ของเดือน '+C.monthName(u.ym)+' ไม่ใช่เดือนที่เปิดอยู่ ย้อนแล้วจะพาไปเดือนนั้น','ย้อนกลับ'))return;return back()}
 if(t.id==='toastU')return back();
 if('can'in x){if(window.Steps)Steps.go('leave');brush='can';render();return tell('แตะช่องวันอาทิตย์ของคนที่มาได้ แล้วกด เติมเฉพาะที่ขาด')}
 if(x.cap)return capOf(x.cap);
 if(x.over)return solve('fill',m=>shed(b,ym,m,x.over));
 if('same'in x){const r=lastRate,L=noRate(r.g,r.code);snap('ใส่อัตราเงิน');for(const p of L)C.setRate(b,ym,p,r.code,r.v);commit();return tell('ใส่ '+bahtText(r.v)+' บาท ให้ '+L.length+' คนแล้ว',true)}
 if(t.id==='gapB'){const n=C.gaps(b,ym).length;snap('เติมช่องว่าง');C.fillGaps(b,ym);commit();return tell('เติมแล้ว '+n+' ช่อง',true)}
 if(t.id==='clear'){const n=C.team(b,ym).reduce((s,p)=>s+C.count(b,ym,p.id).all,0);if(!await ask('ล้างเวร '+C.monthName(ym),'เวรที่จัดไว้ '+n+' ช่องจะถูกเอาออก วันลาและวันขอหยุดยังอยู่','ล้างเวร'))return;
  snap('ล้างเวร');const m=C.ensure(B(),ym);m.duty={};m.pin={};m.swaps=[];m.printed={};m.claimed={};if(m.ref&&!m.ref.sent)delete m.ref;say('เอาเวรออกแล้ว วันลาและวันขอหยุดยังอยู่');commit();tell('ล้างเวร '+C.monthName(ym)+' แล้ว',true);return(el('go')||el('solve')).focus()}
 if(t.id==='toLine'||'news'in x)return share('news'in x);
 if('all'in x){el('issues').dataset.all='1';return render()}
 if(x.take){const[p,d]=x.take.split('|'),m=C.ensure(b,ym);snap('เอาออก');delete m.duty[p][d];(m.pin[p]||(m.pin[p]={}))[d]=1;say('');return commit()}
 if(x.shut){const[d,c]=x.shut.split('|');snap('ปิดเวร '+d);C.ensure(b,ym).open[d]=C.openOn(b,ym,+d).filter(o=>o!==c);dropClosed();say('');return commit()}
 if(x.less){const n=C.team(b,ym).filter(p=>{const[d,c,g]=x.less.split('|');return p.group===g&&C.duty(b,ym,p.id,+d)===c}).length;snap('ลดจำนวน');C.ensure(b,ym).need[x.less]=n;say('');return commit()}
 if(x.cal){const d=+x.cal,m=C.ensure(b,ym);snap(calMode==='hol'?'วันหยุด '+d:'วันที่ '+d);if(calMode==='hol')m.hol[d]=C.holiday(b,ym,d)?false:'วันหยุดเพิ่ม';else{const o=C.openOn(b,ym,d);m.open[d]=o.includes(calMode)?o.filter(c=>c!==calMode):[...o,calMode]}
  const n=dropClosed();say(n?'ปิดเวรแล้ว เอาคนออก '+n+' ช่อง':'');commit();if(calMode!=='hol'&&C.at(b,ym).rules.sunVol&&C.dow(ym,d)===0&&C.openOn(b,ym,d).length)tell('วันอาทิตย์จัดเฉพาะคนที่แจ้งว่ามาได้ กด มาได้ แล้วแตะช่อง '+dayName(ym,d)+' ของคนนั้น');const f=$('[data-cal="'+d+'"]');if(f)f.focus({preventScroll:true});return}
 if(t.id==='addP'){const g=b.groups.at(-1).id,p=C.person({group:g,from:Object.keys(b.months).some(k=>k<ym&&b.people.some(q=>C.hasDuty(b,k,q.id)))?ym:''});snap('เพิ่มคน');b.people.push(p);commit();el('name'+p.id).focus();return}
 if(x.up){snap('เลื่อน');const i=b.people.findIndex(p=>p.id===x.up),g=b.people[i].group;let j=i-1;while(j>=0&&b.people[j].group!==g)j--;if(j>=0)b.people.splice(j,0,b.people.splice(i,1)[0]);commit();const f=$('[data-up="'+x.up+'"]');if(f)(f.disabled?f.nextSibling:f).focus();return}
 if(x.rest){const p=b.people.find(q=>q.id===x.rest);if(!C.active(p,ym)){snap('กลับมาขึ้นเวร');p.to='';p.from=ym;return commit()}
  /* พักชื่อแล้วเวรที่ยังไม่ถึงวันต้องออกด้วย ไม่งั้นยังติดอยู่ในตารางและใบจ่ายเงิน */
  const next=Object.keys(b.months).filter(k=>k>=ym).flatMap(k=>Object.keys((b.months[k].duty||{})[p.id]||{}).filter(d=>C.iso(k,d)>=todayIso()).map(d=>[k,d]));
  if(next.length&&!await ask('พักชื่อ '+C.bare(p.name),'ตั้งแต่ '+C.monthName(ym)+' จะไม่จัดเวรให้ และเอาเวรที่ยังไม่ถึงวันออก '+next.length+' เวร เวรที่ผ่านไปแล้วยังอยู่ในใบจ่ายเงิน','พักชื่อ'))return;
  snap('พักชื่อ');p.to=ym;for(const[k,d]of next){const m=b.months[k];delete m.duty[p.id][d];if((m.pin||{})[p.id])delete m.pin[p.id][d]}return commit()}
 if(x.del){const who=b.people.find(p=>p.id===x.del).name;snap('ลบคน');b.people=b.people.filter(p=>p.id!==x.del);for(const k in b.months)for(const q of['duty','pin','wish'])if(b.months[k][q])delete b.months[k][q][x.del];for(const k in b.months){const r=b.months[k].ref;if(r&&r.duty)delete r.duty[x.del]}commit();return tell(who?'ลบ '+C.bare(who)+' แล้ว':'',true)}
 if(t.id==='addS'){snap('เพิ่มกะ');const c=[...'ชบดพกขคง'].find(c=>!b.setup.some(v=>v.shifts.some(s=>s.code===c)))||'กะ'+b.setup.length;C.edit(b,ym).shifts.push({code:c,name:'กะใหม่',start:'08:00',end:'16:00',pay:'day',auto:[],hol:false,need:{}});return commit()}
 if(x.sdel){const c=SH(b)[+x.sdel].code;snap('ลบกะ');dropShift(b,ym,+x.sdel);commit();return tell('ลบเวร '+c+' แล้ว',true)}
 if(t.id==='addG'){snap('เพิ่มกลุ่ม');b.groups.push({id:C.newId(),name:'กลุ่มใหม่'});return commit()}
 if(x.gdel){snap('ลบกลุ่ม');b.groups=b.groups.filter(g=>g.id!==x.gdel);return commit()}
 if(t.id==='addPh'){snap('เพิ่มตาราง');const id='b'+Date.now().toString(36);S.books[id]=C.pharmacy();S.books[id].sign={};S.cur=id;brush='leave';calMode='';undo=[];save();return home()}
 if(x.book){S.cur=x.book;brush='leave';calMode='';undo=[];save();return home()}
 if(x.bdel){if(await ask('ลบตาราง '+S.books[x.bdel].name,'รายชื่อและเวรทุกเดือนของตารางนี้จะหายไป','ลบตาราง')){delete S.books[x.bdel];undo=[];commit()}return}
 if('backup'in x)return backup();
 if(t.id==='restore')return el('file').click();
 if(t.id==='wipe'){if(await ask('ล้างข้อมูลในเครื่องนี้','รายชื่อ วันลา และเวรทุกเดือนในเครื่องนี้จะหายไป ถ้ายังไม่ได้บันทึกไฟล์สำรอง ให้กดยกเลิกก่อน','ล้างข้อมูล')){try{localStorage.removeItem(KEY)}catch(e){}S=fresh();undo=[];say('');save();home()}return}
});
el('file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let x=null;try{x=JSON.parse(await f.text())}catch(err){}
 if(!valid(x)){el('bmsg').textContent='เปิดไม่ได้ ไฟล์นี้ไม่ใช่ไฟล์สำรองของโปรแกรมจัดเวร';return}
 if(await ask('เปิดไฟล์สำรอง','ข้อมูลที่เปิดอยู่ตอนนี้จะถูกแทนด้วยข้อมูลในไฟล์ '+f.name,'เปิดไฟล์')){S=x;S.team=1;undo=[];say('');save();home()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='unit')e.preventDefault()});
/* ลูกศรเดินในตาราง */
el('grid').addEventListener('keydown',e=>{const c=e.target.closest('.cell');if(!c)return;const K={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];if(!K)return;e.preventDefault();const rows=$$('tr',el('grid')).map(r=>$$('.cell',r)).filter(r=>r.length),i=rows.findIndex(r=>r.includes(c)),j=rows[i].indexOf(c),n=(rows[i+K[0]]||[])[j+K[1]];if(n)n.focus()});

el('cal').addEventListener('keydown',e=>{const c=e.target.closest('.day'),k={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!c||!k)return;e.preventDefault();const n=$('[data-cal="'+(+c.dataset.cal+k)+'"]');if(n)n.focus()});
/* Tab เข้าตารางหรือปฏิทินได้ช่องเดียว คือช่องล่าสุดที่อยู่ แล้วเดินด้วยลูกศร */
for(const[box,q]of[['grid','.cell'],['cal','.day']])el(box).addEventListener('focusin',e=>{const c=e.target.closest(q);if(!c||c.tabIndex===0)return;for(const o of $$(q+'[tabindex="0"]',el(box)))o.tabIndex=-1;c.tabIndex=0});

/* ---------- ช่องกรอก ---------- */
const badInput=(i,m)=>{let p=i.closest('.f')&&$('.err',i.closest('.f'));if(!p&&i.closest('.f')){p=document.createElement('p');p.className='err';p.id=i.id+'-err';i.closest('.f').append(p)}if(p)p.textContent=m||'';if(m){i.setAttribute('aria-invalid','true');if(p)i.setAttribute('aria-describedby',p.id)}else i.removeAttribute('aria-invalid')};
const whole=(t,max)=>{t=t.replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c)).trim();return t===''?0:/^\d+$/.test(t)&&+t<=max?+t:null};
document.addEventListener('change',e=>{const i=e.target,x=i.dataset,b=B(),ym=S.ym;
 if(i.name==='brush'){const was=brush;brush=i.value;first=null;if(was==='swap'||brush==='swap')steady(render);return}
 if(i.name==='calMode'){calMode=i.value;return renderCal()}
 if(x.need){const n=whole(i.value,40),N=()=>C.need(b,ym,...x.need.split('|').map((v,k)=>k?v:+v));if(n===null){i.value=N();return tell('จำนวนคนใส่ได้ 0 ถึง 40')}
  /* ลบเลขจนว่าง = กลับไปใช้จำนวนปกติของกะ ไม่ใช่ 0 คน */
  snap('จำนวนคน');if(i.value.trim()==='')delete C.ensure(b,ym).need[x.need];else C.ensure(b,ym).need[x.need]=n;i.value=N();say('');return steady(commit)}
 const card=i.closest('[data-pid]');if(card){const p=b.people.find(q=>q.id===card.dataset.pid);
  if(x.rate){const v=parseBaht(i.value);if(Number.isNaN(v)){const r=C.rateOf(b,ym,p,x.rate);return badInput(i,'กรอกตัวเลข เช่น 300 หรือ 37.50 '+(r===null?'ช่องนี้ยังว่างอยู่':'ตอนนี้ยังใช้ '+bahtText(r)))}badInput(i);C.setRate(b,ym,p,x.rate,v);i.value=bahtText(v);lastRate={code:x.rate,v,g:p.group};save();return renderPeople()}
  if(x.k==='max'){const n=whole(i.value,60);if(n===null)return badInput(i,'กรอกเลข 0 ถึง 60 หรือเว้นว่าง');badInput(i);p.max=n||'';return save()}
  if(x.k==='name'||x.k==='pos'){const v=i.value.trim().replace(/\s+/g,' ');if(x.k==='name'&&!v)return badInput(i,'ใส่ชื่อ หรือกดลบแถวนี้');badInput(i);const first=!p.name;p[x.k]=i.value=v;notice();save();return first&&x.k==='name'?render():undefined}
  if(x.k==='set'){C.setSet(b,ym,p,i.value);i.classList.toggle('todo',!i.value);return save()}
  if(x.k){p[x.k]=i.value;save();if(x.k==='group')render();return}}
 const sh=i.closest('[data-s]');if(sh){const n0=+sh.dataset.s,s=SH(b)[n0],mine=()=>C.edit(b,ym).shifts[n0];
  if(x.sk==='code'){const c=i.value.trim();if(c===s.code)return badInput(i);if(!CODE.test(c)||b.setup.some(v=>v.shifts.some(q=>q.code===c)))return badInput(i,CODE.test(c)?'ตัวย่อซ้ำกับกะอื่น':'ใส่ตัวอักษรหรือตัวเลข 1 ถึง 3 ตัว');snap('ตัวย่อกะ');renameShift(b,s.code,c);return commit()}
  /* อ่านสองช่องพร้อมกัน เพราะตอนเปลี่ยนทั้งคู่ ช่วงกลางทางเวลาอาจเท่ากันชั่วคราว */
  if(x.sk==='start'||x.sk==='end'){const[A,Z]=['start','end'].map(k=>$('[data-sk="'+k+'"]',sh)),a=A.value,z=Z.value;if(!a||!z||a===z)return badInput(i,(!a||!z?'ใส่เวลาให้ครบ':'เวลาเริ่มกับเลิกเท่ากัน')+' ตอนนี้ยังใช้ '+clock(s.start)+' ถึง '+clock(s.end));badInput(A);badInput(Z);snap('เวลากะ',sh.dataset.s+ym);Object.assign(mine(),{start:a,end:z});return commit()}
  if(x.sk==='pay')return changePay(b,ym,n0,s,i.value);
  if(x.sk){snap('แก้กะ');mine()[x.sk]=i.value.trim()||s[x.sk];return commit()}
  if(x.sneed){const n=whole(i.value,40);if(n===null||i.value.trim()==='')return badInput(i,'กรอกเลข 0 ถึง 40 ตอนนี้ยังใช้ '+(s.need[x.sneed]||0)+' คน');badInput(i);snap('จำนวนคน');mine().need[x.sneed]=n;i.value=n;return save()}
  if('auto'in x||'hol'in x){snap('วันเปิดเวร');const q=mine();if('hol'in x)q.hol=i.checked;else q.auto=i.checked?[...q.auto,+x.auto]:q.auto.filter(w=>w!==+x.auto);return save()}}
 if(x.rule){const n=i.type==='checkbox'?i.checked:whole(i.value,99);if(n===null)return badInput(i,'กรอกเลข 0 ถึง 99 หรือเว้นว่าง');badInput(i);snap('กติกา');C.edit(b,ym).rules[x.rule]=n;return save()}
 if(x.gname){const g=b.groups.find(q=>q.id===x.gname);g.name=i.value.trim()||g.name;return commit()}
 if(x.bname){S.books[x.bname].name=i.value.trim()||S.books[x.bname].name;return commit()}
 if('unit'in x){b.unit=i.value=i.value.trim().replace(/\s+/g,' ');return save()}});
/* อัตราต่อวันใช้แทนอัตราต่อชั่วโมงไม่ได้ เปลี่ยนวิธีจ่ายเงินจึงต้องล้างอัตราของกะนั้นตั้งแต่เดือนนี้ ไม่งั้นยอดเพี้ยนเป็นหลายเท่า */
async function changePay(b,ym,n,s,to){const P=b.people.filter(p=>C.rateOf(b,ym,p,s.code)!==null),T={day:['จ่ายเป็นวัน','ใส่ใหม่เป็นบาทต่อวัน'],hour:['จ่ายเป็นชั่วโมง','ใส่ใหม่เป็นบาทต่อชั่วโมง'],none:['ไม่จ่ายเงิน','']}[to];
 if(P.length&&!await ask('เปลี่ยนเวร '+s.code+' เป็น'+T[0],'อัตราเงินเวรนี้ที่ใส่ไว้ '+P.length+' คน จะถูกล้าง'+(T[1]?' แล้ว'+T[1]+'ที่ขั้น 1':''),'เปลี่ยนและล้างอัตรา'))return render();
 snap('วิธีจ่ายเงิน');C.edit(b,ym).shifts[n].pay=to;for(const p of P)C.setRate(b,ym,p,s.code,null);commit()}
/* ลบกะตั้งแต่เดือนนี้ไป · ถ้าไม่มีเดือนไหนใช้แล้ว ล้างอัตราเงินของกะนั้นด้วย กะใหม่ที่ใช้ตัวย่อซ้ำจะได้ไม่หยิบอัตราเก่ามา */
function dropShift(b,ym,i){const c=C.edit(b,ym).shifts.splice(i,1)[0].code,gone=!b.setup.some(v=>v.shifts.some(s=>s.code===c));
 for(const p of b.people){if(p.only===c)p.only='';if(gone)delete p.rate[c]}
 for(const k in b.months){if(C.shift(b,k,c))continue;const m=b.months[k];for(const d in m.open||{})m.open[d]=m.open[d].filter(o=>o!==c);for(const q in m.need||{})if(q.split('|')[1]===c)delete m.need[q]}}
/* เปลี่ยนตัวย่อกะ ต้องเปลี่ยนในเวรทุกเดือนด้วย */
function renameShift(b,a,z){for(const v of b.setup)for(const s of v.shifts)if(s.code===a)s.code=z;for(const p of b.people){if(a in p.rate){p.rate[z]=p.rate[a];delete p.rate[a]}if(p.only===a)p.only=z}
 for(const m of Object.values(b.months)){for(const d in m.open||{})m.open[d]=m.open[d].map(c=>c===a?z:c);for(const p in m.duty||{})for(const d in m.duty[p])if(m.duty[p][d]===a)m.duty[p][d]=z;for(const q of Object.values((m.ref||{}).duty||{}))for(const d in q)if(q[d]===a)q[d]=z;for(const x of m.swaps||[]){if(x.c===a)x.c=z;if(x.z===a)x.z=z}for(const k in m.need||{}){const q=k.split('|');if(q[1]===a){m.need[[q[0],z,q[2]].join('|')]=m.need[k];delete m.need[k]}}}}
/* แท็บอื่นแก้ข้อมูล ให้หน้านี้ตามทัน */
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;try{const x=JSON.parse(e.newValue);if(valid(x)){const k=S.ym;S=x;S.ym=k;undo=[];render()}}catch(err){}});

/* สารบัญมีเฉพาะบนเว็บ เปิดจากไฟล์ในเครื่องไม่มีหน้านั้น จึงไม่ขึ้นปุ่ม */
if(location.protocol.startsWith('http'))el('home').hidden=false;
addEventListener('resize',fit);
window.App={lacks,book:B,get ym(){return S.ym},save,render,go,sent:()=>markSent(false),ask,state:()=>S,tell,share,backup,old,today:todayIso,changed:()=>changed().length,brush:v=>{brush=v;first=null}};
if(matchMedia('(min-width:1060px)').matches)el('calBox').open=true;
save();render();
})();
