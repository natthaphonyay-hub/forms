'use strict';
/* เติมช่องจากแผนไปราชการ (trip-plan) โหลดท้ายสุดของแบบ · แบบต้องประกาศ fromPlan(p,r,put)
   p = ค่าที่กรอกในแผน r = ผลที่คิดแล้ว · เปิดด้วย ?plan=1 เติมให้เลย เปิดปกติมีปุ่มให้กดเติม · ไม่มีแผน หน้าเหมือนเดิมทุกอย่าง */
{let d=null;try{d=JSON.parse(localStorage.getItem('panaTrip')||'null')}catch(e){}
 if(d&&d.v===1&&d.p&&d.r&&typeof fromPlan==='function'){
  const box=document.createElement('div'),t=document.createElement('p'),b=document.createElement('button');box.className='notice warn';box.id='planBox';b.type='button';b.className='small';b.id='planFill';b.textContent='เติมจากแผน';b.style.marginTop='.6rem';box.style.marginBottom='1rem';
  const when=d.p.go===d.p.back?thai(d.p.go):thai(d.p.go)+' ถึง '+thai(d.p.back);
  /* put ใส่ค่าเฉพาะเมื่อแผนมีค่า แล้วล้างข้อความเตือนเก่าของช่องนั้น */
  const put=(id,v)=>{if(v===undefined||v===null||v==='')return;el(id).value=v;if(el(id+'-err'))setErr(id)};
  const fill=()=>{const more=fromPlan(d.p,d.r,put);dirty=true;sync();moreNow();redraw();t.textContent='เติมจากแผนวันที่ '+when+' แล้ว แก้ได้ทุกช่อง โปรดตรวจอีกครั้งก่อนบันทึก'+(more?' '+more:'');b.hidden=true};
  t.textContent='มีแผนไปราชการวันที่ '+when+(d.p.topic?' '+d.p.topic:'')+' กดเติมแล้วค่าจากแผนจะแทนที่กรอกไว้';b.addEventListener('click',()=>{fill();t.tabIndex=-1;t.focus()});box.append(t,b);el('line').after(box);
  if(new URLSearchParams(location.search).get('plan')==='1')fill()}}
