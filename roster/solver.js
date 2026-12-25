/* ตัวจัดเวร: ลองสลับเวรทีละนิดแล้วเก็บแบบที่ดีกว่า (simulated annealing) จบด้วยการไล่แก้ทีละช่องจนไม่มีทางดีขึ้น
   รับโจทย์จาก Core.problem คืนตาราง X[คน*จำนวนวัน+วัน-1] = ลำดับกะ หรือ -1
   ลำดับความสำคัญ: ไม่ผิดกติกา > คนครบ > คนที่ขอหยุดได้หยุด > ขึ้นเท่ากัน > คนที่แจ้งว่ามาได้ > เว้นห่างกัน
   เลขตั้งต้น (seed) เดิม โจทย์เดิม ได้ผลเดิมทุกครั้ง */
(function(root,make){if(typeof module!=='undefined'&&module.exports)module.exports=make();else root.Solver=make()})(this,function(){
'use strict';
const RULE=5000,SHORT=1000,OFF=100,CAN=3,FAIR=2,TOTAL=1,SPREAD=1;
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}

function make(P,seed=1){
 const{D,N,S,G}=P,R=rng(seed*7919+17),X=new Int8Array(N*D).fill(-1),got=new Int16Array(D*S*G);
 const slotCost=k=>{const a=P.need[k]-got[k];return a>0?SHORT*a:-SHORT*a};
 const pc=new Float64Array(N),cnt=new Int16Array(S);let cost=0,best=Infinity,bestX=null,steps=0;
 /* โทษของคนหนึ่งทั้งเดือน */
 function personCost(i){
  let v=0,run=P.run0[i],runDuty=0,night=P.night0[i],prev=-1,all=0,last=-99,sum=0;cnt.fill(0);const o=i*D,Q=P.maxRun,M=P.maxNight;
  for(let d=0;d<D;d++){
   const c=o+d,s=X[c];
   if(s>=0||P.work[c]){run++;if(s>=0)runDuty++}else{if(Q&&run>Q&&runDuty)v+=RULE*Math.min(run-Q,runDuty);run=0;runDuty=0}
   if(s<0){night=0;prev=-1;continue}
   all++;cnt[s]++;if(P.off[c])v+=OFF;if(P.can[c])v-=CAN;
   if(prev>=0&&P.bad[prev*S+s])v+=RULE;
   if(P.night[s]){night++;if(M&&night>M)v+=RULE}else night=0;
   if(last>=0)v+=SPREAD/(d-last);last=d;prev=s}
  if(Q&&run>Q&&runDuty)v+=RULE*Math.min(run-Q,runDuty);
  if(P.cap[i]&&all>P.cap[i])v+=RULE*(all-P.cap[i]);
  for(let s=0;s<S;s++){const x=cnt[s]+P.carry[i*S+s];v+=FAIR*x*x;sum+=x}
  return v+TOTAL*sum*sum}
 const put=(c,v)=>{const i=c/D|0,d=c%D,g=P.grp[i],o=X[c];if(o>=0)got[(d*S+o)*G+g]--;if(v>=0)got[(d*S+v)*G+g]++;X[c]=v};
 const free=[];for(let c=0;c<N*D;c++){if(P.fix[c]>=0)put(c,P.fix[c]);else if(P.fix[c]===-2)free.push(c)}
 const byDay=Array.from({length:D},()=>[]),mine=Array.from({length:N},()=>[]);for(const c of free){byDay[c%D].push(c);mine[c/D|0].push(c)}
 const need1=P.need,choices=free.map(c=>{const a=[-1];for(let s=0;s<S;s++)if(P.allow[c]>>s&1&&need1[((c%D)*S+s)*G+P.grp[c/D|0]]>0)a.push(s);return a}),choice=new Map(free.map((c,k)=>[c,choices[k]]));
 const may=(c,v)=>choice.get(c).includes(v);
 function reset(){cost=0;for(let k=0;k<got.length;k++)cost+=slotCost(k);for(let i=0;i<N;i++){pc[i]=personCost(i);cost+=pc[i]}}
 /* ลองเปลี่ยนหลายช่องพร้อมกัน คืนส่วนต่าง ถ้าไม่รับให้เรียก undo */
 const mv=[];let who=[],oldPc=[],slots=[];
 function tryMove(list){
  mv.length=0;who=[];slots=[];let a=0,b=0;
  for(const[c,v]of list){const i=c/D|0,d=c%D,g=P.grp[i];mv.push([c,X[c]]);if(!who.includes(i))who.push(i);for(const s of[X[c],v])if(s>=0){const k=(d*S+s)*G+g;if(!slots.includes(k))slots.push(k)}}
  for(const k of slots)a+=slotCost(k);for(const i of who)a+=pc[i];
  for(const[c,v]of list)put(c,v);
  for(const k of slots)b+=slotCost(k);oldPc=who.map(i=>pc[i]);for(const i of who){pc[i]=personCost(i);b+=pc[i]}
  return b-a}
 const undo=()=>{for(let k=mv.length-1;k>=0;k--)put(mv[k][0],mv[k][1]);who.forEach((i,k)=>pc[i]=oldPc[k])};
 const keep=()=>{if(cost<best-1e-9){best=cost;bestX=X.slice()}};
 /* เริ่มแบบโลภ: ใส่คนที่ทำให้โทษน้อยสุดลงทีละที่ว่าง */
 function greedy(){const order=byDay.map((_,d)=>d).sort(()=>R()-.5);for(const d of order)for(let s=0;s<S;s++)for(let g=0;g<G;g++){const k=(d*S+s)*G+g;while(got[k]<P.need[k]){let bc=-1,bd=0;for(const c of byDay[d]){if(X[c]>=0||P.grp[c/D|0]!==g||!may(c,s))continue;const q=tryMove([[c,s]])+R()*1e-3;undo();if(q<bd){bd=q;bc=c}}if(bc<0)break;cost+=tryMove([[bc,s]])}}}
 function randomMove(){
  const c=free[R()*free.length|0],d=c%D,i=c/D|0,r=R();
  if(r<.25){const a=choice.get(c),v=a[R()*a.length|0];return v===X[c]?null:[[c,v]]}
  /* ย้ายเวรของคนเดิมไปอีกวัน: ที่ว่างเลื่อนไปวันที่มีคนอื่นมาเติมได้ */
  if(r<.45){const M=mine[i],e=M[R()*M.length|0];if(e===c||(X[c]>=0)===(X[e]>=0))return null;const[on,no]=X[c]>=0?[c,e]:[e,c],a=choice.get(no),v=a[R()*a.length|0];return v<0?null:[[on,-1],[no,v]]}
  const B=byDay[d],e=B[R()*B.length|0];if(e===c||X[e]===X[c]||!may(c,X[e])||!may(e,X[c]))return null;
  if(r<.75)return[[c,X[e]],[e,X[c]]];
  /* สลับ 2 วันระหว่าง 2 คน จำนวนเวรของแต่ละคนเท่าเดิม */
  const j=e/D|0,f=free[R()*free.length|0]%D;if(f===d)return null;const c2=i*D+f,e2=j*D+f;if(!choice.has(c2)||!choice.has(e2)||!may(c2,X[e2])||!may(e2,X[c2]))return null;
  return[[c,X[e]],[e,X[c]],[c2,X[e2]],[e2,X[c2]]]}
 function anneal(n,T0,T1){const k=Math.pow(T1/T0,1/n);let T=T0;for(let z=0;z<n;z++,T*=k){const m=randomMove();if(!m)continue;const q=tryMove(m);if(q<=0||R()<Math.exp(-q/T)){cost+=q;if(cost<best-1e-9)keep()}else undo()}steps+=n}
 /* ไล่ทีละช่องและทีละคู่จนไม่มีอะไรดีขึ้น */
 function polish(){for(let pass=0;pass<30;pass++){let better=false;
  for(const c of free)for(const v of choice.get(c)){if(v===X[c])continue;const q=tryMove([[c,v]]);if(q<-1e-9){cost+=q;better=true}else undo()}
  for(const B of byDay)for(let a=0;a<B.length;a++)for(let z=a+1;z<B.length;z++){const c=B[a],e=B[z];if(X[c]===X[e]||!may(c,X[e])||!may(e,X[c]))continue;const q=tryMove([[c,X[e]],[e,X[c]]]);if(q<-1e-9){cost+=q;better=true}else undo()}
  if(!better)break}reset();keep()}
 /* แผน: เริ่มใหม่หลายรอบ รอบละหลายช่วง ให้หน้าจอไม่ค้าง */
 const size=free.reduce((n,c)=>n+choice.get(c).length-1,0),HOT=500,COLD=.25,rounds=4,per=Math.max(6000,Math.min(400000,size*700)),chunk=Math.min(per,4000);
 let round=0,done=0,T=HOT;const ratio=Math.pow(COLD/HOT,chunk/per);
 reset();keep();
 function step(){ /* ทำ 1 ช่วง คืน true เมื่อจบ */
  if(!size)return true;if(round>=rounds)return true;
  if(!done){for(const c of free)if(X[c]>=0)put(c,-1);reset();greedy();reset();keep();T=HOT}
  anneal(chunk,T,T*ratio);T*=ratio;done+=chunk;
  if(done>=per){for(let c=0;c<X.length;c++)if(X[c]!==bestX[c])put(c,bestX[c]);reset();polish();done=0;round++}
  return round>=rounds}
 return{step,get progress(){return size?Math.min(1,(round+done/per)/rounds):1},get steps(){return steps},result:()=>bestX.slice(),get cost(){return best}}}
function solve(P,seed){const s=make(P,seed);while(!s.step());return s.result()}
return{make,solve}});
