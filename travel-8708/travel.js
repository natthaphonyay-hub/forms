'use strict';
/* ใบเบิกค่าใช้จ่ายในการเดินทางไปราชการ แบบ 8708
   หน้า 1-2 = ส่วนที่ 1 · หน้า 3 = ส่วนที่ 2 (แนวนอน) · หน้า 4 เป็นต้นไป = ใบรับรองแทนใบเสร็จ คนละใบ
   การนับวัน: พระราชกฤษฎีกาค่าใช้จ่ายในการเดินทางไปราชการ พ.ศ. 2526 มาตรา 16
   อัตรา เพดานที่พัก และการนับวันของงานอบรม อยู่ ../travel-rules.js */
const TR=TravelRules,capNow=how=>TR.cap(el('kind').value,el('level').value,how,el('course').value);
const KEEP=['fullname','position'],Z=15,MR5=[1,2,3,4,5],IT=[1,2,3,4,5,6,7,8,9,10],IK=['d','t','k','x','a','w'];
const moreText=()=>'เรียน '+(val('boss')||'ยังไม่ใส่')+' สังกัด '+(val('org')||'ยังไม่ใส่');
const now=new Date();el('date').value=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
const shownM=()=>MR5.filter(i=>!el('mate'+i).hidden),mates=()=>shownM().filter(i=>val('m'+i+'n'));
const shown=()=>IT.filter(i=>!el('row'+i).hidden),filled=()=>shown().filter(i=>val('x'+i)||val('a'+i));
/* เวลา: รับ 0600 6.00 06:00 6 คืนนาที หรือ null */
const mins=id=>{const m=arNum(val(id)).replace(/\s*น\.?$/,'').match(/^(\d{1,2})(?:[.:]?(\d{2}))?$/);if(!m||+m[1]>24||+(m[2]||0)>59||+m[1]===24&&+m[2])return null;return m[1]*60+ +(m[2]||0)};
const clock=id=>{const m=mins(id);return m===null?'':String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')};
const num=id=>{const v=arNum(val(id));return v===''?0:/^\d+(\.\d+)?$/.test(v)?+v:null};
const gap=(a,b)=>Math.round((utc(b)-utc(a))/864e5);
/* เวลาเดินทางทั้งหมด และจำนวนวันที่นับได้ตามมาตรา 16 */
function trip(){const a=el('go').value,b=el('back').value,x=mins('goH'),y=mins('backH');if(!a||!b||x===null||y===null)return null;
 const t=gap(a,b)*1440+y-x;if(t<=0)return{bad:true};const d=Math.floor(t/1440),r=t%1440,over=a!==b,s=TR.span({go:a,goH:x,back:b,backH:y,from:a,to:b,stay:over&&el('dayTrip').checked?'home':''});
 return{d,h:Math.floor(r/60),m:r%60,over,days:TR.days(el('kind').value,s.one,s.over)*s.trips}}
let ownDays=false; /* ผู้ใช้แก้จำนวนวันเอง */
function calc(){
 const M=mates(),rate=satang('rate')||0,days=num('days')||0,meals=num('meals')||0,al=Math.max(0,Math.round(rate*days-rate/3*meals)),stay=el('stay').value,nights=stay?num('nights')||0:0;
 const P=[{n:val('fullname'),p:val('position'),k:0},...M.map(i=>({n:val('m'+i+'n'),p:val('m'+i+'p'),k:i}))].map(p=>({...p,al,night:stay?satang('h'+p.k)||0:0,tr:0,ot:0,cert:[]}));
 for(const p of P)p.lod=Math.round(p.night*nights);
 for(const i of filled()){const s=satang('a'+i)||0,k=el('k'+i).value,one=P.length>1&&el('w'+i).value==='one';
  for(const p of one?[P[0]]:P){p[k[0]==='t'?'tr':'ot']+=s;if(k[1]==='n')p.cert.push({i,s,note:one?(P.length===2?(k[0]==='t'?'เดินทางพร้อมกับ':'จ่ายรวมกับ')+P[1].n:'จ่ายรวม '+P.length+' คน'):''})}}
 const T={al:0,lod:0,tr:0,ot:0,sum:0};for(const p of P){p.sum=p.al+p.lod+p.tr+p.ot;for(const k in T)T[k]+=p[k]}
 return{P,T,days,meals,nights,stay,rate}}
const certs=()=>calc().P.filter(p=>p.cert.length),PAGES=()=>3+certs().length;
let cur=1;
const D='........................';
const line=(x1,y1,x2,y2,w=.8)=>{note({k:'line',x1,y1,x2,y2,w});g.lineWidth=w;g.lineCap='butt';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
const T=(t,x,y,o)=>ink(t,x,y,{z:Z,...o});
const cut=s=>money(s).replace(/\.00$/,''),dash=s=>s?money(s):'-';
/* ช่องเส้นประ ตัวหนังสือย่อให้พอดี */
function fld(id,t,x1,x2,y,a){dots(x1,x2,y);if(!t)return;let z=Z;while(z>10.5&&width(t,z)>x2-x1-4)z-=.3;if(id&&width(t,z)>x2-x1-4)overflow.add(id);if(a==='right')ink(t,x2-3,y,{z,a});else if(a)ink(t,(x1+x2)/2,y,{z,a});else ink(t,x1+3,y,{z})}
/* เรียง 1 บรรทัด: ข้อความ = คำในแบบ · {id,t,w} = ช่องกว้างคงที่ · {id,t,f} = ช่องยืดตามสัดส่วน · {on} = ช่องติ๊ก */
function seq(y,parts,x=L,end=R){const G=3,fix=parts.reduce((s,p)=>s+(typeof p==='string'?width(p,Z):'on'in p?14:p.w||0),0)+G*(parts.length-1),flex=parts.reduce((s,p)=>s+(p.f||0),0),u=flex?(end-x-fix)/flex:0;
 for(const p of parts){if(typeof p==='string'){T(p,x,y);x+=width(p,Z)+G}else if('on'in p){box(x+4,y,p.on);x+=14+G}else{const w=p.w||p.f*u;fld(p.id,p.t,x,x+w,y,p.a);x+=w+G}}}
/* ตัดข้อความเป็นหลายบรรทัด บรรทัดแรกกว้าง w1 ที่เหลือ w2 */
const parts2=t=>pieces(t).reduce((o,p)=>{if(['โรงพยาบาล','อิมแพ็ค','เดินทาง'].includes((o.at(-1)||'')+p))o[o.length-1]+=p;else o.push(p);return o},[]);
function flow(t,w1,w2,z){const O=[''];for(const p of parts2(t)){if(width(O.at(-1)+p,z)>(O.length===1?w1:w2)&&O.at(-1))O.push(p.trimStart());else O[O.length-1]+=p}return O}
function multi(id,label,t,y,max,LH){const x=L+width(label,Z)+3;let z=Z,O;for(;;z-=.3){O=flow(t,R-x-6,R-L-6,z);if(O.length<=max||z<11)break}if(O.length>max){overflow.add(id);O=O.slice(0,max)}
 T(label,L,y);O.forEach((s,i)=>{dots(i?L:x,R,y+i*LH);if(s)ink(s,(i?L:x)+3,y+i*LH,{z})});return y+O.length*LH}
/* ตาราง: วาดลงใบ และเป็นตารางจริงใน Word · ช่อง {t:ข้อความหรือหลายบรรทัด,s:กินกี่คอลัมน์,a,z,b,v:'r' เริ่มรวมแนวตั้ง,vh:สูงรวม | 'c' ช่องที่ถูกรวม} */
function grid(C,top,rows){const LHZ=z=>z*1.22,bottom=top+rows.reduce((s,r)=>s+r.h,0);
 const arr=c=>c.t==null||c.t===''?[]:Array.isArray(c.t)?c.t:[c.t];
 if(REC)note({k:'table',y:top+1,top,bottom,xml:left=>{const B=['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="6" w:space="0" w:color="000000"/>').join('');
  return'<w:tbl><w:tblPr><w:tblW w:w="'+tw(C.at(-1)-C[0])+'" w:type="dxa"/><w:tblInd w:w="'+tw(C[0]-left)+'" w:type="dxa"/><w:tblBorders>'+B+'</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="60" w:type="dxa"/><w:right w:w="60" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+C.slice(1).map((x,i)=>'<w:gridCol w:w="'+tw(x-C[i])+'"/>').join('')+'</w:tblGrid>'
  +rows.map(r=>{let i=0;return'<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="'+tw(r.h)+'" w:hRule="exact"/></w:trPr>'+r.c.map(c=>{const s=c.s||1,w=C[i+s]-C[i];i+=s;const z=c.z||13.5,P=x=>'<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="'+tw(LHZ(z))+'" w:lineRule="exact"/><w:jc w:val="'+(c.a||'left')+'"/></w:pPr>'+(x?run(x,{z,b:c.b}):'')+'</w:p>';
   return'<w:tc><w:tcPr><w:tcW w:w="'+tw(w)+'" w:type="dxa"/>'+(s>1?'<w:gridSpan w:val="'+s+'"/>':'')+(c.v?'<w:vMerge'+(c.v==='r'?' w:val="restart"':'')+'/>':'')+'<w:vAlign w:val="center"/></w:tcPr>'+(c.v==='c'?P(''):arr(c).map(P).join('')||P(''))+'</w:tc>'}).join('')+'</w:tr>'}).join('')+'</w:tbl>'}});
 else{let y=top;for(const r of rows){let i=0;for(const c of r.c){const s=c.s||1,x=C[i],e=C[i+s],z=c.z||13.5,O=arr(c),h=c.vh||r.h;i+=s;line(x,y,x,y+r.h);if(c.v!=='c'){line(x,y,e,y);
   O.forEach((t,k)=>ink(t,c.a==='center'?(x+e)/2:c.a==='right'?e-4:x+4,y+(h-O.length*LHZ(z))/2+LHZ(z)*(k+.77),{z,b:c.b,a:c.a}))}}y+=r.h}
  line(C[0],bottom,C.at(-1),bottom);line(C.at(-1),top,C.at(-1),bottom)}
 return bottom}
/* ข้อความในช่องตาราง: ตัดบรรทัด แล้วย่อเมื่อเกิน max บรรทัด */
function cell(id,t,w,z,max){let O;for(;;z-=.4){O=flow(t,w-9,w-9,z);if(O.length<=max&&O.every(s=>width(s,z)<=w-8))return{t:O,z};if(z<10){if(id)overflow.add(id);return{t:O.slice(0,max),z}}}}

function draw(full,page=cur){return page===1?front(full):page===2?second(full):page===3?part2(full):cert(full,certs()[page-4])}
function front(full){
 sheet(full);const c=calc(),t=c.T,group=c.P.length>1,tr=trip(),H=21.6,dayT=c.days?String(c.days).replace('.5',' วันครึ่ง').replace(/^0 วันครึ่ง/,'ครึ่ง'):'';let y=50;
 seq(y,['สัญญาเงินยืมเลขที่',{id:'loanNo',t:val('loanNo'),f:1},'วันที่',{t:thai(el('loanD').value),f:1}],L,455);T('ส่วนที่ 1',R,y,{a:'right'});y+=H;
 const la=satang('loanAmt');seq(y,['ชื่อผู้ยืม',{id:'loanBy',t:val('loanBy'),f:1.6},'จำนวนเงิน',{t:la?money(la):'',f:1,a:'center'},'บาท'],L,455);T('แบบ 8708',R,y,{a:'right'});
 ink('ใบเบิกค่าใช้จ่ายในการเดินทางไปราชการ',297.6,y+=34,{z:18,b:1,a:'center'});
 seq(y+=30,['ที่ทำการ',{id:'org',t:val('org'),f:1}],340);seq(y+=H,['วันที่',{t:thai(el('date').value),f:1}],340);
 T('เรื่อง   ขออนุมัติเบิกค่าใช้จ่ายในการเดินทางไปราชการ',L,y+=H);T('เรียน   '+(val('boss')||D),L,y+=H);
 seq(y+=29,['ตามคำสั่ง/บันทึก ที่',{id:'ref',t:val('ref'),f:1.2},'ลงวันที่',{t:thai(el('refD').value),f:1},'ได้อนุมัติให้'],L+42);
 seq(y+=H,['ข้าพเจ้า',{id:'fullname',t:val('fullname'),f:1.1},'ตำแหน่ง',{id:'position',t:val('position'),f:1}]);
 seq(y+=H,['สังกัด',{id:'org',t:val('org')?val('org')+(val('amp')?' อำเภอ'+val('amp'):'')+(val('prov')?' จังหวัด'+val('prov'):''):'',f:1}]);y+=H;
 if(group)y=multi('m1n','พร้อมด้วย',c.P.slice(1).map(p=>p.n).join('  '),y,2,H);
 y=multi('job','เดินทางไปปฏิบัติราชการ',val('job'),y,3,H);
 const place=(a,id,d,h)=>{const v=el(id).value;seq(y,[a,{on:v==='บ้านพัก'},'บ้านพัก',{on:v==='สำนักงาน'},'สำนักงาน',{on:false},'ประเทศไทย','วันที่',{t:thai(el(d).value),f:1},'เวลา',{t:clock(h),w:38,a:'center'},'น.']);y+=H};
 place('โดยออกเดินทางจาก','out','go','goH');place('และกลับถึง','home','back','backH');
 seq(y,['รวมเวลาไปราชการครั้งนี้',{t:tr&&!tr.bad?String(tr.d):'',w:60,a:'center'},'วัน',{t:tr&&!tr.bad?String(tr.h):'',w:60,a:'center'},'ชั่วโมง'+(tr&&tr.m?' '+tr.m+' นาที':'')],L,R);
 seq(y+=27,['ข้าพเจ้าขอเบิกค่าใช้จ่ายในการเดินทางไปราชการสำหรับ',{on:!group},'ข้าพเจ้า',{on:group},'คณะเดินทาง   ดังนี้'],L+42);
 const men=group?' '+c.P.length+' คน':'',cost=(p,s)=>{seq(y+=H,p,L,392);T('รวม',400,y);fld('',t.sum?dash(s):'',422,512,y,'right');T('บาท',R,y,{a:'right'})};
 cost(['ค่าเบี้ยเลี้ยงเดินทางประเภท',{t:t.al?cut(c.rate)+' บาท/วัน'+men+(c.meals?' หัก '+c.meals+' มื้อ':''):'',f:1},'จำนวน',{t:t.al?dayT.replace(/ วันครึ่ง/,'.5'):'',w:34,a:'center'},'วัน'],t.al);
 cost(['ค่าเช่าที่พักประเภท',{t:t.lod?c.stay+men:'',f:1},'จำนวน',{t:t.lod?String(c.nights):'',w:34,a:'center'},'คืน'],t.lod);
 cost(['ค่าพาหนะ',{f:1}],t.tr);cost(['ค่าใช้จ่ายอื่น',{f:1}],t.ot);
 y+=H;T('รวมเงินทั้งสิ้น',414,y,{a:'right',b:1});fld('',t.sum?money(t.sum):'',422,512,y,'right');T('บาท',R,y,{a:'right'});
 seq(y+=H,['จำนวนเงิน (ตัวอักษร)',{t:t.sum?baht(t.sum):'',f:1}]);
 seq(y+=29,['ข้าพเจ้าขอรับรองว่ารายการที่กล่าวมาข้างต้นเป็นความจริง และหลักฐานการจ่ายที่ส่งมาด้วย'],L+42);
 seq(y+=H,['จำนวน',{t:val('docs'),w:60,a:'center'},'ฉบับ รวมทั้งจำนวนเงินที่ขอเบิกถูกต้องตามกฎหมายทุกประการ']);
 seq(y+=42,['ลงชื่อ',{f:1},'ผู้ขอรับเงิน'],300);nameLine(val('fullname'),397,y+=H,180);seq(y+=H,['ตำแหน่ง',{id:'position',t:val('position'),f:1}],300,484);return y}
function nameLine(t,x,y,max){if(!t){T('( '+D+D+' )',x,y,{a:'center'});return}let z=Z;while(z>10.5&&width('( '+t+' )',z)>max)z-=.3;ink('( '+t+' )',x,y,{z,a:'center'})}
/* กลุ่มเซ็น: ลงชื่อ (ชื่อ) ตำแหน่ง วันที่ */
function sign(x,e,y,H,{who='',n='',p='',d=''}={}){seq(y,['ลงชื่อ',{f:1},...(who?[who]:[])],x,e);nameLine(n,(x+e)/2,y+H,e-x);seq(y+H*2,['ตำแหน่ง',{t:p,f:1}],x,e);seq(y+H*3,['วันที่',{t:d,f:1}],x,e);return y+H*3}
function second(full){
 sheet(full);const c=calc(),s=c.T.sum,solo=c.P.length<2,H=23,m=L+(R-L)*.52,a=62;T('- 2 -',297.6,44,{a:'center'});
 T('ได้ตรวจสอบหลักฐานการเบิกจ่ายเงินที่แนบถูกต้องแล้ว',L+6,a+20);T('อนุมัติให้จ่ายได้',m+8,a+20);T('เห็นควรอนุมัติให้เบิกจ่ายได้',L+6,a+20+H);
 let y=a+20+H*2+20;sign(L+6,m-10,y,H);sign(m+8,R-6,y,H);const b=y+H*3+14;
 line(L,a,R,a);line(L,b,R,b);line(L,a,L,b);line(R,a,R,b);line(m,a,m,b);
 seq(y=b+34,['ได้รับเงินค่าใช้จ่ายในการเดินทางไปราชการ จำนวน',{t:s?money(s):'',f:1,a:'center'},'บาท'],L+42);
 seq(y+=H,['(',{t:s?baht(s):'',f:1,a:'center'},') ไว้เป็นการถูกต้องแล้ว']);
 y+=38;sign(L,m-14,y,H,solo?{who:'ผู้รับเงิน',n:val('fullname'),p:val('position')}:{who:'ผู้รับเงิน'});y=sign(m+4,R,y,H,{who:'ผู้จ่ายเงิน'});
 seq(y+=H,['จากเงินยืมตามสัญญาเลขที่',{id:'loanNo',t:val('loanNo'),f:1},'วันที่',{t:thai(el('loanD').value),f:1}]);
 line(L,y+=18,R,y,1.2);
 const go=el('go').value,bk=el('back').value,at=id=>el(id).value==='สำนักงาน'?val('org')||'สำนักงาน':'บ้านพัก',tm=id=>clock(id)?' เวลา '+clock(id)+' น.':'';
 const auto=go&&bk?'เดินทางออกจาก'+at('out')+' วันที่ '+thai(go)+tm('goH')+(val('job')?' เพื่อ'+val('job').replace(/^เพื่อ/,''):'')+' เมื่อเสร็จสิ้นภารกิจแล้วเดินทางกลับถึง'+at('home')+' วันที่ '+thai(bk)+tm('backH'):'';
 y=multi('memo','หมายเหตุ',[auto,val('memo')].filter(Boolean).join(' '),y+26,7,H)-H;
 line(L,y+=18,R,y,1.2);T('คำชี้แจง',L,y+=24,{b:1,z:14});y+=2;
 ['กรณีเดินทางเป็นหมู่คณะและจัดทำใบเบิกค่าใช้จ่ายรวมฉบับเดียวกัน หากระยะเวลาในการเริ่มต้นและสิ้นสุดการเดินทางของแต่ละบุคคลแตกต่างกัน ให้แสดงรายละเอียดของวันเวลาที่แตกต่างกันของบุคคลนั้นในช่องหมายเหตุ',
  'กรณียื่นขอเบิกค่าใช้จ่ายรายบุคคล ให้ผู้ขอรับเงินเป็นผู้ลงลายมือชื่อผู้รับเงินและวันเดือนปีที่รับเงิน กรณีที่มีการยืมเงิน ให้ระบุวันที่ที่ได้รับเงินยืม เลขที่สัญญายืมและวันที่อนุมัติเงินยืมด้วย',
  'กรณีที่ยื่นขอเบิกค่าใช้จ่ายรวมเป็นหมู่คณะ ผู้ขอรับเงินมิต้องลงลายมือชื่อในช่องผู้รับเงิน ทั้งนี้ ให้ผู้มีสิทธิแต่ละคนลงลายมือชื่อผู้รับเงินในหลักฐานการจ่ายเงิน (ส่วนที่ 2)']
 .forEach((t,i)=>{ink((i+1)+'.',L+14,y+=17,{z:13});flow(t,R-L-30,R-L-30,13).forEach((s,k)=>ink(s,L+28,y+=k?17:0,{z:13}))});return y}
function part2(full){
 sheet(full,true);const c=calc(),t=c.T,X=421;
 ink('หลักฐานการจ่ายเงินค่าใช้จ่ายในการเดินทางไปราชการ',X,44,{z:17,b:1,a:'center'});T('ส่วนที่ 2',812,44,{a:'right'});
 seq(67,['ชื่อส่วนราชการ',{id:'org',t:val('org'),f:1.6},'อำเภอ',{id:'amp',t:val('amp'),f:1},'จังหวัด',{id:'prov',t:val('prov'),f:1.2}],150,690);T('แบบ 8708',812,67,{a:'right'});
 const d=el('date').value?utc(el('date').value):null;
 seq(90,['ประกอบใบเบิกค่าใช้จ่ายในการเดินทางของ',{id:'fullname',t:val('fullname'),f:2},'ลงวันที่',{t:d?String(d.getUTCDate()):'',w:34,a:'center'},'เดือน',{t:d?MONTHS[d.getUTCMonth()]:'',f:1,a:'center'},'พ.ศ.',{t:d?String(d.getUTCFullYear()+543):'',w:44,a:'center'}],100,740);
 const W=[28,130,106,58,60,60,62,64,80,62,72],C=[30];W.forEach(w=>C.push(C.at(-1)+w));const h1=22,h2=22,ct=(t,o)=>({t,a:'center',...o}),V=(t)=>ct(t,{v:'r',vh:h1+h2}),v={v:'c'},M=s=>({t:s?money(s):'-',a:'right'});
 const rows=[{h:h1,c:[V(['ลำดับ','ที่']),V('ชื่อ'),V('ตำแหน่ง'),ct('ค่าใช้จ่าย',{s:4}),V('รวม'),V(['ลายมือชื่อ','ผู้รับเงิน']),V(['วัน เดือน ปี','ที่รับเงิน']),V('หมายเหตุ')]},{h:h2,c:[v,v,v,ct('ค่าเบี้ยเลี้ยง'),ct('ค่าเช่าที่พัก'),ct('ค่าพาหนะ'),ct('ค่าใช้จ่ายอื่น',{z:13}),v,v,v,v]}];
 c.P.forEach((p,i)=>{const rz=c.P.length>4?11:12,n=cell(p.k?'m'+p.k+'n':'fullname',p.n,W[1],13.5,2),q=cell(p.k?'m'+p.k+'p':'position',p.p,W[2],13.5,2),r=[];if(p.al)r.push(cut(c.rate)+' x '+c.days+' วัน');if(p.al&&c.meals)r.push('หัก '+c.meals+' มื้อ');if(p.lod)r.push(cut(p.night)+' x '+c.nights+' คืน');
  rows.push({h:Math.max(30,Math.max(n.t.length,q.t.length)*16.5+6,r.length*rz*1.22+5),c:[ct(i+1),n,q,M(p.al),M(p.lod),M(p.tr),M(p.ot),M(p.sum),{},{},{t:r,z:rz}]})});
 rows.push({h:25,c:[{t:'รวมเงิน',s:3,a:'right',b:1},M(t.al),M(t.lod),M(t.tr),M(t.ot),{...M(t.sum),b:1},cell('loanNo','ตามสัญญาเงินยืมเลขที่ '+(val('loanNo')||'..................')+' วันที่ '+(el('loanD').value?shortD(el('loanD').value):'.................'),W[8]+W[9]+W[10],12.5,1)]});rows.at(-1).c.at(-1).s=3;
 let y=grid(C,106,rows)+26;seq(y,['จำนวนเงินรวมทั้งสิ้น (ตัวอักษร)',{t:t.sum?baht(t.sum):'',f:1}],30,520);
 const e=sign(600,812,y+=24,20,{who:'ผู้จ่ายเงิน'});
 ink('คำชี้แจง',30,y,{z:13,b:1});let k=y;['ค่าเบี้ยเลี้ยงและค่าเช่าที่พักให้ระบุอัตราวันละและจำนวนวันที่ขอเบิกของแต่ละบุคคลในช่องหมายเหตุ','ให้ผู้มีสิทธิแต่ละคนเป็นผู้ลงลายมือชื่อผู้รับเงินและวันเดือนปีที่ได้รับเงิน กรณีเป็นการรับจากเงินยืม ให้ระบุวันที่ที่ได้รับจากเงินยืม','ผู้จ่ายเงินหมายถึงผู้ที่ขอยืมเงินจากทางราชการและจ่ายเงินยืมนั้นให้แก่ผู้เดินทางแต่ละคน เป็นผู้ลงลายมือชื่อผู้จ่ายเงิน'].forEach((s,i)=>{let z=13;while(width(s,z)>488)z-=.2;ink((i+1)+'.',78,k,{z:13});ink(s,90,k,{z});k+=20});return e}
const shortD=s=>{const d=utc(s);return d.getUTCDate()+'/'+(d.getUTCMonth()+1)+'/'+(d.getUTCFullYear()+543)};
function cert(full,p){
 sheet(full);if(!p)return 0;const C=[L,L+88,L+318,L+392,R],ct=t=>({t,a:'center'}),sum=p.cert.reduce((s,x)=>s+x.s,0);
 ink('ใบรับรองแทนใบเสร็จรับเงิน',297.6,56,{z:18,b:1,a:'center'});seq(82,['ส่วนราชการ',{id:'org',t:(val('org')+(val('amp')?' อำเภอ'+val('amp'):'')).trim(),f:1.5},'จังหวัด',{id:'prov',t:val('prov'),f:1}],100,495);
 let rows,h;for(let z=14.5;;z-=.5){rows=[{h:26,c:[ct('วัน เดือน ปี'),ct('รายละเอียดรายจ่าย'),ct('จำนวนเงิน (บาท)'),ct('หมายเหตุ')]}];
  for(const x of p.cert){const d=[el('d'+x.i).value?shortM(el('d'+x.i).value):'',clock('t'+x.i)?'เวลา '+clock('t'+x.i)+' น.':''].filter(Boolean),t=cell('x'+x.i,val('x'+x.i),230,z,4),n=cell('',x.note,R-L-392,Math.min(z,12.5),3);
   rows.push({h:Math.max(d.length*z*1.22,t.t.length*t.z*1.22,n.t.length*n.z*1.22)+9,c:[{t:d,z},t,{t:money(x.s),a:'right',z},n]})}
  rows.push({h:26,c:[{},{t:'รวมทั้งสิ้น',a:'center',b:1},{t:money(sum),a:'right',b:1},{}]});h=rows.reduce((s,r)=>s+r.h,0);if(h<=510||z<=10)break}
 let y=grid(C,102,rows)+32;seq(y,['รวมทั้งสิ้น (ตัวอักษร)',{t:sum?baht(sum):'',f:1}]);
 seq(y+=32,['ข้าพเจ้า',{t:p.n,f:1.1},'ตำแหน่ง',{t:p.p,f:1}],L+42);
 T('ขอรับรองว่า รายจ่ายข้างต้นนี้ไม่อาจเรียกใบเสร็จรับเงินจากผู้รับได้ และข้าพเจ้าได้จ่ายไปในงานของราชการโดยแท้',L,y+=22,{z:14.4});
 seq(y+=46,['ลงชื่อ',{f:1}],300,500);nameLine(p.n,410,y+=22,190);seq(y+=22,['วันที่',{t:thai(el('date').value),f:1}],300,500);return y}
const shortM=s=>{const d=utc(s);return d.getUTCDate()+' '+['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'][d.getUTCMonth()]+' '+(d.getUTCFullYear()+543)};

const NEED={fullname:'กรอกชื่อผู้ขอเบิก',position:'กรอกตำแหน่ง',job:'กรอกเรื่องที่ไปราชการ',go:'เลือกวันที่ออกเดินทาง',goH:'กรอกเวลาออก',back:'เลือกวันที่กลับถึง',backH:'กรอกเวลากลับถึง',boss:'กรอกว่าเรียนใคร',org:'กรอกสังกัด',prov:'กรอกจังหวัด'};
const ALL=['fullname','position',...MR5.flatMap(i=>['m'+i+'n','m'+i+'p']),'ref','job','go','goH','back','backH','rate','days','meals','nights','h0',...MR5.map(i=>'h'+i),...IT.flatMap(i=>['d','t','x','a'].map(k=>k+i)),'loanNo','loanBy','loanAmt','docs','memo','boss','org','amp','prov'];
function check(){
 clearTimeout(timer);const e={},over=new Set();for(let p=1;p<=PAGES();p++){draw(false,p);overflow.forEach(i=>over.add(i))}cur=1;flip();draw();
 for(const i in NEED)if(!val(i))e[i]=NEED[i];const BAD='กรอกตัวเลข เช่น 1,500 หรือ 1500.50',cash=(id,must)=>{const s=satang(id);if(!val(id)){if(must)e[id]=must}else if(s===null)e[id]=BAD;else if(must&&!s)e[id]='จำนวนเงินต้องมากกว่า 0';else if(s>999999999)e[id]='เกิน 9,999,999.99 บาท โปรดตรวจตัวเลข'};
 for(const i of['goH','backH'])if(val(i)&&mins(i)===null)e[i]='กรอกเวลา เช่น 0600 หรือ 17.30';
 const t=trip();if(t&&t.bad)e[el('go').value===el('back').value?'backH':'back']='เวลากลับต้องหลังเวลาออก';
 for(const i of shownM()){if(!val('m'+i+'n'))e['m'+i+'n']='กรอกชื่อ หรือกดลบแถวนี้';else if(!val('m'+i+'p'))e['m'+i+'p']='กรอกตำแหน่ง'}
 cash('rate');cash('loanAmt');if(num('days')===null||num('days')*2%1)e.days='กรอกจำนวนวัน เช่น 2 หรือ 2.5';for(const i of['meals','docs'])if(!/^\d*$/.test(arNum(val(i))))e[i]='กรอกเป็นจำนวนเต็ม';
 if(el('stay').value){if(!(num('nights')>0)||num('nights')%1)e.nights='กรอกจำนวนคืน';cash('h0');const K=[0,...mates()];for(const i of K)cash('h'+i);if(!K.some(i=>satang('h'+i))&&!e.h0)e.h0='กรอกค่าที่พักต่อคืน'}
 for(const i of filled()){if(!val('x'+i))e['x'+i]='กรอกรายละเอียด';cash('a'+i,'กรอกจำนวนเงิน');if(!el('d'+i).value&&el('k'+i).value[1]==='n')e['d'+i]='เลือกวันที่จ่าย';if(val('t'+i)&&mins('t'+i)===null)e['t'+i]='กรอกเวลา เช่น 0600'}
 if(!calc().T.sum&&!Object.keys(e).length)e.a1='ยังไม่มียอดเงินที่ขอเบิก';
 over.forEach(i=>{if(i&&!e[i]&&ALL.includes(i))e[i]='ข้อความยาวเกินช่องในใบ โปรดย่อให้สั้นลง'});
 return report(e,ALL)}
function flip(){const n=PAGES();if(cur>n)cur=n;const p=cur>3?certs()[cur-4]:null;el('flipT').textContent='หน้า '+cur+' จาก '+n+' '+(cur<3?'ใบเบิก':cur===3?'หลักฐานการจ่ายเงิน':'ใบรับรองแทนใบเสร็จ'+(n>4&&p.n?' '+p.n:''));el('prev').disabled=cur<2;el('next').disabled=cur>=n}
function warnings(c,t){const W=[],go=el('go').value,bk=el('back').value,train=TR.isTrain(el('kind').value),lump=c.stay==='เหมาจ่าย',cap=capNow(lump?'lump':'one'),b=s=>money(s).slice(0,-3);
 if(lump&&train)W.push('งานอบรมหรืองานจัดงาน เบิกที่พักแบบเหมาจ่ายไม่ได้ ต้องจ่ายจริงและมีใบเสร็จ');
 else if(c.stay&&c.P.some(p=>p.night>cap))W.push('ค่าที่พักเกินคืนละ '+b(cap)+' บาท ซึ่งเป็นเพดาน'+(lump?'เหมาจ่าย':'ห้องพักคนเดียว (พักคู่คนละ '+b(capNow('two'))+' บาท)')+(train?'ของงานอบรม':'ของระดับนี้')+' ส่วนเกินต้องจ่ายเอง เว้นแต่ได้รับอนุมัติเพิ่ม');
 if(c.stay&&go&&bk&&c.nights>Math.max(0,gap(go,bk)))W.push('จำนวนคืนที่พักมากกว่าจำนวนคืนที่เดินทาง');
 if(t&&!t.bad&&c.days>t.days)W.push('เบี้ยเลี้ยง '+c.days+' วัน มากกว่าที่นับได้ '+t.days+' วัน');
 const no=shownM().length-mates().length;if(no)W.push('ยังไม่ใส่ชื่อผู้ร่วมเดินทาง '+no+' คน ยอดรวมจึงยังไม่นับส่วนของคนนั้น');
 const o=filled().filter(i=>{const d=el('d'+i).value;return d&&go&&bk&&(d<go||d>bk)});if(o.length)W.push('วันที่ของรายการที่ '+o.join(' ')+' อยู่นอกช่วงเดินทาง');
 return W}
function sync(){
 const t=trip(),group=shownM().length>0;if(!ownDays)el('days').value=t&&!t.bad?String(t.days):'';
 el('count').textContent=t?t.bad?'เวลากลับต้องหลังเวลาออก':'เดินทางรวม '+t.d+' วัน '+t.h+' ชั่วโมง'+(t.m?' '+t.m+' นาที':'')+' นับเบี้ยเลี้ยงได้ '+t.days+' วัน'+(ownDays?' (แก้เองอยู่ ลบตัวเลขเพื่อกลับไปใช้ค่าที่นับให้)':''):'กรอกวันและเวลาเดินทาง เว็บนับจำนวนวันให้';
 el('courseF').hidden=!TR.isTrain(el('kind').value);el('homeF').hidden=!t||t.bad||!t.over;
 for(const k of['go','back','refD','loanD','date'])el(k+'T').textContent=thai(el(k).value,true);
 const stay=!!el('stay').value;el('mates').hidden=!group;el('nightsF').hidden=el('h0F').hidden=el('stayT').hidden=!stay;el('lodM').hidden=!stay||!group;
 el('h0K').textContent=group?'ผู้ขอเบิก':'';for(const i of MR5){const on=!el('mate'+i).hidden;el('h'+i+'F').hidden=!on;el('h'+i+'K').textContent=val('m'+i+'n')||'ผู้ร่วมเดินทางคนที่ '+i}
 for(const i of IT)el('w'+i+'F').hidden=!group;
 const c=calc(),s=c.T,la=satang('loanAmt');el('sum').innerHTML='รวม <b>'+money(s.sum)+'</b> บาท'+(s.sum?' <span class="nb">('+baht(s.sum)+')</span>':'')+'<br><small>เบี้ยเลี้ยง '+money(s.al)+' ที่พัก '+money(s.lod)+' พาหนะ '+money(s.tr)+' อื่นๆ '+money(s.ot)+(la&&s.sum?'<br>'+(la>s.sum?'ยืมไป '+money(la)+' เหลือคืน '+money(la-s.sum):la<s.sum?'ยืมไป '+money(la)+' เบิกเพิ่มได้ '+money(s.sum-la):'เท่ากับเงินที่ยืมพอดี'):'')+'</small>';
 const W=warnings(c,t);el('warn').hidden=!W.length;el('warn').innerHTML=W.map(w=>'<p>'+w+'</p>').join('');
 el('add').hidden=shown().length>=IT.length;el('addM').hidden=shownM().length>=5;for(const b of form.querySelectorAll('[data-del]'))b.hidden=shown().length<2;flip()}
form.addEventListener('input',e=>{const id=e.target.id;if(id!=='keep')dirty=true;if(id==='days')ownDays=val('days')!=='';
 if(id==='go'&&!el('d1').value)el('d1').value=el('go').value;
 if(id==='stay'&&el('stay').value==='เหมาจ่าย'&&capNow('lump'))for(const i of[0,...shownM()])if(!val('h'+i))el('h'+i).value=money(capNow('lump'));
 if(id==='level'&&['','240','240.00','270','270.00'].includes(val('rate')))el('rate').value=String(TR.LEVEL[el('level').value].rate/100);
 el('msg').textContent='';if(el(id+'-err'))setErr(id);sync();if(id==='keep')remember();redraw()});
form.addEventListener('focusout',e=>{const id=e.target.id;if(/^(a\d+|h\d|loanAmt)$/.test(id)){const s=satang(id);if(s!==null)e.target.value=money(s)}if(/^(goH|backH|t\d+)$/.test(id)&&clock(id))e.target.value=clock(id)});
el('add').addEventListener('click',()=>{const n=shown().length,i=n+1;el('row'+i).hidden=false;el('d'+i).value=el('d'+n).value;sync();el('d'+i).focus()});
el('addM').addEventListener('click',()=>{const i=shownM().length+1;el('mate'+i).hidden=false;if(el('stay').value==='เหมาจ่าย'&&capNow('lump'))el('h'+i).value=money(capNow('lump'));sync();el('m'+i+'n').focus()});
/* ลบแถว: เลื่อนแถวล่างขึ้นมาแทน */
function drop(i,n,keys){for(;i<n;i++)for(const k of keys)el(k(i)).value=el(k(i+1)).value;for(const k of keys){const x=el(k(n));if(x.tagName==='SELECT')x.selectedIndex=0;else x.value=''}ALL.forEach(k=>el(k+'-err')&&setErr(k));dirty=true}
form.addEventListener('click',e=>{const b=e.target.closest('[data-del],[data-delm]');if(!b)return;
 if(b.dataset.del){const n=shown().length,i=+b.dataset.del;drop(i,n,IK.map(k=>j=>k+j));el('row'+n).hidden=true;sync();el('d'+Math.min(i,n-1)).focus()}
 else{const n=shownM().length,i=+b.dataset.delm;drop(i,n,[j=>'m'+j+'n',j=>'m'+j+'p',j=>'h'+j]);el('mate'+n).hidden=true;sync();el('addM').focus()}redraw()});
const turn=d=>{cur+=d;flip();draw()};el('prev').addEventListener('click',()=>turn(-1));el('next').addEventListener('click',()=>turn(1));
const pdfName=()=>'ใบเบิกไปราชการ_'+val('fullname')+'_'+el('go').value;
/* เติมจากแผนไปราชการ (../plan-fill.js) ค่าโดยสารใส่เป็นยอดไปกลับ 1 รายการ ให้แยกเป็นเที่ยวเองตามจริง */
function fromPlan(p,r,put){
 put('kind',p.kind);put('level',p.level==='junior'?'mid':p.level);put('course',p.course);el('dayTrip').checked=p.stay==='home';for(const k of['go','back'])put(k,p[k]);const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0');put('goH',hm(p.goH));put('backH',hm(p.backH));
 const at=(p.place?' ณ '+p.place:'')+(p.prov?' จังหวัด'+p.prov:'');if(p.topic||at)put('job',(p.topic+at).trim());put('rate',String(r.rate/100));el('meals').value=r.meals||'';
 {const t=trip();ownDays=!t||t.days!==r.days;if(ownDays)el('days').value=String(r.days)}
 const pays=p.stay==='lump'||p.stay==='one'||p.stay==='two';el('stay').value=!pays||!r.nights?'':p.stay==='lump'?'เหมาจ่าย':'จ่ายจริง';el('nights').value=pays&&r.nights?r.nights:'';
 for(let i=1;i<p.n&&i<=5;i++)el('mate'+i).hidden=false;
 for(let i=0;i<=5;i++)el('h'+i).value=pays&&r.nights&&i<p.n&&!r.guess?money(p.stay==='two'&&i>=r.pair?r.perSolo:r.per):'';
 const one=k=>r.rows.find(x=>x.k===k&&x.sum>0),tr=one('tr'),X=[];
 if(tr)X.push(p.by==='car'||p.by==='bike'?['tn','เงินชดเชยพาหนะส่วนตัว ไปกลับ '+p.km+' กิโลเมตร'+(r.span.trips>1?' จำนวน '+r.span.trips+' วัน':'')+(p.cars>1?' '+p.cars+' คัน':''),tr.sum,'one']:[p.by==='air'?'tr':'tn',tr.name+'ไปกลับ'+(r.span.trips>1?' '+r.span.trips+' วัน':''),Math.round(tr.sum/p.n),'each']);
 if(one('taxi'))X.push(['tn','ค่ารถรับจ้าง',one('taxi').sum,'one']);if(one('fee'))X.push(['or','ค่าลงทะเบียน',p.fee,'each']);if(one('ot'))X.push(['or','ค่าใช้จ่ายอื่น',one('ot').sum,'one']);
 for(const i of IT){const x=X[i-1];el('row'+i).hidden=!x&&i>1;el('d'+i).value=x?p.go:'';el('t'+i).value='';el('k'+i).value=x?x[0]:'tn';el('x'+i).value=x?x[1]:'';el('a'+i).value=x?money(x[2]):'';el('w'+i).value=x?x[3]:'each';for(const k of IK)if(el(k+i+'-err'))setErr(k+i)}
 return'ค่าพาหนะใส่เป็นยอดไปกลับรวม 1 รายการ ให้แยกเป็นรายเที่ยวและแก้วันที่ตามจริง'+(r.guess&&r.nights?' แผนยังไม่มีราคาห้อง จึงเว้นค่าที่พักไว้ ให้ใส่ตามใบเสร็จ':'')+(r.span.trips>1?' ไปเช้าเย็นกลับหลายวัน ให้แนบเวลาออกและเวลากลับของแต่ละวัน':'')+(p.n>6?' ใบนี้ใส่ได้ 6 คน ที่เหลือทำอีกใบ':'')}
boot();sync();
