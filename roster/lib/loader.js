/* หน้ารอโหลดไก่ แบบเดียวกับ DoseLogic: อย่างน้อย 0.7 วินาที ไม่เกิน 4 วินาที · ถ้าไฟล์นี้โหลดไม่ได้ หน้าเว็บใช้ได้ตามปกติ */
(()=>{
 const src=document.currentScript.src.replace(/loader\.js.*$/,'chicken-kit-clear.svg'),t0=Date.now(),box=document.createElement('div');
 box.id='loader';box.setAttribute('role','status');
 box.innerHTML='<div class="bob"><img alt="" width="120" height="120"></div><div class="shadow"></div><p>Chicken Kit กำลังเปิดเอกสาร<i>.</i><i>.</i><i>.</i></p>';
 box.querySelector('img').src=src;document.currentScript.after(box);
 let done=false;
 const hide=()=>{if(done)return;done=true;setTimeout(()=>{box.classList.add('hide');setTimeout(()=>box.remove(),300)},Math.max(0,700-(Date.now()-t0)))};
 addEventListener('load',()=>document.fonts.ready.then(hide));setTimeout(hide,4000);
})();
