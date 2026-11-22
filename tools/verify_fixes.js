// Codex 검수(2026-11-22, 대상 e0043ae) 재현 시험 — 고친 판은 모두 통과, 고치기 전 판은 실패해야 함
// 쓰는 법: dist(출시판)를 :8765, dist-web(웹 시험판)을 :8766에 띄운 뒤  node tools/verify_fixes.js
//   다른 주소: REL=http://… WEB=http://… TOSSJS=src/toss.js node tools/verify_fixes.js
const {chromium}=require('playwright');
const fs=require('fs'),vm=require('vm');
const REL=process.env.REL||'http://localhost:8765/',WEB=process.env.WEB||'http://localhost:8766/',TOSSJS=process.env.TOSSJS||'src/toss.js';
const R=[];const ok=(name,pass,info)=>{R.push([name,!!pass]);console.log((pass?'통과':'실패')+'  '+name+(info?'  '+JSON.stringify(info):''));};

// 토스 연결부(src/toss.js)를 가짜 SDK로 돌림 — import 줄만 가짜로 바꿔 끼움
function loadToss(fake){
  let src=fs.readFileSync(TOSSJS,'utf8').replace(/^import[^\n]*\n/m,'const {graniteEvent,Analytics,closeView,getOperationalEnvironment,loadFullScreenAd,showFullScreenAd,SafeArea,IAP}=__FAKE;\n');
  const win={};const ctx={__FAKE:fake,window:win,document:{},setTimeout,clearTimeout,console};ctx.globalThis=ctx;
  vm.runInNewContext(src,ctx);return win.SBToss;
}
function fakeSDK(over){
  const sup=f=>{f.isSupported=()=>true;return f;};
  const base={graniteEvent:{addEventListener(){}},Analytics:{log:async()=>{}},closeView(){},getOperationalEnvironment:()=>'toss',
    SafeArea:{get:()=>({top:0}),subscribe(){}},loadFullScreenAd:sup(()=>()=>{}),showFullScreenAd:sup(()=>{}),
    IAP:{createOneTimePurchaseOrder:sup(()=>()=>{}),getPendingOrders:sup(async()=>({orders:[]})),completeProductGrant:async()=>{},getCompletedOrRefundedOrders:sup(async()=>({orders:[],hasNext:false}))}};
  return Object.assign(base,over||{});
}

(async()=>{
  // ---------- 토스 연결부(노드에서) ----------
  { // 1b 밀린 주문: 지급(저장)이 실패하면 completeProductGrant를 부르지 않아야
    const done=[];const IAP=fakeSDK().IAP;IAP.getPendingOrders=Object.assign(async()=>({orders:[{orderId:'p1',sku:'S'}]}),{isSupported:()=>true});IAP.completeProductGrant=async a=>{done.push(a.params.orderId);};
    const T=loadToss(fakeSDK({IAP}));await T.restore('S',()=>false);
    ok('1b 밀린 주문 지급 실패면 완료 처리 안 함',done.length===0,{done});
  }
  { // 11 광고: 끝난 뒤 늦은 loaded·두 번 loaded가 다시 보여 주기를 부르면 안 됨
    let onLoad=null,shows=0;const showFullScreenAd=Object.assign(o=>{shows++;o.onEvent({type:'dismissed'});},{isSupported:()=>true});
    const loadFullScreenAd=Object.assign(o=>{onLoad=o.onEvent;return()=>{};},{isSupported:()=>true});
    const T=loadToss(fakeSDK({loadFullScreenAd,showFullScreenAd}));let calls=0;T.showAd('g',()=>calls++);
    onLoad({type:'loaded'});onLoad({type:'loaded'});
    ok('11 광고 loaded 두 번이어도 한 번만 보여 줌',shows===1&&calls===1,{shows,calls});
  }

  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  async function page(base,hash,init){
    const ctx=await b.newContext({viewport:{width:390,height:780}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    if(init)await p.addInitScript(init);
    await p.goto(base+(hash||''));await p.waitForFunction(()=>typeof save!=='undefined',null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(600);
    return {p,errs,close:()=>ctx.close()};
  }
  const prep=`save.chipTip=1;save.cleared={0:true,1:true,2:true};save.firstShot=1;`;

  { // 1 평생권 저장 실패 → 지급 실패로 돌려줘야
    const {p,close}=await page(REL);
    const r=await p.evaluate(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('full');};let g;try{save.lifetime=false;g=grantLifetime('o1','buy');}finally{Storage.prototype.setItem=o;}return {g,life:save.lifetime};});
    ok('1 저장 실패면 평생권 지급 실패',r.g===false&&r.life===false,r);await close();
  }
  { // 2 업그레이드 같은 순간 두 번 → 한 번만, 음수 없음
    const {p,close}=await page(REL);
    const r=await p.evaluate(p=>{eval(p);save.chips=1;save.shotLv=0;setMission(0);go('lobby');render();const btns=lobbyBtns.filter(b=>b.r[0]>200&&b.r[1]>=314&&b.r[1]<330);btns[0].fn();btns[0].fn();return {chips:save.chips,lv:save.shotLv};},prep);
    ok('2 업그레이드 두 번 눌려도 구슬 음수·이중 차감 없음',r.chips===0&&r.lv===1,r);
    const r2=await p.evaluate(()=>{save.chips=5;save.shotLv=0;go('lobby');render();const b=lobbyBtns.find(b=>b.r[0]>200&&b.r[1]>=314&&b.r[1]<330);const rc=cv.getBoundingClientRect();const x=rc.left+ox+(b.r[0]+50)*scale,y=rc.top+oy+(b.r[1]+29)*scale;
      cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,isPrimary:true,pointerId:1,bubbles:true}));cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,isPrimary:false,pointerId:2,bubbles:true}));return {chips:save.chips,lv:save.shotLv};});
    ok('2b 두 손가락으로 눌러도 한 단계만',r2.lv===1&&r2.chips===4,r2);await close();
  }
  { // 3 깨진 저장·이어 하기
    const {p,errs,close}=await page(REL,'',()=>{try{localStorage.setItem('snow_save_v2',JSON.stringify({cleared:null,legends:null,chips:'x',chipTip:1}));localStorage.setItem('sb_resume_v1',JSON.stringify({v:1,m:0}));}catch(e){}});
    const r=await p.evaluate(()=>{const out={};try{go('map');render();out.map=true;}catch(e){out.map=String(e);}try{setMission(0);go('lobby');render();out.lobby=true;}catch(e){out.lobby=String(e);}
      try{out.resume=loadResume()===null;resumeMission();out.after=state;}catch(e){out.resume=String(e);}return out;});
    ok('3 깨진 저장·이어 하기로 멈추지 않음',r.map===true&&r.lobby===true&&r.resume===true&&errs.length===0,{r,errs});await close();
  }
  { // 4 이어 하기 사진이 판 배열과 분리
    const {p,close}=await page(REL);
    const r=await p.evaluate(p=>{eval(p);startMission(0);banner=null;state='aim';snapshot();const g=groups.find(g=>!g.fleeing),y0=resumeData.groups[0].caps[0][1];g.caps[0][1]+=50;if(g.home)g.home[1]+=50;return {same:resumeData.groups[0].caps[0][1]===y0};},prep);
    ok('4 이어 하기 사진이 판 움직임에 안 섞임',r.same,r);await close();
  }
  { // 5 첫 무료 부활 두 번 눌림 → 한 번만
    const {p,close}=await page(REL);
    const r=await p.evaluate(p=>{eval(p);save.freeRevUsed=0;save.chips=0;startMission(0);banner=null;chanceUsed=false;offerChance('shots');render();const s0=shotsLeft;const fb=hudBtns[0];fb.fn();fb.fn();return {d:shotsLeft-s0,state};},prep);
    ok('5 무료 부활 한 판에 한 번만',r.d===3,r);await close();
  }
  { // 6 복원 첫 조회 실패 뒤 다시 시도
    const {p,close}=await page(REL);
    const r=await p.evaluate(async()=>{let n=0;window.SBToss={env:'toss',restore:async()=>{n++;if(n===1)throw new Error('net');return {owned:true,orderId:'o9'};},iapSupported:()=>true,close(){},log(){},topInset:()=>0};
      try{restoreDone=false;}catch(e){}save.lifetime=false;window.SBRestore('boot');await new Promise(r=>setTimeout(r,50));window.SBRestore('retry');await new Promise(r=>setTimeout(r,50));return {n,life:save.lifetime};});
    ok('6 복원 실패 뒤 다시 시도하면 되살아남',r.n===2&&r.life===true,r);await close();
  }
  { // 7 출시판은 토스 없으면 가짜 결제 안 함 / 웹 시험판은 가짜 결제
    const a=await page(REL);const r=await a.p.evaluate(async()=>{save.lifetime=false;buyLifetime('t');await new Promise(r=>setTimeout(r,2000));return {life:save.lifetime,canBuy:PLAT.canBuy()};});await a.close();
    const w=await page(WEB);const rw=await w.p.evaluate(async()=>{save.lifetime=false;buyLifetime('t');await new Promise(r=>setTimeout(r,2000));return {life:save.lifetime};});await w.close();
    ok('7 출시판 토스 밖에선 무료 평생권 없음(웹 시험판은 가짜 결제 그대로)',r.life===false&&r.canBuy===false&&rw.life===true,{rel:r,web:rw});
  }
  { // 8 시계를 뒤로 돌렸을 때 충전 대기
    const {p,close}=await page(REL);
    const r=await p.evaluate(p=>{eval(p);save.lifetime=false;save.tickets=0;save.ticketAt=Date.now()+24*3600e3;const n=tickets();return {n,wait:ticketWait()};},prep);
    const m=+r.wait.split(':')[0];ok('8 시계 역행해도 30분 안에 충전',m<=30,r);await close();
  }
  { // 9 잘못 인코딩된 ?t= 링크(웹 시험판)에서도 게임이 켜짐
    const {p,errs,close}=await page(WEB,'?t=%E0%A4%A');const r=await p.evaluate(()=>typeof t==='number'?t:-1);
    ok('9 잘못된 테스터 링크로도 부팅',r>0&&errs.length===0,{t:r,errs});await close();
  }
  { // 10 출시판에선 #ch2로 시험 미션 못 들어감
    const {p,close}=await page(REL,'#ch2');
    const r=await p.evaluate(p=>{eval(p);go('map');render();const c=lobbyBtns.find(b=>b.r[1]===542);c.fn();return {m:curMission,state};},prep);
    ok('10 출시판 #ch2 시험 미션 막힘',r.m!==CH2_TEST_IDX(r),r);await close();
  }
  await b.close();
  const bad=R.filter(x=>!x[1]);console.log(bad.length?`실패 ${bad.length}개 / ${R.length}`:`모두 통과 (${R.length}개)`);process.exit(bad.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
function CH2_TEST_IDX(){return 5;}
