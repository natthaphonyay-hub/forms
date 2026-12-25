'use strict';
/* หน้าวางแผนไปราชการ: อ่านช่อง ส่งให้ TravelRules.plan คิด แล้วแสดงผล · แผนเก็บใน localStorage ชื่อ panaTrip ให้ ../plan-fill.js หยิบไปเติมในแบบ */
const PLAN='panaTrip',el=id=>document.getElementById(id),val=id=>el(id).value.trim().replace(/\s+/g,' ');
const IDS=['kind','level','n','from','fromH','to','toH','go','goH','back','backH','leave','leaveK','stay','price','ride','course','meals','up','by','fare','km','cars','ground','urgent','taxi','fee','other','topic','place','prov'];
const MONTHS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],DOW=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const thai=(s,dow)=>{const d=new Date(s+'T00:00:00Z');return(dow?DOW[d.getUTCDay()]+' ':'')+d.getUTCDate()+' '+MONTHS[d.getUTCMonth()]+' '+(d.getUTCFullYear()+543)};
const ar=t=>t.replace(/[๐-๙]/g,c=>'๐๑๒๓๔๕๖๗๘๙'.indexOf(c));
const mins=id=>{const m=ar(val(id)).replace(/\s*น\.?$/,'').match(/^(\d{1,2})(?:[.:]?(\d{2}))?$/);if(!m||+m[1]>24||+(m[2]||0)>59||+m[1]===24&&+m[2])return null;return m[1]*60+ +(m[2]||0)};
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0');
const num=id=>{const v=ar(val(id)).replace(/,/g,'').replace(/\s*(บาท|กม\.?|คน|คืน|มื้อ|คัน)$/,'');return v===''?0:/^\d+(\.\d{1,2})?$/.test(v)?+v:null};
const money=s=>Math.floor(s/100).toString().replace(/\B(?=(\d{3})+$)/g,',')+(s%100?'.'+String(s%100).padStart(2,'0'):'');
const err=(id,m)=>{let e=el(id+'-err');if(!e){if(!m)return;e=document.createElement('p');e.className='err';e.id=id+'-err';el(id).closest('.f').append(e)}e.textContent=m||'';if(m){el(id).setAttribute('aria-invalid','true');el(id).setAttribute('aria-describedby',id+'-err')}else{el(id).removeAttribute('aria-invalid');el(id).removeAttribute('aria-describedby')}};
const CASH=['price','fare','ground','taxi','fee','other'],INT=['n','ride','meals','cars'],DATE=['from','to','go','back'],HOUR=['fromH','toH','goH','backH'];
const KINDT={'':'เลือกให้ตรง เพราะเพดานที่พักและวิธีนับวันไม่เหมือนกัน',work:'รวมติดต่อราชการ ออกตรวจ นิเทศ ที่พักเลือกจ่ายจริงหรือเหมาจ่ายได้ ไปเช้าเย็นกลับเกิน 6 ชั่วโมงได้ครึ่งวัน',train:'รวมประชุมวิชาการและฝึกงาน ที่พักต้องจ่ายจริงเท่านั้น ไม่มีครึ่งวัน และหักเบี้ยเลี้ยงตามมื้อที่ผู้จัดเลี้ยง',event:'ใช้หลักเกณฑ์เดียวกับงานอบรม ที่พักต้องจ่ายจริงและหักมื้อที่ผู้จัดเลี้ยง'};
const BYT={bus:'พาหนะปกติของราชการ เบิกเท่าที่จ่ายจริง',train:'เบิกเท่าที่จ่ายจริง ตู้นอนปรับอากาศชั้นที่ 1 เฉพาะระดับชำนาญงานหรือชำนาญการขึ้นไป',air:'ชั้นประหยัด ไม่รวมค่าเลือกที่นั่ง อาหาร และประกัน',car:'ต้องได้รับอนุญาตก่อนไป และใช้ตลอดเส้นทาง ถ้าใช้ไม่ได้ตลอด ต้องชี้แจงและขออนุญาต',bike:'ต้องได้รับอนุญาตก่อนไป และใช้ตลอดเส้นทาง ถ้าใช้ไม่ได้ตลอด ต้องชี้แจงและขออนุญาต',gov:'ไม่ต้องเบิกค่าโดยสาร'};
/* อ่านช่องทั้งหมด คืนค่าที่ใช้คิดได้ หรือบอกว่าขาดอะไร */
function read(){
 const p={},miss=[],bad=[];for(const k of['kind','level','leave','leaveK','stay','course','by','topic','place','prov'])p[k]=val(k);p.up=el('up').checked;p.urgent=el('urgent').checked;
 const shown=id=>{const f=el(id).closest('.f');return!f||!f.hidden};
 for(const k of[...CASH,...INT,'km']){const v=shown(k)?num(k):0;if(v===null){err(k,'ใส่เป็นตัวเลข');bad.push(k);continue}
  if(INT.includes(k)&&!Number.isInteger(v)){err(k,'ใส่เป็นจำนวนเต็ม');bad.push(k);continue}err(k);p[k]=CASH.includes(k)?Math.round(v*100):v}
 if(p.n===0||p.n>50){err('n',p.n?'ไม่เกิน 50 คน':'อย่างน้อย 1 คน');bad.push('n')}if(!el('carsF').hidden&&!p.cars&&!bad.includes('cars')){err('cars','อย่างน้อย 1 คัน');bad.push('cars')}
 for(const k of DATE){p[k]=el(k).value;const no=p[k]&&(p[k]<'2020'||p[k]>'2100');err(k,no?'ปีไม่ถูกต้อง โปรดเลือกวันใหม่':'');if(no)bad.push(k)}
 for(const k of HOUR){p[k]=mins(k);const no=val(k)&&p[k]===null;err(k,no?'ใส่เวลาแบบ 0600 หรือ 06.00':'');if(no)bad.push(k)}
 if(!p.kind)miss.push('งานที่ไป');if(!p.from||!p.to)miss.push('วันงาน');if(p.fromH===null&&!val('fromH')||p.toH===null&&!val('toH'))miss.push('เวลางาน');if(!p.go||p.goH===null)miss.push('เวลาออก');if(!p.back||p.backH===null)miss.push('เวลากลับถึง');
 if(!miss.length&&!bad.length){const at=(d,h)=>TravelRules.gap(p.from,p[d])*1440+p[h],a=at('go','goH'),b=at('from','fromH'),c=at('to','toH'),e=at('back','backH');
  if(c<b){err('to','งานเสร็จก่อนงานเริ่ม');bad.push('to')}else if(a>b){err('go','ออกเดินทางหลังงานเริ่ม');bad.push('go')}else if(e<c){err('back','กลับถึงก่อนงานเสร็จ');bad.push('back')}
 }
 return{p,miss,bad}}
const li=(id,a)=>el(id).replaceChildren(...a.filter(Boolean).map(t=>{const x=document.createElement('li');x.textContent=t;return x}));
function show(){
 const k=val('kind'),tr=TravelRules.isTrain(k),st=val('stay'),by=val('by'),paid=st==='one'||st==='two',lvl=TravelRules.LEVEL[val('level')];
 el('kindT').textContent=KINDT[k];el('levelT').textContent='รวม '+lvl.name;el('leaveKF').hidden=!val('leave');el('mealsF').hidden=!tr;el('mealL').textContent=tr?'และอาหาร':'';el('priceF').hidden=!paid;el('rideF').hidden=!paid&&st!=='lump';el('courseF').hidden=!tr||!paid;el('upF').hidden=tr||!paid;el('priceL').textContent=st==='two'&&num('n')===1?'ค่าห้องส่วนที่เราจ่าย คืนละ (บาท)':'ค่าห้อง คืนละ (บาทต่อห้อง)';el('rideT').textContent=val('leave')?'ไม่นับคืนที่ลา':'';
 el('kmF').hidden=el('carsF').hidden=by!=='car'&&by!=='bike';el('fareF').hidden=!['bus','train','air'].includes(by);el('urgentF').hidden=by!=='air'||lvl.fly;el('groundF').hidden=el('urgentF').hidden||el('urgent').checked;el('byT').textContent=BYT[by];
 for(const d of DATE)el(d+'T').textContent=el(d).value>='2020'&&el(d).value<='2100'?thai(el(d).value,true):''}
let last=null;
function docs(p,r){
 const paid=p&&(p.stay==='one'||p.stay==='two'),own=p&&(p.by==='car'||p.by==='bike');
 li('before',['บันทึกขออนุมัติเดินทาง ต้องอนุมัติก่อนวันออกเดินทาง'+(p&&p.go?' ('+thai(p.go)+')':''),'หนังสือเชิญหรือคำสั่ง และกำหนดการ',p&&p.n>1&&'ใส่ชื่อทุกคนที่ไปในบันทึกฉบับเดียวกัน',
  p&&p.leave&&'ใบลาที่อนุมัติแล้ว และเขียนช่วงที่ลาไว้ในบันทึกขออนุมัติเดินทางด้วย',own&&'ขออนุญาตใช้รถส่วนตัวในบันทึก ใส่ทะเบียนรถและคำว่า ตลอดเส้นทาง',p&&p.by==='air'&&!TravelRules.LEVEL[p.level].fly&&'เขียนเหตุผลที่ต้องไปเครื่องบิน',
  r&&r.why&&'เขียนเหตุผลที่ต้องพักห้องละคน','ถ้ายืมเงิน ใช้สัญญายืมเงิน 2 ฉบับ พร้อมประมาณการ สำเนาบันทึกที่อนุมัติ และหนังสือเชิญ']);
 li('during',['จดเวลาออกจากบ้านและเวลากลับถึง เพราะใช้นับเบี้ยเลี้ยง',paid&&'ใบเสร็จโรงแรมและใบแจ้งรายการของโรงแรม (Folio)',p&&p.stay==='lump'&&'ที่พักเหมาจ่าย ไม่ต้องแนบใบเสร็จ',
  (!p||p.by==='bus'||p.by==='train')&&'ตั๋วรถทุกเที่ยว ไม่มีใบเสร็จให้จดวันที่ เส้นทาง และจำนวนเงิน',p&&p.by==='air'&&'ใบเสร็จค่าเครื่องบินที่มีชื่อ เส้นทาง และราคา เก็บบัตรขึ้นเครื่องไว้ด้วย',own&&'จดระยะทาง ใช้ระยะตามกรมทางหลวง',
  'แท็กซี่หรือรถรับจ้าง จดวันที่ ต้นทาง ปลายทาง และจำนวนเงินทุกเที่ยว',p&&p.fee&&'ใบเสร็จค่าลงทะเบียน']);
 li('after',['ใบเบิก แบบ 8708'+(p&&p.n>1?' พร้อมส่วนที่ 2 ให้ทุกคนเซ็น':''),'ใบรับรองแทนใบเสร็จ (บก.111) สำหรับรายการที่ไม่มีใบเสร็จ แบบ 8708 ในเว็บนี้ทำให้','บันทึกที่อนุมัติ หนังสือเชิญ และใบเสร็จตัวจริง',r&&r.span.trips>1&&'ตารางเวลาออกและเวลากลับของแต่ละวัน เพราะไปเช้าเย็นกลับหลายวัน',p&&p.leave&&'สำเนาใบลา',
  p&&p.back&&r?'ถ้ายืมเงินไป ส่งหลักฐานและเงินเหลือภายใน 15 วันนับจากวันกลับถึง คือไม่เกิน '+thai(TravelRules.addDays(p.back,TravelRules.LOAN_DAYS),true):'ถ้ายืมเงินไป ส่งหลักฐานและเงินเหลือภายใน 15 วันนับจากวันกลับถึง'])}
const dur=t=>[Math.floor(t/1440)&&Math.floor(t/1440)+' วัน',Math.floor(t%1440/60)&&Math.floor(t%1440/60)+' ชั่วโมง',t%60&&t%60+' นาที'].filter(Boolean).join(' ');
/* แผนภาพแถบเวลา: ช่องเต็ม = 24 ชั่วโมง ช่องท้าย = เศษ ช่องลาย = ช่วงที่ลา · คำอธิบายใต้แถบบอกครบ แถบจึงซ่อนจากโปรแกรมอ่านจอ */
function timeline(p,r){
 const s=r.span,seg=[],key=[],mk=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n},cell=(c,x,w)=>{const n=mk('i',c,x);n.style.flexGrow=w;seg.push(n)},lead=TravelRules.gap(p.go,s.a[0])*1440+s.a[1]-p.goH,tail=TravelRules.gap(s.b[0],p.back)*1440+p.backH-s.b[1];
 if(lead)cell('off','ลา',lead);
 if(p.stay==='home'){for(let i=1;i<=s.trips;i++)cell(r.days?'on':'rest',s.trips>1?String(i):dur(s.one),1);key.push([r.days?'on':'rest',(s.trips>1?s.trips+' วัน วันละ ':'')+dur(s.one)+' '+(r.days?'นับ '+TravelRules.dayText(r.days,s.trips):'ไม่นับ')])}
 else{const full=Math.floor(s.t/1440),rest=s.t%1440,add=r.days-full;for(let i=1;i<=full;i++)cell('on',full>7?String(i):'วันที่ '+i,1440);
  if(rest)cell(add?'on':'rest',full>7?'':add?(add===.5?'ครึ่งวัน':'วันที่ '+(full+1)):rest*7<s.t+lead+tail?'':'เศษ',rest);
  if(full)key.push(['on','ช่องละ 24 ชั่วโมง '+full+' ช่อง นับ '+full+' วัน']);if(rest)key.push([add?'on':'rest',(full?'เศษ ':'')+dur(rest)+' '+(add?(full?'นับเพิ่ม ':'นับ ')+TravelRules.dayText(add):full?'ไม่นับเพิ่ม':'ไม่นับ')])}
 if(tail)cell('off','ลา',tail);
 if(lead||tail)key.push(['off','ช่วงที่ลา ไม่นับ'+(lead?' เริ่มนับ '+thai(s.a[0])+' '+clock(s.a[1])+' น.':'')+(tail?' หยุดนับ '+thai(s.b[0])+' '+clock(s.b[1])+' น.':'')]);
 const bar=mk('div','bar'),ends=mk('div','ends'),ul=mk('ul','key');bar.setAttribute('aria-hidden','true');bar.append(...seg);ends.append(mk('span','','ออก '+thai(p.go)+' '+clock(p.goH)+'\u00a0น.'),mk('span','','กลับถึง '+thai(p.back)+' '+clock(p.backH)+'\u00a0น.'));ul.append(...key.map(([c,t])=>{const n=mk('li','',t);n.prepend(mk('i',c));return n}));
 el('tl').replaceChildren(bar,ends,ul)}
function render(){
 show();const{p,miss,bad}=read(),ok=!miss.length&&!bad.length,r=last=ok?TravelRules.plan(p):null;el('empty').hidden=ok;el('out').hidden=!ok;el('peek').hidden=!ok;el('msg').textContent='';docs(ok?p:null,r);
 if(!ok){el('empty').textContent=bad.length?'มีช่องที่ต้องแก้ '+bad.length+' ช่อง ดูข้อความสีแดงใต้ช่อง':'ยอดจะขึ้นตรงนี้ ยังต้องกรอก '+miss.join('  ');return save(p,null)}
 const s=r.span,long=dur(s.one);
 el('sum').textContent=money(r.sum)+' บาท';el('peekS').textContent=money(r.sum);el('each').textContent=(p.n>1?'รวม '+p.n+' คน เฉลี่ยคนละ '+money(r.each)+' บาท':'')+(r.over?(p.n>1?' ':'')+'และต้องจ่ายเอง '+money(r.over)+' บาท':'');
 el('fDays').textContent=r.days===.5?'ครึ่งวัน':r.days+' วัน';timeline(p,r);
 const rest=s.one%1440,half=r.days===s.trips/2,why=half?'เกิน 6 ชั่วโมงแต่ไม่เกิน 12 ชั่วโมง '+(s.trips>1?'ได้วันละครึ่งวัน':'นับครึ่งวัน'):!s.over&&s.one<1440&&!TravelRules.isTrain(p.kind)?(r.days?'เกิน 12 ชั่วโมง นับเป็น 1 วัน':'ไม่เกิน 6 ชั่วโมง ไม่ได้เบี้ยเลี้ยง'):!rest?'':rest>720?'เศษเกิน 12 ชั่วโมง นับเพิ่ม 1 วัน':'เศษไม่เกิน 12 ชั่วโมง ไม่นับเพิ่ม';
 el('fDaysT').textContent='นับ'+(s.before?'ตั้งแต่งานเริ่ม ':'')+(s.after?'ถึงงานเสร็จ ':'')+'ได้ '+(s.trips>1?'วันละ '+long+' จำนวน '+s.trips+' วัน':long)+(why?' '+why:'');
 const claim=['one','two','lump'].includes(p.stay);el('fNights').textContent=claim?r.nights+' คืน':p.stay==='given'?'จัดให้แล้ว':p.stay==='home'?'ไม่ค้างคืน':'ไม่เบิก';
 el('fNightsT').textContent=claim?r.nights?(p.ride?'ไม่รวมคืนที่นอนบนรถ':'เข้าพัก '+thai(s.a[0])+' ออก '+thai(s.b[0]))+(s.before||s.after?' คืนที่ลาจ่ายเอง':''):'ไม่มีคืนที่เบิกได้':p.stay==='given'?'เบิกค่าที่พักซ้ำไม่ได้':'';
 el('lines').replaceChildren(...r.rows.map(x=>{const n=document.createElement('li');for(const[t,c,v]of[['b','',x.name],['b','',money(x.sum)],['span','',x.how],['span','ref','ที่มา '+x.ref+(x.k==='al'?' นับวันตาม'+(TravelRules.isTrain(p.kind)?TravelRules.REF.countT:TravelRules.REF.count):'')]]){const y=document.createElement(t);if(c)y.className=c;y.textContent=v;n.append(y)}return n}));
 el('warn').hidden=!r.warn.length;el('warn').replaceChildren(...r.warn.map(t=>{const x=document.createElement('p');x.textContent=t;return x}));save(p,r)}
/* จำแผน: ค่าในช่อง (raw) ไว้เปิดหน้านี้ต่อ กับผลที่คิดแล้ว (p r) ให้แบบอื่นใช้ */
function save(p,r){try{const raw={};for(const k of IDS)raw[k]=el(k).type==='checkbox'?el(k).checked:el(k).value;localStorage.setItem(PLAN,JSON.stringify({v:1,raw,p:r?p:null,r}))}catch(e){}}
const follow={};function carry(){if(el('from').value>='2020'&&(!el('to').value||el('to').value===follow.to))el('to').value=follow.to=el('from').value;for(const[a,b]of[['from','go'],['to','back']])if(el(a).value>='2020'&&(!el(b).value||el(b).value===follow[b]))el(b).value=follow[b]=el(a).value}
const form=el('form');
form.addEventListener('input',e=>{const id=e.target.id;if(e.target.type==='date'&&+e.target.value.slice(0,4)>=2400)e.target.value=(+e.target.value.slice(0,4)-543)+e.target.value.slice(4);
 if(id==='from'||id==='to')carry();render()});
form.addEventListener('focusout',e=>{const id=e.target.id;if(HOUR.includes(id)&&mins(id)!==null){el(id).value=clock(mins(id));render()}});
form.addEventListener('submit',e=>e.preventDefault());
el('clear').addEventListener('click',()=>{form.reset();for(const k in follow)delete follow[k];try{localStorage.removeItem(PLAN)}catch(e){}render();el('kind').focus();try{localStorage.removeItem(PLAN)}catch(e){}});
function text(){const{p}=read(),r=last;return['ประมาณการค่าใช้จ่ายไปราชการ'+(p.topic?' '+p.topic:''),(p.place||p.prov)&&[p.place,p.prov&&'จังหวัด'+p.prov].filter(Boolean).join(' '),'เดินทาง '+thai(p.go)+' เวลา '+clock(p.goH)+' น. ถึง '+thai(p.back)+' เวลา '+clock(p.backH)+' น. จำนวน '+p.n+' คน','',...r.rows.map(x=>x.name+' '+money(x.sum)+' บาท\n   '+x.how+'\n   ที่มา '+x.ref),'','รวม '+money(r.sum)+' บาท',r.over?'ส่วนเกินสิทธิที่ต้องจ่ายเอง '+money(r.over)+' บาท':''].filter(x=>x!==false&&x!==undefined).join('\n').trim()}
el('copy').addEventListener('click',async()=>{let ok=false;const t=text();try{await navigator.clipboard.writeText(t);ok=true}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(e){}a.remove();el('copy').focus()}el('msg').textContent=ok?'คัดลอกแล้ว นำไปวางในไลน์หรือไฟล์ประมาณการได้':'คัดลอกไม่ได้ โปรดเลือกข้อความแล้วคัดลอกเอง'});
try{const d=JSON.parse(localStorage.getItem(PLAN)||'null');if(d&&d.raw)for(const k of IDS)if(k in d.raw){if(el(k).type==='checkbox')el(k).checked=!!d.raw[k];else el(k).value=d.raw[k]}}catch(e){}
render();
