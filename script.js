(() => {
  "use strict";

  /* =========================================================================
   * 1. 게임 핵심 상수 및 단일 난이도 조정 변수 (T02-C20)
   * - 5행 × 12열 2차원 전술 타일 보드 (row 0..4, col 0..11)
   * ========================================================================= */
  const GAME_CONFIG = Object.freeze({
    storageKey: "pixelChronicle_soloArena_v1",
    gridRows: 5,
    gridCols: 12,
    turnTimeLimitMs: 12000,
    maxMp: 4,
    startingMp: 2,
    skillCost: 2,
    ultCost: 4,
    stageClearHeal: 18,
    guardDamageReduction: 0.7,
    backstabBonusRatio: 0.3,
    wallSlamBonusDmg: 12,
    enemyCollideBonusDmg: 14,
    spikeTrapDmg: 15,
    heroSpikeStepDmg: 8,
    healTileAmt: 6,
    powerTileBonus: 0.25,
    enemyAtkMultiplier: 1.35,
    maxParticles: 72,
    maxFloatingTexts: 20,
    maxSlashArcs: 14,
    maxProjectiles: 14,
    maxAfterimages: 18,
    maxShockwaves: 12,
    maxHistoryEntries: 25
  });

  const BOARD_GEOM = Object.freeze({
    canvasW: 780,
    canvasH: 300,
    startX: 19,
    gridTopY: 64,
    cellW: 60,
    cellH: 44,
    gap: 2
  });

  const CANVAS_HD_SCALE = 3;

  function getCellCenter(r, c) {
    const cr = Math.max(0, Math.min(GAME_CONFIG.gridRows - 1, r));
    const cc = Math.max(0, Math.min(GAME_CONFIG.gridCols - 1, c));
    return {
      x: BOARD_GEOM.startX + cc * (BOARD_GEOM.cellW + BOARD_GEOM.gap) + BOARD_GEOM.cellW / 2,
      y: BOARD_GEOM.gridTopY + cr * (BOARD_GEOM.cellH + BOARD_GEOM.gap) + BOARD_GEOM.cellH / 2
    };
  }

  function cellKey(r, c) {
    return `${r},${c}`;
  }

  function manhattanDist(r1, c1, r2, c2) {
    return Math.abs(r1 - r2) + Math.abs(c1 - c2);
  }

  /* =========================================================================
   * 2. 대표 도트 영웅 5종(기본 4 + 히든 1), 유물 12종, 업적 6종, 5스테이지 정의
   * ========================================================================= */
  const BASE_HERO_IDS = Object.freeze(["otter", "cat", "slime", "dragonKnight"]);

  const HEROES = [
    {
      id: "otter",
      hidden: false,
      name: "조개기사 수달",
      originTag: "동물",
      category: "수호·반격형",
      passiveName: "해류 철갑",
      attackName: "파도 베기",
      attackDescHint: "인접 적 +7 파도 연쇄",
      guardName: "해류 철벽진",
      guardDescHint: "철갑 방패+1 · 밀치기 반격",
      evadeName: "파도 물러서기",
      evadeDescHint: "1칸 후퇴 + 철갑+1",
      soundPitch: 0.95,
      traitText: "해류 방패 축적 · 인접 파도 연쇄 · 귀환 부메랑",
      maxHp: 148,
      attackDmg: 19,
      skillName: "조개 부메랑",
      skillDmg: 25,
      skillHeal: 5,
      guardReflectDmg: 17,
      focusHeal: 11,
      ultName: "해일 쓰나미",
      ultTitle: "오의 · 대양 해일 쓰나미",
      ultQuote: "거친 파도여, 아레나 전체를 집어삼켜라!",
      ultDmg: 42,
      breakBonusDmg: 8,
      armorPierceRatio: 0.6,
      slashColor: "#38bdf8",
      projColor: "#38bdf8",
      cutinBg: "#0c4a6e",
      cutinAccent: "#38bdf8"
    },
    {
      id: "cat",
      hidden: false,
      name: "그림자 고양이",
      originTag: "동물",
      category: "속공·파쇄형",
      passiveName: "뇌전 표식",
      attackName: "쌍단검 질풍참",
      attackDescHint: "2칸 도약 2연타 · 표식+처치MP",
      guardName: "연막 은신술",
      guardDescHint: "즉시 은신 급습 준비",
      evadeName: "그림자 기습보",
      evadeDescHint: "적 측면 침투 + 표식·급습",
      soundPitch: 1.28,
      traitText: "2칸 도약 2연타 · 표식 폭발 · 처치 MP+1",
      maxHp: 130,
      attackDmg: 22,
      skillName: "뇌전 돌진",
      skillDmg: 27,
      skillHeal: 0,
      guardReflectDmg: 13,
      focusHeal: 9,
      ultName: "뇌전 참격",
      ultTitle: "비기 · 섬광 뇌전 참격",
      ultQuote: "눈 깜짝할 새, 전격과 함께 베어 넘긴다!",
      ultDmg: 46,
      breakBonusDmg: 14,
      armorPierceRatio: 0.65,
      slashColor: "#facc15",
      projColor: "#fde047",
      cutinBg: "#1e1b4b",
      cutinAccent: "#facc15"
    },
    {
      id: "slime",
      hidden: false,
      name: "젤리 슬라임",
      originTag: "판타지",
      category: "재생·마법형",
      passiveName: "장판 연성",
      attackName: "산성 젤리탄",
      attackDescHint: "제자리 원거리 사격 · 도탄+8",
      guardName: "젤리 샘 연성",
      guardDescHint: "발밑 💚치유의 샘 타일 생성",
      evadeName: "탄성 2칸 도약",
      evadeDescHint: "안전지대 2칸 도약",
      soundPitch: 1.12,
      traitText: "원거리 도탄 · 산성/치유 타일 실시간 연성",
      maxHp: 142,
      attackDmg: 18,
      skillName: "산성 탄환",
      skillDmg: 23,
      skillHeal: 8,
      guardReflectDmg: 13,
      focusHeal: 18,
      ultName: "프리즘 노바",
      ultTitle: "비술 · 프리즘 엘릭서 노바",
      ultQuote: "일곱 빛깔 마력 결정이 폭주한다!",
      ultDmg: 43,
      breakBonusDmg: 10,
      armorPierceRatio: 0.8,
      slashColor: "#34d399",
      projColor: "#10b981",
      cutinBg: "#064e3b",
      cutinAccent: "#34d399"
    },
    {
      id: "dragonKnight",
      hidden: false,
      name: "용기사 드레이크",
      originTag: "판타지",
      category: "화염·돌파형",
      passiveName: "용의 역린",
      attackName: "용창 2칸 관통",
      attackDescHint: "2칸 직선 2체 관통 · 역린 강화",
      guardName: "역린 화염장",
      guardDescHint: "다음 공격 역린 +25% 점화",
      evadeName: "승룡 전진보",
      evadeDescHint: "창 사거리 전진 + 인접 8화염",
      soundPitch: 0.82,
      traitText: "체력 반비례 역린 증폭 · 2칸 직선 동시 관통",
      maxHp: 136,
      attackDmg: 21,
      skillName: "화염 용창",
      skillDmg: 29,
      skillHeal: 0,
      guardReflectDmg: 14,
      focusHeal: 9,
      ultName: "용의 메테오",
      ultTitle: "절기 · 진홍 용황 메테오",
      ultQuote: "타오르는 용염의 창으로 하늘을 가른다!",
      ultDmg: 49,
      breakBonusDmg: 11,
      armorPierceRatio: 0.9,
      slashColor: "#fb923c",
      projColor: "#f97316",
      cutinBg: "#7f1d1d",
      cutinAccent: "#fb923c"
    },
    {
      id: "celestialFox",
      hidden: true,
      name: "성각 여우 루미나",
      originTag: "신화",
      category: "시공·비전형",
      passiveName: "성각 공명",
      attackName: "성광 연쇄구",
      attackDescHint: "원거리 + 4칸 내 2체 연쇄 +11",
      guardName: "시공 반사결계",
      guardDescHint: "피해 75%↓ · 원거리 포함 반사",
      evadeName: "특수타일 워프",
      evadeDescHint: "증폭/샘/수정 타일로 즉시 워프",
      soundPitch: 1.36,
      traitText: "3수마다 전체 성뢰 · 2체 연쇄 · 타일 워프",
      maxHp: 144,
      attackDmg: 22,
      skillName: "성운 연쇄탄",
      skillDmg: 30,
      skillHeal: 6,
      guardReflectDmg: 16,
      focusHeal: 13,
      ultName: "시공 성운파",
      ultTitle: "성각 · 시공 성운 붕괴파",
      ultQuote: "별들의 시간 속에서 영원히 흩어져라!",
      ultDmg: 52,
      breakBonusDmg: 14,
      armorPierceRatio: 0.85,
      slashColor: "#e879f9",
      projColor: "#c084fc",
      cutinBg: "#2e1065",
      cutinAccent: "#f0abfc"
    }
  ];

  const RELIC_POOL = [
    { id: "flameBlade", name: "화염 검기", badge: "공격 +6", desc: "기본 공격 및 반격 피해 +6 증가" },
    { id: "galeBoots", name: "질풍 부츠", badge: "회피 치유", desc: "위험 타일 회피 성공 시 체력 +8 회복" },
    { id: "shatterRune", name: "파쇄 룬", badge: "충돌 2배", desc: "벽·적끼리 충돌 추가 피해 2배" },
    { id: "manaCrystal", name: "마력 수정", badge: "마나 보너스", desc: "공격·스킬 후 매 턴 MP +1 추가 확보" },
    { id: "vitalHeart", name: "생명의 핵", badge: "최대 HP+24", desc: "최대 체력 +24 및 즉시 +24 회복" },
    { id: "shadowCloak", name: "그림자 망토", badge: "급습 2배", desc: "교차 대시 후 등 뒤 급습 보너스 +60%" },
    { id: "ironAegis", name: "강철 아이기스", badge: "방어 반격", desc: "방어 시 피해 85% 감소 및 반격 +8" },
    { id: "stormCore", name: "폭풍 코어", badge: "스킬 강화", desc: "스킬·필살기 피해 +10 증가" },
    { id: "thunderSigil", name: "번개 각인", badge: "파쇄 강화", desc: "적 차징 파쇄 시 피해 +12 & MP +1" },
    { id: "vampireFang", name: "흡혈 송곳니", badge: "처치 흡혈", desc: "적을 처치할 때마다 체력 +6 즉시 회복" },
    { id: "spikeGreaves", name: "강철 각반", badge: "함정 면역", desc: "아군 가시 피해 면역 · 적 가시 피해 +10" },
    { id: "arcaneCrown", name: "비전 왕관", badge: "개막 마나", desc: "스테이지 돌입 시 MP +1 추가 충전" }
  ];

  const ACHIEVEMENTS = [
    { id: "wallOrCollideKill", label: "충돌 제압가", desc: "벽 또는 적끼리 충돌로 적 처치" },
    { id: "dodgeFive", label: "곡예 회피왕", desc: "한 판에 위험 타일 5회 회피" },
    { id: "ultFinisher", label: "오의 종결자", desc: "컷인 필살기로 적 마무리 처치" },
    { id: "bossPhase2Clear", label: "용왕 토벌자", desc: "2페이즈 암흑룡 격파" },
    { id: "allHeroesCleared", label: "4영웅 마스터", desc: "기본 4종 영웅 모두 스테이지 완주" },
    { id: "hiddenHeroUnlocked", label: "히든 성각 해금", desc: "5번째 히든 영웅 성각 여우 루미나 개방" }
  ];

  const ENEMY_TEMPLATES = {
    goblin: {
      id: "goblin",
      name: "숲 고블린",
      maxHp: 72,
      timeoutDmg: 10,
      patterns: [
        { type: "strike", label: "단검 베기", shape: "line", range: 1, baseDmg: 12 },
        { type: "charge", label: "독단검 차징", shape: "none", range: 0, baseDmg: 0 },
        { type: "heavy", label: "도약 2칸 기습", shape: "line", range: 2, baseDmg: 20 },
        { type: "guard", label: "방패 경계", shape: "line", range: 1, baseDmg: 6 }
      ]
    },
    skeleton: {
      id: "skeleton",
      name: "해골 창병",
      maxHp: 88,
      timeoutDmg: 12,
      patterns: [
        { type: "pierce", label: "2칸 창 찌르기", shape: "line", range: 2, baseDmg: 15 },
        { type: "guard", label: "철벽 방패", shape: "line", range: 1, baseDmg: 8 },
        { type: "charge", label: "망령 창기 차징", shape: "none", range: 0, baseDmg: 0 },
        { type: "heavy", label: "대검 2칸 강타", shape: "line", range: 2, baseDmg: 23 }
      ]
    },
    golem: {
      id: "golem",
      name: "용암 골렘",
      isBoss: true,
      maxHp: 112,
      timeoutDmg: 14,
      patterns: [
        { type: "heavy", label: "주변 3×3 지진파", shape: "aura", range: 1, baseDmg: 20 },
        { type: "charge", label: "용암 코어 차징", shape: "none", range: 0, baseDmg: 0 },
        { type: "breath", label: "전방 3칸 용암 분출", shape: "line", range: 3, baseDmg: 25 },
        { type: "guard", label: "화강암 갑옷", shape: "aura", range: 1, baseDmg: 9 }
      ]
    },
    darkMage: {
      id: "darkMage",
      name: "암흑 마법사",
      maxHp: 78,
      timeoutDmg: 13,
      patterns: [
        { type: "meteor", label: "십자 5타일 저주", shape: "crossTarget", range: 1, baseDmg: 17 },
        { type: "charge", label: "암흑 영창", shape: "none", range: 0, baseDmg: 0 },
        { type: "breath", label: "직선 4칸 어둠 광선", shape: "line", range: 4, baseDmg: 22 }
      ]
    },
    bossDragon: {
      id: "bossDragon",
      name: "심연의 암흑룡",
      isBoss: true,
      maxHp: 150,
      timeoutDmg: 16,
      patterns: [
        { type: "strike", label: "전방 2칸 용발톱", shape: "line", range: 2, baseDmg: 17 },
        { type: "charge", label: "심연 브레스 차징", shape: "none", range: 0, baseDmg: 0 },
        { type: "breath", label: "전방 4칸 암흑 브레스", shape: "line", range: 4, baseDmg: 27 },
        { type: "meteor", label: "3타일 메테오 낙하", shape: "crossTarget", range: 1, baseDmg: 22 },
        { type: "heavy", label: "주변 3×3 용왕 포효", shape: "aura", range: 1, baseDmg: 24 }
      ],
      phase2Patterns: [
        { type: "breath", label: "[각성] 전방 5칸 심연 브레스!", shape: "line", range: 5, baseDmg: 31 },
        { type: "meteor", label: "[각성] 십자 5타일 메테오!", shape: "crossTarget", range: 1, baseDmg: 26 },
        { type: "heavy", label: "[각성] 주변 3×3 파멸 충격!", shape: "aura", range: 1, baseDmg: 28 },
        { type: "charge", label: "[각성] 초신성 차징!", shape: "none", range: 0, baseDmg: 0 }
      ]
    }
  };

  const STAGES = [
    {
      stageNumber: 1,
      name: "비취 숲 관문",
      biomeTag: "숲의 순풍 (샘 회복 +9)",
      skyTop: "#1e293b",
      skyBottom: "#334155",
      floorMain: "#365314",
      floorSub: "#1e293b",
      accentTorch: "#facc15",
      crystalCell: { r: 3, c: 4 },
      spawns: [
        { id: "goblin", r: 0, c: 9 },
        { id: "goblin", r: 2, c: 10 },
        { id: "goblin", r: 4, c: 9 }
      ],
      specialTiles: [
        { r: 2, c: 5, type: "heal" },
        { r: 2, c: 8, type: "spike" },
        { r: 1, c: 3, type: "power" }
      ]
    },
    {
      stageNumber: 2,
      name: "고대 석조 회랑",
      biomeTag: "강철 반향 (벽 충돌 +18)",
      skyTop: "#0f172a",
      skyBottom: "#1e3a8a",
      floorMain: "#334155",
      floorSub: "#1e293b",
      accentTorch: "#38bdf8",
      crystalCell: { r: 2, c: 6 },
      spawns: [
        { id: "skeleton", r: 1, c: 9 },
        { id: "skeleton", r: 3, c: 10 }
      ],
      specialTiles: [
        { r: 1, c: 6, type: "spike" },
        { r: 3, c: 7, type: "spike" },
        { r: 2, c: 4, type: "power" },
        { r: 4, c: 2, type: "heal" }
      ]
    },
    {
      stageNumber: 3,
      name: "용암 대장간 (중간 보스)",
      biomeTag: "화산 열기 (증폭 +40%)",
      skyTop: "#271414",
      skyBottom: "#7c2d12",
      floorMain: "#451a03",
      floorSub: "#291512",
      accentTorch: "#fb923c",
      crystalCell: { r: 4, c: 5 },
      spawns: [
        { id: "golem", r: 2, c: 9 },
        { id: "goblin", r: 0, c: 8 }
      ],
      specialTiles: [
        { r: 2, c: 6, type: "spike" },
        { r: 1, c: 4, type: "power" },
        { r: 3, c: 4, type: "power" },
        { r: 0, c: 2, type: "heal" }
      ]
    },
    {
      stageNumber: 4,
      name: "어둠의 첨탑",
      biomeTag: "비전 맥동 (콤보 MP+1)",
      skyTop: "#17153b",
      skyBottom: "#3b0764",
      floorMain: "#2e1065",
      floorSub: "#1e1b4b",
      accentTorch: "#c084fc",
      crystalCell: { r: 0, c: 5 },
      spawns: [
        { id: "darkMage", r: 1, c: 10 },
        { id: "darkMage", r: 3, c: 10 },
        { id: "skeleton", r: 2, c: 7 }
      ],
      specialTiles: [
        { r: 2, c: 3, type: "heal" },
        { r: 1, c: 5, type: "power" },
        { r: 2, c: 9, type: "spike" },
        { r: 4, c: 6, type: "spike" }
      ]
    },
    {
      stageNumber: 5,
      name: "심연의 용왕성 (최종 보스)",
      biomeTag: "심연 결전 (파쇄·필살 +20%)",
      skyTop: "#1e1b4b",
      skyBottom: "#4c1d95",
      floorMain: "#312e81",
      floorSub: "#1e1b4b",
      accentTorch: "#f43f5e",
      crystalCell: { r: 2, c: 6 },
      spawns: [
        { id: "bossDragon", r: 2, c: 9 },
        { id: "skeleton", r: 0, c: 8 }
      ],
      specialTiles: [
        { r: 4, c: 2, type: "heal" },
        { r: 2, c: 4, type: "power" },
        { r: 1, c: 7, type: "spike" },
        { r: 3, c: 7, type: "spike" }
      ]
    }
  ];

  /* =========================================================================
   * 3. 24×24 고화소 다층 음영 도트 픽셀 스프라이트 (영웅 5종 + 잠금 + 몬스터 5종)
   * ========================================================================= */
  const PIXEL_PALETTES = {
    otter: {
      "#": "#0f172a", "n": "#172554", "H": "#1d4ed8", "h": "#60a5fa",
      "Y": "#facc15", "y": "#ca8a04", "b": "#78350f", "B": "#b45309",
      "t": "#d97706", "C": "#fef3c7", "P": "#fda4af", "S": "#e0f2fe",
      "s": "#38bdf8", "W": "#ffffff"
    },
    cat: {
      "#": "#0f172a", "d": "#1e1b4b", "D": "#312e81", "v": "#6366f1",
      "m": "#f0abfc", "C": "#0284c7", "c": "#38bdf8", "L": "#bae6fd",
      "Y": "#facc15", "y": "#f59e0b", "G": "#cbd5e1", "g": "#64748b", "W": "#ffffff"
    },
    slime: {
      "#": "#0f172a", "H": "#1e3a8a", "Y": "#facc15", "y": "#ca8a04",
      "R": "#ef4444", "E": "#059669", "e": "#10b981", "M": "#34d399",
      "L": "#a7f3d0", "W": "#ffffff", "b": "#064e3b"
    },
    dragonKnight: {
      "#": "#0f172a", "r": "#7f1d1d", "R": "#dc2626", "f": "#ef4444",
      "O": "#fb923c", "Y": "#facc15", "y": "#ca8a04", "S": "#94a3b8",
      "s": "#e2e8f0", "W": "#ffffff"
    },
    celestialFox: {
      "#": "#0f172a", "D": "#3b0764", "P": "#7e22ce", "p": "#a855f7",
      "L": "#f0abfc", "W": "#ffffff", "w": "#f1f5f9", "Y": "#facc15",
      "y": "#eab308", "C": "#38bdf8", "c": "#bae6fd"
    },
    lockedHero: {
      "#": "#1e293b", "d": "#334155", "S": "#475569", "G": "#64748b",
      "g": "#94a3b8", "Y": "#facc15", "y": "#ca8a04", "W": "#fef9c3"
    },
    goblin: {
      "#": "#0f172a", "g": "#365314", "G": "#4d7c0f", "l": "#84cc16",
      "L": "#bef264", "C": "#78350f", "c": "#b45309", "R": "#ef4444",
      "Y": "#facc15", "S": "#cbd5e1", "W": "#ffffff"
    },
    skeleton: {
      "#": "#0f172a", "W": "#ffffff", "w": "#e2e8f0", "d": "#94a3b8",
      "D": "#475569", "C": "#38bdf8", "c": "#bae6fd", "B": "#1e3a8a",
      "b": "#2563eb", "Y": "#facc15"
    },
    golem: {
      "#": "#0f172a", "k": "#292524", "K": "#44403c", "s": "#78716c",
      "S": "#a8a29e", "R": "#dc2626", "O": "#ea580c", "o": "#fb923c",
      "Y": "#facc15", "W": "#fef08a"
    },
    darkMage: {
      "#": "#0f172a", "D": "#1e1b4b", "P": "#581c87", "p": "#7e22ce",
      "m": "#a855f7", "C": "#e879f9", "R": "#f43f5e", "Y": "#facc15",
      "W": "#ffffff"
    },
    bossDragon: {
      "#": "#0f172a", "d": "#2e1065", "P": "#581c87", "p": "#7e22ce",
      "M": "#a855f7", "R": "#e11d48", "r": "#9f1239", "O": "#fb7185",
      "Y": "#facc15", "y": "#ca8a04", "W": "#ffffff"
    }
  };

  const PIXEL_GRIDS = {
    otter: [
      "......############......",
      ".....#nnnHHHHHHhhh#.....",
      "....#nHHHhYYYYhHHHH#....",
      "...#nHHHhYWWWWYhHHHh#...",
      "...#nHHHHYYYYYYHHHHh#...",
      "..#bb#BBBBBBBBBBBB#bb#..",
      "..#bB#BttBBBBBBttB#Bb#..",
      "..#bB#B#W#BttB#W#B#Bb#..",
      "...#B#BBBB#PP#BBBB#B#...",
      "...#BB#CCCCCCCCCC#BB#...",
      "....#B#CCCBBBBCCC#B#....",
      "...##B#CCCCCCCCCC#B##...",
      "..#YYy#BBBBBBBBBB#sSS#..",
      ".#YYYYy#BBsSSsBB#ssSSW#.",
      "#YYWWYY#BBSSSSBB#ssSSSW#",
      "#YYYYyY#BBsSSsBB##sSSs#.",
      ".#YYyYY#BBBBBBBB#.#ss#..",
      "..####.#BBBBBBBB#..##...",
      "......#bbbb##bbbb#......",
      ".....#bbBB#..#BBbb#.....",
      ".....#bBBb#..#bBBb#.....",
      ".....#bbbb#..#bbbb#.....",
      ".....######..######.....",
      "........................"
    ],
    cat: [
      "..###..............###..",
      ".#dDv#............#vDd#.",
      ".#dDmv#..........#vmDd#.",
      ".#dDDmv##########vmDDd#.",
      ".#dDDDDDDDDDDDDDDDDDDd#.",
      ".#dDDD#YW#DDDD#WY#DDDd#.",
      ".#dDDD#YY#DDDD#YY#DDDd#.",
      ".#dDDDDDDDDmmDDDDDDDDd#.",
      "..#ddDDDDDDDDDDDDDDdd#..",
      "...#cCCCCCCCCCCCCCCc#...",
      "..#LLCCCCCCCCCCCCCCLL#..",
      ".##ddDDDDDDDDDDDDDDdd##.",
      "#GGg#cCCc#DDDD#YYy#d#YY#",
      "#GWG.#cCc#DDDD#YyY#.#YY#",
      ".###..#dDDDDDDDDDd#..#y.",
      "......#dDDGGGGDDd#......",
      ".....#dDDDDDDDDDDd#.....",
      ".....#dDDDD##DDDDd#.....",
      ".....#dDDD#..#DDDd#.....",
      "....#ddDDd#..#dDDdd#....",
      "....#dDDDd#..#dDDDd#....",
      "....#dddd##..##dddd#....",
      "....######....######....",
      "........................"
    ],
    slime: [
      "........########........",
      ".......#HHHHHHHH#.......",
      "......#HYYRRRRYYH#......",
      ".....#HYYYYYYYYYYH#.....",
      "....################....",
      "....#bEEEEEEEEEEEEb#....",
      "...#bEMLLLLMEEEEEEEb#...",
      "..#bEMLWWWWLMEEEEEEEb#..",
      "..#bEMLLEEEEEEEEEEEEb#..",
      ".#bEEMEE#W#EEEEE#W#EEb#.",
      ".#bEEEEE#Y#EEEEE#Y#EEb#.",
      "#bEEEEEE#Y#EEMME#Y#EEEb#",
      "#bEEEEEEEE#YYYY#EEEEEEb#",
      "#bEEEMMEEEYYYYYYEEMMEEb#",
      "#bEEMLLMEEYYYYYYEEMLMEb#",
      "#bEEEEEEEEEYYYYEEEEEEEb#",
      "#bEEEEEEEEEEEEEEEEEEEEb#",
      ".#bEEEEEEEEEEEEEEEEEEb#.",
      ".#bbEEEEEEEEEEEEEEEEbb#.",
      "..#bbbEEEEEEEEEEEEbbb#..",
      "...#bbbbbbbbbbbbbbbb#...",
      "....################....",
      "........................",
      "........................"
    ],
    dragonKnight: [
      "..##................##..",
      ".#YY#.....####.....#YY#.",
      ".#yYY#...#rRRr#...#YYy#.",
      "..#yYY#.#rRRRRr#.#YYy#..",
      "...#YY##rRRRffRR##YY#...",
      "...#rRRRRRRRRRRRRRRr#...",
      "...#rRR#YWWWWWWY#RRr#...",
      "...#rRR#YYYYYYYY#RRr#...",
      "....#rRRRRRRRRRRRRr#....",
      "..##.#rRRRRRRRRRRr#..##.",
      ".#OO##rRRRYYYYRRRr#.#sW#",
      "#OYYO#rRRYWWWWYRRr#.#Ss#",
      "#OOOO#rRRRYYYYRRRr#.#Ss#",
      ".#OO#.#rRRRRRRRRr#.#Ss#.",
      "..##..#rRRRRRRRRr#.#s#..",
      "......#rRRYYYYRRr#..#...",
      ".....#rRRRRRRRRRRr#.....",
      ".....#rRRRR##RRRRr#.....",
      ".....#rRRR#..#RRRr#.....",
      "....#rrRRr#..#rRRrr#....",
      "....#rRrrR#..#RrrRr#....",
      "....#rrrr##..##rrrr#....",
      "....######....######....",
      "........................"
    ],
    celestialFox: [
      ".###................###.",
      "#PLW#..............#WLP#",
      "#PPLW#............#WLPP#",
      "#PPPLW############WLPPP#",
      ".#PWWWWWWWWWWWWWWWWWWP#.",
      ".#PWWW#CW#WWWW#WC#WWWP#.",
      ".#PWWW#Cc#WWWW#cC#WWWP#.",
      "..#PWWWWWW#PP#WWWWWWP#..",
      "..#DDPPPPYYYYYYPPPPDD#..",
      ".##PPPPCCWWWWWWCCPPPP##.",
      "#LLw#PPPPCCCCCCPPPP#wLL#",
      "#LWW#DPPPPYYYYPPPPD#WWL#",
      "#LLw.#DPPPPPPPPPPD#.wLL#",
      ".###..#DPPPYYPPPD#..###.",
      ".....#L#DPPPPPPD#L#.....",
      "....#LW#DPPPPPPD#WL#....",
      "....#LL.#DP##PD#.LL#....",
      ".....##.#DP##PD#.##.....",
      ".......#DPP##PPD#.......",
      "......#DPD#..#DPD#......",
      "......#DDD#..#DDD#......",
      "......#####..#####......",
      "........................",
      "........................"
    ],
    lockedHero: [
      "......############......",
      ".....#ddSSSSSSSSdd#.....",
      "....#dSSGGGGGGGGSSd#....",
      "...#dSSGGg######gGGd#...",
      "...#dSSGg#......#gGd#...",
      "...#dSSGg#..##..#gGd#...",
      "...#dSSGGg##..##gGGd#...",
      "....#dSSGGGGGGGGSSd#....",
      ".....#dSSSGGGGSSSd#.....",
      "...###dSSSSSSSSSSd###...",
      "..#dSSGGGGGGGGGGGGSSd#..",
      "..#dSSGGGGYYYYGGGGSSd#..",
      "..#dSSGGGYWWWWYGGGSSd#..",
      "..#dSSGGGGYYYYGGGGSSd#..",
      "..#dSSGGGGYyYyGGGGSSd#..",
      "...#ddSSGGGGGGGGSSdd#...",
      "....#dSSGGGGGGGGSSd#....",
      ".....#dSSS####SSSd#.....",
      ".....#dSS#....#SSd#.....",
      "....#dSSd#....#dSSd#....",
      "....#dddd#....#dddd#....",
      "....######....######....",
      "........................",
      "........................"
    ],
    goblin: [
      "......############......",
      ".....#CCCCCCCCCCCC#.....",
      "...###gGGGGGllllGG###...",
      ".##llGGGGGGGGGGGGGGll##.",
      "#llGG#RRGGGGGGGGGRR#GGll",
      ".##GG#W#GGGGGGGG#W#GG##.",
      "...#GGGGGGW##WGGGGGG#...",
      "....#gGGGGGGGGGGGGg#....",
      "..##.#cccccccccccc#.##..",
      ".#CC#CcCCCCCCCCCCcC#SS#.",
      "#CCC#CcCCYYYYYYCCcC#SW#.",
      "#CCY#CcCCCCCCCCCCcC#SS#.",
      ".#CC#CccccccccccccC#.#..",
      "..##.#CGGGGGGGGGGC#.....",
      ".....#gGGGG##GGGGg#.....",
      ".....#gGGG#..#GGGg#.....",
      "....#ggGGg#..#gGGgg#....",
      "....#gGGGg#..#gGGGg#....",
      "....#gggg##..##gggg#....",
      "....######....######....",
      "........................",
      "........................",
      "........................",
      "........................"
    ],
    skeleton: [
      "......############......",
      ".....#WWWWWWWWWWWW#.....",
      "....#WWwwwwwwwwwwWW#....",
      "...#WW##cCWWWWcC##WW#...",
      "...#WW#CCCWWWWCCC#WW#...",
      "...#WWw##WWWWWW##wWW#...",
      "....#www#d#WW#d#www#....",
      "#W...##############..###",
      "#W#.#BBDDDDDDDDDDBB#.#b#",
      ".#W##BBdWWWWWWWWdBB##bb#",
      "..#W#BBDDDDWWDDDDBB#bbb#",
      "...##BBdWWWWWWWWdBB#bb#.",
      "....#BBDDDDYYDDDDBB###..",
      ".....#DDDDDDDDDDDD#.....",
      ".....#wWWw####wWWw#.....",
      ".....#wWW#....#WWw#.....",
      "....#wWWw#....#wWWw#....",
      "....#WWWW#....#WWWW#....",
      "....#dddd#....#dddd#....",
      "....######....######....",
      "........................",
      "........................",
      "........................",
      "........................"
    ],
    golem: [
      "....################....",
      "...#kKKKKKKKKKKKKKKk#...",
      "..#kKsSSKKKKKKKKSSsKk#..",
      ".#kKSs#OO#KKKK#OO#sSKk#.",
      ".#kKKK#YY#KKKK#YY#KKKk#.",
      ".#kKKKKKKKKKKKKKKKKKKk#.",
      "##kKK##OOOOOOOOOO##KKk##",
      "#kKsK#OOYYYYYYYYOO#KsKk#",
      "#kKKK#OOYWWWWWWYOO#KKKk#",
      "#kKKK#OOOYYYYYYOOO#KKKk#",
      "#kKKKK#OOORRRROOO#KKKKk#",
      ".#kKKKK##OOOOOO##KKKKk#.",
      ".#kkKKKKKKKKKKKKKKKKkk#.",
      "..##kKKKKKKKKKKKKKKk##..",
      "....#kKKKK####KKKKk#....",
      "....#kKKK#....#KKKk#....",
      "...#kKKKk#....#kKKKk#...",
      "...#kkKKk#....#kKKkk#...",
      "...#kkkkk#....#kkkkk#...",
      "...#######....#######...",
      "........................",
      "........................",
      "........................",
      "........................"
    ],
    darkMage: [
      "........########........",
      ".......#PPPPPPPP#.......",
      "......#PppppppppP#......",
      ".....#PppmmmmmpppP#.....",
      "...##PPPPPPPPPPPPPP##...",
      "..#PPPPPPPPPPPPPPPPPP#..",
      "...#PPDDDDDDDDDDDDPP#...",
      "...#PPD#RRDDDD#RRDPP#...",
      "...#PPD#WYDDDD#WYDPP#...",
      "....#PD#DDDDDDDDDDP#....",
      "..##.#PPPPPPPPPPPP#.##..",
      ".#pp#PPPPmCCCCmPPPP#CC#.",
      "#PPP#PPPmCCWWCCmPPP#CR#.",
      "#PPP#PPPPmCCCCmPPPP#DD#.",
      ".#p#.#PPPPPPPPPPPP#.#D#.",
      "..#..#PPPPPPPPPPPP#..#..",
      ".....#PPPPYYYYPPPP#.....",
      ".....#PPP##PP##PPP#.....",
      "....#PPPD#....#DPPP#....",
      "....#DDDD#....#DDDD#....",
      "....######....######....",
      "........................",
      "........................",
      "........................"
    ],
    bossDragon: [
      ".###................###.",
      "#YYY#.....####.....#YYY#",
      "#yYY##...#dPPd#...##YYy#",
      ".#yYY##.#dPPPPd#.#YYy#..",
      "#P#dPPPPPPPPPPPPPPPPd#P#",
      "#PP#dPP#RYPPPPYR#PPd#PP#",
      "#PPP#dP#WYPPPPYW#Pd#PPP#",
      "#PPPd#PPPPPPPPPPPP#dPPP#",
      "#PP##dPP#OORRRROO#PPd##P",
      "#P#dPPPP#OYWWWWYO#PPPPd#",
      ".#dPPPPPPYYYYYYYYPPPPPd#",
      "..#dPPPPPPYYYYYYPPPPPd#.",
      "..#dPPPPPPPPPPPPPPPPd#..",
      ".#dPPPPPPPYYYYPPPPPPPd#.",
      ".#dPPPPP##YYYY##PPPPPd#.",
      ".#dPPPP#.#PPPP#.#PPPPd#.",
      "..#dPP#..#PPPP#..#PPd#..",
      "..#dPPP#.#dPPd#.#PPPd#..",
      "..#ddPPd##dddd##dPPdd#..",
      "...######......######...",
      "........................",
      "........................",
      "........................",
      "........................"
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
      schemaVersion: 3,
      bestScore: 0,
      totalRuns: 0,
      totalClears: 0,
      lastOutcome: "기록 없음",
      selectedHeroId: "otter",
      clearedHeroes: [],
      achievements: [],
      settings: {
        muted: false,
        reduceMotion: Boolean(prefersReduce)
      },
      runHistory: []
    };
  }

  function isHiddenHeroUnlocked(data) {
    const src = data || persisted;
    const cleared = Array.isArray(src && src.clearedHeroes) ? src.clearedHeroes : [];
    return BASE_HERO_IDS.every((id) => cleared.includes(id));
  }

  function getBaseClearedCount(data) {
    const src = data || persisted;
    const cleared = Array.isArray(src && src.clearedHeroes) ? src.clearedHeroes : [];
    return BASE_HERO_IDS.filter((id) => cleared.includes(id)).length;
  }

  function isValidHeroId(id) {
    return HEROES.some((h) => h.id === id);
  }

  function isValidAchievementId(id) {
    return ACHIEVEMENTS.some((a) => a.id === id);
  }

  function sanitizeHistoryEntry(item, idx) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return null;
    }
    const outcome = item.outcome === "성공" || item.outcome === "실패" ? item.outcome : null;
    const score = Number(item.score);
    const elapsedSec = Number(item.elapsedSec);
    const stageReached = Number(item.stageReached ?? item.waveReached);
    const turns = Number(item.turns);
    const atkMultiplier = Number(item.atkMultiplier);

    if (
      !outcome ||
      !Number.isFinite(score) ||
      score < 0 ||
      !Number.isFinite(elapsedSec) ||
      elapsedSec < 0 ||
      !Number.isInteger(stageReached) ||
      stageReached < 1 ||
      stageReached > STAGES.length ||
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
      stageReached,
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

    const clearedHeroes = Array.isArray(parsed.clearedHeroes)
      ? [...new Set(parsed.clearedHeroes.filter((id) => typeof id === "string" && isValidHeroId(id)))]
      : (parsed.clearedHeroes === undefined ? [] : ((hadCorruption = true), []));

    let selectedHeroId = isValidHeroId(parsed.selectedHeroId)
      ? parsed.selectedHeroId
      : ((hadCorruption = true), defaults.selectedHeroId);
    if (selectedHeroId === "celestialFox" && !isHiddenHeroUnlocked({ clearedHeroes })) {
      hadCorruption = true;
      selectedHeroId = defaults.selectedHeroId;
    }

    const lastOutcome =
      typeof parsed.lastOutcome === "string" && parsed.lastOutcome.trim().length > 0 && parsed.lastOutcome.length <= 40
        ? parsed.lastOutcome.trim()
        : ((hadCorruption = true), defaults.lastOutcome);

    const achievements = Array.isArray(parsed.achievements)
      ? [...new Set(parsed.achievements.filter((id) => typeof id === "string" && isValidAchievementId(id)))]
      : (parsed.achievements === undefined ? [] : ((hadCorruption = true), []));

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
      schemaVersion: 3,
      bestScore,
      totalRuns,
      totalClears,
      lastOutcome,
      selectedHeroId,
      clearedHeroes,
      achievements,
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
      message: "최고 점수·영웅 정복·업적·설정이 정상 유지되고 있습니다."
    };
  }

  /* =========================================================================
   * 5. 절차적 Web Audio 효과음 합성기 (T02-C26, C27)
   * ========================================================================= */
  const SoundEngine = (() => {
    let ctx = null;
    let masterGain = null;
    let muted = false;
    const activeNodes = new Set();

    function ensureContext() {
      if (muted) return false;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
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
        } catch (_e) {}
      });
      activeNodes.clear();
    }

    function setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (masterGain && ctx) {
        masterGain.gain.setValueAtTime(muted ? 0 : 0.16, ctx.currentTime);
      }
      if (muted) stopAllActive();
    }

    function playSweep(startFreq, endFreq, offsetSec, durationSec, type = "square", peak = 0.65) {
      if (muted || !ensureContext() || !ctx || !masterGain) return;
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
      if (muted || !ensureContext() || !ctx || !masterGain) return;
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

    function triggerEventSound(eventType, pitchMult = 1) {
      if (muted) return;
      const pm = Math.max(0.6, Math.min(1.6, pitchMult || 1));
      switch (eventType) {
        case "step":
          playSweep(240 * pm, 340 * pm, 0, 0.045, "triangle", 0.34);
          break;
        case "dash":
          playSweep(320 * pm, 760 * pm, 0, 0.08, "triangle", 0.5);
          playNoiseHit(0.01, 0.06, 2200, 0.32);
          break;
        case "dodge":
          playSweep(520, 880, 0, 0.07, "sine", 0.45);
          break;
        case "slash":
          playSweep(640 * pm, 170 * pm, 0, 0.09, "sawtooth", 0.55);
          playNoiseHit(0, 0.07, 1600, 0.48);
          break;
        case "skill":
          playSweep(360 * pm, 820 * pm, 0, 0.07, "square", 0.5);
          playSweep(680 * pm, 220 * pm, 0.06, 0.1, "sawtooth", 0.55);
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
        case "relic":
          playSweep(440, 660, 0, 0.08, "triangle", 0.55);
          playSweep(660, 990, 0.07, 0.12, "triangle", 0.6);
          break;
        case "ultimate":
          playSweep(240 * pm, 580 * pm, 0, 0.18, "triangle", 0.56);
          playSweep(440 * pm, 880 * pm, 0.18, 0.28, "square", 0.6);
          playSweep(660 * pm, 1320 * pm, 0.48, 0.38, "triangle", 0.62);
          playSweep(1100 * pm, 190 * pm, 0.96, 0.32, "sawtooth", 0.72);
          playNoiseHit(0.95, 0.26, 900, 0.65);
          break;
        case "comboArt":
          playSweep(440, 880, 0, 0.08, "square", 0.6);
          playSweep(660, 1175, 0.06, 0.1, "triangle", 0.65);
          playSweep(880, 210, 0.14, 0.16, "sawtooth", 0.7);
          playNoiseHit(0.13, 0.14, 1100, 0.62);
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

    return { setMuted, triggerEventSound, isMuted: () => muted };
  })();

  /* =========================================================================
   * 6. 런타임 상태 구조 (5×12 2D 보드 · 다중 적 · 유물 · 특수 타일)
   * ========================================================================= */
  const bootLoad = loadPersistedData();
  let persisted = bootLoad.data;
  let storageStatus = { code: bootLoad.status, message: bootLoad.message };
  SoundEngine.setMuted(persisted.settings.muted);

  function getSelectedHero() {
    return HEROES.find((h) => h.id === persisted.selectedHeroId) || HEROES[0];
  }

  let nextEnemyUid = 1;

  function getEnemyPatternObj(enemy) {
    const tpl = ENEMY_TEMPLATES[enemy.id];
    if (enemy.stunned) {
      return { type: "stunned", label: "기절!", shape: "none", range: 0, baseDmg: 0 };
    }
    const list = enemy.phase2 && tpl.phase2Patterns ? tpl.phase2Patterns : tpl.patterns;
    return list[enemy.patternIndex % list.length];
  }

  function computeEnemyDangerCells(enemy, heroR, heroC) {
    if (!enemy || enemy.hp <= 0 || enemy.stunned) return [];
    const pat = getEnemyPatternObj(enemy);
    if (!pat || pat.shape === "none") return [];

    const cells = [];
    const addCell = (r, c) => {
      if (r >= 0 && r < GAME_CONFIG.gridRows && c >= 0 && c < GAME_CONFIG.gridCols) {
        if (!cells.some((x) => x.r === r && x.c === c)) {
          cells.push({ r, c });
        }
      }
    };

    if (pat.shape === "aura") {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          addCell(enemy.r + dr, enemy.c + dc);
        }
      }
      return cells;
    }

    if (pat.shape === "crossTarget") {
      addCell(heroR, heroC);
      if (enemy.phase2 || enemy.id === "darkMage") {
        addCell(heroR - 1, heroC);
        addCell(heroR + 1, heroC);
        addCell(heroR, heroC - 1);
        addCell(heroR, heroC + 1);
      } else {
        addCell(heroR, heroC - 1);
        addCell(heroR, heroC + 1);
      }
      return cells.filter((pt) => !(pt.r === enemy.r && pt.c === enemy.c));
    }

    // 직선 공격: 영웅이 같은 행 또는 열에 가까우면 해당 주축 방향으로 사거리만큼 공격
    const drDiff = heroR - enemy.r;
    const dcDiff = heroC - enemy.c;
    let stepR = 0;
    let stepC = 0;
    if (Math.abs(dcDiff) >= Math.abs(drDiff)) {
      stepC = dcDiff >= 0 ? 1 : -1;
    } else {
      stepR = drDiff >= 0 ? 1 : -1;
    }

    const range = Math.max(1, pat.range || 1);
    for (let s = 1; s <= range; s += 1) {
      addCell(enemy.r + stepR * s, enemy.c + stepC * s);
    }
    return cells;
  }

  function spawnStageEnemies(stage, heroR, heroC) {
    return stage.spawns.map((sp) => {
      const tpl = ENEMY_TEMPLATES[sp.id];
      const enemy = {
        uid: nextEnemyUid++,
        id: tpl.id,
        name: tpl.name,
        isBoss: Boolean(tpl.isBoss),
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        r: sp.r,
        c: sp.c,
        facing: heroC >= sp.c ? 1 : -1,
        patternIndex: 0,
        stunned: false,
        phase2: false,
        dangerCells: []
      };
      enemy.dangerCells = computeEnemyDangerCells(enemy, heroR, heroC);
      return enemy;
    });
  }

  const COMBO_ARTS = [
    {
      id: "mirageCyclone",
      name: "질풍 선풍격",
      recipeText: "→ ← X",
      len: 3,
      endAction: "skill",
      color: "#2dd4bf",
      accent: "#38bdf8",
      dmgMult: 1.32,
      knockSteps: 2,
      scoreBonus: 110,
      match(buf) {
        if (buf.length < 3) return false;
        const a = buf[buf.length - 3];
        const b = buf[buf.length - 2];
        const c = buf[buf.length - 1];
        return c === "skill" && ((a === "moveRight" && b === "moveLeft") || (a === "moveLeft" && b === "moveRight"));
      }
    },
    {
      id: "skybreakerDrop",
      name: "천추 낙뢰진",
      recipeText: "↑ ↓ Z",
      len: 3,
      endAction: "attack",
      color: "#facc15",
      accent: "#fde047",
      dmgMult: 1.35,
      knockSteps: 0,
      scoreBonus: 105,
      match(buf) {
        if (buf.length < 3) return false;
        return buf[buf.length - 3] === "moveUp" && buf[buf.length - 2] === "moveDown" && buf[buf.length - 1] === "attack";
      }
    },
    {
      id: "crimsonDragon",
      name: "홍련 승룡포",
      recipeText: "↓ → X",
      len: 3,
      endAction: "skill",
      color: "#fb923c",
      accent: "#f43f5e",
      dmgMult: 1.35,
      knockSteps: 1,
      scoreBonus: 115,
      match(buf) {
        if (buf.length < 3) return false;
        const a = buf[buf.length - 3];
        const b = buf[buf.length - 2];
        const c = buf[buf.length - 1];
        return a === "moveDown" && (b === "moveRight" || b === "moveLeft") && c === "skill";
      }
    },
    {
      id: "twinFlash",
      name: "연환 섬광참",
      recipeText: "Z → X",
      len: 2,
      endAction: "skill",
      color: "#38bdf8",
      accent: "#facc15",
      dmgMult: 1.28,
      knockSteps: 1,
      scoreBonus: 85,
      match(buf) {
        if (buf.length < 2) return false;
        return buf[buf.length - 2] === "attack" && buf[buf.length - 1] === "skill";
      }
    },
    {
      id: "aegisBreaker",
      name: "금강 파쇄격",
      recipeText: "C → Z",
      len: 2,
      endAction: "attack",
      color: "#34d399",
      accent: "#facc15",
      dmgMult: 1.32,
      knockSteps: 1,
      scoreBonus: 90,
      match(buf) {
        if (buf.length < 2) return false;
        return buf[buf.length - 2] === "guard" && buf[buf.length - 1] === "attack";
      }
    }
  ];

  function detectComboArt(buf) {
    if (!Array.isArray(buf) || buf.length < 2) return null;
    for (let i = 0; i < COMBO_ARTS.length; i += 1) {
      if (COMBO_ARTS[i].match(buf)) return COMBO_ARTS[i];
    }
    return null;
  }

  function getPrimedComboInfo(buf, currentMp) {
    if (!Array.isArray(buf) || buf.length === 0) {
      return { primed: false, partialText: null };
    }
    const last = buf[buf.length - 1];
    const prev = buf.length >= 2 ? buf[buf.length - 2] : null;
    if ((prev === "moveRight" && last === "moveLeft") || (prev === "moveLeft" && last === "moveRight")) {
      const c = COMBO_ARTS[0];
      return currentMp >= 1
        ? { primed: true, nextAction: "skill", nextKey: "X", combo: c }
        : { primed: false, partialText: "질풍 선풍격: MP 1 이상 필요" };
    }
    if (prev === "moveUp" && last === "moveDown") {
      return { primed: true, nextAction: "attack", nextKey: "Z", combo: COMBO_ARTS[1] };
    }
    if (prev === "moveDown" && (last === "moveRight" || last === "moveLeft")) {
      const c = COMBO_ARTS[2];
      return currentMp >= 1
        ? { primed: true, nextAction: "skill", nextKey: "X", combo: c }
        : { primed: false, partialText: "홍련 승룡포: MP 1 이상 필요" };
    }
    if (last === "attack") {
      const c = COMBO_ARTS[3];
      return currentMp >= 1
        ? { primed: true, nextAction: "skill", nextKey: "X", combo: c }
        : { primed: false, partialText: "연환 섬광참: MP 1 이상 필요" };
    }
    if (last === "guard") {
      return { primed: true, nextAction: "attack", nextKey: "Z", combo: COMBO_ARTS[4] };
    }
    if (last === "moveUp") return { primed: false, partialText: "커맨드 진행: ↑ → (↓ + Z: 천추 낙뢰진)" };
    if (last === "moveDown") return { primed: false, partialText: "커맨드 진행: ↓ → (→ + X: 홍련 승룡포)" };
    if (last === "moveRight") return { primed: false, partialText: "커맨드 진행: → → (← + X: 질풍 선풍격)" };
    if (last === "moveLeft") return { primed: false, partialText: "커맨드 진행: ← → (→ + X: 질풍 선풍격)" };
    return { primed: false, partialText: null };
  }

  function createFreshMatchState(phase = "READY") {
    const hero = getSelectedHero();
    const firstStage = STAGES[0];
    const heroR = 2;
    const heroC = 1;
    const enemies = spawnStageEnemies(firstStage, heroR, heroC);

    return {
      phase, // READY | PLAYING | REWARD | PAUSED | VICTORY | DEFEAT
      pausedReturnPhase: "PLAYING",
      stageIndex: 0,
      turn: phase === "PLAYING" ? 1 : 0,
      actionCount: 0,
      dodgeCount: 0,
      score: 0,
      elapsedMs: 0,
      turnRemainingMs: GAME_CONFIG.turnTimeLimitMs,
      heroId: hero.id,
      heroHp: hero.maxHp,
      heroMaxHp: hero.maxHp,
      heroMp: GAME_CONFIG.startingMp,
      heroR,
      heroC,
      heroFacing: 1,
      backstabReady: false,
      comboCount: 0,
      comboArtCount: 0,
      commandBuffer: [],
      tidalShield: 0,
      dragonFuryForced: false,
      markedEnemyUid: null,
      foxResonance: 0,
      crystalBuffReady: false,
      stageTurnCounter: 0,
      tacticalCrystal: firstStage.crystalCell ? { r: firstStage.crystalCell.r, c: firstStage.crystalCell.c, active: true } : null,
      justUnlockedHidden: false,
      relics: [],
      rewardChoices: [],
      enemies,
      specialTiles: firstStage.specialTiles.map((t) => ({ ...t })),
      lastLog:
        phase === "PLAYING"
          ? `Stage 1 [${firstStage.name}] 시작! ↑↓←→ 이동으로 위험 타일을 피하고 Z/X/C/V로 격파하세요.`
          : "영웅을 고르고 [전투 시작]을 누르거나 ↑↓←→ / Z·X·C·V 키로 즉시 출격하세요.",
      endReason: "",
      windowFocused: true
    };
  }

  let match = createFreshMatchState("READY");

  function hasRelic(relicId) {
    return match.relics.some((r) => r.id === relicId);
  }

  function getAliveEnemies() {
    return match.enemies.filter((e) => e.hp > 0);
  }

  function getAllDangerSet() {
    const set = new Set();
    getAliveEnemies().forEach((e) => {
      e.dangerCells.forEach((pt) => set.add(cellKey(pt.r, pt.c)));
    });
    return set;
  }

  function getSpecialTileAt(r, c) {
    return match.specialTiles.find((t) => t.r === r && t.c === c) || null;
  }

  /* =========================================================================
   * 7. 2D 다중 적 애니메이션 & VFX 엔진 (T02-C12, C15, C16, C27)
   * ========================================================================= */
  function createUnitAnimState(pose = "idle", dir = 1) {
    return { pose, elapsedMs: 0, durationMs: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, dir, jumpHeight: 0 };
  }

  const visual = {
    animClockMs: 0,
    heroVisualPos: getCellCenter(2, 1),
    displayHeroHp: HEROES[0].maxHp,
    lagHeroHp: HEROES[0].maxHp,
    heroAnim: createUnitAnimState("idle", 1),
    heroHitFlashMs: 0,
    heroGuardMs: 0,
    enemyVisuals: new Map(), // uid -> { x, y, displayHp, lagHp, maxHp, id, name, r, c, facing, hitFlashMs, anim, deadHold }
    screenFlashMs: 0,
    shakeMs: 0,
    shakeAmp: 0,
    turnPhaseState: "PLAYER_WAIT", // PLAYER_WAIT | PLAYER_ACT | ULT_CUTIN | ENEMY_ACT
    activeEnemyUid: null,
    hoverCell: null,
    screenMode: "normal", // normal | cockpit | wide | theater
    cockpitDrawerOpen: false,
    activeClip: null,
    turnQueue: [],
    ultCutin: null,
    ultFieldEffects: [],
    comboEffects: [],
    comboBanner: null,
    turnBanner: null,
    stageBanner: null,
    scheduledEvents: [],
    slashArcs: [],
    projectiles: [],
    breathBeams: [],
    meteors: [],
    afterimages: [],
    shockwaves: [],
    particles: [],
    floatingTexts: []
  };

  function syncEnemyVisualMap(clearOld = false) {
    if (clearOld) {
      visual.enemyVisuals.clear();
    }
    const aliveIds = new Set();
    match.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      aliveIds.add(e.uid);
      const pos = getCellCenter(e.r, e.c);
      if (!visual.enemyVisuals.has(e.uid)) {
        visual.enemyVisuals.set(e.uid, {
          uid: e.uid,
          id: e.id,
          name: e.name,
          x: pos.x,
          y: pos.y,
          displayHp: e.hp,
          lagHp: e.hp,
          maxHp: e.maxHp,
          r: e.r,
          c: e.c,
          facing: e.facing,
          isBoss: Boolean(e.isBoss),
          phase2: Boolean(e.phase2),
          stunned: Boolean(e.stunned),
          hitFlashMs: 0,
          dyingMs: 0,
          maxDyingMs: 360,
          visible: true,
          anim: createUnitAnimState("idle", e.facing),
          deadHold: false
        });
      } else {
        const ev = visual.enemyVisuals.get(e.uid);
        ev.x = pos.x;
        ev.y = pos.y;
        ev.displayHp = e.hp;
        ev.lagHp = e.hp;
        ev.maxHp = e.maxHp;
        ev.r = e.r;
        ev.c = e.c;
        ev.facing = e.facing;
        ev.isBoss = Boolean(e.isBoss);
        ev.phase2 = Boolean(e.phase2);
        ev.stunned = Boolean(e.stunned);
        ev.dyingMs = 0;
        ev.visible = true;
        ev.anim = createUnitAnimState("idle", e.facing);
        ev.deadHold = false;
      }
    });
    for (const [uid, ev] of visual.enemyVisuals.entries()) {
      if (!aliveIds.has(uid) && (!ev || ev.dyingMs <= 0)) {
        visual.enemyVisuals.delete(uid);
      }
    }
  }

  let recordingClip = null;

  function flushVisualTimeline() {
    recordingClip = null;
    visual.activeClip = null;
    visual.turnQueue.length = 0;
    visual.scheduledEvents.length = 0;
    visual.ultCutin = null;
    visual.ultFieldEffects.length = 0;
    visual.comboEffects.length = 0;
    visual.comboBanner = null;
    visual.turnBanner = null;
    visual.stageBanner = null;
    visual.activeEnemyUid = null;
    visual.turnPhaseState = "PLAYER_WAIT";
    const hp = getCellCenter(match.heroR, match.heroC);
    visual.heroVisualPos = { x: hp.x, y: hp.y };
    visual.displayHeroHp = match.heroHp;
    visual.lagHeroHp = match.heroHp;
    visual.heroAnim = createUnitAnimState("idle", match.heroFacing);
    syncEnemyVisualMap(true);
  }

  function clearVisualEffectsImmediately() {
    flushVisualTimeline();
    visual.stageBanner = null;
    visual.comboEffects.length = 0;
    visual.comboBanner = null;
    visual.heroHitFlashMs = 0;
    visual.heroGuardMs = 0;
    visual.screenFlashMs = 0;
    visual.shakeMs = 0;
    visual.shakeAmp = 0;
    visual.slashArcs.length = 0;
    visual.projectiles.length = 0;
    visual.breathBeams.length = 0;
    visual.meteors.length = 0;
    visual.afterimages.length = 0;
    visual.shockwaves.length = 0;
    visual.particles.length = 0;
    visual.floatingTexts.length = 0;
  }

  function applyEnemyHitVisual(uid, hpAfter, hitFlashMs = 160) {
    const ev = visual.enemyVisuals.get(uid);
    if (!ev) return;
    ev.displayHp = Math.max(0, hpAfter);
    ev.hitFlashMs = Math.max(ev.hitFlashMs, hitFlashMs);
    if (hpAfter <= 0 && ev.dyingMs <= 0 && ev.visible !== false) {
      ev.dyingMs = 360;
      ev.maxDyingMs = 360;
      ev.stunned = false;
      spawnShockwave(ev.x, ev.y, "#facc15", 38);
      spawnSparks(ev.x, ev.y, -ev.facing, 14, "#fde047", 1.15);
    }
  }

  function scheduleVisual(delayMs, fn) {
    if (persisted.settings.reduceMotion) return;
    const clampedDelay = Math.max(0, delayMs);
    if (recordingClip) {
      recordingClip.events.push({ delayMs: clampedDelay, fn, fired: false });
      recordingClip.durationMs = Math.max(recordingClip.durationMs, clampedDelay + 170);
      return;
    }
    if (clampedDelay <= 0) {
      fn();
      return;
    }
    if (visual.scheduledEvents.length >= 48) {
      visual.scheduledEvents.shift();
    }
    visual.scheduledEvents.push({ delayMs: clampedDelay, fn });
  }

  function startVisualClip(clip) {
    if (!clip) return;
    clip.events.sort((a, b) => a.delayMs - b.delayMs);
    clip.elapsedMs = 0;
    visual.activeClip = clip;
    for (let i = 0; i < clip.events.length; i += 1) {
      const ev = clip.events[i];
      if (!ev.fired && ev.delayMs <= 0) {
        ev.fired = true;
        ev.fn();
      }
    }
  }

  function commitVisualClip(clip) {
    if (!clip || persisted.settings.reduceMotion) return;
    if (!clip.events.length && !clip.onComplete) return;
    if (!visual.activeClip) {
      startVisualClip(clip);
    } else {
      if (visual.turnQueue.length >= 16) {
        const dropIdx = visual.turnQueue.findIndex((c) => !c.isUlt && !c.isStageClear);
        if (dropIdx >= 0) visual.turnQueue.splice(dropIdx, 1);
      }
      visual.turnQueue.push(clip);
    }
  }

  function setHeroPose(pose, durationMs, opts = {}) {
    if (persisted.settings.reduceMotion) return;
    const cur = getCellCenter(match.heroR, match.heroC);
    visual.heroAnim = {
      pose,
      elapsedMs: 0,
      durationMs,
      fromX: opts.fromX ?? visual.heroVisualPos.x,
      fromY: opts.fromY ?? visual.heroVisualPos.y,
      toX: opts.toX ?? cur.x,
      toY: opts.toY ?? cur.y,
      dir: opts.dir ?? match.heroFacing,
      jumpHeight: opts.jumpHeight ?? 0
    };
  }

  function setEnemyPose(uid, pose, durationMs, opts = {}) {
    if (persisted.settings.reduceMotion) return;
    const ev = visual.enemyVisuals.get(uid);
    if (!ev) return;
    ev.anim = {
      pose,
      elapsedMs: 0,
      durationMs,
      fromX: opts.fromX ?? ev.x,
      fromY: opts.fromY ?? ev.y,
      toX: opts.toX ?? ev.x,
      toY: opts.toY ?? ev.y,
      dir: opts.dir ?? ev.facing,
      jumpHeight: opts.jumpHeight ?? 0
    };
  }

  function pushBounded(arr, limit, item) {
    if (arr.length >= limit) arr.shift();
    arr.push(item);
  }

  function spawnFloatingText(text, x, y, color, big = false) {
    if (persisted.settings.reduceMotion || !text) return;
    pushBounded(visual.floatingTexts, GAME_CONFIG.maxFloatingTexts, {
      text,
      x,
      y,
      color,
      big,
      lifeMs: big ? 900 : 720,
      maxLifeMs: big ? 900 : 720
    });
  }

  function spawnSparks(x, y, dir, count, color, speedScale = 1) {
    if (persisted.settings.reduceMotion) return;
    for (let i = 0; i < count; i += 1) {
      const spread = (i / Math.max(1, count) - 0.5) * Math.PI * 1.1;
      const baseAngle = dir >= 0 ? spread : Math.PI + spread;
      const spd = (80 + (i % 4) * 35) * speedScale;
      pushBounded(visual.particles, GAME_CONFIG.maxParticles, {
        x,
        y,
        vx: Math.cos(baseAngle) * spd,
        vy: Math.sin(baseAngle) * spd - 30,
        size: i % 3 === 0 ? 5 : 3.5,
        color,
        lifeMs: 360 + (i % 3) * 50,
        maxLifeMs: 460
      });
    }
  }

  function spawnSlashArc(x, y, dir, color, radius = 32) {
    if (persisted.settings.reduceMotion) return;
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

  function spawnShockwave(x, y, color, maxRadius = 40) {
    if (persisted.settings.reduceMotion) return;
    pushBounded(visual.shockwaves, GAME_CONFIG.maxShockwaves, {
      x,
      y,
      color,
      maxRadius,
      lifeMs: 260,
      maxLifeMs: 260
    });
  }

  function spawnProjectile(fromX, fromY, toX, toY, color, size = 11) {
    if (persisted.settings.reduceMotion) return;
    pushBounded(visual.projectiles, GAME_CONFIG.maxProjectiles, {
      fromX,
      fromY,
      toX,
      toY,
      color,
      size,
      lifeMs: 190,
      maxLifeMs: 190
    });
  }

  function spawnBreathBeam(fromX, fromY, toX, toY, color) {
    if (persisted.settings.reduceMotion) return;
    pushBounded(visual.breathBeams, 8, {
      fromX,
      fromY,
      toX,
      toY,
      color,
      lifeMs: 260,
      maxLifeMs: 260
    });
  }

  function spawnMeteor(targetX, targetY, color = "#f43f5e") {
    if (persisted.settings.reduceMotion) return;
    pushBounded(visual.meteors, 12, {
      targetX,
      startY: Math.max(12, targetY - 120),
      endY: targetY,
      color,
      lifeMs: 240,
      maxLifeMs: 240
    });
  }

  function spawnAfterimage(spriteId, x, y, facing) {
    if (persisted.settings.reduceMotion) return;
    pushBounded(visual.afterimages, GAME_CONFIG.maxAfterimages, {
      spriteId,
      x,
      y,
      facing,
      lifeMs: 250,
      maxLifeMs: 250
    });
  }

  /* =========================================================================
   * 8. DOM 참조 및 초기 렌더링
   * ========================================================================= */
  const dom = {
    headerMascot: document.getElementById("header-mascot"),
    difficultyChip: document.getElementById("difficulty-chip"),
    btnCockpitMode: document.getElementById("btn-cockpit-mode"),
    btnCockpitRules: document.getElementById("btn-cockpit-rules"),
    btnDeckCockpit: document.getElementById("btn-deck-cockpit"),
    btnScreenMode: document.getElementById("btn-screen-mode"),
    btnPause: document.getElementById("btn-pause"),
    btnMute: document.getElementById("btn-mute"),
    btnMotion: document.getElementById("btn-motion"),
    btnRestartTop: document.getElementById("btn-restart-top"),
    stateBadge: document.getElementById("state-badge"),
    phaseStepPlayer: document.getElementById("phase-step-player"),
    phaseStepEnemy: document.getElementById("phase-step-enemy"),
    hudCommandChain: document.getElementById("hud-command-chain"),
    hudCombo: document.getElementById("hud-combo"),
    hudRelicChips: document.getElementById("hud-relic-chips"),
    hudWave: document.getElementById("hud-wave"),
    hudEnemies: document.getElementById("hud-enemies"),
    hudRelics: document.getElementById("hud-relics"),
    hudTurn: document.getElementById("hud-turn"),
    hudActions: document.getElementById("hud-actions"),
    hudScore: document.getElementById("hud-score"),
    hudTurnTimer: document.getElementById("hud-turn-timer"),
    turnTimerFill: document.getElementById("turn-timer-fill"),
    hudElapsed: document.getElementById("hud-elapsed"),
    battleCanvas: document.getElementById("battle-canvas"),
    stageOverlay: document.getElementById("stage-overlay"),
    overlayCard: document.getElementById("overlay-card"),
    overlayKicker: document.getElementById("overlay-kicker"),
    overlayTitle: document.getElementById("overlay-title"),
    overlayDesc: document.getElementById("overlay-desc"),
    relicChoices: document.getElementById("relic-choices"),
    overlayActions: document.getElementById("overlay-actions"),
    btnOverlayPrimary: document.getElementById("btn-overlay-primary"),
    battleLogText: document.getElementById("battle-log-text"),
    selectedHeroSummary: document.getElementById("selected-hero-summary"),
    heroRoster: document.getElementById("hero-roster"),
    mpIndicator: document.getElementById("mp-indicator"),
    cmdUp: document.getElementById("cmd-up"),
    cmdDown: document.getElementById("cmd-down"),
    cmdLeft: document.getElementById("cmd-left"),
    cmdRight: document.getElementById("cmd-right"),
    cmdAttack: document.getElementById("cmd-attack"),
    cmdAttackName: document.getElementById("cmd-attack-name"),
    cmdAttackDesc: document.getElementById("cmd-attack-desc"),
    cmdSkill: document.getElementById("cmd-skill"),
    cmdSkillName: document.getElementById("cmd-skill-name"),
    cmdSkillBadge: document.getElementById("cmd-skill-badge"),
    cmdSkillDesc: document.getElementById("cmd-skill-desc"),
    cmdGuard: document.getElementById("cmd-guard"),
    cmdGuardName: document.getElementById("cmd-guard-name"),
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
    achievementStrip: document.getElementById("achievement-strip"),
    btnToggleHistory: document.getElementById("btn-toggle-history"),
    btnResetStorage: document.getElementById("btn-reset-storage"),
    historyDrawer: document.getElementById("history-drawer"),
    btnCloseHistory: document.getElementById("btn-close-history"),
    historyTbody: document.getElementById("history-tbody")
  };

  const battleCtx = dom.battleCanvas.getContext("2d");
  dom.battleCanvas.width = BOARD_GEOM.canvasW * CANVAS_HD_SCALE;
  dom.battleCanvas.height = BOARD_GEOM.canvasH * CANVAS_HD_SCALE;

  const SPRITE_CACHE = new Map();

  function getBakedSpriteCanvas(spriteId, flipX, flashWhite, strideDir) {
    const cacheKey = `${spriteId}|${flipX ? 1 : 0}|${flashWhite ? 1 : 0}|${strideDir}`;
    if (SPRITE_CACHE.has(cacheKey)) {
      return SPRITE_CACHE.get(cacheKey);
    }

    const grid = PIXEL_GRIDS[spriteId];
    const palette = PIXEL_PALETTES[spriteId];
    if (!grid || !palette) return null;

    const TEXEL = 4;
    const rows = grid.length;
    const cols = grid[0] ? grid[0].length : 24;
    const offscreen = document.createElement("canvas");
    offscreen.width = cols * TEXEL;
    offscreen.height = rows * TEXEL;
    const octx = offscreen.getContext("2d");
    const strideTexel = strideDir * 2;

    for (let r = 0; r < rows; r += 1) {
      const row = grid[r];
      const prevRow = r > 0 ? grid[r - 1] : null;
      for (let c = 0; c < row.length; c += 1) {
        const key = row[c];
        if (key === ".") continue;
        const color = flashWhite ? "#ffffff" : palette[key];
        if (!color) continue;
        const drawCol = flipX ? row.length - 1 - c : c;
        let ox = 0;
        let oy = 0;
        if (strideDir !== 0 && r >= 18) {
          const isLeftHalf = drawCol < cols / 2;
          ox = isLeftHalf ? strideTexel : -strideTexel;
          if (r >= 20) {
            oy = isLeftHalf ? (strideDir > 0 ? -2 : 0) : strideDir > 0 ? 0 : -2;
          }
        }
        const px = drawCol * TEXEL + ox;
        const py = r * TEXEL + oy;
        octx.fillStyle = color;
        octx.fillRect(px, py, TEXEL, TEXEL);

        // 비외곽선 상단 픽셀에 1-texel 상부광 베벨을 입혀 HD-2D 입체감 강화
        if (!flashWhite && key !== "#") {
          const topKey = prevRow ? prevRow[c] : ".";
          if (topKey === "#" || topKey === ".") {
            octx.fillStyle = "rgba(255, 255, 255, 0.14)";
            octx.fillRect(px, py, TEXEL, 1);
          }
        }
      }
    }

    SPRITE_CACHE.set(cacheKey, offscreen);
    return offscreen;
  }

  function drawPixelSpriteWithStride(ctx, spriteId, originX, originY, pixelSize, flipX, flashWhite, stridePx) {
    const strideDir = stridePx > 0 ? 1 : stridePx < 0 ? -1 : 0;
    const baked = getBakedSpriteCanvas(spriteId, flipX, flashWhite, strideDir);
    if (!baked) return;
    const drawW = 16 * pixelSize;
    const drawH = 16 * pixelSize;
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(baked, Math.round(originX), Math.round(originY), Math.round(drawW), Math.round(drawH));
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  function drawPixelSprite(ctx, spriteId, originX, originY, pixelSize, flipX = false, flashWhite = false) {
    drawPixelSpriteWithStride(ctx, spriteId, originX, originY, pixelSize, flipX, flashWhite, 0);
  }

  function renderHeaderMascot() {
    dom.headerMascot.width = 44 * CANVAS_HD_SCALE;
    dom.headerMascot.height = 44 * CANVAS_HD_SCALE;
    const ctx = dom.headerMascot.getContext("2d");
    ctx.setTransform(CANVAS_HD_SCALE, 0, 0, CANVAS_HD_SCALE, 0, 0);
    ctx.clearRect(0, 0, 44, 44);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 44);
    bgGrad.addColorStop(0, "#eff6ff");
    bgGrad.addColorStop(1, "#dbeafe");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 44, 44);
    drawPixelSprite(ctx, getSelectedHero().id, 6, 6, 2, false);
  }

  function buildHeroRosterCards() {
    dom.heroRoster.innerHTML = "";
    const hiddenUnlocked = isHiddenHeroUnlocked();
    const baseClearCount = getBaseClearedCount();

    HEROES.forEach((hero) => {
      const locked = Boolean(hero.hidden && !hiddenUnlocked);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "hero-card";
      if (locked) card.classList.add("is-hidden-locked");
      else if (hero.hidden) card.classList.add("is-hidden-unlocked");
      card.setAttribute("role", "radio");
      card.setAttribute("aria-checked", !locked && hero.id === persisted.selectedHeroId ? "true" : "false");
      card.setAttribute("aria-disabled", locked ? "true" : "false");
      card.dataset.heroId = hero.id;

      const portrait = document.createElement("canvas");
      portrait.className = "hero-portrait";
      portrait.width = 34 * CANVAS_HD_SCALE;
      portrait.height = 34 * CANVAS_HD_SCALE;
      portrait.setAttribute("aria-hidden", "true");
      const pCtx = portrait.getContext("2d");
      pCtx.setTransform(CANVAS_HD_SCALE, 0, 0, CANVAS_HD_SCALE, 0, 0);
      const pGrad = pCtx.createLinearGradient(0, 0, 0, 34);
      pGrad.addColorStop(0, locked ? "#faf5ff" : "#f8fafc");
      pGrad.addColorStop(1, locked ? "#e9d5ff" : "#e2e8f0");
      pCtx.fillStyle = pGrad;
      pCtx.fillRect(0, 0, 34, 34);
      drawPixelSprite(pCtx, locked ? "lockedHero" : hero.id, 1, 1, 2, false);

      const meta = document.createElement("span");
      meta.className = "hero-meta";

      const nameRow = document.createElement("span");
      nameRow.className = "hero-name-row";

      const nameEl = document.createElement("strong");
      nameEl.className = "hero-name";
      nameEl.textContent = locked ? "히든 · ???" : hero.name;
      nameRow.appendChild(nameEl);

      if (locked) {
        const lockTag = document.createElement("span");
        lockTag.className = "lock-badge";
        lockTag.textContent = "🔒 미해금";
        nameRow.appendChild(lockTag);
      } else if (persisted.clearedHeroes.includes(hero.id)) {
        const clearTag = document.createElement("span");
        clearTag.className = "clear-badge";
        clearTag.textContent = "★ 정복";
        nameRow.appendChild(clearTag);
      } else if (hero.hidden) {
        const hiddenTag = document.createElement("span");
        hiddenTag.className = "hidden-badge";
        hiddenTag.textContent = "✦ 히든";
        nameRow.appendChild(hiddenTag);
      }

      const roleEl = document.createElement("span");
      roleEl.className = "hero-role";
      roleEl.textContent = locked
        ? `해금: 4영웅 정복 (${baseClearCount}/4)`
        : `${hero.originTag}·${hero.category} · HP ${hero.maxHp}`;

      const traitEl = document.createElement("span");
      traitEl.className = "hero-trait";
      traitEl.textContent = locked ? "기본 4종 모두 승리 시 해금" : hero.traitText;

      meta.appendChild(nameRow);
      meta.appendChild(roleEl);
      meta.appendChild(traitEl);

      card.appendChild(portrait);
      card.appendChild(meta);
      card.addEventListener("click", () => selectHero(hero.id));
      dom.heroRoster.appendChild(card);
    });
  }

  function selectHero(heroId) {
    if (!isValidHeroId(heroId)) return;
    const targetHero = HEROES.find((h) => h.id === heroId);
    if (targetHero && targetHero.hidden && !isHiddenHeroUnlocked()) {
      const doneCount = getBaseClearedCount();
      match.lastLog = `히든 영웅 [성각 여우 루미나]는 기본 4영웅 모두 승리 시 해금됩니다! (현재 ${doneCount}/4 영웅 정복)`;
      syncAllUI();
      return;
    }

    persisted.selectedHeroId = heroId;
    savePersistedData(persisted);
    renderHeaderMascot();

    if (match.phase === "READY") {
      match = createFreshMatchState("READY");
      clearVisualEffectsImmediately();
      match.lastLog = `[${getSelectedHero().name}] 선택 완료! ↑↓←→ 이동 또는 Z/X/C/V로 바로 출격하세요.`;
    } else {
      match.lastLog = `다음 새 판부터 [${getSelectedHero().name}] 영웅으로 출전합니다. (즉시 적용: R)`;
    }
    syncAllUI();
  }

  /* =========================================================================
   * 9. 2D 5×12 턴제 전투 엔진 · 유물 3택 1 · 다중 적 · 충돌 · 보스 2페이즈
   * ========================================================================= */
  function getCurrentStage() {
    return STAGES[match.stageIndex] || STAGES[0];
  }

  function getScaledPatternDmg(pattern) {
    if (!pattern || !pattern.baseDmg) return 0;
    return Math.round(pattern.baseDmg * GAME_CONFIG.enemyAtkMultiplier);
  }

  function getEnemyAt(r, c, excludeUid = null) {
    return match.enemies.find((e) => e.hp > 0 && e.uid !== excludeUid && e.r === r && e.c === c) || null;
  }

  function findPrimaryTarget(preferLine = false) {
    const alive = getAliveEnemies();
    if (!alive.length) return null;
    const sorted = [...alive].sort((a, b) => {
      if (preferLine) {
        const aAligned = a.r === match.heroR || a.c === match.heroC ? 0 : 1;
        const bAligned = b.r === match.heroR || b.c === match.heroC ? 0 : 1;
        if (aAligned !== bAligned) return aAligned - bAligned;
      }
      return manhattanDist(match.heroR, match.heroC, a.r, a.c) - manhattanDist(match.heroR, match.heroC, b.r, b.c);
    });
    return sorted[0];
  }

  function refreshAllEnemyTelegraphs() {
    getAliveEnemies().forEach((e) => {
      e.facing = match.heroC >= e.c ? 1 : -1;
      e.dangerCells = computeEnemyDangerCells(e, match.heroR, match.heroC);
    });
  }

  function unlockAchievement(id) {
    if (!isValidAchievementId(id)) return;
    if (!persisted.achievements.includes(id)) {
      persisted.achievements.push(id);
    }
  }

  function triggerStageBanner(stage) {
    if (persisted.settings.reduceMotion || !stage) return;
    visual.stageBanner = {
      title: `STAGE ${stage.stageNumber} / ${STAGES.length} · ${stage.name}`,
      sub: "1. 아군 턴 → 2. 적군 예고 응수",
      lifeMs: 850,
      maxLifeMs: 850
    };
  }

  function startNewGame() {
    match = createFreshMatchState("PLAYING");
    clearVisualEffectsImmediately();
    triggerStageBanner(getCurrentStage());
    syncAllUI();
  }

  function generateRelicChoices() {
    const available = RELIC_POOL.filter((r) => !hasRelic(r.id));
    const pool = available.length >= 3 ? available : RELIC_POOL;
    const picked = [];
    for (let i = 0; i < 3; i += 1) {
      const idx = (match.stageIndex * 3 + match.turn + i) % pool.length;
      const cand = pool[idx];
      if (!picked.some((p) => p.id === cand.id)) {
        picked.push(cand);
      } else {
        const fallback = pool.find((x) => !picked.some((p) => p.id === x.id)) || cand;
        picked.push(fallback);
      }
    }
    return picked;
  }

  function chooseRelic(index) {
    if (match.phase !== "REWARD" || !match.rewardChoices[index]) {
      return false;
    }
    const relic = match.rewardChoices[index];
    if (!hasRelic(relic.id)) {
      match.relics.push(relic);
    }
    if (relic.id === "vitalHeart") {
      match.heroMaxHp += 24;
      match.heroHp = Math.min(match.heroMaxHp, match.heroHp + 24);
    }

    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const stageHeal = Math.min(match.heroMaxHp - match.heroHp, GAME_CONFIG.stageClearHeal);
    match.heroHp += stageHeal;

    match.stageIndex += 1;
    const nextStage = getCurrentStage();
    match.heroR = 2;
    match.heroC = 1;
    match.heroFacing = 1;
    match.backstabReady = false;
    match.commandBuffer = [];
    match.markedEnemyUid = null;
    match.dragonFuryForced = false;
    match.crystalBuffReady = false;
    match.stageTurnCounter = 0;
    match.tacticalCrystal = nextStage.crystalCell ? { r: nextStage.crystalCell.r, c: nextStage.crystalCell.c, active: true } : null;
    if (hasRelic("arcaneCrown")) {
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
    }
    match.specialTiles = nextStage.specialTiles.map((t) => ({ ...t }));
    match.enemies = spawnStageEnemies(nextStage, match.heroR, match.heroC);
    match.rewardChoices = [];
    match.phase = "PLAYING";
    match.turnRemainingMs = GAME_CONFIG.turnTimeLimitMs;
    flushVisualTimeline();
    triggerStageBanner(nextStage);

    SoundEngine.triggerEventSound("relic");
    const hpPos = getCellCenter(match.heroR, match.heroC);
    spawnShockwave(hpPos.x, hpPos.y, "#facc15", 52);
    spawnFloatingText(`유물: ${relic.name}!`, hpPos.x, hpPos.y - 24, "#facc15", true);
    match.lastLog = `유물 [${relic.name}] 획득(+${stageHeal} HP)! Stage ${nextStage.stageNumber} [${nextStage.name}] 돌입!`;
    syncAllUI();
    return true;
  }

  function finishMatch(outcome, reason) {
    if (match.phase === "VICTORY" || match.phase === "DEFEAT") return;

    match.phase = outcome === "VICTORY" ? "VICTORY" : "DEFEAT";
    match.endReason = reason;

    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();

    if (outcome === "VICTORY") {
      const wasHiddenUnlocked = isHiddenHeroUnlocked();
      const hpBonus = match.heroHp * 4;
      const relicBonus = match.relics.length * 120;
      const speedBonus = Math.max(0, Math.round((180000 - match.elapsedMs) / 250));
      match.score += 500 + hpBonus + relicBonus + speedBonus;
      SoundEngine.triggerEventSound("victory");
      const hpPos = getCellCenter(match.heroR, match.heroC);
      spawnShockwave(hpPos.x, hpPos.y, "#facc15", 90);
      spawnFloatingText("VICTORY!", 390, 120, "#facc15", true);

      if (!persisted.clearedHeroes.includes(hero.id)) {
        persisted.clearedHeroes.push(hero.id);
      }
      unlockAchievement("bossPhase2Clear");
      if (isHiddenHeroUnlocked()) {
        unlockAchievement("allHeroesCleared");
        unlockAchievement("hiddenHeroUnlocked");
        if (!wasHiddenUnlocked) {
          match.justUnlockedHidden = true;
        }
      }
      match.lastLog = match.justUnlockedHidden
        ? `★ 대승리 & 히든 해금! 4영웅 모두 정복해 5번째 영웅 [성각 여우 루미나]가 개방되었습니다! 최종 ${match.score}점`
        : `대승리! 5스테이지 [심연의 암흑룡] 격파 완료! 최종 점수 ${match.score}점`;
    } else {
      match.lastLog = `패배 (${reason}) — 새 판 다시 시작하기(Enter 또는 R)로 재도전하세요.`;
      SoundEngine.triggerEventSound("defeat");
    }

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
      stageReached: match.stageIndex + 1,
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
        message: "최고 점수·영웅 정복·업적·플레이 기록이 안전하게 저장되었습니다."
      };
    }

    buildHeroRosterCards();
    syncAllUI();
  }

  function applyKnockback2D(enemy, dr, dc, steps, turnNotes) {
    if (!enemy || enemy.hp <= 0 || steps <= 0) {
      return { moved: false, hitWall: false, wallDmg: 0, collidedEnemy: null, collideDmg: 0, hitSpike: false };
    }
    const startR = enemy.r;
    const startC = enemy.c;
    const mult = hasRelic("shatterRune") ? 2 : 1;
    let hitWall = false;
    let collidedEnemy = null;
    let hitSpike = false;

    for (let s = 0; s < steps; s += 1) {
      const nr = enemy.r + dr;
      const nc = enemy.c + dc;
      if (nr < 0 || nr >= GAME_CONFIG.gridRows || nc < 0 || nc >= GAME_CONFIG.gridCols) {
        hitWall = true;
        break;
      }
      const blocker = getEnemyAt(nr, nc, enemy.uid);
      if (blocker) {
        collidedEnemy = blocker;
        break;
      }
      if (nr === match.heroR && nc === match.heroC) {
        const skipR = nr + dr;
        const skipC = nc + dc;
        if (skipR < 0 || skipR >= GAME_CONFIG.gridRows || skipC < 0 || skipC >= GAME_CONFIG.gridCols) {
          hitWall = true;
          break;
        }
        const skipBlocker = getEnemyAt(skipR, skipC, enemy.uid);
        if (skipBlocker) {
          collidedEnemy = skipBlocker;
          break;
        }
        enemy.r = skipR;
        enemy.c = skipC;
      } else {
        enemy.r = nr;
        enemy.c = nc;
      }

      const tile = getSpecialTileAt(enemy.r, enemy.c);
      if (tile && tile.type === "spike") {
        hitSpike = true;
        const spikeDmg = GAME_CONFIG.spikeTrapDmg + (hasRelic("spikeGreaves") ? 10 : 0);
        enemy.hp = Math.max(0, enemy.hp - spikeDmg);
        match.score += 35;
        turnNotes.push(`가시 함정 발동(+${spikeDmg} 피해)`);
      }
      if (match.tacticalCrystal && match.tacticalCrystal.active && enemy.r === match.tacticalCrystal.r && enemy.c === match.tacticalCrystal.c && enemy.hp > 0) {
        match.tacticalCrystal.active = false;
        enemy.hp = Math.max(0, enemy.hp - 18);
        enemy.stunned = true;
        match.score += 110;
        turnNotes.push(`💎전술 수정 폭발(+18 피해 & 기절!)`);
      }
    }

    let wallDmg = 0;
    if (hitWall && enemy.hp > 0) {
      const stageWallBase = getCurrentStage().stageNumber === 2 ? 18 : GAME_CONFIG.wallSlamBonusDmg;
      wallDmg = stageWallBase * mult;
      enemy.hp = Math.max(0, enemy.hp - wallDmg);
      enemy.stunned = true;
      match.score += wallDmg * 5;
      turnNotes.push(`벽 충돌! +${wallDmg} 피해 & 기절`);
      if (enemy.hp <= 0) unlockAchievement("wallOrCollideKill");
    }

    let collideDmg = 0;
    if (collidedEnemy) {
      collideDmg = GAME_CONFIG.enemyCollideBonusDmg * mult;
      enemy.hp = Math.max(0, enemy.hp - collideDmg);
      enemy.stunned = true;
      collidedEnemy.hp = Math.max(0, collidedEnemy.hp - collideDmg);
      collidedEnemy.stunned = true;
      match.score += collideDmg * 6;
      turnNotes.push(`적 충돌! [${enemy.name}]↔[${collidedEnemy.name}] +${collideDmg} 연쇄 피해 & 동시 기절`);
      if (enemy.hp <= 0 || collidedEnemy.hp <= 0) unlockAchievement("wallOrCollideKill");
    }

    return {
      moved: enemy.r !== startR || enemy.c !== startC,
      hitWall,
      wallDmg,
      collidedEnemy,
      collideDmg,
      hitSpike
    };
  }

  function checkBossPhase2Trigger(turnNotes) {
    let triggered = null;
    getAliveEnemies().forEach((e) => {
      if (e.id === "bossDragon" && !e.phase2 && e.hp <= e.maxHp * 0.5) {
        e.phase2 = true;
        e.patternIndex = 0;
        e.stunned = false;
        triggered = e;
        turnNotes.push("★ 심연의 암흑룡 2페이즈 광폭화 각성! ★");
      }
    });
    return triggered;
  }

  function checkStageClearOrVictory(turnNotes, ultCutinTriggered = false) {
    if (getAliveEnemies().length > 0) {
      return { ended: false, stageCleared: false };
    }

    const clearedStage = getCurrentStage();
    match.score += 200 * clearedStage.stageNumber;

    if (match.stageIndex >= STAGES.length - 1) {
      if (persisted.settings.reduceMotion || !recordingClip) {
        finishMatch("VICTORY", `Stage 5 심연의 암흑룡 격파 (남은 체력 ${match.heroHp})`);
        return { ended: true, stageCleared: false };
      }

      match.phase = "STAGE_CLEAR";
      const clearDelay = ultCutinTriggered ? 2200 : 520;
      const heroEndHp = match.heroHp;
      scheduleVisual(clearDelay, () => {
        SoundEngine.triggerEventSound("victory");
        const hpPos = getCellCenter(match.heroR, match.heroC);
        spawnShockwave(hpPos.x, hpPos.y, "#facc15", 82);
        spawnSparks(hpPos.x, hpPos.y, 0, 22, "#facc15", 1.3);
        visual.stageBanner = {
          title: "★ FINAL BOSS DEFEATED! ★",
          sub: "심연의 암흑룡 격파 · 최종 결과 집계 중...",
          lifeMs: 1100,
          maxLifeMs: 1100
        };
        updateTurnPhaseDOM();
      });
      recordingClip.isStageClear = true;
      recordingClip.durationMs = Math.max(recordingClip.durationMs, clearDelay + 1150);
      recordingClip.onComplete = () => {
        if (match.phase === "STAGE_CLEAR") {
          finishMatch("VICTORY", `Stage 5 심연의 암흑룡 격파 (남은 체력 ${heroEndHp})`);
        }
      };
      match.lastLog = "★ 최종 보스 [심연의 암흑룡] 격파! 승리 연출 후 결과 창이 열립니다...";
      syncAllUI();
      return { ended: true, stageCleared: false };
    }

    // 스테이지 1~4 클리어 시 충분히 격파 연출을 보여준 뒤 3택 1 유물 보상 화면 오픈
    match.rewardChoices = generateRelicChoices();
    if (persisted.settings.reduceMotion || !recordingClip) {
      match.phase = "REWARD";
      match.lastLog = `Stage ${clearedStage.stageNumber} [${clearedStage.name}] 돌파! 유물 3개 중 1개를 선택하세요 (1·2·3 또는 클릭).`;
      SoundEngine.triggerEventSound("relic");
      syncAllUI();
      return { ended: false, stageCleared: true };
    }

    match.phase = "STAGE_CLEAR";
    const clearDelay = ultCutinTriggered ? 2200 : 480;
    scheduleVisual(clearDelay, () => {
      SoundEngine.triggerEventSound("relic");
      const hpPos = getCellCenter(match.heroR, match.heroC);
      spawnShockwave(hpPos.x, hpPos.y, "#facc15", 68);
      spawnSparks(hpPos.x, hpPos.y, 0, 18, "#facc15", 1.2);
      visual.stageBanner = {
        title: `★ STAGE ${clearedStage.stageNumber} CLEAR! ★`,
        sub: `${clearedStage.name} 돌파 · 잠시 후 유물 3택 1이 열립니다`,
        lifeMs: 1350,
        maxLifeMs: 1350
      };
      updateTurnPhaseDOM();
    });
    recordingClip.isStageClear = true;
    recordingClip.durationMs = Math.max(recordingClip.durationMs, clearDelay + 1380);
    recordingClip.onComplete = () => {
      if (match.phase === "STAGE_CLEAR") {
        match.phase = "REWARD";
        match.lastLog = `Stage ${clearedStage.stageNumber} [${clearedStage.name}] 돌파! 유물 3개 중 1개를 선택하세요 (1·2·3 또는 클릭).`;
        syncAllUI();
      }
    };
    match.lastLog = `★ Stage ${clearedStage.stageNumber} [${clearedStage.name}] 클리어! 잠시 후 유물 3택 1 선택 창이 열립니다...`;
    syncAllUI();
    return { ended: false, stageCleared: true };
  }

  function getCardinalStepToward(fromR, fromC, toR, toC) {
    const drDiff = toR - fromR;
    const dcDiff = toC - fromC;
    if (drDiff === 0 && dcDiff === 0) return { dr: 0, dc: 1 };
    if (Math.abs(dcDiff) >= Math.abs(drDiff)) {
      return { dr: 0, dc: dcDiff > 0 ? 1 : -1 };
    }
    return { dr: drDiff > 0 ? 1 : -1, dc: 0 };
  }

  function getDragonRageMult() {
    if (match.heroId !== "dragonKnight") return 1;
    if (match.dragonFuryForced) return 1.25;
    const ratio = match.heroHp / Math.max(1, match.heroMaxHp);
    if (ratio <= 0.75) {
      return Number((1 + Math.min(0.32, (1 - ratio) * 0.45)).toFixed(2));
    }
    return 1;
  }

  function transmuteSpecialTile(r, c, type) {
    if (r < 0 || r >= GAME_CONFIG.gridRows || c < 0 || c >= GAME_CONFIG.gridCols) return false;
    if (getSpecialTileAt(r, c)) return false;
    if (match.specialTiles.length >= 7) {
      match.specialTiles.shift();
    }
    match.specialTiles.push({ r, c, type });
    return true;
  }

  function tryConsumeHeroCrystal(turnNotes) {
    if (!match.tacticalCrystal || !match.tacticalCrystal.active) return;
    if (match.heroR !== match.tacticalCrystal.r || match.heroC !== match.tacticalCrystal.c) return;
    match.tacticalCrystal.active = false;
    match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 2);
    match.crystalBuffReady = true;
    match.score += 90;
    turnNotes.push("💎전술 수정 흡수(MP+2 · 다음 공격 +25%)");
    const cPos = getCellCenter(match.heroR, match.heroC);
    scheduleVisual(160, () => {
      spawnShockwave(cPos.x, cPos.y, "#38bdf8", 46);
      spawnSparks(cPos.x, cPos.y, 1, 14, "#facc15", 1.15);
      spawnFloatingText("💎수정 MP+2 · 각성!", cPos.x, cPos.y - 34, "#38bdf8", true);
      SoundEngine.triggerEventSound("relic");
    });
  }

  function getHeroPassiveBadgeText(heroObj) {
    if (!heroObj) return "";
    const parts = [];
    if (heroObj.id === "otter") parts.push(`🛡철갑 ${match.tidalShield}/2`);
    else if (heroObj.id === "cat") parts.push(match.markedEnemyUid ? "⚡표식 ON" : "⚡표식 대기");
    else if (heroObj.id === "slime") parts.push(`🧪장판 ${match.specialTiles.length}/7`);
    else if (heroObj.id === "dragonKnight") {
      const pct = Math.round((getDragonRageMult() - 1) * 100);
      parts.push(pct > 0 ? `🔥역린 +${pct}%` : "🔥역린 대기");
    } else if (heroObj.id === "celestialFox") {
      parts.push(`✦성각 ${match.foxResonance}/3`);
    }
    if (match.crystalBuffReady) parts.push("💎각성");
    return parts.join(" · ");
  }

  function executePlayerAction(actionType) {
    if (
      match.phase === "PAUSED" ||
      match.phase === "STAGE_CLEAR" ||
      match.phase === "REWARD" ||
      match.phase === "VICTORY" ||
      match.phase === "DEFEAT"
    ) {
      return false;
    }

    if (match.phase === "READY") {
      match = createFreshMatchState("PLAYING");
      clearVisualEffectsImmediately();
    }

    const turnClip = persisted.settings.reduceMotion
      ? null
      : {
          events: [],
          elapsedMs: 0,
          durationMs: 360,
          isUlt: false,
          isStageClear: false,
          onComplete: null
        };
    recordingClip = turnClip;

    try {
      const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
      const stage = getCurrentStage();
      const dangerBeforeTurn = getAllDangerSet();
      const heroStartR = match.heroR;
      const heroStartC = match.heroC;

      // 핵심 조작 1회 = 행동 반영 횟수 정확히 +1 (T02-C06, C12)
      match.actionCount += 1;
      match.turnRemainingMs = GAME_CONFIG.turnTimeLimitMs;
      match.commandBuffer.push(actionType);
      if (match.commandBuffer.length > 4) match.commandBuffer.shift();
      const candCombo = detectComboArt(match.commandBuffer);
      const prevAliveUids = new Set(getAliveEnemies().map((e) => e.uid));

      let playerGuarding = false;
      let dodgedByUlt = false;
      let playerOffensiveSuccess = false;
      let ultCutinTriggered = false;
      let triggeredComboArt = null;
      const brokeEnemyUids = new Set();
      const turnNotes = [];

      const triggerComboArtVisuals = (combo, heroId, fromPos, toPos, targetPos, targetRow, atkDir, splashHits = []) => {
        if (persisted.settings.reduceMotion || !combo) return;
        scheduleVisual(0, () => {
          visual.comboBanner = {
            name: combo.name,
            recipe: combo.recipeText,
            color: combo.color,
            accent: combo.accent,
            lifeMs: 620,
            maxLifeMs: 620
          };
        });
        scheduleVisual(115, () => {
          visual.screenFlashMs = 175;
          visual.shakeMs = 240;
          visual.shakeAmp = 5.8;
          SoundEngine.triggerEventSound("comboArt");
          pushBounded(visual.comboEffects, 10, {
            id: combo.id,
            heroId,
            heroPos: { x: toPos.x, y: toPos.y },
            fromPos: { x: fromPos.x, y: fromPos.y },
            targetPos: { x: targetPos.x, y: targetPos.y },
            targetRow,
            dir: atkDir,
            color: combo.color,
            accent: combo.accent,
            lifeMs: 560,
            maxLifeMs: 560
          });
          spawnShockwave(targetPos.x, targetPos.y, combo.color, 58);
          spawnShockwave(targetPos.x, targetPos.y, combo.accent, 38);
          spawnSparks(targetPos.x, targetPos.y, atkDir, 18, combo.accent, 1.35);
          spawnFloatingText(`★ ${combo.name}! ★`, targetPos.x, targetPos.y - 48, "#facc15", true);
          splashHits.forEach((sh) => {
            applyEnemyHitVisual(sh.uid, sh.hpAfter, 160);
            spawnSparks(sh.pos.x, sh.pos.y, atkDir, 9, combo.color, 1.0);
            spawnFloatingText(`연쇄 -${sh.dmg}`, sh.pos.x, sh.pos.y - 30, combo.color, false);
          });
        });
      };

    const heroTileBefore = getSpecialTileAt(match.heroR, match.heroC);
    const stagePowerBonus = stage.stageNumber === 3 ? 0.4 : GAME_CONFIG.powerTileBonus;
    const powerMult = heroTileBefore && heroTileBefore.type === "power" ? 1 + stagePowerBonus : 1;
    const stageCritUltMult = stage.stageNumber === 5 ? 1.2 : 1;

    if (actionType === "moveUp" || actionType === "moveDown" || actionType === "moveLeft" || actionType === "moveRight") {
      const dr = actionType === "moveUp" ? -1 : actionType === "moveDown" ? 1 : 0;
      const dc = actionType === "moveLeft" ? -1 : actionType === "moveRight" ? 1 : 0;
      if (dc !== 0) match.heroFacing = dc;

      const tr = match.heroR + dr;
      const tc = match.heroC + dc;
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
      match.score += 10;

      const blocker = tr >= 0 && tr < GAME_CONFIG.gridRows && tc >= 0 && tc < GAME_CONFIG.gridCols ? getEnemyAt(tr, tc) : null;
      const fromPos = getCellCenter(heroStartR, heroStartC);

      if (blocker) {
        const cr = blocker.r + dr;
        const cc = blocker.c + dc;
        const canCross =
          cr >= 0 &&
          cr < GAME_CONFIG.gridRows &&
          cc >= 0 &&
          cc < GAME_CONFIG.gridCols &&
          !getEnemyAt(cr, cc);
        if (canCross) {
          match.heroR = cr;
          match.heroC = cc;
          if (dc !== 0) match.heroFacing = -dc;
          match.backstabReady = true;
          const toPos = getCellCenter(cr, cc);
          turnNotes.push(`교차 대시! (${cr + 1}행 ${cc + 1}열) · 급습 준비`);
          const dashFacing = match.heroFacing;
          scheduleVisual(0, () => {
            setHeroPose("dash", 240, { fromX: fromPos.x, fromY: fromPos.y, toX: toPos.x, toY: toPos.y, dir: dashFacing, jumpHeight: 32 });
            SoundEngine.triggerEventSound("dash", hero.soundPitch);
          });
          [35, 95, 155].forEach((ms, idx) => {
            scheduleVisual(ms, () => {
              const p = (idx + 1) / 4;
              spawnAfterimage(hero.id, fromPos.x + (toPos.x - fromPos.x) * p - 24, fromPos.y + (toPos.y - fromPos.y) * p - Math.sin(p * Math.PI) * 32 - 44, dashFacing);
            });
          });
          scheduleVisual(200, () => {
            spawnSparks(toPos.x, toPos.y, -dashFacing, 8, hero.slashColor, 0.9);
            spawnFloatingText("교차 대시!", toPos.x, toPos.y - 36, "#38bdf8", false);
          });
        } else {
          turnNotes.push(`적 앞 압박 스텝 (MP +1)`);
          const stepFacing = match.heroFacing;
          scheduleVisual(0, () => {
            setHeroPose("move", 180, { fromX: fromPos.x, fromY: fromPos.y, toX: fromPos.x, toY: fromPos.y, dir: stepFacing, jumpHeight: 10 });
            SoundEngine.triggerEventSound("step", hero.soundPitch);
          });
        }
      } else if (tr >= 0 && tr < GAME_CONFIG.gridRows && tc >= 0 && tc < GAME_CONFIG.gridCols) {
        match.heroR = tr;
        match.heroC = tc;
        const toPos = getCellCenter(tr, tc);
        const dirLabel = dr < 0 ? "상" : dr > 0 ? "하" : dc < 0 ? "좌" : "우";
        const moveFacing = match.heroFacing;
        turnNotes.push(`${dirLabel} 이동(${tr + 1}행 ${tc + 1}열 · MP +1)`);
        scheduleVisual(0, () => {
          setHeroPose("move", 200, { fromX: fromPos.x, fromY: fromPos.y, toX: toPos.x, toY: toPos.y, dir: moveFacing, jumpHeight: 15 });
          SoundEngine.triggerEventSound("step", hero.soundPitch);
        });
        scheduleVisual(55, () => spawnAfterimage(hero.id, fromPos.x - 24, fromPos.y - 44, moveFacing));
        scheduleVisual(170, () => spawnSparks(toPos.x, toPos.y + 8, -moveFacing, 5, "#cbd5e1", 0.65));
      } else {
        const wallFacing = match.heroFacing;
        turnNotes.push(`벽 끝 기세 정돈 (MP +1)`);
        scheduleVisual(0, () => {
          setHeroPose("move", 170, { fromX: fromPos.x, fromY: fromPos.y, toX: fromPos.x, toY: fromPos.y, dir: wallFacing, jumpHeight: 9 });
          SoundEngine.triggerEventSound("step", hero.soundPitch);
        });
      }
    } else if (actionType === "attack") {
      const target = findPrimaryTarget(false);
      if (target) {
        const combo = candCombo && candCombo.endAction === "attack" ? candCombo : null;
        if (combo) {
          triggeredComboArt = combo;
          match.comboArtCount += 1;
          match.commandBuffer = [];
        }

        const step = getCardinalStepToward(match.heroR, match.heroC, target.r, target.c);
        match.heroFacing = target.c >= match.heroC ? 1 : -1;
        const dist = manhattanDist(match.heroR, match.heroC, target.r, target.c);

        // 영웅별 사거리·기동 차별화:
        // - cat: 최대 2칸 암살 돌진
        // - slime / celestialFox: 제자리 원거리 사격 유지 (사거리 10칸 이내)
        // - dragonKnight: 사거리 2칸 창 찌르기 유지
        // - otter: 사거리 > 1이면 1칸 전진
        if (hero.id === "cat") {
          for (let dashStep = 0; dashStep < 2; dashStep += 1) {
            if (manhattanDist(match.heroR, match.heroC, target.r, target.c) <= 1) break;
            const s2 = getCardinalStepToward(match.heroR, match.heroC, target.r, target.c);
            const drTile = match.heroR + s2.dr;
            const dcTile = match.heroC + s2.dc;
            if (!getEnemyAt(drTile, dcTile)) {
              match.heroR = drTile;
              match.heroC = dcTile;
            } else {
              break;
            }
          }
        } else if (hero.id === "slime" || hero.id === "celestialFox") {
          if (dist > 10) {
            const drTile = match.heroR + step.dr;
            const dcTile = match.heroC + step.dc;
            if (!getEnemyAt(drTile, dcTile)) {
              match.heroR = drTile;
              match.heroC = dcTile;
            }
          }
        } else if (hero.id === "dragonKnight") {
          if (dist > 2) {
            const drTile = match.heroR + step.dr;
            const dcTile = match.heroC + step.dc;
            if (!getEnemyAt(drTile, dcTile)) {
              match.heroR = drTile;
              match.heroC = dcTile;
            }
          }
        } else if (dist > 1) {
          const drTile = match.heroR + step.dr;
          const dcTile = match.heroC + step.dc;
          if (!getEnemyAt(drTile, dcTile)) {
            match.heroR = drTile;
            match.heroC = dcTile;
          }
        }

        const newDist = manhattanDist(match.heroR, match.heroC, target.r, target.c);
        const targetPat = getEnemyPatternObj(target);
        const rageMult = getDragonRageMult();
        const crystalMult = match.crystalBuffReady ? 1.25 : 1;
        let dmg = hero.attackDmg + (hasRelic("flameBlade") ? 6 : 0);
        if (newDist > 1 && hero.id !== "slime" && hero.id !== "celestialFox" && !(hero.id === "dragonKnight" && newDist <= 2)) {
          dmg = Math.max(9, Math.round(dmg * 0.85));
        }
        dmg = Math.round(dmg * powerMult * rageMult * crystalMult);
        match.crystalBuffReady = false;
        match.dragonFuryForced = false;
        if (combo) {
          dmg = Math.round(dmg * combo.dmgMult);
        }

        const isBackstab = match.backstabReady;
        if (isBackstab) {
          const bonus = hasRelic("shadowCloak") ? 0.6 : GAME_CONFIG.backstabBonusRatio;
          dmg = Math.round(dmg * (1 + bonus));
          match.backstabReady = false;
        }

        if (targetPat.type === "guard" && !(combo && combo.id === "aegisBreaker")) {
          dmg = Math.max(5, Math.round(dmg * hero.armorPierceRatio));
          turnNotes.push(combo ? `★ 콤보 오의 [${combo.name}] [${target.name}] ${dmg}(관통)! ★` : `[${target.name}] 관통(${dmg})`);
        } else if (targetPat.type === "charge") {
          dmg += Math.round((hero.breakBonusDmg + (hasRelic("thunderSigil") ? 12 : 0)) * stageCritUltMult);
          if (hasRelic("thunderSigil")) {
            match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
          }
          brokeEnemyUids.add(target.uid);
          turnNotes.push(
            combo ? `★ 콤보 오의 [${combo.name}] [${target.name}] ${dmg} & 차징 파쇄! ★` : `[${target.name}] 차징 파쇄! ${dmg} & 기절`
          );
        } else if (combo) {
          turnNotes.push(`★ 콤보 오의 [${combo.name}] [${target.name}] ${dmg}! ★`);
        } else {
          turnNotes.push(`${isBackstab ? "등 뒤 급습! " : ""}[${hero.attackName}] [${target.name}] (${dmg})`);
        }

        target.hp = Math.max(0, target.hp - dmg);
        playerOffensiveSuccess = true;
        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1 + (hasRelic("manaCrystal") ? 1 : 0));
        if (combo && stage.stageNumber === 4) {
          match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
          turnNotes.push("비전 맥동 MP+1");
        }
        match.score += dmg * 3 + (isBackstab ? 25 : 0) + (combo ? combo.scoreBonus : 0);

        const preTargetR = target.r;
        const preTargetC = target.c;
        const preTargetPos = getCellCenter(preTargetR, preTargetC);
        const splashHits = [];
        const heroExtraHits = [];
        let kb = { moved: false, hitWall: false, wallDmg: 0, collidedEnemy: null, collideDmg: 0, hitSpike: false };

        // 영웅별 기본기 고유 추가 효과
        if (hero.id === "otter") {
          getAliveEnemies().forEach((other) => {
            if (other.uid !== target.uid && manhattanDist(other.r, other.c, preTargetR, preTargetC) <= 1) {
              other.hp = Math.max(0, other.hp - 7);
              match.score += 24;
              heroExtraHits.push({ uid: other.uid, dmg: 7, hpAfter: other.hp, pos: getCellCenter(other.r, other.c), label: "파도 -7", beam: true });
            }
          });
          if (heroExtraHits.length) turnNotes.push(`인접 파도 연쇄 +7`);
        } else if (hero.id === "cat") {
          if (match.markedEnemyUid === target.uid && isBackstab) {
            target.hp = Math.max(0, target.hp - 11);
            match.score += 40;
            turnNotes.push(`표식 폭발 +11`);
          }
          match.markedEnemyUid = target.hp > 0 ? target.uid : null;
        } else if (hero.id === "slime") {
          const bounceTarget = getAliveEnemies()
            .filter((other) => other.uid !== target.uid && manhattanDist(other.r, other.c, preTargetR, preTargetC) <= 3)
            .sort((a, b) => manhattanDist(a.r, a.c, preTargetR, preTargetC) - manhattanDist(b.r, b.c, preTargetR, preTargetC))[0];
          if (bounceTarget) {
            bounceTarget.hp = Math.max(0, bounceTarget.hp - 8);
            match.score += 28;
            heroExtraHits.push({ uid: bounceTarget.uid, dmg: 8, hpAfter: bounceTarget.hp, pos: getCellCenter(bounceTarget.r, bounceTarget.c), label: "도탄 -8", projFrom: preTargetPos });
            turnNotes.push(`젤리 도탄 [${bounceTarget.name}] -8`);
          }
        } else if (hero.id === "dragonKnight") {
          const behindR = preTargetR + step.dr;
          const behindC = preTargetC + step.dc;
          const rearEnemy = getEnemyAt(behindR, behindC, target.uid);
          if (rearEnemy) {
            const pierceDmg = Math.max(8, Math.round(dmg * 0.75));
            rearEnemy.hp = Math.max(0, rearEnemy.hp - pierceDmg);
            match.score += pierceDmg * 2;
            heroExtraHits.push({ uid: rearEnemy.uid, dmg: pierceDmg, hpAfter: rearEnemy.hp, pos: getCellCenter(rearEnemy.r, rearEnemy.c), label: `관통 -${pierceDmg}`, beam: true });
            turnNotes.push(`용창 2체 관통 [${rearEnemy.name}] -${pierceDmg}`);
          }
        } else if (hero.id === "celestialFox") {
          const chainTarget = getAliveEnemies()
            .filter((other) => other.uid !== target.uid && manhattanDist(other.r, other.c, match.heroR, match.heroC) <= 5)
            .sort((a, b) => manhattanDist(a.r, a.c, preTargetR, preTargetC) - manhattanDist(b.r, b.c, preTargetR, preTargetC))[0];
          if (chainTarget) {
            chainTarget.hp = Math.max(0, chainTarget.hp - 11);
            match.score += 36;
            heroExtraHits.push({ uid: chainTarget.uid, dmg: 11, hpAfter: chainTarget.hp, pos: getCellCenter(chainTarget.r, chainTarget.c), label: "성광 -11", beam: true });
            turnNotes.push(`성광 연쇄 [${chainTarget.name}] -11`);
          }
        }

        if (combo) {
          if (combo.id === "skybreakerDrop") {
            brokeEnemyUids.add(target.uid);
            target.stunned = true;
            getAliveEnemies().forEach((other) => {
              if (other.uid !== target.uid && Math.abs(other.r - preTargetR) <= 1 && Math.abs(other.c - preTargetC) <= 1) {
                other.hp = Math.max(0, other.hp - 9);
                match.score += 36;
                splashHits.push({ uid: other.uid, dmg: 9, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
              }
            });
            turnNotes.push(`3×3 천추 낙뢰 기절`);
          } else if (combo.id === "aegisBreaker") {
            const healAmt = Math.min(match.heroMaxHp - match.heroHp, 7);
            match.heroHp += healAmt;
            kb = applyKnockback2D(target, step.dr, step.dc, 1, turnNotes);
            if (healAmt > 0) turnNotes.push(`금강 흡기 +${healAmt}HP`);
          }
        }

        const hpAfterHit = target.hp;
        const fromPos = getCellCenter(heroStartR, heroStartC);
        const toPos = getCellCenter(match.heroR, match.heroC);
        const postTargetPos = getCellCenter(target.r, target.c);
        const atkDir = target.c >= match.heroC ? 1 : -1;

        scheduleVisual(0, () => {
          setHeroPose(combo ? "skill" : "attack", combo ? 320 : 280, {
            fromX: fromPos.x,
            fromY: fromPos.y,
            toX: toPos.x,
            toY: toPos.y,
            dir: atkDir,
            jumpHeight: combo && combo.id === "skybreakerDrop" ? 38 : hero.id === "cat" ? 22 : heroStartR !== match.heroR || heroStartC !== match.heroC ? 14 : 0
          });
        });
        const heroHpAtAtk = match.heroHp;
        scheduleVisual(115, () => {
          applyEnemyHitVisual(target.uid, hpAfterHit, 160);
          visual.displayHeroHp = heroHpAtAtk;
          visual.shakeMs = 130;
          visual.shakeAmp = isBackstab ? 4.5 : 2.8;
          if (newDist > 1 || hero.id === "slime" || hero.id === "celestialFox") {
            spawnProjectile(toPos.x, toPos.y, preTargetPos.x, preTargetPos.y, hero.slashColor, 11);
          }
          spawnSlashArc(preTargetPos.x - atkDir * 6, preTargetPos.y, atkDir, combo ? combo.color : hero.slashColor, combo ? 42 : 34);
          if (hero.id === "cat") {
            spawnSlashArc(preTargetPos.x + atkDir * 4, preTargetPos.y - 4, -atkDir, "#c084fc", 30);
          }
          spawnSparks(preTargetPos.x, preTargetPos.y, atkDir, isBackstab ? 13 : 9, "#facc15", 1.1);
          spawnFloatingText(combo ? `${combo.name} -${dmg}` : isBackstab ? `급습 -${dmg}!` : `-${dmg}`, preTargetPos.x, preTargetPos.y - 34, isBackstab || combo ? "#facc15" : "#ffffff", isBackstab || Boolean(combo));

          heroExtraHits.forEach((eh) => {
            applyEnemyHitVisual(eh.uid, eh.hpAfter, 140);
            if (eh.projFrom) spawnProjectile(eh.projFrom.x, eh.projFrom.y, eh.pos.x, eh.pos.y, hero.projColor, 9);
            else if (eh.beam) spawnBreathBeam(preTargetPos.x, preTargetPos.y, eh.pos.x, eh.pos.y, hero.slashColor);
            spawnSparks(eh.pos.x, eh.pos.y, atkDir, 7, hero.slashColor, 0.9);
            spawnFloatingText(eh.label, eh.pos.x, eh.pos.y - 28, hero.slashColor, false);
          });

          if (kb.moved) {
            setEnemyPose(target.uid, "knockback", 200, { fromX: preTargetPos.x, fromY: preTargetPos.y, toX: postTargetPos.x, toY: postTargetPos.y, dir: atkDir, jumpHeight: 14 });
          } else {
            setEnemyPose(target.uid, "hurt", 190, { dir: atkDir });
          }
          if (!combo) SoundEngine.triggerEventSound("slash", hero.soundPitch);
        });
        if (combo) {
          triggerComboArtVisuals(combo, hero.id, fromPos, toPos, preTargetPos, preTargetR, atkDir, splashHits);
        }
      }
    } else if (actionType === "skill") {
      const target = findPrimaryTarget(true);
      const combo = candCombo && candCombo.endAction === "skill" ? candCombo : null;
      const canFireSkill = match.heroMp >= GAME_CONFIG.skillCost || (combo && match.heroMp >= 1);
      if (canFireSkill && target) {
        const mpSpent = Math.min(match.heroMp, GAME_CONFIG.skillCost);
        match.heroMp -= mpSpent;
        if (combo) {
          triggeredComboArt = combo;
          match.comboArtCount += 1;
          match.commandBuffer = [];
        }

        const atkDir = target.c >= match.heroC ? 1 : -1;
        match.heroFacing = atkDir;
        const targetPat = getEnemyPatternObj(target);

        const rageMult = getDragonRageMult();
        const crystalMult = match.crystalBuffReady ? 1.25 : 1;
        let dmg = hero.skillDmg + (hasRelic("stormCore") ? 10 : 0);
        dmg = Math.round(dmg * powerMult * rageMult * crystalMult);
        match.crystalBuffReady = false;
        match.dragonFuryForced = false;
        if (combo) {
          dmg = Math.round(dmg * combo.dmgMult);
        }
        if (match.backstabReady) {
          const bonus = hasRelic("shadowCloak") ? 0.6 : GAME_CONFIG.backstabBonusRatio;
          dmg = Math.round(dmg * (1 + bonus));
          match.backstabReady = false;
        }
        if (hero.id === "cat" && match.markedEnemyUid === target.uid) {
          dmg += 11;
          match.markedEnemyUid = null;
          turnNotes.push("표식 폭파(+11)");
        }
        if (targetPat.type === "charge") {
          dmg += Math.round((hero.breakBonusDmg + (hasRelic("thunderSigil") ? 12 : 0)) * stageCritUltMult);
          if (hasRelic("thunderSigil")) {
            match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
          }
          brokeEnemyUids.add(target.uid);
        }

        target.hp = Math.max(0, target.hp - dmg);
        playerOffensiveSuccess = true;
        if (combo && stage.stageNumber === 4) {
          match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
          turnNotes.push("비전 맥동 MP+1");
        }
        match.score += dmg * 3 + 22 + (combo ? combo.scoreBonus : 0);

        if (hero.skillHeal > 0) {
          match.heroHp = Math.min(match.heroMaxHp, match.heroHp + hero.skillHeal);
        }

        const push = getCardinalStepToward(match.heroR, match.heroC, target.r, target.c);
        const preTargetR = target.r;
        const preTargetC = target.c;
        const preTargetPos = getCellCenter(preTargetR, preTargetC);

        if (hero.id === "cat") {
          const br = target.r + push.dr;
          const bc = target.c + push.dc;
          if (br >= 0 && br < GAME_CONFIG.gridRows && bc >= 0 && bc < GAME_CONFIG.gridCols && !getEnemyAt(br, bc)) {
            match.heroR = br;
            match.heroC = bc;
            match.heroFacing = -atkDir;
          }
          match.backstabReady = true;
          turnNotes.push("급습 재장전");
        }

        const splashHits = [];
        if (combo) {
          turnNotes.push(`★ 콤보 오의 [${combo.name}] [${target.name}] ${dmg}! ★`);
          if (combo.id === "twinFlash") {
            getAliveEnemies().forEach((other) => {
              if (other.uid !== target.uid && manhattanDist(other.r, other.c, preTargetR, preTargetC) <= 1) {
                other.hp = Math.max(0, other.hp - 10);
                match.score += 40;
                splashHits.push({ uid: other.uid, dmg: 10, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
              }
            });
          } else if (combo.id === "mirageCyclone") {
            getAliveEnemies().forEach((other) => {
              if (other.uid !== target.uid && other.r === preTargetR) {
                other.hp = Math.max(0, other.hp - 12);
                match.score += 48;
                splashHits.push({ uid: other.uid, dmg: 12, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
              }
            });
          } else if (combo.id === "crimsonDragon") {
            match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
            getAliveEnemies().forEach((other) => {
              if (other.uid !== target.uid && Math.abs(other.r - preTargetR) <= 1) {
                other.hp = Math.max(0, other.hp - 11);
                match.score += 44;
                splashHits.push({ uid: other.uid, dmg: 11, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
              }
            });
            turnNotes.push(`승룡 마나 +1`);
          }
        } else {
          turnNotes.push(`[${hero.skillName}] [${target.name}] ${dmg} 피해 + 넉백`);
        }

        // 영웅별 스킬 고유 효과
        if (hero.id === "otter") {
          match.tidalShield = Math.min(2, match.tidalShield + 1);
          const minC = Math.min(match.heroC, preTargetC);
          const maxC = Math.max(match.heroC, preTargetC);
          getAliveEnemies().forEach((other) => {
            if (other.uid !== target.uid && other.r === preTargetR && other.c >= minC && other.c <= maxC) {
              other.hp = Math.max(0, other.hp - 9);
              match.score += 30;
              splashHits.push({ uid: other.uid, dmg: 9, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
            }
          });
        } else if (hero.id === "slime") {
          if (transmuteSpecialTile(preTargetR, preTargetC, "spike")) {
            turnNotes.push("산성 웅덩이 생성");
          }
        } else if (hero.id === "dragonKnight") {
          getAliveEnemies().forEach((other) => {
            if (other.uid !== target.uid && manhattanDist(other.r, other.c, preTargetR, preTargetC) <= 1 && !splashHits.some((x) => x.uid === other.uid)) {
              other.hp = Math.max(0, other.hp - 8);
              match.score += 28;
              splashHits.push({ uid: other.uid, dmg: 8, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
            }
          });
        } else if (hero.id === "celestialFox") {
          getAliveEnemies().forEach((other) => {
            if (other.uid !== target.uid && manhattanDist(other.r, other.c, preTargetR, preTargetC) <= 1 && !splashHits.some((x) => x.uid === other.uid)) {
              other.hp = Math.max(0, other.hp - 9);
              match.score += 32;
              splashHits.push({ uid: other.uid, dmg: 9, hpAfter: other.hp, pos: getCellCenter(other.r, other.c) });
            }
          });
        }

        const skillKnockSteps = hero.id === "dragonKnight" ? Math.max(2, combo ? combo.knockSteps : 2) : combo ? combo.knockSteps : 1;
        const kb = applyKnockback2D(target, push.dr, push.dc, skillKnockSteps, turnNotes);
        const hpAfterSkill = target.hp;
        if (hasRelic("manaCrystal")) match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);

        const fromPos = getCellCenter(heroStartR, heroStartC);
        const toPos = getCellCenter(match.heroR, match.heroC);
        const postTargetPos = getCellCenter(target.r, target.c);

        const heroHpAtSkill = match.heroHp;
        const skillExtraHits = !combo ? splashHits : [];
        scheduleVisual(0, () => {
          setHeroPose("skill", 320, { fromX: fromPos.x, fromY: fromPos.y, toX: toPos.x, toY: toPos.y, dir: atkDir, jumpHeight: hero.id === "cat" || (combo && combo.id === "crimsonDragon") ? 28 : 8 });
        });
        scheduleVisual(65, () => {
          if (hero.id === "cat") {
            spawnAfterimage(hero.id, fromPos.x - 24, fromPos.y - 44, atkDir);
          } else {
            spawnProjectile(toPos.x, toPos.y, preTargetPos.x, preTargetPos.y, combo ? combo.color : hero.projColor, combo ? 16 : 14);
          }
          if (!combo) SoundEngine.triggerEventSound("skill", hero.soundPitch);
        });
        scheduleVisual(145, () => {
          applyEnemyHitVisual(target.uid, hpAfterSkill, 160);
          visual.displayHeroHp = heroHpAtSkill;
          visual.shakeMs = 150;
          visual.shakeAmp = 3.8;
          spawnSlashArc(preTargetPos.x, preTargetPos.y, atkDir, combo ? combo.color : hero.projColor, combo ? 44 : 36);
          spawnShockwave(preTargetPos.x, preTargetPos.y, combo ? combo.color : hero.projColor, combo ? 48 : 36);
          spawnSparks(preTargetPos.x, preTargetPos.y, atkDir, 12, combo ? combo.accent : hero.projColor, 1.15);
          spawnFloatingText(`${combo ? combo.name : hero.skillName} -${dmg}`, preTargetPos.x, preTargetPos.y - 34, combo ? combo.accent : hero.projColor, true);
          skillExtraHits.forEach((sh) => {
            applyEnemyHitVisual(sh.uid, sh.hpAfter, 140);
            spawnSparks(sh.pos.x, sh.pos.y, atkDir, 7, hero.projColor, 0.9);
            spawnFloatingText(`연쇄 -${sh.dmg}`, sh.pos.x, sh.pos.y - 28, hero.projColor, false);
          });
          if (kb.moved) {
            setEnemyPose(target.uid, "knockback", 200, { fromX: preTargetPos.x, fromY: preTargetPos.y, toX: postTargetPos.x, toY: postTargetPos.y, dir: atkDir, jumpHeight: 14 });
          } else {
            setEnemyPose(target.uid, "hurt", 190, { dir: atkDir });
          }
        });
        if (combo) {
          triggerComboArtVisuals(combo, hero.id, fromPos, toPos, preTargetPos, preTargetR, atkDir, splashHits);
        }
        if (kb.hitWall || kb.collidedEnemy || kb.hitSpike) {
          const targetFinalHp = target.hp;
          const colTarget = kb.collidedEnemy;
          const colFinalHp = colTarget ? colTarget.hp : 0;
          scheduleVisual(230, () => {
            applyEnemyHitVisual(target.uid, targetFinalHp, 150);
            if (colTarget) {
              applyEnemyHitVisual(colTarget.uid, colFinalHp, 150);
            }
            visual.shakeMs = 200;
            visual.shakeAmp = 5.5;
            spawnShockwave(postTargetPos.x, postTargetPos.y, "#f43f5e", 46);
            spawnSparks(postTargetPos.x, postTargetPos.y, -atkDir, 14, "#facc15", 1.25);
            const popupMsg = kb.collidedEnemy ? `적 충돌 -${kb.collideDmg}!` : kb.hitWall ? `벽 충돌 -${kb.wallDmg}!` : `함정 -${GAME_CONFIG.spikeTrapDmg}!`;
            spawnFloatingText(popupMsg, postTargetPos.x, postTargetPos.y - 42, "#f43f5e", true);
            SoundEngine.triggerEventSound("wallSlam");
          });
        }
      } else {
        const prevMp = match.heroMp;
        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 2);
        const gained = match.heroMp - prevMp;
        match.score += 12;
        const hpPos = getCellCenter(match.heroR, match.heroC);
        const chargeFacing = match.heroFacing;
        scheduleVisual(0, () => {
          setHeroPose("guard", 230, { fromX: hpPos.x, fromY: hpPos.y, toX: hpPos.x, toY: hpPos.y, dir: chargeFacing });
        });
        scheduleVisual(75, () => {
          spawnShockwave(hpPos.x, hpPos.y, "#38bdf8", 34);
          spawnFloatingText(`마나 충전 +${gained}`, hpPos.x, hpPos.y - 32, "#38bdf8", false);
          SoundEngine.triggerEventSound("focus");
        });
        turnNotes.push(`마나 충전(+${gained} MP)`);
      }
    } else if (actionType === "guard") {
      playerGuarding = true;
      const prevMp = match.heroMp;
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 2);
      const gained = match.heroMp - prevMp;
      const healed = Math.min(match.heroMaxHp - match.heroHp, hero.focusHeal);
      match.heroHp += healed;
      match.score += 15;

      let guardExtraText = "";
      if (hero.id === "otter") {
        match.tidalShield = Math.min(2, match.tidalShield + 1);
        guardExtraText = ` · 철갑 ${match.tidalShield}/2`;
      } else if (hero.id === "cat") {
        match.backstabReady = true;
        guardExtraText = " · 은신 급습 준비";
      } else if (hero.id === "slime") {
        if (transmuteSpecialTile(match.heroR, match.heroC, "heal")) {
          guardExtraText = " · 💚치유의 샘 연성";
        }
      } else if (hero.id === "dragonKnight") {
        match.dragonFuryForced = true;
        guardExtraText = " · 🔥역린 +25% 점화";
      } else if (hero.id === "celestialFox") {
        guardExtraText = " · 원거리 반사 결계";
      }

      const hpPos = getCellCenter(match.heroR, match.heroC);
      const guardFacing = match.heroFacing;
      const heroHpAtGuard = match.heroHp;
      scheduleVisual(0, () => {
        setHeroPose("guard", 420, { fromX: hpPos.x, fromY: hpPos.y, toX: hpPos.x, toY: hpPos.y, dir: guardFacing });
        visual.heroGuardMs = 520;
      });
      scheduleVisual(70, () => {
        visual.displayHeroHp = heroHpAtGuard;
        spawnShockwave(hpPos.x, hpPos.y, hero.id === "dragonKnight" ? "#fb923c" : hero.id === "cat" ? "#a855f7" : "#22c55e", 38);
        spawnSparks(hpPos.x, hpPos.y, 0, 10, hero.slashColor, 0.8);
        spawnFloatingText(healed > 0 ? `${hero.guardName} +${healed}HP` : `${hero.guardName} +${gained}MP`, hpPos.x, hpPos.y - 34, hero.slashColor, false);
        SoundEngine.triggerEventSound("focus", hero.soundPitch);
      });
      turnNotes.push(`[${hero.guardName}](MP +${gained}${healed > 0 ? `, +${healed} HP` : ""}${guardExtraText})`);
    } else if (actionType === "ultimate") {
      const alive = getAliveEnemies();
      if (match.heroMp >= GAME_CONFIG.ultCost && alive.length > 0) {
        match.heroMp = hasRelic("manaCrystal") ? 1 : 0;
        const rageMult = getDragonRageMult();
        const crystalMult = match.crystalBuffReady ? 1.25 : 1;
        const baseUlt = Math.round((hero.ultDmg + (hasRelic("stormCore") ? 10 : 0)) * powerMult * rageMult * crystalMult * stageCritUltMult);
        match.crystalBuffReady = false;
        match.dragonFuryForced = false;
        const bonus = match.backstabReady ? (hasRelic("shadowCloak") ? 0.6 : GAME_CONFIG.backstabBonusRatio) : 0;
        match.backstabReady = false;
        playerOffensiveSuccess = true;
        ultCutinTriggered = true;
        if (turnClip) turnClip.isUlt = true;

        const hpPos = getCellCenter(match.heroR, match.heroC);
        const ultFacing = match.heroFacing;
        if (!persisted.settings.reduceMotion) {
          scheduleVisual(0, () => {
            visual.turnPhaseState = "ULT_CUTIN";
            visual.ultCutin = {
              heroId: hero.id,
              heroName: hero.name,
              ultTitle: hero.ultTitle || hero.ultName,
              ultQuote: hero.ultQuote || "전력을 다한 필살 일격!",
              bg: hero.cutinBg || "#1e1b4b",
              accent: hero.cutinAccent || "#facc15",
              lifeMs: 1350,
              maxLifeMs: 1350
            };
            SoundEngine.triggerEventSound("ultimate", hero.soundPitch);
            setHeroPose("ultimate", 1500, { fromX: hpPos.x, fromY: hpPos.y, toX: hpPos.x, toY: hpPos.y, dir: ultFacing, jumpHeight: 28 });
            updateTurnPhaseDOM();
          });
          scheduleVisual(20, () => {
            visual.screenFlashMs = 170;
            spawnShockwave(hpPos.x, hpPos.y, hero.cutinAccent || "#facc15", 58);
          });
        }

        const ultResults = [];
        alive.forEach((e) => {
          const pat = getEnemyPatternObj(e);
          let dmg = Math.round(baseUlt * (1 + bonus));
          if (pat.type === "charge") {
            dmg += hero.breakBonusDmg + (hasRelic("thunderSigil") ? 12 : 0);
            if (hasRelic("thunderSigil")) {
              match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
            }
            brokeEnemyUids.add(e.uid);
          }
          e.hp = Math.max(0, e.hp - dmg);
          if (e.hp <= 0) unlockAchievement("ultFinisher");
          match.score += dmg * 4 + 30;
          const prePos = getCellCenter(e.r, e.c);
          const push = getCardinalStepToward(match.heroR, match.heroC, e.r, e.c);
          const kb = applyKnockback2D(e, push.dr, push.dc, 2, turnNotes);
          const postPos = getCellCenter(e.r, e.c);
          ultResults.push({ uid: e.uid, dmg, hpAfter: e.hp, prePos, postPos, kb });
        });

        scheduleVisual(1300, () => {
          visual.screenFlashMs = 280;
          visual.shakeMs = 360;
          visual.shakeAmp = 7.5;
          SoundEngine.triggerEventSound("wallSlam");
          pushBounded(visual.ultFieldEffects, 10, {
            heroId: hero.id,
            accent: hero.cutinAccent || hero.slashColor,
            heroPos: { x: hpPos.x, y: hpPos.y },
            targets: ultResults.map((r) => ({ x: r.prePos.x, y: r.prePos.y })),
            lifeMs: 950,
            maxLifeMs: 950
          });
          ultResults.forEach((res) => {
            applyEnemyHitVisual(res.uid, res.hpAfter, 260);
            spawnBreathBeam(hpPos.x, hpPos.y, res.prePos.x, res.prePos.y, hero.slashColor);
            spawnSlashArc(res.prePos.x, res.prePos.y, 1, hero.cutinAccent || "#facc15", 50);
            spawnShockwave(res.prePos.x, res.prePos.y, hero.cutinAccent || "#facc15", 68);
            spawnSparks(res.prePos.x, res.prePos.y, 1, 18, hero.cutinAccent || "#facc15", 1.4);
            spawnFloatingText(`${hero.ultName} -${res.dmg}!`, res.prePos.x, res.prePos.y - 36, "#facc15", true);
            if (res.kb.moved) {
              setEnemyPose(res.uid, "knockback", 260, { fromX: res.prePos.x, fromY: res.prePos.y, toX: res.postPos.x, toY: res.postPos.y, jumpHeight: 18 });
            } else {
              setEnemyPose(res.uid, "hurt", 240);
            }
          });
        });

        turnNotes.unshift(`컷인 필살기 [${hero.ultTitle || hero.ultName}] 발동!`);
      } else {
        dodgedByUlt = true;
        const primary = findPrimaryTarget(false);
        const fromPos = getCellCenter(heroStartR, heroStartC);
        let evadeDesc = hero.evadeName || "긴급 회피";

        if (hero.id === "celestialFox") {
          const warpCandidates = [];
          if (match.tacticalCrystal && match.tacticalCrystal.active) {
            warpCandidates.push({ r: match.tacticalCrystal.r, c: match.tacticalCrystal.c, prio: 3 });
          }
          match.specialTiles.forEach((sp) => {
            if (sp.type === "power" || sp.type === "heal") {
              warpCandidates.push({ r: sp.r, c: sp.c, prio: sp.type === "power" ? 2 : 1 });
            }
          });
          const validWarp = warpCandidates
            .filter((pt) => !(pt.r === match.heroR && pt.c === match.heroC) && !getEnemyAt(pt.r, pt.c) && !dangerBeforeTurn.has(cellKey(pt.r, pt.c)))
            .sort((a, b) => b.prio - a.prio)[0];
          if (validWarp) {
            match.heroR = validWarp.r;
            match.heroC = validWarp.c;
          } else {
            const away = primary ? getCardinalStepToward(primary.r, primary.c, match.heroR, match.heroC) : { dr: 0, dc: -1 };
            const nr = Math.max(0, Math.min(GAME_CONFIG.gridRows - 1, match.heroR + away.dr * 2));
            const nc = Math.max(0, Math.min(GAME_CONFIG.gridCols - 1, match.heroC + away.dc * 2));
            if (!getEnemyAt(nr, nc)) {
              match.heroR = nr;
              match.heroC = nc;
            }
          }
        } else if (hero.id === "slime") {
          const away = primary ? getCardinalStepToward(primary.r, primary.c, match.heroR, match.heroC) : { dr: 0, dc: -1 };
          for (let stepTry = 2; stepTry >= 1; stepTry -= 1) {
            const nr = Math.max(0, Math.min(GAME_CONFIG.gridRows - 1, match.heroR + away.dr * stepTry));
            const nc = Math.max(0, Math.min(GAME_CONFIG.gridCols - 1, match.heroC + away.dc * stepTry));
            if (!getEnemyAt(nr, nc) && (nr !== match.heroR || nc !== match.heroC)) {
              match.heroR = nr;
              match.heroC = nc;
              break;
            }
          }
        } else if (hero.id === "cat" && primary) {
          const sideSpots = [
            { r: primary.r - 1, c: primary.c },
            { r: primary.r + 1, c: primary.c },
            { r: primary.r, c: primary.c + 1 },
            { r: primary.r, c: primary.c - 1 }
          ].filter((pt) => pt.r >= 0 && pt.r < GAME_CONFIG.gridRows && pt.c >= 0 && pt.c < GAME_CONFIG.gridCols && !getEnemyAt(pt.r, pt.c) && !(pt.r === match.heroR && pt.c === match.heroC));
          const bestSpot = sideSpots.sort((a, b) => manhattanDist(match.heroR, match.heroC, a.r, a.c) - manhattanDist(match.heroR, match.heroC, b.r, b.c))[0];
          if (bestSpot) {
            match.heroR = bestSpot.r;
            match.heroC = bestSpot.c;
          }
          match.backstabReady = true;
          match.markedEnemyUid = primary.uid;
        } else if (hero.id === "dragonKnight" && primary) {
          const stepTo = getCardinalStepToward(match.heroR, match.heroC, primary.r, primary.c);
          const nr = match.heroR + stepTo.dr;
          const nc = match.heroC + stepTo.dc;
          if (nr >= 0 && nr < GAME_CONFIG.gridRows && nc >= 0 && nc < GAME_CONFIG.gridCols && !getEnemyAt(nr, nc)) {
            match.heroR = nr;
            match.heroC = nc;
          }
          match.dragonFuryForced = true;
          getAliveEnemies().forEach((e) => {
            if (manhattanDist(e.r, e.c, match.heroR, match.heroC) <= 1) {
              e.hp = Math.max(0, e.hp - 8);
              match.score += 24;
            }
          });
        } else {
          if (hero.id === "otter") match.tidalShield = Math.min(2, match.tidalShield + 1);
          const away = primary ? getCardinalStepToward(primary.r, primary.c, match.heroR, match.heroC) : { dr: 0, dc: -1 };
          const nr = Math.max(0, Math.min(GAME_CONFIG.gridRows - 1, match.heroR + away.dr));
          const nc = Math.max(0, Math.min(GAME_CONFIG.gridCols - 1, match.heroC + away.dc));
          if (!getEnemyAt(nr, nc)) {
            match.heroR = nr;
            match.heroC = nc;
          }
        }

        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
        match.score += 12;
        const toPos = getCellCenter(match.heroR, match.heroC);
        const evadeFacing = match.heroFacing;
        scheduleVisual(0, () => {
          setHeroPose("dash", 220, { fromX: fromPos.x, fromY: fromPos.y, toX: toPos.x, toY: toPos.y, dir: evadeFacing, jumpHeight: 22 });
          SoundEngine.triggerEventSound("dash", hero.soundPitch);
        });
        scheduleVisual(50, () => spawnAfterimage(hero.id, fromPos.x - 24, fromPos.y - 44, evadeFacing));
        scheduleVisual(160, () => {
          spawnShockwave(toPos.x, toPos.y, hero.slashColor, 38);
          spawnFloatingText(`${evadeDesc}!`, toPos.x, toPos.y - 32, hero.slashColor, false);
        });
        turnNotes.push(`${evadeDesc}(${match.heroR + 1}행 ${match.heroC + 1}열 · MP +1)`);
      }
    } else {
      return false;
    }

    // 영웅 이동 후 전술 수정 & 바닥 특수 타일 효과 처리
    tryConsumeHeroCrystal(turnNotes);
    const landedTile = getSpecialTileAt(match.heroR, match.heroC);
    if (landedTile) {
      if (landedTile.type === "spike" && (match.heroR !== heroStartR || match.heroC !== heroStartC)) {
        if (hero.id === "slime") {
          const acidHeal = Math.min(match.heroMaxHp - match.heroHp, 4);
          if (acidHeal > 0) match.heroHp += acidHeal;
          turnNotes.push("산성 웅덩이 흡수(+4 HP)");
        } else if (!hasRelic("spikeGreaves")) {
          match.heroHp = Math.max(0, match.heroHp - GAME_CONFIG.heroSpikeStepDmg);
          turnNotes.push(`가시 함정 밟음(-${GAME_CONFIG.heroSpikeStepDmg} HP)`);
          const hpPos = getCellCenter(match.heroR, match.heroC);
          scheduleVisual(180, () => {
            visual.displayHeroHp = match.heroHp;
            spawnFloatingText(`함정 -${GAME_CONFIG.heroSpikeStepDmg}`, hpPos.x, hpPos.y - 28, "#f43f5e", false);
          });
        }
      } else if (landedTile.type === "heal") {
        const stageHealTile = stage.stageNumber === 1 ? 9 : GAME_CONFIG.healTileAmt;
        const healAmt = Math.min(match.heroMaxHp - match.heroHp, stageHealTile);
        if (healAmt > 0) {
          match.heroHp += healAmt;
          turnNotes.push(`치유의 샘(+${healAmt} HP)`);
          const hpPos = getCellCenter(match.heroR, match.heroC);
          scheduleVisual(190, () => {
            visual.displayHeroHp = match.heroHp;
            spawnFloatingText(`샘 +${healAmt}HP`, hpPos.x, hpPos.y - 28, "#22c55e", false);
          });
        }
      }
    }

    // 히든 영웅(성각 여우 루미나) 3수 공명 패시브: 매 3번째 행동마다 전체 성뢰 낙하 + MP+1
    if (hero.id === "celestialFox") {
      match.foxResonance += 1;
      const aliveForRes = getAliveEnemies();
      if (match.foxResonance >= 3 && aliveForRes.length > 0) {
        match.foxResonance = 0;
        match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
        turnNotes.push("✦성각 공명 3/3! 전체 성뢰 +8 & MP+1");
        const resTargets = aliveForRes.map((e) => {
          e.hp = Math.max(0, e.hp - 8);
          match.score += 32;
          return { uid: e.uid, hpAfter: e.hp, pos: getCellCenter(e.r, e.c) };
        });
        scheduleVisual(ultCutinTriggered ? 1360 : 205, () => {
          resTargets.forEach((rt) => {
            applyEnemyHitVisual(rt.uid, rt.hpAfter, 150);
            spawnMeteor(rt.pos.x, rt.pos.y, "#e879f9");
            spawnFloatingText("성뢰 -8", rt.pos.x, rt.pos.y - 30, "#f0abfc", false);
          });
        });
      }
    }

    // 적 처치 보너스: 고양이 학살 본능(MP+1) 및 흡혈 송곳니
    const slainCountNow = [...prevAliveUids].filter((uid) => {
      const e = match.enemies.find((x) => x.uid === uid);
      return e && e.hp <= 0;
    }).length;
    if (slainCountNow > 0 && hero.id === "cat") {
      match.heroMp = Math.min(GAME_CONFIG.maxMp, match.heroMp + 1);
      turnNotes.push("학살 본능(MP+1)");
    }

    // 보스 2페이즈 각성 체크
    const bossAwakened = checkBossPhase2Trigger(turnNotes);
    if (bossAwakened) {
      const bPos = getCellCenter(bossAwakened.r, bossAwakened.c);
      scheduleVisual(ultCutinTriggered ? 1380 : 210, () => {
        const bev = visual.enemyVisuals.get(bossAwakened.uid);
        if (bev) bev.phase2 = true;
        visual.shakeMs = 260;
        visual.shakeAmp = 6;
        spawnShockwave(bPos.x, bPos.y, "#f43f5e", 72);
        spawnFloatingText("★ 2페이즈 광폭화! ★", bPos.x, bPos.y - 44, "#f43f5e", true);
      });
    }

    // 처치 흡혈 유물 (vampireFang) 적용
    if (hasRelic("vampireFang")) {
      const slainCount = [...prevAliveUids].filter((uid) => {
        const e = match.enemies.find((x) => x.uid === uid);
        return e && e.hp <= 0;
      }).length;
      if (slainCount > 0) {
        const vampHeal = Math.min(match.heroMaxHp - match.heroHp, slainCount * 6);
        if (vampHeal > 0) {
          match.heroHp += vampHeal;
          turnNotes.push(`흡혈 송곳니(+${vampHeal} HP)`);
          const hpPos = getCellCenter(match.heroR, match.heroC);
          const hpAfterVamp = match.heroHp;
          scheduleVisual(ultCutinTriggered ? 1320 : 180, () => {
            visual.displayHeroHp = hpAfterVamp;
            spawnFloatingText(`흡혈 +${vampHeal}`, hpPos.x, hpPos.y - 24, "#fb7185", false);
          });
        }
      }
    }

    // 스테이지 클리어 / 최종 승리 판정
    const clearResult = checkStageClearOrVictory(turnNotes, ultCutinTriggered);
    if (clearResult.ended || clearResult.stageCleared) {
      return true;
    }

    // Beat 2: 생존한 다수 적들의 순차 응수 & 이동
    const aliveEnemies = getAliveEnemies();
    const hx = getCellCenter(match.heroR, match.heroC);
    let dodgedThisTurn = false;
    let tookUnguardedDamage = false;
    let lastHitCause = `Stage ${stage.stageNumber} 전투 불능`;
    const beatBaseDelay = ultCutinTriggered ? 2250 : 300;
    let maxScheduledBeatEnd = beatBaseDelay;

    if (!persisted.settings.reduceMotion && !ultCutinTriggered) {
      scheduleVisual(0, () => {
        visual.turnPhaseState = "PLAYER_ACT";
        updateTurnPhaseDOM();
      });
    }

    aliveEnemies.forEach((enemy, idx) => {
      if (match.heroHp <= 0 || enemy.hp <= 0) return;

      const beatDelay = beatBaseDelay + idx * 125;
      maxScheduledBeatEnd = Math.max(maxScheduledBeatEnd, beatDelay + 210);
      const pat = getEnemyPatternObj(enemy);
      const ex = getCellCenter(enemy.r, enemy.c);
      const enemyAtkDir = match.heroC >= enemy.c ? 1 : -1;

      scheduleVisual(beatDelay - 15, () => {
        visual.turnPhaseState = "ENEMY_ACT";
        visual.activeEnemyUid = enemy.uid;
        updateTurnPhaseDOM(`2. 적군 턴 · [${enemy.name}]`);
        if (pat && pat.type !== "stunned") {
          spawnFloatingText(pat.label, ex.x, ex.y - 44, "#fde047", false);
        }
      });

      if (brokeEnemyUids.has(enemy.uid)) {
        enemy.stunned = true;
        enemy.patternIndex += 1;
        return;
      }
      if (pat.type === "stunned") {
        enemy.stunned = false;
        enemy.patternIndex += 1;
        turnNotes.push(`[${enemy.name}] 기절 회복`);
        return;
      }
      if (pat.type === "charge") {
        enemy.patternIndex += 1;
        scheduleVisual(beatDelay, () => {
          setEnemyPose(enemy.uid, "guard", 200, { dir: enemyAtkDir });
          spawnShockwave(ex.x, ex.y, "#facc15", 36);
        });
        return;
      }

      const scaledDmg = getScaledPatternDmg(pat);
      const heroInDanger = enemy.dangerCells.some((pt) => pt.r === match.heroR && pt.c === match.heroC);
      const distToHero = manhattanDist(match.heroR, match.heroC, enemy.r, enemy.c);

      if (pat.type === "guard" && (actionType === "attack" || actionType === "skill") && distToHero <= 2) {
        let recoil = scaledDmg;
        if (playerGuarding) recoil = Math.max(1, Math.round(recoil * 0.3));
        match.heroHp = Math.max(0, match.heroHp - recoil);
        const hpNow = match.heroHp;
        lastHitCause = `Stage ${stage.stageNumber} ${enemy.name} 반격`;
        turnNotes.push(`[${enemy.name}] 방패 반격(${recoil})`);
        scheduleVisual(beatDelay, () => {
          setEnemyPose(enemy.uid, "guard", 190, { dir: enemyAtkDir });
        });
        scheduleVisual(beatDelay + 70, () => {
          visual.displayHeroHp = hpNow;
          visual.heroHitFlashMs = 120;
          setHeroPose("hurt", 180, { dir: enemyAtkDir });
          spawnFloatingText(`반격 -${recoil}`, hx.x, hx.y - 30, "#fb7185", false);
          SoundEngine.triggerEventSound("enemyHit");
        });
      } else if (heroInDanger && scaledDmg > 0) {
        let incoming = scaledDmg;
        const baseGuardRatio = hasRelic("ironAegis") ? 0.85 : GAME_CONFIG.guardDamageReduction;
        const guardRatio = hero.id === "celestialFox" ? Math.max(baseGuardRatio, 0.75) : baseGuardRatio;
        let parryTriggered = false;
        let parryDmg = 0;

        if (playerGuarding) {
          incoming = Math.max(1, Math.round(incoming * (1 - guardRatio)));
          if (distToHero <= 1 || hero.id === "celestialFox") {
            parryTriggered = true;
            parryDmg = hero.guardReflectDmg + (hasRelic("flameBlade") ? 6 : 0) + (hasRelic("ironAegis") ? 8 : 0);
            enemy.hp = Math.max(0, enemy.hp - parryDmg);
            match.score += parryDmg * 4 + 18;
            turnNotes.push(hero.id === "celestialFox" && distToHero > 1 ? `시공 반사(${parryDmg})` : `패링 반격(${parryDmg})`);
            if (hero.id === "otter" && distToHero <= 1 && enemy.hp > 0) {
              const pDir = getCardinalStepToward(match.heroR, match.heroC, enemy.r, enemy.c);
              applyKnockback2D(enemy, pDir.dr, pDir.dc, 1, turnNotes);
            }
          }
        }

        if (hero.id === "otter" && match.tidalShield > 0 && incoming > 0) {
          match.tidalShield -= 1;
          incoming = Math.max(1, incoming - 3);
          getAliveEnemies().forEach((other) => {
            if (manhattanDist(other.r, other.c, match.heroR, match.heroC) <= 1) {
              other.hp = Math.max(0, other.hp - 6);
              match.score += 18;
            }
          });
          turnNotes.push("해류 철갑 반격(-3피해·인접6)");
        }

        match.heroHp = Math.max(0, match.heroHp - incoming);
        if (!playerGuarding && incoming > 0) tookUnguardedDamage = true;
        const heroHpNow = match.heroHp;
        const enemyHpNow = enemy.hp;
        lastHitCause =
          pat.type === "heavy" || pat.type === "breath" || pat.type === "meteor"
            ? `Stage ${stage.stageNumber} ${enemy.name} 강공격 피격`
            : `Stage ${stage.stageNumber} ${enemy.name} 피격`;
        turnNotes.push(`[${enemy.name}] 피격(${incoming})`);

        scheduleVisual(beatDelay, () => {
          setEnemyPose(enemy.uid, pat.type === "breath" || pat.type === "meteor" ? "skill" : "attack", 240, { dir: enemyAtkDir });
          if (pat.type === "breath") {
            spawnBreathBeam(ex.x, ex.y, hx.x, hx.y, "#f43f5e");
          } else if (pat.type === "meteor") {
            enemy.dangerCells.forEach((pt) => {
              const mp = getCellCenter(pt.r, pt.c);
              spawnMeteor(mp.x, mp.y, "#f43f5e");
            });
          } else if (distToHero > 1) {
            spawnProjectile(ex.x, ex.y, hx.x, hx.y, "#f43f5e", 12);
          }
        });

        scheduleVisual(beatDelay + 95, () => {
          visual.displayHeroHp = heroHpNow;
          visual.heroHitFlashMs = 150;
          visual.shakeMs = playerGuarding ? 90 : 180;
          visual.shakeAmp = playerGuarding ? 2.5 : 4.8;
          spawnSlashArc(hx.x, hx.y, enemyAtkDir, "#f43f5e", 34);
          spawnSparks(hx.x, hx.y, enemyAtkDir, 10, "#f43f5e", 1.0);
          spawnFloatingText(`-${incoming}`, hx.x, hx.y - 30, "#ef4444", !playerGuarding);

          if (parryTriggered) {
            applyEnemyHitVisual(enemy.uid, enemyHpNow, 150);
            setHeroPose("parry", 220, { dir: -enemyAtkDir });
            setEnemyPose(enemy.uid, "hurt", 180, { dir: -enemyAtkDir });
            spawnSlashArc(ex.x, ex.y, -enemyAtkDir, "#38bdf8", 34);
            spawnFloatingText(`패링 -${parryDmg}!`, ex.x, ex.y - 34, "#38bdf8", true);
            SoundEngine.triggerEventSound("parry");
          } else if (!playerGuarding) {
            setHeroPose("hurt", 200, { dir: enemyAtkDir });
            SoundEngine.triggerEventSound("enemyHit");
          }
        });
      } else if (scaledDmg > 0 && enemy.dangerCells.length > 0) {
        const wasThreatened = dangerBeforeTurn.has(cellKey(heroStartR, heroStartC));
        const movedOut = match.heroR !== heroStartR || match.heroC !== heroStartC || dodgedByUlt;
        if (wasThreatened && movedOut && !dodgedThisTurn) {
          dodgedThisTurn = true;
          match.dodgeCount += 1;
          match.score += 35;
          if (hasRelic("galeBoots")) {
            match.heroHp = Math.min(match.heroMaxHp, match.heroHp + 8);
          }
          if (match.dodgeCount >= 5) unlockAchievement("dodgeFive");
          turnNotes.push(`위험 타일 회피!(+35점${hasRelic("galeBoots") ? ", +8 HP" : ""})`);
          const hpNow = match.heroHp;
          scheduleVisual(beatDelay + 70, () => {
            visual.displayHeroHp = hpNow;
            spawnFloatingText("MISS! 회피 +35", hx.x, hx.y - 32, "#22c55e", false);
            SoundEngine.triggerEventSound("dodge");
          });
        }
      }

      // 적이 살아있고 사거리/정렬이 필요하면 영웅 쪽으로 1칸 이동 추격 (대각선 고착 방지)
      const desiredDist = enemy.id === "darkMage" ? 3 : 1;
      const curDist = manhattanDist(match.heroR, match.heroC, enemy.r, enemy.c);
      if (enemy.hp > 0 && !enemy.stunned && curDist > desiredDist) {
        const primaryStep = getCardinalStepToward(enemy.r, enemy.c, match.heroR, match.heroC);
        const altStep =
          primaryStep.dr !== 0
            ? { dr: 0, dc: match.heroC > enemy.c ? 1 : match.heroC < enemy.c ? -1 : 0 }
            : { dr: match.heroR > enemy.r ? 1 : match.heroR < enemy.r ? -1 : 0, dc: 0 };
        const candidates = altStep.dr !== 0 || altStep.dc !== 0 ? [primaryStep, altStep] : [primaryStep];

        for (let ci = 0; ci < candidates.length; ci += 1) {
          const stp = candidates[ci];
          const nr = enemy.r + stp.dr;
          const nc = enemy.c + stp.dc;
          const occupied = (nr === match.heroR && nc === match.heroC) || Boolean(getEnemyAt(nr, nc, enemy.uid));
          if (!occupied && nr >= 0 && nr < GAME_CONFIG.gridRows && nc >= 0 && nc < GAME_CONFIG.gridCols) {
            const fromPos = getCellCenter(enemy.r, enemy.c);
            enemy.r = nr;
            enemy.c = nc;
            const toPos = getCellCenter(nr, nc);
            scheduleVisual(beatDelay + 170, () => {
              setEnemyPose(enemy.uid, "move", 190, { fromX: fromPos.x, fromY: fromPos.y, toX: toPos.x, toY: toPos.y, dir: stp.dc || enemy.facing, jumpHeight: 13 });
            });
            break;
          }
        }
      }

      enemy.patternIndex += 1;
    });

    // 패링 등으로 적이 죽어 스테이지가 클리어됐는지 재확인
    const postBeat2Clear = checkStageClearOrVictory(turnNotes, ultCutinTriggered);
    if (postBeat2Clear.ended || postBeat2Clear.stageCleared) {
      return true;
    }

    if (match.heroHp <= 0) {
      finishMatch("DEFEAT", lastHitCause);
      return true;
    }

    if (playerOffensiveSuccess || dodgedThisTurn) {
      match.comboCount += 1;
      match.score += Math.min(5, match.comboCount) * 10;
    } else if (tookUnguardedDamage) {
      match.comboCount = 0;
    }

    match.turn += 1;
    match.stageTurnCounter += 1;
    if ((stage.stageNumber === 3 || stage.stageNumber === 5) && match.stageTurnCounter === 5 && (!match.tacticalCrystal || !match.tacticalCrystal.active)) {
      const candidates = [
        { r: 2, c: 5 },
        { r: 1, c: 6 },
        { r: 3, c: 6 }
      ];
      const openCell = candidates.find((pt) => !(pt.r === match.heroR && pt.c === match.heroC) && !getEnemyAt(pt.r, pt.c));
      if (openCell) {
        match.tacticalCrystal = { r: openCell.r, c: openCell.c, active: true };
        turnNotes.push("💎보스전 전술 수정 재생성!");
      }
    }
    refreshAllEnemyTelegraphs();
    const nextTurnNum = match.turn;
    scheduleVisual(maxScheduledBeatEnd, () => {
      visual.turnPhaseState = "PLAYER_WAIT";
      visual.activeEnemyUid = null;
      visual.turnBanner = {
        text: `TURN ${nextTurnNum} · PLAYER PHASE`,
        color: "#38bdf8",
        lifeMs: 520,
        maxLifeMs: 520
      };
      updateTurnPhaseDOM();
    });
    if (turnClip) {
      turnClip.durationMs = Math.max(turnClip.durationMs, maxScheduledBeatEnd + 160);
    }
    match.lastLog = `[턴 ${match.turn - 1}] ${turnNotes.join(" · ")}`;
    syncAllUI();
    return true;
    } finally {
      recordingClip = null;
      commitVisualClip(turnClip);
    }
  }

  function handleTurnTimeout() {
    if (match.phase !== "PLAYING") return;
    flushVisualTimeline();
    const stage = getCurrentStage();
    const primary = findPrimaryTarget(false);
    const tpl = primary ? ENEMY_TEMPLATES[primary.id] : ENEMY_TEMPLATES.goblin;
    const timeoutDmg = Math.round(tpl.timeoutDmg * GAME_CONFIG.enemyAtkMultiplier);
    match.heroHp = Math.max(0, match.heroHp - timeoutDmg);
    match.turnRemainingMs = GAME_CONFIG.turnTimeLimitMs;
    match.commandBuffer = [];
    match.turn += 1;
    getAliveEnemies().forEach((e) => {
      e.patternIndex += 1;
      e.stunned = false;
    });
    refreshAllEnemyTelegraphs();

    const hx = getCellCenter(match.heroR, match.heroC);
    if (!persisted.settings.reduceMotion) {
      visual.displayHeroHp = match.heroHp;
      visual.heroHitFlashMs = 180;
      visual.shakeMs = 160;
      visual.shakeAmp = 4;
      setHeroPose("hurt", 200, { dir: -match.heroFacing });
    }
    spawnFloatingText(`시간초과 -${timeoutDmg}`, hx.x, hx.y - 32, "#ef4444", true);
    SoundEngine.triggerEventSound("enemyHit");

    if (match.heroHp <= 0) {
      finishMatch("DEFEAT", `Stage ${stage.stageNumber} 턴 제한 시간 초과 기습 피해`);
      return;
    }

    match.lastLog = `턴 제한 12초 초과! [${stage.name}] 적의 기습으로 ${timeoutDmg} 피해를 입었습니다.`;
    syncAllUI();
  }

  /* =========================================================================
   * 10. 일시정지 · 포커스 보호 · 옵션 토글 · 저장소 초기화
   * ========================================================================= */
  function togglePause() {
    if (match.phase === "PLAYING" || match.phase === "REWARD" || match.phase === "STAGE_CLEAR") {
      match.pausedReturnPhase = match.phase;
      match.phase = "PAUSED";
      match.lastLog = `일시정지됨 — 남은 턴 시간 ${(match.turnRemainingMs / 1000).toFixed(1)}초에서 멈췄습니다.`;
      syncAllUI();
    } else if (match.phase === "PAUSED") {
      match.phase = match.pausedReturnPhase || "PLAYING";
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
      if (match.phase === "STAGE_CLEAR") {
        if (match.stageIndex >= STAGES.length - 1) {
          clearVisualEffectsImmediately();
          finishMatch("VICTORY", `Stage 5 심연의 암흑룡 격파 (남은 체력 ${match.heroHp})`);
        } else {
          clearVisualEffectsImmediately();
          match.phase = "REWARD";
          const clearedStage = getCurrentStage();
          match.lastLog = `Stage ${clearedStage.stageNumber} [${clearedStage.name}] 돌파! 유물 3개 중 1개를 선택하세요 (1·2·3 또는 클릭).`;
        }
      } else {
        clearVisualEffectsImmediately();
      }
    }
    savePersistedData(persisted);
    syncAllUI();
  }

  function applyScreenModeDOM() {
    const isCockpit = visual.screenMode === "cockpit";
    const isWide = visual.screenMode === "wide";
    const isTheater = visual.screenMode === "theater";
    const isExpandedConsole = isCockpit || isTheater;
    if (!isExpandedConsole) {
      visual.cockpitDrawerOpen = false;
    }

    document.body.classList.toggle("screen-cockpit", isCockpit);
    document.body.classList.toggle("screen-wide", isWide);
    document.body.classList.toggle("screen-theater", isTheater);
    document.body.classList.toggle("cockpit-drawer-open", isExpandedConsole && visual.cockpitDrawerOpen);

    if (dom.btnCockpitMode) {
      dom.btnCockpitMode.textContent = isCockpit ? "부분 전체화면 해제 (G)" : "부분 전체화면 (G)";
      dom.btnCockpitMode.setAttribute("aria-pressed", isCockpit ? "true" : "false");
    }
    if (dom.btnDeckCockpit) {
      dom.btnDeckCockpit.textContent = isCockpit ? "⛶ 기본 화면 복귀 (G)" : "⛶ 조작 전체화면 (G)";
      dom.btnDeckCockpit.setAttribute("aria-pressed", isCockpit ? "true" : "false");
    }
    if (dom.btnCockpitRules) {
      dom.btnCockpitRules.hidden = !isExpandedConsole;
      dom.btnCockpitRules.setAttribute("aria-expanded", isExpandedConsole && visual.cockpitDrawerOpen ? "true" : "false");
      dom.btnCockpitRules.textContent = visual.cockpitDrawerOpen ? "규칙·전적 닫기 (I)" : "규칙·전적 (I)";
    }
    if (dom.btnScreenMode) {
      const label = isCockpit
        ? "화면: 부분 전체화면 (F)"
        : isWide
        ? "화면: 와이드 확대 (F)"
        : isTheater
        ? "화면: 전체화면 몰입 (F)"
        : "화면: 기본 (F)";
      dom.btnScreenMode.textContent = label;
      dom.btnScreenMode.setAttribute("aria-pressed", visual.screenMode !== "normal" ? "true" : "false");
    }
  }

  function setScreenMode(nextMode) {
    visual.screenMode = nextMode;
    if (nextMode !== "cockpit" && nextMode !== "theater") {
      visual.cockpitDrawerOpen = false;
    }
    applyScreenModeDOM();

    if (visual.screenMode === "theater") {
      try {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          const p = document.documentElement.requestFullscreen();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } catch (_e) {}
    } else if (document.fullscreenElement && document.exitFullscreen) {
      try {
        const p = document.exitFullscreen();
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch (_e) {}
    }

    const modeName =
      visual.screenMode === "cockpit"
        ? "부분 전체화면 (조작 포함)"
        : visual.screenMode === "wide"
        ? "와이드 확대"
        : visual.screenMode === "theater"
        ? "전체화면 몰입 (조작 포함)"
        : "기본";
    match.lastLog = `화면 크기를 [${modeName}] 모드로 전환했습니다.`;
    renderBattleStage();
    syncAllUI();
  }

  function toggleCockpitMode() {
    setScreenMode(visual.screenMode === "cockpit" ? "normal" : "cockpit");
  }

  function toggleCockpitDrawer() {
    if (visual.screenMode !== "cockpit" && visual.screenMode !== "theater") return;
    visual.cockpitDrawerOpen = !visual.cockpitDrawerOpen;
    applyScreenModeDOM();
  }

  function cycleScreenMode() {
    const order = ["normal", "cockpit", "wide", "theater"];
    const nextIdx = (order.indexOf(visual.screenMode) + 1) % order.length;
    setScreenMode(order[nextIdx]);
  }

  function updateTurnPhaseDOM(customEnemyText = null) {
    if (!dom.phaseStepPlayer || !dom.phaseStepEnemy) return;
    dom.phaseStepPlayer.className = "phase-pill";
    dom.phaseStepEnemy.className = "phase-pill";

    if (match.phase === "READY") {
      dom.phaseStepPlayer.classList.add("is-active");
      dom.phaseStepPlayer.textContent = "1. 아군 출격 대기";
      dom.phaseStepEnemy.textContent = "2. 적군 턴 예고 대기";
    } else if (match.phase === "PAUSED") {
      dom.phaseStepPlayer.classList.add("is-active");
      dom.phaseStepPlayer.textContent = "1. 일시정지 중";
      dom.phaseStepEnemy.textContent = "2. 적군 턴 정지됨";
    } else if (match.phase === "STAGE_CLEAR") {
      dom.phaseStepPlayer.classList.add("is-ult-active");
      dom.phaseStepPlayer.textContent = "★ STAGE CLEAR! ★";
      dom.phaseStepEnemy.textContent =
        match.stageIndex >= STAGES.length - 1 ? "승리 결과 집계 중..." : "잠시 후 유물 선택 오픈...";
    } else if (match.phase === "REWARD") {
      dom.phaseStepPlayer.classList.add("is-ult-active");
      dom.phaseStepPlayer.textContent = "유물 3택 1 보상 중";
      dom.phaseStepEnemy.textContent = "다음 스테이지 준비";
    } else if (match.phase === "VICTORY" || match.phase === "DEFEAT") {
      dom.phaseStepPlayer.classList.add(match.phase === "VICTORY" ? "is-ult-active" : "is-enemy-active");
      dom.phaseStepPlayer.textContent = match.phase === "VICTORY" ? "스테이지 정복 완료!" : "전투 종료 (패배)";
      dom.phaseStepEnemy.textContent = "R / Enter로 재시작";
    } else if (visual.turnPhaseState === "ULT_CUTIN") {
      dom.phaseStepPlayer.classList.add("is-ult-active");
      dom.phaseStepPlayer.textContent = "★ 컷인 초필살기 발동 ★";
      dom.phaseStepEnemy.textContent = "2. 적군 피격 응수 대기";
    } else if (visual.turnPhaseState === "ENEMY_ACT") {
      dom.phaseStepPlayer.textContent = "1. 아군 행동 완료";
      dom.phaseStepEnemy.classList.add("is-enemy-active");
      dom.phaseStepEnemy.textContent = customEnemyText || "2. 적군 순차 행동 중!";
    } else if (visual.turnPhaseState === "PLAYER_ACT") {
      dom.phaseStepPlayer.classList.add("is-active");
      dom.phaseStepPlayer.textContent = "1. 아군 전술 실행 중";
      dom.phaseStepEnemy.textContent = "2. 적군 예고 응수 대기";
    } else {
      dom.phaseStepPlayer.classList.add("is-active");
      dom.phaseStepPlayer.textContent = `1. 아군 턴 (턴 ${match.turn} 명령 대기)`;
      dom.phaseStepEnemy.textContent = `2. 적 ${getAliveEnemies().length}체 예고 응수`;
    }

    if (dom.hudCombo) {
      dom.hudCombo.textContent = `전술 콤보 ${match.comboCount}`;
    }
    if (dom.hudRelicChips) {
      dom.hudRelicChips.textContent =
        match.relics.length > 0 ? `유물: ${match.relics.map((r) => r.name).join(" · ")}` : "유물 미장착";
    }
  }

  function resetPersistedStorage() {
    const freshDefaults = getDefaultPersistedData();
    freshDefaults.settings.muted = persisted.settings.muted;
    freshDefaults.settings.reduceMotion = persisted.settings.reduceMotion;
    persisted = freshDefaults;
    savePersistedData(persisted);
    storageStatus = { code: "default", message: "저장 데이터를 기본값으로 초기화했습니다." };

    match = createFreshMatchState("READY");
    clearVisualEffectsImmediately();
    match.lastLog = "보존 기록과 현재 판 상태가 모두 기본값으로 초기화되었습니다.";
    renderHeaderMascot();
    buildHeroRosterCards();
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
          <td>Stage ${item.stageReached} / ${item.turns}턴</td>
          <td>${escapeHtml(item.reason)}</td>
        </tr>`
      )
      .join("");
  }

  function renderAchievements() {
    dom.achievementStrip.innerHTML = ACHIEVEMENTS.map((ach) => {
      const unlocked = persisted.achievements.includes(ach.id);
      return `<div class="ach-chip ${unlocked ? "is-unlocked" : ""}" title="${escapeHtml(ach.desc)}">${
        unlocked ? "★ " : "○ "
      }${escapeHtml(ach.label)}</div>`;
    }).join("");
  }

  function renderRelicChoices() {
    dom.relicChoices.innerHTML = "";
    match.rewardChoices.forEach((relic, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "relic-card";
      btn.dataset.relicIndex = String(idx);
      btn.innerHTML = `
        <span class="relic-card-top">
          <span class="key-cap">${idx + 1}</span>
          <strong>${escapeHtml(relic.name)}</strong>
        </span>
        <span><b>${escapeHtml(relic.badge)}</b> · ${escapeHtml(relic.desc)}</span>
      `;
      btn.addEventListener("click", () => chooseRelic(idx));
      dom.relicChoices.appendChild(btn);
    });
  }

  function syncAllUI() {
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const selectedHero = getSelectedHero();
    const aliveEnemies = getAliveEnemies();

    document.body.classList.toggle("reduce-motion", persisted.settings.reduceMotion);
    applyScreenModeDOM();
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
        ? `진행 중 · Stage ${match.stageIndex + 1}`
        : "포커스 보호 · 대기";
    } else if (match.phase === "STAGE_CLEAR") {
      dom.stateBadge.classList.add("state-reward");
      dom.stateBadge.textContent =
        match.stageIndex >= STAGES.length - 1 ? "보스 격파 · 승리 연출 중" : "스테이지 클리어 · 보상 준비";
    } else if (match.phase === "REWARD") {
      dom.stateBadge.classList.add("state-reward");
      dom.stateBadge.textContent = "유물 선택 (3택 1)";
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

    dom.hudWave.textContent = `${match.stageIndex + 1} / ${STAGES.length}`;
    dom.hudEnemies.textContent = String(aliveEnemies.length);
    dom.hudRelics.textContent = `${match.relics.length}개`;
    dom.hudTurn.textContent = String(match.turn);
    dom.hudActions.textContent = String(match.actionCount);
    dom.hudScore.textContent = String(match.score);
    updateTimerDOM();

    dom.overlayCard.classList.toggle("is-reward-mode", match.phase === "REWARD");
    if (match.phase === "PLAYING" || match.phase === "STAGE_CLEAR") {
      dom.stageOverlay.hidden = true;
      dom.relicChoices.hidden = true;
      dom.overlayActions.hidden = false;
    } else if (match.phase === "REWARD") {
      dom.stageOverlay.hidden = false;
      dom.overlayKicker.textContent = `STAGE ${match.stageIndex + 1} CLEARED · RELIC REWARD`;
      dom.overlayTitle.textContent = "유물 강화 3택 1 (다음 스테이지 돌입)";
      dom.overlayDesc.textContent = "원하는 유물을 클릭하거나 숫자 키 1 · 2 · 3으로 선택하세요 (+18 HP 회복 포함).";
      dom.relicChoices.hidden = false;
      dom.overlayActions.hidden = true;
      renderRelicChoices();
    } else {
      dom.stageOverlay.hidden = false;
      dom.relicChoices.hidden = true;
      dom.overlayActions.hidden = false;
      if (match.phase === "READY") {
        dom.overlayKicker.textContent = "5×12 SOLO ROGUELITE ARENA";
        dom.overlayTitle.textContent = `[${selectedHero.name}] 출격 준비 완료`;
        dom.overlayDesc.textContent = `${selectedHero.originTag}·${selectedHero.category} — ↑↓←→로 2D 타일을 누비며 5스테이지 보스를 정복하세요.`;
        dom.btnOverlayPrimary.textContent = "▶ 선택한 영웅으로 전투 시작 (Enter)";
      } else if (match.phase === "PAUSED") {
        dom.overlayKicker.textContent = "GAME PAUSED";
        dom.overlayTitle.textContent = "전투가 일시정지되었습니다";
        dom.overlayDesc.textContent = `Stage ${match.stageIndex + 1} · 턴 ${match.turn} · 남은 시간 ${(
          match.turnRemainingMs / 1000
        ).toFixed(1)}초 상태로 멈춰 있습니다.`;
        dom.btnOverlayPrimary.textContent = "▶ 멈춘 시점부터 재개하기 (Enter / P)";
      } else if (match.phase === "VICTORY") {
        dom.overlayKicker.textContent = match.justUnlockedHidden ? "HIDDEN HERO UNLOCKED · 성공" : "DUNGEON CONQUERED · 성공";
        dom.overlayTitle.textContent = `승리! 최종 점수 ${match.score}점 달성`;
        dom.overlayDesc.textContent = match.justUnlockedHidden
          ? `4영웅 모두 정복 완료! 히든 5번째 영웅 [성각 여우 루미나]가 해금되었습니다!`
          : `${hero.name} 영웅 + 유물 ${match.relics.length}개로 ${match.turn}턴(${(
              match.elapsedMs / 1000
            ).toFixed(1)}초) 만에 5스테이지를 완주했습니다!`;
        dom.btnOverlayPrimary.textContent = "↻ 새 판 다시 시작하기 (Enter / R)";
      } else {
        dom.overlayKicker.textContent = "CHALLENGE FAILED · 실패";
        dom.overlayTitle.textContent = `패배 — ${match.endReason}`;
        dom.overlayDesc.textContent = `도달 Stage ${match.stageIndex + 1}/5 · 점수 ${match.score}점 · 다시 시작하면 현재 판 상태가 초기화됩니다.`;
        dom.btnOverlayPrimary.textContent = "↻ 새 판 다시 시작하기 (Enter / R)";
      }
    }

    const activeHero = match.phase === "READY" ? selectedHero : hero;
    const passiveSummary = match.phase === "PLAYING" ? getHeroPassiveBadgeText(activeHero) : activeHero.passiveName;
    dom.battleLogText.textContent = match.lastLog;
    const relicTags = match.relics.length ? ` · 유물 ${match.relics.map((r) => r.name).join(",")}` : "";
    dom.selectedHeroSummary.textContent = `선택: ${selectedHero.name} [${passiveSummary}] (${match.heroR + 1}행 ${match.heroC + 1}열)${
      match.backstabReady ? " [급습 대기]" : ""
    }${relicTags}`;

    const cards = dom.heroRoster.querySelectorAll(".hero-card");
    const hiddenUnlocked = isHiddenHeroUnlocked();
    cards.forEach((card) => {
      const hDef = HEROES.find((h) => h.id === card.dataset.heroId);
      const locked = Boolean(hDef && hDef.hidden && !hiddenUnlocked);
      card.setAttribute("aria-checked", !locked && card.dataset.heroId === persisted.selectedHeroId ? "true" : "false");
    });

    const filled = "◆".repeat(match.heroMp);
    const empty = "◇".repeat(Math.max(0, GAME_CONFIG.maxMp - match.heroMp));
    dom.mpIndicator.textContent = `마나(MP): ${filled}${empty} (${match.heroMp} / ${GAME_CONFIG.maxMp})`;

    const atkVal = activeHero.attackDmg + (hasRelic("flameBlade") ? 6 : 0);
    const primedInfo = match.phase === "PLAYING" ? getPrimedComboInfo(match.commandBuffer, match.heroMp) : { primed: false, partialText: null };
    if (dom.hudCommandChain) {
      dom.hudCommandChain.classList.toggle("is-primed", Boolean(primedInfo.primed));
      if (primedInfo.primed) {
        dom.hudCommandChain.textContent = `★ 콤보 준비: [${primedInfo.nextKey}] → ${primedInfo.combo.name}!`;
      } else if (primedInfo.partialText) {
        dom.hudCommandChain.textContent = primedInfo.partialText;
      } else {
        dom.hudCommandChain.textContent = "커맨드: Z→X · →←X · ↑↓Z · C→Z · ↓→X";
      }
    }

    const attackPrimed = primedInfo.primed && primedInfo.nextAction === "attack";
    dom.cmdAttack.classList.toggle("combo-primed", attackPrimed);
    if (dom.cmdAttackName) {
      dom.cmdAttackName.textContent = attackPrimed ? primedInfo.combo.name : activeHero.attackName || "기본 공격";
    }
    dom.cmdAttackDesc.textContent = attackPrimed
      ? `★ 콤보 발동: ${primedInfo.combo.name} (${primedInfo.combo.recipeText})!`
      : `피해 ${atkVal} · ${activeHero.attackDescHint || "MP +1"}`;

    const skillPrimed = primedInfo.primed && primedInfo.nextAction === "skill";
    const skillReady = match.heroMp >= GAME_CONFIG.skillCost || (skillPrimed && match.heroMp >= 1);
    dom.cmdSkill.classList.toggle("skill-ready", skillReady);
    dom.cmdSkill.classList.toggle("combo-primed", skillPrimed);
    if (skillPrimed && match.heroMp >= 1) {
      dom.cmdSkillName.textContent = primedInfo.combo.name;
      dom.cmdSkillBadge.textContent = match.heroMp >= GAME_CONFIG.skillCost ? "COMBO" : "MP 1";
      dom.cmdSkillDesc.textContent = `★ 콤보 (${primedInfo.combo.recipeText}) 오의 폭발!`;
    } else if (match.heroMp >= GAME_CONFIG.skillCost) {
      dom.cmdSkillName.textContent = activeHero.skillName;
      dom.cmdSkillBadge.textContent = "MP 2";
      dom.cmdSkillDesc.textContent = `피해 ${activeHero.skillDmg + (hasRelic("stormCore") ? 10 : 0)} + 넉백(충돌 추가타)`;
    } else {
      dom.cmdSkillName.textContent = "마나 충전";
      dom.cmdSkillBadge.textContent = "MP +2";
      dom.cmdSkillDesc.textContent = `기력 +2 충전 (2 MP 시 ${activeHero.skillName} 개방)`;
    }

    if (dom.cmdGuardName) {
      dom.cmdGuardName.textContent = activeHero.guardName || "방어·집중";
    }
    dom.cmdGuardDesc.textContent = `피해 ${activeHero.id === "celestialFox" ? "75" : hasRelic("ironAegis") ? "85" : "70"}%↓ · +${activeHero.focusHeal} HP · ${activeHero.guardDescHint || "인접 반격"}`;

    const ultReady = match.heroMp >= GAME_CONFIG.ultCost;
    dom.cmdUlt.classList.toggle("ult-ready", ultReady);
    if (ultReady) {
      dom.cmdUltName.textContent = activeHero.ultName;
      dom.cmdUltBadge.textContent = "MP 4";
      dom.cmdUltDesc.textContent = `전체 적 ${activeHero.ultDmg + (hasRelic("stormCore") ? 10 : 0)} 광역 폭발 + 2칸 넉백!`;
    } else {
      dom.cmdUltName.textContent = activeHero.evadeName || "긴급 회피";
      dom.cmdUltBadge.textContent = "MP +1";
      dom.cmdUltDesc.textContent = `${activeHero.evadeDescHint || "백스텝"} (4 MP: ${activeHero.ultName})`;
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
    renderAchievements();

    dom.btnToggleHistory.textContent = dom.historyDrawer.hidden
      ? `플레이 기록 표 보기 (${persisted.runHistory.length}건)`
      : `플레이 기록 표 닫기 (${persisted.runHistory.length}건)`;

    updateTurnPhaseDOM();
    renderHistoryTable();
    renderBattleStage();
  }

  /* =========================================================================
   * 12. 5×12 2D 전술 그리드 · 다중 적 · 특수 타일 · 무기/방패 · VFX 렌더러
   * ========================================================================= */
  function drawHpBar(ctx, x, y, w, h, current, lagCurrent, max, fillColor) {
    ctx.fillStyle = "#020617";
    ctx.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x, y, w, h);
    if (max > 0 && lagCurrent > current) {
      const lagRatio = Math.max(0, Math.min(1, lagCurrent / max));
      ctx.fillStyle = "#fde047";
      ctx.fillRect(x, y, Math.round(w * lagRatio), h);
    }
    const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
    const fillW = Math.round(w * ratio);
    if (fillW > 0) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, fillW, h);
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(x, y, fillW, Math.max(1, Math.floor(h * 0.34)));
    }
  }

  function computeUnitPoseTransform(anim, unitId, clockMs, reduce, isPaused) {
    if (reduce) {
      return { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, tiltRad: 0, stridePx: 0, swingAngle: 0, swingActive: false };
    }
    const dir = anim.dir || 1;
    const pose = anim.pose || "idle";
    const dur = Math.max(1, anim.durationMs || 1);
    const p = Math.max(0, Math.min(1, anim.elapsedMs / dur));

    if (pose === "idle") {
      if (isPaused) {
        return { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, tiltRad: 0, stridePx: 0, swingAngle: 0.1 * dir, swingActive: false };
      }
      const breath = Math.sin(clockMs / (unitId === "slime" ? 200 : 260));
      const ampX = unitId === "slime" ? 0.06 : 0.03;
      const ampY = unitId === "slime" ? 0.065 : 0.04;
      return {
        offsetX: 0,
        offsetY: Math.round(breath * 1.4),
        scaleX: 1 + breath * ampX,
        scaleY: 1 - breath * ampY,
        tiltRad: 0,
        stridePx: 0,
        swingAngle: (-0.2 + breath * 0.08) * dir,
        swingActive: false
      };
    }

    if (pose === "move") {
      const hop = -Math.sin(p * Math.PI) * (anim.jumpHeight || 14);
      const stride = p < 0.85 ? (Math.floor(p * 4) % 2 === 0 ? 2 : -2) : 0;
      const squash = p > 0.85 ? 0.1 * ((p - 0.85) / 0.15) : 0;
      return {
        offsetX: 0,
        offsetY: Math.round(hop),
        scaleX: 1 + squash,
        scaleY: 1 - squash,
        tiltRad: 0.1 * dir * Math.sin(p * Math.PI),
        stridePx: stride,
        swingAngle: -0.15 * dir,
        swingActive: false
      };
    }

    if (pose === "dash") {
      const hop = -Math.sin(p * Math.PI) * (anim.jumpHeight || 30);
      return {
        offsetX: 0,
        offsetY: Math.round(hop),
        scaleX: 1.14,
        scaleY: 0.88,
        tiltRad: 0.22 * dir,
        stridePx: 3,
        swingAngle: -0.5 * dir,
        swingActive: false
      };
    }

    if (pose === "knockback") {
      const hop = -Math.sin(p * Math.PI) * (anim.jumpHeight || 14);
      return {
        offsetX: 0,
        offsetY: Math.round(hop),
        scaleX: 0.92,
        scaleY: 1.08,
        tiltRad: -0.2 * dir * Math.sin(p * Math.PI),
        stridePx: 0,
        swingAngle: -0.25 * dir,
        swingActive: false
      };
    }

    if (pose === "attack" || pose === "skill") {
      const lungeMax = pose === "skill" ? 24 : 20;
      if (p < 0.25) {
        const w = p / 0.25;
        return { offsetX: Math.round(-7 * w * dir), offsetY: 1, scaleX: 0.92, scaleY: 1.08, tiltRad: -0.16 * w * dir, stridePx: 0, swingAngle: (-1.7 * w - 0.2) * dir, swingActive: false };
      }
      if (p < 0.65) {
        const s = (p - 0.25) / 0.4;
        const surge = Math.sin(s * Math.PI * 0.75);
        return { offsetX: Math.round(lungeMax * surge * dir), offsetY: -Math.round(surge * 4), scaleX: 1.14, scaleY: 0.88, tiltRad: 0.2 * dir, stridePx: 2, swingAngle: (-1.9 + s * 2.7) * dir, swingActive: true };
      }
      const r = (p - 0.65) / 0.35;
      return { offsetX: Math.round(lungeMax * 0.6 * (1 - r) * dir), offsetY: 0, scaleX: 1, scaleY: 1, tiltRad: 0.08 * (1 - r) * dir, stridePx: 0, swingAngle: 0.5 * (1 - r) * dir, swingActive: false };
    }

    if (pose === "ultimate") {
      if (p < 0.35) {
        const u = p / 0.35;
        return { offsetX: Math.round(-8 * u * dir), offsetY: Math.round(-20 * u), scaleX: 0.9, scaleY: 1.12, tiltRad: -0.16 * u * dir, stridePx: 0, swingAngle: -2.0 * dir, swingActive: true };
      }
      if (p < 0.72) {
        const s = (p - 0.35) / 0.37;
        return { offsetX: Math.round(26 * Math.sin(s * Math.PI * 0.8) * dir), offsetY: Math.round(-20 * (1 - s)), scaleX: 1.18, scaleY: 0.84, tiltRad: 0.24 * dir, stridePx: 3, swingAngle: (-2.0 + s * 2.9) * dir, swingActive: true };
      }
      return { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, tiltRad: 0, stridePx: 0, swingAngle: 0, swingActive: false };
    }

    if (pose === "guard") {
      return { offsetX: -2 * dir, offsetY: 3, scaleX: 1.1, scaleY: 0.88, tiltRad: -0.05 * dir, stridePx: 0, swingAngle: -0.1 * dir, swingActive: false };
    }

    if (pose === "parry") {
      const snap = Math.sin(p * Math.PI);
      return { offsetX: Math.round(12 * snap * dir), offsetY: -Math.round(5 * snap), scaleX: 1.1, scaleY: 0.92, tiltRad: 0.16 * snap * dir, stridePx: 2, swingAngle: (0.8 - p * 2.1) * dir, swingActive: true };
    }

    if (pose === "hurt") {
      const k = Math.sin(p * Math.PI);
      return { offsetX: Math.round(-12 * k * dir), offsetY: -Math.round(4 * k), scaleX: 0.88, scaleY: 1.1, tiltRad: -0.18 * k * dir, stridePx: 0, swingAngle: -0.35 * dir, swingActive: false };
    }

    return { offsetX: 0, offsetY: 0, scaleX: 1, scaleY: 1, tiltRad: 0, stridePx: 0, swingAngle: 0, swingActive: false };
  }

  function drawWeaponOverlay(ctx, unitId, pivotX, pivotY, dir, swingAngle, swingActive, clockMs) {
    ctx.save();
    ctx.translate(pivotX + dir * 9, pivotY + 2);
    ctx.rotate(swingAngle);

    if (unitId === "otter") {
      // 파도 검기 워블레이드 (이중 베벨 + 황금 코등이)
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-2.5, -20, 6, 22);
      ctx.fillStyle = swingActive ? "#ffffff" : "#0284c7";
      ctx.fillRect(-1.5, -19, 4, 15);
      ctx.fillStyle = swingActive ? "#bae6fd" : "#7dd3fc";
      ctx.fillRect(0.5, -18, 2, 13);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-5, -4, 11, 3);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(-3.5, -3.5, 8, 1.5);
    } else if (unitId === "cat") {
      // 쌍단검 쿠나이
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-2.5, -18, 5, 18);
      ctx.fillStyle = swingActive ? "#ffffff" : "#eab308";
      ctx.fillRect(-1.5, -17, 3, 13);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, -16, 1.2, 11);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-3.5, -4, 7, 2.5);
    } else if (unitId === "slime") {
      // 부유 마법 연성 구슬
      const pulse = Math.sin(clockMs / 150) * 1.8;
      ctx.fillStyle = swingActive ? "rgba(167, 243, 208, 0.55)" : "rgba(52, 211, 153, 0.35)";
      ctx.beginPath();
      ctx.arc(8, -4 + pulse, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#064e3b";
      ctx.beginPath();
      ctx.arc(8, -4 + pulse, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = swingActive ? "#ffffff" : "#34d399";
      ctx.beginPath();
      ctx.arc(8, -4 + pulse, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(6.5, -6 + pulse, 1.8, 1.8);
    } else if (unitId === "dragonKnight") {
      // 진홍 화염 용창 (삼지창날 + 코어 보석)
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-2, -24, 4.5, 26);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-1, -13, 2.5, 14);
      ctx.fillStyle = swingActive ? "#ffffff" : "#ea580c";
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(-4.5, -14);
      ctx.lineTo(4.5, -14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-1.5, -19, 3, 5);
    } else if (unitId === "celestialFox") {
      // 성각 보주 지팡이
      const pulse = Math.sin(clockMs / 160) * 1.5;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-1.5, -22, 3.5, 23);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-4.5, -24 + pulse, 9, 4);
      ctx.fillStyle = swingActive ? "#ffffff" : "#e879f9";
      ctx.beginPath();
      ctx.arc(0, -20 + pulse, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-1.2, -22 + pulse, 2, 2);
    } else if (unitId === "skeleton") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-2, -24, 4.5, 26);
      ctx.fillStyle = swingActive ? "#ffffff" : "#2563eb";
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(-4, -15);
      ctx.lineTo(4, -15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(-1, -21, 2, 5);
    } else if (unitId === "darkMage") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-1.5, -21, 4, 23);
      ctx.fillStyle = "rgba(232, 121, 249, 0.35)";
      ctx.beginPath();
      ctx.arc(0.5, -20, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e879f9";
      ctx.beginPath();
      ctx.arc(0.5, -20, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-0.5, -21.5, 2, 2);
    } else if (unitId === "goblin") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-2, -15, 4.5, 16);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(-1, -14, 2.5, 11);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0.2, -13, 1.2, 9);
    }
    ctx.restore();
  }

  function drawShieldOverlay(ctx, unitId, centerX, centerY, dir, isHeroBarrier) {
    ctx.save();
    const sx = centerX + dir * 16;
    const sy = centerY + 1;
    if (isHeroBarrier) {
      // 반투명 아케인 돔 + 문장 실드
      const auraColor = unitId === "celestialFox" ? "rgba(232, 121, 249, 0.25)" : "rgba(56, 189, 248, 0.22)";
      ctx.fillStyle = auraColor;
      ctx.beginPath();
      ctx.arc(centerX + dir * 3, centerY, 24, -Math.PI * 0.48, Math.PI * 0.48, dir < 0);
      ctx.fill();

      ctx.strokeStyle = unitId === "celestialFox" ? "#f0abfc" : "#7dd3fc";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(centerX + dir * 3, centerY, 24, -Math.PI * 0.48, Math.PI * 0.48, dir < 0);
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(sx - 5, sy - 10, 9, 19);
      ctx.fillStyle = unitId === "otter" ? "#facc15" : unitId === "celestialFox" ? "#e879f9" : "#38bdf8";
      ctx.fillRect(sx - 4, sy - 9, 7, 17);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx - 2, sy - 7, 3, 10);
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(sx - 4.5, sy - 8.5, 9, 16);
      ctx.fillStyle = unitId === "goblin" ? "#92400e" : "#1d4ed8";
      ctx.fillRect(sx - 3.5, sy - 7.5, 7, 14);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(sx - 1.5, sy - 5, 3, 9);
    }
    ctx.restore();
  }

  function drawDragonWings(ctx, centerX, centerY, dir, clockMs, reduce) {
    const flap = reduce ? 0 : Math.sin(clockMs / 150) * 4.5;
    const backDir = -dir;
    ctx.save();
    ctx.translate(centerX + backDir * 10, centerY - 6);
    ctx.fillStyle = "#2e1065";
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(backDir * 17, -14 + flap);
    ctx.lineTo(backDir * 12, -2 + flap * 0.7);
    ctx.lineTo(backDir * 5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#facc15";
    ctx.fillRect(backDir * 15 - 1.5, -15 + flap, 3, 3);
    ctx.restore();
  }

  function drawUnitFootAura(ctx, cx, shadowY, color, glowAlpha, radiusX) {
    ctx.save();
    ctx.globalAlpha = glowAlpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, shadowY, radiusX, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = glowAlpha * 0.55;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, shadowY, Math.max(6, radiusX - 4), 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawAnimatedUnit(ctx, spriteId, centerX, centerY, pixelSize, facing, anim, flashWhite, clockMs, reduce, isPaused, opts = {}) {
    const tf = computeUnitPoseTransform(anim, spriteId, clockMs, reduce, isPaused);
    const spritePxW = 16 * pixelSize;
    const spritePxH = 16 * pixelSize;
    const footY = Math.round(centerY + 18 + tf.offsetY);
    const cx = Math.round(centerX + tf.offsetX);

    const jumpShrink = Math.max(0.45, 1 - Math.abs(tf.offsetY) / 48);
    const shadowW = Math.round(spritePxW * 0.84 * jumpShrink);
    const shadowY = Math.round(centerY + 17);
    const shGrad = ctx.createRadialGradient(cx, shadowY, 2, cx, shadowY, Math.max(8, shadowW * 0.6));
    shGrad.addColorStop(0, "rgba(2, 6, 23, 0.62)");
    shGrad.addColorStop(1, "rgba(2, 6, 23, 0)");
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(cx, shadowY, shadowW * 0.56, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 발밑 원소·버프 오라 링 (각진 사각 테두리 대체)
    const auraPulse = reduce || isPaused ? 0.8 : 0.65 + 0.3 * Math.sin(clockMs / 170);
    if (opts.backstabReady) drawUnitFootAura(ctx, cx, shadowY, "#facc15", auraPulse, 19);
    if (opts.heroRageAura) drawUnitFootAura(ctx, cx, shadowY, "#f97316", auraPulse, 21);
    else if (opts.tidalAura) drawUnitFootAura(ctx, cx, shadowY, "#38bdf8", auraPulse, 20);
    if (opts.phase2Aura) drawUnitFootAura(ctx, cx, shadowY, "#f43f5e", auraPulse, 23);

    ctx.save();
    ctx.translate(cx, footY);
    if (tf.tiltRad !== 0) ctx.rotate(tf.tiltRad);
    ctx.scale(tf.scaleX, tf.scaleY);

    if (spriteId === "bossDragon") {
      drawDragonWings(ctx, 0, -spritePxH / 2, facing, clockMs, reduce || isPaused);
    }

    drawPixelSpriteWithStride(ctx, spriteId, -spritePxW / 2, -spritePxH, pixelSize, facing < 0, flashWhite, tf.stridePx);

    drawWeaponOverlay(ctx, spriteId, 0, -spritePxH * 0.45, facing, tf.swingAngle, tf.swingActive, clockMs);

    if (opts.showHeroBarrier) {
      drawShieldOverlay(ctx, spriteId, 0, -spritePxH * 0.45, facing, true);
    } else if (opts.showEnemyShield) {
      drawShieldOverlay(ctx, spriteId, 0, -spritePxH * 0.45, facing, false);
    }

    ctx.restore();

    if (opts.stunned && !reduce) {
      for (let i = 0; i < 3; i += 1) {
        const ang = clockMs / 160 + (i * Math.PI * 2) / 3;
        const sx = Math.round(cx + Math.cos(ang) * 15);
        const sy = Math.round(footY - spritePxH - 6 + Math.sin(ang) * 3.5);
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawStageWallDecor(ctx, W, H, stage, clockMs, reduce) {
    // 1) 고화질 다층 하늘/벽면 그라데이션
    const wallGrad = ctx.createLinearGradient(0, 0, 0, 64);
    wallGrad.addColorStop(0, stage.skyTop);
    wallGrad.addColorStop(1, stage.floorSub);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, 64);

    const floorBgGrad = ctx.createLinearGradient(0, 64, 0, H);
    floorBgGrad.addColorStop(0, stage.skyBottom);
    floorBgGrad.addColorStop(1, "#090d16");
    ctx.fillStyle = floorBgGrad;
    ctx.fillRect(0, 64, W, H - 64);

    // 2) 스테이지 바이옴별 건축·풍경 실루엣
    ctx.save();
    if (stage.stageNumber === 1) {
      // 비취 숲 관문: 울창한 수목 실루엣 + 대각선 햇살 광줄기
      ctx.fillStyle = "rgba(6, 78, 59, 0.52)";
      for (let bx = 18; bx < W; bx += 54) {
        const trunkH = 26 + ((bx * 7) % 16);
        ctx.beginPath();
        ctx.arc(bx, 58 - trunkH * 0.4, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(167, 243, 208, 0.08)";
      [90, 290, 520, 690].forEach((rx) => {
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 28, 0);
        ctx.lineTo(rx + 74, 64);
        ctx.lineTo(rx + 42, 64);
        ctx.closePath();
        ctx.fill();
      });
    } else if (stage.stageNumber === 2) {
      // 해골 회랑: 고딕 석조 아치 + 쇠사슬
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.lineWidth = 2;
      for (let ax = 48; ax < W - 40; ax += 96) {
        ctx.beginPath();
        ctx.arc(ax, 60, 28, Math.PI, 0);
        ctx.stroke();
      }
    } else if (stage.stageNumber === 3) {
      // 용암 대장간: 용암 낙수 균열 + 붉은 열기 글로우
      ctx.fillStyle = "rgba(251, 146, 60, 0.18)";
      [140, 390, 640].forEach((lx) => {
        ctx.fillRect(lx - 4, 8, 8, 56);
        ctx.fillStyle = "rgba(254, 240, 138, 0.35)";
        ctx.fillRect(lx - 1.5, 10, 3, 52);
        ctx.fillStyle = "rgba(251, 146, 60, 0.18)";
      });
    } else if (stage.stageNumber === 4) {
      // 어둠의 첨탑: 첨탑 스테인드글라스 아치 + 비전 룬
      ctx.fillStyle = "rgba(192, 132, 252, 0.14)";
      for (let sx = 75; sx < W - 50; sx += 110) {
        ctx.beginPath();
        ctx.moveTo(sx, 12);
        ctx.lineTo(sx + 12, 32);
        ctx.lineTo(sx + 12, 60);
        ctx.lineTo(sx - 12, 60);
        ctx.lineTo(sx - 12, 32);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // 심연의 용왕성: 진홍 일식(Eclipse) 아우라 + 흑요석 기둥
      const ecGrad = ctx.createRadialGradient(390, 48, 8, 390, 48, 130);
      ecGrad.addColorStop(0, "rgba(244, 63, 94, 0.38)");
      ecGrad.addColorStop(1, "rgba(244, 63, 94, 0)");
      ctx.fillStyle = ecGrad;
      ctx.fillRect(240, 0, 300, 64);
    }

    // 석조 성벽 줄눈 & 횃불 글로우
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    for (let x = 28; x < W - 20; x += 68) {
      ctx.fillRect(x, 57, 38, 2);
    }
    const flicker = reduce ? 0 : Math.sin(clockMs / 130) * 1.4;
    [10, 256, 520, 766].forEach((tx) => {
      const glow = ctx.createRadialGradient(tx + 0.5, 21, 1, tx + 0.5, 21, 20 + flicker * 2);
      glow.addColorStop(0, stage.accentTorch);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tx + 0.5, 21, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(tx - 2, 24, 5, 16);
      ctx.fillStyle = stage.accentTorch;
      ctx.beginPath();
      ctx.arc(tx + 0.5, 21 - flicker * 0.4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(tx + 0.5, 21 - flicker * 0.4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawUltimateFieldEffects(ctx, W, H) {
    visual.ultFieldEffects.forEach((fx) => {
      const p = 1 - fx.lifeMs / fx.maxLifeMs;
      const alpha = Math.max(0.12, fx.lifeMs / fx.maxLifeMs);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.heroId === "otter") {
        const waveX = Math.round(-70 + p * (W + 140));
        const waveGrad = ctx.createLinearGradient(waveX - 44, 0, waveX + 26, 0);
        waveGrad.addColorStop(0, "rgba(2, 132, 199, 0)");
        waveGrad.addColorStop(0.55, "rgba(14, 165, 233, 0.72)");
        waveGrad.addColorStop(1, "#bae6fd");
        ctx.fillStyle = waveGrad;
        ctx.fillRect(waveX - 44, 64, 70, H - 64);
        ctx.fillStyle = "#ffffff";
        for (let wy = 72; wy < H - 12; wy += 20) {
          ctx.beginPath();
          ctx.arc(waveX + 24, wy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        fx.targets.forEach((t) => {
          const pGrad = ctx.createLinearGradient(0, 64, 0, t.y);
          pGrad.addColorStop(0, "rgba(56, 189, 248, 0.2)");
          pGrad.addColorStop(1, "rgba(186, 230, 253, 0.85)");
          ctx.fillStyle = pGrad;
          ctx.fillRect(Math.round(t.x - 16), 64, 32, Math.round(t.y - 64));
        });
      } else if (fx.heroId === "cat") {
        fx.targets.forEach((t) => {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(t.x - 14, 64);
          ctx.lineTo(t.x + 12, (64 + t.y) * 0.45);
          ctx.lineTo(t.x - 10, (64 + t.y) * 0.72);
          ctx.lineTo(t.x, t.y);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        });
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(26, 76);
        ctx.lineTo(W - 26, H - 16);
        ctx.moveTo(W - 26, 76);
        ctx.lineTo(26, H - 16);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (fx.heroId === "slime") {
        const cx = 390;
        const cy = 175;
        [0, 1].forEach((ring) => {
          ctx.strokeStyle = ring === 0 ? "#34d399" : "#a7f3d0";
          ctx.lineWidth = 3 - ring;
          ctx.beginPath();
          ctx.arc(cx, cy, 36 + p * (115 + ring * 45), 0, Math.PI * 2);
          ctx.stroke();
        });
        fx.targets.forEach((t) => {
          ctx.strokeStyle = "#10b981";
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(fx.heroPos.x, fx.heroPos.y);
          ctx.lineTo(t.x, t.y);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3.5;
          ctx.stroke();
        });
      } else if (fx.heroId === "dragonKnight") {
        fx.targets.forEach((t) => {
          const flameGrad = ctx.createLinearGradient(t.x - 20, 0, t.x + 20, 0);
          flameGrad.addColorStop(0, "rgba(239, 68, 68, 0)");
          flameGrad.addColorStop(0.5, "rgba(249, 115, 22, 0.85)");
          flameGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
          ctx.fillStyle = flameGrad;
          ctx.fillRect(Math.round(t.x - 24), 64, 48, Math.round(t.y - 64 + 14));
          ctx.fillStyle = "#fef08a";
          ctx.fillRect(Math.round(t.x - 6), 64, 12, Math.round(t.y - 64 + 8));
        });
      } else {
        // celestialFox
        ctx.fillStyle = "rgba(88, 28, 135, 0.45)";
        ctx.fillRect(0, 64, W, H - 64);
        ctx.strokeStyle = "#f0abfc";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(390, 175, 115 + p * 185, 40 + p * 58, p * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(390, 175, 85 + p * 150, 28 + p * 44, -p * 0.5, 0, Math.PI * 2);
        ctx.stroke();
        fx.targets.forEach((t) => {
          ctx.fillStyle = "#e879f9";
          ctx.fillRect(Math.round(t.x - 13), 64, 26, Math.round(t.y - 64 + 14));
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(Math.round(t.x - 4), 64, 8, Math.round(t.y - 64 + 12));
        });
      }
      ctx.restore();
    });
  }

  function drawUltimateCutin(ctx, W, H) {
    const c = visual.ultCutin;
    if (!c) return;
    const p = 1 - c.lifeMs / c.maxLifeMs;
    const slideX = p < 0.16 ? -110 * (1 - p / 0.16) : p > 0.86 ? 95 * ((p - 0.86) / 0.14) : 0;

    ctx.save();
    ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
    ctx.fillRect(0, 0, W, H);

    // 상하 레터박스 + 골드 트림 라인
    ctx.fillStyle = "#020617";
    ctx.fillRect(0, 0, W, 36);
    ctx.fillRect(0, H - 36, W, 36);
    ctx.fillStyle = c.accent;
    ctx.fillRect(0, 35, W, 2);
    ctx.fillRect(0, H - 37, W, 2);

    // 대각선 에너지 컷인 배너 (그라데이션)
    const bannerGrad = ctx.createLinearGradient(0, 66, W, 238);
    bannerGrad.addColorStop(0, "#020617");
    bannerGrad.addColorStop(0.35, c.bg);
    bannerGrad.addColorStop(1, "#020617");
    ctx.fillStyle = bannerGrad;
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.lineTo(W, 66);
    ctx.lineTo(W, 214);
    ctx.lineTo(0, 238);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 고속 집중선
    ctx.fillStyle = "rgba(255, 255, 255, 0.26)";
    for (let i = 0; i < 18; i += 1) {
      const sy = 74 + i * 8.5;
      const sx = ((i * 137 + Math.floor(p * 680)) % (W + 120)) - 120;
      ctx.fillRect(sx, sy, 92 + (i % 3) * 38, 2);
    }

    // 좌측 고화소 대형 도트 영웅 클로즈업 (4.5x + 원형 오라 글로우)
    const portraitX = Math.round(112 + slideX);
    const portraitY = 114;
    const pGlow = ctx.createRadialGradient(portraitX + 36, portraitY + 36, 8, portraitX + 36, portraitY + 36, 68);
    pGlow.addColorStop(0, c.accent);
    pGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = pGlow;
    ctx.fillRect(portraitX - 32, portraitY - 32, 136, 136);

    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(portraitX - 6, portraitY - 6, 84, 84);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(portraitX - 6, portraitY - 6, 84, 84);
    drawPixelSprite(ctx, c.heroId, portraitX, portraitY, 4.5, false, p < 0.05);

    // 우측 필살기 오의 타이포그래피
    const textX = Math.round(234 + slideX * 0.5);
    ctx.textAlign = "left";
    ctx.fillStyle = "#facc15";
    ctx.font = "800 11.5px Pretendard, sans-serif";
    ctx.fillText(`★ ULTIMATE CUT-IN · ${c.heroName} ★`, textX, 118);

    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#020617";
    ctx.font = "800 24px Pretendard, sans-serif";
    ctx.strokeText(c.ultTitle, textX, 154);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(c.ultTitle, textX, 154);

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 13px Pretendard, sans-serif";
    ctx.fillText(`"${c.ultQuote}"`, textX, 184);

    ctx.restore();
  }

  function drawComboArtEffects(ctx, W, H) {
    visual.comboEffects.forEach((fx) => {
      const p = 1 - fx.lifeMs / fx.maxLifeMs;
      const alpha = Math.max(0.14, fx.lifeMs / fx.maxLifeMs);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.id === "twinFlash") {
        // 십자 대폭발 + 거대 X자 듀얼 검기 섬광 + 충격 링
        const tx = fx.targetPos.x;
        const ty = fx.targetPos.y;
        const span = 76 + p * 42;
        ctx.fillStyle = "rgba(56, 189, 248, 0.36)";
        ctx.fillRect(Math.round(tx - 18), 64, 36, H - 64);
        ctx.fillRect(19, Math.round(ty - 15), W - 38, 30);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(tx - span, ty - span * 0.55);
        ctx.lineTo(tx + span, ty + span * 0.55);
        ctx.moveTo(tx + span, ty - span * 0.55);
        ctx.lineTo(tx - span, ty + span * 0.55);
        ctx.stroke();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "#bae6fd";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(tx, ty, 18 + p * 44, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.id === "mirageCyclone") {
        // 3중 고화소 분신 잔상 + 전 행 관통 회오리 폭풍
        for (let m = 0; m < 3; m += 1) {
          ctx.save();
          ctx.globalAlpha = alpha * (0.3 + m * 0.14);
          const mx = fx.heroPos.x - fx.dir * (m + 1) * 28 - 18;
          const my = fx.heroPos.y - 26;
          drawPixelSprite(ctx, fx.heroId, mx, my, 2.2, fx.dir < 0, true);
          ctx.restore();
        }
        const rowY = fx.targetPos.y;
        ctx.fillStyle = "rgba(45, 212, 191, 0.32)";
        ctx.fillRect(19, Math.round(rowY - 21), W - 38, 42);
        ctx.strokeStyle = "#2dd4bf";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(19, rowY);
        ctx.lineTo(W - 19, rowY);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        for (let r = 0; r < 6; r += 1) {
          const rx = ((r * 130 + p * 540) % (W - 60)) + 30;
          ctx.strokeStyle = r % 2 === 0 ? "#ffffff" : "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(rx, rowY, 16, 22, p * 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (fx.id === "skybreakerDrop") {
        // 거대 수직 뇌전 기둥 + 3×3 황금 지진파 + 2차 락볼트
        const tx = fx.targetPos.x;
        const ty = fx.targetPos.y;
        const boltGrad = ctx.createLinearGradient(tx - 26, 0, tx + 26, 0);
        boltGrad.addColorStop(0, "rgba(250, 204, 21, 0)");
        boltGrad.addColorStop(0.5, "rgba(250, 204, 21, 0.65)");
        boltGrad.addColorStop(1, "rgba(250, 204, 21, 0)");
        ctx.fillStyle = boltGrad;
        ctx.fillRect(Math.round(tx - 26), 64, 52, Math.round(ty - 64 + 18));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(Math.round(tx - 7), 64, 14, Math.round(ty - 64 + 14));
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 3.5;
        ctx.strokeRect(Math.round(tx - 92), Math.round(ty - 68), 184, 136);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx - 28, 64);
        ctx.lineTo(tx + 16, (64 + ty) * 0.45);
        ctx.lineTo(tx - 18, (64 + ty) * 0.72);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      } else if (fx.id === "aegisBreaker") {
        // 에메랄드·황금 이중 금강 방패 문장 파쇄 + 관통 파동
        const tx = fx.targetPos.x;
        const ty = fx.targetPos.y;
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(fx.heroPos.x, fx.heroPos.y, 26 + p * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(fx.heroPos.x, fx.heroPos.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(tx - 26 - p * 12), Math.round(ty - 26 - p * 12), Math.round(52 + p * 24), Math.round(52 + p * 24));
      } else {
        // crimsonDragon: 3행 관통 홍련 화염 용포 파동
        const rowY = fx.targetPos.y;
        const waveReach = fx.dir >= 0 ? W - 20 : 20;
        ctx.fillStyle = "rgba(239, 68, 68, 0.34)";
        ctx.fillRect(19, Math.round(Math.max(64, rowY - 56)), W - 38, 112);
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(fx.heroPos.x, fx.heroPos.y);
        ctx.lineTo(waveReach, rowY);
        ctx.stroke();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 11;
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.stroke();
        for (let k = 0; k < 4; k += 1) {
          const ringX = fx.heroPos.x + (waveReach - fx.heroPos.x) * ((k + 1) / 4) * Math.min(1, p * 1.6);
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(ringX, rowY, 12, 34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }

  function drawComboBanner(ctx, W) {
    const cb = visual.comboBanner;
    if (!cb || visual.ultCutin) return;
    const alpha = Math.max(0.18, Math.min(1, cb.lifeMs / 180));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
    ctx.fillRect(195, 66, 390, 32);
    ctx.strokeStyle = cb.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(195, 66, 390, 32);
    ctx.textAlign = "center";
    ctx.fillStyle = "#facc15";
    ctx.font = "800 13px Pretendard, sans-serif";
    ctx.fillText(`★ 콤보 오의 · ${cb.name} (${cb.recipe}) ★`, W / 2, 87);
    ctx.restore();
  }

  function drawTurnAndStageBanners(ctx, W) {
    if (visual.ultCutin || visual.ultFieldEffects.length > 0 || visual.comboBanner) return;
    if (visual.stageBanner) {
      const sb = visual.stageBanner;
      const alpha = Math.max(0.15, Math.min(1, sb.lifeMs / 240));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(210, 118, 360, 52);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.strokeRect(210, 118, 360, 52);
      ctx.textAlign = "center";
      ctx.fillStyle = "#facc15";
      ctx.font = "800 15px Pretendard, sans-serif";
      ctx.fillText(sb.title, W / 2, 142);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "700 11px Pretendard, sans-serif";
      ctx.fillText(sb.sub, W / 2, 160);
      ctx.restore();
    } else if (visual.turnBanner && !visual.ultCutin) {
      const tb = visual.turnBanner;
      const alpha = Math.max(0.15, Math.min(1, tb.lifeMs / 200));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
      ctx.fillRect(250, 68, 280, 22);
      ctx.strokeStyle = tb.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(250, 68, 280, 22);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 11.5px Pretendard, sans-serif";
      ctx.fillText(tb.text, W / 2, 83);
      ctx.restore();
    }
  }

  function renderBattleStage() {
    const ctx = battleCtx;
    const W = BOARD_GEOM.canvasW;
    const H = BOARD_GEOM.canvasH;
    const stage = getCurrentStage();
    const hero = HEROES.find((h) => h.id === match.heroId) || getSelectedHero();
    const reduce = persisted.settings.reduceMotion;
    const isPaused = match.phase === "PAUSED";

    ctx.setTransform(CANVAS_HD_SCALE, 0, 0, CANVAS_HD_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    if (!reduce && visual.shakeMs > 0) {
      const dx = Math.sin(visual.shakeMs * 0.52) * visual.shakeAmp;
      const dy = Math.cos(visual.shakeMs * 0.68) * (visual.shakeAmp * 0.65);
      ctx.translate(dx, dy);
    }

    // HD 배경 바이옴 디오라마 및 횃불
    drawStageWallDecor(ctx, W, H, stage, visual.animClockMs, reduce || isPaused);

    // 5×12 전술 보드 외곽 아레나 석조 프레임
    ctx.fillStyle = "rgba(2, 6, 23, 0.52)";
    ctx.fillRect(14, 60, W - 28, H - 64);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14.5, 60.5, W - 29, H - 65);

    if (!reduce && visual.screenFlashMs > 0) {
      ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
      ctx.fillRect(0, 0, W, H);
    }

    // 좌측 영웅 HUD 카드 (상단 글래스 그라데이션)
    const hudGradLeft = ctx.createLinearGradient(0, 8, 0, 56);
    hudGradLeft.addColorStop(0, "rgba(15, 23, 42, 0.96)");
    hudGradLeft.addColorStop(1, "rgba(30, 41, 59, 0.92)");
    ctx.fillStyle = hudGradLeft;
    ctx.fillRect(19, 8, 232, 48);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.strokeRect(19.5, 8.5, 231, 47);

    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 12px Pretendard, sans-serif";
    ctx.fillText(`${hero.name} (${match.heroR + 1}행 ${match.heroC + 1}열)`, 27, 24);
    ctx.fillStyle = "#fde047";
    ctx.textAlign = "right";
    ctx.font = "700 11px Pretendard, sans-serif";
    ctx.fillText(`MP ${match.heroMp}/${GAME_CONFIG.maxMp}`, 243, 24);
    drawHpBar(ctx, 27, 30, 216, 9, visual.displayHeroHp, visual.lagHeroHp, match.heroMaxHp, "#22c55e");
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 10.5px Pretendard, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`HP ${visual.displayHeroHp}/${match.heroMaxHp}`, 28, 51);
    const passiveTag = getHeroPassiveBadgeText(hero);
    if (passiveTag) {
      ctx.fillStyle = "#93c5fd";
      ctx.textAlign = "right";
      ctx.font = "800 10px Pretendard, sans-serif";
      ctx.fillText(passiveTag, 243, 51, 130);
    }

    // 중앙 스테이지 배너
    ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
    ctx.fillRect(265, 10, 250, 24);
    ctx.strokeStyle = "#94a3b8";
    ctx.strokeRect(265.5, 10.5, 249, 23);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 11.5px Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`STAGE ${stage.stageNumber}/5 · ${stage.name}`, 390, 26);

    // 스테이지 지형 규칙 & 전술 수정 안내
    ctx.fillStyle = "#fde047";
    ctx.font = "700 10.3px Pretendard, sans-serif";
    ctx.fillText(`지형: ${stage.biomeTag} · 💎전술수정(MP+2/폭발18)`, 390, 50, 264);

    // 우측 최우선 타겟 적 상태 HUD
    const primary = findPrimaryTarget(false);
    ctx.fillStyle = hudGradLeft;
    ctx.fillRect(529, 8, 232, 48);
    ctx.strokeStyle = primary && primary.phase2 ? "#f43f5e" : "#94a3b8";
    ctx.strokeRect(529.5, 8.5, 231, 47);

    if (primary) {
      const pPat = getEnemyPatternObj(primary);
      const pDmg = getScaledPatternDmg(pPat);
      const pEv = visual.enemyVisuals.get(primary.uid);
      const pHp = pEv ? pEv.displayHp : primary.hp;
      const pLag = pEv ? pEv.lagHp : primary.hp;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 12px Pretendard, sans-serif";
      ctx.fillText(`${primary.name}${primary.phase2 ? " [각성]" : ""}`, 537, 24, 145);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "right";
      ctx.font = "700 10.5px Pretendard, sans-serif";
      ctx.fillText(`HP ${pHp}/${primary.maxHp}`, 753, 24);
      drawHpBar(ctx, 537, 30, 216, 8, pHp, pLag, primary.maxHp, "#ef4444");
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "left";
      ctx.font = "700 10.5px Pretendard, sans-serif";
      ctx.fillText(pDmg > 0 ? `예고: ${pPat.label} (${pDmg})` : `예고: ${pPat.label}`, 537, 51, 216);
    } else {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 12px Pretendard, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("스테이지 적 처치 완료!", 645, 36);
    }

    // 5×12 3D 베벨 타일 그리드 렌더링
    const dangerSet = getAllDangerSet();
    const pulseOn = !reduce && Math.floor(visual.animClockMs / 240) % 2 === 0;

    for (let r = 0; r < GAME_CONFIG.gridRows; r += 1) {
      for (let c = 0; c < GAME_CONFIG.gridCols; c += 1) {
        const tx = BOARD_GEOM.startX + c * (BOARD_GEOM.cellW + BOARD_GEOM.gap);
        const ty = BOARD_GEOM.gridTopY + r * (BOARD_GEOM.cellH + BOARD_GEOM.gap);
        const cw = BOARD_GEOM.cellW;
        const ch = BOARD_GEOM.cellH;
        const isDanger = dangerSet.has(cellKey(r, c));
        const isHeroHere = match.heroR === r && match.heroC === c;
        const enemyHere = getEnemyAt(r, c);
        const sp = getSpecialTileAt(r, c);

        let topColor = (r + c) % 2 === 0 ? stage.floorMain : stage.floorSub;
        let botColor = "#0b1120";
        if (sp) {
          if (sp.type === "heal") { topColor = "#065f46"; botColor = "#022c22"; }
          else if (sp.type === "power") { topColor = "#1e40af"; botColor = "#172554"; }
          else if (sp.type === "spike") { topColor = "#7c2d12"; botColor = "#291009"; }
        }
        if (isDanger) {
          topColor = pulseOn ? "#b91c1c" : "#991b1b";
          botColor = "#450a0a";
        }

        const tileGrad = ctx.createLinearGradient(tx, ty, tx, ty + ch);
        tileGrad.addColorStop(0, topColor);
        tileGrad.addColorStop(1, botColor);
        ctx.fillStyle = tileGrad;
        ctx.fillRect(tx, ty, cw, ch);

        // 3D 타일 상단 베벨 하이라이트 & 하단 그림자
        ctx.fillStyle = "rgba(255, 255, 255, 0.11)";
        ctx.fillRect(tx + 1, ty + 1, cw - 2, 2);
        ctx.fillStyle = "rgba(2, 6, 23, 0.35)";
        ctx.fillRect(tx + 1, ty + ch - 3, cw - 2, 2);

        // 결정론적 석조 타일 균열/질감
        if (!sp && !isDanger && (r * 7 + c * 11) % 5 === 0) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
          ctx.fillRect(tx + 10, ty + 16, 16, 1.5);
          ctx.fillRect(tx + 34, ty + 28, 12, 1.5);
        }

        // 위험 타일 빗금 경고 패턴
        if (isDanger) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(tx + 1, ty + 1, cw - 2, ch - 2);
          ctx.clip();
          ctx.strokeStyle = "rgba(254, 202, 202, 0.22)";
          ctx.lineWidth = 3;
          for (let sx = -ch; sx < cw + ch; sx += 12) {
            ctx.beginPath();
            ctx.moveTo(tx + sx, ty + ch);
            ctx.lineTo(tx + sx + ch, ty);
            ctx.stroke();
          }
          ctx.restore();
        }

        ctx.strokeStyle = isDanger
          ? "#f87171"
          : isHeroHere
          ? "#38bdf8"
          : enemyHere
          ? "#fbbf24"
          : sp
          ? "#cbd5e1"
          : "rgba(148, 163, 184, 0.36)";
        ctx.lineWidth = isDanger || isHeroHere || enemyHere ? 1.8 : 1;
        ctx.strokeRect(tx + 0.5, ty + 0.5, cw - 1, ch - 1);

        // 고화질 특수 타일 그래픽
        if (sp) {
          const cx = tx + cw / 2;
          const cy = ty + ch / 2 + 4;
          if (sp.type === "heal") {
            const hGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 20);
            hGlow.addColorStop(0, "rgba(52, 211, 153, 0.45)");
            hGlow.addColorStop(1, "rgba(16, 185, 129, 0)");
            ctx.fillStyle = hGlow;
            ctx.fillRect(tx, ty, cw, ch);
            ctx.strokeStyle = "rgba(110, 231, 183, 0.65)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 16, 8, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (sp.type === "power") {
            ctx.strokeStyle = "rgba(147, 197, 253, 0.72)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 15, 8, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (sp.type === "spike") {
            ctx.fillStyle = "#fdba74";
            [-14, -4, 6, 16].forEach((ox) => {
              ctx.beginPath();
              ctx.moveTo(cx + ox - 3.5, ty + ch - 5);
              ctx.lineTo(cx + ox, ty + ch - 15);
              ctx.lineTo(cx + ox + 3.5, ty + ch - 5);
              ctx.closePath();
              ctx.fill();
            });
          }
          ctx.font = "800 10px Pretendard, sans-serif";
          ctx.textAlign = "left";
          ctx.fillStyle = sp.type === "heal" ? "#6ee7b7" : sp.type === "power" ? "#93c5fd" : "#fdba74";
          ctx.fillText(sp.type === "heal" ? "💚샘" : sp.type === "power" ? "⚡증폭" : "🔺가시", tx + 3, ty + 12);
        }
        if (isDanger && !isHeroHere && !enemyHere) {
          ctx.fillStyle = "rgba(254, 202, 202, 0.95)";
          ctx.font = "800 10.5px Pretendard, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("⚠ 위험", tx + cw / 2, ty + ch - 6);
        }
      }
    }

    // 💎 고화질 다면체 전술 수정 오브젝트 렌더링
    if (match.tacticalCrystal && match.tacticalCrystal.active) {
      const cPos = getCellCenter(match.tacticalCrystal.r, match.tacticalCrystal.c);
      const bob = reduce || isPaused ? 0 : Math.sin(visual.animClockMs / 180) * 2.5;
      ctx.save();
      ctx.translate(cPos.x, cPos.y + bob);
      const cGlow = ctx.createRadialGradient(0, -3, 2, 0, -3, 22);
      cGlow.addColorStop(0, "rgba(56, 189, 248, 0.6)");
      cGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = cGlow;
      ctx.beginPath();
      ctx.arc(0, -3, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0284c7";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, -4);
      ctx.lineTo(6, 7);
      ctx.lineTo(-6, 7);
      ctx.lineTo(-10, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, -4);
      ctx.lineTo(0, 1);
      ctx.lineTo(-9, -4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(0, -4, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 9.5px Pretendard, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("💎수정", 0, 18);
      ctx.restore();
    }

    // 2D 마우스 호버 셀 & 이동/공격 가이드 커서
    if (visual.hoverCell && match.phase === "PLAYING") {
      const hr = visual.hoverCell.r;
      const hc = visual.hoverCell.c;
      const htx = BOARD_GEOM.startX + hc * (BOARD_GEOM.cellW + BOARD_GEOM.gap);
      const hty = BOARD_GEOM.gridTopY + hr * (BOARD_GEOM.cellH + BOARD_GEOM.gap);
      const hEnemy = getEnemyAt(hr, hc);
      const isAdj = manhattanDist(match.heroR, match.heroC, hr, hc) === 1;
      ctx.save();
      ctx.strokeStyle = hEnemy ? "#facc15" : isAdj ? "#38bdf8" : "#94a3b8";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(htx + 2, hty + 2, BOARD_GEOM.cellW - 4, BOARD_GEOM.cellH - 4);
      if (hEnemy || isAdj) {
        const hintLabel = hEnemy ? (isAdj ? "클릭: 공격/교차" : "클릭: 돌진공격") : "클릭: 이동";
        ctx.setLineDash([]);
        ctx.font = "800 9.5px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(hintLabel, htx + BOARD_GEOM.cellW / 2, hty + 11);
      }
      ctx.restore();
    }

    // 최우선 타겟 예고 점선 벡터 & 주 타겟 조준 브래킷
    if (primary) {
      const pCenter = getCellCenter(primary.r, primary.c);
      ctx.save();
      if (primary.dangerCells.length > 0) {
        ctx.strokeStyle = "rgba(248, 113, 113, 0.48)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        primary.dangerCells.forEach((pt) => {
          const dp = getCellCenter(pt.r, pt.c);
          ctx.beginPath();
          ctx.moveTo(pCenter.x, pCenter.y);
          ctx.lineTo(dp.x, dp.y);
          ctx.stroke();
        });
      }
      ctx.setLineDash([]);
      const ptx = BOARD_GEOM.startX + primary.c * (BOARD_GEOM.cellW + BOARD_GEOM.gap);
      const pty = BOARD_GEOM.gridTopY + primary.r * (BOARD_GEOM.cellH + BOARD_GEOM.gap);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ptx + 3, pty + 10); ctx.lineTo(ptx + 3, pty + 3); ctx.lineTo(ptx + 10, pty + 3);
      ctx.moveTo(ptx + BOARD_GEOM.cellW - 10, pty + 3); ctx.lineTo(ptx + BOARD_GEOM.cellW - 3, pty + 3); ctx.lineTo(ptx + BOARD_GEOM.cellW - 3, pty + 10);
      ctx.stroke();
      ctx.restore();
    }

    // 교차 대시 잔상
    if (!reduce) {
      visual.afterimages.forEach((ai) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, (ai.lifeMs / ai.maxLifeMs) * 0.45);
        drawPixelSpriteWithStride(ctx, ai.spriteId, ai.x, ai.y, 2.3, ai.facing < 0, false, 0);
        ctx.restore();
      });
    }

    if (reduce) {
      const hp = getCellCenter(match.heroR, match.heroC);
      visual.heroVisualPos = { x: hp.x, y: hp.y };
      visual.displayHeroHp = match.heroHp;
      visual.lagHeroHp = match.heroHp;
      syncEnemyVisualMap(false);
    }

    // 영웅 2D 유닛 렌더링
    drawAnimatedUnit(
      ctx,
      hero.id,
      visual.heroVisualPos.x,
      visual.heroVisualPos.y,
      2.3,
      match.heroFacing,
      visual.heroAnim,
      !reduce && visual.heroHitFlashMs > 0,
      visual.animClockMs,
      reduce,
      isPaused,
      {
        backstabReady: match.backstabReady,
        heroRageAura: hero.id === "dragonKnight" && getDragonRageMult() > 1.05,
        tidalAura: hero.id === "otter" && match.tidalShield > 0,
        showHeroBarrier: !reduce && (visual.heroGuardMs > 0 || visual.heroAnim.pose === "guard")
      }
    );

    // 다수 적 2D 유닛 (소멸 연출 포함) + 턴 행동 순서/의도 칩 + 미니 HP 바 렌더링
    const aliveOrder = getAliveEnemies();
    visual.enemyVisuals.forEach((ev) => {
      if (ev.visible === false) return;
      const liveEnemy = match.enemies.find((m) => m.uid === ev.uid);
      const isDying = ev.dyingMs > 0;
      const ex = ev.x;
      const ey = ev.y;
      const scale = (liveEnemy ? liveEnemy.isBoss : ev.isBoss) ? 2.55 : 2.25;
      const facing = liveEnemy ? liveEnemy.facing : ev.facing;
      const isPhase2 = liveEnemy ? liveEnemy.phase2 : ev.phase2;
      const isStunned = !isDying && Boolean(liveEnemy ? liveEnemy.stunned : ev.stunned);
      const pat = liveEnemy && !isDying ? getEnemyPatternObj(liveEnemy) : { type: "none" };

      if (!reduce && !isDying && visual.activeEnemyUid === ev.uid) {
        ctx.save();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ex, ey + 6, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      if (!reduce && isDying) {
        const dissolveRatio = Math.max(0.08, ev.dyingMs / Math.max(1, ev.maxDyingMs || 360));
        ctx.globalAlpha = dissolveRatio;
      }

      drawAnimatedUnit(
        ctx,
        ev.id,
        ex,
        ey,
        scale,
        facing,
        ev.anim || createUnitAnimState("idle", facing),
        !reduce && (ev.hitFlashMs > 0 || (isDying && ev.dyingMs > ev.maxDyingMs * 0.55)),
        visual.animClockMs,
        reduce,
        isPaused,
        {
          phase2Aura: !isDying && isPhase2,
          showEnemyShield: !isDying && (pat.type === "guard" || (ev.anim && ev.anim.pose === "guard")),
          stunned: isStunned
        }
      );
      ctx.restore();

      if (isDying || !liveEnemy || liveEnemy.hp <= 0) {
        return;
      }

      const idx = aliveOrder.findIndex((m) => m.uid === ev.uid);
      const eHp = ev.displayHp;
      const eLag = ev.lagHp;
      drawHpBar(ctx, Math.round(ex - 22), Math.round(ey - 22), 44, 4, eHp, eLag, liveEnemy.maxHp, isPhase2 ? "#f43f5e" : "#ef4444");

      const orderNums = ["①", "②", "③", "④"];
      const intentIcon = pat.type === "stunned" ? "💫" : pat.type === "guard" ? "🛡" : pat.type === "charge" ? "⚡" : "⚔";
      const markTag = match.heroId === "cat" && match.markedEnemyUid === ev.uid ? "🎯" : "";
      const chipText = `${orderNums[idx >= 0 ? idx : 0] || idx + 1}${intentIcon}${markTag}`;
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(Math.round(ex - 28), Math.round(ey - 17), markTag ? 32 : 22, 12);
      ctx.fillStyle = markTag ? "#facc15" : pat.type === "charge" ? "#fde047" : "#f8fafc";
      ctx.font = "800 9px Pretendard, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(chipText, Math.round(ex - 27), Math.round(ey - 8));
    });

    // 고화질 다층 빔, 메테오, 투사체, 검기 호, 충격파, 스파크, 데미지 팝업
    if (!reduce) {
      visual.breathBeams.forEach((bm) => {
        const p = 1 - bm.lifeMs / bm.maxLifeMs;
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, bm.lifeMs / bm.maxLifeMs);
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(bm.fromX, bm.fromY);
        ctx.lineTo(bm.toX, bm.toY);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.5;
        ctx.stroke();
        for (let i = 1; i <= 3; i += 1) {
          const rx = bm.fromX + (bm.toX - bm.fromX) * (i / 4) * Math.min(1, p * 1.4 + 0.25);
          const ry = bm.fromY + (bm.toY - bm.fromY) * (i / 4) * Math.min(1, p * 1.4 + 0.25);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 5, 13, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      });

      visual.meteors.forEach((mt) => {
        const prog = 1 - mt.lifeMs / mt.maxLifeMs;
        const my = mt.startY + (mt.endY - mt.startY) * prog;
        ctx.save();
        const trail = ctx.createLinearGradient(0, my - 34, 0, my + 8);
        trail.addColorStop(0, "rgba(250, 204, 21, 0)");
        trail.addColorStop(0.6, "#fb923c");
        trail.addColorStop(1, "#ffffff");
        ctx.fillStyle = trail;
        ctx.beginPath();
        ctx.moveTo(mt.targetX - 7, my);
        ctx.lineTo(mt.targetX, my - 36);
        ctx.lineTo(mt.targetX + 7, my);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(mt.targetX, my, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mt.color;
        ctx.beginPath();
        ctx.arc(mt.targetX, my, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(mt.targetX - 1.5, my - 1.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      visual.projectiles.forEach((pr) => {
        const t = 1 - pr.lifeMs / pr.maxLifeMs;
        const cx = pr.fromX + (pr.toX - pr.fromX) * t;
        const cy = pr.fromY + (pr.toY - pr.fromY) * t;
        const tx = pr.fromX + (pr.toX - pr.fromX) * Math.max(0, t - 0.22);
        const ty = pr.fromY + (pr.toY - pr.fromY) * Math.max(0, t - 0.22);
        ctx.save();
        ctx.strokeStyle = pr.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = Math.max(4, pr.size * 0.72);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(cx, cy, pr.size * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(cx, cy, pr.size * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, pr.size * 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      visual.slashArcs.forEach((sa) => {
        const prog = 1 - sa.lifeMs / sa.maxLifeMs;
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, sa.lifeMs / sa.maxLifeMs);
        ctx.strokeStyle = sa.color;
        ctx.lineWidth = 8.5 - prog * 4;
        ctx.beginPath();
        if (sa.dir >= 0) ctx.arc(sa.x, sa.y, sa.radius + prog * 5, -Math.PI * 0.46, Math.PI * 0.46);
        else ctx.arc(sa.x, sa.y, sa.radius + prog * 5, Math.PI * 0.54, Math.PI * 1.46);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.6;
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
        ctx.arc(sw.x, sw.y, 10 + prog * sw.maxRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, 5 + prog * (sw.maxRadius * 0.72), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      visual.particles.forEach((p) => {
        const a = Math.max(0.15, p.lifeMs / Math.max(1, p.maxLifeMs));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(p.x, p.y);
        ctx.rotate((p.x + p.y) * 0.05);
        ctx.fillStyle = p.color;
        const r = p.size * 0.65;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.4);
        ctx.lineTo(r * 1.1, 0);
        ctx.lineTo(0, r * 1.4);
        ctx.lineTo(-r * 1.1, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-0.8, -0.8, 1.6, 1.6);
        ctx.restore();
      });

      visual.floatingTexts.forEach((ft) => {
        ctx.font = ft.big ? "800 14.5px Pretendard, sans-serif" : "800 12.5px Pretendard, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#0f172a";
        ctx.strokeText(ft.text, Math.round(ft.x), Math.round(ft.y));
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      });

      drawComboArtEffects(ctx, W, H);
      drawUltimateFieldEffects(ctx, W, H);
      drawUltimateCutin(ctx, W, H);
      drawComboBanner(ctx, W);
      drawTurnAndStageBanners(ctx, W);
    }

    ctx.restore();
  }

  /* =========================================================================
   * 13. 메인 게임 루프 (단일 rAF · dt 클램프 · 일시정지/포커스 동결)
   * ========================================================================= */
  let lastFrameTimestamp = performance.now();

  function decayVisualList(list, dt, onUpdate) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const item = list[i];
      item.lifeMs -= dt;
      if (item.lifeMs <= 0) list.splice(i, 1);
      else if (onUpdate) onUpdate(item);
    }
  }

  function advanceUnitClip(anim, dt, setPos) {
    if (anim.pose === "idle") return;
    anim.elapsedMs += dt;
    if (anim.durationMs > 0 && (anim.fromX !== anim.toX || anim.fromY !== anim.toY)) {
      const p = Math.max(0, Math.min(1, anim.elapsedMs / anim.durationMs));
      const ease = 1 - Math.pow(1 - p, 2);
      setPos(anim.fromX + (anim.toX - anim.fromX) * ease, anim.fromY + (anim.toY - anim.fromY) * ease);
    }
    if (anim.elapsedMs >= anim.durationMs) {
      if (anim.toX || anim.toY) setPos(anim.toX, anim.toY);
      anim.pose = "idle";
      anim.elapsedMs = 0;
      anim.durationMs = 0;
    }
  }

  function tick(now) {
    const rawDt = now - lastFrameTimestamp;
    lastFrameTimestamp = now;
    const dt = Math.max(0, Math.min(rawDt, 100));

    if (match.phase === "PLAYING" && match.windowFocused && !visual.ultCutin) {
      match.elapsedMs += dt;
      match.turnRemainingMs -= dt;
      if (match.turnRemainingMs <= 0) handleTurnTimeout();
      else updateTimerDOM();
    }

    const canAnimate = !persisted.settings.reduceMotion && match.phase !== "PAUSED" && match.windowFocused;
    if (canAnimate) {
      visual.animClockMs = (visual.animClockMs + dt) % 600000;

      if (visual.ultCutin) {
        visual.ultCutin.lifeMs -= dt;
        if (visual.ultCutin.lifeMs <= 0) visual.ultCutin = null;
      }
      if (visual.comboBanner) {
        visual.comboBanner.lifeMs -= dt;
        if (visual.comboBanner.lifeMs <= 0) visual.comboBanner = null;
      }
      if (visual.turnBanner) {
        visual.turnBanner.lifeMs -= dt;
        if (visual.turnBanner.lifeMs <= 0) visual.turnBanner = null;
      }
      if (visual.stageBanner) {
        visual.stageBanner.lifeMs -= dt;
        if (visual.stageBanner.lifeMs <= 0) visual.stageBanner = null;
      }
      decayVisualList(visual.ultFieldEffects, dt);
      decayVisualList(visual.comboEffects, dt);

      if (visual.activeClip) {
        const clip = visual.activeClip;
        const clipSpeed =
          clip.isUlt || clip.isStageClear
            ? 1
            : visual.turnQueue.length >= 8
            ? 2.4
            : visual.turnQueue.length >= 4
            ? 1.8
            : visual.turnQueue.length >= 2
            ? 1.35
            : 1;
        clip.elapsedMs += dt * clipSpeed;

        for (let i = 0; i < clip.events.length; i += 1) {
          const ev = clip.events[i];
          if (!ev.fired && clip.elapsedMs >= ev.delayMs) {
            ev.fired = true;
            ev.fn();
          }
        }

        if (clip.elapsedMs >= clip.durationMs) {
          for (let i = 0; i < clip.events.length; i += 1) {
            const ev = clip.events[i];
            if (!ev.fired) {
              ev.fired = true;
              ev.fn();
            }
          }
          const doneCb = clip.onComplete;
          visual.activeClip = null;
          if (doneCb) doneCb();
          if (visual.turnQueue.length > 0 && (match.phase === "PLAYING" || match.phase === "STAGE_CLEAR")) {
            startVisualClip(visual.turnQueue.shift());
          }
        }
      }

      for (let i = visual.scheduledEvents.length - 1; i >= 0; i -= 1) {
        visual.scheduledEvents[i].delayMs -= dt;
        if (visual.scheduledEvents[i].delayMs <= 0) {
          const ev = visual.scheduledEvents.splice(i, 1)[0];
          ev.fn();
        }
      }

      advanceUnitClip(visual.heroAnim, dt, (x, y) => {
        visual.heroVisualPos.x = x;
        visual.heroVisualPos.y = y;
      });
      if (visual.heroAnim.pose === "idle" && !visual.activeClip && visual.turnQueue.length === 0) {
        const hp = getCellCenter(match.heroR, match.heroC);
        const alpha = Math.min(1, dt * 0.025);
        visual.heroVisualPos.x += (hp.x - visual.heroVisualPos.x) * alpha;
        visual.heroVisualPos.y += (hp.y - visual.heroVisualPos.y) * alpha;
      }

      for (const [uid, ev] of visual.enemyVisuals.entries()) {
        advanceUnitClip(ev.anim, dt, (x, y) => {
          ev.x = x;
          ev.y = y;
        });
        ev.hitFlashMs = Math.max(0, ev.hitFlashMs - dt);
        if (ev.lagHp > ev.displayHp) ev.lagHp = Math.max(ev.displayHp, ev.lagHp - dt * 0.065);
        else ev.lagHp = ev.displayHp;

        if (ev.dyingMs > 0) {
          ev.dyingMs -= dt;
          if (ev.dyingMs <= 0) {
            ev.visible = false;
            visual.enemyVisuals.delete(uid);
          }
        }
      }

      if (visual.lagHeroHp > visual.displayHeroHp) {
        visual.lagHeroHp = Math.max(visual.displayHeroHp, visual.lagHeroHp - dt * 0.065);
      } else {
        visual.lagHeroHp = visual.displayHeroHp;
      }

      visual.heroHitFlashMs = Math.max(0, visual.heroHitFlashMs - dt);
      visual.heroGuardMs = Math.max(0, visual.heroGuardMs - dt);
      visual.screenFlashMs = Math.max(0, visual.screenFlashMs - dt);
      visual.shakeMs = Math.max(0, visual.shakeMs - dt);

      decayVisualList(visual.slashArcs, dt);
      decayVisualList(visual.projectiles, dt);
      decayVisualList(visual.breathBeams, dt);
      decayVisualList(visual.meteors, dt);
      decayVisualList(visual.afterimages, dt);
      decayVisualList(visual.shockwaves, dt);

      decayVisualList(visual.particles, dt, (p) => {
        p.x += (p.vx * dt) / 1000;
        p.y += (p.vy * dt) / 1000;
        p.vy += (240 * dt) / 1000;
      });
      decayVisualList(visual.floatingTexts, dt, (ft) => {
        ft.y -= (26 * dt) / 1000;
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
      if (match.phase === "PAUSED") togglePause();
      else startNewGame();
    });

    dom.cmdUp.addEventListener("click", () => executePlayerAction("moveUp"));
    dom.cmdDown.addEventListener("click", () => executePlayerAction("moveDown"));
    dom.cmdLeft.addEventListener("click", () => executePlayerAction("moveLeft"));
    dom.cmdRight.addEventListener("click", () => executePlayerAction("moveRight"));
    dom.cmdAttack.addEventListener("click", () => executePlayerAction("attack"));
    dom.cmdSkill.addEventListener("click", () => executePlayerAction("skill"));
    dom.cmdGuard.addEventListener("click", () => executePlayerAction("guard"));
    dom.cmdUlt.addEventListener("click", () => executePlayerAction("ultimate"));

    if (dom.btnCockpitMode) dom.btnCockpitMode.addEventListener("click", toggleCockpitMode);
    if (dom.btnDeckCockpit) dom.btnDeckCockpit.addEventListener("click", toggleCockpitMode);
    if (dom.btnCockpitRules) dom.btnCockpitRules.addEventListener("click", toggleCockpitDrawer);
    if (dom.btnScreenMode) dom.btnScreenMode.addEventListener("click", cycleScreenMode);
    dom.btnPause.addEventListener("click", togglePause);
    dom.btnMute.addEventListener("click", toggleMute);
    dom.btnMotion.addEventListener("click", toggleReduceMotion);
    dom.btnRestartTop.addEventListener("click", startNewGame);

    function canvasPointToCell(ev) {
      const rect = dom.battleCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = ((ev.clientX - rect.left) / rect.width) * BOARD_GEOM.canvasW;
      const y = ((ev.clientY - rect.top) / rect.height) * BOARD_GEOM.canvasH;
      const c = Math.floor((x - BOARD_GEOM.startX) / (BOARD_GEOM.cellW + BOARD_GEOM.gap));
      const r = Math.floor((y - BOARD_GEOM.gridTopY) / (BOARD_GEOM.cellH + BOARD_GEOM.gap));
      if (r < 0 || r >= GAME_CONFIG.gridRows || c < 0 || c >= GAME_CONFIG.gridCols) return null;
      return { r, c };
    }

    dom.battleCanvas.addEventListener("mousemove", (ev) => {
      const cell = canvasPointToCell(ev);
      if (!cell && !visual.hoverCell) return;
      if (cell && visual.hoverCell && cell.r === visual.hoverCell.r && cell.c === visual.hoverCell.c) return;
      visual.hoverCell = cell;
    });

    dom.battleCanvas.addEventListener("mouseleave", () => {
      visual.hoverCell = null;
    });

    dom.battleCanvas.addEventListener("click", (ev) => {
      const cell = canvasPointToCell(ev);
      if (!cell || match.phase !== "PLAYING") return;
      const dr = cell.r - match.heroR;
      const dc = cell.c - match.heroC;
      if (Math.abs(dr) + Math.abs(dc) === 1) {
        if (dr === -1) executePlayerAction("moveUp");
        else if (dr === 1) executePlayerAction("moveDown");
        else if (dc === -1) executePlayerAction("moveLeft");
        else if (dc === 1) executePlayerAction("moveRight");
      } else if (getEnemyAt(cell.r, cell.c)) {
        executePlayerAction("attack");
      } else if (dr !== 0 || dc !== 0) {
        if (Math.abs(dc) >= Math.abs(dr)) {
          executePlayerAction(dc > 0 ? "moveRight" : "moveLeft");
        } else {
          executePlayerAction(dr > 0 ? "moveDown" : "moveUp");
        }
      }
    });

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
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;

      const key = e.key;
      const lower = key.toLowerCase();

      if (match.phase === "REWARD") {
        if (key === "1") {
          e.preventDefault();
          chooseRelic(0);
          return;
        }
        if (key === "2") {
          e.preventDefault();
          chooseRelic(1);
          return;
        }
        if (key === "3") {
          e.preventDefault();
          chooseRelic(2);
          return;
        }
      }

      if (key === "ArrowUp" || lower === "w") {
        e.preventDefault();
        executePlayerAction("moveUp");
      } else if (key === "ArrowDown" || lower === "s") {
        e.preventDefault();
        executePlayerAction("moveDown");
      } else if (key === "ArrowLeft" || lower === "a") {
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
        if (activeTag === "BUTTON" || activeTag === "A") return;
        e.preventDefault();
        executePlayerAction("attack");
      } else if (lower === "g") {
        e.preventDefault();
        toggleCockpitMode();
      } else if (lower === "i" && (visual.screenMode === "cockpit" || visual.screenMode === "theater")) {
        e.preventDefault();
        toggleCockpitDrawer();
      } else if (key === "Escape") {
        if (!dom.historyDrawer.hidden) {
          e.preventDefault();
          dom.historyDrawer.hidden = true;
          dom.btnToggleHistory.setAttribute("aria-expanded", "false");
          syncAllUI();
        } else if (visual.cockpitDrawerOpen) {
          e.preventDefault();
          visual.cockpitDrawerOpen = false;
          applyScreenModeDOM();
        } else if (visual.screenMode === "cockpit" || visual.screenMode === "theater") {
          e.preventDefault();
          setScreenMode("normal");
        }
      } else if (lower === "f") {
        e.preventDefault();
        cycleScreenMode();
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
        if (activeTag === "BUTTON" || activeTag === "A") return;
        if (match.phase === "READY" || match.phase === "VICTORY" || match.phase === "DEFEAT") {
          e.preventDefault();
          startNewGame();
        } else if (match.phase === "PAUSED") {
          e.preventDefault();
          togglePause();
        }
      }
    });

    window.addEventListener("resize", () => renderBattleStage());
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
      match.windowFocused = !document.hidden;
      if (!document.hidden) lastFrameTimestamp = performance.now();
      syncAllUI();
    });
  }

  /* =========================================================================
   * 15. 초기화 실행
   * ========================================================================= */
  function init() {
    buildHeroRosterCards();
    renderHeaderMascot();
    syncEnemyVisualMap(true);
    bindEventsOnce();
    syncAllUI();
    lastFrameTimestamp = performance.now();
    window.requestAnimationFrame(tick);
  }

  init();
})();
