# 눈사람 브레이커 — 코드 리뷰 안내 (2026-11-22)

외부 코드 리뷰용 안내입니다. 처음 보는 사람이 30분 안에 구조를 잡을 수 있게 썼습니다.

## 1. 무엇인가
- 토스 미니앱(앱인토스 WebView)용 캔버스 게임. 블롭 브릭 브레이커(원작 「Zombie Breaker」를 눈싸움 테마로).
- 프레임워크 없음. 게임 전체가 `index.html` 한 파일(인라인 JS, 약 1,600줄·120KB). 그림은 전부 코드로 그림, 소리는 WebAudio 합성 + 배경음악 mp3 하나.
- 논리 화면 360×700. 손님은 60·70대가 많아 글씨 14px·버튼 48px 이상이 규칙.

## 2. 파일
| 파일 | 내용 |
|---|---|
| `index.html` | 게임 전체. 아래 3번 지도 참고 |
| `src/toss.js` | 토스 SDK 연결(분석·닫기·SafeArea·광고·인앱결제·뒤로 가기) → `window.SBToss`. 토스 밖에선 조용히 아무것도 안 함 |
| `tools/subset_font.py` | index.html에 쓰인 글자만 남긴 Jua 글꼴 생성(빌드 전 필수) |
| `tools/review_test.js` | 리뷰 확인 자동 검사(Playwright, 9개) |
| `tools/sim.js` `curve.js` `prog.js` | 봇 밸런스 시뮬레이션(미션별 승률·완주 시간) |
| `tools/grac_record.js` | 게관위 서류용 화면 녹화 스크립트 |
| `ANALYTICS.md` | 분석 이벤트 표 |
| `CLAUDE.md` | 결정 사항(룰·수치·BM) — 리뷰 때 "왜 이렇게 했나"의 근거 |
| `store/` | 토스 콘솔 등록 이미지·문구 |

## 3. index.html 지도 (줄 번호는 커밋 기준 대략)
| 줄 | 구역 |
|---|---|
| 19–116 | 플레이테스트 키트(`PT`) — `?t=이름`·`?dev` 링크에서만 켜짐 |
| 118 | 기본 설정 |
| 127 | **플랫폼 이음새 `PLAT`** — 광고·분석·닫기·위쪽 여백·결제는 게임이 이것만 부름 |
| 157 | 저장(`localStorage` 키 `snow_save_v2`) |
| 162 | 도전권(5장, 30분에 1장) |
| 189 | 평생권 인앱결제: `grantLifetime`(지급은 이 한 곳) · `buyLifetime` · `SBRestore` · `iapLedger` |
| 231 | 보상형 광고(`AD_GROUPS` — 아직 비어 있음) |
| 251 | 분석 `track()` |
| 295 | 전설 고수·전설 공 |
| 313 | 소리(`audio()` = iOS 공용 처방, `out()` 압축기) |
| 378 | 미션 데이터 `MISSION_DEFS` |
| 440 | 판 상태 변수 |
| 526 | 입력 / 555 `go()` 화면 전환 |
| 557 | 잠깐 쉬기·뒤로 가기·이어 하기 저장 |
| 632 | `update(dt)` 물리·판 진행 / 862 `finishMatch` / 871 `offerChance`(부활) |
| 899 | 그리기 / 1204 `renderMain` |
| 1362 | 첫 화면·미션 고르기·준비(업그레이드) 화면 |
| 1571 | 메인 루프 / 1575 부팅 |

## 4. 돌려 보기
```
npm i
python3 tools/subset_font.py && npx vite build     # dist/
(cd dist && python3 -m http.server 8765)
node tools/review_test.js                          # 9개 검사, errs [] 이어야 함
npx ait build                                      # 토스 번들 .ait
```
주소 뒤 `#events`: 화면 왼쪽 아래에 최근 분석 이벤트가 보임. `?dev`: PD 시험판.

## 5. 리뷰 때 알아 둘 것 (알고 있는 것)
- **쓰지 않는 옛 코드가 남아 있음.** `equip`은 항상 빈 배열이라 `has('spring'|'sticky'|'missile')` 쪽(약 446·679·723·746·752·1121–1124·1225줄)은 실행되지 않음. 지우지 않은 이유: 게관위 등급 심의 중이라 신청 빌드와 차이를 최소로 두려고. 등급 뒤 정리 예정.
- **숨은 시험 경로 `#ch2`**: 지도에서 2챕터 카드를 누를 때 주소에 `#ch2`가 있으면 시험용 미션(`CH2_TEST`)으로 감. 손님 화면에선 예고 영상만 나옴. 이것도 등급 뒤 정리 대상.
- **공개 키**: `SB_KEY`는 Supabase publishable 키(익명 INSERT만, SELECT 막힘). 요청은 우리 중계 주소 `api.arinplay.app`을 거침.
- **결제 장부 `iap_ledger` 표가 아직 없음** → 장부 POST는 실패하고 조용히 넘어감(결제·지급엔 영향 없음, 지급 기준은 토스 주문 내역). 표 만들기는 대표 승인 대기.
- **광고 그룹 ID 비어 있음** → 토스에선 광고 버튼이 숨고 부활은 무료 1회·구슬로만.
- 손님 의견 받기 기능(한마디·말풍선 질문)은 11/22 전부 뺌.

## 6. 기준 커밋
- 리뷰 대상: `main` 최신(이 안내 포함).
- 게관위에 낸 빌드: 커밋 `7615cc6`(로컬 태그 `grac-submitted-20261120`). 차이는 `git diff 7615cc6 006ea0b`.

---
**English summary for external reviewers:** Single-file canvas game (`index.html`, vanilla JS, no framework) for a Toss in-app WebView; `src/toss.js` wraps the Toss SDK (analytics, ads, IAP, safe area, back button) behind `window.SBToss`, and the game only talks to it through the `PLAT` object. Build with Vite, run `node tools/review_test.js` against `dist/` served on :8765. Known items: dead legacy item code (`equip` is always empty), a hidden `#ch2` test path, a publishable Supabase key behind our relay, and an `iap_ledger` table that does not exist yet (ledger writes fail silently; grants rely on Toss order history). Section map is in §3.
