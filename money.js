'use strict';
/* จำนวนเงิน: อ่านจากช่องกรอก จัดรูป และเขียนเป็นตัวอักษร ใช้กับทุกแบบที่มีเงิน (เรียกต่อจาก form.js) */
/* เงินคิดเป็นสตางค์จำนวนเต็ม กันเศษเพี้ยน · รับ 1500 1,500 1,500.50 ๑๕๐๐ คืน null ถ้าอ่านไม่ได้ */
const satang=id=>{const m=arNum(val(id)).replace(/\s*(บาท|฿)\s*$/,'').match(/^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/);return m?+m[1].replace(/,/g,'')*100+ +(m[2]||'0').padEnd(2,'0'):null};
const money=s=>Math.floor(s/100).toString().replace(/\B(?=(\d{3})+$)/g,',')+'.'+String(s%100).padStart(2,'0');
/* จำนวนเงินเป็นตัวอักษร */
function words(n){if(!n)return'';if(n>=1e6)return words(Math.floor(n/1e6))+'ล้าน'+words(n%1e6);
 const D=['','หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด','เก้า'],P=['','สิบ','ร้อย','พัน','หมื่น','แสน'],s=String(n);
 return[...s].map((c,i)=>{const d=+c,p=s.length-1-i;if(!d)return'';if(p===1)return(d===1?'':d===2?'ยี่':D[d])+'สิบ';if(p===0&&d===1&&s.length>1)return'เอ็ด';return D[d]+P[p]}).join('')}
/* หลักล้านที่ตามด้วยหนึ่งตัวเดียว เช่น 1,000,001 อ่านว่า เอ็ด */
const baht=s=>{const b=Math.floor(s/100),c=s%100;let w=words(b);if(b>1e6&&b%1e6===1)w=w.replace(/หนึ่ง$/,'เอ็ด');return(b?w+'บาท':'')+(c?words(c)+'สตางค์':b?'ถ้วน':'')};
