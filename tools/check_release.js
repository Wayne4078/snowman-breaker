// 출시판 검사: 토스에 올릴 dist가 웹 시험판 스위치를 켜지 않았는지(가짜 결제·#ch2·테스트 기록은 웹 시험판에서만)
const fs=require('fs'),path=require('path');
const dir=process.argv[2]||'dist',h=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const bad=[];
if(!h.includes("const SB_TARGET='release'"))bad.push("SB_TARGET이 'release'가 아님");
if(h.includes("'__SB_TARGET__'"))bad.push('SB_TARGET 자리가 안 채워짐');
for(const w of ['maxPulses','survey:function','userAgent','document.referrer.slice'])if(h.includes(w))bad.push('옛 기록 키트 흔적: '+w);
if(bad.length){console.error('출시판 검사 실패:\n- '+bad.join('\n- '));process.exit(1);}
console.log('출시판 검사 통과 ('+dir+')');
