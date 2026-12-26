/* แกนคำนวณของโปรแกรมจัดเวร: ปฏิทิน วันเปิดเวร ตรวจกติกา หาเหตุที่คนไม่พอ นับเวร คิดเงิน
   ไม่ยุ่งกับหน้าจอ จึงทดสอบใน node ได้ (ดู ../ทดสอบ/) · เงินทุกตัวเป็นสตางค์จำนวนเต็ม
   โครงข้อมูล 1 ตาราง (book):
     groups [{id,name}] กลุ่มคน · sets [{id,name}] ชุดเบิกเงิน · people [{id,name,pos,group,set:[[เดือนที่เริ่มใช้,ชุด]],rate:{รหัสกะ:[[เดือนที่เริ่มใช้,สตางค์]]},only,max,from,to}]
     setup [{from:เดือนที่เริ่มใช้ ('' = ตั้งแต่แรก),shifts,rules}] เรียงตามเดือน
       shifts [{code,name,start,end,pay:'day'|'hour'|'none',auto:[วันในสัปดาห์],hol,need:{กลุ่ม:คน}}]
       rules {maxRun,workweek,minRest,maxNight,sunVol}
     months {'2027-01':{open:{วัน:[รหัสกะ]},hol:{วัน:ชื่อ|false},need:{'วัน|กะ|กลุ่ม':คน},duty:{คน:{วัน:กะ}},pin:{คน:{วัน:1}} (ตรึงช่องที่ไม่มีเวร = เอาออกเอง ไม่ใส่กลับ),wish:{คน:{วัน:'leave'|'off'|'can'}},doc:{ชุดเบิก|'all':{เลขและวันที่ในใบ,issued:{on,list:[{id,name,pos,set}],sign}}},swaps:[{id,on,p,d,c,q,e,z}]}} */
(function(root,make){if(typeof module!=='undefined'&&module.exports)module.exports=make();else root.Core=make()})(this,function(){
'use strict';
const MONTH=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const DAY=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'],DAY2=['อา','จ','อ','พ','พฤ','ศ','ส'];
/* วันหยุดราชการ ชุดเดียวกับเว็บกรอกเอกสาร · ปี 2570 (ค.ศ. 2027) ครม. ยังไม่ประกาศ ณ 21 ธ.ค. 2569 */
const HOLIDAYS={'2026-10-13':'วันนวมินทรมหาราช','2026-10-23':'วันปิยมหาราช','2026-12-07':'ชดเชยวันพ่อแห่งชาติ','2026-12-10':'วันรัฐธรรมนูญ','2026-12-16':'วันหยุดกรณีพิเศษ','2026-12-31':'วันสิ้นปี','2027-01-01':'วันขึ้นปีใหม่','2027-02-22':'ชดเชยวันมาฆบูชา','2027-04-06':'วันจักรี','2027-04-13':'วันสงกรานต์','2027-04-14':'วันสงกรานต์','2027-04-15':'วันสงกรานต์','2027-05-03':'ชดเชยวันแรงงาน','2027-05-04':'วันฉัตรมงคล','2027-05-20':'วันวิสาขบูชา','2027-06-03':'วันเฉลิมฯ พระราชินี','2027-07-19':'ชดเชยวันอาสาฬหบูชา','2027-07-28':'วันเฉลิมฯ พระเจ้าอยู่หัว','2027-08-12':'วันแม่แห่งชาติ','2027-10-13':'วันนวมินทรมหาราช','2027-10-25':'ชดเชยวันปิยมหาราช','2027-12-06':'ชดเชยวันพ่อแห่งชาติ','2027-12-10':'วันรัฐธรรมนูญ','2027-12-31':'วันสิ้นปี'};
const HOL_FROM='2026-10',HOL_TO='2027-12',HOL_GUESS='2027';

/* ---------- ปฏิทิน ---------- */
const parts=ym=>ym.split('-').map(Number);
const daysIn=ym=>{const[y,m]=parts(ym);return new Date(Date.UTC(y,m,0)).getUTCDate()};
const dow=(ym,d)=>{const[y,m]=parts(ym);return new Date(Date.UTC(y,m-1,d)).getUTCDay()};
const iso=(ym,d)=>ym+'-'+String(d).padStart(2,'0');
const addMonth=(ym,n)=>{const[y,m]=parts(ym),t=new Date(Date.UTC(y,m-1+n,1));return t.getUTCFullYear()+'-'+String(t.getUTCMonth()+1).padStart(2,'0')};
const monthName=ym=>{const[y,m]=parts(ym);return MONTH[m-1]+' '+(y+543)};
const fiscal=ym=>{const[y,m]=parts(ym);return y+543+(m>=10?1:0)};
/* เดือนก่อนหน้าในปีงบเดียวกัน (ต.ค. ถึงก่อนเดือนนี้) */
const fiscalBefore=ym=>{const o=[];for(let k=addMonth(ym,-1);fiscal(k)===fiscal(ym);k=addMonth(k,-1))o.unshift(k);return o};

/* ---------- ข้อมูลเดือน ---------- */
const blank=()=>({open:{},hol:{},need:{},duty:{},pin:{},wish:{},doc:{},swaps:[]});
const EMPTY=Object.freeze(blank());
const month=(b,ym)=>b.months[ym]||EMPTY;
const ensure=(b,ym)=>{const m=b.months[ym]||(b.months[ym]={});const z=blank();for(const k in z)if(!m[k])m[k]=z[k];return m};
/* กะและกติกาที่ใช้ในเดือนนั้น */
const at=(b,ym)=>b.setup.findLast(v=>v.from<=ym);
const anyDuty=(b,k)=>Object.values(month(b,k).duty||{}).some(x=>Object.keys(x).length);
/* เดือนอื่นที่ใช้ค่าชุดเดียวกันไปแล้ว ในช่วงตั้งแต่ from ถึงก่อน end */
const usedIn=(b,ym,from,end,used)=>Object.keys(b.months).filter(k=>k!==ym&&k>=from&&(!end||k<end)&&used(k)).sort();
/* ขอแก้กะหรือกติกาของเดือน ym: เดือนอื่นที่จัดเวรไปแล้วคงชุดเดิม ทั้งก่อนและหลัง · เดือนถัดไปที่ยังไม่จัด ใช้ชุดที่แก้ */
function edit(b,ym){const i=b.setup.findLastIndex(v=>v.from<=ym),v=b.setup[i],K=usedIn(b,ym,v.from,(b.setup[i+1]||{}).from,k=>anyDuty(b,k)),next=K.find(k=>k>ym),copy=from=>({...JSON.parse(JSON.stringify(v)),from});
 if(next)b.setup.splice(i+1,0,copy(next));if(!(K[0]<ym))return v;const n=copy(ym);b.setup.splice(i+1,0,n);return n}
const holiday=(b,ym,d)=>{const h=month(b,ym).hol[d];return h===false?'':h||HOLIDAYS[iso(ym,d)]||''};
const isOff=(b,ym,d)=>{const w=dow(ym,d);return w===0||w===6||!!holiday(b,ym,d)};
/* กะที่เปิดในวันนั้น: ตั้งเองก่อน ไม่ได้ตั้งใช้ตามวันในสัปดาห์ · วันหยุดราชการเปิดเองเฉพาะกะที่ติ๊กไว้ */
const openOn=(b,ym,d)=>{const o=month(b,ym).open[d],h=!!holiday(b,ym,d),w=dow(ym,d);return at(b,ym).shifts.filter(s=>o?o.includes(s.code):h?s.hol:s.auto.includes(w)).map(s=>s.code)};
const openDays=(b,ym)=>{const o=[];for(let d=1;d<=daysIn(ym);d++)if(openOn(b,ym,d).length)o.push(d);return o};
const shift=(b,ym,code)=>at(b,ym).shifts.find(s=>s.code===code);
const need=(b,ym,d,code,gid)=>{const v=month(b,ym).need[d+'|'+code+'|'+gid];return v!==undefined?v:(shift(b,ym,code).need[gid]||0)};
const duty=(b,ym,pid,d)=>(month(b,ym).duty[pid]||{})[d]||'';
const wish=(b,ym,pid,d)=>(month(b,ym).wish[pid]||{})[d]||'';
const pinned=(b,ym,pid,d)=>!!(month(b,ym).pin[pid]||{})[d];

/* ---------- เวลาของกะ ---------- */
const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const span=s=>{const a=mins(s.start),z=mins(s.end);return[a,z<=a?z+1440:z]};
const hours=s=>{const[a,z]=span(s);return(z-a)/60};
/* กะดึก = คร่อมช่วงเที่ยงคืนถึงตีห้าอย่างน้อย 3 ชั่วโมง */
const isNight=s=>{const[a,z]=span(s),o=(p,q)=>Math.max(0,Math.min(z,q)-Math.max(a,p));return o(0,300)+o(1440,1740)>=180};

/* ---------- คน ---------- */
const TITLE=/^(นางสาว|นาง|นาย|น\.ส\.|ว่าที่ร้อยตรีหญิง|ว่าที่ร้อยตรี|ว่าที่ร\.ต\.หญิง|ว่าที่ร\.ต\.|ภก\.|ภญ\.|ดร\.)\s*/;
const bare=n=>{const t=n.trim().replace(/\s+/g,' '),s=t.replace(TITLE,'');return s||t};
/* ชื่อสมมติที่มากับโปรแกรม นามสกุล สมมติ ทุกคน */
const fake=n=>/ สมมติ$/.test(n);
function shorts(b){const o={},first=p=>bare(p.name).split(' ')[0]||'(ไม่มีชื่อ)';
 for(const p of b.people){const f=first(p),same=b.people.filter(q=>first(q)===f).length>1,last=bare(p.name).split(' ')[1];o[p.id]=!same||!last?f:/^\d+$/.test(last)?f+' '+last:f+' '+(/^[เแโใไ]/.test(last)?last.slice(0,2):last[0])+'.'}
 /* ย่อแล้วยังซ้ำ ใช้นามสกุลเต็ม */
 const N={};for(const k in o)N[o[k]]=(N[o[k]]||0)+1;for(const p of b.people)if(N[o[p.id]]>1){const[f,...l]=bare(p.name).split(' ');if(l.length)o[p.id]=f+' '+l.join(' ')}return o}
/* ขึ้นเวรเดือนนั้นได้ไหม: ใส่ชื่อแล้ว เริ่มแล้ว และยังไม่พัก */
const active=(p,ym)=>!!p.name&&(!p.from||p.from<=ym)&&(!p.to||ym<p.to);
const hasDuty=(b,ym,pid)=>Object.keys(month(b,ym).duty[pid]||{}).length>0;
/* คนที่อยู่ในตารางเดือนนั้น: คนที่ยังขึ้นเวรอยู่ กับคนที่มีเวรจดไว้แล้ว */
const team=(b,ym)=>b.people.filter(p=>active(p,ym)||hasDuty(b,ym,p.id));

/* ---------- เทียบกับตารางเดิม ---------- */
/* ใครเข้าใครออกแต่ละวัน เทียบเวรตอนนี้กับ old (เวรชุดก่อน รูปเดียวกับ duty) · ref ของเดือน = {duty, sent} ตารางที่ส่งให้ทีมแล้ว (sent) หรือที่จัดครั้งล่าสุด */
function diff(b,ym,old){const o=[],now=month(b,ym).duty,at1=(x,p,d)=>(x[p.id]||{})[d],codes=[...new Set([...at(b,ym).shifts.map(s=>s.code),...[now,old].flatMap(x=>b.people.flatMap(p=>Object.values(x[p.id]||{})))])];
 for(let d=1;d<=daysIn(ym);d++)for(const code of codes)for(const g of b.groups){const P=b.people.filter(p=>p.group===g.id),a=P.filter(p=>at1(now,p,d)===code&&at1(old,p,d)!==code).map(p=>p.id),z=P.filter(p=>at1(old,p,d)===code&&at1(now,p,d)!==code).map(p=>p.id);if(a.length||z.length)o.push({d,code,g:g.id,in:a,out:z})}return o}

/* แตกรายการของ diff เป็นคู่ [คนเข้า, คนออก] ตามที่จดตอนสลับ (swaps) · rest = ที่ไม่รู้ว่าใครแทนใคร */
function pairs(x,swaps){const now=new Map(),step=(out,into)=>{const o=[...now].find(([,v])=>v===out);now.set(o?o[0]:out,into)};
 for(const s of swaps){if(s.d===x.d&&s.c===x.code)step(s.p,s.q);if(s.z&&s.e===x.d&&s.z===x.code)step(s.q,s.p)}
 const P=x.out.filter(o=>x.in.includes(now.get(o))).map(o=>[now.get(o),o]),rest={in:x.in.filter(i=>!P.some(p=>p[0]===i)),out:x.out.filter(o=>!P.some(p=>p[1]===o))};
 if(rest.in.length===1&&rest.out.length===1)P.push([rest.in.pop(),rest.out.pop()]);return{pairs:P,rest}}

/* ---------- สลับเวร ---------- */
/* p วัน d สลับกับ q วัน e · วันเดียวกันและ q ไม่มีเวร = q ขึ้นแทน p · คืน {err} ถ้าสลับไม่ได้ หรือ {log ไว้จด, set:[[คน,วัน,กะ หรือ '']] ช่องที่เปลี่ยน} */
function swapPlan(b,ym,p,d,q,e){const c=duty(b,ym,p,d),z=duty(b,ym,q,e);if(!c)return{err:'none'};if(p===q)return{err:'self'};if(d!==e&&!z)return{err:'empty'};if(d===e&&c===z)return{err:'same'};
 if(d!==e){if(duty(b,ym,q,d))return{err:'busy',pid:q,d};if(duty(b,ym,p,e))return{err:'busy',pid:p,d:e}}
 return{log:{p,d,c,q,e,z},set:d===e?[[p,d,z],[q,d,c]]:[[p,d,''],[q,d,c],[q,e,''],[p,e,z]]}}
/* ตรึงทุกช่องที่สลับ กดเติมหรือจัดใหม่แล้วไม่ย้ายกลับ */
function swapApply(b,ym,x,on){const m=ensure(b,ym);for(const[p,d,c]of x.set){const D=m.duty[p]||(m.duty[p]={});if(c)D[d]=c;else delete D[d];(m.pin[p]||(m.pin[p]={}))[d]=1}m.swaps.push({id:newId(),on,...x.log})}
/* เรื่องที่เกิดใหม่ถ้าสลับ: ผิดกติกา คนขาด หรือคนนอกคำสั่ง (k:'order') */
function swapTrouble(b,ym,x){const t={...b,months:{...b.months,[ym]:JSON.parse(JSON.stringify(month(b,ym)))}},key=i=>[i.k,i.pid,i.d,i.code,i.g].join('|'),was=new Map(check(b,ym).map(i=>[key(i),i])),out=orderGaps(b,ym,'').extra;swapApply(t,ym,x,'');
 return[...check(t,ym).filter(i=>{const o=was.get(key(i));return BROKEN.includes(i.k)?!o:i.k==='short'&&(!o||i.got<o.got)}),...orderGaps(t,ym,'').extra.filter(p=>!out.includes(p)).map(pid=>({k:'order',pid}))]}

/* ---------- คำสั่งที่ออกแล้ว ---------- */
/* รายชื่อถูกเก็บไว้ตอนกด ออกคำสั่งแล้ว · ชุดที่ใช้เลขคำสั่งเดียวกับ ทุกคน ใช้รายชื่อของ ทุกคน */
function orderOf(b,ym,setId){const D=month(b,ym).doc||{},k=setId||'all',own=D[k]||{},all=D.all||{},ok=x=>x.issued&&Array.isArray(x.issued.list);if(ok(own))return{key:k,...own.issued};return setId&&ok(all)&&(!own.orderNo||own.orderNo===all.orderNo)?{key:'all',...all.issued}:null}
/* extra มีเวรแต่ไม่มีชื่อในคำสั่ง · missing มีชื่อแต่ไม่มีเวรแล้ว · renamed ชื่อหรือตำแหน่งไม่ตรงกับในคำสั่ง */
function orderGaps(b,ym,setId){const extra=[],renamed=[],on=team(b,ym).filter(p=>hasDuty(b,ym,p.id)),o=orderOf(b,ym,setId);
 for(const p of on){const s=setOf(p,ym);if(setId&&s!==setId)continue;const l=o||!setId&&s&&orderOf(b,ym,s);if(!l)continue;const e=l.list.find(x=>x.id===p.id);if(!e)extra.push(p.id);else if(e.name!==p.name||e.pos!==p.pos)renamed.push(p.id)}
 return{extra,renamed,missing:o?o.list.filter(x=>(!setId||x.set===setId)&&!on.some(p=>p.id===x.id)):[]}}

/* ---------- นับเวร ---------- */
function count(b,ym,pid){const o={all:0};for(const s of at(b,ym).shifts)o[s.code]=0;const x=month(b,ym).duty[pid]||{};for(const d in x){if(+d>daysIn(ym))continue;o.all++;o[x[d]]=(o[x[d]]||0)+1}return o}
/* ยอดสะสมในปีงบ รวมเดือนนี้ */
const total=(b,ym,pid)=>[...fiscalBefore(ym),ym].reduce((n,k)=>n+count(b,k,pid).all,0);
/* ส่วนต่างจากค่าเฉลี่ยของกลุ่มในเดือนก่อนๆ ของปีงบ ใช้ให้คนที่เคยขึ้นน้อยกว่าได้ขึ้นก่อน (ไม่เกิน 3 เวร) */
function carry(b,ym,p,code){let c=0;for(const k of fiscalBefore(ym)){if(!b.months[k])continue;const mates=b.people.filter(q=>q.group===p.group&&active(q,k));if(!mates.includes(p))continue;
  const n=mates.map(q=>count(b,k,q.id)[code]||0),sum=n.reduce((x,y)=>x+y,0);if(sum)c+=n[mates.indexOf(p)]-sum/mates.length}
 return Math.max(-3,Math.min(3,c))}

/* ---------- ทำงานติดกันกี่วัน ---------- */
/* วันทำงานปกติ จ ถึง ศ ที่ไม่ใช่วันหยุดราชการ และคนนั้นไม่ได้ลา */
const regular=(b,ym,d)=>!!at(b,ym).rules.workweek&&!isOff(b,ym,d);
const works=(b,ym,pid,d)=>!!duty(b,ym,pid,d)||regular(b,ym,d)&&wish(b,ym,pid,d)!=='leave';
/* ติดกันมากี่วันจนถึงสิ้นเดือนก่อน */
function runBefore(b,ym,pid){let n=0,k=addMonth(ym,-1),d=daysIn(k);while(n<31&&works(b,k,pid,d)){n++;if(--d<1){k=addMonth(k,-1);d=daysIn(k)}}return n}
const lastShift=(b,ym,pid)=>{const k=addMonth(ym,-1);return shift(b,k,duty(b,k,pid,daysIn(k)))};
function nightsBefore(b,ym,pid){let n=0,k=addMonth(ym,-1),d=daysIn(k);for(;d>0;d--){const s=shift(b,k,duty(b,k,pid,d));if(!s||!isNight(s))break;n++}return n}
/* พักกี่ชั่วโมงระหว่างกะ a ของวันก่อน กับกะ b ของวันนี้ */
const rest=(a,z)=>(1440+span(z)[0]-span(a)[1])/60;

/* งานปกติ 8.00 ถึง 16.00 (นาทีของวัน) ใช้เมื่อกติกานับวันทำงานปกติด้วย */
const OFFICE=[480,960];
/* เลิกเวรนี้แล้วได้พักกี่ชั่วโมงก่อนเริ่มงานปกติครั้งถัดไป · null = ไม่มีงานปกติต่อจากเวรนี้ */
function officeRest(b,ym,pid,d,s){const z=span(s)[1],same=z<=OFFICE[0],[k,e]=same?[ym,d]:d<daysIn(ym)?[ym,d+1]:[addMonth(ym,1),1];
 return regular(b,k,e)&&wish(b,k,pid,e)!=='leave'?(OFFICE[0]+(same?0:1440)-z)/60:null}
/* เปิดกะทับเวลางานปกติ (มักลืมตั้งวันหยุดราชการ) */
const clash=(b,ym,d,code)=>{const[a,z]=span(shift(b,ym,code));return regular(b,ym,d)&&a<OFFICE[1]&&z>OFFICE[0]};
/* วันที่ผ่านแล้วและมีคนขึ้นแล้ว = จดตามที่มาจริง โปรแกรมไม่ขยับและไม่เติมให้ */
const done=(b,ym,d,today)=>iso(ym,d)<today&&b.people.some(p=>duty(b,ym,p.id,d));

/* กะที่เปิดในวันที่ผ่านแล้ว แต่ยังไม่มีชื่อคนที่มา: [{d, code}] */
const nobody=(b,ym,today)=>openDays(b,ym).filter(d=>iso(ym,d)<today).flatMap(d=>openOn(b,ym,d).filter(c=>!b.people.some(p=>duty(b,ym,p.id,d)===c)).map(code=>({d,code})));

/* ---------- ตรวจกติกาจากตารางจริง (เขียนแยกจากตัวจัดเวร เพื่อจับกันเอง) ---------- */
function check(b,ym){
 const out=[],D=daysIn(ym),people=team(b,ym),R=at(b,ym).rules;
 for(let d=1;d<=D;d++)for(const code of openOn(b,ym,d))for(const g of b.groups){const n=need(b,ym,d,code,g.id),got=people.filter(p=>p.group===g.id&&duty(b,ym,p.id,d)===code).length;if(got<n)out.push({k:'short',d,code,g:g.id,got,need:n})}
 /* เปิดเวรไว้แต่ไม่มีใครขึ้น และไม่ได้ต้องการใครเลย */
 for(let d=1;d<=D;d++)for(const code of openOn(b,ym,d))if(!b.groups.some(g=>need(b,ym,d,code,g.id))&&!people.some(p=>duty(b,ym,p.id,d)===code))out.push({k:'empty',d,code});
 for(const p of people){
  let run=runBefore(b,ym,p.id),runDuty=[],night=nightsBefore(b,ym,p.id),prev=lastShift(b,ym,p.id);const max=+p.max||0,all=count(b,ym,p.id).all;
  const endRun=()=>{if(R.maxRun&&run>R.maxRun&&runDuty.length)out.push({k:'run',pid:p.id,d:runDuty.at(-1),n:run});run=0;runDuty=[]};
  for(let d=1;d<=D;d++){
   const c=duty(b,ym,p.id,d),w=wish(b,ym,p.id,d);
   if(works(b,ym,p.id,d)){run++;if(c)runDuty.push(d)}else endRun();
   if(!c){night=0;prev=null;continue}
   const s=shift(b,ym,c);
   if(!s||!openOn(b,ym,d).includes(c)){out.push({k:'closed',pid:p.id,d,code:c});prev=null;night=0;continue}
   if(w==='leave')out.push({k:'leave',pid:p.id,d});
   if(w==='off')out.push({k:'off',pid:p.id,d});
   if(R.sunVol&&dow(ym,d)===0&&w!=='can')out.push({k:'vol',pid:p.id,d});
   if(p.only&&p.only!==c)out.push({k:'only',pid:p.id,d,code:c});
   if(prev&&R.minRest&&rest(prev,s)<R.minRest)out.push({k:'rest',pid:p.id,d,n:rest(prev,s)});
   const o=R.minRest?officeRest(b,ym,p.id,d,s):null;if(o!==null&&o<R.minRest)out.push({k:'rest',pid:p.id,d,n:o,office:true});
   night=isNight(s)?night+1:0;if(R.maxNight&&night>R.maxNight)out.push({k:'night',pid:p.id,d,n:night});
   prev=s}
  endRun();
  if(max&&all>max)out.push({k:'max',pid:p.id,n:all})}
 return out}
/* ผิดกติกาจริง ไม่นับคนไม่พอ และไม่นับคนที่ขอหยุดแต่ต้องขึ้น */
const BROKEN=['leave','vol','only','rest','run','night','max','closed'];

/* ---------- ถ้าใส่คนนี้ลงวันนี้ จะติดกติกาข้อไหน (คืน '' ถ้าใส่ได้) ---------- */
function blockedBy(b,ym,p,d,code){
 const R=at(b,ym).rules,w=wish(b,ym,p.id,d);
 if(w==='leave')return'leave';
 if(duty(b,ym,p.id,d))return duty(b,ym,p.id,d)===code?'on':'busy';
 if(!active(p,ym))return'away';
 if(pinned(b,ym,p.id,d))return'out';
 if(p.only&&p.only!==code)return'only';
 if(R.sunVol&&dow(ym,d)===0&&w!=='can')return'vol';
 if(+p.max&&count(b,ym,p.id).all>=+p.max)return'max';
 const t={...b,months:{...b.months,[ym]:{...month(b,ym),duty:{...month(b,ym).duty,[p.id]:{...(month(b,ym).duty[p.id]||{}),[d]:code}}}}};
 const was=check(b,ym).filter(x=>x.pid===p.id),now=check(t,ym).filter(x=>x.pid===p.id);
 for(const k of['run','rest','night'])if(now.filter(x=>x.k===k).length>was.filter(x=>x.k===k).length||k==='run'&&now.some(x=>x.k==='run'&&!was.some(y=>y.k==='run'&&y.n>=x.n)))return k==='rest'&&now.some(x=>x.d===d&&x.office)?'office':k;
 return''}
/* ทำไมวันนี้คนไม่พอ: แจงคนในกลุ่มที่ยังไม่ได้ขึ้น ว่าติดอะไร · free ว่าง · asked ใส่ได้แต่ขอหยุดไว้ */
function why(b,ym,d,code,gid){const o={};for(const p of team(b,ym)){if(p.group!==gid)continue;const r=blockedBy(b,ym,p,d,code);const k=r||(wish(b,ym,p.id,d)==='off'?'asked':'free');if(k!=='on')(o[k]||(o[k]=[])).push(p.id)}return o}

/* ---------- โจทย์สำหรับตัวจัดเวร ---------- */
/* mode 'all' = จัดทั้งเดือน เก็บเฉพาะช่องที่ใส่เอง · 'fill' = เก็บเวรเดิมทุกช่อง เติมที่ขาด · today (YYYY-MM-DD) วันที่ผ่านแล้วไม่ขยับและไม่เติม ต่อให้ยังว่าง เพราะใบเบิกรับรองว่ามาทำงานจริง ต้องเป็นชื่อที่คนใส่เอง */
function problem(b,ym,{mode='all',today=''}={}){
 const{shifts,rules:R}=at(b,ym),D=daysIn(ym),people=team(b,ym),N=people.length,S=shifts.length,G=b.groups.length,days=openDays(b,ym);
 const P={ym,D,N,S,G,ids:people.map(p=>p.id),codes:shifts.map(s=>s.code),grp:people.map(p=>b.groups.findIndex(g=>g.id===p.group)),need:new Int16Array(D*S*G),allow:new Uint32Array(N*D),fix:new Int8Array(N*D).fill(-2),off:new Uint8Array(N*D),can:new Uint8Array(N*D),work:new Uint8Array(N*D),
  run0:Int16Array.from(people,p=>runBefore(b,ym,p.id)),night0:Int16Array.from(people,p=>nightsBefore(b,ym,p.id)),
  carry:new Float64Array(N*S),cap:Int16Array.from(people,p=>+p.max||0),bad:new Uint8Array(S*S),night:Uint8Array.from(shifts,s=>isNight(s)?1:0),maxRun:R.maxRun||0,maxNight:R.maxNight||0};
 shifts.forEach((x,i)=>shifts.forEach((y,j)=>{if(R.minRest&&rest(x,y)<R.minRest)P.bad[i*S+j]=1}));
 for(const d of days)for(const c of openOn(b,ym,d)){const s=P.codes.indexOf(c);b.groups.forEach((g,k)=>P.need[((d-1)*S+s)*G+k]=need(b,ym,d,c,g.id))}
 people.forEach((p,i)=>{shifts.forEach((s,k)=>P.carry[i*S+k]=carry(b,ym,p,s.code));const last=lastShift(b,ym,p.id);
  for(let d=1;d<=D;d++){const c=i*D+d-1,w=wish(b,ym,p.id,d),v=duty(b,ym,p.id,d),open=openOn(b,ym,d);
   if(regular(b,ym,d)&&w!=='leave')P.work[c]=1;if(w==='off')P.off[c]=1;if(w==='can')P.can[c]=1;
   if(v&&(mode==='fill'||pinned(b,ym,p.id,d)||today&&iso(ym,d)<today)){P.fix[c]=P.codes.indexOf(v);continue}
   if(w==='leave'||pinned(b,ym,p.id,d)||!active(p,ym)||!open.length||R.sunVol&&dow(ym,d)===0&&w!=='can'||today&&iso(ym,d)<today){P.fix[c]=-1;continue}
   /* วันแรกของเดือน ดูเวลาพักจากเวรคืนสุดท้ายของเดือนก่อนด้วย */
   for(const o of open){const s=shift(b,ym,o),w8=R.minRest?officeRest(b,ym,p.id,d,s):null;if((!p.only||p.only===o)&&!(d===1&&last&&R.minRest&&rest(last,s)<R.minRest)&&!(w8!==null&&w8<R.minRest))P.allow[c]|=1<<P.codes.indexOf(o)}
   if(!P.allow[c])P.fix[c]=-1}});
 return P}
/* ผลของตัวจัดเวร → ช่องเวรในเดือน */
function apply(b,ym,P,X){const m=ensure(b,ym);P.ids.forEach((pid,i)=>{const o={};for(let d=1;d<=P.D;d++){const v=X[i*P.D+d-1];if(v>=0)o[d]=P.codes[v]}m.duty[pid]=o})}

/* ---------- เงิน ---------- */
/* ค่าที่เปลี่ยนตามเดือน เก็บเป็นรายการ [เดือนที่เริ่มใช้, ค่า] เรียงตามเดือน */
const valueAt=(a,ym)=>{const r=(a||[]).findLast(x=>x[0]<=ym);return r?r[1]:null};
/* แก้ค่าของเดือน ym: เดือนถัดไปที่ยังไม่ได้ใช้เปลี่ยนตาม · เดือนอื่นที่ใช้ค่าเดิมไปแล้ว (used) คงเดิม ทั้งก่อนและหลัง ใบเก่าพิมพ์ซ้ำได้ยอดเดิม */
function changeAt(b,ym,a,v,used){const i=a.findLastIndex(x=>x[0]<=ym),old=a[i][1];if(old===v)return;const K=usedIn(b,ym,a[i][0],(a[i+1]||[])[0],used),next=K.find(k=>k>ym);
 if(next)a.splice(i+1,0,[next,old]);if(K[0]<ym)a.splice(i+1,0,[ym,v]);else a[i][1]=v}
const rateOf=(b,ym,p,code)=>valueAt(p.rate[code],ym);
const setOf=(p,ym)=>valueAt(p.set,ym)||'';
const setSet=(b,ym,p,v)=>changeAt(b,ym,p.set,v,k=>hasDuty(b,k,p.id));
const setRate=(b,ym,p,code,v)=>changeAt(b,ym,p.rate[code]||(p.rate[code]=[['',null]]),v,k=>count(b,k,p.id)[code]);
/* ช่องที่เดือนนี้ยังว่างแต่เดือนอื่นใส่ไว้แล้ว: [คน, รหัสกะ ('' = ชุดเบิก), ค่า] เอาเดือนก่อนหน้าที่ใกล้สุดก่อน · กะที่เปลี่ยนวิธีจ่ายเงินแล้วไม่หยิบอัตราเก่ามา */
function gaps(b,ym){const o=[],near=a=>{const f=(a||[]).filter(x=>x[1]!==null&&x[1]!=='');return f.findLast(x=>x[0]<=ym)||f[0]};
 for(const p of team(b,ym)){const s0=!setOf(p,ym)&&near(p.set);if(s0)o.push([p,'',s0[1]]);
  for(const s of at(b,ym).shifts){if(s.pay==='none'||rateOf(b,ym,p,s.code)!==null)continue;const x=near(p.rate[s.code]),q=x&&shift(b,x[0],s.code);if(q&&q.pay===s.pay)o.push([p,s.code,x[1]])}}
 return o}
const fillGaps=(b,ym)=>{for(const[p,c,v]of gaps(b,ym))c?setRate(b,ym,p,c,v):setSet(b,ym,p,v)};
/* แถวเบิกเงินของชุด: 1 คนได้หลายแถวตามกะ · รายวันนับเป็นวัน รายชั่วโมงนับชั่วโมง */
/* ใบที่พิมพ์แล้วยังตรงกับตารางไหม: ตอนพิมพ์เก็บรอยของข้อมูลในใบ (month.printed กับ month.claimed = {ชุดหรือ all: รอย})
   stamped คืน '' ยังไม่พิมพ์ · 'ok' ครบและยังตรง · 'part' พิมพ์แล้วบางชุด · 'old' ข้อมูลเปลี่ยนหลังพิมพ์ */
function stamp(b,ym,kind,setId){const m=month(b,ym),r=team(b,ym).filter(p=>hasDuty(b,ym,p.id)&&(!setId||setOf(p,ym)===setId)).map(p=>[p.id,p.name,p.pos,Object.entries(m.duty[p.id]).sort((x,y)=>x[0]-y[0]).map(([d,c])=>kind==='claimed'?[d,c,rateOf(b,ym,p,c),shift(b,ym,c)]:[d,c])]),t=JSON.stringify(r);let x=5381;for(let i=0;i<t.length;i++)x=x*33^t.charCodeAt(i);return r.length+':'+x}
/* พิมพ์ใหม่แล้ว ทิ้งรอยของชุดที่ไม่เหลือใครมีเวร เพราะไม่มีใบให้พิมพ์แทน */
function mark(b,ym,kind,setId){const m=ensure(b,ym);if(!m[kind]||typeof m[kind]!=='object')m[kind]={};const M=m[kind];for(const k of Object.keys(M))if(k!=='all'&&stamp(b,ym,kind,k).startsWith('0:'))delete M[k];M[setId||'all']=stamp(b,ym,kind,setId)}
function stamped(b,ym,kind){const M=month(b,ym)[kind];if(!M||typeof M!=='object'||!Object.keys(M).length)return'';const same=k=>M[k]===stamp(b,ym,kind,k==='all'?'':k);if(M.all&&same('all'))return'ok';
 const S=[...new Set(team(b,ym).filter(p=>hasDuty(b,ym,p.id)).map(p=>setOf(p,ym)))];if(S.length&&S.every(s=>s&&M[s])&&Object.keys(M).every(k=>k==='all'||same(k)))return'ok';return Object.keys(M).every(same)?'part':'old'}
function pay(b,ym,setId){const rows=[],missing=[];
 for(const p of team(b,ym)){if(setId&&setOf(p,ym)!==setId)continue;const x=month(b,ym).duty[p.id]||{};
  for(const s of at(b,ym).shifts){if(s.pay==='none')continue;const days=Object.keys(x).filter(d=>x[d]===s.code&&+d<=daysIn(ym)).map(Number).sort((a,z)=>a-z);if(!days.length)continue;
   const rate=rateOf(b,ym,p,s.code),each=s.pay==='hour'?hours(s):1,qty=each*days.length;if(rate===null)missing.push(p.id);
   rows.push({pid:p.id,name:p.name,pos:p.pos,code:s.code,kind:s.pay,rate,each,days,qty,amount:rate===null?0:Math.round(rate*qty)})}}
 const per={};for(const r of rows)per[r.pid]=(per[r.pid]||0)+r.amount;
 return{rows,per,total:rows.reduce((n,r)=>n+r.amount,0),missing:[...new Set(missing)]}}

/* ---------- ตารางตั้งต้น ---------- */
let seq=0;const newId=()=>'p'+Date.now().toString(36)+(seq++).toString(36);
/* ชุดเบิกหรืออัตราที่ให้มาเป็นค่าเดียว = ใช้ตั้งแต่แรก */
const person=(x={})=>({id:newId(),name:'',pos:'',group:'',only:'',max:'',from:'',to:'',...x,set:Array.isArray(x.set)?x.set:[['',x.set||'']],rate:Object.fromEntries(Object.entries(x.rate||{}).map(([c,v])=>[c,Array.isArray(v)?v:[['',v]]]))});
function factory(t={}){return{kind:'factory',name:t.name||'โรงงาน',unit:t.unit||'งานผลิตยาสมุนไพร ศูนย์แพทย์แผนไทยพนา',
 groups:[{id:'lead',name:'หัวหน้าคุม'},{id:'prod',name:'ผลิต'}],sets:[{id:'staff',name:'เจ้าหน้าที่ประจำ'},{id:'daily',name:'ลูกจ้างรายวัน'}],
 setup:[{from:'',shifts:[{code:'ช',name:'วันหยุดเต็มวัน',start:'08:00',end:'16:00',pay:'day',auto:[6],hol:false,need:{lead:1,prod:6}},{code:'บ',name:'เย็น',start:'16:00',end:'20:00',pay:'hour',auto:[],hol:false,need:{lead:1,prod:4}}],
 rules:{maxRun:6,workweek:true,minRest:8,maxNight:2,sunVol:true}}],people:(t.people||[]).map((p,i)=>person({id:'t'+(i+1),...p})),months:{}}}
function pharmacy(){return{kind:'pharmacy',name:'เภสัช',unit:'กลุ่มงานเภสัชกรรมและคุ้มครองผู้บริโภค',
 groups:[{id:'ph',name:'เภสัชกร'}],sets:[{id:'staff',name:'เภสัชกร'}],
 setup:[{from:'',shifts:[{code:'ช',name:'เช้าวันหยุด',start:'08:00',end:'16:00',pay:'day',auto:[0,6],hol:true,need:{ph:2}},{code:'บ',name:'บ่าย',start:'16:00',end:'00:00',pay:'day',auto:[0,1,2,3,4,5,6],hol:true,need:{ph:1}},{code:'ด',name:'ดึก',start:'00:00',end:'08:00',pay:'day',auto:[0,1,2,3,4,5,6],hol:true,need:{ph:1}}],
 rules:{maxRun:0,workweek:false,minRest:8,maxNight:2,sunVol:false}}],people:[1,2,3,4,5,6,7].map(i=>person({id:'t'+i,name:'เภสัชกร '+i+' สมมติ',pos:'เภสัชกร',group:'ph',set:'staff'})),months:{}}}

return{MONTH,DAY,DAY2,HOLIDAYS,HOL_FROM,HOL_TO,HOL_GUESS,daysIn,dow,iso,addMonth,monthName,fiscal,fiscalBefore,month,ensure,at,edit,holiday,isOff,openOn,openDays,shift,need,duty,wish,pinned,span,hours,isNight,bare,fake,shorts,active,hasDuty,team,diff,pairs,nobody,swapPlan,swapApply,swapTrouble,orderOf,orderGaps,stamp,mark,stamped,count,total,carry,regular,works,check,BROKEN,blockedBy,why,problem,apply,rateOf,setRate,setOf,setSet,gaps,fillGaps,done,clash,pay,person,newId,factory,pharmacy}});
