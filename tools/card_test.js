// 2챕터 카드 고르기 시험판 확인 — dist(출시판)을 :8765, dist-web(웹 시험판)을 :8766에 띄운 뒤 node tools/card_test.js
// 실패가 하나라도 있으면 실패 코드 1. N=판 수(기본 20)로 봇 승률도 잰다
const {chromium}=require('playwright');
const REL=process.env.REL||'http://localhost:8765/',WEB=process.env.WEB||'http://localhost:8766/',N=+process.env.N||20;
(async()=>{const b=await chromium.launch();const R=[];const ok=(n,v,i)=>{R.push(!!v);console.log((v?'통과':'실패')+'  '+n+(i!==undefined?'  '+JSON.stringify(i):''));};
const page=async(url)=>{const p=await b.newPage({viewport:{width:390,height:780}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(url);await p.waitForFunction(()=>typeof save!=='undefined');await p.waitForTimeout(600);return [p,errs];};
// 판을 시작하고 첫 카드 창까지
const startAndOffer=`()=>{startMission(CH2_TEST);banner=null;boostTip=null;update(1/60);return {state,opts:cardOffer&&cardOffer.opts};}`;
// 봇 한 판: 카드 창이 뜨면 pick(무작위) 또는 건너뜀(skip=true면 카드 없이)
const botRun=`(skip)=>{startMission(CH2_TEST);banner=null;boostTip=null;if(skip)cardPicks=CARD_AT.length;let offers=0;
  for(let s=0;s<400;s++){for(let k=0;k<300&&banner;k++)update(1/60);update(1/60);
    if(state==='cards'){offers++;pickCard(cardOffer.opts[Math.floor(Math.random()*3)]);continue;}
    if(state==='chance'){useChance('cocoa');continue;}
    if(state!=='aim')break;
    const g=groups.filter(g=>g.born>0&&!g.fly&&!g.fence).sort((a,b)=>gBottom(b)-gBottom(a))[0]||bossG;if(!g)break;const [x,y]=labelPos(g);const fences=groups.filter(q=>q.fence&&q.born>0);const blocked=(tx,ty)=>fences.some(q=>{const c=q.caps[0];for(let u=0;u<=1;u+=.02){const px=shooterX+(tx-shooterX)*u,py=(FLOOR-6)+(ty-(FLOOR-6))*u;if(segPt(px,py,c)<q.r+8)return true;}return false;});let tx=x,ty=y;if(blocked(tx,ty)){const opts=[];for(const q of groups.filter(q=>q.born>0&&!q.fly&&!q.fence&&q.hp>0)){const [qx,qy]=labelPos(q);if(!blocked(qx,qy))opts.push([gBottom(q),qx,qy]);}opts.sort((a,b)=>b[0]-a[0]);if(opts.length){tx=opts[0][1];ty=opts[0][2];}}let dx=tx-shooterX,dy=Math.min(-20,ty-(FLOOR-6)),l=Math.hypot(dx,dy);fire([dx/l,dy/l]);if(state==="aim"){for(let k=0;k<30;k++)update(1/60);continue;}
    for(let k=0;k<2400&&state==='shooting';k++)update(1/30);}
  return {state,offers,picks:cardPicks,deck:{...deck}};}`;

let [p,errs]=await page(WEB+'?cardtest');
let r=await p.evaluate(()=>({state,m:curMission,ch2:CH2_TEST,shots:null}));ok('카드 시험판 주소로 열면 바로 2챕터 시험 판 준비 화면',r.state==='lobby'&&r.m===r.ch2,r);
r=await p.evaluate(`(${startAndOffer})()`);ok('판 시작하면 카드 창(셋 중 하나)',r.state==='cards'&&r.opts&&r.opts.length===3,r);
r=await p.evaluate(()=>({shots:maxShots,balls:ballsPerShot}));ok('시험판은 네 줄 다 키운 상태(샷 30·한 번에 13)',r.shots===30&&r.balls===13,r);
r=await p.evaluate(()=>{const before=shotsLeft;cardOffer.opts=['cocoa','big','icicle'];pickCard('cocoa');return {state,d:shotsLeft-before,lv:cardLv('cocoa')};});
ok('따끈 코코아: 고르면 샷 +2, 판 이어짐',r.state==='aim'&&r.d===2&&r.lv===1,r);
r=await p.evaluate(()=>{deck.big=2;state='aim';fire([0,-1]);for(let k=0;k<5;k++)update(1/60);const bl=balls[0];const o={r:bl&&bl.r,BR,card:bl&&bl.card};for(let k=0;k<3000&&state==='shooting';k++)update(1/30);return o;});
ok('왕눈뭉치 Lv2: 눈뭉치 크기 1.6배, 대왕 눈덩이 그림 아님',Math.abs(r.r-r.BR*1.6)<.01&&r.card===true,r);
r=await p.evaluate(()=>{startMission(CH2_TEST);banner=null;cardPicks=3;deck={icicle:2};state='aim';fire([0,-1]);for(let k=0;k<5;k++)update(1/60);const t0=balls[0].thru;let minThru=t0,hits=0;const k0=killedTotal;
  for(let k=0;k<3000&&state==='shooting';k++){update(1/60);for(const b of balls)minThru=Math.min(minThru,b.thru);}return {t0,minThru,hits:killedTotal-k0};});
ok('고드름 Lv2: 공마다 2번 뚫고 지나감(뚫으면 줄어듦)',r.t0===2&&r.minThru<2,r);
r=await p.evaluate(()=>{startMission(CH2_TEST);banner=null;cardPicks=3;deck={split:1};state='aim';ballsPerShot=1;fire([.8,-.6]);let mx=0;for(let k=0;k<3000&&state==='shooting';k++){update(1/60);mx=Math.max(mx,balls.length);}return {mx};});
ok('갈래 눈뭉치: 벽에 맞으면 공이 둘로',r.mx>=2,r);
r=await p.evaluate(()=>{startMission(CH2_TEST);banner=null;cardPicks=3;deck={freeze:1};const ev=freezeEvery(),out=[];
  for(let s=0;s<ev;s++){state='aim';const had=new Map(groups.map(g=>[g,g.tdy]));fire([0,-1]);for(let k=0;k<3000&&state==='shooting';k++)update(1/30);
    out.push([...new Set([...had].filter(([g])=>groups.includes(g)&&!g.boss&&!g.legend).map(([g,t0])=>Math.round(g.tdy-t0)))]);if(state!=='aim')break;}
  return {ev,out,STEP};});
// 1~3번째는 한 칸(STEP)씩 내려오고, 4번째는 남아 있던 무리가 하나도 안 움직임(빈 판 채움도 쉼)
ok('얼음판 Lv1: 4번째 쏠 때는 아무도 안 내려옴',r.ev===4&&r.out.length===4&&r.out.slice(0,3).every(m=>m.includes(r.STEP))&&r.out[3].length===1&&r.out[3][0]===0,r);
r=await p.evaluate(()=>{startMission(CH2_TEST);banner=null;cardPicks=3;deck={blizzard:3};let strikesSeen=0,boltsSeen=0;
  for(let s=0;s<4;s++){state='aim';fire([Math.random()-.5,-1]);for(let k=0;k<3000&&state==='shooting';k++){update(1/60);strikesSeen=Math.max(strikesSeen,strikes.length);boltsSeen=Math.max(boltsSeen,bolts.length);}if(state!=='aim')break;}
  return {strikesSeen,boltsSeen};});
ok('눈보라 Lv3: 맞힌 곳에 하늘에서 눈덩이(줄기 그림)',r.strikesSeen>0&&r.boltsSeen>0,r);
r=await p.evaluate(`(${botRun})(false)`);ok('봇 한 판: 카드 창은 최대 3번, 오류 없이 끝남',['win','lose'].includes(r.state)&&r.offers<=3&&r.picks<=3,r);
r=await p.evaluate(()=>{setMission(0);startMission(0);banner=null;for(let k=0;k<120;k++)update(1/60);return {state,on:cardsOn()};});
ok('골목 판에는 카드 창이 안 나옴',r.state==='aim'&&r.on===false,r);
r=await p.evaluate(()=>{startMission(CH2_TEST);banner=null;boostTip=null;update(1/60);const k=cardOffer.opts[1];pickCard(k);snapshot();const d={...deck};state='title';resumeMission();return {same:JSON.stringify(deck)===JSON.stringify(d),picks:cardPicks};});
ok('이어 하기: 고른 카드가 그대로 남음',r.same&&r.picks===1,r);
// 나무 울타리(대표 11/27): 판마다 3개 이상, 공이 튕기고 안 부서짐, 고드름도 못 뚫음, 위험선에 닿아도 지지 않음
r=await p.evaluate(()=>{const n=[];for(let i=0;i<20;i++){startMission(CH2_TEST);n.push(groups.filter(g=>g.fence).length);}return {min:Math.min(...n),max:Math.max(...n)};});
ok('울타리: 2챕터 시험 판마다 3~4개',r.min>=3&&r.max<=4,r);
const fenceShot=`(ice)=>{startMission(CH2_TEST);banner=null;cardPicks=3;deck=ice?{icicle:3}:{};const f=groups.find(g=>g.fence);groups=[f,bossG];f.caps[0]=[130,300,230,300];f.tdy=f.dy=0;f.born=1;
  shooterX=targetX=180;state='aim';ballsPerShot=1;fire([0,-1]);let minY=999;for(let k=0;k<400&&state==='shooting';k++){update(1/60);for(const bl of balls)minY=Math.min(minY,bl.y);}return {minY:Math.round(minY),alive:groups.includes(f)};}`;
r=await p.evaluate(`(${fenceShot})(false)`);ok('울타리: 위로 쏜 공이 울타리 밑에서 튕겨 내려옴, 울타리는 그대로',r.minY>=300&&r.alive,r);
r=await p.evaluate(`(${fenceShot})(true)`);ok('울타리: 고드름 Lv3도 못 뚫음',r.minY>=300&&r.alive,r);
r=await p.evaluate(()=>{startMission(CH2_TEST);banner=null;cardPicks=3;const f=groups.find(g=>g.fence);for(const g of groups)if(!g.fence&&!g.boss)g.dead=true;groups=groups.filter(g=>!g.dead);
  const yb=FENCE_SINK-8;f.caps[0]=[130,yb,230,yb];f.tdy=f.dy=0;f.born=1;state='aim';shotsLeft=5;fire([0,-1]);for(let k=0;k<3000&&state==='shooting';k++)update(1/30);for(let k=0;k<30;k++)update(1/30);return {state,gone:!groups.includes(f)};});
ok('울타리: 판 아래쪽(FENCE_SINK)까지 내려오면 지지 않고 사라짐',r.state==='aim'&&r.gone,r);
// 승률(봇, 무작위 카드) — 참고용 숫자
const wr=async(skip)=>{let w=0;for(let i=0;i<N;i++){const q=await p.evaluate(`(${botRun})(${skip})`);if(q.state==='win')w++;}return w;};
const wNo=await wr(true),wYes=await wr(false);console.log(`참고  봇 승률(${N}판씩): 카드 없이 ${wNo}/${N}, 무작위 카드 ${wYes}/${N}`);
ok('웹 시험판 오류 없음',errs.length===0,errs.slice(0,3));
await p.close();
[p,errs]=await page(REL+'?cardtest');
r=await p.evaluate(()=>({state,card:CARD_TEST,m:curMission}));ok('출시판은 ?cardtest를 붙여도 시험판이 안 열림',r.card===false&&r.state!=='lobby',r);
ok('출시판 오류 없음',errs.length===0,errs.slice(0,3));
const fail=R.filter(x=>!x).length;console.log(fail?`실패 ${fail}개`:`모두 통과 (${R.length}개)`);await b.close();process.exit(fail?1:0);})();
