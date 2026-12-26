/* ขั้น 1 ถึง 6 ของเดือน: บอกว่าอยู่ขั้นไหน เห็นเฉพาะเครื่องมือของขั้นนั้น และมีปุ่มเดียวที่ต้องกดต่ออยู่ล่างจอ (พี่เลือกแบบ 1 เมื่อ 2026-12-26)
   ไฟล์นี้ไม่เก็บข้อมูลเวรเอง อ่านสภาพของเดือนจาก App แล้วเรียกคำสั่งเดิมของ app.js กับ docs.js · จะซ่อนอะไรในขั้นไหนอยู่ที่ roster.css (body[data-at]) */
(function(){
'use strict';
const q=s=>document.querySelector(s),click=s=>q(s).click(),fac=()=>App.book().kind==='factory';
const set=(box,html)=>{if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html}};
/* v = หน้าของ app.js · b = เครื่องมือที่เลือกไว้ให้ ('=' คือใส่เวร) · doc = ใบที่เลือกไว้ให้ [โรงงาน, เภสัช] */
const STEP={
 people:{v:'people',t:'คน',h:'ใส่ชื่อคน',d:'พิมพ์ชื่อจริงทับชื่อสมมติ ใส่อัตราเงินต่อวัน ทำครั้งเดียว',ok:s=>!s.fake&&!s.blank,s:s=>s.fake?'ชื่อสมมติ '+s.fake:s.blank?'ชื่อว่าง '+s.blank:'ครบ'},
 leave:{v:'roster',t:'วันลา',h:'ใส่วันลาและวันขอหยุด',d:'แตะช่องของคนที่ลา ถ้าไม่มีใครลา ข้ามขั้นนี้ได้',ok:s=>s.any,s:s=>s.wish?'ใส่แล้ว '+s.wish:s.any?'ไม่มีใครลา':'ยังไม่ใส่',b:'leave',can:['leave','off','can','none']},
 solve:{v:'roster',t:'จัดเวร',h:'จัดเวรและตรวจ',d:'โปรแกรมเลือกคนให้ อยากเปลี่ยนตรงไหน แตะช่องนั้น',ok:s=>s.any&&!s.short&&!s.bad&&!s.none,s:s=>!s.any?'ยังไม่จัด':s.short||s.bad||s.none?'ต้องแก้':'ครบ',b:'=',can:['=','pin','none']},
 send:{v:'docs',doc:['pre','roster'],t:'ส่งทีม',h:'ส่งตารางและออกคำสั่ง',d:'ทำให้ครบก่อนเริ่มเดือน',ok:s=>s.sent&&s.issued&&!s.diff,s:s=>!s.sent?'ยังไม่ส่ง':s.diff?'มีที่เปลี่ยน':s.issued?'ครบ':'รอคำสั่ง'},
 during:{v:'roster',t:'แก้เวร',h:'มีคนลา หรือสลับเวร',d:'เลือก ลา หรือ สลับเวร แล้วแตะช่อง',ok:s=>s.past,s:s=>s.diff&&s.sent?'มีที่เปลี่ยน':'เมื่อมีคนขอ',b:'swap',can:['=','leave','none','swap']},
 claim:{v:'docs',doc:['post','sign'],t:'เบิกเงิน',h:'เบิกเงินสิ้นเดือน',d:'แก้ตารางให้ตรงกับที่มาจริงก่อน แล้วพิมพ์ทั้งชุด',ok:s=>s.claimed==='ok'&&!s.none,s:s=>s.past&&s.none?'ชื่อไม่ครบ':s.claimed?({ok:'พิมพ์แล้ว',part:'พิมพ์บางชุด',old:'ต้องพิมพ์ใหม่'})[s.claimed]:s.any&&s.left?'อีก '+s.left+' วัน':s.past?'ทำได้แล้ว':'สิ้นเดือน'}};
const KEY=Object.keys(STEP),RULES={v:'rules'},of=k=>STEP[k]||RULES;
let at='',from='',busy=false,run=()=>{};
/* ใบที่เลือกค้างไว้ของแต่ละขั้น กลับมาขั้นเดิมยังเป็นใบเดิม */
const picked={};

/* ---------- สภาพของเดือนที่เปิดอยู่ ---------- */
function look(){const b=App.book(),ym=App.ym,m=Core.month(b,ym),I=Core.check(b,ym),on=Core.team(b,ym).filter(p=>Core.hasDuty(b,ym,p.id)),any=on.length>0,t=App.today();
 const left=new Set(Object.values(m.duty||{}).flatMap(x=>Object.keys(x)).filter(d=>Core.iso(ym,d)>=t)).size;
 /* ออกคำสั่งพร้อมกันทุกคน หรือแยกทีละชุดเบิกจนครบทุกคน ก็นับว่าออกแล้ว · เวรเภสัชไม่มีคำสั่งในโปรแกรมนี้ */
 const issued=!fac()||!!Core.orderOf(b,ym,'')||any&&on.every(p=>{const s=Core.setOf(p,ym);return s&&Core.orderOf(b,ym,s)});
 const O=Core.openDays(b,ym),signs=at==='send'||at==='claim'?Docs.fakeSigners().length:0,fake=b.people.filter(p=>Core.fake(p.name)).length;
 return{any,issued,gone:!any&&O.length>0&&O.every(d=>Core.iso(ym,d)<t),signs:fake<b.people.length?signs:0,miss:any?Core.pay(b,ym,'').missing.length:0,blank:b.people.filter(p=>!p.name).length,err:!!q('#people [aria-invalid=true]'),left,past:any&&!left,open:O.length,fake,wish:Object.values(m.wish||{}).reduce((n,x)=>n+Object.keys(x).length,0),none:any?new Set(Core.nobody(b,ym,t).map(x=>x.d)).size:0,lack:App.lacks(),short:I.some(x=>x.k==='short'&&Core.iso(ym,x.d)>=t),bad:I.some(x=>Core.BROKEN.includes(x.k)),sent:!!(m.ref||{}).sent,printed:Core.stamped(b,ym,'printed'),claimed:Core.stamped(b,ym,'claimed'),fill:!q('#fill').hidden,diff:any&&App.changed()>0,old:App.old(),warn:!q('#docWarn').hidden}}
/* ขั้นที่ควรทำตอนนี้ ใช้ตอนเปิดโปรแกรมและตอนเปลี่ยนตาราง */
const seen=()=>{try{return sessionStorage.seen}catch(e){return 1}};
const due=s=>s.gone?'solve':!s.any?(s.fake&&!seen()?'people':'leave'):s.past?s.none?'solve':'claim':s.short||s.bad?(s.sent?'during':'solve'):!s.sent||!s.issued?'send':'during';

/* ---------- เปลี่ยนขั้น ---------- */
/* land = app.js บอกว่ากำลังจะเปิดหน้านี้ ถ้าขั้นที่อยู่ไม่ใช่หน้านั้น เลือกขั้นที่ตรง */
function land(v){if(at&&of(at).v===v)return;const s=look();enter(v==='rules'?'rules':v==='people'?'people':v==='docs'?(s.past?'claim':'send'):!s.any?'leave':s.sent?'during':'solve')}
function enter(k){if(k===at)return;const d=q('[name=doc]:checked');if(at&&of(at).doc&&d)picked[at]=d.value;if(k==='rules')from=at;at=k;document.body.dataset.at=k;if(k==='people')try{sessionStorage.seen=1}catch(e){}
 const T=of(k);if(T.b)App.brush(T.b);if(T.doc){const w=picked[k];q('[name=doc][value='+(w&&(fac()||['roster','sign','pay'].includes(w))?w:T.doc[fac()?0:1])+']').checked=true}}
function go(k,move=true){enter(k);App.go(of(k).v);show();if(!move)return;const h=q('#taskH');h.focus({preventScroll:true});scrollTo(0,q('.topbar').getBoundingClientRect().top+scrollY-8)}
const start=()=>{at='';go(due(look()),false);scrollTo(0,0)};

/* ---------- ปุ่มเดียวที่ต้องกดต่อ: [คำบนปุ่ม (ว่าง = ไม่มีอะไรต้องกด), เหตุ, ทำอะไร] ---------- */
const to=k=>()=>go(k),fill=()=>click('#fill'),news=()=>App.share(true),keep=why=>['บันทึกไฟล์สำรอง',why+(App.state().backup?' สำรองล่าสุดเกิน 30 วันแล้ว':' ยังไม่เคยสำรองข้อมูล'),()=>App.backup()];
const FIRST=s=>s.gone?['ไปใส่คนที่มาจริง','เดือนนี้ผ่านแล้ว ยังไม่มีเวรในตาราง',to('solve')]:['ไปจัดเวรก่อน','เดือนนี้ยังไม่ได้จัด',to('solve')],pdf=()=>click('#pdf');
/* ใส่ชื่อจริงแล้วแต่ผู้ลงนามยังเป็นชื่อสมมติ ต้องแก้ก่อนพิมพ์ · ยังเป็นชื่อสมมติทุกคน = แค่ลองเล่น ไม่ขวาง */
const SIGN=['ใส่ชื่อผู้ลงนาม','ผู้ลงนามยังเป็นชื่อสมมติ ใส่ก่อนพิมพ์',()=>{q('#more').open=true;const i=q('#'+Docs.fakeSigners()[0]);i.scrollIntoView({block:'center'});i.focus({preventScroll:true});i.select()}];
const first=x=>{const i=q(x);i.scrollIntoView({block:'center'});i.focus({preventScroll:true})};
const NEXT={
 rules:s=>['กลับไปทำต่อ','ตั้งครั้งเดียว ใช้ได้ทุกเดือน',to(from||due(s))],
 people:s=>s.err?['ไปช่องที่ต้องแก้','มีช่องที่กรอกไม่ถูก โปรแกรมยังใช้ค่าเดิมอยู่',()=>first('#people [aria-invalid=true]')]:s.blank?['ไปช่องที่ยังไม่มีชื่อ','มีคนที่ยังไม่ได้ใส่ชื่อ จะไม่ถูกจัดเวร',()=>first('#people [data-k=name].todo')]
  :s.past&&s.miss?['ไปช่องอัตราเงิน','ยังไม่มีอัตราเงิน '+s.miss+' คน ใบเบิกจะเว้นยอดเงินไว้',()=>first([...document.querySelectorAll('#people [data-rate]')].some(i=>!i.value)?'#people [data-rate][value=""]':'#people [data-rate]')]:s.past?['ต่อไป เบิกเงิน','เดือนนี้เวรครบแล้ว',to('claim')]:['ต่อไป ใส่วันลา',s.fake?'ยังเป็นชื่อสมมติ '+s.fake+' คน ลองจัดก่อนได้':'ชื่อครบแล้ว'+(s.lack.set||s.lack.rate?' เหลือ'+[s.lack.set?'ชุดเบิก '+s.lack.set+' คน':'',s.lack.rate?'อัตราเงิน '+s.lack.rate+' คน':''].filter(Boolean).join(' ')+' ใส่ก่อนเบิกเงินก็ได้':''),to('leave')],
 leave:s=>s.gone?FIRST(s):!s.open?['เลือกวันที่เปิดเวร','เดือนนี้ยังไม่มีวันเปิดเวร',()=>{q('#calBox').open=true;q('#calBox').scrollIntoView({block:'center'});q('#cal .day').focus({preventScroll:true})}]
  :!s.any?['จัดเวรให้',s.wish?'ใส่วันลาแล้ว '+s.wish+' ช่อง':'ไม่มีใครลาก็กดได้เลย',()=>{go('solve');click('#solve')}]
  :s.fill?['เติมเฉพาะที่ขาด','คนยังไม่ครบ มีคนว่างให้เติม',()=>{go(s.sent?'during':'solve');fill()}]:s.short||s.bad?['ไปดูเรื่องที่ค้าง',s.short?'ยังมีวันที่คนไม่ครบ':'มีเวรที่ผิดกติกา',to(s.sent?'during':'solve')]:['ต่อไป ดูตารางเวร','จัดเวรแล้ว',to(s.sent?'during':'solve')],
 solve:s=>s.gone?['','เดือนนี้ผ่านแล้ว เลือก เวร แล้วแตะช่องของคนที่มาจริง']:s.past?s.none?['','ยังไม่มีชื่อคนที่มา '+s.none+' วัน แตะช่องของคนที่มา หรือกดว่าวันนั้นไม่ได้เปิดเวร']:['ต่อไป เบิกเงิน','เดือนนี้ผ่านแล้ว ตรวจให้ตรงกับที่มาจริงก่อน',to('claim')]:!s.any?s.open?['จัดเวรให้','เดือนนี้ยังไม่ได้จัด',()=>click('#solve')]:['ไปเลือกวันที่เปิดเวร','เดือนนี้ยังไม่มีวันเปิดเวร',to('leave')]
  :s.fill?['เติมเฉพาะที่ขาด','คนยังไม่ครบ มีคนว่างให้เติม',fill]:['ต่อไป ส่งตารางให้ทีม',s.short||s.bad?'ยังมีเรื่องค้าง ดูรายการเหนือตาราง':'คนครบทุกวัน',to('send')],
 send:s=>!s.any?FIRST(s):s.past?['ต่อไป เบิกเงิน','เดือนนี้ผ่านแล้ว',to('claim')]:!s.sent?['คัดลอกลงไลน์',s.short||s.bad?'ตารางยังมีเรื่องค้าง ดูแถบเตือนก่อนส่ง':'ส่งตารางให้ทีมก่อน',()=>App.share()]:s.diff?['คัดลอกเฉพาะที่เปลี่ยน','ตารางเปลี่ยนหลังส่งทีมแล้ว',news]
  :!s.issued?s.signs?SIGN:s.printed==='old'?['บันทึก PDF ใหม่','ตารางเปลี่ยนหลังพิมพ์ พิมพ์ไปเซ็นใหม่',sign]:s.printed?['ออกคำสั่งแล้ว','ผู้อำนวยการเซ็นแล้วค่อยกด',issue]:['บันทึก PDF','พิมพ์ขออนุมัติและคำสั่งไปเซ็น',sign]:s.left?['ไปขั้นแก้เวร','ส่งครบแล้ว มีคนลาหรือสลับค่อยมาแก้',to('during')]:FIRST(s),
 during:s=>!s.any?FIRST(s):s.fill?['เติมเฉพาะที่ขาด','คนไม่ครบ โปรแกรมหาคนแทนให้',fill]:s.diff&&s.sent?['คัดลอกเฉพาะที่เปลี่ยน',s.short?'ยังมีวันที่คนไม่ครบ ดูรายการเหนือตารางก่อนส่ง':'ส่งให้ทีมรู้ว่าใครเปลี่ยน',news]
  :s.short&&s.left?['','ยังมีวันที่คนไม่ครบ ดูรายการเหนือตาราง']:!s.left?['ต่อไป เบิกเงิน','เวรครบแล้ว แก้ให้ตรงกับที่มาจริงก่อน',to('claim')]:!s.sent||!s.issued?['กลับไปขั้นส่งทีม',s.sent?'ยังไม่ได้กดว่าออกคำสั่งแล้ว':'ยังไม่ได้ส่งตารางให้ทีม',to('send')]
  :s.old?keep('เหลือเวรอีก '+s.left+' วัน'):['','ไม่มีอะไรต้องทำตอนนี้ เหลือเวรอีก '+s.left+' วัน'],
 claim:s=>!s.any?FIRST(s):s.left?['กลับไปแก้เวร','ยังเหลือเวรอีก '+s.left+' วัน ยังพิมพ์ไปเซ็นไม่ได้',to('during')]:s.none?['ไปใส่คนที่มาจริง','ยังไม่มีชื่อคนที่มา '+s.none+' วัน คนที่มาจะไม่ได้เงิน',to('solve')]:s.miss?['ไปใส่อัตราเงิน','ยังไม่มีอัตราเงิน '+s.miss+' คน ใบจะเว้นยอดเงินไว้',to('people')]:s.signs?SIGN:s.claimed==='old'?['บันทึก PDF ใหม่','ตารางหรืออัตราเงินเปลี่ยนหลังพิมพ์',pdf]:s.claimed==='part'?['บันทึก PDF','พิมพ์แล้วบางชุด เลือกชุดที่เหลือที่ ของใคร',pdf]:!s.claimed?['บันทึก PDF',s.warn?'อ่านแถบเตือนก่อนพิมพ์':'พิมพ์แล้วเซ็น ส่งการเงิน',pdf]:s.old?keep('พิมพ์ใบเบิกแล้ว'):['ไปจัดเวรเดือนถัดไป','เดือนนี้ครบแล้ว',()=>{click('#nextM');start()}]};
/* ปุ่มออกคำสั่งอยู่กับใบขออนุมัติ เลือกใบอื่นอยู่ให้กลับมาใบนั้นก่อน จะได้เห็นใบที่กำลังล็อก */
function ask(){if(['ask','pre'].includes(q('[name=doc]:checked').value))return;click('[name=doc][value=pre]')}
function issue(){ask();click('#issueB')}
function sign(){if(fac())ask();pdf()}

/* ---------- วาด ---------- */
q('.topbar').insertAdjacentHTML('afterend','<nav aria-label="ขั้นตอนของเดือนนี้"><ol id="steps"></ol></nav><div id="task"><h2 id="taskH" tabindex="-1"></h2><p id="taskD"></p></div>');
q('#form').insertAdjacentHTML('afterbegin','<ul id="sendbox" hidden></ul>');
document.body.insertAdjacentHTML('beforeend','<div id="nextbar" role="region" aria-label="ปุ่มถัดไป"><div><p id="nextT" role="status"></p><button type="button" id="go"></button></div></div>');
function show(){if(!at)return;const s=look(),T=STEP[at],n=NEXT[at](s),work=busy;document.body.classList.toggle('has',s.any);
 q('#taskH').textContent=T?(KEY.indexOf(at)+1)+'. '+T.h:'ตั้งค่า';q('#taskD').textContent=T?T.d:'กะ จำนวนคน กติกา ตารางของงานอื่น และไฟล์สำรอง';
 set(q('#steps'),KEY.map((k,i)=>{const ok=STEP[k].ok(s);return'<li'+(ok?' class="ok"':'')+'><button type="button" data-step="'+k+'"'+(k===at?' aria-current="step"':'')+'><i>'+(ok&&k!==at?'✓':i+1)+'</i>'+STEP[k].t+'<small>'+STEP[k].s(s)+'</small></button></li>'}).join(''));
 q('#gear').setAttribute('aria-current',at==='rules'?'page':'false');
 const L=q('#sendbox'),row=(ok,t,d,b,k)=>'<li'+(ok?' class="ok"':'')+'><div><b>'+(ok?'✓ ':'')+t+'</b> <span>'+d+'</span></div>'+(b?'<button type="button" class="small" data-do="'+k+'">'+b+'</button>':'')+'</li>';L.hidden=at!=='send'||!s.any;
 if(!L.hidden)set(L,row(s.sent&&!s.diff,'ส่งตารางให้ทีม',!s.sent?'คัดลอกแล้ววางในไลน์':s.diff?'ตารางเปลี่ยนหลังส่งแล้ว':'คัดลอกหรือพิมพ์ไปแล้ว','คัดลอกลงไลน์','line')
  +(fac()?row(s.issued||!!s.printed&&s.printed!=='old','พิมพ์ไปเซ็น',!s.issued&&s.printed==='old'?'ตารางเปลี่ยนหลังพิมพ์ ต้องพิมพ์ใหม่':'ตารางเวร ขออนุมัติ และคำสั่ง','บันทึก PDF','pdf')+row(s.issued,'ผู้อำนวยการเซ็นแล้ว',(x=>x.startsWith('ออกคำสั่งแล้ว')?x.replace(/[&<>]/g,''):'รายชื่อในคำสั่งจะไม่เปลี่ยนตามตาราง')(q('#issueT').textContent),q('#issueB').textContent,'issue'):row(false,'พิมพ์ตารางเวร','ไว้ติดประกาศ','บันทึก PDF','pdf')));
 q('#nextT').textContent!==n[1]&&(q('#nextT').textContent=n[1]);const g=q('#go');g.hidden=!n[0];g.textContent=work?'กำลังจัด':n[0];g.setAttribute('aria-disabled',work);run=n[2]||(()=>{});document.body.classList.toggle('bk',n[0]==='บันทึกไฟล์สำรอง');
 if(location.hash!=='#'+at)try{history.replaceState(null,'','#'+at)}catch(e){}}
/* กดครั้งเดียวข้อมูลเปลี่ยนหลายที่ รอให้เปลี่ยนครบแล้ววาดทีเดียว */
let queued=false;const poke=()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;show()})};

q('#go').addEventListener('click',()=>{if(!busy)run()});
q('#steps').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.step)});
q('#gear').addEventListener('click',()=>go(at==='rules'?from||due(look()):'rules'));
q('#sendbox').addEventListener('click',e=>{const b=e.target.closest('button');if(b)({line:()=>App.share(),pdf:sign,issue})[b.dataset.do]()});
/* ข้อความใต้ปุ่ม PDF อยู่ท้ายหน้า กดจากแถบล่างแล้วอาจไม่เห็น จึงขึ้นล่างจอด้วย */
new MutationObserver(()=>{const m=q('#msg'),t=m.textContent.trim(),r=m.getBoundingClientRect();if(t&&(r.top<0||r.bottom>innerHeight-q('#nextbar').offsetHeight))App.tell(t)}).observe(q('#msg'),{childList:true,characterData:true,subtree:true});
new ResizeObserver(()=>document.documentElement.style.setProperty('--nb',q('#nextbar').offsetHeight+'px')).observe(q('#nextbar'));
/* ลิงก์จากคู่มือและลิงก์เดิม: #people #leave #solve #send #during #claim #rules · #roster กับ #docs เลือกขั้นให้ */
function hash(){const k=location.hash.slice(1);if(STEP[k]||k==='rules'){if(k!==at)go(k,false);return true}if(k==='roster'||k==='docs'){at='';App.go(k);show();return true}return false}
addEventListener('hashchange',hash);
/* ช่องที่กรอกผิดไม่ถูกบันทึก จึงไม่มีใครเรียก poke ให้ */
document.addEventListener('change',poke);
window.Steps={go,land,start,poke,can:v=>{const c=of(at).can;return!c||c.includes(v[0]==='='?'=':v)},get at(){return at},busy:x=>{busy=x;show()}};
if(!hash())start();
})();
