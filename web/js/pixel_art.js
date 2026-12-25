// REDSHIFT // Procedural Multi-Frame 2D Pixel-Art Sprite Baker (crisp Point-scaled grids, buttery 60-144 FPS motion!)
(function (RZ) {
  'use strict';

  function makeSprite(w, h, palette, rows, flip = false) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(flip ? w - 1 - x : x, y, 1, 1);
      }
    }
    return c;
  }

  // Build crisp 20x28 pixel-art character sprites (rendered cleanly at ~2.6x with imageSmoothingEnabled=false!)
  const KAI_PAL = {
    'H': '#111424', // dark messy hair
    'h': '#2cf3e9', // cyan hair rim highlight
    'S': '#f0cdb6', // warm skin
    's': '#cfa48e', // shadow skin
    'E': '#2cf3e9', // glowing eye
    'R': '#ff2952', // crimson scarf
    'r': '#bf1034', // dark scarf shadow
    'C': '#182034', // obsidian trenchcoat
    'c': '#293654', // lit coat lapel
    'l': '#48608a', // coat rim highlight
    'B': '#0c0d18', // dark pants/boots
    'G': '#ffbe40', // gold katana tsuba
    'W': '#f6fbff', // white-hot blade steel
    'K': '#87e5ff'  // blade cyan gleam
  };

  const KAI_IDLE_1 = [
    '.......HHHhh........',
    '......HHHHHHh.......',
    '.....HHHHHHHhh......',
    '......SSSSSEs.......',
    '......SSSSSSs.......',
    '.......RRRRR........',
    '....rrRRRRRRR.......',
    '...rrRCCCcCCCl......',
    '.....CCCCccCCCl.....',
    '....CCCCcccCCCl.....',
    '....CCCCcGCCCKWW....',
    '...CCCCccCGGKKWWW...',
    '...CCCcccCCCcC.KW...',
    '...CCCccCCCCc...K...',
    '...CCccCCCCCC.......',
    '....CCcCCCCCC.......',
    '....CCCCcCCC........',
    '....BBBB.BBBB.......',
    '....BBB...BBB.......',
    '....BBB...BBB.......',
    '....BBB...BBBB......',
    '...BBBB....BBB......',
    '...BBBB....BBBB.....',
    '....................'
  ];

  const KAI_IDLE_2 = [
    '....................',
    '.......HHHhh........',
    '......HHHHHHh.......',
    '.....HHHHHHHhh......',
    '......SSSSSEs.......',
    '......SSSSSSs.......',
    '.......RRRRR........',
    '...rrRRRRRRRR.......',
    '...rrRCCCcCCCl......',
    '.....CCCCccCCCl.....',
    '....CCCCcccCCCl.....',
    '....CCCCcGCCCKWW....',
    '...CCCCccCGGKKWWW...',
    '...CCCcccCCCcC.KW...',
    '...CCCccCCCCc...K...',
    '...CCccCCCCCC.......',
    '....CCcCCCCCC.......',
    '....CCCCcCCC........',
    '....BBBB.BBBB.......',
    '....BBB...BBB.......',
    '....BBB...BBB.......',
    '...BBBB...BBBB......',
    '...BBBB....BBBB.....',
    '....................'
  ];

  const KAI_RUN_1 = [
    '........HHHhh.......',
    '.......HHHHHHh......',
    '......HHHHHHHhh.....',
    '.......SSSSSEs......',
    '.......SSSSSSs......',
    '.....rrRRRRR........',
    '..rrRRRRRRRRc.......',
    '....CCCCcccCCCl.....',
    '...CCCCccCGGKWW.....',
    '..CCCCcccCGGKKWWW...',
    '..CCCcccCCCCCC.KWW..',
    '.CCCccCCCCCCC...KW..',
    '.CCccCCCCCCCC.......',
    '..CCCCCCCCCC........',
    '...BBBB..BBBB.......',
    '..BBB.....BBBB......',
    '.BBBB......BBBB.....',
    '.BBB........BBBB....',
    'BBB..........BBB....',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................'
  ];

  const KAI_RUN_2 = [
    '........HHHhh.......',
    '.......HHHHHHh......',
    '......HHHHHHHhh.....',
    '.......SSSSSEs......',
    '.......SSSSSSs......',
    '....rrRRRRRR........',
    '.rrrRRRRRRRRc.......',
    '....CCCCcccCCCl.....',
    '...CCCCccCGGKWW.....',
    '...CCCcccCGGKKWWW...',
    '..CCCcccCCCCCC.KWW..',
    '..CCccCCCCCCC...KW..',
    '...CCCCCCCCCC.......',
    '....BBBBBBBB........',
    '....BBBB.BBB........',
    '.....BBB.BBB........',
    '....BBB..BBBB.......',
    '...BBBB...BBB.......',
    '...BBB....BBBB......',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................'
  ];

  const KAI_SLASH = [
    '.......HHHhh........',
    '......HHHHHHh.......',
    '.....HHHHHHHhh......',
    '......SSSSSEs..WW...',
    '......SSSSSSs.KKWW..',
    '....rrRRRRRR.KKWW...',
    '..rrRRRRRRRCcGKW....',
    '...CCCCCccCCCGW.....',
    '..CCCCCcccCCCc......',
    '..CCCCccCCCCC.......',
    '.CCCCccCCCCCC.......',
    '.CCCccCCCCCC........',
    '..CCCCCCCC..........',
    '...BBBB.BBBB........',
    '..BBBB...BBBB.......',
    '..BBB.....BBBB......',
    '.BBBB......BBBB.....',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................'
  ];

  const KAI_JUMP = [
    '........HHHhh.......',
    '.......HHHHHHh......',
    '......HHHHHHHhh.....',
    '.......SSSSSEs......',
    '.......SSSSSSs......',
    '....rrRRRRRR........',
    '..rrRRRRRRRRc.......',
    '....CCCCcccCCCl.....',
    '...CCCCccCGGKWW.....',
    '...CCCcccCGGKKWWW...',
    '..CCCcccCCCCCC.KW...',
    '..CCccCCCCCC........',
    '...CCCCCCCC.........',
    '...BBBB.BBBB........',
    '..BBBB...BBBB.......',
    '..BBB.....BBB.......',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................'
  ];

  function buildEnemyPal(type) {
    switch (type) {
      case 'gunner':
        return { H: '#1c1824', h: '#ffbe40', S: '#e6c2aa', E: '#ffbe40', C: '#2b3c52', c: '#425978', A: '#ffbe40', B: '#141722', W: '#d8e4f0', g: '#1c202c', M: '#e6c2aa' };
      case 'shotgun':
        return { H: '#26141a', h: '#ff5d38', S: '#ddb69c', E: '#ff5d38', C: '#4a2228', c: '#70343c', A: '#ff5d38', B: '#181016', W: '#f0f4f8', g: '#261a20', M: '#ddb69c' };
      case 'shield':
        return { H: '#182436', h: '#6ec9ff', S: '#203044', E: '#6ec9ff', C: '#1d364d', c: '#30587a', A: '#6ec9ff', B: '#111a26', W: '#bceeff', g: '#18344c', M: '#1e3044' };
      case 'sniper':
        return { H: '#2a1640', h: '#f094ff', S: '#e0d2e8', E: '#f094ff', C: '#34204c', c: '#4f3272', A: '#f094ff', B: '#161022', W: '#f4e6ff', g: '#1f162e', M: '#2a1640' };
      case 'assassin':
        return { H: '#3c0b1a', h: '#ff2952', S: '#edd8dc', E: '#ff2952', C: '#4a0e20', c: '#781834', A: '#ff2952', B: '#18080e', W: '#ffe4ea', g: '#ff2952', M: '#260812' };
      case 'boss_roux':
        return { H: '#1a0a12', h: '#ff2952', S: '#f7f2f4', E: '#09060d', C: '#1e0b16', c: '#42162c', A: '#ff2952', B: '#10060c', W: '#ff708e', g: '#ff2952', M: '#f7f2f4' };
      case 'boss_mercer':
        return { H: '#5e5b64', h: '#d4d0d8', S: '#ebd0bd', E: '#ffbe40', C: '#f2ede8', c: '#d8d0c8', A: '#d91640', B: '#1c1824', W: '#ff2952', g: '#ffbe40', M: '#ebd0bd' };
      default: // grunt
        return { H: '#201828', h: '#ff708e', S: '#e6c6b0', E: '#ff708e', C: '#302944', c: '#4e426c', A: '#ff708e', B: '#15121e', W: '#e8eef5', g: '#282236', M: '#e6c6b0' };
    }
  }

  const ENEMY_MELEE = [
    '.......HHHHh........',
    '......HHHHHHh.......',
    '......MMMMME........',
    '......SSSSSS........',
    '.......AAAA.........',
    '.....CCCCcCCC.......',
    '....CCCCccCCCA......',
    '....CCCcccCCC.WW....',
    '....CCCcACCCC..WW...',
    '....CCCcccCCC...WW..',
    '....CCCCCCCC........',
    '....CCCCCCCC........',
    '....CCCCCCCC........',
    '....BBBB.BBBB.......',
    '....BBB...BBB.......',
    '....BBB...BBB.......',
    '...BBBB...BBBB......',
    '...BBBB....BBB......'
  ];

  const ENEMY_GUN = [
    '.......HHHHh........',
    '......HHHHHHh.......',
    '......MMMMME........',
    '......SSSSSS........',
    '.......AAAA.........',
    '.....CCCCcCCC.......',
    '....CCCCccCCCgggg...',
    '....CCCcccCCggggWWW.',
    '....CCCcACCCCgg.....',
    '....CCCcccCCC.......',
    '....CCCCCCCC........',
    '....CCCCCCCC........',
    '....CCCCCCCC........',
    '....BBBB.BBBB.......',
    '....BBB...BBB.......',
    '....BBB...BBB.......',
    '...BBBB...BBBB......',
    '...BBBB....BBB......'
  ];

  const ENEMY_SHIELD = [
    '.......HHHHh........',
    '......HHHHHHh..AA...',
    '......MMMMME..AgWA..',
    '......MMMMMM..AgWA..',
    '.......AAAA...AgWA..',
    '.....CCCCcCCC.AgWA..',
    '....CCCCccCCC.AgWA..',
    '....CCCcccCCC.AgWA..',
    '....CCCcACCCC.AgWA..',
    '....CCCcccCCC.AgWA..',
    '....CCCCCCCC..AgWA..',
    '....CCCCCCCC..AgWA..',
    '....CCCCCCCC..AAAA..',
    '....BBBB.BBBB.......',
    '....BBB...BBB.......',
    '...BBBB...BBBB......',
    '...BBBB....BBB......',
    '....................'
  ];

  const BOSS_MERCER = [
    '.......hhhhh........',
    '......HHHHHHH.......',
    '......SSgggSS.......',
    '......SSgEgSS.......',
    '......SSSSSSS.......',
    '......BBABBB........',
    '....CCCCBACCCC......',
    '...CCCCCBACCCCC.....',
    '..CCCCCcBACCCcCC....',
    '..CCCCccBACCCcWW....',
    '.CCCCcccBACCCC.WW...',
    '.CCCccCCCCCCCC..WW..',
    '.CCCcCCCCCCCCC...WW.',
    '.CCcCCCCCCCCCC......',
    '...BBBBBBBBBB.......',
    '...BBBB..BBBB.......',
    '...BBB....BBB.......',
    '..BBBB....BBBB......',
    '..BBBB....BBBB......',
    '....................'
  ];

  const BOSS_ROUX = [
    '.......HHHHh........',
    '......HHHHHHh.......',
    '......MMAMMM........',
    '......MEMAME........',
    '......MMAMMM........',
    '..AA...AAAA.........',
    '.AAAACCCcCCCC.......',
    'AAAACCCCccCCCC.WW...',
    '..ACCCCcccCCCc.WW...',
    '...CCCcACCCCC.WW....',
    '..CCCCcccCCCCWW.....',
    '.CCCCccCCCCCCW......',
    '.CCCccCCCCCCC.......',
    '..CCCCCCCCCC........',
    '...BBBB.BBBB........',
    '...BBB...BBB........',
    '..BBBB...BBBB.......',
    '..BBBB....BBB.......',
    '....................',
    '....................'
  ];

  // Crisp pixel-art sprite cache
  const cache = { kai: {}, enemies: {} };
  function initCache() {
    cache.kai.idle1 = makeSprite(20, 24, KAI_PAL, KAI_IDLE_1, false);
    cache.kai.idle2 = makeSprite(20, 24, KAI_PAL, KAI_IDLE_2, false);
    cache.kai.run1  = makeSprite(20, 24, KAI_PAL, KAI_RUN_1, false);
    cache.kai.run2  = makeSprite(20, 24, KAI_PAL, KAI_RUN_2, false);
    cache.kai.slash = makeSprite(20, 24, KAI_PAL, KAI_SLASH, false);
    cache.kai.jump  = makeSprite(20, 24, KAI_PAL, KAI_JUMP, false);

    for (const type of ['grunt', 'gunner', 'shotgun', 'shield', 'sniper', 'assassin', 'boss_roux', 'boss_mercer']) {
      const p = buildEnemyPal(type);
      const grid = type === 'boss_mercer' ? BOSS_MERCER : type === 'boss_roux' ? BOSS_ROUX :
                   type === 'shield' ? ENEMY_SHIELD :
                   (type === 'gunner' || type === 'shotgun' || type === 'sniper') ? ENEMY_GUN : ENEMY_MELEE;
      cache.enemies[type] = makeSprite(20, grid.length, p, grid, false);
    }
  }

  initCache();
  RZ.pixelSprites = cache;
})((window.RZ = window.RZ || {}));
