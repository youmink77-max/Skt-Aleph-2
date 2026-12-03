(() => {
  "use strict";

  /* =========================================================================
   * 1. 게임 핵심 상수 및 단일 난이도 조정 변수 (T02-C20)
   * - 변경 전 초기 값: enemyAtkMultiplier = 1.00 (10회 테스트 결과 10승 0패)
   * - 변경 후 확정 값: enemyAtkMultiplier = 1.35 (10회 테스트 결과 6승 4패 채택)
   * ========================================================================= */
  const GAME_CONFIG = Object.freeze({
    storageKey: "pixelChronicle_soloArena_v1",
    turnTimeLimitMs: 12000,
    maxMp: 3,
    startingMp: 1,
    waveClearHeal: 16,
    guardDamageReduction: 0.7,
    enemyAtkMultiplier: 1.35,
    maxParticles: 48,
    maxFloatingTexts: 16,
    maxHistoryEntries: 25
  });

  /* =========================================================================
   * 2. 대표 도트 영웅 4종 (동물 2종 + 판타지 2종) 및 3웨이브 몬스터 정의
   * ========================================================================= */
  const HEROES = [
    {
      id: "otter",
      name: "조개기사 수달",
      originTag: "동물",
      category: "수호·반격형",
      traitText: "방어 반격 강화 · 높은 체력",
      maxHp: 132,
      attackDmg: 16,
      guardReflectDmg: 15,
      focusHeal: 9,
      ultName: "해일 조개 강타",
      ultDmg: 38,
      breakBonusDmg: 8,
      armorPierceRatio: 0.5,
      accentColor: "#1d4ed8"
    },
    {
      id: "cat",
      name: "그림자 고양이",
      originTag: "동물",
      category: "속공·파쇄형",
      traitText: "높은 기본 타격 · 파쇄 특화",
      maxHp: 114,
      attackDmg: 19,
      guardReflectDmg: 10,
      focusHeal: 8,
      ultName: "번개 발톱 난무",
      ultDmg: 42,
      breakBonusDmg: 14,
      armorPierceRatio: 0.55,
      accentColor: "#4338ca"
    },
    {
      id: "slime",
      name: "젤리 슬라임",
      originTag: "판타지",
      category: "재생·마법형",
      traitText: "집중 시 체력 대폭 회복",
      maxHp: 126,
      attackDmg: 15,
      guardReflectDmg: 11,
      focusHeal: 18,
      ultName: "프리즘 산성 폭발",
      ultDmg: 39,
      breakBonusDmg: 9,
      armorPierceRatio: 0.75,
      accentColor: "#047857"
    },
    {
      id: "dragonKnight",
      name: "용기사 드레이크",
      originTag: "판타지",
      category: "화염·돌파형",
      traitText: "방어 관통 · 고화력 필살창",
      maxHp: 120,
      attackDmg: 18,
      guardReflectDmg: 11,
      focusHeal: 8,
      ultName: "드래곤 메테오 창",
      ultDmg: 45,
      breakBonusDmg: 10,
      armorPierceRatio: 0.85,
      accentColor: "#b91c1c"
    }
  ];

  const WAVES = [
    {
      waveNumber: 1,
      id: "goblin",
      name: "숲 고블린 정찰병",
      stageName: "비취 숲 관문",
      maxHp: 62,
      timeoutDmg: 11,
      skyTop: "#1e293b",
      skyBottom: "#334155",
      floorMain: "#3f6212",
      floorSub: "#365314",
      accentTorch: "#facc15",
      intents: [
        { type: "strike", label: "단검 베기 예고", baseDmg: 12 },
        { type: "charge", label: "기습 차징! (1·3번 파쇄)", baseDmg: 0 },
        { type: "heavy", label: "급소 맹공! (2번 패링)", baseDmg: 22 },
        { type: "guard", label: "방패 수비 (필살기 관통)", baseDmg: 6 }
      ]
    },
    {
      waveNumber: 2,
      id: "skeleton",
      name: "고대 해골 수호병",
      stageName: "석조 지하 회랑",
      maxHp: 84,
      timeoutDmg: 13,
      skyTop: "#0f172a",
      skyBottom: "#1e3a8a",
      floorMain: "#334155",
      floorSub: "#1e293b",
      accentTorch: "#38bdf8",
      intents: [
        { type: "guard", label: "철벽 방패 (필살기 관통)", baseDmg: 8 },
        { type: "strike", label: "룬 대검 베기 예고", baseDmg: 15 },
        { type: "charge", label: "검기 차징! (1·3번 파쇄)", baseDmg: 0 },
        { type: "heavy", label: "회전 참격! (2번 패링)", baseDmg: 26 }
      ]
    },
    {
      waveNumber: 3,
      id: "bossDragon",
      name: "심연의 암흑룡",
      stageName: "심연의 용왕성",
      maxHp: 118,
      timeoutDmg: 16,
      skyTop: "#1e1b4b",
      skyBottom: "#4c1d95",
      floorMain: "#312e81",
      floorSub: "#1e1b4b",
      accentTorch: "#f43f5e",
      intents: [
        { type: "strike", label: "용발톱 할퀴기 예고", baseDmg: 17 },
        { type: "charge", label: "브레스 차징! (파쇄 찬스)", baseDmg: 0 },
        { type: "heavy", label: "심연 브레스! (방어 필수)", baseDmg: 31 },
        { type: "guard", label: "흑요석 비늘 수비", baseDmg: 11 },
        { type: "heavy", label: "왕성 강타! (2번 패링)", baseDmg: 27 }
      ]
    }
  ];

  /* =========================================================================
   * 3. 16×16 커스텀 도트 픽셀 스프라이트 매트릭스 (7종 캐릭터)
   * ========================================================================= */
  const PIXEL_PALETTES = {
    otter: {
      "#": "#0f172a",
      B: "#92400e",
      b: "#b45309",
      C: "#fef3c7",
      H: "#1d4ed8",
      Y: "#facc15",
      S: "#e0f2fe",
      s: "#38bdf8",
      W: "#ffffff"
    },
    cat: {
      "#": "#0f172a",
      D: "#312e81",
      d: "#4338ca",
      C: "#38bdf8",
      Y: "#facc15",
      W: "#ffffff",
      G: "#e2e8f0"
    },
    slime: {
      "#": "#0f172a",
      E: "#10b981",
      e: "#34d399",
      L: "#a7f3d0",
      H: "#1e3a8a",
      Y: "#facc15",
      W: "#ffffff"
    },
    dragonKnight: {
      "#": "#0f172a",
      R: "#dc2626",
      r: "#991b1b",
      Y: "#facc15",
      O: "#fb923c",
      S: "#cbd5e1",
      W: "#ffffff"
    },
    goblin: {
      "#": "#0f172a",
      G: "#65a30d",
      g: "#4d7c0f",
      C: "#78350f",
      R: "#ef4444",
      S: "#cbd5e1",
      Y: "#eab308"
    },
    skeleton: {
      "#": "#0f172a",
      W: "#f8fafc",
      G: "#94a3b8",
      D: "#475569",
      d: "#cbd5e1",
      C: "#38bdf8",
      B: "#1e40af"
    },
    bossDragon: {
      "#": "#0f172a",
      P: "#6d28d9",
      p: "#4c1d95",
      Y: "#facc15",
      R: "#f43f5e",
      O: "#fb7185",
      W: "#ffffff"
    }
  };

  const PIXEL_GRIDS = {
    otter: [
      "....########....",
      "...#BBBBBBBB#...",
      "..#BHHHHHHHHB#..",
      "..#BHYHHHHYHB#..",
      "..#BB#BBBB#BB#..",
      "..#BBCBBBBCCB#..",
      "...#CCCCCCCC#...",
      "..##BBBBBBBB##S.",
      ".#YY#BBBBBB#ssS#",
      "#YYYY#BBBB##ss#.",
      "#YWWY#BBBB#.#s#.",
      "#YYYY#BBBB#..#..",
      ".#YY##BBBB#.....",
      "...#BB#..#BB#...",
      "...#BB#..#BB#...",
      "...####..####..."
    ],
    cat: [
      "..##........##..",
      ".#DD#......#DD#.",
      ".#DDD######DDD#.",
      ".#DDDDDDDDDDDD#.",
      ".#DD#YDDDDY#DD#.",
      ".#DDDDDDDDDDDD#.",
      "..#CCCCCCCCCC#..",
      ".##DDDDDDDDDD##Y",
      "#GG#CCCCCCCC#YY#",
      ".##.#DDDDDD#.YY#",
      "....#DDDDDD#.#Y.",
      "...#DDDDDDDD#...",
      "...#DDD##DDD#...",
      "...#DD#..#DD#...",
      "..#DDD#..#DDD#..",
      "..#####..#####.."
    ],
    slime: [
      "......####......",
      ".....#HHHH#.....",
      "....#HHYYHH#....",
      "..############..",
      "...#EEEEEEEE#...",
      "..#ELLLEEEEEe#..",
      ".#ELLEEEEEEEEe#.",
      ".#EE#WEEEE#WEe#.",
      "#EEEE#EEYY#EEEe#",
      "#EEEEEEYYYYEEEe#",
      "#EEEEEEYYYYEEEe#",
      "#EEEEEEEeeEEEEe#",
      "#EEEEEEEEEEEEEe#",
      ".#EEEEEEEEEEEE#.",
      "..############..",
      "................"
    ],
    dragonKnight: [
      "..##........##..",
      ".#YY#..##..#YY#.",
      "..#YY#RRRR#YY#..",
      "...#RRRRRRRR#...",
      "...#R#YYYY#R#...",
      "...#RRRRRRRR#..#",
      ".##.#RRRRRR#.S#O",
      "#OO##RRRRRR##S#Y",
      "#OO#RRRRRRRR#S#.",
      ".##.#RYYYYR#.#..",
      "....#RRRRRR#.#..",
      "...#RRRRRRRR##..",
      "...#RRR##RRR#...",
      "...#RR#..#RR#...",
      "...#rR#..#rR#...",
      "...####..####..."
    ],
    goblin: [
      "....########....",
      "...#CCCCCCCC#...",
      ".###GGGGGGGG###.",
      "#GGG#RGGGGR#GGG#",
      ".##GGGGGGGGGG##.",
      "...#GGGGGGGG#...",
      "..#.########.#S.",
      ".#C#CCCCCCCC#S#.",
      "#CC#CCCCCCCC#S#.",
      "#CY#CCCCCCCC##..",
      ".##.#CCCCCC#....",
      "....#GGGGGG#....",
      "....#GG##GG#....",
      "...#GG#..#GG#...",
      "...#gG#..#gG#...",
      "...####..####..."
    ],
    skeleton: [
      "....########....",
      "...#WWWWWWWW#...",
      "..#WW#CWW#CWW#..",
      "..#WWWW##WWWW#..",
      "...#WW#WW#WW#...",
      "#W..########..##",
      "#W#.#DDDDDD#.#B#",
      ".#W##DWWWWd##BB#",
      "..#W#DDDDDD#BBB#",
      "...##DWWWWd#BB#.",
      "....#DDDDDD###..",
      "....#GGGGGG#....",
      "....#WW##WW#....",
      "....#WW##WW#....",
      "...#WW#..#WW#...",
      "...####..####..."
    ],
    bossDragon: [
      ".##..........##.",
      "#YY#...##...#YY#",
      ".#YY##PPPP##YY#.",
      "#P#PPPPPPPPPP#P#",
      "#PP#PRPPPPRP#PP#",
      "#PPP#PPPPPP#PPP#",
      "#PP##PORROP##PP#",
      "#P#PPPPPPPPPP#P#",
      ".#PPPPYYYYPPPP#.",
      "..#PPPYYYYPPP#..",
      "..#PPPPPPPPPP#..",
      ".#PPPPPPPPPPPP#.",
      ".#PPP#PPPP#PPP#.",
      "..#PP#....#PP#..",
      ".#PPP#....#PPP#.",
      ".#####....#####."
    ]
  };

  /* =========================================================================
   * 4. 저장소 기본값 선언 및 손상 복구 검증기 (T02-C22 ~ T02-C25)
   * ========================================================================= */
  function getDefaultPersistedData() {
    const prefersReduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    return {
      schemaVersion: 1,
      bestScore: 0,
      totalRuns: 0,
      totalClears: 0,
      lastOutcome: "기록 없음",
      selectedHeroId: "otter",
      settings: {
        muted: false,
        reduceMotion: Boolean(prefersReduce)
      },
      runHistory: []
    };
  }

  function isValidHeroId(id) {
    return HEROES.some((h) => h.id === id);
  }

  function sanitizeHistoryEntry(item, idx) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return null;
    }
    const outcome = item.outcome === "성공" || item.outcome === "실패" ? item.outcome : null;
    const score = Number(item.score);
    const elapsedSec = Number(item.elapsedSec);
    const waveReached = Number(item.waveReached);
    const turns = Number(item.turns);
    const atkMultiplier = Number(item.atkMultiplier);

    if (
      !outcome ||
      !Number.isFinite(score) ||
      score < 0 ||
      !Number.isFinite(elapsedSec) ||
      elapsedSec < 0 ||
      !Number.isInteger(waveReached) ||
      waveReached < 1 ||
      waveReached > 3 ||
      !Number.isInteger(turns) ||
      turns < 0 ||
      !Number.isFinite(atkMultiplier) ||
      atkMultiplier <= 0
    ) {
      return null;
    }

    return {
      runNumber: Number.isInteger(item.runNumber) && item.runNumber > 0 ? item.runNumber : idx + 1,
      heroId: isValidHeroId(item.heroId) ? item.heroId : "otter",
      heroName: typeof item.heroName === "string" && item.heroName.trim() ? item.heroName.trim().slice(0, 24) : "조개기사 수달",
      atkMultiplier: Number(atkMultiplier.toFixed(2)),
      outcome,
      score: Math.round(score),
      elapsedSec: Number(elapsedSec.toFixed(1)),
      waveReached,
      turns,
      reason: typeof item.reason === "string" && item.reason.trim() ? item.reason.trim().slice(0, 60) : "-"
    };
  }

  function loadPersistedData() {
    const defaults = getDefaultPersistedData();
    let raw = null;

    try {
      raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    } catch (_err) {
      return { data: defaults, status: "recovered", message: "저장소 접근 제한으로 기본값으로 시작했습니다." };
    }

    // 빈 저장값 처리 (T02-C24)
    if (raw === null || raw.trim() === "") {
      savePersistedData(defaults);
      return {
        data: defaults,
        status: "default",
        message: "빈 저장값이 확인되어 선언한 기본값으로 시작했습니다."
      };
    }

    // 손상된 저장값 검증 및 복구 (T02-C25)
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (_parseErr) {
      savePersistedData(defaults);
      return {
        data: defaults,
        status: "recovered",
        message: "손상된 JSON 저장값을 감지하여 기본값으로 안전 복구했습니다."
      };
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      savePersistedData(defaults);
      return {
        data: defaults,
        status: "recovered",
        message: "비정상 저장 형식을 감지하여 기본값으로 안전 복구했습니다."
      };
    }

    let hadCorruption = false;

    const bestScore =
      typeof parsed.bestScore === "number" && Number.isFinite(parsed.bestScore) && parsed.bestScore >= 0
        ? Math.floor(parsed.bestScore)
        : ((hadCorruption = true), defaults.bestScore);

    const totalRuns =
      typeof parsed.totalRuns === "number" && Number.isInteger(parsed.totalRuns) && parsed.totalRuns >= 0
        ? parsed.totalRuns
        : ((hadCorruption = true), defaults.totalRuns);

    const totalClears =
      typeof parsed.totalClears === "number" &&
      Number.isInteger(parsed.totalClears) &&
      parsed.totalClears >= 0 &&
      parsed.totalClears <= totalRuns
        ? parsed.totalClears
        : ((hadCorruption = true), Math.min(defaults.totalClears, totalRuns));

    const selectedHeroId = isValidHeroId(parsed.selectedHeroId)
      ? parsed.selectedHeroId
      : ((hadCorruption = true), defaults.selectedHeroId);

    const lastOutcome =
      typeof parsed.lastOutcome === "string" && parsed.lastOutcome.trim().length > 0 && parsed.lastOutcome.length <= 40
        ? parsed.lastOutcome.trim()
        : ((hadCorruption = true), defaults.lastOutcome);

    let muted = defaults.settings.muted;
    let reduceMotion = defaults.settings.reduceMotion;
    if (parsed.settings && typeof parsed.settings === "object" && !Array.isArray(parsed.settings)) {
      if (typeof parsed.settings.muted === "boolean") {
        muted = parsed.settings.muted;
      } else {
        hadCorruption = true;
      }
      if (typeof parsed.settings.reduceMotion === "boolean") {
        reduceMotion = parsed.settings.reduceMotion;
      } else {
        hadCorruption = true;
      }
    } else {
      hadCorruption = true;
    }

    let runHistory = [];
    if (Array.isArray(parsed.runHistory)) {
      for (let i = 0; i < Math.min(parsed.runHistory.length, GAME_CONFIG.maxHistoryEntries); i += 1) {
        const cleanItem = sanitizeHistoryEntry(parsed.runHistory[i], i);
        if (cleanItem) {
          runHistory.push(cleanItem);
        } else {
          hadCorruption = true;
        }
      }
    } else {
      hadCorruption = true;
    }

    const sanitized = {
      schemaVersion: 1,
      bestScore,
      totalRuns,
      totalClears,
      lastOutcome,
      selectedHeroId,
      settings: { muted, reduceMotion },
      runHistory
    };

    if (hadCorruption) {
      savePersistedData(sanitized);
      return {
        data: sanitized,
        status: "recovered",
        message: "일부 손상된 저장 필드를 감지해 기본값으로 자동 복구했습니다."
      };
    }

    return {
      data: sanitized,
      status: "ok",
      message: "최고 점수·누적 전적·환경 설정이 정상 유지되고 있습니다."
    };
  }

  function savePersistedData(data) {
    try {
      window.localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(data));
      return true;
    } catch (_err) {
      return false;
    }
  }

  /* =========================================================================
   * 5. Web Audio API 효과음 합성기 (외부 에셋 0건 · 즉시 음소거 제어 T02-C26, C27)
   * ========================================================================= */
  const SoundEngine = (() => {
    let ctx = null;
    let masterGain = null;
    let muted = false;
    const activeOscillators = new Set();

    function ensureContext() {
      if (muted) {
        return false;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return false;
      }
      if (!ctx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.16;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return true;
    }

    function stopAllActive() {
      activeOscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch (_e) {
          // 이미 종료된 노드 무시
        }
      });
      activeOscillators.clear();
    }

    function setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(muted ? 0 : 0.16, ctx.currentTime);
      }
      if (muted) {
        stopAllActive();
      }
    }

    function playToneSequence(notes) {
      // 선언된 게임 이벤트에서만 호출되며 음소거 시 즉시 차단 (T02-C26, C27)
      if (muted || !ensureContext() || !ctx || !masterGain) {
        return;
      }
      const now = ctx.currentTime;
      notes.forEach(([freq, offsetSec, durationSec, type = "square", peak = 0.65]) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + offsetSec);

        env.gain.setValueAtTime(0.0001, now + offsetSec);
        env.gain.linearRampToValueAtTime(peak, now + offsetSec + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, now + offsetSec + durationSec);

        osc.connect(env);
        env.connect(masterGain);

        activeOscillators.add(osc);
        osc.onended = () => {
          activeOscillators.delete(osc);
          try {
            osc.disconnect();
            env.disconnect();
          } catch (_e) {
            // 안전 정리
          }
        };

        osc.start(now + offsetSec);
        osc.stop(now + offsetSec + durationSec + 0.015);
      });
    }

    function triggerEventSound(eventType) {
      switch (eventType) {
        case "attack":
          playToneSequence([
            [330, 0, 0.06, "square", 0.55],
            [494, 0.045, 0.08, "square", 0.6]
          ]);
          break;
        case "parry":
          playToneSequence([
            [587, 0, 0.05, "triangle", 0.7],
            [880, 0.04, 0.09, "square", 0.55]
          ]);
          break;
        case "focus":
          playToneSequence([
            [392, 0, 0.06, "sine", 0.55],
            [523, 0.05, 0.08, "triangle", 0.6]
          ]);
          break;
        case "ultimate":
          playToneSequence([
            [440, 0, 0.06, "square", 0.65],
            [554, 0.05, 0.06, "square", 0.65],
            [659, 0.1, 0.08, "square", 0.7],
            [880, 0.16, 0.14, "triangle", 0.75]
          ]);
          break;
        case "victory":
          playToneSequence([
            [523, 0, 0.08, "square", 0.65],
            [659, 0.08, 0.08, "square", 0.65],
            [784, 0.16, 0.09, "square", 0.7],
            [1046, 0.25, 0.2, "triangle", 0.75]
          ]);
          break;
        case "defeat":
          playToneSequence([
            [392, 0, 0.09, "sawtooth", 0.5],
            [349, 0.09, 0.09, "sawtooth", 0.5],
            [293, 0.18, 0.16, "sawtooth", 0.55]
          ]);
          break;
        default:
          break;
      }
    }

    return {
      setMuted,
      triggerEventSound,
      isMuted: () => muted
    };
  })();

  /* =========================================================================
   * 6. 런타임 상태 구조 (현재 판 상태 vs 영구 보존 데이터 완전 분리)
   * ========================================================================= */
  const bootLoad = loadPersistedData();
  let persisted = bootLoad.data;
  let storageStatus = {
    code: bootLoad.status,
    message: bootLoad.message
  };

  SoundEngine.setMuted(persisted.settings.muted);

  function getSelectedHero() {
    return HEROES.find((h) => h.id === persisted.selectedHeroId) || HEROES[0];
  }

  function createFreshMatchState(phase = "READY") {
    const hero = getSelectedHero();
    const firstWave = WAVES[0];
    return {
      phase, // READY | PLAYING | PAUSED | VICTORY | DEFEAT
      waveIndex: 0,
      turn: phase === "PLAYING" ? 1 : 0,
      actionCount: 0,
      score: 0,
      elapsedMs: 0,
      turnRemainingMs: GAME_CONFIG.turnTimeLimitMs,
      heroId: hero.id,
      heroHp: hero.maxHp,
      heroMaxHp: hero.maxHp,
      heroMp: GAME_CONFIG.startingMp,
      enemyHp: firstWave.maxHp,
      enemyMaxHp: firstWave.maxHp,
      enemyIntentIndex: 0,
      enemyStunned: false,
      lastLog:
        phase === "PLAYING"
          ? `Wave 1 [${firstWave.name}] 출현! 예고 패턴을 확인하고 1·2·3 행동을 선택하세요.`
          : "영웅을 선택하고 [전투 시작]을 누르거나 단축키(Enter)로 출격하세요.",
      endReason: "",
      windowFocused: true
    };
  }

  let match = createFreshMatchState("READY");

  // 시각 이펙트 상태 (움직임 줄이기 옵션으로 즉시 중단 가능)
  const visual = {
    animClockMs: 0,
    heroLungeMs: 0,
    enemyLungeMs: 0,
    heroGuardMs: 0,
    ultFlashMs: 0,
    shakeMs: 0,
    shakeAmp: 0,
    particles: [],
    floatingTexts: []
  };

  function clearVisualEffectsImmediately() {
    visual.heroLungeMs = 0;
    visual.enemyLungeMs = 0;
    visual.heroGuardMs = 0;
    visual.ultFlashMs = 0;
    visual.shakeMs = 0;
    visual.shakeAmp = 0;
    visual.particles.length = 0;
    visual.floatingTexts.length = 0;
  }

  function spawnEventVisual(kind, text, x, y, color) {
    if (persisted.settings.reduceMotion) {
      // 움직임 줄이기 활성화 시 화면 흔들림·파티클·부유 모션 즉시 생략 (T02-C27)
      return;
    }

    if (text) {
      if (visual.floatingTexts.length >= GAME_CONFIG.maxFloatingTexts) {
        visual.floatingTexts.shift();
      }
      visual.floatingTexts.push({
        text,
        x,
        y,
        color,
        lifeMs: 750,
        maxLifeMs: 750
      });
    }

    if (kind === "attack" || kind === "parry" || kind === "ultimate" || kind === "enemyHit") {
      const count = kind === "ultimate" ? 14 : 7;
      for (let i = 0; i < count; i += 1) {
        if (visual.particles.length >= GAME_CONFIG.maxParticles) {
          visual.particles.shift();
        }
        const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.25;
        const speed = kind === "ultimate" ? 95 + (i % 4) * 28 : 65 + (i % 3) * 22;
        visual.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          size: kind === "ultimate" ? 5 : 4,
          color,
          lifeMs: 420,
          maxLifeMs: 420
        });
      }
    }

    if (kind === "ultimate") {
      visual.ultFlashMs = 260;
      visual.shakeMs = 200;
      visual.shakeAmp = 4;
    } else if (kind === "enemyHit" || kind === "attack") {
      visual.shakeMs = 120;
      visual.shakeAmp = 2.5;
    }
  }

  /* =========================================================================
   * 7. DOM 참조 및 도트 렌더링 유틸리티
   * ========================================================================= */
  const dom = {
    headerMascot: document.getElementById("header-mascot"),
    difficultyChip: document.getElementById("difficulty-chip"),
    btnPause: document.getElementById("btn-pause"),
    btnMute: document.getElementById("btn-mute"),
    btnMotion: document.getElementById("btn-motion"),
    btnRestartTop: document.getElementById("btn-restart-top"),
    stateBadge: document.getElementById("state-badge"),
    hudWave: document.getElementById("hud-wave"),
    hudTurn: document.getElementById("hud-turn"),
    hudActions: document.getElementById("hud-actions"),
    hudScore: document.getElementById("hud-score"),
    hudTurnTimer: document.getElementById("hud-turn-timer"),
    turnTimerFill: document.getElementById("turn-timer-fill"),
    hudElapsed: document.getElementById("hud-elapsed"),
    battleCanvas: document.getElementById("battle-canvas"),
    stageOverlay: document.getElementById("stage-overlay"),
    overlayKicker: document.getElementById("overlay-kicker"),
    overlayTitle: document.getElementById("overlay-title"),
    overlayDesc: document.getElementById("overlay-desc"),
    btnOverlayPrimary: document.getElementById("btn-overlay-primary"),
    battleLogText: document.getElementById("battle-log-text"),
    selectedHeroSummary: document.getElementById("selected-hero-summary"),
    heroRoster: document.getElementById("hero-roster"),
    mpIndicator: document.getElementById("mp-indicator"),
    cmdAttack: document.getElementById("cmd-attack"),
    cmdAttackDesc: document.getElementById("cmd-attack-desc"),
    cmdGuard: document.getElementById("cmd-guard"),
    cmdGuardDesc: document.getElementById("cmd-guard-desc"),
    cmdSpecial: document.getElementById("cmd-special"),
    cmdSpecialName: document.getElementById("cmd-special-name"),
    cmdSpecialBadge: document.getElementById("cmd-special-badge"),
    cmdSpecialDesc: document.getElementById("cmd-special-desc"),
    storageStatusBadge: document.getElementById("storage-status-badge"),
    storageNote: document.getElementById("storage-note"),
    statBestScore: document.getElementById("stat-best-score"),
    statTotalClears: document.getElementById("stat-total-clears"),
    statTotalRuns: document.getElementById("stat-total-runs"),
    statLastOutcome: document.getElementById("stat-last-outcome"),
    btnToggleHistory: document.getElementById("btn-toggle-history"),
    btnResetStorage: document.getElementById("btn-reset-storage"),
    historyDrawer: document.getElementById("history-drawer"),
    btnCloseHistory: document.getElementById("btn-close-history"),
    historyTbody: document.getElementById("history-tbody")
  };

  const battleCtx = dom.battleCanvas.getContext("2d");

  function drawPixelSprite(ctx, spriteId, originX, originY, pixelSize, flipX = false) {
    const grid = PIXEL_GRIDS[spriteId];
    const palette = PIXEL_PALETTES[spriteId];
    if (!grid || !palette) {
      return;
    }
    for (let r = 0; r < grid.length; r += 1) {
      const row = grid[r];
      for (let c = 0; c < row.length; c += 1) {
        const key = row[c];
        if (key === ".") {
          continue;
        }
        const color = palette[key];
        if (!color) {
          continue;
        }
        const drawCol = flipX ? row.length - 1 - c : c;
        ctx.fillStyle = color;
        ctx.fillRect(
          Math.round(originX + drawCol * pixelSize),
          Math.round(originY + r * pixelSize),
          pixelSize,
          pixelSize
        );
      }
    }
  }

  function renderHeaderMascot() {
    const ctx = dom.headerMascot.getContext("2d");
    ctx.clearRect(0, 0, 44, 44);
    ctx.fillStyle = "#eff6ff";
    ctx.fillRect(0, 0, 44, 44);
    const hero = getSelectedHero();
    drawPixelSprite(ctx, hero.id, 6, 6, 2, false);
  }

  function buildHeroRosterCards() {
    dom.heroRoster.innerHTML = "";
    HEROES.forEach((hero) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "hero-card";
      card.setAttribute("role", "radio");
      card.setAttribute("aria-checked", hero.id === persisted.selectedHeroId ? "true" : "false");
      card.dataset.heroId = hero.id;

      const portrait = document.createElement("canvas");
      portrait.className = "hero-portrait";
      portrait.width = 38;
      portrait.height = 38;
      portrait.setAttribute("aria-hidden", "true");
      const pCtx = portrait.getContext("2d");
      pCtx.fillStyle = "#f8fafc";
      pCtx.fillRect(0, 0, 38, 38);
      drawPixelSprite(pCtx, hero.id, 3, 3, 2, false);

      const meta = document.createElement("span");
      meta.className = "hero-meta";

      const nameRow = document.createElement("span");
      nameRow.className = "hero-name-row";
      const nameEl = document.createElement("strong");
      nameEl.className = "hero-name";
      nameEl.textContent = hero.name;
      nameRow.appendChild(nameEl);

      const roleEl = document.createElement("span");
      roleEl.className = "hero-role";
      roleEl.textContent = `${hero.category} · HP ${hero.maxHp}`;

      const traitEl = document.createElement("span");
      traitEl.className = "hero-trait";
      traitEl.textContent = hero.traitText;

      meta.appendChild(nameRow);
      meta.appendChild(roleEl);
      meta.appendChild(traitEl);

      card.appendChild(portrait);
      card.appendChild(meta);

      card.addEventListener("click", () => {
        selectHero(hero.id);
      });

      dom.heroRoster.appendChild(card);
    });
  }

  function selectHero(heroId) {
    if (!isValidHeroId(heroId)) {
      return;
    }
    persisted.selectedHeroId = heroId;
    savePersistedData(persisted);
    renderHeaderMascot();

    if (match.phase === "READY") {
      match = createFreshMatchState("READY");
      match.lastLog = `[${getSelectedHero().name}] 선택 완료! [전투 시작] 또는 Enter 키로 출격하세요.`;
    } else {
      const hero = getSelectedHero();
      match.lastLog = `다음 새 판부터 [${hero.name}] 영웅으로 출전합니다. (즉시 변경하려면 R 키)`;
    }
    syncAllUI();
  }

  /* =========================================================================
   * 8. 게임 핵심 전술 로직 (시작 · 조작 1:1 반영 · 웨이브 진행 · 성공/실패 · 재시작)
   * ========================================================================= */
  function getCurrentWave() {
    return WAVES[match.waveIndex] || WAVES[0];
  }

  function getCurrentIntent() {
    const wave = getCurrentWave();
    if (match.enemyStunned) {
      return {
        type: "stunned",
        label: "파쇄 기절! (이번 턴 적 행동 불능)",
        scaledDmg: 0
      };
    }
    const rawIntent = wave.intents[match.enemyIntentIndex % wave.intents.length];
    const scaledDmg = Math.round(rawIntent.baseDmg * GAME_CONFIG.enemyAtkMultiplier);
    return {
      type: rawIntent.type,
      label: rawIntent.label,
      scaledDmg
    };
  }

  function startNewGame() {
    clearVisualEffectsImmediately();
    match = createFreshMatchState("PLAYING");
    syncAllUI();
  }

  function resetToReadyOrRestart() {
    // 성공/실패/진행 중 언제든 현재 판 상태를 완전히 초기화해 새 판 시작 (T02-C08, C09, C22)
    startNewGame();
  }

  function finishMatch(outcome, reason) {
    if (match.phase === "VICTORY" || match.phase === "DEFEAT") {
      return;
    }

    match.phase = outcome === "VICTORY" ? "VICTORY" : "DEFEAT";
    match.endReason = reason;

    if (outcome === "VICTORY") {
      const hpBonus = match.heroHp * 4;
      const speedBonus = Math.max(0, Math.round((90000 - match.elapsedMs) / 250));
      match.score += 350 + hpBonus + speedBonus;
      match.lastLog = `승리! 3웨이브 보스 [심연의 암흑룡] 격파 완료! 최종 점수 ${match.score}점`;
      SoundEngine.triggerEventSound("victory");
      spawnEventVisual("ultimate", "VICTORY!", 380, 96, "#facc15");
    } else {
      match.lastLog = `패배 (${reason}) — 다시 시작(Enter 또는 R)으로 새 판에 도전하세요.`;
      SoundEngine.triggerEventSound("defeat");
    }

    // 영구 기록 갱신 및 저장 (T02-C23)
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    persisted.totalRuns += 1;
    if (outcome === "VICTORY") {
      persisted.totalClears += 1;
    }
    if (match.score > persisted.bestScore) {
      persisted.bestScore = match.score;
    }
    const korOutcome = outcome === "VICTORY" ? "성공" : "실패";
    persisted.lastOutcome = `${korOutcome} (${match.score}점)`;

    const entry = {
      runNumber: persisted.totalRuns,
      heroId: hero.id,
      heroName: hero.name,
      atkMultiplier: Number(GAME_CONFIG.enemyAtkMultiplier.toFixed(2)),
      outcome: korOutcome,
      score: Math.round(match.score),
      elapsedSec: Number((match.elapsedMs / 1000).toFixed(1)),
      waveReached: match.waveIndex + 1,
      turns: match.turn,
      reason
    };

    persisted.runHistory.unshift(entry);
    if (persisted.runHistory.length > GAME_CONFIG.maxHistoryEntries) {
      persisted.runHistory.length = GAME_CONFIG.maxHistoryEntries;
    }

    if (savePersistedData(persisted)) {
      storageStatus = {
        code: "ok",
        message: "최고 점수·누적 전적·플레이 기록이 안전하게 저장되었습니다."
      };
    }

    syncAllUI();
  }

  function advanceEnemyOrVictory(hero, turnNotes) {
    if (match.enemyHp > 0) {
      return false;
    }

    const clearedWave = getCurrentWave();
    match.score += 180 * clearedWave.waveNumber;

    if (match.waveIndex >= WAVES.length - 1) {
      match.enemyHp = 0;
      finishMatch("VICTORY", `Wave 3 보스 격파 (남은 체력 ${match.heroHp})`);
      return true;
    }

    // 다음 웨이브 즉시 전환 (애니메이션 블로킹 없이 연속 입력 완벽 호환 T02-C12)
    match.waveIndex += 1;
    const nextWave = getCurrentWave();
    match.enemyHp = nextWave.maxHp;
    match.enemyMaxHp = nextWave.maxHp;
    match.enemyIntentIndex = 0;
    match.enemyStunned = false;
    const healed = Math.min(hero.maxHp - match.heroHp, GAME_CONFIG.waveClearHeal);
    match.heroHp += healed;
    turnNotes.push(`Wave ${clearedWave.waveNumber} 돌파(+${healed} HP)! [${nextWave.name}] 등장!`);
    return false;
  }

  function executePlayerAction(actionType) {
    // 일시정지 또는 종료 상태에서는 진행 차단 (T02-C07, T02-C15)
    if (match.phase === "PAUSED" || match.phase === "VICTORY" || match.phase === "DEFEAT") {
      return false;
    }

    // 대기 상태에서 핵심 조작 버튼을 누르면 즉시 전투 개시 후 첫 행동 반영
    if (match.phase === "READY") {
      match = createFreshMatchState("PLAYING");
    }

    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const wave = getCurrentWave();
    const intent = getCurrentIntent();

    // 핵심 조작 1회 = 행동 반영 카운트 정확히 +1 (T02-C06, T02-C12)
    match.actionCount += 1;
    match.turnRemainingMs = GAME_CONFIG.turnTimeLimitMs;

    let playerGuarding = false;
    let brokeCharge = false;
    const turnNotes = [];

    if (actionType === "attack") {
      let dmg = hero.attackDmg;
      if (intent.type === "guard") {
        dmg = Math.max(4, Math.round(dmg * hero.armorPierceRatio));
        turnNotes.push(`${hero.name} 기본 공격(${dmg} 관통 피해)`);
      } else if (intent.type === "charge") {
        dmg += hero.breakBonusDmg;
        brokeCharge = true;
        turnNotes.push(`차징 파쇄! ${dmg} 치명 피해 & 적 기절`);
      } else {
        turnNotes.push(`${hero.name} 기본 공격(${dmg} 피해)`);
      }

      match.enemyHp = Math.max(0, match.enemyHp - dmg);
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
      match.score += dmg * 3;

      if (!persisted.settings.reduceMotion) {
        visual.heroLungeMs = 190;
      }
      SoundEngine.triggerEventSound("attack");
      spawnEventVisual("attack", `-${dmg}`, 565, 92, "#facc15");
    } else if (actionType === "guard") {
      playerGuarding = true;
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
      if (!persisted.settings.reduceMotion) {
        visual.heroGuardMs = 240;
      }

      if (intent.type === "strike" || intent.type === "heavy") {
        const reflect = hero.guardReflectDmg + (intent.type === "heavy" ? 5 : 0);
        match.enemyHp = Math.max(0, match.enemyHp - reflect);
        match.score += reflect * 4 + 15;
        turnNotes.push(`패링 성공! 반격 ${reflect} 피해`);
        SoundEngine.triggerEventSound("parry");
        spawnEventVisual("parry", `반격 -${reflect}`, 565, 92, "#38bdf8");
      } else {
        match.score += 8;
        turnNotes.push(`${hero.name} 방어 태세(기력 +1)`);
        SoundEngine.triggerEventSound("parry");
        spawnEventVisual("focus", "방어 태세", 195, 92, "#38bdf8");
      }
    } else if (actionType === "special") {
      if (match.heroMp >= GAME_CONFIG.maxMp) {
        // 고유 필살기 발동 (방어 관통 + 차징 파쇄)
        match.heroMp = 0;
        let ultDmg = hero.ultDmg;
        if (intent.type === "charge") {
          ultDmg += hero.breakBonusDmg;
          brokeCharge = true;
        }
        match.enemyHp = Math.max(0, match.enemyHp - ultDmg);
        match.score += ultDmg * 4 + 30;
        turnNotes.push(`필살기 [${hero.ultName}]! ${ultDmg} 폭발 피해${brokeCharge ? " + 차징 파쇄!" : ""}`);
        if (!persisted.settings.reduceMotion) {
          visual.heroLungeMs = 240;
        }
        SoundEngine.triggerEventSound("ultimate");
        spawnEventVisual("ultimate", `필살 -${ultDmg}!`, 565, 82, "#f43f5e");
      } else {
        // 기력 미충족 시 기력 집중 (+2 MP & 체력 회복)
        const prevMp = match.heroMp;
        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 2);
        const gainedMp = match.heroMp - prevMp;
        const healAmt = Math.min(hero.maxHp - match.heroHp, hero.focusHeal);
        match.heroHp += healAmt;
        match.score += 12;
        turnNotes.push(`기력 집중(MP +${gainedMp}${healAmt > 0 ? `, 체력 +${healAmt}` : ""})`);
        SoundEngine.triggerEventSound("focus");
        spawnEventVisual("focus", healAmt > 0 ? `+${healAmt} HP` : `MP +${gainedMp}`, 195, 88, "#10b981");
      }
    } else {
      return false;
    }

    // 적 체력 0 확인 및 웨이브 돌파/최종 승리 판정
    if (advanceEnemyOrVictory(hero, turnNotes)) {
      return true;
    }

    // 적 응수 처리 (웨이브가 방금 바뀐 경우가 아닐 때만 기존 적 행동 수행)
    const sameWaveStillAlive = getCurrentWave().waveNumber === wave.waveNumber;
    if (sameWaveStillAlive) {
      if (brokeCharge) {
        match.enemyStunned = true;
        match.enemyIntentIndex += 1;
      } else if (intent.type === "stunned") {
        match.enemyStunned = false;
        turnNotes.push(`${wave.name} 기절 해제`);
        match.enemyIntentIndex += 1;
      } else if (intent.type === "charge") {
        turnNotes.push(`${wave.name} 강공격 에너지 충전 완료!`);
        match.enemyIntentIndex += 1;
      } else {
        let incoming = intent.scaledDmg;
        if (playerGuarding) {
          incoming = Math.max(1, Math.round(incoming * (1 - GAME_CONFIG.guardDamageReduction)));
        }
        if (incoming > 0) {
          match.heroHp = Math.max(0, match.heroHp - incoming);
          if (!persisted.settings.reduceMotion) {
            visual.enemyLungeMs = 180;
          }
          spawnEventVisual(playerGuarding ? "focus" : "enemyHit", `-${incoming}`, 195, 108, "#ef4444");
          turnNotes.push(`${wave.name} 공격(${incoming} 피해)`);
        }
        match.enemyIntentIndex += 1;
      }
    }

    if (match.heroHp <= 0) {
      const failWave = getCurrentWave();
      const causeLabel =
        intent.type === "heavy"
          ? `Wave ${failWave.waveNumber} ${failWave.name} 강공격 피격`
          : `Wave ${failWave.waveNumber} ${failWave.name} 전투 불능`;
      finishMatch("DEFEAT", causeLabel);
      return true;
    }

    match.turn += 1;
    match.lastLog = `[턴 ${match.turn - 1}] ${turnNotes.join(" · ")}`;
    syncAllUI();
    return true;
  }

  function handleTurnTimeout() {
    if (match.phase !== "PLAYING") {
      return;
    }
    const wave = getCurrentWave();
    const timeoutDmg = Math.round(wave.timeoutDmg * GAME_CONFIG.enemyAtkMultiplier);
    match.heroHp = Math.max(0, match.heroHp - timeoutDmg);
    match.turnRemainingMs = GAME_CONFIG.turnTimeLimitMs;
    match.turn += 1;
    match.enemyIntentIndex += 1;
    match.enemyStunned = false;

    spawnEventVisual("enemyHit", `시간초과 -${timeoutDmg}`, 195, 96, "#ef4444");
    SoundEngine.triggerEventSound("attack");

    if (match.heroHp <= 0) {
      finishMatch("DEFEAT", `Wave ${wave.waveNumber} 턴 제한 시간 초과 기습 피해`);
      return;
    }

    match.lastLog = `턴 제한 12초 초과! [${wave.name}]의 기습으로 ${timeoutDmg} 피해를 입었습니다.`;
    syncAllUI();
  }

  /* =========================================================================
   * 9. 일시정지 · 포커스 보호 · 설정 옵션 · 저장 초기화 제어
   * ========================================================================= */
  function togglePause() {
    if (match.phase === "PLAYING") {
      match.phase = "PAUSED";
      match.lastLog = `일시정지됨 — 남은 턴 시간 ${(match.turnRemainingMs / 1000).toFixed(1)}초에서 멈췄습니다.`;
      syncAllUI();
    } else if (match.phase === "PAUSED") {
      match.phase = "PLAYING";
      lastFrameTimestamp = performance.now();
      match.lastLog = `전투 재개! 멈췄던 ${(match.turnRemainingMs / 1000).toFixed(1)}초 시점부터 이어집니다.`;
      syncAllUI();
    }
  }

  function toggleMute() {
    persisted.settings.muted = !persisted.settings.muted;
    SoundEngine.setMuted(persisted.settings.muted);
    savePersistedData(persisted);
    syncAllUI();
  }

  function toggleReduceMotion() {
    persisted.settings.reduceMotion = !persisted.settings.reduceMotion;
    if (persisted.settings.reduceMotion) {
      clearVisualEffectsImmediately();
    }
    savePersistedData(persisted);
    syncAllUI();
  }

  function resetPersistedStorage() {
    const freshDefaults = getDefaultPersistedData();
    freshDefaults.settings.muted = persisted.settings.muted;
    freshDefaults.settings.reduceMotion = persisted.settings.reduceMotion;
    persisted = freshDefaults;
    savePersistedData(persisted);
    storageStatus = {
      code: "default",
      message: "저장 데이터를 기본값으로 초기화했습니다."
    };

    clearVisualEffectsImmediately();
    match = createFreshMatchState("READY");
    match.lastLog = "보존 기록과 현재 판 상태가 모두 기본값으로 초기화되었습니다.";
    renderHeaderMascot();
    syncAllUI();
  }

  /* =========================================================================
   * 10. UI 상태 동기화 및 스테이지 캔버스 렌더링
   * ========================================================================= */
  function formatElapsed(ms) {
    const totalTenths = Math.floor(Math.max(0, ms) / 100);
    const tenths = totalTenths % 10;
    const totalSeconds = Math.floor(totalTenths / 10);
    const secs = totalSeconds % 60;
    const mins = Math.floor(totalSeconds / 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function syncAllUI() {
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const selectedHero = getSelectedHero();

    document.body.classList.toggle("reduce-motion", persisted.settings.reduceMotion);
    dom.difficultyChip.textContent = `적 공격 배율 ${GAME_CONFIG.enemyAtkMultiplier.toFixed(2)}x`;

    // 상단 유틸 버튼
    const isPaused = match.phase === "PAUSED";
    dom.btnPause.setAttribute("aria-pressed", isPaused ? "true" : "false");
    dom.btnPause.textContent = isPaused ? "재개하기 (P)" : "일시정지 (P)";

    dom.btnMute.setAttribute("aria-pressed", persisted.settings.muted ? "true" : "false");
    dom.btnMute.textContent = persisted.settings.muted ? "효과음: 꺼짐 (M)" : "효과음: 켜짐 (M)";

    dom.btnMotion.setAttribute("aria-pressed", persisted.settings.reduceMotion ? "true" : "false");
    dom.btnMotion.textContent = persisted.settings.reduceMotion ? "움직임 줄이기: 켜짐" : "움직임 줄이기: 꺼짐";

    // 상태 배지 (T02-C05)
    dom.stateBadge.className = "state-badge";
    if (match.phase === "READY") {
      dom.stateBadge.classList.add("state-ready");
      dom.stateBadge.textContent = "대기 · 영웅 선택";
    } else if (match.phase === "PLAYING") {
      dom.stateBadge.classList.add("state-playing");
      dom.stateBadge.textContent = match.windowFocused
        ? `진행 중 · Wave ${match.waveIndex + 1}`
        : "포커스 보호 · 대기";
    } else if (match.phase === "PAUSED") {
      dom.stateBadge.classList.add("state-paused");
      dom.stateBadge.textContent = "일시정지됨";
    } else if (match.phase === "VICTORY") {
      dom.stateBadge.classList.add("state-victory");
      dom.stateBadge.textContent = "성공 (VICTORY)";
    } else {
      dom.stateBadge.classList.add("state-defeat");
      dom.stateBadge.textContent = "실패 (DEFEAT)";
    }

    dom.hudWave.textContent = `${match.waveIndex + 1} / ${WAVES.length}`;
    dom.hudTurn.textContent = String(match.turn);
    dom.hudActions.textContent = String(match.actionCount);
    dom.hudScore.textContent = String(match.score);
    updateTimerDOM();

    // 오버레이 카드 표시 전환
    if (match.phase === "PLAYING") {
      dom.stageOverlay.hidden = true;
    } else {
      dom.stageOverlay.hidden = false;
      if (match.phase === "READY") {
        dom.overlayKicker.textContent = "SOLO DUNGEON CHALLENGE";
        dom.overlayTitle.textContent = `[${selectedHero.name}] 출격 준비 완료`;
        dom.overlayDesc.textContent = `${selectedHero.category} — ${selectedHero.traitText}. 전투 시작을 누르거나 1·2·3 키로 바로 시작하세요.`;
        dom.btnOverlayPrimary.textContent = "▶ 선택한 영웅으로 전투 시작 (Enter)";
      } else if (match.phase === "PAUSED") {
        dom.overlayKicker.textContent = "GAME PAUSED";
        dom.overlayTitle.textContent = "전투가 일시정지되었습니다";
        dom.overlayDesc.textContent = `현재 Wave ${match.waveIndex + 1}, 턴 ${match.turn}, 남은 턴 시간 ${(
          match.turnRemainingMs / 1000
        ).toFixed(1)}초 상태로 멈춰 있습니다.`;
        dom.btnOverlayPrimary.textContent = "▶ 멈춘 시점부터 재개하기 (Enter / P)";
      } else if (match.phase === "VICTORY") {
        dom.overlayKicker.textContent = "DUNGEON CLEARED · 성공";
        dom.overlayTitle.textContent = `승리! 최종 점수 ${match.score}점 달성`;
        dom.overlayDesc.textContent = `${hero.name} 영웅으로 ${match.turn}턴(${(match.elapsedMs / 1000).toFixed(
          1
        )}초) 만에 심연의 암흑룡을 격파했습니다!`;
        dom.btnOverlayPrimary.textContent = "↻ 새 판 다시 시작하기 (Enter / R)";
      } else {
        dom.overlayKicker.textContent = "CHALLENGE FAILED · 실패";
        dom.overlayTitle.textContent = `패배 — ${match.endReason}`;
        dom.overlayDesc.textContent = `도달 Wave ${match.waveIndex + 1}/3 · 기록 점수 ${match.score}점 · 다시 시작하면 현재 판 상태가 초기화됩니다.`;
        dom.btnOverlayPrimary.textContent = "↻ 새 판 다시 시작하기 (Enter / R)";
      }
    }

    dom.battleLogText.textContent = match.lastLog;
    dom.selectedHeroSummary.textContent = `선택됨: ${selectedHero.name} (${selectedHero.category})`;

    // 영웅 로스터 선택 표시
    const cards = dom.heroRoster.querySelectorAll(".hero-card");
    cards.forEach((card) => {
      const checked = card.dataset.heroId === persisted.selectedHeroId;
      card.setAttribute("aria-checked", checked ? "true" : "false");
    });

    // MP 및 커맨드 카드 설명 업데이트
    const activeHero = match.phase === "READY" ? selectedHero : hero;
    const filledGems = "◆".repeat(match.heroMp);
    const emptyGems = "◇".repeat(Math.max(0, GAME_CONFIG.maxMp - match.heroMp));
    dom.mpIndicator.textContent = `현재 기력(MP): ${filledGems}${emptyGems} (${match.heroMp} / ${GAME_CONFIG.maxMp})`;

    dom.cmdAttackDesc.textContent = `적에게 ${activeHero.attackDmg} 피해 · 차징 적 타격 시 +${activeHero.breakBonusDmg} 파쇄 기절`;
    dom.cmdGuardDesc.textContent = `피해 70% 감소 · 적 공격 패링 시 ${activeHero.guardReflectDmg}~${
      activeHero.guardReflectDmg + 5
    } 반격 피해`;

    const ultReady = match.heroMp >= GAME_CONFIG.maxMp;
    dom.cmdSpecial.classList.toggle("ult-ready", ultReady);
    if (ultReady) {
      dom.cmdSpecialName.textContent = activeHero.ultName;
      dom.cmdSpecialBadge.textContent = "필살 · 3MP";
      dom.cmdSpecialDesc.textContent = `방어를 무시하고 ${activeHero.ultDmg} 폭발 피해 (차징 적 기절 보너스)`;
    } else {
      dom.cmdSpecialName.textContent = "기력 집중";
      dom.cmdSpecialBadge.textContent = `기력 +2 · 체력 +${activeHero.focusHeal}`;
      dom.cmdSpecialDesc.textContent = `기력을 채우고 체력 ${activeHero.focusHeal} 회복 (3 MP 달성 시 고유 필살기 활성화)`;
    }

    // 저장소 상태 및 영구 전적 표시 (T02-C23 ~ C25)
    dom.storageStatusBadge.className = "storage-badge";
    if (storageStatus.code === "recovered") {
      dom.storageStatusBadge.classList.add("storage-recovered");
      dom.storageStatusBadge.textContent = "손상 복구됨";
    } else if (storageStatus.code === "default") {
      dom.storageStatusBadge.classList.add("storage-default");
      dom.storageStatusBadge.textContent = "기본값 적용";
    } else {
      dom.storageStatusBadge.classList.add("storage-ok");
      dom.storageStatusBadge.textContent = "저장소 정상";
    }
    dom.storageNote.textContent = storageStatus.message;

    dom.statBestScore.textContent = `${persisted.bestScore}점`;
    dom.statTotalClears.textContent = `${persisted.totalClears}회`;
    dom.statTotalRuns.textContent = `${persisted.totalRuns}판`;
    dom.statLastOutcome.textContent = persisted.lastOutcome;

    dom.btnToggleHistory.textContent = dom.historyDrawer.hidden
      ? `플레이 기록 표 보기 (${persisted.runHistory.length}건)`
      : `플레이 기록 표 닫기 (${persisted.runHistory.length}건)`;

    renderHistoryTable();
    renderBattleStage();
  }

  function updateTimerDOM() {
    const ratio = Math.max(0, Math.min(1, match.turnRemainingMs / GAME_CONFIG.turnTimeLimitMs));
    dom.hudTurnTimer.textContent = `${(match.turnRemainingMs / 1000).toFixed(1)}s`;
    dom.turnTimerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    dom.turnTimerFill.classList.toggle("is-urgent", match.turnRemainingMs <= 3500);
    dom.hudElapsed.textContent = formatElapsed(match.elapsedMs);
  }

  function renderHistoryTable() {
    if (!persisted.runHistory.length) {
      dom.historyTbody.innerHTML =
        '<tr><td colspan="8" class="empty-row">아직 완료된 플레이 기록이 없습니다. 한 판을 끝까지 플레이하면 자동 기록됩니다.</td></tr>';
      return;
    }

    dom.historyTbody.innerHTML = persisted.runHistory
      .map(
        (item) => `
        <tr>
          <td>#${item.runNumber}</td>
          <td>${escapeHtml(item.heroName)}</td>
          <td>${item.atkMultiplier.toFixed(2)}x</td>
          <td><strong>${escapeHtml(item.outcome)}</strong></td>
          <td>${item.score}점</td>
          <td>${item.elapsedSec.toFixed(1)}s</td>
          <td>Wave ${item.waveReached} / ${item.turns}턴</td>
          <td>${escapeHtml(item.reason)}</td>
        </tr>`
      )
      .join("");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* =========================================================================
   * 11. 픽셀 배틀 캔버스 드로잉 (760 × 252 논리 좌표계 고정 — 리사이즈 안전 T02-C13)
   * ========================================================================= */
  function drawHpBar(ctx, x, y, w, h, current, max, fillColor) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = "#334155";
    ctx.fillRect(x, y, w, h);
    const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, Math.round(w * ratio), h);
  }

  function renderBattleStage() {
    const ctx = battleCtx;
    const W = 760;
    const H = 252;
    const wave = getCurrentWave();
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const intent = getCurrentIntent();
    const reduce = persisted.settings.reduceMotion;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 화면 흔들림 (움직임 줄이기 OFF & 이벤트 직후에만 짧게 발생)
    if (!reduce && visual.shakeMs > 0) {
      const dx = Math.sin(visual.shakeMs * 0.45) * visual.shakeAmp;
      const dy = Math.cos(visual.shakeMs * 0.6) * (visual.shakeAmp * 0.6);
      ctx.translate(Math.round(dx), Math.round(dy));
    }

    // 배경 하늘 및 픽셀 성벽/기둥
    ctx.fillStyle = wave.skyTop;
    ctx.fillRect(0, 0, W, 110);
    ctx.fillStyle = wave.skyBottom;
    ctx.fillRect(0, 110, W, 78);

    // 필살기 발동 순간 섬광
    if (!reduce && visual.ultFlashMs > 0) {
      ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
      ctx.fillRect(0, 0, W, H);
    }

    // 픽셀 기둥 & 횃불 장식
    const pillarXs = [64, 286, 466, 688];
    pillarXs.forEach((px) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px - 2, 18, 20, 170);
      ctx.fillStyle = "#475569";
      ctx.fillRect(px, 20, 16, 168);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(px + 2, 20, 4, 168);

      // 횃불 불꽃
      const flicker = !reduce && match.phase === "PLAYING" ? Math.floor(visual.animClockMs / 180) % 2 : 0;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(px + 5, 68, 6, 12);
      ctx.fillStyle = wave.accentTorch;
      ctx.fillRect(px + 3, 56 - flicker * 2, 10, 12 + flicker * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px + 6, 60, 4, 5);
    });

    // 타일형 던전 바닥
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 186, W, 4);
    ctx.fillStyle = wave.floorMain;
    ctx.fillRect(0, 190, W, 62);
    for (let tx = 0; tx < W; tx += 38) {
      ctx.fillStyle = (tx / 38) % 2 === 0 ? wave.floorSub : wave.floorMain;
      ctx.fillRect(tx, 196, 36, 22);
      ctx.fillRect(tx + 18, 222, 36, 24);
    }

    // 상단 중앙 스테이지 배너
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.fillRect(285, 10, 190, 24);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(285.5, 10.5, 189, 23);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 12px Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`WAVE ${wave.waveNumber}/3 · ${wave.stageName}`, 380, 26);

    // 영웅 및 몬스터 도트 스프라이트 위치 계산
    const idleBob =
      !reduce && match.phase === "PLAYING" && match.windowFocused
        ? Math.round(Math.sin(visual.animClockMs / 220) * 2)
        : 0;
    const heroLungeOffset = !reduce && visual.heroLungeMs > 0 ? 18 : 0;
    const enemyLungeOffset = !reduce && visual.enemyLungeMs > 0 ? -18 : 0;

    const heroX = 98 + heroLungeOffset;
    const heroY = 104 + idleBob;
    const enemyScale = wave.id === "bossDragon" ? 6 : 5;
    const enemyX = (wave.id === "bossDragon" ? 566 : 578) + enemyLungeOffset;
    const enemyY = (wave.id === "bossDragon" ? 90 : 104) - idleBob;

    // 바닥 그림자
    ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
    ctx.fillRect(heroX + 8, 182, 64, 8);
    ctx.fillRect(enemyX + 8, 182, wave.id === "bossDragon" ? 80 : 64, 8);

    // 영웅 도트 스프라이트
    drawPixelSprite(ctx, hero.id, heroX, heroY, 5, false);

    // 방어 패링 보호막 이펙트
    if (!reduce && visual.heroGuardMs > 0) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.strokeRect(heroX - 6, heroY - 4, 92, 88);
    }

    // 몬스터 도트 스프라이트 (좌측을 바라보도록 좌우 반전)
    if (match.enemyHp > 0 || match.phase === "READY") {
      drawPixelSprite(ctx, wave.id, enemyX, enemyY, enemyScale, true);

      // 적 차징 오라 표시
      if (intent.type === "charge" || intent.type === "heavy") {
        ctx.strokeStyle = intent.type === "heavy" ? "#f43f5e" : "#facc15";
        ctx.lineWidth = 2;
        ctx.strokeRect(enemyX - 4, enemyY - 4, enemyScale * 16 + 8, enemyScale * 16 + 8);
      }
    }

    // 좌측 영웅 상태 HUD 박스
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(22, 14, 218, 56);
    ctx.strokeStyle = "#cbd5e1";
    ctx.strokeRect(22.5, 14.5, 217, 55);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px Pretendard, sans-serif";
    ctx.fillText(hero.name, 32, 33);

    ctx.fillStyle = "#fde047";
    ctx.font = "700 11.5px Pretendard, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`MP ${match.heroMp}/${GAME_CONFIG.maxMp}`, 230, 33);

    drawHpBar(ctx, 32, 42, 198, 11, match.heroHp, match.heroMaxHp, "#22c55e");
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`HP ${match.heroHp} / ${match.heroMaxHp}`, 34, 65);

    // 우측 몬스터 상태 & 예고(Intent) HUD 박스
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(510, 14, 228, 68);
    ctx.strokeStyle = intent.type === "heavy" ? "#fb7185" : "#cbd5e1";
    ctx.strokeRect(510.5, 14.5, 227, 67);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px Pretendard, sans-serif";
    ctx.fillText(wave.name, 520, 32);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11px Pretendard, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`HP ${match.enemyHp}/${match.enemyMaxHp}`, 728, 32);

    drawHpBar(ctx, 520, 39, 208, 10, match.enemyHp, match.enemyMaxHp, "#ef4444");

    // 적 다음 행동 예고 배지
    const intentText =
      intent.scaledDmg > 0 ? `${intent.label} (${intent.scaledDmg})` : intent.label;
    ctx.fillStyle = intent.type === "heavy" ? "#ffe4e6" : "#fef9c3";
    ctx.fillRect(520, 55, 208, 20);
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 11px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(intentText, 525, 69, 198);

    // 파티클 및 데미지 플로팅 텍스트 렌더링
    if (!reduce) {
      visual.particles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      });

      visual.floatingTexts.forEach((ft) => {
        ctx.font = "800 14px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#0f172a";
        ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      });
    }

    ctx.restore();
  }

  /* =========================================================================
   * 12. 메인 게임 루프 (단일 rAF · dt 상한 클램프 · 포커스/일시정지 시간 정합성)
   * ========================================================================= */
  let lastFrameTimestamp = performance.now();

  function tick(now) {
    const rawDt = now - lastFrameTimestamp;
    lastFrameTimestamp = now;
    // 비정상 프레임 지연 클램프 (포커스 복귀 직후 즉사 원천 차단 T02-C14)
    const dt = Math.max(0, Math.min(rawDt, 100));

    if (match.phase === "PLAYING" && match.windowFocused) {
      match.elapsedMs += dt;
      match.turnRemainingMs -= dt;

      if (match.turnRemainingMs <= 0) {
        handleTurnTimeout();
      } else {
        updateTimerDOM();
      }
    }

    if (!persisted.settings.reduceMotion) {
      visual.animClockMs = (visual.animClockMs + dt) % 600000;
      visual.heroLungeMs = Math.max(0, visual.heroLungeMs - dt);
      visual.enemyLungeMs = Math.max(0, visual.enemyLungeMs - dt);
      visual.heroGuardMs = Math.max(0, visual.heroGuardMs - dt);
      visual.ultFlashMs = Math.max(0, visual.ultFlashMs - dt);
      visual.shakeMs = Math.max(0, visual.shakeMs - dt);

      for (let i = visual.particles.length - 1; i >= 0; i -= 1) {
        const p = visual.particles[i];
        p.lifeMs -= dt;
        if (p.lifeMs <= 0) {
          visual.particles.splice(i, 1);
        } else {
          p.x += (p.vx * dt) / 1000;
          p.y += (p.vy * dt) / 1000;
        }
      }

      for (let i = visual.floatingTexts.length - 1; i >= 0; i -= 1) {
        const ft = visual.floatingTexts[i];
        ft.lifeMs -= dt;
        if (ft.lifeMs <= 0) {
          visual.floatingTexts.splice(i, 1);
        } else {
          ft.y -= (24 * dt) / 1000;
        }
      }
    }

    renderBattleStage();
    window.requestAnimationFrame(tick);
  }

  /* =========================================================================
   * 13. 이벤트 리스너 단일 등록 (중복 바인딩 방지 T02-C06, C12, C13, C14)
   * ========================================================================= */
  function bindEventsOnce() {
    dom.btnOverlayPrimary.addEventListener("click", () => {
      if (match.phase === "PAUSED") {
        togglePause();
      } else {
        startNewGame();
      }
    });

    dom.cmdAttack.addEventListener("click", () => executePlayerAction("attack"));
    dom.cmdGuard.addEventListener("click", () => executePlayerAction("guard"));
    dom.cmdSpecial.addEventListener("click", () => executePlayerAction("special"));

    dom.btnPause.addEventListener("click", togglePause);
    dom.btnMute.addEventListener("click", toggleMute);
    dom.btnMotion.addEventListener("click", toggleReduceMotion);
    dom.btnRestartTop.addEventListener("click", resetToReadyOrRestart);

    dom.btnToggleHistory.addEventListener("click", () => {
      const willOpen = dom.historyDrawer.hidden;
      dom.historyDrawer.hidden = !willOpen;
      dom.btnToggleHistory.setAttribute("aria-expanded", willOpen ? "true" : "false");
      syncAllUI();
    });

    dom.btnCloseHistory.addEventListener("click", () => {
      dom.historyDrawer.hidden = true;
      dom.btnToggleHistory.setAttribute("aria-expanded", "false");
      syncAllUI();
    });

    dom.btnResetStorage.addEventListener("click", resetPersistedStorage);

    // 키보드 조작 (repeat 이벤트 무시로 1입력 = 1동작 엄격 보장)
    window.addEventListener("keydown", (e) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) {
        return;
      }

      const key = e.key;
      const lower = key.toLowerCase();

      if (key === "1" || lower === "q") {
        e.preventDefault();
        executePlayerAction("attack");
      } else if (key === "2" || lower === "w") {
        e.preventDefault();
        executePlayerAction("guard");
      } else if (key === "3" || lower === "e") {
        e.preventDefault();
        executePlayerAction("special");
      } else if (lower === "p") {
        e.preventDefault();
        togglePause();
      } else if (lower === "r") {
        e.preventDefault();
        resetToReadyOrRestart();
      } else if (lower === "m") {
        e.preventDefault();
        toggleMute();
      } else if (key === "Enter") {
        const activeTag = document.activeElement ? document.activeElement.tagName : "";
        if (activeTag === "BUTTON" || activeTag === "A") {
          return; // 포커스된 버튼의 기본 클릭 동작 존중
        }
        if (match.phase === "READY" || match.phase === "VICTORY" || match.phase === "DEFEAT") {
          e.preventDefault();
          startNewGame();
        } else if (match.phase === "PAUSED") {
          e.preventDefault();
          togglePause();
        }
      }
    });

    // 창 크기 변경 시 상태·조작 유지 및 즉시 재렌더링 (T02-C13)
    window.addEventListener("resize", () => {
      renderBattleStage();
    });

    // 포커스 이탈 및 복귀 처리 (타이머 보호 및 기준 시각 재동기화 T02-C14)
    window.addEventListener("blur", () => {
      match.windowFocused = false;
      syncAllUI();
    });

    window.addEventListener("focus", () => {
      match.windowFocused = true;
      lastFrameTimestamp = performance.now();
      syncAllUI();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        match.windowFocused = false;
      } else {
        match.windowFocused = true;
        lastFrameTimestamp = performance.now();
      }
      syncAllUI();
    });
  }

  /* =========================================================================
   * 14. 초기화 실행
   * ========================================================================= */
  function init() {
    buildHeroRosterCards();
    renderHeaderMascot();
    bindEventsOnce();
    syncAllUI();
    lastFrameTimestamp = performance.now();
    window.requestAnimationFrame(tick);
  }

  init();
})();
