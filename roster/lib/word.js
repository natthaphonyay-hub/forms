'use strict';
/* คัดลอกจากเว็บกรอกเอกสาร 2026-12-25 แก้เฉพาะ: ขอบกระดาษคิดแยกทีละหน้าเมื่อมีบันทึกข้อความปนกับหน้าแนวนอน ย่อหน้ารับระยะบรรทัดของตัวเอง และบรรทัดที่ชิดกว่าปกติลดความสูงได้ */
/* ส่วนกลางทำไฟล์ Word: ให้หน้าวาดใบตามปกติ แต่จดทุกคำ เส้น และช่องไว้ใน REC (ดู form.js) แล้วเรียงเป็นย่อหน้าที่แก้ต่อได้
   1 บรรทัดในใบ = 1 ย่อหน้า วางตำแหน่งด้วยแท็บ · ย่อหน้ายาวของบันทึกข้อความเป็นย่อหน้าเดียวให้ Word ตัดบรรทัดเอง · เส้นกรอบเป็นเส้นลอยหลังข้อความ */
/* ฟอนต์เดียวกับใบบนเว็บ · TH SarabunPSK ทำวรรณยุกต์เยื้องขวาใน Word บน Mac (ลองจริง 2026-12-25) จึงเป็นแค่ตัวสำรองเมื่อเครื่องไม่มีฟอนต์หลัก */
const WF='TH Sarabun New',WH=18,WB=13.7; /* ความสูงบรรทัด และระยะจากขอบบนบรรทัดถึงเส้นฐาน (วัดจาก Word จริง) */
const tw=v=>Math.round(v*20),emu=v=>Math.round(v*12700),esc=t=>String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const rpr=(o={})=>'<w:rPr>'+(o.b?'<w:b/><w:bCs/>':'')+(o.s?'<w:strike/>':'')+'<w:sz w:val="'+Math.round((o.z||16)*2)+'"/><w:szCs w:val="'+Math.round((o.z||16)*2)+'"/>'+(o.u?'<w:u w:val="dotted"/>':'')+(o.cs===false?'':'<w:cs/>')+'</w:rPr>';
const run=(t,o)=>'<w:r>'+rpr(o)+'<w:t xml:space="preserve">'+esc(thNum(t))+'</w:t></w:r>',tabRun=o=>'<w:r>'+rpr(o)+'<w:tab/></w:r>';
/* ช่องติ๊กที่กดติ๊กใน Word ได้ */
const tick=on=>{const r='<w:rPr><w:rFonts w:ascii="MS Gothic" w:eastAsia="MS Gothic" w:hAnsi="MS Gothic" w:hint="eastAsia"/><w:sz w:val="22"/></w:rPr>';return'<w:sdt><w:sdtPr>'+r+'<w14:checkbox><w14:checked w14:val="'+(on?1:0)+'"/><w14:checkedState w14:val="2611" w14:font="MS Gothic"/><w14:uncheckedState w14:val="2610" w14:font="MS Gothic"/></w14:checkbox></w:sdtPr><w:sdtContent><w:r>'+r+'<w:t>'+(on?'☑':'☐')+'</w:t></w:r></w:sdtContent></w:sdt>'};
let shapeId=1;
const anchor=(x,y,w,h,inner,uri,behind)=>'<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="'+(++shapeId)+'" behindDoc="'+(behind?1:0)+'" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>'+emu(x)+'</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>'+emu(y)+'</wp:posOffset></wp:positionV><wp:extent cx="'+emu(w)+'" cy="'+emu(h)+'"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="'+shapeId+'" name="'+(uri==='picture'?'ครุฑ':'เส้น')+shapeId+'"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="http://schemas.'+(uri==='picture'?'openxmlformats.org/drawingml/2006/picture':'microsoft.com/office/word/2010/wordprocessingShape')+'">'+inner+'</a:graphicData></a:graphic></wp:anchor>';
const lineXml=o=>'<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing>'+anchor(o.x1,o.y1,o.x2-o.x1,o.y2-o.y1,'<wps:wsp><wps:cNvCnPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+emu(o.x2-o.x1)+'" cy="'+emu(o.y2-o.y1)+'"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom><a:ln w="'+emu(o.w)+'"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln></wps:spPr><wps:bodyPr/></wps:wsp>','shape',true)+'</w:drawing></mc:Choice></mc:AlternateContent></w:r>';
const picXml=o=>'<w:r><w:drawing>'+anchor(o.x,o.y,o.w,o.h,'<pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="ครุฑ"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId9"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+emu(o.w)+'" cy="'+emu(o.h)+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic>','picture')+'</w:drawing></w:r>';

/* 1 บรรทัดในใบ → เนื้อย่อหน้า + ตำแหน่งแท็บ */
function rowXml(items,left){
 const tabs=[],out=[];let pos=left;
 const go=(x,a,o)=>{tabs.push([a||'left',x-left]);out.push(tabRun(o))};
 const text=(t,o)=>{if(t.k==='box')out.push(tick(t.on));else out.push(run(t.t,{z:t.z,b:t.b,s:t.s,...o}))};
 const segs=items.filter(i=>i.k==='dots'),free=items.filter(i=>i.k!=='dots'),list=[...segs];
 for(const f of free){const s=segs.find(s=>f.l>=s.l-1&&f.l<s.r-1);if(s)(s.in=s.in||[]).push(f);else list.push(f)}
 list.sort((p,q)=>p.l-q.l);
 for(const i of list){
  if(i.k==='dots'){const z=(i.in&&i.in[0].z)||16,u={u:1,z};if(i.l-pos>=3)go(i.l);pos=i.l;
   for(const t of(i.in||[]).sort((p,q)=>p.l-q.l)){if(t.a==='center')go(t.x,'center',u);else if(t.l-pos>=6)go(t.l,'left',u);else if(t.l-pos>=3)out.push(run(' ',u));text(t,{u:1});pos=t.r}
   if(i.r-pos>2.5){go(i.r,'left',u)}pos=Math.max(pos,i.r);continue}
  const gap=i.l-pos;
  if(i.a==='center'||i.a==='right')go(i.x,i.a);else if(gap>=3)go(i.l);else if(gap>1.2&&i!==list[0])out.push(run(' ',{z:i.z||16}));
  text(i);pos=i.r}
 return{tabs,xml:out.join('')}}
const para1=(inner,{before=0,tabs=[],h=WH,extra='',jc='',right=0,brk}={})=>'<w:p><w:pPr>'+(brk?'<w:pageBreakBefore/>':'')+(tabs.length?'<w:tabs>'+tabs.map(([a,x])=>'<w:tab w:val="'+a+'" w:pos="'+tw(x)+'"/>').join('')+'</w:tabs>':'')+'<w:spacing w:before="'+Math.max(0,tw(before))+'" w:after="0" w:line="'+tw(h)+'" w:lineRule="exact"/>'+(extra||(right?'<w:ind w:right="'+tw(right)+'"/>':''))+(jc?'<w:jc w:val="'+jc+'"/>':'')+'</w:pPr>'+inner+'</w:p>';

/* 1 หน้าของใบ → ย่อหน้าทั้งหมด */
function pageXml(ops,M,first){
 const floats=ops.filter(o=>o.k==='line').map(lineXml).join('')+ops.filter(o=>o.k==='pic').map(picXml).join('');
 const rows=[];for(const o of ops.filter(o=>['ink','box','dots'].includes(o.k)&&!(o.k==='ink'&&!String(o.t).trim()))){let r=rows.find(r=>Math.abs(r.y-o.y)<4.5);if(!r)rows.push(r={y:o.y,items:[]});if(o.k==='ink'&&!r.inked){r.y=o.y;r.inked=1}r.items.push(o)}
 for(const o of ops)if(o.k==='para'||o.k==='table')rows.push({y:o.y,solo:o});
 rows.sort((p,q)=>p.y-q.y);
 let end=M.top,out='',head=floats,start=!first;
 for(const r of rows){const brk=start;start=false;
  if(r.solo&&r.solo.k==='table'){ /* ตารางขึ้นต้นย่อหน้าไม่ได้ ใส่ย่อหน้าบางรองให้ตรงความสูง */
   const h=Math.max(1,r.solo.top-end);out+=para1(head,{h,brk})+r.solo.xml(M.left);head='';end=r.solo.bottom;continue}
  if(r.solo){const o=r.solo,t=o.t,q=o.lh||LH;out+=para1(head+run(t),{before:o.y-WB-(q-WH)-end,h:q,brk,jc:'thaiDistribute',extra:'<w:ind w:firstLine="'+tw(MT-ML)+'"/>'});head='';end=o.y+q*(o.n-1)-WB+WH;continue}
  const big=Math.max(...r.items.map(i=>i.z||0));let h=big>17?Math.max(WH,big*1.13):WH,before=r.y-WB-(h-WH)-end;if(before<0){h=Math.max(13,h+before);before=0} /* บรรทัดชิดกว่าปกติ (รายชื่อยาว) ลดความสูงบรรทัด ไม่ดันบรรทัดล่าง */
  const {tabs,xml}=rowXml(r.items,M.left);
  out+=para1(head+xml,{before,h,tabs,brk,right:-M.over});head='';end+=Math.max(0,before)+h}
 return out}

const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^c>>>1:c>>>1;t[i]=c}return b=>{let c=~0;for(const x of b)c=t[(c^x)&255]^c>>>8;return~c>>>0}})();
/* zip แบบไม่บีบอัด พอสำหรับไฟล์เล็ก ไม่ต้องโหลดไลบรารี */
function zip(files){const enc=new TextEncoder(),out=[],dir=[];let n=0,dn=0;const D=0x5c21; /* วันที่คงที่ 1 ม.ค. 2026 */
 for(const[name,data]of files){const nm=enc.encode(name),b=typeof data==='string'?enc.encode(data):data,c=CRC(b);
  const h=(sig,extra)=>{const a=new DataView(new ArrayBuffer(sig===0x04034b50?30:46));let p=0;const w=(v,s)=>{s===4?a.setUint32(p,v,true):a.setUint16(p,v,true);p+=s};w(sig,4);if(extra)w(20,2);w(20,2);w(0x800,2);w(0,2);w(0,2);w(D,2);w(c,4);w(b.length,4);w(b.length,4);w(nm.length,2);w(0,2);if(extra){w(0,2);w(0,2);w(0,2);w(0,4);w(n,4)}return new Uint8Array(a.buffer)};
  const d=h(0x02014b50,1);dir.push(d,nm);dn+=d.length+nm.length;const l=h(0x04034b50);out.push(l,nm,b);n+=l.length+nm.length+b.length}
 const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,dn,true);e.setUint32(16,n,true);return[...out,...dir,new Uint8Array(e.buffer)]}

const DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
function makeWord(){
 const pages=[];try{for(let p=1;p<=pageCount();p++){REC=[];draw(true,p);pages.push(REC)}}finally{REC=null;draw()}
 shapeId=1;const all=pages.flat(),ys=all.filter(o=>o.k==='ink'),pic=all.some(o=>o.k==='pic');
 /* ขอบกระดาษ: ปกติใช้ชุดเดียวทั้งไฟล์ · ถ้ามีหน้าแนวนอนปน แยกส่วน (section) ทีละหน้า */
 const isLand=ops=>ops.some(o=>o.k==='land'),mixed=pages.some(isLand);
 const margins=(all,ys)=>{const memo=all.some(o=>o.k==='para'),W=mixed&&isLand(all)?841.89:595.28,rightEdge=Math.max(...all.filter(o=>o.r).map(o=>o.r)),mr=memo?W-MR:Math.max(28,W-rightEdge-1);
  const M={W,mr,left:memo?ML:Math.min(...all.filter(o=>o.l).map(o=>o.l)),top:Math.max(12,Math.min(...ys.map(o=>o.y-WB-Math.max(0,(o.z||16)*1.13-WH)))-1)};M.over=memo?0:Math.max(0,rightEdge+4-(W-mr));return M};
 const sect=M=>'<w:sectPr>'+(M.W>600?'<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>':'<w:pgSz w:w="11906" w:h="16838"/>')+'<w:pgMar w:top="'+tw(M.top)+'" w:right="'+tw(M.mr)+'" w:bottom="300" w:left="'+tw(M.left)+'" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>';
 let bodyXml;if(mixed)bodyXml=pages.map((o,i)=>{const M=margins(o,o.filter(x=>x.k==='ink'));return pageXml(o,M,true)+(i<pages.length-1?'<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>'+sect(M)+'</w:pPr></w:p>':sect(M))}).join('');
 else{const M=margins(all,ys);bodyXml=pages.map((o,i)=>pageXml(o,M,!i)).join('')+sect(M)}
 const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" mc:Ignorable="w14"',X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships/',T='application/vnd.openxmlformats-officedocument.wordprocessingml.';
 const doc=X+'<w:document '+NS+'><w:body>'+bodyXml+'</w:body></w:document>';
 const styles=X+'<w:styles '+NS+'><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="'+WF+'" w:eastAsia="'+WF+'" w:hAnsi="'+WF+'" w:cs="'+WF+'"/><w:sz w:val="32"/><w:szCs w:val="32"/><w:lang w:val="en-US" w:eastAsia="th-TH" w:bidi="th-TH"/><w14:ligatures w14:val="standard"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
 const settings=X+'<w:settings '+NS+'><w:compat><w:applyBreakingRules/><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="en-US" w:bidi="th-TH"/></w:settings>';
 const files=[['[Content_Types].xml',X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="'+T+'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="'+T+'styles+xml"/><Override PartName="/word/fontTable.xml" ContentType="'+T+'fontTable+xml"/><Override PartName="/word/settings.xml" ContentType="'+T+'settings+xml"/></Types>'],
  ['_rels/.rels',X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+R+'officeDocument" Target="word/document.xml"/></Relationships>'],
  ['word/document.xml',doc],['word/styles.xml',styles],['word/fontTable.xml',X+'<w:fonts '+NS+'><w:font w:name="'+WF+'"><w:altName w:val="TH SarabunPSK"/></w:font></w:fonts>'],['word/settings.xml',settings],
  ['word/_rels/document.xml.rels',X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+R+'styles" Target="styles.xml"/><Relationship Id="rId2" Type="'+R+'settings" Target="settings.xml"/><Relationship Id="rId3" Type="'+R+'fontTable" Target="fontTable.xml"/>'+(pic?'<Relationship Id="rId9" Type="'+R+'image" Target="media/garuda.png"/>':'')+'</Relationships>']];
 if(pic)files.push(['word/media/garuda.png',Uint8Array.from(atob(GARUDA.src.split(',')[1]),c=>c.charCodeAt(0))]);
 return new Blob(zip(files),{type:DOCX})}

/* พรีวิวเปิดแท็บใหม่ ดูได้แม้กรอกไม่ครบ · คอมเปิดเป็น PDF · มือถือเปิดเป็นภาพ เพราะบางเครื่องเปิด PDF ในแท็บไม่ได้ */
function preview(){
 const w=window.open('','_blank');if(!w){el('msg').textContent='เบราว์เซอร์ไม่ยอมเปิดแท็บใหม่ ดูตัวอย่างใบในหน้านี้แทน หรืออนุญาตป๊อปอัปแล้วกดอีกครั้ง';return}
 el('msg').textContent='';const d=w.document;d.title='พรีวิว';d.body.textContent='กำลังเปิดพรีวิว';
 setTimeout(()=>{if(w.closed)return;
  if(matchMedia('(pointer:coarse)').matches){d.documentElement.lang='th';const m=d.createElement('meta');m.name='viewport';m.content='width=device-width, initial-scale=1';d.head.append(m);d.body.textContent='';d.body.style.cssText='margin:0;background:#4b5563';
   for(let p=1;p<=pageCount();p++){draw(true,p);const im=d.createElement('img');im.src=cv.toDataURL('image/jpeg',.85);im.alt='หน้า '+p;im.style.cssText='display:block;width:100%;max-width:900px;margin:0 auto 8px';d.body.append(im)}draw();return}
  const u=URL.createObjectURL(makePdf());w.location.replace(u);setTimeout(()=>URL.revokeObjectURL(u),6e5)},60)}

/* 3 ปุ่มใต้ใบทุกแบบ: พรีวิว (เทาเข้ม) PDF (แดง) Word (ฟ้า) */
{const d=document.createElement('div'),p=el('pdf'),icon=x=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+x+'"/></svg>',DOWN='M12 4v11m-5-5 5 5 5-5M5 20h14';
 const mk=(id,html)=>{const b=document.createElement('button');b.type='button';b.id=id;b.innerHTML=html;return b},save=t=>icon(DOWN)+'<span><span class="long">บันทึก </span>'+t+'</span>';
 const v=mk('view',icon('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z')+'พรีวิว'),b=mk('word',save('Word'));p.innerHTML=save('PDF');p.setAttribute('aria-label','บันทึก PDF');b.setAttribute('aria-label','บันทึก Word');v.setAttribute('aria-label','พรีวิว เปิดแท็บใหม่');
 d.className='saves';p.before(d);d.append(v,p,b);v.addEventListener('click',preview);
 b.addEventListener('click',()=>{if(check()){remember();dirty=false;deliver(makeWord(),pdfName(),'docx','Word')}})}
