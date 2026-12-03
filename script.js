(() => {
  "use strict";

  /* =========================================================================
   * 1. 게임 핵심 상수 및 단일 난이도 조정 변수 (T02-C20)
   * - 7칸 횡스크롤 타일 보드 (index 0 ~ 6)
   * ========================================================================= */
  const GAME_CONFIG = Object.freeze({
    storageKey: "pixelChronicle_soloArena_v1",
    tileCount: 7,
    turnTimeLimitMs: 12000,
    maxMp: 4,
    startingMp: 2,
    skillCost: 2,
    ultCost: 4,
    waveClearHeal: 16,
    guardDamageReduction: 0.7,
    backstabBonusRatio: 0.3,
    wallSlamBonusDmg: 12,
    enemyAtkMultiplier: 1.35,
    maxParticles: 64,
    maxFloatingTexts: 18,
    maxSlashArcs: 12,
    maxProjectiles: 12,
    maxAfterimages: 16,
    maxShockwaves: 10,
    maxHistoryEntries: 25
  });

  const BOARD_GEOM = Object.freeze({
    canvasW: 780,
    canvasH: 274,
    startX: 52,
    tileW: 92,
    gap: 5,
    floorY: 198,
    tileH: 36
  });

  function getTileCenterX(tileIdx) {
    const clamped = Math.max(0, Math.min(GAME_CONFIG.tileCount - 1, tileIdx));
    return BOARD_GEOM.startX + clamped * (BOARD_GEOM.tileW + BOARD_GEOM.gap) + BOARD_GEOM.tileW / 2;
  }

  /* =========================================================================
   * 2. 대표 도트 영웅 4종 (동물 2종 + 판타지 2종) 및 3웨이브 몬스터 정의
   * ========================================================================= */
  const HEROES = [
    {
      id: "otter",
      name: "조개기사 수달",
      originTag: "동물",
      category: "수호·반격형",
      traitText: "반격 강화 · 파도 부메랑 넉백",
      maxHp: 138,
      attackDmg: 18,
      skillName: "조개 부메랑",
      skillDmg: 24,
      skillHeal: 4,
      guardReflectDmg: 16,
      focusHeal: 10,
      ultName: "해일 쓰나미",
      ultDmg: 42,
      breakBonusDmg: 8,
      armorPierceRatio: 0.55,
      accentColor: "#1d4ed8",
      slashColor: "#38bdf8",
      projColor: "#38bdf8"
    },
    {
      id: "cat",
      name: "그림자 고양이",
      originTag: "동물",
      category: "속공·파쇄형",
      traitText: "교차 급습 · 뇌전 관통 돌진",
      maxHp: 120,
      attackDmg: 21,
      skillName: "뇌전 돌진",
      skillDmg: 26,
      skillHeal: 0,
      guardReflectDmg: 12,
      focusHeal: 8,
      ultName: "뇌전 참격",
      ultDmg: 46,
      breakBonusDmg: 14,
      armorPierceRatio: 0.6,
      accentColor: "#4338ca",
      slashColor: "#facc15",
      projColor: "#fde047"
    },
    {
      id: "slime",
      name: "젤리 슬라임",
      originTag: "판타지",
      category: "재생·마법형",
      traitText: "집중 재생 · 산성 탄환 넉백",
      maxHp: 132,
      attackDmg: 17,
      skillName: "산성 탄환",
      skillDmg: 22,
      skillHeal: 8,
      guardReflectDmg: 12,
      focusHeal: 18,
      ultName: "프리즘 노바",
      ultDmg: 43,
      breakBonusDmg: 10,
      armorPierceRatio: 0.78,
      accentColor: "#047857",
      slashColor: "#34d399",
      projColor: "#10b981"
    },
    {
      id: "dragonKnight",
      name: "용기사 드레이크",
      originTag: "판타지",
      category: "화염·돌파형",
      traitText: "방어 관통 · 화염 창 투척",
      maxHp: 126,
      attackDmg: 20,
      skillName: "화염 용창",
      skillDmg: 28,
      skillHeal: 0,
      guardReflectDmg: 13,
      focusHeal: 8,
      ultName: "용의 메테오",
      ultDmg: 49,
      breakBonusDmg: 11,
      armorPierceRatio: 0.88,
      accentColor: "#b91c1c",
      slashColor: "#fb923c",
      projColor: "#f97316"
    }
  ];

  const WAVES = [
    {
      waveNumber: 1,
      id: "goblin",
      name: "숲 고블린 정찰병",
      stageName: "비취 숲 7타일 길목",
      maxHp: 72,
      timeoutDmg: 11,
      skyTop: "#1e293b",
      skyBottom: "#334155",
      floorMain: "#3f6212",
      floorSub: "#365314",
      accentTorch: "#facc15",
      patterns: [
        { type: "strike", label: "전방 1칸 단검 베기", range: 1, baseDmg: 12, lungeOnAttack: true },
        { type: "charge", label: "독단검 차징! (1·2번으로 파쇄)", range: 0, baseDmg: 0 },
        { type: "heavy", label: "전방 2칸 도약 기습!", range: 2, baseDmg: 21, lungeOnAttack: true },
        { type: "guard", label: "나무 방패 경계 (근접 반격)", range: 1, baseDmg: 6 }
      ]
    },
    {
      waveNumber: 2,
      id: "skeleton",
      name: "고대 해골 창병",
      stageName: "석조 지하 회랑",
      maxHp: 96,
      timeoutDmg: 13,
      skyTop: "#0f172a",
      skyBottom: "#1e3a8a",
      floorMain: "#334155",
      floorSub: "#1e293b",
      accentTorch: "#38bdf8",
      patterns: [
        { type: "pierce", label: "전방 2칸 직선 창 찌르기", range: 2, baseDmg: 15 },
        { type: "guard", label: "철벽 방패 (스킬·필살기 관통)", range: 1, baseDmg: 8 },
        { type: "charge", label: "망령 창기 차징! (파쇄 찬스)", range: 0, baseDmg: 0 },
        { type: "heavy", label: "전방 2칸 대검 강타!", range: 2, baseDmg: 24, knockbackHero: 1 }
      ]
    },
    {
      waveNumber: 3,
      id: "bossDragon",
      name: "심연의 암흑룡",
      stageName: "심연의 용왕성",
      maxHp: 136,
      timeoutDmg: 16,
      skyTop: "#1e1b4b",
      skyBottom: "#4c1d95",
      floorMain: "#312e81",
      floorSub: "#1e1b4b",
      accentTorch: "#f43f5e",
      patterns: [
        { type: "strike", label: "전방 2칸 용발톱 할퀴기", range: 2, baseDmg: 17 },
        { type: "charge", label: "심연 브레스 차징! (파쇄 가능)", range: 0, baseDmg: 0 },
        { type: "breath", label: "전방 3칸 암흑 브레스!", range: 3, baseDmg: 29 },
        { type: "meteor", label: "3타일 메테오 낙하 예고!", range: 0, baseDmg: 23, isMeteor: true },
        { type: "tail", label: "양옆 1칸 꼬리 후려치기!", range: 1, baseDmg: 24, bothSides: true }
      ]
    }
  ];

  /* =========================================================================
   * 3. 16×16 커스텀 도트 픽셀 스프라이트 (7종 캐릭터)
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
      schemaVersion: 2,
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

  function savePersistedData(data) {
    try {
      window.localStorage.setItem(GAME_CONFIG.storageKey, JSON.stringify(data));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function loadPersistedData() {
    const defaults = getDefaultPersistedData();
    let raw = null;

    try {
      raw = window.localStorage.getItem(GAME_CONFIG.storageKey);
    } catch (_err) {
      return { data: defaults, status: "recovered", message: "저장소 접근 제한으로 기본값으로 시작했습니다." };
    }

    if (raw === null || raw.trim() === "") {
      savePersistedData(defaults);
      return {
        data: defaults,
        status: "default",
        message: "빈 저장값이 확인되어 선언한 기본값으로 시작했습니다."
      };
    }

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
      schemaVersion: 2,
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

  /* =========================================================================
   * 5. 절차적 Web Audio 타격·이동·스킬 효과음 합성기 (T02-C26, C27)
   * ========================================================================= */
  const SoundEngine = (() => {
    let ctx = null;
    let masterGain = null;
    let muted = false;
    const activeNodes = new Set();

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
      activeNodes.forEach((node) => {
        try {
          node.stop();
          node.disconnect();
        } catch (_e) {
          // 이미 정지된 노드 무시
        }
      });
      activeNodes.clear();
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

    function playSweep(startFreq, endFreq, offsetSec, durationSec, type = "square", peak = 0.65) {
      if (muted || !ensureContext() || !ctx || !masterGain) {
        return;
      }
      const t0 = ctx.currentTime + offsetSec;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + durationSec);

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

      osc.connect(env);
      env.connect(masterGain);
      activeNodes.add(osc);
      osc.onended = () => {
        activeNodes.delete(osc);
        try {
          osc.disconnect();
          env.disconnect();
        } catch (_e) {}
      };
      osc.start(t0);
      osc.stop(t0 + durationSec + 0.015);
    }

    function playNoiseHit(offsetSec, durationSec, filterFreq = 1100, peak = 0.5) {
      if (muted || !ensureContext() || !ctx || !masterGain) {
        return;
      }
      const sampleCount = Math.max(64, Math.floor(ctx.sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const ch = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i += 1) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = filterFreq;

      const env = ctx.createGain();
      const t0 = ctx.currentTime + offsetSec;
      env.gain.setValueAtTime(peak, t0);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

      src.connect(filter);
      filter.connect(env);
      env.connect(masterGain);

      activeNodes.add(src);
      src.onended = () => {
        activeNodes.delete(src);
        try {
          src.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch (_e) {}
      };
      src.start(t0);
      src.stop(t0 + durationSec + 0.01);
    }

    function triggerEventSound(eventType) {
      if (muted) {
        return;
      }
      switch (eventType) {
        case "step":
          playSweep(240, 340, 0, 0.045, "triangle", 0.35);
          break;
        case "dash":
          playSweep(320, 760, 0, 0.08, "triangle", 0.5);
          playNoiseHit(0.01, 0.06, 2200, 0.32);
          break;
        case "dodge":
          playSweep(520, 880, 0, 0.07, "sine", 0.45);
          break;
        case "slash":
          playSweep(640, 170, 0, 0.09, "sawtooth", 0.55);
          playNoiseHit(0, 0.07, 1600, 0.48);
          break;
        case "skill":
          playSweep(360, 820, 0, 0.07, "square", 0.5);
          playSweep(680, 220, 0.06, 0.1, "sawtooth", 0.55);
          playNoiseHit(0.05, 0.08, 1200, 0.45);
          break;
        case "wallSlam":
          playSweep(180, 55, 0, 0.14, "sawtooth", 0.72);
          playNoiseHit(0, 0.12, 480, 0.68);
          break;
        case "parry":
          playSweep(720, 1180, 0, 0.06, "triangle", 0.65);
          playSweep(880, 1320, 0.04, 0.09, "square", 0.5);
          break;
        case "focus":
          playSweep(360, 540, 0, 0.08, "sine", 0.48);
          break;
        case "ultimate":
          playSweep(280, 960, 0, 0.12, "square", 0.6);
          playSweep(880, 190, 0.11, 0.18, "sawtooth", 0.7);
          playNoiseHit(0.1, 0.18, 900, 0.68);
          break;
        case "enemyHit":
          playSweep(210, 95, 0, 0.1, "sawtooth", 0.58);
          playNoiseHit(0, 0.08, 700, 0.52);
          break;
        case "victory":
          playSweep(523, 523, 0, 0.08, "square", 0.6);
          playSweep(659, 659, 0.08, 0.08, "square", 0.6);
          playSweep(784, 784, 0.16, 0.09, "square", 0.65);
          playSweep(1046, 1046, 0.25, 0.22, "triangle", 0.7);
          break;
        case "defeat":
          playSweep(392, 349, 0, 0.1, "sawtooth", 0.5);
          playSweep(349, 293, 0.1, 0.1, "sawtooth", 0.5);
          playSweep(293, 180, 0.2, 0.2, "sawtooth", 0.55);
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
   * 6. 런타임 상태 구조 (현재 판 상태 vs 보존 데이터 완전 분리)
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

  function computeEnemyDangerTiles(enemyTile, heroTile, wave, pattern, stunned) {
    if (stunned || !pattern || pattern.type === "charge") {
      return [];
    }
    const dirToHero = heroTile >= enemyTile ? 1 : -1;
    const tiles = [];

    if (pattern.isMeteor) {
      // 메테오 예고: 현재 영웅 위치 + 양옆 또는 보스 전방 3타일 낙하
      for (let offset = -1; offset <= 1; offset += 1) {
        const t = heroTile + offset;
        if (t >= 0 && t < GAME_CONFIG.tileCount && t !== enemyTile) {
          tiles.push(t);
        }
      }
      if (tiles.length === 0) {
        const fallback = enemyTile + dirToHero;
        if (fallback >= 0 && fallback < GAME_CONFIG.tileCount) tiles.push(fallback);
      }
      return tiles;
    }

    if (pattern.bothSides) {
      [enemyTile - 1, enemyTile + 1].forEach((t) => {
        if (t >= 0 && t < GAME_CONFIG.tileCount) tiles.push(t);
      });
      return tiles;
    }

    const range = Math.max(1, pattern.range || 1);
    for (let step = 1; step <= range; step += 1) {
      const t = enemyTile + dirToHero * step;
      if (t >= 0 && t < GAME_CONFIG.tileCount) {
        tiles.push(t);
      }
    }
    return tiles;
  }

  function createFreshMatchState(phase = "READY") {
    const hero = getSelectedHero();
    const firstWave = WAVES[0];
    const firstPattern = firstWave.patterns[0];
    const heroTile = 1;
    const enemyTile = 5;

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
      heroTile,
      heroFacing: 1,
      backstabReady: false,
      enemyHp: firstWave.maxHp,
      enemyMaxHp: firstWave.maxHp,
      enemyTile,
      enemyFacing: -1,
      enemyPatternIndex: 0,
      enemyStunned: false,
      dangerTiles: computeEnemyDangerTiles(enemyTile, heroTile, firstWave, firstPattern, false),
      lastLog:
        phase === "PLAYING"
          ? `Wave 1 [${firstWave.name}] 출현! ←·→ 이동으로 위험 타일을 피하고 Z/X/C/V로 반격하세요.`
          : "영웅을 고르고 [전투 시작]을 누르거나 ←·→ / Z·X·C·V 키로 즉시 출격하세요.",
      endReason: "",
      windowFocused: true
    };
  }

  let match = createFreshMatchState("READY");

  /* =========================================================================
   * 7. 고밀도 타격감 도트 VFX 엔진 (움직임 줄이기 시 즉시 정지 T02-C27)
   * ========================================================================= */
  const visual = {
    animClockMs: 0,
    heroVisualX: getTileCenterX(1),
    enemyVisualX: getTileCenterX(5),
    heroLungeOffsetX: 0,
    enemyLungeOffsetX: 0,
    heroHitFlashMs: 0,
    enemyHitFlashMs: 0,
    heroGuardMs: 0,
    screenFlashMs: 0,
    screenFlashColor: "#facc15",
    shakeMs: 0,
    shakeAmp: 0,
    slashArcs: [],
    projectiles: [],
    afterimages: [],
    shockwaves: [],
    particles: [],
    floatingTexts: []
  };

  function clearVisualEffectsImmediately() {
    visual.heroVisualX = getTileCenterX(match.heroTile);
    visual.enemyVisualX = getTileCenterX(match.enemyTile);
    visual.heroLungeOffsetX = 0;
    visual.enemyLungeOffsetX = 0;
    visual.heroHitFlashMs = 0;
    visual.enemyHitFlashMs = 0;
    visual.heroGuardMs = 0;
    visual.screenFlashMs = 0;
    visual.shakeMs = 0;
    visual.shakeAmp = 0;
    visual.slashArcs.length = 0;
    visual.projectiles.length = 0;
    visual.afterimages.length = 0;
    visual.shockwaves.length = 0;
    visual.particles.length = 0;
    visual.floatingTexts.length = 0;
  }

  function pushBounded(arr, limit, item) {
    if (arr.length >= limit) {
      arr.shift();
    }
    arr.push(item);
  }

  function spawnFloatingText(text, x, y, color, big = false) {
    if (persisted.settings.reduceMotion || !text) {
      return;
    }
    pushBounded(visual.floatingTexts, GAME_CONFIG.maxFloatingTexts, {
      text,
      x,
      y,
      color,
      big,
      lifeMs: big ? 920 : 740,
      maxLifeMs: big ? 920 : 740
    });
  }

  function spawnSparks(x, y, dir, count, color, speedScale = 1) {
    if (persisted.settings.reduceMotion) {
      return;
    }
    for (let i = 0; i < count; i += 1) {
      const spread = (i / Math.max(1, count) - 0.5) * Math.PI * 1.1;
      const baseAngle = dir >= 0 ? spread : Math.PI + spread;
      const spd = (80 + (i % 4) * 38) * speedScale;
      pushBounded(visual.particles, GAME_CONFIG.maxParticles, {
        x,
        y,
        vx: Math.cos(baseAngle) * spd,
        vy: Math.sin(baseAngle) * spd - 35,
        size: i % 3 === 0 ? 6 : 4,
        color,
        lifeMs: 360 + (i % 3) * 60,
        maxLifeMs: 480
      });
    }
  }

  function spawnSlashArc(x, y, dir, color, radius = 44) {
    if (persisted.settings.reduceMotion) {
      return;
    }
    pushBounded(visual.slashArcs, GAME_CONFIG.maxSlashArcs, {
      x,
      y,
      dir,
      color,
      radius,
      lifeMs: 240,
      maxLifeMs: 240
    });
  }

  function spawnShockwave(x, y, color, maxRadius = 54) {
    if (persisted.settings.reduceMotion) {
      return;
    }
    pushBounded(visual.shockwaves, GAME_CONFIG.maxShockwaves, {
      x,
      y,
      color,
      maxRadius,
      lifeMs: 280,
      maxLifeMs: 280
    });
  }

  function spawnProjectile(fromX, toX, y, color, size = 14) {
    if (persisted.settings.reduceMotion) {
      return;
    }
    pushBounded(visual.projectiles, GAME_CONFIG.maxProjectiles, {
      fromX,
      toX,
      y,
      color,
      size,
      lifeMs: 220,
      maxLifeMs: 220
    });
  }

  function spawnAfterimage(spriteId, x, y, facing, color) {
    if (persisted.settings.reduceMotion) {
      return;
    }
    pushBounded(visual.afterimages, GAME_CONFIG.maxAfterimages, {
      spriteId,
      x,
      y,
      facing,
      color,
      lifeMs: 260,
      maxLifeMs: 260
    });
  }

  /* =========================================================================
   * 8. DOM 참조 및 캔버스 초기화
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
    cmdLeft: document.getElementById("cmd-left"),
    cmdRight: document.getElementById("cmd-right"),
    cmdAttack: document.getElementById("cmd-attack"),
    cmdAttackDesc: document.getElementById("cmd-attack-desc"),
    cmdSkill: document.getElementById("cmd-skill"),
    cmdSkillName: document.getElementById("cmd-skill-name"),
    cmdSkillBadge: document.getElementById("cmd-skill-badge"),
    cmdSkillDesc: document.getElementById("cmd-skill-desc"),
    cmdGuard: document.getElementById("cmd-guard"),
    cmdGuardDesc: document.getElementById("cmd-guard-desc"),
    cmdUlt: document.getElementById("cmd-ult"),
    cmdUltName: document.getElementById("cmd-ult-name"),
    cmdUltBadge: document.getElementById("cmd-ult-badge"),
    cmdUltDesc: document.getElementById("cmd-ult-desc"),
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

  function drawPixelSprite(ctx, spriteId, originX, originY, pixelSize, flipX = false, flashWhite = false) {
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
        const color = flashWhite ? "#ffffff" : palette[key];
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
    drawPixelSprite(ctx, getSelectedHero().id, 6, 6, 2, false);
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
      portrait.width = 36;
      portrait.height = 36;
      portrait.setAttribute("aria-hidden", "true");
      const pCtx = portrait.getContext("2d");
      pCtx.fillStyle = "#f8fafc";
      pCtx.fillRect(0, 0, 36, 36);
      drawPixelSprite(pCtx, hero.id, 2, 2, 2, false);

      const meta = document.createElement("span");
      meta.className = "hero-meta";

      const nameEl = document.createElement("strong");
      nameEl.className = "hero-name";
      nameEl.textContent = hero.name;

      const roleEl = document.createElement("span");
      roleEl.className = "hero-role";
      roleEl.textContent = `${hero.originTag}·${hero.category} · HP ${hero.maxHp}`;

      const traitEl = document.createElement("span");
      traitEl.className = "hero-trait";
      traitEl.textContent = hero.traitText;

      meta.appendChild(nameEl);
      meta.appendChild(roleEl);
      meta.appendChild(traitEl);

      card.appendChild(portrait);
      card.appendChild(meta);
      card.addEventListener("click", () => selectHero(hero.id));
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
      clearVisualEffectsImmediately();
      match.lastLog = `[${getSelectedHero().name}] 선택 완료! ←·→ 이동 또는 Z/X/C/V로 바로 출격하세요.`;
    } else {
      match.lastLog = `다음 새 판부터 [${getSelectedHero().name}] 영웅으로 출전합니다. (즉시 적용: R)`;
    }
    syncAllUI();
  }

  /* =========================================================================
   * 9. 횡스크롤 턴제 핵심 전투 엔진 (이동 · 교차대시 · 넉백 · 벽충돌 · 위험타일 회피)
   * ========================================================================= */
  function getCurrentWave() {
    return WAVES[match.waveIndex] || WAVES[0];
  }

  function getCurrentPattern() {
    const wave = getCurrentWave();
    if (match.enemyStunned) {
      return {
        type: "stunned",
        label: "기절! (이번 턴 행동 불능)",
        range: 0,
        baseDmg: 0
      };
    }
    return wave.patterns[match.enemyPatternIndex % wave.patterns.length];
  }

  function getScaledPatternDmg(pattern) {
    if (!pattern || !pattern.baseDmg) {
      return 0;
    }
    return Math.round(pattern.baseDmg * GAME_CONFIG.enemyAtkMultiplier);
  }

  function refreshEnemyTelegraph() {
    const wave = getCurrentWave();
    const pattern = getCurrentPattern();
    match.enemyFacing = match.heroTile >= match.enemyTile ? 1 : -1;
    match.dangerTiles = computeEnemyDangerTiles(
      match.enemyTile,
      match.heroTile,
      wave,
      pattern,
      match.enemyStunned
    );
  }

  function startNewGame() {
    match = createFreshMatchState("PLAYING");
    clearVisualEffectsImmediately();
    syncAllUI();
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
      match.score += 360 + hpBonus + speedBonus;
      match.lastLog = `승리! 3웨이브 보스 [심연의 암흑룡] 격파! 최종 점수 ${match.score}점`;
      SoundEngine.triggerEventSound("victory");
      spawnShockwave(getTileCenterX(match.heroTile), 146, "#facc15", 92);
      spawnFloatingText("VICTORY!", 390, 96, "#facc15", true);
    } else {
      match.lastLog = `패배 (${reason}) — 새 판 다시 시작하기(Enter 또는 R)로 재도전하세요.`;
      SoundEngine.triggerEventSound("defeat");
    }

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

  function applyKnockbackToEnemy(pushDir, steps, turnNotes) {
    if (steps <= 0 || match.enemyHp <= 0) {
      return;
    }
    let hitWall = false;
    for (let s = 0; s < steps; s += 1) {
      const nextTile = match.enemyTile + pushDir;
      if (nextTile < 0 || nextTile >= GAME_CONFIG.tileCount) {
        hitWall = true;
        break;
      }
      if (nextTile === match.heroTile) {
        const skipTile = nextTile + pushDir;
        if (skipTile < 0 || skipTile >= GAME_CONFIG.tileCount) {
          hitWall = true;
          break;
        }
        match.enemyTile = skipTile;
      } else {
        match.enemyTile = nextTile;
      }
    }

    if (hitWall) {
      const wallDmg = GAME_CONFIG.wallSlamBonusDmg;
      match.enemyHp = Math.max(0, match.enemyHp - wallDmg);
      match.enemyStunned = true;
      match.score += wallDmg * 5;
      turnNotes.push(`벽 충돌! +${wallDmg} 추가 피해 & 기절`);
      SoundEngine.triggerEventSound("wallSlam");
      const ex = getTileCenterX(match.enemyTile);
      spawnShockwave(ex, 152, "#f43f5e", 52);
      spawnSparks(ex, 150, -pushDir, 12, "#facc15", 1.2);
      spawnFloatingText(`벽 충돌 -${wallDmg}!`, ex, 92, "#f43f5e", true);
      if (!persisted.settings.reduceMotion) {
        visual.shakeMs = 200;
        visual.shakeAmp = 5;
      }
    }
  }

  function checkWaveAdvanceOrVictory(hero, turnNotes) {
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

    match.waveIndex += 1;
    const nextWave = getCurrentWave();
    match.enemyHp = nextWave.maxHp;
    match.enemyMaxHp = nextWave.maxHp;
    match.enemyPatternIndex = 0;
    match.enemyStunned = false;
    match.backstabReady = false;
    // 다음 웨이브 적은 영웅 반대편 원거리 타일에 출현
    match.enemyTile = match.heroTile <= 3 ? GAME_CONFIG.tileCount - 1 : 0;
    match.enemyFacing = match.heroTile >= match.enemyTile ? 1 : -1;
    if (!persisted.settings.reduceMotion) {
      visual.enemyVisualX = getTileCenterX(match.enemyTile);
    }

    const healed = Math.min(hero.maxHp - match.heroHp, GAME_CONFIG.waveClearHeal);
    match.heroHp += healed;
    turnNotes.push(`Wave ${clearedWave.waveNumber} 돌파(+${healed} HP)! [${nextWave.name}] 등장!`);
    spawnShockwave(getTileCenterX(match.enemyTile), 152, "#38bdf8", 64);
    return false;
  }

  function executePlayerAction(actionType) {
    if (match.phase === "PAUSED" || match.phase === "VICTORY" || match.phase === "DEFEAT") {
      return false;
    }

    if (match.phase === "READY") {
      match = createFreshMatchState("PLAYING");
      clearVisualEffectsImmediately();
    }

    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const wave = getCurrentWave();
    const pattern = getCurrentPattern();
    const currentDangerSnapshot = [...match.dangerTiles];
    const heroStartTile = match.heroTile;

    // 핵심 조작 1회 = 행동 반영 횟수 정확히 +1 (T02-C06, C12)
    match.actionCount += 1;
    match.turnRemainingMs = GAME_CONFIG.turnTimeLimitMs;

    let playerGuarding = false;
    let brokeCharge = false;
    let dodgedByUlt = false;
    const turnNotes = [];

    const dirToEnemy = match.enemyTile >= match.heroTile ? 1 : -1;
    const dist = Math.abs(match.enemyTile - match.heroTile);

    if (actionType === "moveLeft" || actionType === "moveRight") {
      const moveDir = actionType === "moveRight" ? 1 : -1;
      match.heroFacing = moveDir;
      const targetTile = match.heroTile + moveDir;
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
      match.score += 10;

      if (targetTile === match.enemyTile) {
        // 적 너머 반대편으로 교차 대시 (Cross-Dash)
        const crossTile = match.enemyTile + moveDir;
        if (crossTile >= 0 && crossTile < GAME_CONFIG.tileCount) {
          spawnAfterimage(hero.id, getTileCenterX(match.heroTile) - 36, 122, moveDir, hero.slashColor);
          spawnAfterimage(hero.id, getTileCenterX(match.enemyTile) - 36, 114, moveDir, hero.slashColor);
          match.heroTile = crossTile;
          match.heroFacing = -moveDir; // 착지 후 적 등 뒤를 바라봄
          match.backstabReady = true;
          turnNotes.push(`교차 대시! 적 등 뒤(${crossTile + 1}번 칸) 착지 · 급습 준비`);
          SoundEngine.triggerEventSound("dash");
          spawnSparks(getTileCenterX(crossTile), 165, -moveDir, 8, hero.slashColor, 0.9);
          spawnFloatingText("교차 대시!", getTileCenterX(crossTile), 102, "#38bdf8", false);
        } else {
          // 적이 벽 끝에 붙어 있어 넘을 수 없을 때는 제자리 페인트 스텝 + MP+1
          turnNotes.push(`벽 끝 압박 스텝 (마나 +1)`);
          SoundEngine.triggerEventSound("step");
          spawnSparks(getTileCenterX(match.heroTile), 174, -moveDir, 5, "#cbd5e1", 0.7);
        }
      } else if (targetTile >= 0 && targetTile < GAME_CONFIG.tileCount) {
        spawnAfterimage(hero.id, getTileCenterX(match.heroTile) - 36, 122, moveDir, "#93c5fd");
        match.heroTile = targetTile;
        turnNotes.push(`${moveDir > 0 ? "우측" : "좌측"} 이동(${targetTile + 1}번 칸 · MP +1)`);
        SoundEngine.triggerEventSound("step");
        spawnSparks(getTileCenterX(targetTile), 180, -moveDir, 5, "#cbd5e1", 0.65);
      } else {
        turnNotes.push(`벽 끝 기세 정돈(${match.heroTile + 1}번 칸 · MP +1)`);
        SoundEngine.triggerEventSound("step");
        spawnSparks(getTileCenterX(match.heroTile), 178, -moveDir, 5, "#cbd5e1", 0.65);
      }
    } else if (actionType === "attack") {
      match.heroFacing = dirToEnemy;

      // 거리가 2칸 이상이면 자동으로 최대 1칸 적 방향으로 돌진 후 베기
      if (dist > 1) {
        const dashTile = match.heroTile + dirToEnemy;
        if (dashTile !== match.enemyTile && dashTile >= 0 && dashTile < GAME_CONFIG.tileCount) {
          spawnAfterimage(hero.id, getTileCenterX(match.heroTile) - 36, 122, dirToEnemy, hero.slashColor);
          match.heroTile = dashTile;
        }
      }

      const newDist = Math.abs(match.enemyTile - match.heroTile);
      let dmg = hero.attackDmg;
      if (newDist > 1) {
        dmg = Math.max(8, Math.round(dmg * 0.85)); // 원거리 검기 파동 보정
      }

      const isBackstab = match.backstabReady;
      if (isBackstab) {
        dmg = Math.round(dmg * (1 + GAME_CONFIG.backstabBonusRatio));
        match.backstabReady = false;
      }

      if (pattern.type === "guard") {
        dmg = Math.max(5, Math.round(dmg * hero.armorPierceRatio));
        turnNotes.push(`검기 관통(${dmg} 피해)`);
      } else if (pattern.type === "charge") {
        dmg += hero.breakBonusDmg;
        brokeCharge = true;
        turnNotes.push(`차징 파쇄 검기! ${dmg} 피해 & 기절`);
      } else {
        turnNotes.push(`${isBackstab ? "등 뒤 급습! " : ""}검기 공격(${dmg} 피해)`);
      }

      match.enemyHp = Math.max(0, match.enemyHp - dmg);
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
      match.score += dmg * 3 + (isBackstab ? 25 : 0);

      const ex = getTileCenterX(match.enemyTile);
      const hx = getTileCenterX(match.heroTile);
      if (!persisted.settings.reduceMotion) {
        visual.heroLungeOffsetX = dirToEnemy * 22;
        visual.enemyHitFlashMs = 150;
        visual.shakeMs = 130;
        visual.shakeAmp = isBackstab ? 4 : 2.5;
      }
      if (newDist > 1) {
        spawnProjectile(hx, ex, 152, hero.slashColor, 14);
      }
      spawnSlashArc(ex - dirToEnemy * 10, 152, dirToEnemy, hero.slashColor, 42);
      spawnSparks(ex, 150, dirToEnemy, isBackstab ? 13 : 9, "#facc15", 1.1);
      spawnFloatingText(isBackstab ? `급습 -${dmg}!` : `-${dmg}`, ex, 106, isBackstab ? "#facc15" : "#ffffff", isBackstab);
      SoundEngine.triggerEventSound("slash");
    } else if (actionType === "skill") {
      match.heroFacing = dirToEnemy;
      if (match.heroMp >= GAME_CONFIG.skillCost) {
        match.heroMp -= GAME_CONFIG.skillCost;
        let dmg = hero.skillDmg;
        if (match.backstabReady) {
          dmg = Math.round(dmg * (1 + GAME_CONFIG.backstabBonusRatio));
          match.backstabReady = false;
        }
        if (pattern.type === "charge") {
          dmg += hero.breakBonusDmg;
          brokeCharge = true;
        }

        match.enemyHp = Math.max(0, match.enemyHp - dmg);
        match.score += dmg * 3 + 20;

        let healMsg = "";
        if (hero.skillHeal > 0) {
          const healed = Math.min(hero.maxHp - match.heroHp, hero.skillHeal);
          match.heroHp += healed;
          if (healed > 0) healMsg = ` · +${healed} HP`;
        }

        const hx = getTileCenterX(match.heroTile);
        const ex = getTileCenterX(match.enemyTile);

        if (hero.id === "cat") {
          // 고양이는 스킬로 적 뒤로 관통 돌진까지 수행
          const behindEnemy = match.enemyTile + dirToEnemy;
          spawnAfterimage(hero.id, hx - 36, 122, dirToEnemy, hero.projColor);
          if (behindEnemy >= 0 && behindEnemy < GAME_CONFIG.tileCount) {
            match.heroTile = behindEnemy;
            match.heroFacing = -dirToEnemy;
          }
        } else {
          spawnProjectile(hx, ex, 150, hero.projColor, 18);
        }

        if (!persisted.settings.reduceMotion) {
          visual.heroLungeOffsetX = dirToEnemy * 24;
          visual.enemyHitFlashMs = 170;
          visual.shakeMs = 150;
          visual.shakeAmp = 3.5;
        }
        spawnSlashArc(ex, 152, dirToEnemy, hero.projColor, 48);
        spawnShockwave(ex, 152, hero.projColor, 44);
        spawnSparks(ex, 148, dirToEnemy, 12, hero.projColor, 1.15);
        spawnFloatingText(`${hero.skillName} -${dmg}`, ex, 102, hero.projColor, true);
        SoundEngine.triggerEventSound("skill");

        turnNotes.push(`[${hero.skillName}] ${dmg} 관통 피해 + 넉백${healMsg}`);

        // 1칸 넉백 (벽 충돌 시 추가 피해 & 기절!)
        applyKnockbackToEnemy(dirToEnemy, 1, turnNotes);
      } else {
        // 마나 부족 시 전술 마나 충전(+2 MP)으로 헛클릭 방지
        const prevMp = match.heroMp;
        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 2);
        const gained = match.heroMp - prevMp;
        match.score += 12;
        const hx = getTileCenterX(match.heroTile);
        spawnShockwave(hx, 156, "#38bdf8", 38);
        spawnFloatingText(`MP +${gained}`, hx, 108, "#38bdf8", false);
        SoundEngine.triggerEventSound("focus");
        turnNotes.push(`마나 충전(+${gained} MP → 스킬 준비 완료)`);
      }
    } else if (actionType === "guard") {
      playerGuarding = true;
      match.heroFacing = dirToEnemy;
      const prevMp = match.heroMp;
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 2);
      const gained = match.heroMp - prevMp;
      const healed = Math.min(hero.maxHp - match.heroHp, hero.focusHeal);
      match.heroHp += healed;
      match.score += 14;

      if (!persisted.settings.reduceMotion) {
        visual.heroGuardMs = 280;
      }
      const hx = getTileCenterX(match.heroTile);
      spawnShockwave(hx, 156, "#22c55e", 40);
      spawnFloatingText(healed > 0 ? `방어 +${healed}HP` : `방어 +${gained}MP`, hx, 108, "#22c55e", false);
      SoundEngine.triggerEventSound("focus");
      turnNotes.push(`방어·집중(피해 -70%, MP +${gained}${healed > 0 ? `, +${healed} HP` : ""})`);
    } else if (actionType === "ultimate") {
      match.heroFacing = dirToEnemy;
      if (match.heroMp >= GAME_CONFIG.ultCost) {
        match.heroMp = 0;
        let ultDmg = hero.ultDmg;
        if (match.backstabReady) {
          ultDmg = Math.round(ultDmg * (1 + GAME_CONFIG.backstabBonusRatio));
          match.backstabReady = false;
        }
        if (pattern.type === "charge") {
          ultDmg += hero.breakBonusDmg;
          brokeCharge = true;
        }
        match.enemyHp = Math.max(0, match.enemyHp - ultDmg);
        match.score += ultDmg * 4 + 40;

        const hx = getTileCenterX(match.heroTile);
        const ex = getTileCenterX(match.enemyTile);
        if (!persisted.settings.reduceMotion) {
          visual.heroLungeOffsetX = dirToEnemy * 28;
          visual.enemyHitFlashMs = 220;
          visual.screenFlashMs = 240;
          visual.screenFlashColor = hero.slashColor;
          visual.shakeMs = 240;
          visual.shakeAmp = 6;
        }
        spawnProjectile(hx, ex, 148, "#facc15", 24);
        spawnSlashArc(ex, 148, dirToEnemy, "#facc15", 60);
        spawnSlashArc(ex, 148, -dirToEnemy, hero.slashColor, 54);
        spawnShockwave(ex, 152, "#facc15", 72);
        spawnSparks(ex, 148, dirToEnemy, 18, "#facc15", 1.35);
        spawnFloatingText(`${hero.ultName} -${ultDmg}!`, ex, 88, "#facc15", true);
        SoundEngine.triggerEventSound("ultimate");

        turnNotes.push(`필살기 [${hero.ultName}]! ${ultDmg} 폭발 피해${brokeCharge ? " + 차징 파쇄" : ""}`);
        applyKnockbackToEnemy(dirToEnemy, 2, turnNotes);
      } else {
        // 4 MP 미만 시 긴급 백스텝 회피 (+1 MP)
        dodgedByUlt = true;
        const backDir = -dirToEnemy;
        const safeTile = Math.max(0, Math.min(GAME_CONFIG.tileCount - 1, match.heroTile + backDir));
        if (safeTile !== match.enemyTile) {
          spawnAfterimage(hero.id, getTileCenterX(match.heroTile) - 36, 122, backDir, "#93c5fd");
          match.heroTile = safeTile;
        }
        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
        match.score += 12;
        SoundEngine.triggerEventSound("dash");
        spawnFloatingText("긴급 백스텝!", getTileCenterX(match.heroTile), 106, "#38bdf8", false);
        turnNotes.push(`긴급 회피(${match.heroTile + 1}번 칸 이동 · MP +1)`);
      }
    } else {
      return false;
    }

    // 1) 적 처치 시 다음 웨이브 또는 최종 승리 전환
    if (checkWaveAdvanceOrVictory(hero, turnNotes)) {
      return true;
    }

    // 2) 적 턴 응수 처리 (웨이브가 바뀌지 않은 경우)
    const sameWave = getCurrentWave().waveNumber === wave.waveNumber;
    if (sameWave) {
      if (brokeCharge) {
        match.enemyStunned = true;
        match.enemyPatternIndex += 1;
      } else if (pattern.type === "stunned") {
        match.enemyStunned = false;
        turnNotes.push(`${wave.name} 기절 회복`);
        match.enemyPatternIndex += 1;
      } else if (pattern.type === "charge") {
        turnNotes.push(`${wave.name} 강공격 에너지 충전 완료!`);
        match.enemyPatternIndex += 1;
      } else {
        const heroStillInDanger = currentDangerSnapshot.includes(match.heroTile);
        const scaledDmg = getScaledPatternDmg(pattern);

        if (pattern.type === "guard" && (actionType === "attack" || actionType === "skill")) {
          // 방패 경계 중인 적을 근접 타격 시 반격 소폭 피해
          let recoil = scaledDmg;
          if (playerGuarding) recoil = Math.max(1, Math.round(recoil * 0.3));
          match.heroHp = Math.max(0, match.heroHp - recoil);
          if (!persisted.settings.reduceMotion) {
            visual.heroHitFlashMs = 120;
          }
          spawnFloatingText(`반격 -${recoil}`, getTileCenterX(match.heroTile), 112, "#fb7185", false);
          turnNotes.push(`${wave.name} 방패 반격(${recoil} 피해)`);
        } else if (heroStillInDanger && scaledDmg > 0) {
          let incoming = scaledDmg;
          if (playerGuarding) {
            incoming = Math.max(1, Math.round(incoming * (1 - GAME_CONFIG.guardDamageReduction)));
            // 방어 상태에서 근접 피격 시 추가 반격 검기!
            if (dist <= 1) {
              const counterDmg = hero.guardReflectDmg;
              match.enemyHp = Math.max(0, match.enemyHp - counterDmg);
              match.score += counterDmg * 4 + 18;
              const ex = getTileCenterX(match.enemyTile);
              spawnSlashArc(ex, 152, dirToEnemy, "#38bdf8", 40);
              spawnFloatingText(`패링 -${counterDmg}!`, ex, 98, "#38bdf8", true);
              SoundEngine.triggerEventSound("parry");
              turnNotes.push(`패링 반격(${counterDmg} 피해)`);
              if (checkWaveAdvanceOrVictory(hero, turnNotes)) {
                return true;
              }
            }
          }

          match.heroHp = Math.max(0, match.heroHp - incoming);
          const hx = getTileCenterX(match.heroTile);
          const ex = getTileCenterX(match.enemyTile);
          if (!persisted.settings.reduceMotion) {
            visual.enemyLungeOffsetX = (match.heroTile >= match.enemyTile ? 1 : -1) * 20;
            visual.heroHitFlashMs = 160;
            visual.shakeMs = playerGuarding ? 90 : 180;
            visual.shakeAmp = playerGuarding ? 2 : 4.5;
          }
          if (pattern.type === "breath" || pattern.isMeteor) {
            spawnProjectile(ex, hx, 150, "#f43f5e", 20);
          }
          spawnSlashArc(hx, 152, match.heroTile >= match.enemyTile ? 1 : -1, "#f43f5e", 42);
          spawnSparks(hx, 152, match.heroTile >= match.enemyTile ? 1 : -1, 10, "#f43f5e", 1.0);
          spawnFloatingText(`-${incoming}`, hx, 114, "#ef4444", !playerGuarding);
          if (!playerGuarding) {
            SoundEngine.triggerEventSound("enemyHit");
          }
          turnNotes.push(`${wave.name} 피격(${incoming} 피해)`);
        } else if (scaledDmg > 0) {
          // 위험 타일 밖으로 이동·회피 성공!
          const movedAway = match.heroTile !== heroStartTile || dodgedByUlt;
          if (movedAway && currentDangerSnapshot.length > 0) {
            match.score += 30;
            spawnFloatingText("MISS! 회피 +30", getTileCenterX(match.heroTile), 104, "#22c55e", false);
            SoundEngine.triggerEventSound("dodge");
            turnNotes.push(`위험 타일 회피 성공!(+30점)`);
          } else {
            turnNotes.push(`${wave.name} 공격 빗나감`);
          }
        }

        // 공격 턴이 끝난 뒤 원거리 적이 거리를 좁히려 1칸 추적 (단, 기절이 아닐 때)
        if (!match.enemyStunned && Math.abs(match.enemyTile - match.heroTile) > 2 && !pattern.isMeteor) {
          const stepDir = match.heroTile > match.enemyTile ? 1 : -1;
          const nextEnemyTile = match.enemyTile + stepDir;
          if (nextEnemyTile !== match.heroTile && nextEnemyTile >= 0 && nextEnemyTile < GAME_CONFIG.tileCount) {
            match.enemyTile = nextEnemyTile;
          }
        }

        match.enemyPatternIndex += 1;
      }
    }

    if (match.heroHp <= 0) {
      const failWave = getCurrentWave();
      const causeLabel =
        pattern.type === "heavy" || pattern.type === "breath" || pattern.isMeteor
          ? `Wave ${failWave.waveNumber} ${failWave.name} 강공격 피격`
          : `Wave ${failWave.waveNumber} ${failWave.name} 전투 불능`;
      finishMatch("DEFEAT", causeLabel);
      return true;
    }

    match.turn += 1;
    refreshEnemyTelegraph();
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
    match.enemyPatternIndex += 1;
    match.enemyStunned = false;
    refreshEnemyTelegraph();

    const hx = getTileCenterX(match.heroTile);
    if (!persisted.settings.reduceMotion) {
      visual.heroHitFlashMs = 180;
      visual.shakeMs = 160;
      visual.shakeAmp = 4;
    }
    spawnFloatingText(`시간초과 -${timeoutDmg}`, hx, 104, "#ef4444", true);
    SoundEngine.triggerEventSound("enemyHit");

    if (match.heroHp <= 0) {
      finishMatch("DEFEAT", `Wave ${wave.waveNumber} 턴 제한 시간 초과 기습 피해`);
      return;
    }

    match.lastLog = `턴 제한 12초 초과! [${wave.name}]의 기습으로 ${timeoutDmg} 피해를 입었습니다.`;
    syncAllUI();
  }

  /* =========================================================================
   * 10. 일시정지 · 포커스 보호 · 옵션 토글 · 저장소 초기화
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

    match = createFreshMatchState("READY");
    clearVisualEffectsImmediately();
    match.lastLog = "보존 기록과 현재 판 상태가 모두 기본값으로 초기화되었습니다.";
    renderHeaderMascot();
    syncAllUI();
  }

  /* =========================================================================
   * 11. UI 상태 동기화
   * ========================================================================= */
  function formatElapsed(ms) {
    const totalTenths = Math.floor(Math.max(0, ms) / 100);
    const tenths = totalTenths % 10;
    const totalSeconds = Math.floor(totalTenths / 10);
    const secs = totalSeconds % 60;
    const mins = Math.floor(totalSeconds / 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function updateTimerDOM() {
    const ratio = Math.max(0, Math.min(1, match.turnRemainingMs / GAME_CONFIG.turnTimeLimitMs));
    dom.hudTurnTimer.textContent = `${(match.turnRemainingMs / 1000).toFixed(1)}s`;
    dom.turnTimerFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    dom.turnTimerFill.classList.toggle("is-urgent", match.turnRemainingMs <= 3500);
    dom.hudElapsed.textContent = formatElapsed(match.elapsedMs);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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

  function syncAllUI() {
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const selectedHero = getSelectedHero();

    document.body.classList.toggle("reduce-motion", persisted.settings.reduceMotion);
    dom.difficultyChip.textContent = `적 공격 배율 ${GAME_CONFIG.enemyAtkMultiplier.toFixed(2)}x`;

    const isPaused = match.phase === "PAUSED";
    dom.btnPause.setAttribute("aria-pressed", isPaused ? "true" : "false");
    dom.btnPause.textContent = isPaused ? "재개하기 (P)" : "일시정지 (P)";

    dom.btnMute.setAttribute("aria-pressed", persisted.settings.muted ? "true" : "false");
    dom.btnMute.textContent = persisted.settings.muted ? "효과음: 꺼짐 (M)" : "효과음: 켜짐 (M)";

    dom.btnMotion.setAttribute("aria-pressed", persisted.settings.reduceMotion ? "true" : "false");
    dom.btnMotion.textContent = persisted.settings.reduceMotion ? "움직임 줄이기: 켜짐" : "움직임 줄이기: 꺼짐";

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

    if (match.phase === "PLAYING") {
      dom.stageOverlay.hidden = true;
    } else {
      dom.stageOverlay.hidden = false;
      if (match.phase === "READY") {
        dom.overlayKicker.textContent = "SOLO SIDE-SCROLLING TURN ARENA";
        dom.overlayTitle.textContent = `[${selectedHero.name}] 출격 준비 완료`;
        dom.overlayDesc.textContent = `${selectedHero.originTag}·${selectedHero.category} — ←·→로 위험 타일을 피하고 Z·X·C·V로 보스를 격파하세요.`;
        dom.btnOverlayPrimary.textContent = "▶ 선택한 영웅으로 전투 시작 (Enter)";
      } else if (match.phase === "PAUSED") {
        dom.overlayKicker.textContent = "GAME PAUSED";
        dom.overlayTitle.textContent = "전투가 일시정지되었습니다";
        dom.overlayDesc.textContent = `Wave ${match.waveIndex + 1} · 턴 ${match.turn} · 남은 시간 ${(
          match.turnRemainingMs / 1000
        ).toFixed(1)}초 상태로 정지되어 있습니다.`;
        dom.btnOverlayPrimary.textContent = "▶ 멈춘 시점부터 재개하기 (Enter / P)";
      } else if (match.phase === "VICTORY") {
        dom.overlayKicker.textContent = "DUNGEON CLEARED · 성공";
        dom.overlayTitle.textContent = `승리! 최종 점수 ${match.score}점 달성`;
        dom.overlayDesc.textContent = `${hero.name} 영웅으로 ${match.turn}턴(${(match.elapsedMs / 1000).toFixed(
          1
        )}초) 만에 7타일 던전을 정복했습니다!`;
        dom.btnOverlayPrimary.textContent = "↻ 새 판 다시 시작하기 (Enter / R)";
      } else {
        dom.overlayKicker.textContent = "CHALLENGE FAILED · 실패";
        dom.overlayTitle.textContent = `패배 — ${match.endReason}`;
        dom.overlayDesc.textContent = `도달 Wave ${match.waveIndex + 1}/3 · 점수 ${match.score}점 · 다시 시작하면 현재 판 상태가 초기화됩니다.`;
        dom.btnOverlayPrimary.textContent = "↻ 새 판 다시 시작하기 (Enter / R)";
      }
    }

    dom.battleLogText.textContent = match.lastLog;
    dom.selectedHeroSummary.textContent = `선택됨: ${selectedHero.name} · 현재 위치 ${match.heroTile + 1}번 타일${
      match.backstabReady ? " (급습 +30% 대기!)" : ""
    }`;

    const cards = dom.heroRoster.querySelectorAll(".hero-card");
    cards.forEach((card) => {
      card.setAttribute("aria-checked", card.dataset.heroId === persisted.selectedHeroId ? "true" : "false");
    });

    const activeHero = match.phase === "READY" ? selectedHero : hero;
    const filled = "◆".repeat(match.heroMp);
    const empty = "◇".repeat(Math.max(0, GAME_CONFIG.maxMp - match.heroMp));
    dom.mpIndicator.textContent = `마나(MP): ${filled}${empty} (${match.heroMp} / ${GAME_CONFIG.maxMp})`;

    dom.cmdAttackDesc.textContent = `전방 ${activeHero.attackDmg} 피해 (멀면 1칸 돌진 · MP +1)`;

    const skillReady = match.heroMp >= GAME_CONFIG.skillCost;
    dom.cmdSkill.classList.toggle("skill-ready", skillReady);
    if (skillReady) {
      dom.cmdSkillName.textContent = activeHero.skillName;
      dom.cmdSkillBadge.textContent = "MP 2";
      dom.cmdSkillDesc.textContent = `원거리 ${activeHero.skillDmg} 피해 + 1칸 넉백(벽 충돌 추가타)`;
    } else {
      dom.cmdSkillName.textContent = "마나 충전";
      dom.cmdSkillBadge.textContent = "MP +2";
      dom.cmdSkillDesc.textContent = `기력 +2 충전 (2 MP 달성 시 ${activeHero.skillName} 개방)`;
    }

    dom.cmdGuardDesc.textContent = `피해 -70% · +${activeHero.focusHeal} HP · 근접 피격 시 반격`;

    const ultReady = match.heroMp >= GAME_CONFIG.ultCost;
    dom.cmdUlt.classList.toggle("ult-ready", ultReady);
    if (ultReady) {
      dom.cmdUltName.textContent = activeHero.ultName;
      dom.cmdUltBadge.textContent = "필살 4MP";
      dom.cmdUltDesc.textContent = `전 레인 ${activeHero.ultDmg} 관통 폭발 + 2칸 넉백!`;
    } else {
      dom.cmdUltName.textContent = "긴급 회피";
      dom.cmdUltBadge.textContent = "MP +1";
      dom.cmdUltDesc.textContent = `뒤로 1칸 백스텝 회피 (4 MP 시 ${activeHero.ultName})`;
    }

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

  /* =========================================================================
   * 12. 7칸 횡스크롤 캔버스 & 타격 VFX 렌더러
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
    const W = BOARD_GEOM.canvasW;
    const H = BOARD_GEOM.canvasH;
    const wave = getCurrentWave();
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const pattern = getCurrentPattern();
    const reduce = persisted.settings.reduceMotion;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    if (!reduce && visual.shakeMs > 0) {
      const dx = Math.sin(visual.shakeMs * 0.52) * visual.shakeAmp;
      const dy = Math.cos(visual.shakeMs * 0.68) * (visual.shakeAmp * 0.65);
      ctx.translate(Math.round(dx), Math.round(dy));
    }

    // 배경 하늘 및 던전 벽
    ctx.fillStyle = wave.skyTop;
    ctx.fillRect(0, 0, W, 118);
    ctx.fillStyle = wave.skyBottom;
    ctx.fillRect(0, 118, W, 80);

    if (!reduce && visual.screenFlashMs > 0) {
      ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
      ctx.fillRect(0, 0, W, H);
    }

    // 좌우 양끝 벽 경계 기둥 (벽 충돌 판정 가시화)
    [16, W - 36].forEach((wx) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(wx - 2, 24, 24, 174);
      ctx.fillStyle = "#475569";
      ctx.fillRect(wx, 26, 20, 170);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(wx + 3, 26, 5, 170);
    });

    // 배경 기둥 & 횃불
    [152, 314, 466, 628].forEach((px) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(px - 2, 22, 18, 176);
      ctx.fillStyle = "#334155";
      ctx.fillRect(px, 24, 14, 174);
      const flicker = !reduce && match.phase === "PLAYING" ? Math.floor(visual.animClockMs / 170) % 2 : 0;
      ctx.fillStyle = "#78350f";
      ctx.fillRect(px + 4, 72, 6, 12);
      ctx.fillStyle = wave.accentTorch;
      ctx.fillRect(px + 2, 59 - flicker * 2, 10, 13 + flicker * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(px + 5, 63, 4, 5);
    });

    // 바닥 베이스
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, BOARD_GEOM.floorY - 4, W, 80);
    ctx.fillStyle = wave.floorMain;
    ctx.fillRect(0, BOARD_GEOM.floorY, W, 76);

    // 7칸 횡스크롤 타일 렌더링 + 위험 타일 예고(⚠)
    const pulseOn = !reduce && Math.floor(visual.animClockMs / 240) % 2 === 0;
    for (let t = 0; t < GAME_CONFIG.tileCount; t += 1) {
      const tx = BOARD_GEOM.startX + t * (BOARD_GEOM.tileW + BOARD_GEOM.gap);
      const ty = BOARD_GEOM.floorY + 6;
      const isDanger = match.dangerTiles.includes(t);
      const isHeroHere = match.heroTile === t;
      const isEnemyHere = match.enemyTile === t;

      ctx.fillStyle = isDanger ? (pulseOn ? "#991b1b" : "#7f1d1d") : t % 2 === 0 ? wave.floorSub : "#1e293b";
      ctx.fillRect(tx, ty, BOARD_GEOM.tileW, BOARD_GEOM.tileH);

      ctx.strokeStyle = isDanger
        ? "#f87171"
        : isHeroHere
        ? "#38bdf8"
        : isEnemyHere
        ? "#fbbf24"
        : "#64748b";
      ctx.lineWidth = isDanger || isHeroHere || isEnemyHere ? 2.5 : 1;
      ctx.strokeRect(tx + 0.5, ty + 0.5, BOARD_GEOM.tileW - 1, BOARD_GEOM.tileH - 1);

      // 위험 타일 경고 빗금 및 라벨
      if (isDanger) {
        ctx.fillStyle = "rgba(248, 113, 113, 0.25)";
        ctx.fillRect(tx + 4, ty + 4, BOARD_GEOM.tileW - 8, 8);
        ctx.fillStyle = "#fecaca";
        ctx.font = "800 11px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⚠ 위험", tx + BOARD_GEOM.tileW / 2, ty + 24);
      } else {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "700 10.5px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${t + 1}`, tx + BOARD_GEOM.tileW / 2, ty + 23);
      }
    }

    // 상단 중앙 스테이지 배너
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(285, 10, 210, 24);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(285.5, 10.5, 209, 23);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11.5px Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`WAVE ${wave.waveNumber}/3 · ${wave.stageName}`, 390, 26);

    // 교차 대시 잔상 렌더링
    if (!reduce) {
      visual.afterimages.forEach((ai) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, (ai.lifeMs / ai.maxLifeMs) * 0.45);
        drawPixelSprite(ctx, ai.spriteId, ai.x, ai.y, 4.5, ai.facing < 0, false);
        ctx.restore();
      });
    }

    // 영웅·몬스터 위치 계산 (reduceMotion이면 즉시 목표 좌표)
    const targetHeroX = getTileCenterX(match.heroTile);
    const targetEnemyX = getTileCenterX(match.enemyTile);
    if (reduce) {
      visual.heroVisualX = targetHeroX;
      visual.enemyVisualX = targetEnemyX;
    }

    const idleBob =
      !reduce && match.phase === "PLAYING" && match.windowFocused
        ? Math.round(Math.sin(visual.animClockMs / 210) * 2)
        : 0;

    const heroDrawX = Math.round(visual.heroVisualX - 36 + visual.heroLungeOffsetX);
    const heroDrawY = 122 + idleBob;

    const enemyScale = wave.id === "bossDragon" ? 5 : 4.5;
    const enemyHalfW = (16 * enemyScale) / 2;
    const enemyDrawX = Math.round(visual.enemyVisualX - enemyHalfW + visual.enemyLungeOffsetX);
    const enemyDrawY = (wave.id === "bossDragon" ? 114 : 122) - idleBob;

    // 발밑 그림자
    ctx.fillStyle = "rgba(15, 23, 42, 0.5)";
    ctx.fillRect(heroDrawX + 8, BOARD_GEOM.floorY - 6, 56, 7);
    ctx.fillRect(enemyDrawX + 8, BOARD_GEOM.floorY - 6, wave.id === "bossDragon" ? 64 : 56, 7);

    // 영웅 도트 스프라이트 + 급습/방어 오라
    if (match.backstabReady) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.strokeRect(heroDrawX - 3, heroDrawY - 3, 78, 78);
    }
    drawPixelSprite(
      ctx,
      hero.id,
      heroDrawX,
      heroDrawY,
      4.5,
      match.heroFacing < 0,
      !reduce && visual.heroHitFlashMs > 0
    );

    if (!reduce && visual.heroGuardMs > 0) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.strokeRect(heroDrawX - 5, heroDrawY - 4, 82, 80);
    }

    // 적 도트 스프라이트 + 차징/강공격 경고 오라
    if (match.enemyHp > 0 || match.phase === "READY") {
      drawPixelSprite(
        ctx,
        wave.id,
        enemyDrawX,
        enemyDrawY,
        enemyScale,
        match.enemyFacing < 0,
        !reduce && visual.enemyHitFlashMs > 0
      );

      if (pattern.type === "charge" || pattern.type === "heavy" || pattern.type === "breath" || pattern.isMeteor) {
        ctx.strokeStyle = pattern.type === "charge" ? "#facc15" : "#f43f5e";
        ctx.lineWidth = 2;
        ctx.strokeRect(enemyDrawX - 4, enemyDrawY - 4, 16 * enemyScale + 8, 16 * enemyScale + 8);
      }
      if (match.enemyStunned) {
        ctx.fillStyle = "#facc15";
        ctx.font = "800 12px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★ 기절! ★", visual.enemyVisualX, enemyDrawY - 8);
      }
    }

    // 투사체, 검기 호, 충격파, 스파크, 데미지 팝업 렌더링
    if (!reduce) {
      visual.projectiles.forEach((pr) => {
        const t = 1 - pr.lifeMs / pr.maxLifeMs;
        const cx = pr.fromX + (pr.toX - pr.fromX) * t;
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(Math.round(cx - pr.size / 2 - 2), Math.round(pr.y - pr.size / 2 - 2), pr.size + 4, pr.size + 4);
        ctx.fillStyle = pr.color;
        ctx.fillRect(Math.round(cx - pr.size / 2), Math.round(pr.y - pr.size / 2), pr.size, pr.size);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(cx - 3), Math.round(pr.y - 3), 6, 6);
      });

      visual.slashArcs.forEach((sa) => {
        const prog = 1 - sa.lifeMs / sa.maxLifeMs;
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, sa.lifeMs / sa.maxLifeMs);
        ctx.strokeStyle = sa.color;
        ctx.lineWidth = 6 - prog * 3;
        ctx.beginPath();
        if (sa.dir >= 0) {
          ctx.arc(sa.x, sa.y, sa.radius, -Math.PI * 0.45, Math.PI * 0.45);
        } else {
          ctx.arc(sa.x, sa.y, sa.radius, Math.PI * 0.55, Math.PI * 1.45);
        }
        ctx.stroke();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });

      visual.shockwaves.forEach((sw) => {
        const prog = 1 - sw.lifeMs / sw.maxLifeMs;
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, sw.lifeMs / sw.maxLifeMs);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 12 + prog * sw.maxRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      visual.particles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      });

      visual.floatingTexts.forEach((ft) => {
        ctx.font = ft.big ? "800 16px Pretendard, sans-serif" : "800 13.5px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#0f172a";
        ctx.strokeText(ft.text, Math.round(ft.x), Math.round(ft.y));
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      });
    }

    // 좌측 영웅 상태 HUD 카드
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(18, 12, 224, 58);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.strokeRect(18.5, 12.5, 223, 57);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px Pretendard, sans-serif";
    ctx.fillText(`${hero.name} (${match.heroTile + 1}칸)`, 28, 31);

    ctx.fillStyle = "#fde047";
    ctx.font = "700 11.5px Pretendard, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`MP ${match.heroMp}/${GAME_CONFIG.maxMp}`, 232, 31);

    drawHpBar(ctx, 28, 39, 204, 11, match.heroHp, match.heroMaxHp, "#22c55e");
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`HP ${match.heroHp} / ${match.heroMaxHp}`, 30, 63);

    // 우측 몬스터 상태 & 예고(Intent) 카드
    const scaledDmg = getScaledPatternDmg(pattern);
    const intentText = scaledDmg > 0 ? `${pattern.label} (${scaledDmg})` : pattern.label;

    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(522, 12, 240, 68);
    ctx.strokeStyle = pattern.type === "heavy" || pattern.type === "breath" || pattern.isMeteor ? "#fb7185" : "#cbd5e1";
    ctx.strokeRect(522.5, 12.5, 239, 67);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 13px Pretendard, sans-serif";
    ctx.fillText(`${wave.name} (${match.enemyTile + 1}칸)`, 532, 30, 152);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 11px Pretendard, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`HP ${match.enemyHp}/${match.enemyMaxHp}`, 752, 30);

    drawHpBar(ctx, 532, 37, 220, 10, match.enemyHp, match.enemyMaxHp, "#ef4444");

    ctx.fillStyle = pattern.type === "heavy" || pattern.type === "breath" || pattern.isMeteor ? "#ffe4e6" : "#fef9c3";
    ctx.fillRect(532, 53, 220, 20);
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 11px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(intentText, 537, 67, 210);

    ctx.restore();
  }

  /* =========================================================================
   * 13. 메인 게임 루프 (단일 rAF · dt 상한 클램프 · 포커스/일시정지 정합성)
   * ========================================================================= */
  let lastFrameTimestamp = performance.now();

  function decayVisualList(list, dt, onUpdate) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      item.lifeMs -= dt;
      if (item.lifeMs <= 0) {
        list.splice(i, 1);
      } else if (onUpdate) {
        onUpdate(item);
      }
    }
  }

  function tick(now) {
    const rawDt = now - lastFrameTimestamp;
    lastFrameTimestamp = now;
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

      // 부드러운 타일 간 스프라이트 이동 보간 (연속 입력 시에도 논리 상태는 즉시 반영됨)
      const lerpAlpha = Math.min(1, dt * 0.022);
      visual.heroVisualX += (getTileCenterX(match.heroTile) - visual.heroVisualX) * lerpAlpha;
      visual.enemyVisualX += (getTileCenterX(match.enemyTile) - visual.enemyVisualX) * lerpAlpha;
      visual.heroLungeOffsetX *= Math.max(0, 1 - dt * 0.016);
      visual.enemyLungeOffsetX *= Math.max(0, 1 - dt * 0.016);

      visual.heroHitFlashMs = Math.max(0, visual.heroHitFlashMs - dt);
      visual.enemyHitFlashMs = Math.max(0, visual.enemyHitFlashMs - dt);
      visual.heroGuardMs = Math.max(0, visual.heroGuardMs - dt);
      visual.screenFlashMs = Math.max(0, visual.screenFlashMs - dt);
      visual.shakeMs = Math.max(0, visual.shakeMs - dt);

      decayVisualList(visual.slashArcs, dt);
      decayVisualList(visual.projectiles, dt);
      decayVisualList(visual.afterimages, dt);
      decayVisualList(visual.shockwaves, dt);

      decayVisualList(visual.particles, dt, (p) => {
        p.x += (p.vx * dt) / 1000;
        p.y += (p.vy * dt) / 1000;
        p.vy += (240 * dt) / 1000;
      });

      decayVisualList(visual.floatingTexts, dt, (ft) => {
        ft.y -= (28 * dt) / 1000;
      });
    }

    renderBattleStage();
    window.requestAnimationFrame(tick);
  }

  /* =========================================================================
   * 14. 이벤트 리스너 단일 등록 (repeat 차단 · 키보드/마우스 1:1 반응)
   * ========================================================================= */
  function bindEventsOnce() {
    dom.btnOverlayPrimary.addEventListener("click", () => {
      if (match.phase === "PAUSED") {
        togglePause();
      } else {
        startNewGame();
      }
    });

    dom.cmdLeft.addEventListener("click", () => executePlayerAction("moveLeft"));
    dom.cmdRight.addEventListener("click", () => executePlayerAction("moveRight"));
    dom.cmdAttack.addEventListener("click", () => executePlayerAction("attack"));
    dom.cmdSkill.addEventListener("click", () => executePlayerAction("skill"));
    dom.cmdGuard.addEventListener("click", () => executePlayerAction("guard"));
    dom.cmdUlt.addEventListener("click", () => executePlayerAction("ultimate"));

    dom.btnPause.addEventListener("click", togglePause);
    dom.btnMute.addEventListener("click", toggleMute);
    dom.btnMotion.addEventListener("click", toggleReduceMotion);
    dom.btnRestartTop.addEventListener("click", startNewGame);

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

    window.addEventListener("keydown", (e) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) {
        return;
      }

      const key = e.key;
      const lower = key.toLowerCase();

      if (key === "ArrowLeft" || lower === "a") {
        e.preventDefault();
        executePlayerAction("moveLeft");
      } else if (key === "ArrowRight" || lower === "d") {
        e.preventDefault();
        executePlayerAction("moveRight");
      } else if (lower === "z" || key === "1") {
        e.preventDefault();
        executePlayerAction("attack");
      } else if (lower === "x" || key === "2") {
        e.preventDefault();
        executePlayerAction("skill");
      } else if (lower === "c" || key === "3") {
        e.preventDefault();
        executePlayerAction("guard");
      } else if (lower === "v" || key === "4") {
        e.preventDefault();
        executePlayerAction("ultimate");
      } else if (key === " ") {
        const activeTag = document.activeElement ? document.activeElement.tagName : "";
        if (activeTag === "BUTTON" || activeTag === "A") {
          return;
        }
        e.preventDefault();
        executePlayerAction("attack");
      } else if (lower === "p") {
        e.preventDefault();
        togglePause();
      } else if (lower === "r") {
        e.preventDefault();
        startNewGame();
      } else if (lower === "m") {
        e.preventDefault();
        toggleMute();
      } else if (key === "Enter") {
        const activeTag = document.activeElement ? document.activeElement.tagName : "";
        if (activeTag === "BUTTON" || activeTag === "A") {
          return;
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

    window.addEventListener("resize", () => {
      renderBattleStage();
    });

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
   * 15. 초기화 실행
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
