// 남는 구슬로 대왕 눈덩이 키우기(대표 결정 2026-11-09) 확인 — dist를 :8765에 띄운 뒤 node tools/legend_grow_test.js [주소]
// 실패가 하나라도 있으면 실패 코드 1. SHOT=폴더 를 주면 준비 화면 사진도 남김
const {chromium}=require('playwright');
const URL=process.argv[2]||'http://localhost:8765/';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:780}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(URL);await p.waitForFunction(()=>typeof save!=='undefined');await p.waitForTimeout(400);
const R=[];const ok=(n,v,i)=>{R.push(!!v);console.log((v?'통과':'실패')+'  '+n+(i!==undefined?'  '+JSON.stringify(i):''));};
// 준비 화면을 그리고, 대왕 눈덩이 카드 오른쪽(키우기 자리)을 누름
const setup=`(o)=>{Object.assign(save,{shotLv:o.m,ballLv:o.m,pocketLv:o.m,bagLv:o.m,chips:o.c,legends:{bowling:o.lv},equipLegend:o.lv?'bowling':null,cleared:{0:1,1:1,2:1},seenLegend:true});
  setMission(2);go('lobby');render();}`;
const press=`()=>{const x=W-60,y=216+31;const bt=lobbyBtns.find(q=>x>=q.r[0]&&x<=q.r[0]+q.r[2]&&y>=q.r[1]&&y<=q.r[1]+q.r[3]);if(bt)bt.fn();render();return {lv:save.legends.bowling,chips:save.chips,eq:save.equipLegend};}`;
const run=async(o)=>{await p.evaluate(`(${setup})(${JSON.stringify(o)})`);return p.evaluate(`(${press})()`);};
let r;
r=await run({m:9,c:9,lv:1});ok('네 줄을 다 안 키웠으면 구슬로 못 키움',r.lv===1&&r.chips===9,r);
r=await run({m:10,c:3,lv:1});ok('다 키운 뒤 구슬 3개로 Lv.1→2',r.lv===2&&r.chips===0,r);
r=await run({m:10,c:2,lv:1});ok('구슬 모자라면 안 키워짐',r.lv===1&&r.chips===2,r);
r=await run({m:10,c:99,lv:10});ok('Lv.10이면 더 안 키워짐',r.lv===10&&r.chips===99,r);
r=await run({m:10,c:99,lv:0});ok('장인을 아직 못 잡았으면 구슬로 못 얻음',r.lv===0&&r.chips===99,r);
r=await run({m:10,c:99,lv:4});ok('값은 지금 레벨 기준(Lv.4→5는 4개)',r.lv===5&&r.chips===95,r);
r=await p.evaluate(`(()=>{(${setup})({m:10,c:0,lv:3});const bt=lobbyBtns.find(q=>40>=q.r[0]&&40<=q.r[0]+q.r[2]&&247>=q.r[1]&&247<=q.r[1]+q.r[3]);const before=save.equipLegend;bt&&bt.fn();return {before,after:save.equipLegend};})()`);
ok('카드 왼쪽은 그대로 장착/해제',r.before==='bowling'&&r.after===null,r);
r=await p.evaluate(()=>[...document.scripts].some(s=>s.textContent.includes('save.legends[k]=Math.min(LEG_MAX,had+1)')));
ok('잡을 때 레벨 올림에 Lv.10 상한이 걸려 있음(코드 확인)',r,r);
r=await p.evaluate(()=>{Object.assign(save,{shotLv:3,ballLv:3,legends:{bowling:6},equipLegend:'bowling'});setMission(0);startMission(0);banner=null;fire([0,-1]);for(let k=0;k<400;k++){update(1/60);const bb=balls.find(x=>x.r>=11&&x.pierce!==undefined&&x.bowl);if(bb)return bb.pierce;}return null;});
ok('Lv.6 대왕 눈덩이는 9명까지 뚫음(3+레벨)',r===9,r);
ok('오류 없음',errs.length===0,errs);
if(process.env.SHOT){for(const [n,o] of [['grow_lv3',{m:10,c:7,lv:3}],['grow_short',{m:10,c:2,lv:8}],['grow_max',{m:10,c:20,lv:10}]]){await p.evaluate(`(${setup})(${JSON.stringify(o)})`);await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOT}/${n}.png`});}
  await p.setViewportSize({width:320,height:568});await p.evaluate(`(${setup})({m:10,c:7,lv:3})`);await p.waitForTimeout(300);await p.screenshot({path:`${process.env.SHOT}/grow_small.png`});}
const fail=R.filter(x=>!x).length;console.log(fail?`실패 ${fail}개`:`모두 통과 (${R.length}개)`);await b.close();process.exit(fail?1:0);})();
