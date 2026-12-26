'use strict';
/* เอกสารโอที 5 อย่างจากตารางเวร วาดลงใบ A4 แล้วออกเป็น PDF หรือ Word ด้วยชุดเดียวกับเว็บกรอกเอกสาร (lib/)
   ถ้อยคำและช่องตามแบบราชการที่ใช้อยู่ · ผู้ลงนามและเลขหนังสือแก้ได้ในหน้าจอ */
const BK=()=>App.book(),YM=()=>App.ym,FIELD=['askNo','askDate','orderNo','orderDate','claimNo','claimDate'],SIGN=['sup','supPos','rev','revPos','payer','payerPos','dir','dir1','dir2','office','noPrefix'];
const SIGN0={...DIR,office:GROUP.office,noPrefix:GROUP.noPrefix};
const pick=n=>{const r=document.querySelector('[name='+n+']:checked');return r?r.value:''},DOC=()=>pick('doc'),SET=()=>pick('set');
const HOSP='โรงพยาบาลพนา',DOT='................';
const mName=()=>{const[y,m]=YM().split('-').map(Number);return{m:MONTHS[m-1],y:y+543,last:Core.daysIn(YM())}};
const clockT=t=>(t==='00:00'?'24:00':t).replace(':','.');
/* คนของชุดที่เลือก: เฉพาะคนที่มีเวรเดือนนี้ */
const crew=()=>Core.team(BK(),YM()).filter(p=>(!SET()||Core.setOf(p,YM())===SET())&&Core.hasDuty(BK(),YM(),p.id));
/* คำสั่งที่ออกแล้ว: ใบขออนุมัติกับคำสั่งใช้รายชื่อและผู้ลงนามที่เก็บไว้ตอนกด ไม่ตามตาราง */
const ISSUED=()=>Core.orderOf(BK(),YM(),SET()),orderCrew=()=>{const o=ISSUED();return o?o.list.filter(x=>!SET()||x.set===SET()):crew()},sv=k=>{const s=(ISSUED()||{}).sign||{};return s[k]!==undefined?s[k]:val(k)};
const dutyDays=pid=>{const x=Core.month(BK(),YM()).duty[pid]||{};return Object.keys(x).map(Number).sort((a,b)=>a-b)};
const unitName=()=>BK().unit||'';
/* ปีท้ายเลขคำสั่ง = ปีที่ออกคำสั่ง ไม่ใช่ปีของเดือนที่ขึ้นเวร · เวรมกราคมที่ยังไม่ใส่วันที่ เว้นให้เขียน เพราะคำสั่งอาจออกตั้งแต่ธันวาคม */
const orderYear=()=>{const d=el('orderDate').value,{y}=mName();return d?+d.slice(0,4)+543:YM().endsWith('-01')?DOT:y};
/* พิมพ์มาเต็มแล้ว เช่น 128/2569 ใช้ตามนั้น */
const orderText=()=>val('orderNo').includes('/')?val('orderNo'):(val('orderNo')||DOT)+'/'+orderYear();
const kbt=s=>money(s).replace(/\.00$/,'');
let cur=1;

/* ---------- เส้นและตาราง: วาดลงใบ และเป็นตารางจริงใน Word (จากแบบ 8708 ของเว็บกรอกเอกสาร เพิ่มช่องแรเงา f) ---------- */
const line=(x1,y1,x2,y2,w=.7)=>{note({k:'line',x1,y1,x2,y2,w});g.lineWidth=w;g.lineCap='butt';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
/* ช่อง {t:ข้อความหรือหลายบรรทัด,s:กินกี่คอลัมน์,a,z,b,f:แรเงา,v:'r' เริ่มรวมแนวตั้ง,vh:สูงรวม | 'c' ช่องที่ถูกรวม} */
function grid(C,top,rows){const LHZ=z=>z*1.2,bottom=top+rows.reduce((s,r)=>s+r.h,0),arr=c=>c.t==null||c.t===''?[]:Array.isArray(c.t)?c.t:[c.t];
 if(REC)note({k:'table',y:top+1,top,bottom,xml:left=>{const B=['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4" w:space="0" w:color="000000"/>').join('');
  return'<w:tbl><w:tblPr><w:tblW w:w="'+tw(C.at(-1)-C[0])+'" w:type="dxa"/><w:tblInd w:w="'+tw(C[0]-left)+'" w:type="dxa"/><w:tblBorders>'+B+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="10" w:type="dxa"/><w:right w:w="10" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+C.slice(1).map((x,i)=>'<w:gridCol w:w="'+tw(x-C[i])+'"/>').join('')+'</w:tblGrid>'
  +rows.map(r=>{let i=0;return'<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="'+tw(r.h)+'" w:hRule="exact"/></w:trPr>'+r.c.map(c=>{const s=c.s||1,w=C[i+s]-C[i];i+=s;const z=c.z||13,ind=c.a==='center'?'':c.a==='right'?'<w:ind w:right="60"/>':'<w:ind w:left="60"/>',P=x=>'<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="'+tw(LHZ(z))+'" w:lineRule="exact"/>'+ind+'<w:jc w:val="'+(c.a||'left')+'"/></w:pPr>'+(x!==''?run(x,{z,b:c.b}):'')+'</w:p>';
   return'<w:tc><w:tcPr><w:tcW w:w="'+tw(w)+'" w:type="dxa"/>'+(s>1?'<w:gridSpan w:val="'+s+'"/>':'')+(c.v?'<w:vMerge'+(c.v==='r'?' w:val="restart"':'')+'/>':'')+(c.f?'<w:shd w:val="clear" w:color="auto" w:fill="D9D9D9"/>':'')+'<w:vAlign w:val="center"/></w:tcPr>'+(c.v==='c'?P(''):arr(c).map(P).join('')||P(''))+'</w:tc>'}).join('')+'</w:tr>'}).join('')+'</w:tbl>'}});
 else{let y=top;for(const r of rows){let i=0;for(const c of r.c){const s=c.s||1;if(c.f){g.fillStyle='#d9d9d9';g.fillRect(C[i],y,C[i+s]-C[i],r.h);g.fillStyle='#000'}i+=s}y+=r.h}
  y=top;for(const r of rows){let i=0;for(const c of r.c){const s=c.s||1,x=C[i],e=C[i+s],z=c.z||13,O=arr(c),H=c.vh||r.h;i+=s;line(x,y,x,y+r.h);if(c.v!=='c'){line(x,y,e,y);
   O.forEach((t,k)=>ink(t,c.a==='center'?(x+e)/2:c.a==='right'?e-3:x+3,y+(H-O.length*LHZ(z))/2+LHZ(z)*(k+.77),{z,b:c.b,a:c.a}))}}y+=r.h}
  line(C[0],bottom,C.at(-1),bottom);line(C.at(-1),top,C.at(-1),bottom)}
 return bottom}
/* ข้อความในช่องตาราง: ย่อให้พอดีบรรทัดเดียว เล็กสุด 9 */
const one=(t,w,z=13,o={})=>{while(z>9&&width(t,z,o.b)>w-6)z-=.25;if(width(t,z,o.b)>w-5)overflow.add('grid');return{t,z,...o}};
/* ช่องชื่อกว้างขึ้นตามชื่อที่ยาวสุด ไม่เกิน more ชื่อยาวจะได้ไม่ตัวจิ๋วหรือล้นช่องข้างๆ ชื่อปกติกว้างเท่าเดิม */
const wide=(T,w,z,more)=>Math.min(w+more,Math.max(w,...T.map(t=>width(t||'',z)+7)));
const ct=(t,o)=>({t,a:'center',...o});
/* ช่องลงชื่อ: หน้าที่ ที่เซ็น ชื่อ ตำแหน่ง */
function signBox(x,y,max,role,name,pos,{lh=18,z=14.5,gap=30}={}){const fitZ=t=>{let q=z;while(q>10&&width(t,q)>max)q-=.25;return q};if(role)ink(role,x,y,{z,a:'center'});y+=role?gap:0;const n='( '+(name||DOT+DOT+DOT)+' )';ink(n,x,y,{z:fitZ(n),a:'center'});for(const p of[].concat(pos||[]).filter(Boolean)){y+=lh;ink(p,x,y,{z:fitZ(p),a:'center'})}return y}
const shade=d=>Core.isOff(BK(),YM(),d);
/* แบ่งเป็นหน้า หน้าละไม่เกิน n */
const chunk=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o.length?o:[[]]};

/* ---------- 1 ตารางเวร (แนวนอน) ---------- */
const LX=30,RX=812;
function rosterPage(full,list,from,pageNo,pages){
 sheet(full,true);const b=BK(),ym=YM(),{m,y:Y,last:D}=mName(),X=421;
 const head='ตารางเวรปฏิบัติงานเจ้าหน้าที่ '+unitName()+' '+HOSP+' อำเภอพนา จังหวัดอำนาจเจริญ';let z=17;while(z>12&&width(head,z,1)>RX-LX)z-=.25;ink(head,X,40,{z,b:1,a:'center'});
 ink('ประจำเดือน '+m+' พ.ศ. '+Y+(pages>1?'  (แผ่นที่ '+pageNo+' จาก '+pages+')':''),X,62,{z:16,b:1,a:'center'});
 const W=[26,wide(crew().map(p=>p.name),120,13,50),wide(crew().map(p=>p.pos),104,13,20)],C=[LX];for(const w of W)C.push(C.at(-1)+w);const dw=(RX-78-C.at(-1))/D;for(let d=1;d<=D;d++)C.push(C.at(-1)+dw);C.push(RX);
 const V=t=>ct(t,{v:'r',vh:36,b:1}),v={v:'c'},rh=list.length>16?17:19;
 const rows=[{h:18,c:[V(['ลำดับ']),V('ชื่อ - สกุล'),V('ตำแหน่ง'),ct('วันที่',{s:D,b:1}),V(['หมายเหตุ','(OT)'])]},{h:18,c:[v,v,v,...Array.from({length:D},(_,i)=>ct(i+1,{z:11.5,b:1,f:shade(i+1)})),v]}];
 list.forEach((p,i)=>{const n=Core.count(b,ym,p.id),k=Core.at(b,ym).shifts.filter(s=>n[s.code]).map(s=>s.code+' = '+n[s.code]).join('  ');rows.push({h:rh,c:[ct(from+i),one(p.name,W[1],13),one(p.pos,W[2],13),...Array.from({length:D},(_,j)=>ct(Core.duty(b,ym,p.id,j+1),{z:12.5,b:1,f:shade(j+1)})),one(k,78,12.5,{a:'center'})]})});
 let y=grid(C,76,rows)+30;
 signBox(150,y,220,'ผู้เสนอและจัดทำ',val('sup'),val('supPos'));signBox(421,y,220,'ผู้ตรวจสอบรับรอง',val('rev'),val('revPos'));y=signBox(690,y,240,'ผู้อนุมัติปฏิบัติงาน',val('dir'),[val('dir1'),val('dir2')])+26;
 for(const s of Core.at(b,ym).shifts){if(!list.some(p=>Core.count(b,ym,p.id)[s.code]))continue;ink('เวร '+s.code+' ('+s.name+') ตั้งแต่เวลา '+clockT(s.start)+' - '+clockT(s.end)+' น.',LX+8,y,{z:14});y+=18}
 return y}

/* ---------- 2 บันทึกขออนุมัติ และคำสั่ง (แนวตั้ง) ---------- */
/* คอลัมน์ตำแหน่งขยับขวาตามชื่อที่ยาวสุด เท่าที่ตำแหน่งยาวสุดยังพอดีหน้า · ใส่ mid = วางรายชื่อทั้งกลุ่มให้กึ่งกลางอยู่ที่ mid ชื่อยังชิดซ้ายตรงกันทุกบรรทัด */
const MID=311.7;
const nameRow=(p,i,y,z,P,mid)=>{const off=P.length>9?25:18,long=k=>Math.max(...P.map(p=>width(p[k],z))),L=long('name'),R=long('pos');let X=MT,col=Math.max(176,Math.min(off+L+8,MR-MT-46-R));if(mid){col=Math.min(off+L+28,Math.max(150,MR-ML-46-R));X=Math.max(ML,mid-(col+44+Math.min(R,MR-ML-col-46))/2)}const x=X+off;ink((i+1)+'.',X,y,{z});let q=z;while(q>11&&width(p.name,q)>col-6-off)q-=.25;ink(p.name,x,y,{z:q});ink('ตำแหน่ง',X+col,y,{z});q=z;while(q>11&&width(p.pos,q)>MR-X-col-46)q-=.25;ink(p.pos,X+col+44,y,{z:q})};
/* รายชื่อยาวแล้วล้นหน้า: บีบระยะบรรทัดลงทีละนิดจนจบใน 1 หน้า */
function squeeze(full,body,max=806){for(let lh=LH;;lh-=.6){if(REC)REC.length=0;sheet(full);const y=body(lh);if(y<=max)return y;if(lh<14.6){overflow.add('page');return y}}}
const purpose='เพื่อสามารถผลิตยาสมุนไพรได้เพียงพอต่อความต้องการใช้ของผู้ใช้ยาสมุนไพร และภาระงานอื่นที่ไม่สามารถดำเนินการแล้วเสร็จในเวลาราชการได้';
const bookNo=id=>val('noPrefix')&&!val(id).includes('/')?val('noPrefix')+'/'+val(id):val(id);
const supText=()=>['โดยให้ ',{t:(sv('sup')||DOT+DOT)+' '},'ตำแหน่ง ',{t:(sv('supPos')||DOT+DOT)+' '},'เป็นผู้ควบคุมดูแลการปฏิบัติงาน'];
function askPage(full){const P=orderCrew(),{m,y:Y}=mName();return squeeze(full,lh=>{
 let y=memoHead({office:sv('office')?sv('office')+' '+HOSP+' อำเภอพนา จังหวัดอำนาจเจริญ':'',no:bookNo('askNo'),date:thai(el('askDate').value),subject:'ขออนุมัติปฏิบัติงานนอกเวลาราชการ'});
 y=para(['ด้วย '+unitName()+' ',[HOSP+' '],'มีความประสงค์จะขอปฏิบัติงานนอกเวลาราชการและในวันหยุดราชการ '+purpose],y,lh)+1.5;
 y=para(['ในการนี้ เพื่อให้การปฏิบัติงานบังเกิดผลดีแก่ทางราชการ '+unitName()+' ',[HOSP+' '],'จึงขอปฏิบัติงานนอกเวลาราชการ ',['ประจำเดือน '+m+' พ.ศ. '+Y+' '],['จำนวน '+P.length+' ราย '],'ดังรายชื่อต่อไปนี้'],y,lh)+1.5;
 const z=lh<17?14.5:16;P.forEach((p,i)=>{nameRow(p,i,y,z,P);y+=lh*.96});
 y=para(supText(),y+2,lh)+1.5;y=para(['จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ'],y,lh)+lh*2;
 y=signBox(425,y,226,'',sv('sup'),sv('supPos'),{lh,z:16})+lh*1.6;
 ink('เรียน ผู้อำนวยการโรงพยาบาลพนา',ML,y);ink('- เพื่อโปรดพิจารณาอนุมัติ',ML+20,y+lh);ink('อนุมัติ',425,y+lh,{a:'center'});
 const s=y+lh*3.4;signBox(195,s,216,'',sv('rev'),sv('revPos'),{lh,z:16});return signBox(425,s,232,'',sv('dir'),[sv('dir1'),sv('dir2')],{lh,z:16})})}
function orderPage(full){const P=orderCrew(),{m,y:Y,last}=mName();return squeeze(full,lh=>{
 const w=64,H=70,gx=MID-w/2; /* ครุฑแนวเดียวกับชื่อคำสั่ง (กลางระหว่างขอบซ้ายขวา ไม่ใช่กลางกระดาษ) ตามคำสั่ง รพ. จริง */
 note({k:'pic',x:gx,y:44,w,h:H});if(GARUDA.complete&&GARUDA.naturalWidth)g.drawImage(GARUDA,gx,44,w,H);
 ink('คำสั่งโรงพยาบาลพนา',MID,142,{b:1,z:18,a:'center'});ink('ที่ '+orderText(),MID,163,{a:'center'});ink('เรื่อง ให้เจ้าหน้าที่ขึ้นปฏิบัติงานนอกเวลาราชการ และในวันหยุดราชการ',MID,184,{a:'center',b:1});ink('---------------------------------',MID,201,{a:'center'});
 let y=para([purpose+' ตลอดจนเพื่อให้การปฏิบัติงานบังเกิดผลดีแก่ทางราชการ และผลิตผลิตภัณฑ์ยาสมุนไพรดังกล่าวเป็นไปอย่างต่อเนื่องและมีประสิทธิภาพ ดังนั้น จึงให้เจ้าหน้าที่ขึ้นปฏิบัติงานนอกเวลาราชการ ',['ตั้งแต่วันที่ 1 ถึงวันที่ '+last+' '],[m+' พ.ศ. '+Y+' '],...supText(),' และขอให้ปฏิบัติหน้าที่ด้วยความเป็นระเบียบเรียบร้อย อย่าให้เกิดผลเสียหายแก่ทางราชการได้ หากมีปัญหาเกิดขึ้น ขอให้รายงานผู้บังคับบัญชาตามลำดับขั้นทราบ'],224,lh)+1.5;
 y=para(['รายนามเจ้าหน้าที่ที่ขอขึ้นปฏิบัติงานนอกเวลาราชการ และในวันหยุดราชการ มีดังต่อไปนี้'],y,lh)+1.5;
 const z=lh<17?14.5:16;P.forEach((p,i)=>{nameRow(p,i,y,z,P,MID);y+=lh*.96});y+=lh*.6;
 ink('ทั้งนี้ ตั้งแต่วันที่ 1 '+m+' พ.ศ. '+Y+' เป็นต้นไป',MT,y);y+=lh*1.6;ink('สั่ง ณ วันที่ '+(thai(el('orderDate').value)||DOT+DOT+DOT),MT+70,y);
 return signBox(388,y+lh*3,260,'',sv('dir'),[sv('dir1'),sv('dir2')],{lh,z:16})})}

/* ---------- 3 บัญชีลงเวลา (แนวตั้ง) ---------- */
function signRows(){const b=BK(),ym=YM(),P=crew(),o=[];for(let d=1;d<=Core.daysIn(ym);d++){const day=[];for(const s of Core.at(b,ym).shifts)for(const p of P)if(Core.duty(b,ym,p.id,d)===s.code)day.push({d,p,s});if(day.length)o.push(day)}return o}
/* 1 วันไม่ข้ามหน้า ถ้าลงหน้าใหม่ได้ทั้งวัน */
function signPages(){const N=25,o=[[]];for(const day of signRows()){if(o.at(-1).length+day.length>N&&o.at(-1).length&&day.length<=N)o.push([]);for(const r of day){if(o.at(-1).length>=N)o.push([]);o.at(-1).push(r)}}return o}
function signPage(full,rows,no,pages){sheet(full);const b=BK(),t=el('clock').checked,[Y,M]=YM().split('-').map(Number);
 const h1='บัญชีลงเวลาปฏิบัติราชการของ '+unitName();let z=18;while(z>12&&width(h1,z,1)>510)z-=.25;ink(h1,297.6,46,{z,b:1,a:'center'});ink(HOSP+' อำเภอพนา จังหวัดอำนาจเจริญ',297.6,67,{a:'center'});ink('ปฏิบัติงานนอกเวลาราชการ ประจำเดือน '+mName().m+' พ.ศ. '+mName().y+(pages>1?'  (แผ่นที่ '+no+' จาก '+pages+')':''),297.6,87,{a:'center'});
 const W=[30,66,wide(crew().map(p=>p.name),134,13.5,30),74,48,74,48,40],C=[(595.28-W.reduce((a,b)=>a+b))/2];W.forEach(w=>C.push(C.at(-1)+w));const R0=[{h:26,c:['ลำดับ','วัน เดือน ปี','ชื่อ - สกุล','ลายมือชื่อ','เวลามา','ลายมือชื่อ','เวลากลับ',['หมาย','เหตุ']].map(x=>ct(x,{b:1,z:Array.isArray(x)?11:13.5}))}];
 let k=0;rows.forEach((r,i)=>{const first=!i||rows[i-1].d!==r.d;k=first?1:k+1;R0.push({h:26.4,c:[ct(k),ct(first?r.d+'/'+M+'/'+(Y+543):''),one(r.p.name,W[2],13.5),{},ct(t?clockT(r.s.start)+' น.':'',{z:12.5}),{},ct(t?clockT(r.s.end)+' น.':'',{z:12.5}),{}]})});
 return grid(C,100,R0)}

/* ---------- 4 หลักฐานการจ่ายเงิน (แนวนอน) ---------- */
const PAY=()=>Core.pay(BK(),YM(),SET());
function payPages(){const N=14,o=[[]],R=PAY().rows;for(let i=0;i<R.length;){let j=i;while(j<R.length&&R[j].pid===R[i].pid)j++;const one=R.slice(i,j);if(o.at(-1).length+one.length>N&&o.at(-1).length)o.push([]);o.at(-1).push(...one);i=j}return o}
function payPage(full,rows,no,pages,before,from){
 sheet(full,true);const{m,y:Y,last:D}=mName(),X=421,A=PAY(),blankAll=A.missing.length>0,lastPage=no===pages;
 ink('หลักฐานการจ่ายเงินค่าตอบแทนในการปฏิบัติงานนอกเวลาราชการ',X,36,{z:17,b:1,a:'center'});ink('ชื่อส่วนราชการ '+HOSP+' อำเภอพนา จังหวัดอำนาจเจริญ  ประจำเดือน '+m+' พ.ศ. '+Y+(pages>1?'  (แผ่นที่ '+no+' จาก '+pages+')':''),X,57,{z:15,a:'center'});
 const W=[20,wide(A.rows.map(r=>r.name),108,13,40),44],E=[28,50,52,48,62],C=[LX];for(const w of W)C.push(C.at(-1)+w);const rest=E.reduce((a,b)=>a+b),dw=(RX-rest-C.at(-1))/D;for(let d=1;d<=D;d++)C.push(C.at(-1)+dw);for(const w of E)C.push(C.at(-1)+w);
 const V=(t,z=12)=>ct(t,{v:'r',vh:50,z,b:1}),v={v:'c'},order='ตามคำสั่ง'+HOSP+' ที่ '+orderText()+'  ลงวันที่ '+(thai(el('orderDate').value)||DOT+DOT);
 const R0=[{h:17,c:[V('ที่'),V('ชื่อ - สกุล',13),V(['อัตรา','ค่าตอบแทน'],11),one('วันที่ปฏิบัติงานนอกเวลาราชการ '+unitName(),dw*D,13,{a:'center',s:D,b:1}),V('รวม'),V(['จำนวนเงิน','(บาท)'],11.5),V('รวมต่อคน',11.5),V(['ว/ด/ป','ที่รับเงิน'],11.5),V(['ลายมือชื่อ','ผู้รับเงิน'],12)]},{h:16.5,c:[v,v,v,one(order,dw*D,13,{a:'center',s:D}),v,v,v,v,v]},{h:16.5,c:[v,v,v,...Array.from({length:D},(_,i)=>ct(i+1,{z:dw<11.6?9:10.5,b:1,f:shade(i+1)})),v,v,v,v,v]}];
 const H=19;let n=from;if(before)R0.push({h:H,c:[{t:'ยอดยกมา',s:3,a:'right',b:1},...Array.from({length:D},()=>({})),{},{},ct(blankAll?'':kbt(before),{a:'right',b:1}),{},{}]});
 rows.forEach((r,i)=>{const first=!i||rows[i-1].pid!==r.pid,cnt=rows.filter(q=>q.pid===r.pid).length,mg=t=>first?{...t,...(cnt>1?{v:'r',vh:H*cnt}:{})}:v,miss=r.rate===null;if(first)n++;
  R0.push({h:H,c:[mg(ct(n)),mg(one(r.name,W[1],13)),ct(miss?'':kbt(r.rate),{z:12.5}),...Array.from({length:D},(_,j)=>ct(r.days.includes(j+1)?+r.each.toFixed(2):'',{z:11.5,f:shade(j+1)})),ct(+r.qty.toFixed(2),{z:12.5}),ct(miss?'':kbt(r.amount),{a:'right',z:12.5}),mg(ct(A.missing.includes(r.pid)?'':kbt(A.per[r.pid]),{a:'right',z:12.5})),mg({}),mg({})]})});
 const sum=before+rows.reduce((s,r)=>s+r.amount,0);R0.push({h:H,c:[{t:lastPage?'รวม':'ยอดยกไป',s:3,a:'right',b:1},...Array.from({length:D},()=>({})),{},{},ct(blankAll?'':kbt(sum),{a:'right',b:1}),{},{}]});
 let y=grid(C,68,R0)+22;if(!lastPage)return y;
 ink('รวมทั้งสิ้น (ตัวอักษร)  '+(blankAll||!A.total?DOT+DOT+DOT+DOT:'( '+baht(A.total)+' )'),LX+8,y,{z:15,b:1});ink('ขอรับรองว่าผู้มีชื่อข้างต้นปฏิบัติงานตามเวลาจริง',LX+8,y+=20,{z:15});y+=36;
 const S=(x,w,t)=>{ink('(ลงชื่อ)',x,y,{z:14});const a=x+width('(ลงชื่อ)',14)+3,e=x+w-width(t,14)-3;dots(a,e,y);ink(t,e+3,y,{z:14});return(a+e)/2};
 const q=[[LX+6,246,'ผู้รับรองการปฏิบัติงาน','sup'],[LX+272,232,'ผู้ควบคุม','rev'],[LX+528,246,'ผู้จ่ายเงิน','payer']].map(([x,w,t,id])=>[S(x,w,t),id]);let e=0;for(const[x,id]of q)e=Math.max(e,signBox(x,y+19,170,'',val(id),val(id+'Pos'),{lh:17,z:14}));return e}

/* ---------- 5 บันทึกขอเบิก (แนวตั้ง) ---------- */
function claimPage(full){return squeeze(full,lh=>{const A=PAY(),{m,y:Y,last}=mName(),days=[...new Set(crew().flatMap(p=>dutyDays(p.id)))],span=days.length===1?['วันที่ '+days[0]+' '+m+' '+Y+' ']:['ระหว่างวันที่ 1 - '+last+' '+m+' '+Y+' '],ok=!A.missing.length&&A.total;
 let y=memoHead({office:val('office')?val('office')+' '+HOSP+' อำเภอพนา จังหวัดอำนาจเจริญ':'',no:bookNo('claimNo'),date:thai(el('claimDate').value),subject:'ขออนุมัติเบิกค่าตอบแทนปฏิบัติงานนอกเวลาราชการ'});
 y=para(['ตามคำสั่ง'+HOSP+' ',['ที่ '+orderText()+' '],['ลงวันที่ '+(thai(el('orderDate').value)||DOT+DOT)+' '],'ได้อนุมัติให้เจ้าหน้าที่ปฏิบัติงานนอกเวลาราชการ ',span,'นั้น'],y,lh)+2;
 y=para(['ในการนี้ '+unitName()+' ',[HOSP+' '],'จึงขอส่งหลักฐานการเบิกจ่ายเงินค่าตอบแทนการปฏิบัติงานนอกเวลาราชการ ',span,['เป็นจำนวนเงิน '+(ok?kbt(A.total):DOT)+' บาท '],'('+(ok?baht(A.total):DOT+DOT)+') ตามรายละเอียดที่แนบมาพร้อมนี้'],y,lh)+2;
 y=para(['จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ'],y,lh)+lh*2.5;
 y=signBox(425,y,226,'',val('sup'),val('supPos'),{lh,z:16})+lh*2.4;
 ink('เรียน ผู้อำนวยการโรงพยาบาลพนา',ML,y);ink('- เพื่อโปรดพิจารณาอนุมัติ',ML+20,y+lh);ink('อนุมัติ',425,y+lh,{a:'center'});const s=y+lh*4;
 signBox(195,s,216,'',val('rev'),val('revPos'),{lh,z:16});return signBox(425,s,232,'',val('dir'),[val('dir1'),val('dir2')],{lh,z:16})})}

/* ---------- รวมหน้า ---------- */
const NAMES={roster:'ตารางเวร',ask:'ขออนุมัติและคำสั่งโอที',sign:'บัญชีลงเวลาโอที',pay:'หลักฐานจ่ายเงินโอที',claim:'ขอเบิกเงินโอที',pre:'เอกสารโอทีก่อนเริ่มเดือน',post:'เอกสารโอทีสิ้นเดือน'};
const MAKE={
 roster:()=>{const c=chunk(crew(),19);return c.map((l,i)=>[NAMES.roster,f=>rosterPage(f,l,i*19+1,i+1,c.length)])},
 ask:()=>[['บันทึกขออนุมัติ',askPage],['คำสั่งโรงพยาบาล',orderPage]],
 sign:()=>{const c=signPages();return c.map((l,i)=>['บัญชีลงเวลา',f=>signPage(f,l,i+1,c.length)])},
 pay:()=>{const c=payPages();let sum=0,n=0;return c.map((l,i)=>{const a=sum,b=n;sum+=l.reduce((s,r)=>s+r.amount,0);n+=new Set(l.map(r=>r.pid)).size;return['หลักฐานจ่ายเงิน',f=>payPage(f,l,i+1,c.length,a,b)]})},
 claim:()=>[['บันทึกขอเบิก',claimPage]]};
/* ใบก่อนเริ่มเดือนกับใบสิ้นเดือนไม่รวมไฟล์เดียวกัน เพราะใบสิ้นเดือนรับรองว่ามาทำงานจริงแล้ว */
const PACK={pre:['roster','ask'],post:['sign','pay','claim']},parts=()=>PACK[DOC()]||[DOC()],has=(...k)=>parts().some(x=>k.includes(x));
for(const k in PACK)MAKE[k]=()=>PACK[k].flatMap(x=>MAKE[x]());
const LIST=()=>(MAKE[DOC()]||MAKE.roster)(),PAGES=()=>LIST().length;
function draw(full,page=cur){const l=LIST(),p=l[Math.min(page,l.length)-1];return p[1](full)}
function flip(){const l=LIST();if(cur>l.length)cur=l.length;el('flipT').textContent='หน้า '+cur+' จาก '+l.length+' '+l[cur-1][0];el('prev').disabled=cur<2;el('next').disabled=cur>=l.length}
const moreText=()=>(val('sup')||'ยังไม่ใส่ผู้ควบคุม')+' '+(val('rev')||'ยังไม่ใส่ผู้ตรวจสอบ')+' และ '+(val('dir')||'ยังไม่ใส่ผู้อำนวยการ');
const setName=()=>{const s=BK().sets.find(x=>x.id===SET());return s?s.name:'ทุกคน'};
const pdfName=()=>NAMES[DOC()]+'_'+BK().name+'_'+setName()+'_'+(+YM().slice(0,4)+543)+YM().slice(4);
/* เรื่องที่ต้องรู้ก่อนพิมพ์ ไม่ห้ามบันทึก แต่ยอดเงินที่คิดไม่ครบจะเว้นว่าง ไม่ใส่ยอดผิด */
function docWarnings(){const b=BK(),ym=YM(),n=Core.shorts(b),W=[],all=Core.team(b,ym).filter(p=>Core.hasDuty(b,ym,p.id)),who=a=>a.map(i=>n[i.id||i]).join(', ');
 if(!all.length)W.push(['เดือนนี้ยังไม่ได้จัดเวร ใบจึงว่าง','roster','ไปแก้ตารางเวร']);else{const no=all.filter(p=>!b.sets.some(s=>s.id===Core.setOf(p,ym)));if(no.length&&SET())W.push(['ยังไม่ได้เลือกชุดเบิกของ '+who(no)+' จึงไม่อยู่ในใบนี้','people','ไปขั้น 1 เลือกชุดเบิก']);
  const G=Core.orderGaps(b,ym,SET());if(G.extra.length)W.push([who(G.extra)+' มีเวรเดือนนี้ แต่ไม่มีชื่อในคำสั่งที่ออกแล้ว ตรวจคำสั่งหรือแก้ตารางก่อนเบิก','roster','ไปแก้ตารางเวร']);
  if(has('ask')&&G.missing.length)W.push(G.missing.map(x=>x.name).join(', ')+' มีชื่อในคำสั่ง แต่ไม่มีเวรเดือนนี้แล้ว');if(G.renamed.length)W.push('ชื่อหรือตำแหน่งของ '+who(G.renamed)+' ไม่ตรงกับในคำสั่งที่ออกแล้ว');
  /* ใบที่รับรองว่ามาทำงานจริง พิมพ์ก่อนถึงวันเวรไม่ได้ · บัญชีลงเวลาแบบเว้นให้เขียนเอง พิมพ์เตรียมไว้ได้ */
  if(has('pay','claim')||has('sign')&&el('clock').checked){const t=iso0(),D=[...new Set(crew().flatMap(p=>dutyDays(p.id)))].filter(x=>Core.iso(ym,x)>=t).sort((a,z)=>a-z),z=D.at(-1);if(D.length)W.push('อย่าเพิ่งพิมพ์ไปเซ็น ยังเหลือเวรอีก '+D.length+' วัน วันสุดท้าย '+Core.DAY[Core.dow(ym,z)]+'ที่ '+z+' '+Core.monthName(ym)+' ใบนี้รับรองว่ามาทำงานจริงแล้ว')}
  if(has('sign','pay','claim')){const D=[...new Set(Core.nobody(b,ym,iso0()).map(x=>x.d))];if(D.length)W.push(['วันที่ '+D.join(', ')+' ผ่านแล้ว แต่ยังไม่มีชื่อคนที่มา ใบนี้จึงไม่มีวันนั้น','roster','ไปแก้ตารางเวร'])}
  if(has('pay','claim')){const m=PAY().missing;if(m.length)W.push(['ยังไม่ได้ใส่อัตราเงินของ '+(m.length>6?m.length+' คน':who(m))+' ใบจึงเว้นยอดเงินไว้','people','ไปขั้น 1 ใส่อัตราเงิน'])}
  /* เวรทับวันลาและเวรในวันที่ปิด เตือนทุกใบ เพราะใบลงเวลากับใบจ่ายเงินนับเวรนั้นด้วย เรื่องอื่นเตือนเฉพาะใบก่อนเริ่มเดือน */
  const k=Core.check(b,ym).filter(x=>['leave','closed'].includes(x.k)||has('roster','ask')&&(Core.BROKEN.includes(x.k)||['empty','short'].includes(x.k)&&Core.iso(ym,x.d)>=iso0()));if(k.length)W.push(['ตารางเดือนนี้ยังมีเรื่องค้าง '+k.length+' เรื่อง','roster','ไปแก้ตารางเวร'])}
 if(['sup','rev','dir'].some(k=>has(...(k==='dir'?['roster','ask','claim']:['roster','ask','pay','claim']))&&Core.fake(val(k))))W.push('ผู้ลงนามยังเป็นชื่อสมมติ ใส่ชื่อจริงที่ ผู้ลงนามและหัวกระดาษ');
 return W}
function sync(){const need=x=>has(...x.dataset.for.split(' '));let any=false;for(const x of document.querySelectorAll('[data-for]')){x.hidden=!need(x);any=any||!x.hidden}el('nums').hidden=!any;el('clockF').hidden=!has('sign');
 for(const k of['askDate','orderDate','claimDate'])el(k+'T').textContent=thai(el(k).value,true);el('orderNoT').textContent='พิมพ์เฉพาะเลข ปีเติมให้ตามวันที่ของคำสั่ง';
 issueBox();warn();clearTimeout(tight);tight=setTimeout(()=>warn(tooLong()),350);moreNow();flip()}
let tight;
function issueBox(){const o=ISSUED(),b=BK(),a=has('ask'),part=!o&&!SET()?b.sets.filter(s=>Core.orderOf(b,YM(),s.id)).map(s=>s.name):[];if(b.kind!=='factory')el('issue').hidden=true;
 el('issueT').textContent=o?'ออกคำสั่งแล้ว '+(o.key==='all'&&SET()?'พร้อมกันทุกคน ':'')+'รายชื่อ '+orderCrew().length+' คน จดเมื่อ '+thai(o.on)+(a?' พิมพ์ซ้ำได้รายชื่อและผู้ลงนามชุดเดิม แม้ตารางเปลี่ยน':''):part.length?'ออกคำสั่งแล้วเฉพาะ '+part.join(', '):a?'ผู้อำนวยการเซ็นคำสั่งแล้ว กดปุ่มนี้ รายชื่อในคำสั่งจะไม่เปลี่ยนตามตาราง':'ยังไม่ได้กด ออกคำสั่งแล้ว ที่ใบขออนุมัติและคำสั่ง จึงยังไม่ได้เทียบรายชื่อกับคำสั่ง';
 el('issueB').hidden=!a||!o&&!crew().length;el('issueB').textContent=o?'ปลดล็อกรายชื่อ':'ออกคำสั่งแล้ว';el('issue').className=o?'on':''}
el('issueB').addEventListener('click',async()=>{const o=ISSUED();
 if(o){if(!await App.ask('ปลดล็อกรายชื่อ','รายชื่อในคำสั่ง'+(o.key==='all'&&SET()?'ของทุกคน':'')+'จะกลับไปตามตารางปัจจุบัน ใบที่เซ็นแล้วอาจไม่ตรงกับในโปรแกรม','ปลดล็อก'))return;delete Core.ensure(BK(),YM()).doc[o.key].issued}
 else{const P=crew();if(!P.length||!await App.ask('ออกคำสั่งแล้ว','เก็บรายชื่อ '+setName()+' '+P.length+' คน และผู้ลงนาม ตามใบที่เห็นตอนนี้'+(val('orderNo')?' คำสั่งที่ '+orderText():' ยังไม่ได้ใส่เลขคำสั่ง ใส่ทีหลังได้')+(fakeSigners().length?'\nผู้ลงนามยังเป็นชื่อสมมติ ถ้าใบที่เซ็นเป็นชื่อจริง ให้กดยกเลิกแล้วใส่ชื่อก่อน':''),'ออกคำสั่งแล้ว'))return;
  store().issued={on:iso0(),list:P.map(p=>({id:p.id,name:p.name,pos:p.pos,set:Core.setOf(p,YM())})),sign:Object.fromEntries(['sup','supPos','rev','revPos','dir','dir1','dir2','office'].map(k=>[k,val(k)]))};App.sent()}
 App.save();sync();draw()});
function warn(more=[]){const W=[...docWarnings(),...more];el('docWarn').hidden=!W.length;el('docWarn').replaceChildren(...W.map(t=>{const p=document.createElement('p');if(!Array.isArray(t)){p.textContent=t;return p}p.textContent=t[0];const g=document.createElement('button');g.type='button';g.className='small';g.dataset.view=t[1];g.textContent=t[2];p.append(g);return p}));if(window.Steps)Steps.poke()}
/* วาดทุกหน้าดูว่ามีอะไรไม่พอดีใบไหม */
function tooLong(){if(el('v-docs').hidden)return[];const o=[];LIST().forEach(([name],i)=>{draw(false,i+1);if(overflow.has('page'))o.push(name+' รายชื่อ '+orderCrew().length+' คน ยาวเกิน 1 หน้า เลือกพิมพ์ทีละชุดที่ ของใคร');else if(overflow.size)o.push(name+(LIST().length>1?' หน้า '+(i+1):'')+' มีข้อความยาวเกินช่อง ดูในตัวอย่างใบ')});draw();return[...new Set(o)]}
function check(){clearTimeout(timer);
 if(!crew().length&&!(DOC()==='ask'&&ISSUED())){el('msg').textContent='ยังไม่มีเวรของ '+setName()+' ในเดือนนี้ จัดเวรก่อนที่ขั้น 3';return false}
 /* จำเลขและวันที่ที่ลงใบไป พิมพ์ซ้ำสิ้นเดือนจะได้ตรงกับใบแรก · เลขคำสั่งที่หยิบมาจาก ทุกคน ไม่จดซ้ำ แก้ที่นั่นแล้วใบทีละชุดตามกัน */
 const s=store(),A=shared();for(const k of FIELD){const i=el(k);if(i.value&&i.value!==A[k]&&!i.closest('[data-for]').hidden)s[k]=i.value}if(has('roster','ask'))App.sent();
 /* จดว่าพิมพ์ใบหลักแล้ว ให้ปุ่มถัดไปชี้ขั้นต่อไปถูก ใบเบิกนับเมื่อเวรผ่านครบและมียอดเงินครบเท่านั้น */
 const m=Core.ensure(BK(),YM()),mark=k=>Core.mark(BK(),YM(),k,SET());if(has('ask'))mark('printed');if(has('claim')&&!PAY().missing.length&&!crew().some(p=>dutyDays(p.id).some(d=>Core.iso(YM(),d)>=iso0())))mark('claimed');App.save();
 el('msg').textContent='';return true}
const store=()=>{const b=BK(),m=Core.ensure(b,YM()),k=SET()||'all';return m.doc[k]||(m.doc[k]={})};
/* เลขคำสั่งที่ใส่ตอนเลือก ทุกคน ใช้กับใบทีละชุดด้วย ถ้าชุดนั้นยังไม่ได้ใส่เอง */
const shared=()=>{const{orderNo,orderDate}=SET()&&Core.month(BK(),YM()).doc.all||{};return{orderNo,orderDate}};
const iso0=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
/* เติมช่องจากที่จำไว้ของเดือนและชุดนั้น · วันที่ขออนุมัติตั้งต้นวันนี้เฉพาะก่อนเริ่มเดือน (ขอหลังขึ้นเวรไม่ได้) วันที่ขอเบิกตั้งต้นวันนี้เมื่อจบเดือนแล้ว */
function load(){const s={...store()},A=shared();for(const k in A)if(!s[k]&&A[k])s[k]=A[k];const sg=BK().sign||(BK().sign={});for(const k of FIELD)el(k).value=s[k]!==undefined?s[k]:k==='askDate'&&iso0().slice(0,7)<YM()||k==='claimDate'&&iso0().slice(0,7)>YM()?iso0():'';for(const k of SIGN)el(k).value=sg[k]!==undefined?sg[k]:SIGN0[k]||''}
/* ปี 2 หลัก (70 = พ.ศ. 2570) แปลงเมื่อออกจากช่อง ไม่แปลงระหว่างพิมพ์ เพราะปี 4 หลักก็ผ่านช่วง 2 หลัก */
form.addEventListener('focusout',e=>{const t=e.target,y=t.type==='date'?+t.value.slice(0,4):0;if(y>0&&y<100){t.value=String(1957+y)+t.value.slice(4);t.dispatchEvent(new Event('input',{bubbles:true}))}});
form.addEventListener('input',e=>{const t=e.target;if(t.name==='doc'){cur=1}else if(t.name==='set'){cur=1;load()}else if(FIELD.includes(t.id)){store()[t.id]=t.value;App.save()}else if(SIGN.includes(t.id)){BK().sign[t.id]=t.value;
 /* เลือกชื่อจากรายชื่อ ใส่ตำแหน่งให้ด้วย */
 const p=['sup','rev'].includes(t.id)&&BK().people.find(p=>p.name===t.value.trim());if(p&&p.pos)BK().sign[t.id+'Pos']=el(t.id+'Pos').value=p.pos;App.save()}el('msg').textContent='';sync();redraw()});
const turn=d=>{cur+=d;flip();draw()};el('prev').addEventListener('click',()=>turn(-1));el('next').addEventListener('click',()=>turn(1));
const fakeSigners=()=>['sup','rev','dir'].filter(k=>Core.fake(val(k)));
const Docs={fakeSigners,show(){const b=BK(),was=SET(),fac=b.kind==='factory';for(const v of['ask','claim','pre','post']){const i=document.querySelector('[name=doc][value='+v+']');i.closest('label').hidden=!fac;if(!fac&&i.checked)document.querySelector('[name=doc][value=roster]').checked=true}
 const sets=[{id:'',name:'ทุกคน'},...(b.sets.length>1?b.sets:[])];el('sets').innerHTML=sets.map((s,i)=>'<label><input type="radio" name="set" value="'+esc(s.id)+'"'+((sets.some(x=>x.id===was)?s.id===was:!i)?' checked':'')+'>'+esc(s.name)+'</label>').join('');
 el('names').replaceChildren(...b.people.filter(p=>p.name&&!Core.fake(p.name)).map(p=>new Option('',p.name)));
 cur=1;load();sync();draw()}};
window.Docs=Docs;boot();if(!el('v-docs').hidden)Docs.show();
