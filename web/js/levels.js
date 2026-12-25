// REDSHIFT // Handcrafted Levels, Boss Arenas, Props, Lighting & Palettes
(function (RZ) {
  'use strict';

  const FLOOR = 652;
  const W = 1280;
  const H = 720;

  // Room boundary helper (left wall, right wall, ceiling, floor)
  function outerFrame(opts = {}) {
    const arr = [
      { x: 0, y: 0, w: W, h: 32, kind: 'ceil' },
      { x: 0, y: FLOOR, w: W, h: H - FLOOR, kind: 'floor' },
      { x: 0, y: 0, w: 28, h: H, kind: 'wall' }
    ];
    if (!opts.openRight) {
      arr.push({ x: W - 28, y: 0, w: 28, h: H, kind: 'wall' });
    } else {
      // Top frame on right exit so player can exit through lower doorway
      arr.push({ x: W - 28, y: 0, w: 28, h: FLOOR - 150, kind: 'wall' });
    }
    return arr;
  }

  RZ.PALETTES = {
    transit: {
      skyTop: '#050814', skyBot: '#111a34', accent: '#2cf3e9', accent2: '#ffbe40',
      danger: '#ff2952', wall: '#141926', wallEdge: '#2d3b56', floor: '#0f131f',
      puddle: 'rgba(44, 243, 233, 0.14)', fog: 'rgba(18, 28, 56, 0.35)'
    },
    apt4b: {
      skyTop: '#090717', skyBot: '#1d142c', accent: '#ffbe40', accent2: '#2cf3e9',
      danger: '#ff2952', wall: '#1b1420', wallEdge: '#443242', floor: '#140f19',
      puddle: 'rgba(255, 190, 64, 0.08)', fog: 'rgba(42, 22, 48, 0.25)'
    },
    arcade: {
      skyTop: '#090414', skyBot: '#210c2d', accent: '#ff48b0', accent2: '#46ffd0',
      danger: '#ff2952', wall: '#181026', wallEdge: '#422862', floor: '#110b1c',
      puddle: 'rgba(255, 72, 176, 0.16)', fog: 'rgba(40, 12, 54, 0.3)'
    },
    storage: {
      skyTop: '#070e16', skyBot: '#142330', accent: '#6ec9ff', accent2: '#ff3b5c',
      danger: '#ff2952', wall: '#161e28', wallEdge: '#3a4b5c', floor: '#10161e',
      puddle: 'rgba(110, 201, 255, 0.13)', fog: 'rgba(24, 48, 68, 0.38)'
    },
    orchid: {
      skyTop: '#100822', skyBot: '#2a163d', accent: '#f094ff', accent2: '#63ffb8',
      danger: '#ff2952', wall: '#1a1526', wallEdge: '#4d3b66', floor: '#14111e',
      puddle: 'rgba(240, 148, 255, 0.14)', fog: 'rgba(54, 24, 68, 0.32)'
    },
    clinic: {
      skyTop: '#d7d1ce', skyBot: '#ebe6e2', accent: '#ff1f4a', accent2: '#1a1622',
      danger: '#ff1f4a', wall: '#cbc4c0', wallEdge: '#8a7e7b', floor: '#dcd6d2',
      puddle: 'rgba(255, 31, 74, 0.14)', fog: 'rgba(235, 230, 226, 0.18)', lightMode: true
    }
  };

  RZ.LEVELS = {
    // ================= TAPE 01 — NEON TRANSIT =================
    tape01_a: {
      id: 'tape01_a',
      tape: 'TAPE 01 // NEON TRANSIT',
      title: 'PLATFORM A',
      track: 'nightline',
      rain: 'heavy',
      theme: 'transit',
      palette: 'transit',
      spawn: { x: 86, y: FLOOR - 42 },
      solids: [
        ...outerFrame({ openRight: true }),
        // Ticket booth divider with doorway gap at bottom
        { x: 470, y: 32, w: 28, h: 420, kind: 'wall' },
        { x: 470, y: 550, w: 28, h: 102, kind: 'pillar' }, // low cover wall
        // Wait: make clean passable door frame instead of sealing player!
        // Right mezzanine pillar
        { x: 900, y: 492, w: 28, h: 160, kind: 'wall' }
      ].filter((s) => !(s.x === 470 && s.y === 550)), // remove seal — keep crisp tall door!
      oneWays: [
        { x: 180, y: 540, w: 190 },
        { x: 545, y: 540, w: 220 },
        { x: 760, y: 430, w: 240 },
        { x: 1010, y: 525, w: 190 }
      ],
      doors: [
        { x: 476, y: FLOOR - 84, w: 16, h: 84 },
        { x: 476, y: 452, w: 16, h: 116 } // upper half is glass/wall frame? Better clean door height!
      ].slice(0, 1),
      glass: [
        { x: 690, y: 320, w: 10, h: 218 },
        { x: 908, y: 32, w: 10, h: 458 }
      ],
      barrels: [
        { x: 660, y: FLOOR }
      ],
      crates: [
        { x: 300, y: FLOOR, drop: 'bottle' },
        { x: 585, y: 540,   drop: 'chrono' },
        { x: 960, y: FLOOR, drop: 'knife' }
      ],
      cables: [
        { x1: 120, y1: 32, x2: 470, y2: 32, sag: 56 },
        { x1: 498, y1: 32, x2: 908, y2: 32, sag: 74 },
        { x1: 918, y1: 32, x2: 1252, y2: 32, sag: 52 }
      ],
      vents: [
        { x: 240, y: FLOOR },
        { x: 760, y: FLOOR }
      ],
      props: [
        { x: 240, y: 540, type: 'bottle' },
        { x: 820, y: 430, type: 'knife' }
      ],
      signs: [
        { x: 160, y: 180, text: 'LINE 09', color: '#2cf3e9', size: 22 },
        { x: 640, y: 140, text: 'NEW HALCYON', color: '#ffbe40', size: 18 },
        { x: 1060, y: 200, text: 'EXIT \u2192', color: '#ff2952', size: 20 }
      ],
      enemies: [
        { type: 'grunt',  x: 340, y: FLOOR, dir: -1, patrol: [260, 440] },
        { type: 'gunner', x: 610, y: FLOOR, dir: -1, patrol: [540, 720] },
        { type: 'grunt',  x: 840, y: 430,   dir: -1, patrol: [780, 960] },
        { type: 'gunner', x: 1040,y: FLOOR, dir: -1, patrol: [960, 1180] }
      ],
      exitZone: { x: 1210, y: FLOOR - 150, w: 70, h: 150 },
      clearMsg: 'YES. THAT SHOULD WORK.'
    },

    tape01_b: {
      id: 'tape01_b',
      tape: 'TAPE 01 // NEON TRANSIT',
      title: 'MAINTENANCE DECK',
      track: 'nightline',
      rain: 'light',
      theme: 'transit',
      palette: 'transit',
      spawn: { x: 80, y: FLOOR - 42 },
      solids: [
        ...outerFrame({ openRight: true }),
        // Upper office floor with central drop shaft
        { x: 320, y: 420, w: 320, h: 24, kind: 'floor' },
        { x: 780, y: 420, w: 340, h: 24, kind: 'floor' },
        // Mid divider wall (doorway on floor)
        { x: 620, y: 444, w: 24, h: 124, kind: 'wall' }
      ],
      oneWays: [
        { x: 130, y: 540, w: 170 },
        { x: 220, y: 445, w: 100 },
        { x: 640, y: 420, w: 140 },
        { x: 960, y: 540, w: 180 },
        { x: 430, y: 315, w: 240 }
      ],
      doors: [
        { x: 624, y: FLOOR - 84, w: 16, h: 84 }
      ],
      glass: [
        { x: 470, y: 210, w: 10, h: 210 },
        { x: 940, y: 210, w: 10, h: 210 }
      ],
      barrels: [
        { x: 430, y: FLOOR },
        { x: 900, y: 420 }
      ],
      crates: [
        { x: 260, y: FLOOR, drop: 'cleaver' },
        { x: 860, y: FLOOR, drop: 'chrono' }
      ],
      cables: [
        { x1: 60, y1: 32, x2: 620, y2: 32, sag: 64 },
        { x1: 644, y1: 32, x2: 1220, y2: 32, sag: 68 }
      ],
      vents: [
        { x: 540, y: FLOOR },
        { x: 1080, y: FLOOR }
      ],
      lasers: [
        { x: 710, y: 444, w: 6, h: 208, period: 3.0, offset: 0.2, onRatio: 0.56 }
      ],
      props: [
        { x: 200, y: 540, type: 'cleaver' },
        { x: 540, y: 315, type: 'bottle' }
      ],
      signs: [
        { x: 240, y: 150, text: 'AUTHORIZED', color: '#ff2952', size: 17 },
        { x: 840, y: 150, text: 'SECTOR 04', color: '#2cf3e9', size: 22 }
      ],
      enemies: [
        { type: 'gunner',  x: 380, y: FLOOR, dir: -1, patrol: [290, 520] },
        { type: 'shield',  x: 520, y: 420,   dir: -1, patrol: [380, 590] },
        { type: 'grunt',   x: 840, y: FLOOR, dir: -1, patrol: [760, 1020] },
        { type: 'shotgun', x: 1020,y: 420,   dir: -1, patrol: [840, 1080] },
        { type: 'gunner',  x: 1120,y: FLOOR, dir: -1, patrol: [1000, 1180] }
      ],
      exitZone: { x: 1210, y: FLOOR - 150, w: 70, h: 150 },
      clearMsg: 'COURIER CORNERED.'
    },

    // ================= HUB — APARTMENT 4B =================
    apt4b: {
      id: 'apt4b',
      tape: 'APT 4B // RAIN',
      title: 'HOME — 01:17 AM',
      track: 'rain',
      rain: 'heavy',
      theme: 'apt4b',
      palette: 'apt4b',
      hub: true,
      spawn: { x: 260, y: FLOOR - 42 },
      solids: outerFrame(),
      oneWays: [],
      doors: [],
      glass: [],
      signs: [
        { x: 160, y: 200, text: 'LAUNDRY 24H', color: '#ff48b0', size: 16 },
        { x: 960, y: 210, text: 'NO VACANCY', color: '#ffbe40', size: 15 }
      ],
      enemies: [],
      interactables: [
        { id: 'cassette', x: 380, w: 96, label: 'CASSETTE DECK [MUSIC]', action: 'jukebox' },
        { id: 'window',   x: 640, w: 120, label: 'RAIN WINDOW', action: 'window' },
        { id: 'mina',     x: 1020, w: 100, label: 'UNIT 4A — MINA [KNOCK]', action: 'mina' }
      ]
    },

    // ================= TAPE 02 — GLASS ARCADE =================
    tape02_a: {
      id: 'tape02_a',
      tape: 'TAPE 02 // GLASS ARCADE',
      title: 'CHINATOWN ROOFTOPS',
      track: 'arcade',
      rain: 'heavy',
      theme: 'arcade',
      palette: 'arcade',
      spawn: { x: 84, y: 470 - 42 },
      solids: [
        { x: 0, y: 0, w: W, h: 32, kind: 'ceil' },
        { x: 0, y: 0, w: 28, h: H, kind: 'wall' },
        { x: W - 28, y: 0, w: 28, h: 370, kind: 'wall' },
        // Rooftop blocks with gaps (lower safety alley catches & allows wall jump!)
        { x: 0, y: 470, w: 300, h: 250, kind: 'wall' },
        { x: 400, y: 520, w: 280, h: 200, kind: 'wall' },
        { x: 780, y: 440, w: 240, h: 280, kind: 'wall' },
        { x: 1100, y: 520, w: 180, h: 200, kind: 'wall' },
        // Lower rain-soaked alley floor so falls aren't cheap pits
        { x: 0, y: FLOOR, w: W, h: H - FLOOR, kind: 'floor' }
      ],
      oneWays: [
        { x: 295, y: 555, w: 105 },
        { x: 675, y: 545, w: 105 },
        { x: 1015, y: 555, w: 90 },
        { x: 455, y: 410, w: 180 },
        { x: 800, y: 335, w: 190 }
      ],
      glass: [
        { x: 540, y: 300, w: 10, h: 110 },
        { x: 900, y: 230, w: 10, h: 105 }
      ],
      barrels: [
        { x: 540, y: 520 },
        { x: 920, y: 440 }
      ],
      props: [
        { x: 220, y: 470, type: 'bottle' },
        { x: 510, y: 410, type: 'knife' }
      ],
      signs: [
        { x: 170, y: 170, text: 'STARLIGHT', color: '#ff48b0', size: 22 },
        { x: 590, y: 120, text: 'NOCTURNE', color: '#46ffd0', size: 24 },
        { x: 1020, y: 160, text: 'ARCADE \u2192', color: '#ffbe40', size: 20 }
      ],
      enemies: [
        { type: 'gunner',   x: 470, y: 520, dir: -1, patrol: [425, 630] },
        { type: 'assassin', x: 560, y: 410, dir: -1, patrol: [470, 620] },
        { type: 'shotgun',  x: 860, y: 440, dir: -1, patrol: [805, 980] },
        { type: 'gunner',   x: 910, y: 335, dir: -1, patrol: [820, 975] },
        { type: 'grunt',    x: 1160,y: 520, dir: -1, patrol: [1115, 1230] }
      ],
      exitZone: { x: 1205, y: 370, w: 75, h: 150 },
      clearMsg: 'SIGNAL LOCATED.'
    },

    tape02_b: {
      id: 'tape02_b',
      tape: 'TAPE 02 // GLASS ARCADE',
      title: 'CRT HALL',
      track: 'arcade',
      rain: 'indoor',
      theme: 'arcade',
      palette: 'arcade',
      spawn: { x: 84, y: FLOOR - 42 },
      solids: [
        ...outerFrame({ openRight: true }),
        { x: 380, y: 410, w: 26, h: 158, kind: 'wall' },
        { x: 840, y: 32, w: 26, h: 390, kind: 'wall' }
      ],
      oneWays: [
        { x: 120, y: 530, w: 210 },
        { x: 430, y: 515, w: 260 },
        { x: 640, y: 405, w: 195 },
        { x: 920, y: 520, w: 240 },
        { x: 1000, y: 400, w: 190 }
      ],
      doors: [
        { x: 385, y: FLOOR - 84, w: 16, h: 84 }
      ],
      glass: [
        { x: 630, y: 240, w: 10, h: 165 },
        { x: 848, y: 422, w: 10, h: 230 }
      ],
      barrels: [
        { x: 520, y: FLOOR },
        { x: 1060, y: FLOOR }
      ],
      crates: [
        { x: 200, y: FLOOR, drop: 'bottle' },
        { x: 700, y: FLOOR, drop: 'chrono' }
      ],
      cables: [
        { x1: 40, y1: 32, x2: 380, y2: 32, sag: 58 },
        { x1: 406, y1: 32, x2: 840, y2: 32, sag: 78 }
      ],
      vents: [
        { x: 310, y: FLOOR }
      ],
      lasers: [
        { x: 750, y: 410, w: 6, h: 242, period: 2.5, offset: 0, onRatio: 0.52 }
      ],
      props: [
        { x: 240, y: 530, type: 'bottle' },
        { x: 690, y: 405, type: 'cleaver' },
        { x: 960, y: 520, type: 'knife' }
      ],
      signs: [
        { x: 210, y: 180, text: 'INSERT COIN', color: '#46ffd0', size: 20 },
        { x: 560, y: 140, text: 'HIGH SCORE', color: '#ff48b0', size: 22 },
        { x: 1040, y: 150, text: 'ON AIR', color: '#ff2952', size: 22 }
      ],
      enemies: [
        { type: 'shield',   x: 490, y: FLOOR, dir: -1, patrol: [420, 620] },
        { type: 'gunner',   x: 560, y: 515,   dir: -1, patrol: [450, 670] },
        { type: 'assassin', x: 720, y: 405,   dir: -1, patrol: [655, 815] },
        { type: 'shotgun',  x: 960, y: FLOOR, dir: -1, patrol: [890, 1140] },
        { type: 'gunner',   x: 1090,y: 400,   dir: -1, patrol: [1015, 1175] },
        { type: 'grunt',    x: 1120,y: 520,   dir: -1, patrol: [950, 1145] }
      ],
      exitZone: { x: 1210, y: FLOOR - 150, w: 70, h: 150 },
      clearMsg: 'BROADCAST INTERCEPTED.'
    },

    // ================= TAPE 03 — COLD STORAGE =================
    tape03_a: {
      id: 'tape03_a',
      tape: 'TAPE 03 // COLD STORAGE',
      title: 'FREEZER WING — PIER 7',
      track: 'redward',
      rain: 'none',
      theme: 'storage',
      palette: 'storage',
      spawn: { x: 84, y: FLOOR - 42 },
      solids: [
        ...outerFrame({ openRight: true }),
        // Wall-jump meat locker chimney with upper & lower doorways
        { x: 460, y: 210, w: 26, h: 442, kind: 'wall' },
        { x: 640, y: 32,  w: 26, h: 254, kind: 'wall' },
        { x: 640, y: 370, w: 26, h: 120, kind: 'wall' },
        // Upper catwalk bridge across freezer
        { x: 666, y: 370, w: 300, h: 24, kind: 'floor' }
      ],
      oneWays: [
        { x: 140, y: 540, w: 200 },
        { x: 250, y: 430, w: 210 },
        { x: 180, y: 315, w: 180 },
        { x: 355, y: 210, w: 105 },
        { x: 486, y: 520, w: 154 },
        { x: 486, y: 375, w: 154 },
        { x: 966, y: 495, w: 200 }
      ],
      doors: [
        { x: 466, y: 126, w: 16, h: 84 }
      ],
      glass: [
        { x: 840, y: 170, w: 10, h: 200 }
      ],
      barrels: [
        { x: 320, y: FLOOR },
        { x: 820, y: FLOOR },
        { x: 860, y: 370 }
      ],
      crates: [
        { x: 190, y: FLOOR, drop: 'cleaver' },
        { x: 560, y: 520,   drop: 'chrono' }
      ],
      cables: [
        { x1: 40, y1: 32, x2: 460, y2: 32, sag: 62 },
        { x1: 666, y1: 32, x2: 1220, y2: 32, sag: 70 }
      ],
      vents: [
        { x: 390, y: FLOOR },
        { x: 1050, y: FLOOR }
      ],
      lasers: [
        { x: 740, y: 394, w: 6, h: 258, period: 2.3, offset: 0.4, onRatio: 0.55 },
        { x: 960, y: 394, w: 6, h: 258, period: 2.3, offset: 1.4, onRatio: 0.55 }
      ],
      props: [
        { x: 210, y: 540, type: 'cleaver' },
        { x: 560, y: 375, type: 'knife' },
        { x: 1030, y: 495, type: 'cleaver' }
      ],
      signs: [
        { x: 190, y: 120, text: '-18\u00B0C', color: '#6ec9ff', size: 28 },
        { x: 810, y: 110, text: 'BIO-VAULT 07', color: '#ff3b5c', size: 20 }
      ],
      enemies: [
        { type: 'shield',   x: 290, y: FLOOR, dir: -1, patrol: [200, 420] },
        { type: 'gunner',   x: 360, y: 430,   dir: -1, patrol: [265, 440] },
        { type: 'grunt',    x: 560, y: FLOOR, dir: -1, patrol: [500, 620] },
        { type: 'assassin', x: 740, y: 370,   dir: -1, patrol: [680, 930] },
        { type: 'shotgun',  x: 880, y: FLOOR, dir: -1, patrol: [770, 940] },
        { type: 'sniper',   x: 1120,y: 495,   dir: -1, patrol: [990, 1145] },
        { type: 'gunner',   x: 1090,y: FLOOR, dir: -1, patrol: [1000, 1190] }
      ],
      exitZone: { x: 1210, y: FLOOR - 150, w: 70, h: 150 },
      clearMsg: 'LEDGER ROOM AHEAD.'
    },

    tape03_boss: {
      id: 'tape03_boss',
      tape: 'TAPE 03 // BOSS DUEL',
      title: 'COLD STORAGE — ROUX',
      track: 'redward',
      rain: 'none',
      theme: 'storage',
      palette: 'storage',
      bossRoom: true,
      spawn: { x: 140, y: FLOOR - 42 },
      solids: outerFrame(),
      oneWays: [
        { x: 180, y: 505, w: 220 },
        { x: 530, y: 420, w: 220 },
        { x: 880, y: 505, w: 220 }
      ],
      doors: [],
      glass: [],
      barrels: [],
      props: [
        { x: 280, y: 505, type: 'cleaver' },
        { x: 640, y: 420, type: 'knife' },
        { x: 990, y: 505, type: 'cleaver' }
      ],
      signs: [
        { x: 640, y: 155, text: 'CONTAINMENT 04', color: '#ff2952', size: 22 }
      ],
      enemies: [
        { type: 'boss_roux', x: 1030, y: FLOOR, dir: -1 }
      ],
      clearMsg: 'MASK SHATTERED.'
    },

    // ================= TAPE 04 — ORCHID ROOF =================
    tape04_a: {
      id: 'tape04_a',
      tape: 'TAPE 04 // ORCHID ROOF',
      title: 'GLASS CONSERVATORY',
      track: 'orchid',
      rain: 'heavy',
      theme: 'orchid',
      palette: 'orchid',
      spawn: { x: 84, y: FLOOR - 42 },
      solids: [
        ...outerFrame({ openRight: true }),
        { x: 420, y: 460, w: 26, h: 192, kind: 'pillar' },
        { x: 760, y: 360, w: 26, h: 292, kind: 'pillar' }
      ],
      oneWays: [
        { x: 140, y: 530, w: 210 },
        { x: 260, y: 410, w: 180 },
        { x: 460, y: 470, w: 260 },
        { x: 560, y: 340, w: 210 },
        { x: 810, y: 485, w: 240 },
        { x: 920, y: 355, w: 260 },
        { x: 1040, y: 530, w: 160 }
      ],
      glass: [
        { x: 428, y: 32, w: 10, h: 428 },
        { x: 768, y: 32, w: 10, h: 328 },
        { x: 1060, y: 120, w: 10, h: 235 }
      ],
      barrels: [
        { x: 640, y: FLOOR },
        { x: 930, y: FLOOR }
      ],
      lasers: [
        { x: 580, y: 470, w: 6, h: 182, period: 2.2, offset: 0, onRatio: 0.5 },
        { x: 980, y: 355, w: 6, h: 297, period: 2.2, offset: 1.0, onRatio: 0.5 }
      ],
      props: [
        { x: 320, y: 410, type: 'knife' },
        { x: 660, y: 340, type: 'bottle' },
        { x: 880, y: 485, type: 'knife' }
      ],
      signs: [
        { x: 220, y: 160, text: 'ORCHID WING', color: '#f094ff', size: 22 },
        { x: 960, y: 140, text: 'PENTHOUSE \u2192', color: '#63ffb8', size: 20 }
      ],
      enemies: [
        { type: 'gunner',   x: 330, y: FLOOR, dir: -1, patrol: [230, 400] },
        { type: 'assassin', x: 560, y: 470,   dir: -1, patrol: [480, 700] },
        { type: 'sniper',   x: 680, y: 340,   dir: -1, patrol: [590, 745] },
        { type: 'shield',   x: 600, y: FLOOR, dir: -1, patrol: [470, 720] },
        { type: 'shotgun',  x: 880, y: FLOOR, dir: -1, patrol: [810, 1020] },
        { type: 'sniper',   x: 1120,y: 355,   dir: -1, patrol: [960, 1155] },
        { type: 'assassin', x: 1090,y: 530,   dir: -1, patrol: [1045, 1185] }
      ],
      exitZone: { x: 1210, y: FLOOR - 150, w: 70, h: 150 },
      clearMsg: 'ELENA IS WAITING.'
    },

    // ================= TAPE 05 — ZERO HOUR CLINIC =================
    tape05_a: {
      id: 'tape05_a',
      tape: 'TAPE 05 // ZERO HOUR',
      title: 'MERCER CLINIC LOBBY',
      track: 'zerohour',
      rain: 'light',
      theme: 'clinic',
      palette: 'clinic',
      spawn: { x: 84, y: FLOOR - 42 },
      solids: [
        ...outerFrame({ openRight: true }),
        { x: 420, y: 32, w: 26, h: 360, kind: 'wall' },
        { x: 820, y: 32, w: 26, h: 360, kind: 'wall' }
      ],
      oneWays: [
        { x: 160, y: 525, w: 220 },
        { x: 480, y: 525, w: 280 },
        { x: 490, y: 395, w: 260 },
        { x: 900, y: 525, w: 260 },
        { x: 930, y: 395, w: 220 }
      ],
      doors: [
        { x: 425, y: FLOOR - 84, w: 16, h: 84 },
        { x: 825, y: FLOOR - 84, w: 16, h: 84 }
      ],
      glass: [
        { x: 615, y: 120, w: 10, h: 275 },
        { x: 1015, y: 120, w: 10, h: 275 }
      ],
      barrels: [
        { x: 580, y: FLOOR },
        { x: 1000, y: FLOOR }
      ],
      crates: [
        { x: 260, y: FLOOR, drop: 'vial' },
        { x: 700, y: FLOOR, drop: 'chrono' }
      ],
      lasers: [
        { x: 740, y: 395, w: 6, h: 257, period: 2.0, offset: 0.1, onRatio: 0.48 }
      ],
      props: [
        { x: 250, y: 525, type: 'vial' },
        { x: 620, y: 395, type: 'cleaver' },
        { x: 960, y: 525, type: 'knife' }
      ],
      signs: [
        { x: 220, y: 150, text: 'SOLSTICE', color: '#ff1f4a', size: 24 },
        { x: 640, y: 140, text: 'RECEPTION', color: '#1a1622', size: 18 },
        { x: 1040, y: 150, text: 'ARCHIVE \u2192', color: '#ff1f4a', size: 20 }
      ],
      enemies: [
        { type: 'shield',   x: 340, y: FLOOR, dir: -1, patrol: [260, 405] },
        { type: 'assassin', x: 520, y: 525,   dir: -1, patrol: [490, 740] },
        { type: 'shotgun',  x: 690, y: FLOOR, dir: -1, patrol: [520, 780] },
        { type: 'sniper',   x: 680, y: 395,   dir: -1, patrol: [510, 735] },
        { type: 'assassin', x: 960, y: FLOOR, dir: -1, patrol: [860, 1140] },
        { type: 'shield',   x: 1080,y: FLOOR, dir: -1, patrol: [980, 1180] },
        { type: 'sniper',   x: 1080,y: 395,   dir: -1, patrol: [945, 1135] }
      ],
      exitZone: { x: 1210, y: FLOOR - 150, w: 70, h: 150 },
      clearMsg: 'DR. MERCER AWAITS.'
    },

    tape05_boss: {
      id: 'tape05_boss',
      tape: 'TAPE 05 // FINAL BOSS',
      title: 'THE ARCHIVIST — DR. MERCER',
      track: 'zerohour',
      rain: 'light',
      theme: 'clinic',
      palette: 'clinic',
      bossRoom: true,
      spawn: { x: 130, y: FLOOR - 42 },
      solids: outerFrame(),
      oneWays: [
        { x: 160, y: 500, w: 220 },
        { x: 520, y: 395, w: 240 },
        { x: 900, y: 500, w: 220 }
      ],
      doors: [],
      glass: [
        { x: 635, y: 32, w: 10, h: 160 }
      ],
      barrels: [],
      props: [
        { x: 260, y: 500, type: 'vial' },
        { x: 640, y: 395, type: 'knife' },
        { x: 1010, y: 500, type: 'vial' }
      ],
      signs: [
        { x: 640, y: 245, text: 'CASE SL-09', color: '#cc0e36', size: 22 }
      ],
      enemies: [
        { type: 'boss_mercer', x: 1060, y: FLOOR, dir: -1 }
      ],
      clearMsg: 'LOOP SHATTERED.'
    }
  };
})((window.RZ = window.RZ || {}));
