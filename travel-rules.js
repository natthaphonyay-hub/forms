'use strict';
/* ระเบียบเบิกค่าเดินทางไปราชการในประเทศ อัตราและวิธีนับอยู่ไฟล์นี้ที่เดียว ใช้กับหน้าวางแผนและใบเบิก 8708
   ระเบียบเปลี่ยน แก้ที่นี่ แล้วรัน node travel-rules.test.js
   เงินทุกตัวเป็นสตางค์ เวลาเป็นนาที */
const TravelRules=(()=>{
/* ชื่อย่อของแหล่งอ้างอิง ชื่อเต็มและลิงก์อยู่หน้า trip-faq หัวข้อแหล่งอ้างอิง */
const DEC='พ.ร.ฎ. ค่าใช้จ่ายเดินทางฯ ',REG='ระเบียบเบิกค่าเดินทางฯ ',TRN='ระเบียบฝึกอบรมฯ ';
const REF={count:DEC+'มาตรา 16',countT:TRN+'ข้อ 18 (2)',rate:REG+'ฉบับที่ 3 พ.ศ. 2565 บัญชี 2',stay:DEC+'มาตรา 17 และ'+REG+'ฉบับที่ 3 บัญชี 3',stayT:'หนังสือกระทรวงการคลัง ที่ กค 0408.4/ว 246 ลงวันที่ 31 ตุลาคม 2568',
 bus:DEC+'มาตรา 22 และ'+REG+'ข้อ 9',car:DEC+'มาตรา 25 และ 26 และหนังสือกระทรวงการคลัง ว 42 ลงวันที่ 26 กรกฎาคม 2550',air:DEC+'มาตรา 27',taxi:DEC+'มาตรา 22',reg:TRN+'ข้อ 25',leave:DEC+'มาตรา 8/1 และ 16',time:REG+'ข้อ 5',event:TRN+'ข้อ 29'};
/* ระดับ: เบี้ยเลี้ยงต่อวัน ที่พักจ่ายจริงเดี่ยว คู่ เหมาจ่าย · fly = นั่งเครื่องบินชั้นประหยัดได้ตามตำแหน่ง */
const B=100,LEVEL={
 junior:{name:'พนักงานราชการ และพนักงานกระทรวงสาธารณสุข',rate:240*B,one:1500*B,two:850*B,lump:800*B,fly:false},
 mid:{name:'ชำนาญงาน อาวุโส อำนวยการต้น',rate:240*B,one:1500*B,two:850*B,lump:800*B,fly:true},
 high:{free:true,name:'ทักษะพิเศษ บริหารต้น',rate:270*B,one:2200*B,two:1200*B,lump:1200*B,fly:true},
 top:{free:true,name:'ตำแหน่งที่เทียบเท่า',rate:270*B,one:2500*B,two:1400*B,lump:1200*B,fly:true}};
/* งานอบรมใช้เพดานตามประเภทของการอบรม ไม่ดูตำแหน่งคนไป และเหมาจ่ายไม่ได้ */
const COURSE={b:{one:1600*B,two:1000*B},a:{one:2700*B,two:1500*B}};
const KM={car:4*B,bike:2*B};
/* งานจัดงาน (มหกรรม นิทรรศการ ประกวด) ใช้หลักเกณฑ์เดียวกับอบรม ตามข้อ 29 */
const isTrain=k=>k==='train'||k==='event';
const cap=(kind,level,how,course)=>{const c=isTrain(kind)?COURSE[course||'b']:LEVEL[level]||LEVEL.mid;return how==='lump'?(isTrain(kind)?0:c.lump):c[how==='two'?'two':'one']};
/* จำนวนวันเบี้ยเลี้ยง · t นาทีเดินทาง · over = ค้างคืน */
const days=(kind,t,over)=>{if(!(t>0))return 0;const d=Math.floor(t/1440),r=t%1440;
 if(isTrain(kind)||over)return d+(r>720?1:0);return r>720||d?1:r>360?.5:0};
/* เบี้ยเลี้ยงต่อคน หักมื้อที่ผู้จัดเลี้ยงมื้อละ 1 ใน 3 */
const allowance=(rate,d,meals)=>Math.max(0,Math.round(rate*d-rate/3*meals));
/* จำนวนวันเป็นคำ: .5 = ครึ่งวัน · ไปเช้าเย็นกลับหลายวัน บอกจำนวนวันที่ไปด้วย */
const dayText=(d,k=1)=>k>1&&d%k?k+' วัน วันละครึ่งวัน':d===.5?'ครึ่งวัน':d+' วัน';
const utc=s=>Date.parse(s+'T00:00:00Z'),gap=(a,b)=>Math.round((utc(b)-utc(a))/864e5),addDays=(s,n)=>new Date(utc(s)+n*864e5).toISOString().slice(0,10);
/* ช่วงที่มีสิทธิเบิก: ลาก่อนงานเริ่มนับตอนเริ่มงาน ลาหลังงานหยุดนับตอนเลิกงาน */
function span(p){const before=(p.leave==='before'||p.leave==='both')&&p.go<p.from,after=(p.leave==='after'||p.leave==='both')&&p.back>p.to;
 const a=before?[p.from,p.fromH]:[p.go,p.goH],b=after?[p.to,p.toH]:[p.back,p.backH];
 const g=gap(a[0],b[0]),t=g*1440+b[1]-a[1];
 /* ไปเช้าเย็นกลับ (stay = home): คิดทีละวัน กลับหลังเที่ยงคืนก็ยังเป็นรอบของวันที่ออก · trips = จำนวนรอบ one = นาทีต่อรอบ */
 if(p.stay==='home'){const late=b[1]<=a[1]&&g>0,trips=late?g:g+1,one=b[1]-a[1]+(late?1440:0);return{a,b,before,after,t:one*trips,one,trips,over:false,nights:0}}
 return{a,b,before,after,t,one:t,trips:1,over:g>0,nights:Math.max(0,g)}}
/* คำนวณทั้งทริป · p.n คน · ราคาห้องเป็นต่อห้องต่อคืน · fare ต่อคนไปกลับ · taxi กับ other รวมทั้งคณะ */
function plan(p){
 const L=LEVEL[p.level]||LEVEL.mid,s=span(p),train=isTrain(p.kind),n=p.n||1,out={span:s,rows:[],over:0,warn:[],tips:[]},W=out.warn,row=(k,name,sum,how,ref)=>out.rows.push({k,name,sum,how,ref});
 const m=x=>Math.floor(x/100).toString().replace(/\B(?=(\d{3})+$)/g,',')+(x%100?'.'+String(x%100).padStart(2,'0'):''),men=n>1?' จำนวน '+n+' คน':'';
 /* เบี้ยเลี้ยง */
 const d=out.days=days(p.kind,s.one,s.over)*s.trips,meals=train?p.meals||0:0,al=allowance(L.rate,d,meals);out.rate=L.rate;out.meals=meals;
 row('al','ค่าเบี้ยเลี้ยง',al*n,'วันละ '+m(L.rate)+' บาท '+dayText(d,s.trips)+(meals?' หักอาหารที่ผู้จัดเลี้ยง '+meals+' มื้อ มื้อละ '+m(Math.round(L.rate/3))+' บาท':'')+(n>1?' ได้คนละ '+m(al)+' บาท'+men:''),REF.rate);
 if(d&&meals>d*3)W.push('จำนวนมื้อที่ผู้จัดเลี้ยงมากกว่า 3 มื้อต่อวัน โปรดตรวจ');
 /* ที่พัก */
 const nights=out.nights=Math.max(0,s.nights-(p.ride||0));
 const claim=['one','two','lump'].includes(p.stay);
 if(claim&&!nights)row('lod','ค่าที่พัก',0,s.nights?'ไม่มีคืนที่เบิกได้ เพราะนอนบนรถทุกคืน':s.before||s.after?'ไม่มีคืนที่เบิกได้ คืนที่ลาต้องจ่ายเอง':'ไม่ได้ค้างคืน',train?REF.stayT:REF.stay);
 else if(claim){
  if(p.stay==='lump'){const c=cap(p.kind,p.level,'lump');if(train)W.push('งานอบรมหรืองานจัดงาน เบิกที่พักแบบเหมาจ่ายไม่ได้ ต้องจ่ายจริงและมีใบเสร็จ');
   out.per=c;row('lod','ค่าที่พัก',c*nights*n,c?'เหมาจ่ายคืนละ '+m(c)+' บาท '+nights+' คืน'+men:'เหมาจ่ายไม่ได้',train?REF.stayT:REF.stay)}
  else{const up=!train&&p.up?1.25:1,one=Math.round(cap(p.kind,p.level,'one',p.course)*up),two=Math.round(cap(p.kind,p.level,'two',p.course)*up);
   /* พักคู่แต่ไปคนเดียว = พักกับคนหน่วยงานอื่น ราคาที่ใส่คือส่วนที่จ่ายเอง ใช้เพดานพักคู่ */
   const share=p.stay==='two'&&n<2,pair=p.stay==='two'?Math.floor(n/2)*2:0,solo=n-pair,guess=!p.price,pTwo=guess?two:Math.min(two,Math.round(p.price/2)),pOne=guess?(share?two:one):Math.min(share?two:one,p.price),sum=(pair*pTwo+solo*pOne)*nights;
   out.per=pair?pTwo:pOne;out.perSolo=pOne;out.pair=pair;out.guess=guess;out.over=guess?0:((pair/2+solo)*p.price*nights)-sum;
   const how=[pair?'พักคู่ '+pair+' คน คืนละ '+m(pTwo)+' บาทต่อคน':'',solo?(pair?'พักคนเดียว '+solo+' คน':share?'พักคู่กับคนอื่น ส่วนของเรา':'พักคนเดียว')+' คืนละ '+m(pOne)+' บาท'+(!pair&&n>1?men:''):''].filter(Boolean).join(' และ')+' '+nights+' คืน'+(guess?' (ยังไม่ใส่ราคา ใช้เพดาน)':'');
   row('lod','ค่าที่พัก',sum,how,train?REF.stayT:REF.stay);out.capOne=one;out.capTwo=two;
   if(share)W.push('ไปคนเดียวแต่พักคู่ ใส่ค่าห้องเฉพาะส่วนที่เราจ่าย ถ้านอนห้องคนเดียว ให้เลือกพักคนเดียว');
   if(out.over>0)W.push('ค่าห้องเกินเพดาน ส่วนเกินรวม '+m(out.over)+' บาท ต้องจ่ายเอง');
   /* เชี่ยวชาญขึ้นไปในราชการทั่วไปเลือกพักเดี่ยวหรือคู่ได้ (บัญชี 3) ที่เหลือต้องมีเหตุผล */
   if(train||!L.free){if(p.stay==='one'&&n>1){out.why=true;W.push('ไปหลายคน ปกติให้พักรวมกันตั้งแต่ 2 คนต่อห้อง ถ้าแยกห้องต้องเขียนเหตุผลที่ไม่เหมาะสมหรือจำเป็น')}
    if(pair&&solo){out.why=true;W.push('เหลือ 1 คนพักคนเดียว ต้องเขียนเหตุผล หรือพัก 3 คนต่อห้อง')}}}
 }
 if((p.ride||0)>s.nights)W.push('คืนที่นอนบนรถมากกว่าจำนวนคืนที่เดินทาง โปรดตรวจ');
 /* พาหนะ */
 const v=p.by,km=p.km||0,cars=p.cars||1,k=s.trips,rounds=k>1?' จำนวน '+k+' วัน':'';
 if(v==='car'||v==='bike'){row('tr',v==='car'?'รถยนต์ส่วนตัว':'รถจักรยานยนต์ส่วนตัว',Math.round(km*KM[v])*cars*k,'กิโลเมตรละ '+m(KM[v])+' บาท ไปกลับ '+km.toLocaleString('en-US')+' กิโลเมตร'+rounds+(cars>1?' '+cars+' คัน':' คิดต่อคัน ไม่ใช่ต่อคน'),REF.car)}
 else if(v==='air'){const free=L.fly||p.urgent,f=free?p.fare||0:Math.min(p.fare||0,p.ground||0);row('tr','ค่าเครื่องบิน',f*n*k,free?'ชั้นประหยัด ไปกลับคนละ '+m(f)+' บาท'+men:'เบิกได้เท่าค่ารถโดยสารเส้นทางเดียวกัน คนละ '+m(f)+' บาท'+men,REF.air);
  if(!free){if(p.fare&&!p.ground)W.push('ตำแหน่งนี้นั่งเครื่องบินได้เมื่อจำเป็นรีบด่วนเพื่อราชการ ถ้าไม่ใช่ เบิกได้แค่เท่าค่ารถโดยสาร โปรดใส่ค่ารถโดยสารเทียบ');const x=(p.fare||0)-f;if(x>0&&p.ground)W.push('ค่าเครื่องบินส่วนที่เกินค่ารถโดยสาร คนละ '+m(x)+' บาท ต้องจ่ายเอง');if(p.fare&&p.ground)out.over+=Math.max(0,x)*n}}
 else if(v==='bus'||v==='train')row('tr',v==='bus'?'ค่ารถโดยสารประจำทาง':'ค่ารถไฟ',(p.fare||0)*n*k,'จ่ายจริง ไปกลับคนละ '+m(p.fare||0)+' บาท'+rounds+men,REF.bus);
 if(p.taxi)row('taxi','ค่ารถรับจ้าง แท็กซี่',p.taxi,'จ่ายจริง รวมทั้งคณะ',REF.taxi);
 if(p.fee)row('fee','ค่าลงทะเบียน',p.fee*n,'จ่ายจริง คนละ '+m(p.fee)+' บาท'+men,REF.reg);
 if(p.other)row('ot','ค่าใช้จ่ายอื่นที่จำเป็น',p.other,'จ่ายจริง รวมทั้งคณะ','ต้องจำเป็นต่อการเดินทาง และมีหลักฐาน');
 out.sum=out.rows.reduce((t,r)=>t+r.sum,0);out.each=Math.round(out.sum/n);
 /* ไปก่อนและกลับหลังวันงาน */
 const early=gap(p.go,p.from),late=gap(p.to,p.back);
 if(!s.before&&early>1)W.push('ออกเดินทางก่อนวันงาน '+early+' วัน ระเบียบไม่ได้กำหนดจำนวนวันตายตัว ผู้อนุมัติดูตามความจำเป็น ควรเขียนเหตุผลในบันทึก ถ้าไปก่อนเพราะเรื่องส่วนตัว ให้เลือกลาก่อนงาน');
 if(!s.after&&late>1)W.push('กลับหลังวันงาน '+late+' วัน ต้องเขียนเหตุผลที่กลับทันทีไม่ได้ ถ้าอยู่ต่อเพราะเรื่องส่วนตัว ให้เลือกลาต่อหลังงาน');
 if((p.leave==='before'||p.leave==='both')&&!s.before)W.push('เลือกลาก่อนงาน แต่วันออกเป็นวันเดียวกับงานเริ่ม เว็บจึงคิดแบบไม่ได้ลาก่อนงาน โปรดตรวจวันออก');
 if((p.leave==='after'||p.leave==='both')&&!s.after)W.push('เลือกลาหลังงาน แต่วันกลับเป็นวันเดียวกับงานเสร็จ เว็บจึงคิดแบบไม่ได้ลาหลังงาน โปรดตรวจวันกลับ');
 if(train&&s.one>360&&d===0)W.push('งานอบรมหรืองานจัดงาน ถ้าเวลาไม่เกิน 12 ชั่วโมง นับเบี้ยเลี้ยงไม่ได้ เพราะไม่มีครึ่งวัน');
 if(s.over&&s.t<1440&&!p.leave)W.push('เวลาเดินทางไม่ถึง 24 ชั่วโมงแต่ข้ามเที่ยงคืน เว็บนับแบบค้างคืน ถ้าไม่ได้ค้างคืน ให้เลือก ไปเช้าเย็นกลับ');
 if(s.trips>1)W.push('ไปเช้าเย็นกลับ '+s.trips+' วัน เว็บคิดทีละวันด้วยเวลาออกและเวลากลับเดียวกัน ถ้ามีวันหยุดคั่นหรือเวลาไม่เท่ากัน ให้คิดแยก');
 if(p.kind==='event')W.push('งานมหกรรม นิทรรศการ หรืองานประกวด ใช้หลักเกณฑ์เดียวกับงานอบรม เบิกที่พักเหมาจ่ายไม่ได้ ถามการเงินยืนยันก่อนยืมเงิน');
 return out}
return{LEVEL,COURSE,KM,REF,isTrain,cap,days,dayText,allowance,span,plan,gap,addDays,LOAN_DAYS:15}})();
if(typeof module!=='undefined')module.exports=TravelRules;
