// 코드 리뷰 고친 것 확인: 이어 하기 구슬 칸, 부활 창 건너뛰기, 소리 다시 만들기, 한마디 없음, 결과→다음 미션, 오류 0
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const p=await b.newPage({viewport:{width:390,height:780}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/');await p.waitForFunction(()=>typeof save!=='undefined');await p.waitForTimeout(500);
const R={};const ok=(k,v)=>{R[k]=v?'통과':'실패';};
// 1 이어 하기: 구슬 2개 든 판을 저장 → 이어 하기 → 아래 칸에 2개 보여야
R.resume=await p.evaluate(()=>{save.chipTip=1;startMission(0);banner=null;chipsRun=2;snapshot();state='title';chipShown=0;resumeMission();return chipShown===2&&chipsRun===2;});
ok('이어하기_구슬칸',R.resume);
// 2 부활 창: 토스처럼 광고 없음 + 무료 이미 씀 + 업그레이드 있음 + 구슬 2개 → 창 없이 바로 결과
R.skip=await p.evaluate(()=>{PLAT.adOk=()=>false;save.freeRevUsed=1;save.lifetime=false;save.shotLv=1;save.chips=2;startMission(0);banner=null;chanceUsed=false;offerChance('shots');return state==='lose';});
ok('부활창_못누르면_건너뜀',R.skip);
R.show=await p.evaluate(()=>{save.chips=3;startMission(0);banner=null;chanceUsed=false;offerChance('shots');return state==='chance';});
ok('부활창_구슬3개면_뜸',R.show);
R.free=await p.evaluate(()=>{save.freeRevUsed=0;save.chips=0;startMission(0);banner=null;chanceUsed=false;offerChance('shots');return state==='chance';});
ok('부활창_첫무료면_뜸',R.free);
// 3 소리: 앱 갔다 오면(visible) 다음 손길에 새 장치
R.audio=await p.evaluate(async()=>{audio();const a1=ac;Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));
  Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'visible'});document.dispatchEvent(new Event('visibilitychange'));
  document.dispatchEvent(new Event('pointerdown'));await new Promise(r=>setTimeout(r,200));return !!a1&&ac!==a1&&!!ac;});
ok('소리_돌아오면_새장치',R.audio);
// 4 한마디·질문 없음
R.nofb=await p.evaluate(()=>!document.getElementById('fb')&&typeof openFeedback==='undefined'&&typeof ptAfterMatch==='undefined');
ok('한마디_질문_없음',R.nofb);
R.pause=await p.evaluate(()=>{startMission(0);banner=null;state='aim';openPause('t');render();return pauseBtns.length===6;});
ok('쉬기_버튼6개',R.pause);
// 5 이긴 뒤 구슬 쓰러 가기 → 다음 미션 준비
R.next=await p.evaluate(()=>{paused=false;save.chips=5;setMission(0);startMission(0);finishMatch(true);t+=resDelay();render();hudBtns[0].fn();return state==='lobby'&&curMission===1;});
ok('이긴뒤_다음미션',R.next);
// 6 봇으로 1번 미션 한 판 끝까지(오류 없이)
R.play=await p.evaluate(()=>{save.shotLv=3;save.ballLv=3;setMission(0);startMission(0);for(let s=0;s<60&&(state==='aim'||state==='chance');s++){for(let k=0;k<200&&banner;k++)update(1/60);if(state==='chance'){useChance('cocoa');continue;}const g=groups.find(g=>g.born>0)||bossG;if(!g)break;const [x,y]=labelPos(g);let dx=x-shooterX,dy=Math.min(-20,y-(FLOOR-6)),l=Math.hypot(dx,dy);fire([dx/l,dy/l]);for(let k=0;k<1200&&state==='shooting';k++)update(1/30);}return state;});
R.play_ok=['win','lose'].includes(R.play);
console.log(JSON.stringify(R),'errs',JSON.stringify(errs));await b.close();
// 하나라도 실패·오류면 실패 코드로 끝냄(Codex 12)
const fails=Object.entries(R).filter(([k,v])=>v==='실패').map(([k])=>k);if(!R.play_ok)fails.push('play');if(errs.length)fails.push('errs');
if(fails.length){console.error('실패: '+fails.join(', '));process.exit(1);}console.log('모두 통과');})().catch(e=>{console.error(e);process.exit(1);});
