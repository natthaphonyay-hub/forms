'use strict';
/* รายงานผลหลังอบรม: หน้าแรกเป็นบันทึกข้อความ (จบในหน้าเดียวเสมอ) หน้าต่อไปเป็นรายงานสรุปผลที่แนบ ยาวได้หลายหน้า
   หัวข้อรายงานเรียบเรียงจากแบบของหน่วยงานอื่น 2 แบบ ไม่ใช่แบบบังคับของ รพ.พนา */
const KEEP=['fullname','position','unit','office','noPrefix','selfKeep','head','headpos','headrole','dir','dir1','dir2'];
const KIND=[['เข้ารับการอบรม','การอบรม'],['เข้าร่วมประชุม','การประชุม'],['เข้าร่วมสัมมนา','การสัมมนา'],['ศึกษาดูงาน','การศึกษาดูงาน']];
const PART=[['s1','วัตถุประสงค์'],['s2','เนื้อหาและความรู้ที่ได้รับ'],['s3','ประโยชน์ต่อตนเอง'],['s4','ประโยชน์ต่อหน่วยงาน และการนำมาใช้'],['s5','การถ่ายทอดความรู้ให้ผู้เกี่ยวข้อง'],['s6','ข้อเสนอแนะ']];
const D='..............................',TOP=62,BOTTOM=800,LONG=22; /* LONG = ย่อหน้าเดียวยาวได้กี่บรรทัด */
const moreText=()=>(el('self').checked?'ผู้รายงานเป็นหัวหน้าเอง':val('head')||'ยังไม่ใส่ชื่อหัวหน้า')+' และ '+(val('dir')||'ยังไม่ใส่ชื่อผู้อำนวยการ');
const unitName=()=>{const u=val('unit');return !u||/^(กลุ่ม|งาน|ศูนย์|ฝ่าย|หน่วย|องค์กร)/.test(u)?u:'กลุ่มงาน'+u};
const now=new Date(),today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');el('date').value=today;
const claim=()=>document.querySelector('[name=claim]:checked').value==='1';
const bahtNum=s=>money(s).replace(/\.00$/,'');
const nDays=(a,b)=>a&&b&&a<=b?Math.round((utc(b)-utc(a))/864e5)+1:0;
function range(a,b){if(!a)return'';if(!b||a===b)return'ในวันที่ '+thai(a);const x=utc(a),y=utc(b),sy=x.getUTCFullYear()===y.getUTCFullYear(),sm=sy&&x.getUTCMonth()===y.getUTCMonth();
 return'ระหว่างวันที่ '+(sm?x.getUTCDate()+' - ':sy?x.getUTCDate()+' '+MONTHS[x.getUTCMonth()]+' ถึง ':thai(a)+' ถึง ')+thai(b)}
const where=()=>{if(el('online').checked)return'ผ่านระบบออนไลน์';const p=val('prov').replace(/^(จังหวัด|จ\.)\s*/,'');return'ณ '+(val('place')||D)+' '+(!p?'จังหวัด'+D:/^(กรุงเทพ|กทม)/.test(p)?'กรุงเทพมหานคร':'จังหวัด'+p)};
/* ประเภท + ชื่อเรื่อง: ชื่อที่ขึ้นต้นด้วย อบรม ประชุม สัมมนา อยู่แล้ว ไม่เขียนคำซ้ำ */
function did(){const k=+el('kind').value,t=val('topic')||D+D,m=t.match([/^(การ)?(ฝึก)?อบรม/,/^(การ)?ประชุม/,/^(การ)?สัมมนา/,/^(การ)?ศึกษาดูงาน/][k]);
 if(!m)return KIND[k][0]+(/^(เรื่อง|หลักสูตร|โครงการ|งาน|หัวข้อ)/.test(t)?t:(k?'เรื่อง':'หลักสูตร')+t);return k===3?t.replace(/^การ/,''):k?'เข้าร่วม'+t:'เข้ารับ'+(m[1]?'':'การ')+t}
/* แต่ละบรรทัดที่พิมพ์ = 1 ข้อ ตัดขีดและเลขข้อที่พิมพ์มาเอง เลขที่เป็นเนื้อความ เช่น 3 เดือน หรือ 2.5 ล้าน ไม่ตัด */
const items=id=>el(id).value.split(/\n+/).map(t=>t.trim().replace(/\s+/g,' ').replace(/^(?:[-–•*]\s*(?=[ก-๙A-Za-z])|[\d๐-๙]{1,2}[.)]\s*(?=[ก-๙A-Za-z]))/,'')).filter(Boolean);
/* นับบรรทัดด้วยตัวตัดบรรทัดเดียวกับที่วาดจริง */
const count=t=>{const keep=REC;REC=[];para(Array.isArray(t)?t:[t],0);const n=REC[0].n;REC=keep;return n};
let tall=false,long=new Set(),cur=1;

/* เรื่อง: ใส่ชื่อหลักสูตรด้วยเมื่อลงได้ใน 2 บรรทัด ยาวกว่านั้นใช้แบบสั้น ชื่อเต็มอยู่ในภาคเหตุ */
function subject(noun,c){const x=did().replace(/^เข้า(รับ|ร่วม)/,''),end=c?' และขออนุมัติเบิกค่าลงทะเบียน':'',t='รายงานผล'+(x.startsWith('การ')?'':'การ')+x+end;return val('topic')&&width(t)<=(MR-113.4)*1.9?t:'รายงานผล'+noun+end}
function memoPage(){
 const unit=unitName(),off=val('office')||unit,self=el('self').checked,role=val('headrole')||'หัวหน้า'+(unit||'กลุ่มงาน'+D),noun=KIND[+el('kind').value][1],c=claim(),s=satang('fee');
 let y=memoHead({office:off?off+' โรงพยาบาลพนา อำเภอพนา จังหวัดอำนาจเจริญ':'',no:val('noPrefix')?val('noPrefix')+'/'+val('no'):val('no'),date:thai(el('date').value),subject:subject(noun,c),subjectId:'topic'});
 const L0=val('let');
 y=para([...(L0?['ตามบันทึกข้อความที่ ',[L0],el('letD').value?' ลงวันที่ '+thai(el('letD').value):'',' อนุมัติให้ ']:['ตามที่ได้รับอนุมัติให้ ']),{t:(val('fullname')||D)+' '},'ตำแหน่ง',{t:(val('position')||D)+' '},'ปฏิบัติงานที่'+(unit||'กลุ่มงาน'+D),...(val('mates')?[' พร้อมด้วย ',{t:val('mates')}]:[]),' '+did()+' '+(range(el('from').value,el('to').value)||'ระหว่างวันที่ '+D)+(nDays(el('from').value,el('to').value)>1?' รวม '+nDays(el('from').value,el('to').value)+' วัน':'')+' '+where()+(val('org')?' จัดโดย'+val('org'):'')+' นั้น บัดนี้ '+noun+'ดังกล่าวเสร็จสิ้นแล้ว'].filter(Boolean),y)+1.8;
 /* 3 ภาค: เหตุ (ย่อหน้าบน) เนื้อหา สรุป · ภาคเนื้อหาที่ขอ 2 เรื่องรวมย่อหน้าเดียว ยาวเกิน 4 บรรทัดจึงแยกเป็นข้อ */
 const rep='รายงานผล'+noun+' รายละเอียดปรากฏตามรายงานสรุปผลที่แนบมาพร้อมนี้',ask='ขออนุมัติเบิกค่าลงทะเบียน';
 const pay=['ที่ได้จ่ายไปก่อนแล้ว เป็นเงิน ',[(s?bahtNum(s):D)+' บาท'],s?' ('+baht(s)+')':'',' จาก'+(val('fund')||D)+' ตามใบเสร็จรับเงิน',...(val('rcpt')?['เลขที่ ',[val('rcpt')]]:[]),el('rcptD').value?' ลงวันที่ '+thai(el('rcptD').value):'',' ที่แนบมาพร้อมนี้'].filter(Boolean);
 const one=['ในการนี้ ขอ'+rep,...(c?[' และ'+ask+pay[0],...pay.slice(1)]:[])];
 if(!c||count(one)<=4)y=para(one,y)+1.8;
 else{y=para(['ในการนี้ ขอรายงานผล'+noun+' และ'+ask+' ดังนี้'],y);y=para(['1. '+rep],y);y=para(['2. '+ask+pay[0],...pay.slice(1)],y)+1.8}
 y=para([c?'จึงเรียนมาเพื่อโปรดทราบ และพิจารณาอนุมัติ':'จึงเรียนมาเพื่อโปรดทราบ'],y)+LH;
 const name=id=>'( '+(val(id)||D)+' )',ok=c?'(   ) อนุมัติ      (   ) ไม่อนุมัติ':'ทราบ',pass=c?'จึงเรียนมาเพื่อโปรดพิจารณา':'จึงเรียนมาเพื่อโปรดทราบ',dirs=[['dir',name('dir')],['dir1',val('dir1')],['dir2',val('dir2')]],heads=[['head',name('head')],['headpos',val('headpos')||D],['headrole',role]];
 y=signer([['fullname',name('fullname')],['position',val('position')||D],...(self?[['headrole',role]]:[])],425.2,y,226);
 if(self){y+=LH;ink(ok,368.5,y,{a:'center'});y=signer(dirs,368.5,y+LH*3,330)}
 else if(y+LH*12<=800){ink(pass,MT,y);y=signer(heads,208.7,y+LH*3,246)+LH;ink(ok,368.5,y,{a:'center'});y=signer(dirs,368.5,y+LH*3,330)}
 else{y+=LH*.5;ink(pass,198,y,{a:'center'});ink(ok,430,y,{a:'center'});signer(heads,198,y+LH*3,222);y=signer(dirs,430,y+LH*3,216)}
 tall=y-LH>806}

/* แบ่งรายงานเป็นหน้า: หัวข้อไม่อยู่ท้ายหน้าลำพัง ลายเซ็นไม่ขึ้นหน้าใหม่ลำพัง */
function layout(){
 long=new Set();const all=[];let n=0;
 for(const[id,h]of PART){const a=items(id);if(!a.length&&!['s1','s2','s4'].includes(id))continue;n++;
  (a.length?a:[D+D+D]).forEach((t,i)=>{const s=a.length>1?n+'.'+(i+1)+' '+t:t,k=count(s);if(k>LONG)long.add(id);all.push({head:i?'':n+'. '+h,t:s,n:k})})}
 const H=b=>(b.head?LH+4:0)+LH*b.n,SIGN=LH*6,pages=[[]];let y=TOP+headH();
 all.forEach((b,i)=>{const need=H(b)+(i===all.length-1?SIGN:0);if(y+need>BOTTOM&&pages.at(-1).length){pages.push([]);y=TOP+LH*1.5}pages.at(-1).push(b);y+=H(b)});
 return pages}
const facts=()=>{const n=nDays(el('from').value,el('to').value),r=range(el('from').value,el('to').value).replace(/^(ระหว่างวันที่|ในวันที่) /,'');
 return[['topic','เรื่อง',val('topic')||D],['from','วันที่',(r||D)+(n>1&&n<=31?' รวม '+n+' วัน':'')],['place','สถานที่',where().replace(/^(ณ |ผ่าน)/,'')],['org','ผู้จัด',val('org')||D],['fullname','ผู้รายงาน',(val('fullname')||D)+' ตำแหน่ง'+(val('position')||D)]].map(([id,k,t])=>({k,w:wrap(id,t,MR-MT,MR-MT)}))};
const headH=()=>LH*1.6+facts().reduce((a,f)=>a+LH*f.w.lines.length,0)+LH*.6;
function reportPage(p,pages){
 let y=TOP;
 if(p)ink('- '+(p+1)+' -',(ML+MR)/2,y-8,{a:'center'});
 else{ink('รายงานสรุปผล'+KIND[+el('kind').value][1],(ML+MR)/2,y,{a:'center',z:18,b:1});y+=LH*1.6;
  for(const f of facts()){ink(f.k,ML,y,{b:1});f.w.lines.forEach(t=>{ink(t.trimEnd(),MT,y,{z:f.w.z});y+=LH})}}
 y=p?TOP+LH*1.5:y+LH*.6;
 for(const b of pages[p]){if(b.head){y+=4;ink(b.head,ML,y,{b:1});y+=LH}y=para([b.t],y)}
 if(p===pages.length-1){y+=LH*3;signer([['fullname','( '+(val('fullname')||D)+' )'],['position',val('position')||D],['','ผู้รายงาน']],425.2,y,226)}}
const PAGES=()=>1+layout().length;
function draw(full,page=cur){sheet(full);if(page===1)return memoPage();const pages=layout(),bad=[...overflow];reportPage(Math.min(page-2,pages.length-1),pages);bad.forEach(x=>overflow.add(x))}

const NEED={fullname:'กรอกชื่อผู้รายงาน',position:'กรอกตำแหน่ง',unit:'กรอกกลุ่มงานหรือหน่วยงาน',org:'กรอกผู้จัดงาน',topic:'กรอกชื่อหลักสูตรหรือเรื่อง',place:'กรอกสถานที่',prov:'กรอกจังหวัด',from:'เลือกวันแรก',to:'เลือกวันสุดท้าย',s1:'กรอกวัตถุประสงค์',s2:'กรอกเนื้อหาหรือความรู้ที่ได้',s4:'กรอกว่าจะนำมาใช้อย่างไร'};
const ALL=['fullname','position','unit','mates','kind','org','topic','place','prov','from','to','let','letD','fee','rcpt','rcptD','fund','s1','s2','s3','s4','s5','s6','noPrefix','no','date','office','head','headpos','headrole','dir','dir1','dir2'];
function check(){
 clearTimeout(timer);const e={},v=k=>el(k).value,over=new Set();
 for(let p=1,n=PAGES();p<=n;p++){draw(false,p);overflow.forEach(x=>over.add(x))}const T=tall;draw();
 for(const i in NEED)if(!val(i)&&!(el('online').checked&&(i==='place'||i==='prov')))e[i]=NEED[i];
 for(const k of['from','to','letD','rcptD','date'])if(v(k)&&(v(k)<'2020'||v(k)>'2100'))e[k]='ปีไม่ถูกต้อง โปรดเลือกวันใหม่';
 if(!e.from&&!e.to&&v('to')<v('from'))e.to='วันสุดท้ายอยู่ก่อนวันแรก';
 if(claim()){const s=satang('fee');if(!val('fee'))e.fee='กรอกจำนวนเงินตามใบเสร็จ';else if(!s)e.fee='พิมพ์เป็นตัวเลข เช่น 3,500';if(!val('fund'))e.fund='กรอกแหล่งเงิน'}
 over.forEach(i=>{if(i&&!e[i])e[i]='ข้อความยาวเกินช่องในใบ โปรดย่อให้สั้นลง'});
 long.forEach(i=>{if(!e[i])e[i]='มีข้อที่ยาวมาก โปรดขึ้นบรรทัดใหม่แบ่งเป็นหลายข้อ'});
 if(T&&!e.topic)e.topic='ข้อความในบันทึกยาวเกิน 1 หน้า โปรดย่อชื่อเรื่องหรือรายชื่อผู้ร่วม';
 return report(e,ALL)}
function warn(){const w=[],v=k=>el(k).value;
 if(v('to')>today&&v('to')<'2100')w.push('วันสุดท้ายยังมาไม่ถึง ใบนี้ใช้หลังอบรมเสร็จ โปรดตรวจวันที่');
 else if(v('date')&&v('to')>='2020'&&v('date')<v('to'))w.push('วันที่ในบันทึกอยู่ก่อนวันอบรมเสร็จ โปรดตรวจวันที่');
 if(v('letD')>='2020'&&v('from')>='2020'&&v('letD')>v('from'))w.push('บันทึกที่อนุมัติลงวันที่หลังวันอบรมวันแรก โปรดตรวจวันที่');
 for(const id of['warn','warn2']){const x=el(id);x.hidden=!w.length;x.replaceChildren(...w.map(t=>{const p=document.createElement('p');p.textContent=t;return p}))}}
function flip(){const n=PAGES();if(cur>n)cur=n;el('flipT').textContent=(cur===1?'บันทึกข้อความ':'รายงานสรุปผล')+' หน้า '+cur+' จาก '+n;el('prev').disabled=cur<2;el('next').disabled=cur>=n}
function sync(){const v=k=>el(k).value;for(const k of['from','to','letD','rcptD','date'])el(k+'T').textContent=v(k)?thai(v(k)):'';
 const s=satang('fee');el('feeT').textContent=s?baht(s):'';el('claimF').hidden=!claim();el('whereF').hidden=el('online').checked;el('headF').hidden=el('self').checked;
 el('attach').textContent='พิมพ์แล้วเซ็นทั้งบันทึกและรายงาน แนบ'+(claim()?'ใบเสร็จตัวจริง ':'')+'สำเนาบันทึกที่อนุมัติให้ไป และใบประกาศ (ถ้ามี)';flip()}
let followTo='';
form.addEventListener('input',e=>{const id=e.target.name==='claim'?'claim':e.target.id;
 if((id==='no'||id==='noPrefix')&&el(id).value.includes('/')){const[a,...b]=el(id).value.split('/');if(a.trim())el('noPrefix').value=a.trim();const r=b.join('').trim();if(r||id==='no')el('no').value=r}
 if(id==='self'){el('selfKeep').value=el('self').checked?'1':'';moreNow()}
 if(id==='from'&&el('from').value>='2020'&&(!el('to').value||el('to').value===followTo)){el('to').value=followTo=el('from').value;if(el('to-err'))setErr('to')}
 if(id==='online'||id==='claim')for(const k of['place','prov','fee','fund'])if(el(k+'-err'))setErr(k);
 if(id!=='keep')dirty=true;el('msg').textContent='';if(ALL.includes(id)&&el(id+'-err'))setErr(id);
 /* พิมพ์ส่วนไหน ใบทางซ้ายพลิกไปหน้านั้น */
 if(/^s\d$/.test(id)){const L=layout(),k=PART.findIndex(p=>p[0]===id),h=PART[k][1],i=L.findIndex(p=>p.some(b=>b.head.endsWith(h)));cur=i<0?2:i+2}else if(!['keep','topic','org','place','prov','from','to','online','kind','fullname','position'].includes(id))cur=1;
 sync();warn();if(id==='keep')remember();redraw()});
el('prev').addEventListener('click',()=>{cur--;flip();draw()});el('next').addEventListener('click',()=>{cur++;flip();draw()});
const pdfName=()=>'รายงานผลหลังอบรม_'+val('fullname')+'_'+thai(el('to').value);
/* เติมจากแผนไปราชการ (../plan-fill.js) ไม่เลือกเบิกค่าลงทะเบียนให้ เพราะแบบ 8708 เติมจากแผนเดียวกันแล้ว */
function fromPlan(p,r,put){put('topic',p.topic);put('place',p.place);put('prov',p.prov);put('from',p.from);put('to',p.to);
 if(p.fee)document.querySelector('[name=claim][value="0"]').checked=true;return p.fee?'ตั้งค่าลงทะเบียนเป็น ไม่ขอเบิก ไว้ เพราะแผนนี้มีค่าลงทะเบียนอยู่ในใบเบิก 8708 แล้ว':''}
boot();el('self').checked=el('selfKeep').value==='1';moreNow();sync();document.fonts.ready.then(()=>{flip();draw()});
el('reset').addEventListener('click',()=>{el('self').checked=false;sync();redraw()});
