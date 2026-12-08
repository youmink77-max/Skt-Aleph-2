# T02 · PC 안정성 · 저장 복구 · 접근성 · 보안 검증 기록 (`5×12` 2D 3× 고화질 파노라마 배경·가산 발광 VFX 빌드)

> 점검 일시: 2026-12-08 (헤드리스 Chromium 1366×768 / 1920×1080 실측)
> 대상: `G:\내 드라이브\#SKT-ALEPH\# 과제\2번\Skt-Aleph-2` (`index.html`, `styles.css`, `script.js`)
> 검증 스크립트: `verify_2d_fast.mjs`, `verify_side_options.mjs`, `verify_2d_20plays.mjs`, `verify_2d_10min.mjs`

---

## 1. 10분 이상 연속 실행(소크 테스트) 및 메모리·오류 검증 (`T02-C16`, `T02-C17`)

- 실행 구간: `2026-12-08T09:42:25.117Z` ~ `2026-12-08T09:52:29.019Z` (**총 603.9초**, 10분 3.9초)
- 1분 간격 자동 플레이 체크포인트 실측 (`2d_10min_result.json`):

| 경과 시각 | 실제 경과(s) | JS Heap Used | 콘솔 오류 | 상태 배지 | 누적 플레이 | 최고 점수 |
| --- | ---: | ---: | ---: | --- | --- | --- |
| 1분 | 60.2s | 2.61 MB | 0 | 스테이지 클리어 · 보상 준비 | 0판 | 0점 |
| 2분 | 123.4s | 2.34 MB | 0 | 진행 중 · Stage 3 | 0판 | 0점 |
| 3분 | 182.4s | 2.73 MB | 0 | 진행 중 · Stage 4 | 0판 | 0점 |
| 4분 | 241.4s | 2.14 MB | 0 | 진행 중 · Stage 5 | 0판 | 0점 |
| 5분 | 300.4s | 2.33 MB | 0 | 진행 중 · Stage 1 | 1판 | 9631점 |
| 6분 | 363.6s | 2.40 MB | 0 | 진행 중 · Stage 2 | 1판 | 9631점 |
| 7분 | 422.6s | 2.44 MB | 0 | 진행 중 · Stage 3 | 1판 | 9631점 |
| 8분 | 481.5s | 2.54 MB | 0 | 진행 중 · Stage 4 | 1판 | 9631점 |
| 9분 | 540.5s | 2.44 MB | 0 | 진행 중 · Stage 5 | 1판 | 9631점 |
| 10분 | 603.7s | 2.41 MB | 0 | 진행 중 · Stage 1 | 2판 | 9631점 |

- **10분 경과 직후 입력·콤보·조작 정상 응답 검증**:
  - `btn-restart-top` 재시작 직후 행동 수 `afterResetActions = 0`, 이후 3회 입력(`→`, `Z`, `X`) 시 `after3InputsActions = 3` (`controllable: true`) 및 `★ 콤보 오의 [연환 섬광참]` 정상 발동 확인
  - 마지막 재시작 + 3연속 입력 응답 시간: **`6 ms`**
  - 전체 10분 소크 테스트 기간 중 `consoleErrors = []` (**0건**), `exceptions = []` (**0건**), `failedRequests = []` (**0건**)
  - `2340×900` 3× `STAGE_BG_CACHE` 파노라마 배경 + `SPRITE_CACHE` + 가산 발광 VFX 구조에서 JS Heap 범위: **`2.14 MB ~ 2.73 MB`** (종료 시 `2.41 MB`, 메모리 누수 없음)

---

## 2. PC 브라우저 해상도 · 부분 전체화면(`G`) · 화면 모드(`F`) · 연속 입력 · 포커스 · 일시정지 검증 (`T02-C10` ~ `T02-C15`)

| 검증 항목 | 기준 ID | 실측 결과 | 판정 |
| --- | --- | --- | --- |
| **3× HiDPI 파노라마 배경 캐시·24×24 스프라이트 & 60 FPS** | 확장 기능 | `#battle-canvas` 실해상도 `2340×900`(`hdCanvas={w:2340,h:900}`), `STAGE_BG_CACHE` 1:1 블릿, 헤드리스 프레임 측정 `avgFrameMs=16.7` (고정 60 FPS) | 통과 |
| **1366×768 기본 화면 맞춤** | `T02-C10` | `scrollWidth=1366`, `horizontalOverflow=false`, `arenaBottom=701px`, `cmdBottom=663px`, `sideBottom=701px`, `fitsIn768=true` | 통과 |
| **1920×1080 기본 화면 맞춤** | `T02-C11` | `scrollWidth=1920`, `horizontalOverflow=false`, `arenaBottom=701px`, `sideBottom=701px`, `fitsIn1080=true` | 통과 |
| **조작부 통합 `부분 전체화면 (G)` (`cockpit` 모드)** | 확장 기능 | `1366×768` 기준 보드 높이 `274px → 426px` 확대(`cockpitGrew=true`), 하단 조작 버튼 `atkBottom=753px` · 십자패드 `dpadBottom=753px` (`fitsControlsIn768=true`, 무스크롤), `규칙·전적 (I)` 서랍 토글(`drawerToggled=true`), `overflowX=false` | 통과 |
| **화면 크기 모드 4단계 전환(`F`: 기본→부분전체→와이드→전체화면)** | 확장 기능 | 와이드 `canvasH=450px`(`overflowX=false`) → 전체화면 몰입 `canvasH=718px`(`overflowX=false`) | 통과 |
| **연속 급속 입력 10회 (공격 `KeyZ` / 이동 `ArrowRight`)** | `T02-C12` | `KeyZ` 10연타 **`8.9 ms`**(`deltaActions=10`), `ArrowRight` 10연타 **`9.9 ms`**(`deltaActions=10`) | 통과 |
| **연속 입력 무스킵 순차 연출 재생 큐 & 적 `360ms` 소멸** | 확장 기능 | 3연타 직후 `deltaActions=3` 및 `"1. 아군 전술 실행 중"` 표시, 중간 시점 턴 큐 재생 유지(`queueMidNotSkipped=true`), 완료 후 `"1. 아군 턴 (턴 4 명령 대기)"` 정상 복귀 | 통과 |
| **창 리사이즈 · 포커스 이탈(`blur`) · 일시정지(`KeyP`)/재개** | `T02-C13`~`C15` | `resizePreserved=true`, `blurFrozen=true`, `pauseResume.frozen=true` → 재개 후 `timerAfterResume="11.4s"` | 통과 |

---

## 3. 1.35s 컷인 · 클리어 유예 · 5영웅 개성 · 5대 콤보 · 저장 복구 · 옵션 (`T02-C03` ~ `T02-C09`, `T02-C22` ~ `T02-C27`)

| 검증 시나리오 | 기준 ID | 실측 결과 | 판정 |
| --- | --- | --- | --- |
| **공개 규칙·기술표·턴 페이즈 & 1입력=1상태 반영** | `T02-C03` ~ `C06` | 우측 규칙·5대 콤보 기술표·조작 카드(`G` 포함), 상단 턴 페이즈·콤보·커맨드 체인 표시, `deltaActions=10` | 통과 |
| **궁극기 1.35s 컷인 연출 & 스테이지 클리어 유예→유물 선택** | 확장 기능 | `V` 발동 `1050ms` 경과 시에도 `stillInCutinAt1050ms=true`(`★ 컷인 초필살기 발동 ★`) 확인 후 `"1. 아군 턴 (턴 4 명령 대기)"` 완료; 마지막 적 처치 직후 `"스테이지 클리어 · 보상 준비"`(`overlayHidden=true`) 유예 연출 재생 뒤 `"유물 선택 (3택 1)"`(`overlayHidden=false`, `clearToRewardMs=9612`) 전환 확인 | 통과 |
| **5영웅 고유 전투 키트 & 전술 수정(`💎`) 상호작용** | 확장 기능 | 고유 기본기 5종·고유 방어 5종 동적 전환; 수달(`crystalAbsorbed=true`) · 고양이(`연막 은신`, 표식) · 슬라임(`💚치유의 샘` 연성, `stayedRanged=true`) · 용기사(`역린 점화`) · 루미나(`특수타일/수정 워프`) 전량 통과 | 통과 |
| **5대 커맨드 콤보 공격 발동** | 확장 기능 | 5대 콤보(`연환 섬광참 40`, `질풍 선풍격 33`, `천추 낙뢰진 22`, `금강 파쇄격 29`, `홍련 승룡포 34`) 전량 통과 | 통과 |
| **5스테이지 완주 + 히든 해금 + 승/패 재시작 + 저장 복구** | `T02-C07`~`C09`, `C22`~`C25` | `성공 (VICTORY)` `11649점`·유물 `4개`·`★ 정복`·`성각 여우 루미나` 해금 및 재로드 유지(`clearMarkKept=true`), 패배 후 재시작 `1 / 5`·`점수 0` 리셋, 빈값 `"기본값 적용"`, 손상 JSON `"손상 복구됨"` | 통과 |
| **효과음(`M`) / 움직임 줄이기(`btn-motion`) 옵션 제어** | `T02-C26`, `T02-C27` | `beforeMute="false"` → `afterMute="true"`, `motionReduced=true`, 새로고침 후 `mutedKept="true"`, `motionKept="true"` 유지 (`reduceMotion` 시 즉시 완료 유지) | 통과 |

---

## 4. PC 접근성 · 개인정보(PII) · 시크릿 · 파일 크기 점검 (`T02-C28`, `T02-C29`)

- **색 대비 자동 전수 검사** (`verify_2d_20plays.mjs`): 가시 텍스트 **`210개`** 중 최소 대비율 **`6.7 : 1`** (`>= 4.5:1`), 건너뛴 헤딩 **`0`**, Tab 포커스 가능 요소 **`24개`** 통과.
- **무서버 구조 & PII/시크릿 검사**: 외부 DB/로그인/쿠키 없음(`localStorage` 전용 `schemaVersion: 3`), 배포 코드·문서 내 개인정보 및 시크릿 원문 **`0건`**, `.zip` 미생성, `최종_산출물` 총합 `8MB` 이하.
