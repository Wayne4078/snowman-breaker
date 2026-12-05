// 첫 판 손가락 안내 + 판 끝 꽃가루(대표 12/4 "ㄱㄱ") + 앞 미션 공 줍기(12/6) 확인 — dist를 :8765에 띄운 뒤 node tools/tut_confetti_test.js [주소]
// 실패가 하나라도 있으면 실패 코드 1. GIF=폴더 를 주면 움직임 프레임(png)도 남김
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL);await p.waitForFunction(()=>typeof save!=='undefined');await p.waitForTimeout(400);
const R=[];const ok=(n,v,i)=>{R.push(!!v);console.log((v?'통과':'실패')+'  '+n+(i!==undefined?'  '+JSON.stringify(i):''));};
let r=await p.evaluate(()=>{paused=true;save.tutAim=0;setMission(0);startMission(0);banner=null;boostTip=null;chipTip=null;render();return {on:tutOn(),tgt:!!tutTarget()};});
ok('처음 손님 1번 미션: 손가락 안내 켜짐',r.on&&r.tgt,r);
r=await p.evaluate(()=>{fire([0,-1]);return {tut:save.tutAim,on:tutOn()};});
ok('첫 발사하면 안내 끝(저장)',r.tut===1&&!r.on,r);
r=await p.evaluate(()=>{setMission(0);startMission(0);banner=null;return tutOn();});
ok('두 번째 판부터는 안 나옴',r===false,r);
r=await p.evaluate(()=>{save.tutAim=0;setMission(1);startMission(1);banner=null;return tutOn();});
ok('2번 미션에선 안 나옴',r===false,r);
r=await p.evaluate(()=>{setMission(0);startMission(0);banner=null;finishMatch(true);render();const early=hudBtns.length;const cv=document.querySelectorAll('canvas').length;
  t+=resDelay()+.5;render();return {early,late:hudBtns.length,canvases:cv,delay:resDelay()};});
ok('이기면 2.6초 동안 결과 카드 안 뜸 → 뒤에 뜸',r.early===0&&r.late>0&&r.delay===2.6,r);
await p.waitForTimeout(1300);
r=await p.evaluate(()=>document.querySelectorAll('canvas').length);
ok('꽃가루 캔버스가 생김',r>=2,r);
r=await p.evaluate(()=>{setMission(0);startMission(0);banner=null;finishMatch(true);const e0=endT;const [x,y]=[180,300];
  const ev=new PointerEvent('pointerdown',{clientX:0,clientY:0,isPrimary:true});document.querySelector('canvas').dispatchEvent(ev);return {skipped:t-endT>=resDelay()-1e-6,moved:endT!==e0};});
ok('꽃가루 중 누르면 바로 결과로',r.skipped&&r.moved,r);
r=await p.evaluate(()=>{setMission(0);startMission(0);banner=null;finishMatch(false);render();return {d:resDelay(),btn:hudBtns.length};});
ok('진 판은 기다림 없음',r.d===0&&r.btn>0,r);
r=await p.evaluate(()=>{Object.assign(save,{pocketLv:0});const o=[];for(const m of [0,1,2]){setMission(m);startMission(m);banner=null;o.push({cap:pocketCap,balls:groups.filter(g=>g.ball).length});}return o;});
ok('주머니 처음 3칸, 1·2번 미션 공 무리 5개(대표 12/6)',r[0].cap===3&&r[0].balls===5&&r[1].balls===5&&r[2].balls<5,r);
ok('오류 없음',errs.length===0,errs);
if(process.env.GIF){const D=process.env.GIF;
  await p.evaluate(()=>{save.tutAim=0;setMission(0);startMission(0);banner=null;boostTip=null;chipTip=null;paused=true;});
  for(let i=0;i<24;i++){await p.evaluate(k=>{t=100+k*.1;render();},i);await p.screenshot({path:`${D}/tut_${String(i).padStart(2,'0')}.png`});}
  await p.evaluate(()=>{paused=false;setMission(0);startMission(0);banner=null;finishMatch(true);});
  for(let i=0;i<20;i++){await p.waitForTimeout(170);await p.screenshot({path:`${D}/win_${String(i).padStart(2,'0')}.png`});}
}
const fail=R.filter(x=>!x).length;console.log(fail?`실패 ${fail}개`:`모두 통과 (${R.length}개)`);await b.close();process.exit(fail?1:0);})();
