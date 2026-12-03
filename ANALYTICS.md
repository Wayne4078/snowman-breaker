# 눈사람 브레이커 — 분석 이벤트

모든 이벤트는 `track(name, params)` 하나로 보냅니다. 받는 곳: 폰 안 기록(최근 300개, `sb_events`), 토스 `Analytics.log`(라이브에서만, 콘솔 분석 > 이벤트에 D+1 반영), GA(있을 때). 주소 뒤에 `#events`를 붙이면 화면 왼쪽 아래에 최근 이벤트가 보입니다.

**공통 봉투:** ts, seq, sid(앱 열 때마다 새로), uid(폰에 남는 익명 번호), build, platform(web/toss), lang, screen(그때 화면), day(설치 후 며칠, 한국 시간), mission(1~5)

| 단계 | 이벤트 | 주요 값 |
|---|---|---|
| 획득 | `first_open` | utm_*, ref |
| | `app_open` | first, session_no, utm_* |
| 시작 | `loading_complete` | ms |
| | `title_view` | state: new / returning / resume |
| | `title_play` | action: new / start / continue / map |
| | `first_touch` | since_open_s |
| 활성 | `first_action` (생애 첫 발사) | since_open_s |
| 온보딩 | `tutorial_begin` (1번 미션 첫 판, 손가락 조준 안내가 뜸) · `tutorial_complete` (안내 중 첫 발사) — 처음 한 번만 | step(aim) |
| 화면 | `screen_view` | screen, from |
| | `mission_select` | mission, cleared |
| 준비 | `upgrade_buy` | key(shot/ball/pocket/bag), lv, chips_left |
| | `bait_toggle` / `legend_equip` | on |
| | `legend_upgrade` (네 줄을 다 키운 뒤 남는 구슬로 대왕 눈덩이 레벨 올리기) | lv, cost, chips_left |
| 판 | `match_start` | mission, match_no, bait, legend_ball, *_lv, chips |
| | `match_resume` | mission, shots_left |
| | `boss_appear` | shots_left |
| | `legend_spawn` / `legend_catch` / `legend_flee` | shot / lv, meet(몇 번째 만남) / meet, hp_left, hp_max |
| | `chance_offer` | reason: shots / boss |
| | `chance_use` / `chance_decline` / `chance_timeout` | kind |
| | `match_complete` | result(win/lose), first_clear, shots_left, shots_fired, killed, total, boss_hp_left, chips, legend(caught/fled/missed/none), chance_used, duration_s, match_no |
| 다시 | `rematch` | mission |
| 이탈 | `pause_open` (via: button/back), `pause_action` (resume/restart/map/title) | |
| | `match_abandon` | where, shots_left, killed, total, chips |
| | `app_background` / `app_foreground` / `app_exit` | session_s, in_match / away_s / via |
| 도전권 | `ticket_spend` (why: lose/quit/restart, left) · `ticket_gain` (why: ad) · `ticket_empty` (mission) | |
| 광고 | `ad_request` / `ad_reward` / `ad_fail` | slot: ticket / revive |
| 부활 | `revive_free_first` (첫 부활 한 번은 무료) | mission |
| 부활 | `revive_chips` (구슬 3개로 부활 — 첫 업그레이드를 산 뒤부터 보임) | mission |
| 구슬 안내 | `chip_tip_view` (판 중 처음 구슬을 주웠을 때 큰 띠 한 번) | mission |
| 소리 | `audio_rebuild` (iOS에서 소리 판이 멈춰 다음 손길에 새로 만듦) | state |
| 구슬 안내 | `upgrade_nudge` (첫 업그레이드 전 시작을 누르면 한 번 "먼저 키우고 가요") | mission, chips |
| 결제 | `purchase_start` / `purchase_done` / `purchase_fail` (평생권, 파는 자리) · `purchase_grant` (지급: buy·pending·restore) · `purchase_grant_fail` (폰에 저장 못 해 지급 실패 — 토스가 다음에 다시 줌) · `purchase_revoked` (환불돼 회수) · `ticket_wait` (도전권 없음 창에서 '내일 다시') | where: no_ticket / teaser, via, err |
| 설정 | `sound_toggle` (잠깐 쉬기의 음악·효과음 버튼) | kind: bgm / sfx, to: on/off |
| 예고 | `teaser_view` (2챕터 쿠키 영상) | via: clear(5번 첫 클리어) / map(잠긴 카드) |

## 퍼널 (첫날)
app_open → loading_complete → title_view → title_play → tutorial_begin → first_action(=tutorial_complete) → match_start → match_complete(1판) → rematch / 다음 미션 → match_complete(3판, 마케팅 '진짜 유저')

## 마케팅 전환
- 설치·열기: `first_open`
- 활성: `first_action`
- 핵심 행동: `match_complete`
- 진짜 유저: `match_complete` 중 match_no ≥ 3
- 다음 날 재방문: `app_open` 중 day = 1

## 손님 의견 받기 — 없음
2026-11-22 대표 지시로 「선배님 한마디」·「만든 사람에게 한마디」·결과 화면 말풍선 질문을 모두 뺐습니다(커밋 이후 빌드부터). 게관위에 낸 빌드(태그 grac-submitted-20261120)에는 아직 들어 있습니다.

## 테스트 기록
**웹 시험판(`npm run build:web`)에서만**, 테스터 링크(`?t=숫자`, PD는 `?dev`)일 때 playtest-kit v2가 켜져 `playtest_log`(game = `snowman-breaker`)에 화면·판 기록(행동만, 질문 없음)을 남깁니다. 토스 실제 유저 기록은 토스 분석으로만 봅니다. 토스 출시판(`npm run build`)에는 테스트 기록이 켜지지 않습니다.

## 저장·이어 하기 (2026-11-22 Codex 검수 반영)
- `save_fail` — 폰 저장이 실패함(한 번만)
- `resume_drop` — 깨진 이어 하기 기록을 버리고 새로 시작
