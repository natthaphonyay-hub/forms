/* รัน: node travel-rules.test.js */
const T=require('./travel-rules.js'),A=require('assert/strict');
const h=x=>x*60,base={kind:'work',level:'mid',n:1,from:'2026-07-02',fromH:h(8.5),to:'2026-07-02',toH:h(16.5),go:'2026-07-01',goH:h(6),back:'2026-07-03',backH:h(10),leave:'',stay:'',by:'bus'};
const P=o=>T.plan({...base,...o}),amt=(r,k)=>(r.rows.find(x=>x.k===k)||{sum:null}).sum;
/* ค่าขอบของการนับวัน มาตรา 16 */
for(const[kind,t,over,want]of[['work',h(6),0,0],['work',h(6)+1,0,.5],['work',h(12),0,.5],['work',h(12)+1,0,1],['work',h(12),1,0],['work',h(12)+1,1,1],['work',h(24),1,1],['work',h(36),1,1],['work',h(36)+1,1,2],['work',0,0,0],
 ['train',h(12),0,0],['train',h(12)+1,0,1],['train',h(8),0,0],['train',h(36),1,1],['train',h(36)+1,1,2]])A.equal(T.days(kind,t,!!over),want,kind+' '+t+' '+over);
/* ทริปจริง ก.ค.: 2 คน 52 ชั่วโมง ได้ 2 วัน รวม 8,054 บาท */
let r=P({n:2,stay:'two',price:125000,fare:204800,taxi:49800});A.equal(r.days,2);A.equal(r.nights,2);A.equal(amt(r,'al'),96000);A.equal(amt(r,'lod'),250000);A.equal(amt(r,'tr')+amt(r,'taxi'),459400);A.equal(r.sum,805400);
/* 22 ส.ค. 06.00 ถึง 29 ส.ค. 18.00 = 7 วัน 1,680 (เศษ 12 ชั่วโมงพอดี ไม่นับ) */
r=P({go:'2026-08-22',goH:h(6),back:'2026-08-29',backH:h(18),from:'2026-08-23',to:'2026-08-29'});A.equal(r.days,7);A.equal(amt(r,'al'),168000);
/* อบรม หัก 2 มื้อ: 480 - 160 */
r=P({kind:'train',meals:2});A.equal(amt(r,'al'),32000);A.equal(amt(P({meals:2}),'al'),48000);A.equal(amt(P({kind:'train',level:'high',meals:3}),'al'),27000);A.equal(amt(P({kind:'train',meals:9}),'al'),0);
/* เพดานที่พัก */
A.equal(amt(P({stay:'one'}),'lod'),300000);A.equal(amt(P({stay:'one',kind:'train'}),'lod'),320000);A.equal(amt(P({stay:'two',n:2,kind:'train'}),'lod'),400000);A.equal(amt(P({stay:'two',n:2}),'lod'),340000);A.equal(amt(P({stay:'lump'}),'lod'),160000);A.equal(amt(P({stay:'lump',kind:'train'}),'lod'),0);A.equal(amt(P({stay:'one',up:true}),'lod'),375000);
r=P({stay:'one',price:200000});A.equal(amt(r,'lod'),300000);A.equal(r.over,100000);
/* 3 คนพักคู่: 2 คนห้องคู่ 1 คนห้องเดี่ยว */
r=P({n:3,stay:'two'});A.equal(amt(r,'lod'),(2*85000+150000)*2);
A.equal(amt(P({stay:'one',ride:1}),'lod'),150000);
/* ลาก่อนงาน นับตั้งแต่เริ่มงาน · ลาหลังงาน นับถึงเลิกงาน */
r=P({leave:'before'});A.equal(r.span.t,h(25.5));A.equal(r.days,1);A.equal(r.nights,1);
r=P({leave:'after'});A.equal(r.span.t,h(34.5));A.equal(r.days,1);A.equal(r.nights,1);
r=P({leave:'both'});A.equal(r.days,.5);A.equal(r.nights,0);
/* พาหนะส่วนตัวคิดต่อคัน เครื่องบินตามตำแหน่ง */
A.equal(amt(P({by:'car',km:600,n:3}),'tr'),240000);A.equal(amt(P({by:'bike',km:100}),'tr'),20000);
A.equal(amt(P({by:'air',fare:300000}),'tr'),300000);A.equal(amt(P({by:'air',fare:300000,ground:90000,level:'junior'}),'tr'),90000);A.equal(amt(P({by:'air',fare:300000,level:'junior',urgent:true}),'tr'),300000);
A.equal(T.addDays('2026-07-03',15),'2026-07-18');
/* ไปเช้าเย็นกลับ: ข้ามเที่ยงคืนไม่ใช่ค้างคืน · หลายวันคิดทีละวัน */
const H={stay:'home',from:'2026-07-01',to:'2026-07-01',go:'2026-07-01',back:'2026-07-01'};
r=P({...H,goH:h(13),back:'2026-07-02',backH:h(.5),fromH:h(15),toH:h(22)});A.equal(r.days,.5);A.equal(amt(r,'al'),12000);A.equal(r.nights,0);
r=P({...H,goH:h(7),backH:h(17),to:'2026-07-05',back:'2026-07-05',fare:10000});A.equal(r.days,2.5);A.equal(amt(r,'al'),60000);A.equal(amt(r,'tr'),50000);A.equal(r.span.trips,5);
A.equal(amt(P({...H,kind:'train',goH:h(7),backH:h(17),to:'2026-07-05',back:'2026-07-05'}),'al'),0);
A.equal(P({...H,goH:h(6),backH:h(19),to:'2026-07-02',back:'2026-07-02'}).days,2);A.equal(P({...H,goH:h(7),backH:h(17)}).days,.5);
A.equal(P({stay:'',goH:h(18),go:'2026-07-01',back:'2026-07-02',backH:h(20)}).days,1);
/* พักคู่กับคนอื่น ใช้เพดานพักคู่ */
A.equal(amt(P({stay:'two',price:120000}),'lod'),170000);A.equal(amt(P({stay:'two'}),'lod'),170000);A.equal(amt(P({stay:'two',kind:'train',price:120000}),'lod'),200000);
/* ลาแต่วันเดินทางเป็นวันเดียวกับงาน คิดแบบไม่ลา และบอก */
r=P({leave:'after',to:'2026-07-03',toH:h(9)});A.equal(r.days,2);A(r.warn.some(x=>x.includes('ลาหลังงาน')));
/* คำเตือน */
const W=(o,x)=>P(o).warn.some(y=>y.includes(x));A(!W({...H,kind:'train',goH:h(7),backH:h(17),meals:1},'3 มื้อ'));A(W({...H,kind:'event',goH:h(7),backH:h(17)},'ไม่มีครึ่งวัน'));
A(!W({stay:'one',n:2,level:'high'},'เหตุผล'));A(W({stay:'one',n:2},'เหตุผล'));A(W({stay:'two',n:3},'เหลือ 1 คน'));A(!W({stay:'two',n:2},'เหลือ 1 คน'));
console.log('ผ่านทุกข้อ');
