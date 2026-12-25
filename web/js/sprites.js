// REDSHIFT // High-Clarity Neo-Noir Environments, Articulated Characters, Sharp Lighting & Hi-Res Portraits
(function (RZ) {
  'use strict';

  const W = RZ.W;
  const H = RZ.H;
  const FLOOR = 652;

  function hash(i) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Sharp, legible neon signage (no muddy blur on bright backgrounds!)
  function drawNeonSign(ctx, s, time, lightMode) {
    const flicker = Math.sin(time * 9 + s.x * 0.1) > 0.975 ? 0.55 : 1;
    ctx.save();
    ctx.font = `900 ${s.size || 20}px "Segoe UI", Consolas, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(s.text).width + 26;
    const h = (s.size || 20) + 14;
    // Crisp backing plaque so signage is 100% legible against any backdrop!
    ctx.globalAlpha = lightMode ? 0.92 : 0.72;
    ctx.fillStyle = lightMode ? '#14111b' : '#080a14';
    ctx.fillRect(s.x - w * 0.5, s.y - h * 0.5, w, h);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(s.x - w * 0.5, s.y - h * 0.5, w, h);

    ctx.globalAlpha = flicker;
    ctx.shadowColor = lightMode ? 'transparent' : s.color;
    ctx.shadowBlur = lightMode ? 0 : 8;
    ctx.fillStyle = lightMode ? '#fff5f7' : s.color;
    ctx.fillText(s.text, s.x, s.y + 1);
    ctx.restore();
  }

  // Soft depth-separated rainy skyline (low contrast so foreground gameplay pops!)
  function drawSkyline(ctx, time, opts = {}) {
    const {
      top = '#070a18', bot = '#162040', windowColor = '#2cf3e9',
      windowColor2 = '#ffbe40', count = 24, shift = 0
    } = opts;
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
    g.addColorStop(0, top);
    g.addColorStop(0.68, bot);
    g.addColorStop(1, '#1a2542');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Horizon glow gives strong dark-vs-light figure/ground separation!
    const hGlow = ctx.createLinearGradient(0, FLOOR - 260, 0, FLOOR);
    hGlow.addColorStop(0, 'rgba(0,0,0,0)');
    hGlow.addColorStop(1, opts.horizonGlow || 'rgba(44,243,233,0.16)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, FLOOR - 260, W, 260);

    // Distant atmospheric towers (muted, no busy speckles)
    for (let layer = 0; layer < 2; layer++) {
      const n = layer === 0 ? count : Math.floor(count * 0.62);
      const col = layer === 0 ? 'rgba(13,18,34,0.82)' : 'rgba(18,24,44,0.88)';
      for (let i = 0; i < n; i++) {
        const bw = 48 + hash(i + layer * 40) * 66;
        const bh = (layer === 0 ? 190 : 120) + hash(i * 3 + layer * 71) * 260;
        const bx = ((i * (W / n) * 1.12 - shift * (layer === 0 ? 0.08 : 0.16)) % (W + 120)) - 60;
        const by = FLOOR - bh;
        ctx.fillStyle = col;
        ctx.fillRect(bx, by, bw, bh + 60);
        // Subtle tower edge rim
        ctx.fillStyle = layer === 0 ? 'rgba(120,160,220,0.06)' : 'rgba(140,185,235,0.09)';
        ctx.fillRect(bx, by, 2, bh);

        if (bh > 320 && hash(i * 7 + layer) > 0.5) {
          const blink = Math.sin(time * 2.2 + i) > 0.1;
          ctx.fillStyle = blink ? '#ff4468' : '#4a1826';
          ctx.fillRect(bx + bw * 0.5 - 1, by - 22, 2, 22);
          if (blink) {
            ctx.beginPath(); ctx.arc(bx + bw * 0.5, by - 22, 2.5, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Sparse soft window bands (low noise = crystal clear foreground!)
        const rows = Math.max(2, Math.floor((bh - 30) / 24));
        const cols = Math.max(2, Math.floor((bw - 14) / 14));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const h = hash(i * 97 + r * 17 + c * 31 + layer * 5);
            if (h > 0.87) {
              ctx.fillStyle = h > 0.94 ? windowColor : windowColor2;
              ctx.globalAlpha = layer === 0 ? 0.16 : 0.24;
              ctx.fillRect(bx + 8 + c * 14, by + 18 + r * 24, 6, 9);
            }
          }
        }
        ctx.globalAlpha = 1;
      }
      // Atmospheric depth fog veil pushing background softly behind action
      ctx.fillStyle = layer === 0 ? 'rgba(18,28,52,0.28)' : 'rgba(20,32,58,0.22)';
      ctx.fillRect(0, FLOOR - 260, W, 260);
    }
  }

  // Full theme background renderer
  RZ.drawEnvironment = function (ctx, level, time, rainDrops, lightningFlash) {
    const pal = RZ.PALETTES[level.palette || 'transit'];
    const theme = level.theme || 'transit';

    if (theme === 'clinic') {
      // Crisp bright brutalist white-ivory marble clinic!
      const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
      g.addColorStop(0, '#cfc8c4');
      g.addColorStop(0.5, '#eae4df');
      g.addColorStop(1, '#d8d0ca');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Sculpted architectural arches with clean bevel borders
      for (let i = 0; i < 6; i++) {
        const ax = 70 + i * 204;
        ctx.fillStyle = '#f5f0ec';
        ctx.beginPath();
        ctx.moveTo(ax, FLOOR); ctx.lineTo(ax, 175);
        ctx.arc(ax + 68, 175, 68, Math.PI, 0);
        ctx.lineTo(ax + 136, FLOOR); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,78,76,0.22)'; ctx.lineWidth = 2; ctx.stroke();
        // Diagonal window reflection sheen inside arches
        ctx.fillStyle = 'rgba(180,220,245,0.14)';
        ctx.beginPath();
        ctx.moveTo(ax + 16, FLOOR); ctx.lineTo(ax + 60, 140); ctx.lineTo(ax + 90, 140); ctx.lineTo(ax + 46, FLOOR);
        ctx.closePath(); ctx.fill();
      }
      // Subtle crisp floor tiles
      ctx.strokeStyle = 'rgba(90,78,76,0.16)'; ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, FLOOR - 6); ctx.lineTo(x - 24, H); ctx.stroke(); }
      // Clean crimson trim stripe
      ctx.fillStyle = '#d91640';
      ctx.fillRect(0, 32, W, 5);
      ctx.fillRect(0, FLOOR - 5, W, 5);
    } else if (theme === 'storage') {
      const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
      g.addColorStop(0, '#0a1622'); g.addColorStop(1, '#1a3044');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let x = 80; x < W; x += 150) {
        ctx.fillStyle = 'rgba(12,22,34,0.65)'; ctx.fillRect(x, 32, 24, FLOOR - 32);
        ctx.fillStyle = 'rgba(110,201,255,0.16)'; ctx.fillRect(x + 22, 32, 2, FLOOR - 32);
      }
      // Hanging steel hooks
      ctx.strokeStyle = 'rgba(170,215,245,0.34)'; ctx.lineWidth = 2;
      for (let x = 155; x < W; x += 220) {
        const sw = Math.sin(time * 0.9 + x * 0.01) * 5;
        ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x + sw, 210); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + sw, 222, 11, -Math.PI * 0.4, Math.PI * 0.9); ctx.stroke();
      }
      const pulse = 0.08 + 0.08 * Math.sin(time * 4.5);
      const rg = ctx.createRadialGradient(W * 0.5, 90, 10, W * 0.5, 90, 560);
      rg.addColorStop(0, `rgba(255,41,82,${pulse * 1.9})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    } else if (theme === 'apt4b') {
      ctx.fillStyle = '#181224'; ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.beginPath(); ctx.rect(520, 130, 340, 310); ctx.clip();
      drawSkyline(ctx, time, { top: '#080716', bot: '#24163d', windowColor: '#ff48b0', windowColor2: '#ffbe40' });
      ctx.restore();
      ctx.strokeStyle = '#523d58'; ctx.lineWidth = 8; ctx.strokeRect(520, 130, 340, 310);
      ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(690, 130); ctx.lineTo(690, 440); ctx.moveTo(520, 290); ctx.lineTo(860, 290); ctx.stroke();

      const lamp = ctx.createRadialGradient(410, 470, 8, 410, 470, 310);
      lamp.addColorStop(0, 'rgba(255,204,96,0.34)'); lamp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lamp; ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#332232'; ctx.fillRect(310, FLOOR - 90, 210, 14);
      ctx.fillRect(324, FLOOR - 76, 12, 76); ctx.fillRect(494, FLOOR - 76, 12, 76);
      ctx.fillStyle = '#140f1a'; ctx.fillRect(365, FLOOR - 120, 92, 30);
      ctx.fillStyle = '#2cf3e9';
      ctx.beginPath(); ctx.arc(392, FLOOR - 105, 7, 0, Math.PI * 2); ctx.arc(430, FLOOR - 105, 7, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#4a2438'; ctx.fillRect(100, FLOOR - 62, 160, 42);
      ctx.fillRect(100, FLOOR - 94, 24, 74); ctx.fillRect(100, FLOOR - 20, 160, 20);

      // Door 4A + crisp glowing crack beneath + origami crane
      ctx.fillStyle = '#2f202e'; ctx.fillRect(990, FLOOR - 190, 96, 190);
      ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 3; ctx.strokeRect(998, FLOOR - 182, 80, 174);
      ctx.fillStyle = '#ffbe40'; ctx.font = 'bold 20px Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('4A', 1038, FLOOR - 148);
      ctx.fillStyle = 'rgba(255,220,120,0.75)'; ctx.fillRect(998, FLOOR - 6, 80, 6);
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath(); ctx.moveTo(966, FLOOR - 2); ctx.lineTo(978, FLOOR - 16); ctx.lineTo(988, FLOOR - 6); ctx.lineTo(996, FLOOR - 20); ctx.lineTo(990, FLOOR - 2); ctx.closePath(); ctx.fill();
    } else if (theme === 'arcade') {
      drawSkyline(ctx, time, { top: pal.skyTop, bot: pal.skyBot, windowColor: '#ff48b0', windowColor2: '#46ffd0', horizonGlow: 'rgba(255,72,176,0.2)' });
      const cabColors = ['#ff48b0', '#46ffd0', '#ffbe40', '#9f6cff'];
      for (let i = 0; i < 8; i++) {
        const cx = 80 + i * 155;
        ctx.fillStyle = '#180f28'; ctx.fillRect(cx, FLOOR - 122, 64, 122);
        const col = cabColors[i % cabColors.length];
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = 0.55;
        ctx.strokeRect(cx + 8, FLOOR - 96, 48, 36);
        ctx.fillStyle = col; ctx.globalAlpha = 0.22; ctx.fillRect(cx + 8, FLOOR - 96, 48, 36);
        ctx.globalAlpha = 1;
      }
    } else if (theme === 'orchid') {
      drawSkyline(ctx, time, { top: '#140b29', bot: '#341c52', windowColor: '#f094ff', windowColor2: '#63ffb8', horizonGlow: 'rgba(240,148,255,0.2)' });
      ctx.strokeStyle = 'rgba(210,185,245,0.28)'; ctx.lineWidth = 3;
      for (let x = 0; x <= W; x += 160) {
        ctx.beginPath(); ctx.moveTo(x, 32); ctx.lineTo(x + 80, FLOOR); ctx.moveTo(x + 160, 32); ctx.lineTo(x + 80, FLOOR); ctx.stroke();
      }
      if (lightningFlash > 0) {
        ctx.fillStyle = `rgba(240,235,255,${lightningFlash * 0.44})`; ctx.fillRect(0, 0, W, H);
      }
    } else {
      // TRANSIT: clear station structure + concrete back wall + passing train + crisp overhead lamps!
      drawSkyline(ctx, time, { top: '#080e1f', bot: '#1a2748', windowColor: '#2cf3e9', windowColor2: '#ffbe40', horizonGlow: 'rgba(44,243,233,0.18)' });
      // Elevated subway viaduct deck beam + passing neon train
      ctx.fillStyle = '#0e1424'; ctx.fillRect(0, 412, W, 16);
      const trainX = ((time * 185) % (W + 900)) - 750;
      ctx.fillStyle = '#101728'; ctx.fillRect(trainX, 342, 660, 70);
      ctx.strokeStyle = '#2cf3e9'; ctx.lineWidth = 2; ctx.strokeRect(trainX, 342, 660, 70);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgba(255,212,118,0.68)'; ctx.fillRect(trainX + 18 + i * 52, 358, 34, 26);
      }
      // Station roof truss beam (dynamic swinging pendulum lamps drawn by engine.js!)
      ctx.fillStyle = '#0d1220'; ctx.fillRect(0, 32, W, 24);
      ctx.fillStyle = '#1f2b44'; ctx.fillRect(0, 54, W, 3);
    }

    // Crisp neon signs
    if (level.signs) {
      for (const s of level.signs) drawNeonSign(ctx, s, time, theme === 'clinic');
    }

    // Clean angled rain streaks
    if (rainDrops && rainDrops.length > 0 && level.rain !== 'none') {
      ctx.save();
      ctx.strokeStyle = theme === 'clinic' ? 'rgba(60,70,90,0.16)' : 'rgba(210,235,255,0.22)';
      ctx.lineWidth = level.rain === 'heavy' ? 1.2 : 0.9;
      ctx.beginPath();
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }
  };

  // Dialogue backdrop renderer
  RZ.drawDialogueBackdrop = function (ctx, bg, time, rainDrops) {
    if (bg === 'nightmare') {
      ctx.fillStyle = '#18050b'; ctx.fillRect(0, 0, W, H);
      const pulse = 0.24 + 0.14 * Math.sin(time * 7);
      const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, 580);
      g.addColorStop(0, `rgba(255,24,62,${pulse})`); g.addColorStop(1, '#080104');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#11070a'; ctx.fillRect(W * 0.5 - 120, 100, 240, 440);
      ctx.strokeStyle = '#ff2952'; ctx.lineWidth = 4; ctx.strokeRect(W * 0.5 - 120, 100, 240, 440);
      ctx.save(); ctx.translate(W * 0.5, 290); ctx.rotate(-0.14);
      ctx.fillStyle = '#ffbe40'; ctx.fillRect(-185, -20, 370, 40);
      ctx.fillStyle = '#120b0b'; ctx.font = '900 18px "Segoe UI", Consolas, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('CONDEMNED  //  WARD 4A  //  1991', 0, 6);
      ctx.restore();
      return;
    }

    if (bg === 'clinic_dim' || bg === 'clinic_red') {
      const red = bg === 'clinic_red';
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, red ? '#3a0d19' : '#181422');
      g.addColorStop(1, red ? '#14050a' : '#2a222c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // Rain-lit city window panels behind sharp Venetian blinds
      for (const wx of [100, 940]) {
        const wg = ctx.createLinearGradient(wx, 60, wx, 420);
        wg.addColorStop(0, red ? '#4d1424' : '#1a2c4a');
        wg.addColorStop(1, red ? '#220912' : '#2b4062');
        ctx.fillStyle = wg; ctx.fillRect(wx, 60, 240, 360);
        // Distant soft city glow lights
        ctx.fillStyle = red ? 'rgba(255,60,90,0.28)' : 'rgba(255,196,92,0.25)';
        ctx.fillRect(wx + 24, 240, 34, 180);
        ctx.fillStyle = red ? 'rgba(255,90,110,0.22)' : 'rgba(44,243,233,0.22)';
        ctx.fillRect(wx + 120, 190, 48, 230);
        // Crisp blinds
        ctx.fillStyle = red ? '#18050b' : '#100c18';
        for (let by = 68; by < 420; by += 18) ctx.fillRect(wx, by, 240, 8);
        ctx.strokeStyle = red ? 'rgba(255,80,100,0.35)' : 'rgba(255,205,120,0.28)'; ctx.lineWidth = 3;
        ctx.strokeRect(wx, 60, 240, 360);
      }

      // Warm banker lamp spotlight cone
      const cone = ctx.createLinearGradient(W * 0.5, 118, W * 0.5, 560);
      cone.addColorStop(0, red ? 'rgba(255,41,82,0.34)' : 'rgba(255,204,108,0.28)');
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(W * 0.5 - 58, 120); ctx.lineTo(W * 0.5 + 58, 120);
      ctx.lineTo(W * 0.5 + 360, 560); ctx.lineTo(W * 0.5 - 360, 560); ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#0e0b14'; ctx.fillRect(W * 0.5 - 2, 0, 4, 102);
      ctx.beginPath(); ctx.moveTo(W * 0.5 - 64, 122); ctx.lineTo(W * 0.5 - 26, 98); ctx.lineTo(W * 0.5 + 26, 98); ctx.lineTo(W * 0.5 + 64, 122); ctx.closePath(); ctx.fill();
      ctx.fillStyle = red ? '#ff6482' : '#ffe28e'; ctx.fillRect(W * 0.5 - 50, 120, 100, 4);

      // Detailed wall clock with hour ticks
      ctx.save(); ctx.translate(W * 0.5, 224);
      ctx.fillStyle = 'rgba(12,10,18,0.75)'; ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = red ? '#ff5b7c' : '#ffbe40'; ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 42, Math.sin(a) * 42); ctx.lineTo(Math.cos(a) * 49, Math.sin(a) * 49); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(time * 0.8) * 34, Math.sin(time * 0.8) * 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -14); ctx.stroke();
      ctx.restore();

      // Desk + case dossier folder + ceramic jasmine teacup + smooth steam ribbons
      ctx.fillStyle = '#18121e'; ctx.fillRect(W * 0.5 - 290, 434, 580, 130);
      ctx.fillStyle = '#3b2b34'; ctx.fillRect(W * 0.5 - 290, 434, 580, 8);
      // Manila dossier labeled SL-09
      ctx.fillStyle = '#b99364'; ctx.fillRect(W * 0.5 - 170, 420, 118, 16);
      ctx.fillStyle = '#ff2952'; ctx.fillRect(W * 0.5 - 150, 425, 36, 4);
      // Teacup & saucer
      ctx.fillStyle = '#f2ebe6'; ctx.fillRect(W * 0.5 + 102, 430, 42, 4);
      ctx.fillRect(W * 0.5 + 109, 411, 28, 19);
      ctx.strokeStyle = 'rgba(255,244,230,0.32)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        const bx = W * 0.5 + 118 + i * 10;
        ctx.moveTo(bx, 405);
        ctx.bezierCurveTo(bx - 10, 388, bx + 10, 370, bx + Math.sin(time * 2 + i) * 8, 350);
        ctx.stroke();
      }
      return;
    }

    const fakeTheme = bg === 'arcade' ? 'arcade' : bg === 'storage' ? 'storage' : bg === 'orchid' ? 'orchid' : bg === 'apt4b' ? 'apt4b' : 'transit';
    RZ.drawEnvironment(ctx, { theme: fakeTheme, palette: fakeTheme, rain: 'heavy', signs: [] }, time, rainDrops, 0);
  };

  // Animated Title Screen Skyline (Iconic Pixel-Noir Sliced Sun, Flying Spinners & Live Audio EQ!)
  RZ.drawTitleScene = function (ctx, time, rainDrops) {
    drawSkyline(ctx, time, {
      top: '#05040f', bot: '#240d2e',
      windowColor: '#2cf3e9', windowColor2: '#ffbe40',
      horizonGlow: 'rgba(255,41,82,0.28)', shift: time * 14
    });

    // Iconic retro sliced outrun eclipse sun sinking behind skyline!
    const sx = W * 0.74, sy = 235, sr = 132;
    ctx.save();
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.clip();
    const sg = ctx.createLinearGradient(sx, sy - sr, sx, sy + sr);
    sg.addColorStop(0, '#ffbe40');
    sg.addColorStop(0.5, '#ff4874');
    sg.addColorStop(1, '#68123c');
    ctx.fillStyle = sg; ctx.globalAlpha = 0.72;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.globalAlpha = 1; ctx.fillStyle = '#090616';
    for (let i = 0; i < 6; i++) {
      const ly = sy + 16 + i * 20;
      ctx.fillRect(sx - sr, ly, sr * 2, 3 + i * 1.6);
    }
    ctx.restore();

    // Flying distant police spinner light streaks arcing across the rain!
    for (let i = 0; i < 3; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const fx = dir > 0 ? ((time * (140 + i * 55) + i * 480) % (W + 240)) - 120 : W + 120 - ((time * (120 + i * 40) + i * 310) % (W + 240));
      const fy = 120 + i * 68 + Math.sin(time * 2 + i) * 8;
      ctx.fillStyle = i % 2 === 0 ? '#2cf3e9' : '#ff2952';
      ctx.fillRect(fx, fy, 12, 2.5);
      ctx.globalAlpha = 0.25; ctx.fillRect(fx - dir * 28, fy, 28, 2); ctx.globalAlpha = 1;
    }

    // Live audio-reactive equalizer bars pulsing softly along horizon!
    const spec = RZ.audio ? RZ.audio.getSpectrum() : null;
    ctx.save();
    for (let i = 0; i < 32; i++) {
      const val = spec ? (spec[i] / 255) : (0.14 + 0.12 * Math.sin(time * 3.8 + i * 0.5));
      const bh = 6 + val * 86;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(44,243,233,0.22)' : 'rgba(255,41,82,0.22)';
      ctx.fillRect(W * 0.48 + i * 20, 548 - bh, 14, bh);
    }
    ctx.restore();

    // Vertical neon signage
    const billboards = [
      { x: W * 0.56, y: 240, h: 120, col: '#2cf3e9', txt: ['S', 'L', '0', '9'] },
      { x: W * 0.65, y: 280, h: 96,  col: '#ff2952', txt: ['N', 'O', 'I', 'R'] },
      { x: W * 0.91, y: 225, h: 128, col: '#ffbe40', txt: ['2', '4', 'H', 'R'] },
      { x: W * 0.85, y: 315, h: 78,  col: '#ff48b0', txt: ['B', 'A', 'R'] }
    ];
    for (const bb of billboards) {
      ctx.save();
      ctx.fillStyle = 'rgba(8,6,16,0.72)'; ctx.fillRect(bb.x - 14, bb.y, 28, bb.h);
      ctx.strokeStyle = bb.col; ctx.lineWidth = 2; ctx.strokeRect(bb.x - 14, bb.y, 28, bb.h);
      ctx.font = 'bold 14px Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
      bb.txt.forEach((ch, idx) => ctx.fillText(ch, bb.x, bb.y + 22 + idx * 24));
      ctx.restore();
    }

    const backMist = ctx.createRadialGradient(W * 0.77, 455, 24, W * 0.77, 455, 240);
    backMist.addColorStop(0, 'rgba(44,243,233,0.22)'); backMist.addColorStop(0.55, 'rgba(255,41,82,0.12)'); backMist.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = backMist; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(210,235,255,0.24)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (const d of rainDrops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len * 0.28, d.y + d.len); }
    ctx.stroke();

    ctx.fillStyle = '#0a0813'; ctx.fillRect(W * 0.50, 548, W * 0.50, 172);
    const rim = ctx.createLinearGradient(W * 0.50, 548, W, 548);
    rim.addColorStop(0, '#ff2952'); rim.addColorStop(0.55, '#2cf3e9'); rim.addColorStop(1, '#ff48b0');
    ctx.fillStyle = rim; ctx.fillRect(W * 0.50, 548, W * 0.50, 3);
    ctx.strokeStyle = '#2a223b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(W * 0.50, 494); ctx.lineTo(W, 494); ctx.moveTo(W * 0.50, 518); ctx.lineTo(W, 518); ctx.stroke();
    for (let x = W * 0.52; x < W; x += 68) { ctx.beginPath(); ctx.moveTo(x, 494); ctx.lineTo(x, 548); ctx.stroke(); }

    const kx = W * 0.77, ky = 548;
    // Tapered twin-tail scarf
    for (let tail = 0; tail < 2; tail++) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        pts.push({
          x: kx - 6 - i * 24 * (tail === 0 ? 1 : 0.78),
          y: ky - 122 + tail * 11 + Math.sin(time * (5.2 + tail) - i * 0.72) * (5 + i * 3.1) - i * (tail === 0 ? 1.6 : -2.2)
        });
      }
      ctx.save(); ctx.fillStyle = tail === 0 ? '#ff2952' : '#c0143c';
      ctx.beginPath();
      pts.forEach((p, i) => { const hw = Math.max(1.2, (1 - i / 9.2) * (tail === 0 ? 8.5 : 5.5)); if (i === 0) ctx.moveTo(p.x, p.y - hw); else ctx.lineTo(p.x, p.y - hw); });
      for (let i = pts.length - 1; i >= 0; i--) { const hw = Math.max(1.2, (1 - i / 9.2) * (tail === 0 ? 8.5 : 5.5)); ctx.lineTo(pts[i].x, pts[i].y + hw); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }

    ctx.fillStyle = '#07060e';
    ctx.beginPath(); ctx.moveTo(kx - 28, ky); ctx.lineTo(kx - 18, ky - 58); ctx.lineTo(kx - 4, ky - 58); ctx.lineTo(kx - 10, ky); ctx.fill();
    ctx.beginPath(); ctx.moveTo(kx + 8, ky); ctx.lineTo(kx + 2, ky - 58); ctx.lineTo(kx + 18, ky - 58); ctx.lineTo(kx + 28, ky); ctx.fill();
    const cf = Math.sin(time * 4.4) * 7;
    ctx.beginPath(); ctx.moveTo(kx - 16, ky - 128); ctx.lineTo(kx + 16, ky - 128); ctx.lineTo(kx + 24, ky - 82);
    ctx.lineTo(kx + 32 + cf * 0.4, ky - 30); ctx.lineTo(kx + 6, ky - 42); ctx.lineTo(kx - 18, ky - 32);
    ctx.lineTo(kx - 52 + cf, ky - 22); ctx.lineTo(kx - 26 + cf * 0.5, ky - 82); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2cf3e9'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(kx + 14, ky - 126); ctx.lineTo(kx + 24, ky - 82); ctx.lineTo(kx + 32 + cf * 0.4, ky - 32); ctx.stroke();

    ctx.fillStyle = '#07060e';
    ctx.beginPath(); ctx.arc(kx + 2, ky - 144, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(kx - 14, ky - 142); ctx.lineTo(kx - 28, ky - 150); ctx.lineTo(kx - 12, ky - 154);
    ctx.lineTo(kx - 22, ky - 164); ctx.lineTo(kx - 2, ky - 159); ctx.lineTo(kx + 8, ky - 168);
    ctx.lineTo(kx + 14, ky - 154); ctx.lineTo(kx + 22, ky - 148); ctx.lineTo(kx + 10, ky - 144); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2cf3e9'; ctx.fillRect(kx + 6, ky - 146, 9, 2.8);

    ctx.save(); ctx.translate(kx + 10, ky - 82); ctx.rotate(-0.78);
    ctx.fillStyle = '#1d1424'; ctx.fillRect(-30, -3.5, 28, 7);
    ctx.fillStyle = '#ff2952'; for (let hx = -27; hx < -4; hx += 6) ctx.fillRect(hx, -3.5, 3, 7);
    ctx.fillStyle = '#ffbe40'; ctx.fillRect(-2, -10, 4, 20);
    ctx.fillStyle = '#f4fcff'; ctx.beginPath(); ctx.moveTo(2, -3); ctx.lineTo(132, -1.2); ctx.lineTo(146, 1.5); ctx.lineTo(2, 3); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  // ---------- HIGH-CLARITY ARTICULATED IN-GAME CHARACTERS (1.32x visual scale + rim outline + contact shadow!) ----------
  RZ.drawPlayer = function (ctx, p, time, lightMode) {
    ctx.save();
    // Motion ghosts
    if (p.ghosts) {
      for (const g of p.ghosts) {
        ctx.save(); ctx.globalAlpha = g.alpha * 0.42;
        ctx.fillStyle = g.color || '#2cf3e9';
        ctx.fillRect(g.x - 11, g.y - 52, 22, 52); ctx.restore();
      }
    }

    const cx = p.x + p.w * 0.5;
    const by = p.y + p.h;
    const f = p.facing;

    // Grounded contact shadow + subtle hero spotlight ring so Kai NEVER blends into the background!
    if (!lightMode) {
      const aura = ctx.createRadialGradient(cx, by - 26, 4, cx, by - 26, 60);
      aura.addColorStop(0, 'rgba(44,243,233,0.22)'); aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura; ctx.fillRect(cx - 62, by - 86, 124, 98);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(cx, by + 1, 16, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Flowing tapered crimson scarf ribbon
    if (p.scarf && p.scarf.length > 1) {
      ctx.save(); ctx.fillStyle = '#ff2952';
      ctx.beginPath();
      for (let i = 0; i < p.scarf.length; i++) {
        const hw = Math.max(1.2, (1 - i / p.scarf.length) * 5.2);
        if (i === 0) ctx.moveTo(p.scarf[i].x, p.scarf[i].y - hw); else ctx.lineTo(p.scarf[i].x, p.scarf[i].y - hw);
      }
      for (let i = p.scarf.length - 1; i >= 0; i--) {
        const hw = Math.max(1.2, (1 - i / p.scarf.length) * 5.2);
        ctx.lineTo(p.scarf[i].x, p.scarf[i].y + hw);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }

    ctx.translate(cx, by);
    if (p.rolling > 0) {
      ctx.translate(0, -24);
      ctx.rotate(f * (1 - p.rolling / RZ.PHYSICS.ROLL_TIME) * Math.PI * 2);
      ctx.translate(0, 24);
    } else {
      ctx.rotate(p.lean || 0);
    }
    const sx = (p.scaleX || 1) * 1.30;
    const sy = (p.scaleY || 1) * 1.30;
    ctx.scale(sx, sy);

    const moving = Math.abs(p.vx) > 25 && p.onGround && p.rolling <= 0;
    const rim = p.rolling > 0 ? '#ffbe40' : '#2cf3e9';

    // Crisp multi-frame procedural pixel-art sprite (rendered sharp w/ imageSmoothingEnabled=false!)
    if (RZ.pixelSprites && RZ.pixelSprites.kai) {
      const k = RZ.pixelSprites.kai;
      const img = p.slashTimer > 0 ? k.slash : !p.onGround ? k.jump : moving ? (Math.floor(time * 12) % 2 === 0 ? k.run1 : k.run2) : (Math.floor(time * 2.4) % 2 === 0 ? k.idle1 : k.idle2);
      ctx.save();
      ctx.scale(f, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -22, -49, 44, 52);
      ctx.restore();
      // Subtle cyan down arrow marker
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(-4, -62); ctx.lineTo(4, -62); ctx.closePath(); ctx.fill();
      ctx.restore();
      return;
    }

    const stride = moving ? Math.sin(time * 18) * 8 : 0;
    const coat = lightMode ? '#14121e' : '#181e30';

    // Crisp boots & legs
    ctx.strokeStyle = coat; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -17); ctx.lineTo(-4 + stride, -2);
    ctx.moveTo(3, -17); ctx.lineTo(4 - stride, -2); ctx.stroke();

    // Flared trenchcoat with crisp glowing rim silhouette
    ctx.fillStyle = coat;
    ctx.strokeStyle = rim; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-f * 13, -12); ctx.lineTo(-9, -34); ctx.lineTo(9, -34); ctx.lineTo(f * 11, -15);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Crimson chest scarf knot
    ctx.fillStyle = '#ff2952';
    ctx.fillRect(-7, -34, 14, 5);

    // Sculpted head + spiky hair + bright eye
    ctx.fillStyle = coat;
    ctx.beginPath(); ctx.arc(0, -40, 7.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-f * 6, -42); ctx.lineTo(-f * 13, -46); ctx.lineTo(-f * 3, -47);
    ctx.lineTo(f * 2, -51); ctx.lineTo(f * 8, -44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rim;
    ctx.fillRect(f > 0 ? 1 : -6, -41.5, 5, 2.4);

    // Katana hilt, gold tsuba guard, gleaming cyan-white steel blade
    ctx.save(); ctx.translate(0, -24);
    const bladeAng = p.slashTimer > 0 ? p.slashAngle + 0.32 * f : (f > 0 ? 0.5 : Math.PI - 0.5);
    ctx.rotate(bladeAng);
    ctx.fillStyle = '#ffbe40'; ctx.fillRect(-1, -4.5, 3.5, 9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(2.5, -2.2); ctx.lineTo(34, -0.8); ctx.lineTo(37, 1.2); ctx.lineTo(2.5, 2.2); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Tiny clean "YOU" arrow pip floating discreetly above Kai in combat
    ctx.fillStyle = rim;
    ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(-4, -62); ctx.lineTo(4, -62); ctx.closePath(); ctx.fill();

    ctx.restore();
  };

  // High-clarity articulated enemies & bosses (instant archetype readability!)
  RZ.drawEnemy = function (ctx, e, time, lightMode) {
    if (!e.alive) return;
    ctx.save();
    const cx = e.x + e.w * 0.5;
    const by = e.y + e.h;
    const f = e.dir;

    // Laser sight telegraph
    if (e.aimTimer > 0 && e.aimTarget) {
      const hot = e.aimTimer < 0.2;
      ctx.save();
      ctx.strokeStyle = hot ? '#ffffff' : '#ff2952';
      ctx.lineWidth = hot ? 2.8 : e.type === 'sniper' ? 2.0 : 1.5;
      if (e.type === 'sniper' && !hot) ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(cx + f * 12, e.y + 18); ctx.lineTo(e.aimTarget.x, e.aimTarget.y); ctx.stroke();
      ctx.restore();
    }

    // Dash telegraph
    if (e.dashTelegraph > 0 && e.dashTarget) {
      ctx.save(); ctx.strokeStyle = '#ff2952'; ctx.setLineDash([7, 5]); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx, e.y + 20); ctx.lineTo(e.dashTarget.x, e.dashTarget.y); ctx.stroke();
      ctx.restore();
    }

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath(); ctx.ellipse(cx, by + 1, 15, 4, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(cx, by);
    if (e.stunTimer > 0) ctx.rotate(Math.sin(time * 28) * 0.14);

    const isBoss = e.type === 'boss_roux' || e.type === 'boss_mercer';
    const sc = isBoss ? 1.48 : 1.28;
    ctx.scale(sc, sc);

    // Crisp multi-frame procedural pixel-art enemy & boss sprites!
    if (RZ.pixelSprites && RZ.pixelSprites.enemies && RZ.pixelSprites.enemies[e.type]) {
      const img = RZ.pixelSprites.enemies[e.type];
      ctx.save();
      ctx.scale(f, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, -21, -46, 42, 48);
      ctx.restore();
      if (e.attackTelegraph > 0 || (e.aimTimer > 0 && e.aimTimer < 0.16)) {
        const r = 11 + Math.sin(time * 40) * 3;
        ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(f * 14 - r, -32); ctx.lineTo(f * 14 + r, -32); ctx.moveTo(f * 14, -32 - r); ctx.lineTo(f * 14, -32 + r); ctx.stroke();
      }
      if (e.alertIcon > 0) {
        ctx.fillStyle = '#ff2952'; ctx.font = '900 16px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.strokeText('!', 0, -54); ctx.fillText('!', 0, -54);
      }
      if (e.stunTimer > 0) {
        ctx.fillStyle = '#ffbe40'; ctx.font = '900 10px Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText('STUN', 0, -54);
      }
      ctx.restore();
      return;
    }

    const pal = {
      grunt:       { body: '#2f2940', accent: '#ff708e', outline: '#ff96ae', skin: '#e6c6b0' },
      gunner:      { body: '#29384a', accent: '#ffbe40', outline: '#ffd878', skin: '#e2c0aa' },
      shotgun:     { body: '#462228', accent: '#ff5d38', outline: '#ff9378', skin: '#d8b49e' },
      shield:      { body: '#1f364a', accent: '#6ec9ff', outline: '#a6e0ff', skin: '#d4dbe4' },
      sniper:      { body: '#2c1e42', accent: '#f094ff', outline: '#f6c2ff', skin: '#e0d2e8' },
      assassin:    { body: '#480e1f', accent: '#ff2952', outline: '#ff6e8a', skin: '#e8d4d8' },
      boss_roux:   { body: '#1e0b16', accent: '#ff2952', outline: '#ff6c88', skin: '#f7f2f4' },
      boss_mercer: { body: '#faf5f0', accent: '#d91640', outline: '#1e1928', skin: '#ebd0bd' }
    }[e.type] || { body: '#2b2b42', accent: '#ff2952', outline: '#ff708e', skin: '#e2c0aa' };

    const moving = Math.abs(e.vx) > 20;
    const stride = moving ? Math.sin(time * 14 + e.seed) * 6 : 0;

    // Legs
    ctx.strokeStyle = e.type === 'boss_mercer' ? '#1e1928' : '#14111e';
    ctx.lineWidth = e.type === 'shotgun' || e.type === 'shield' ? 6.5 : 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -17); ctx.lineTo(-4 + stride, -2); ctx.moveTo(4, -17); ctx.lineTo(4 - stride, -2); ctx.stroke();

    // Sculpted jacket / trenchcoat / tactical armor torso with crisp rim outline
    const tw = e.type === 'shotgun' || e.type === 'shield' ? 12 : 9.5;
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-tw - (isBoss ? 3 : 0), -14); ctx.lineTo(-tw, -34); ctx.lineTo(tw, -34); ctx.lineTo(tw + (isBoss ? 3 : 0), -14);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Role accent vest stripe / turtleneck
    if (e.type === 'boss_mercer') {
      ctx.fillStyle = '#1e1928'; ctx.fillRect(-4.5, -34, 9, 17);
      ctx.fillStyle = '#d91640'; ctx.fillRect(-1.5, -30, 3, 12);
      // Billowing lab coat tail
      ctx.fillStyle = '#efe9e4'; ctx.strokeStyle = '#1e1928'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-f * 9, -24); ctx.lineTo(-f * 20, -8 + Math.sin(time * 7) * 2.5); ctx.lineTo(-f * 6, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (isBoss || e.type === 'assassin') {
      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.moveTo(-f * 7, -33); ctx.lineTo(-f * 24, -22 + Math.sin(time * 9) * 4); ctx.lineTo(-f * 8, -25); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = pal.accent; ctx.fillRect(-tw + 2, -33, tw * 2 - 4, 4.5);
    }

    // Neck + readable head/mask/helmet!
    ctx.fillStyle = pal.skin;
    ctx.fillRect(-3, -36, 6, 4);
    ctx.beginPath(); ctx.arc(0, -41, 7.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.outline; ctx.lineWidth = 1.1; ctx.stroke();

    if (e.type === 'boss_roux') {
      ctx.strokeStyle = '#ff2952'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-1, -48); ctx.lineTo(2, -41); ctx.lineTo(-1, -35); ctx.stroke();
      ctx.fillStyle = '#09060d'; ctx.fillRect(f * 2, -43, 3.2, 2.2);
    } else if (e.type === 'boss_mercer') {
      // Swept silver hair + gold glasses
      ctx.fillStyle = '#58565d';
      ctx.beginPath(); ctx.arc(0, -44, 7.3, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#d49a20'; ctx.lineWidth = 1.2;
      ctx.fillRect(f > 0 ? 0.5 : -6, -43, 5.5, 3.5); ctx.strokeRect(f > 0 ? 0.5 : -6, -43, 5.5, 3.5);
    } else {
      // Tactical visor band for crisp threat recognition
      ctx.fillStyle = '#120f1c'; ctx.fillRect(-7.5, -46.5, 15, 4.5);
      ctx.fillStyle = pal.accent; ctx.fillRect(f > 0 ? 0.5 : -6.5, -42.5, 6, 2.6);
    }

    // Distinct weapons
    if (e.type === 'shield') {
      ctx.fillStyle = '#18344c'; ctx.strokeStyle = '#80d8ff'; ctx.lineWidth = 2;
      ctx.fillRect(f * 10 - 3, -39, 6, 36); ctx.strokeRect(f * 10 - 3, -39, 6, 36);
      ctx.fillStyle = '#a8ecff'; ctx.fillRect(f * 10 - 1, -33, 2, 13);
    } else if (e.type === 'gunner' || e.type === 'shotgun' || e.type === 'sniper') {
      ctx.fillStyle = '#14131e'; ctx.strokeStyle = '#cfd8e6'; ctx.lineWidth = 0.8;
      const len = e.type === 'sniper' ? 30 : e.type === 'shotgun' ? 20 : 14;
      const bh = e.type === 'shotgun' ? 5 : 3.5;
      ctx.fillRect(f > 0 ? 4 : -4 - len, -27, len, bh); ctx.strokeRect(f > 0 ? 4 : -4 - len, -27, len, bh);
    } else {
      ctx.strokeStyle = e.type === 'boss_mercer' ? '#d91640' : e.type === 'boss_roux' ? '#ff5b7c' : '#f2f7ff';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(f * 6, -24); ctx.lineTo(f * 28, e.attackTelegraph > 0 ? -42 : -18); ctx.stroke();
    }

    // Golden parry glint star
    if (e.attackTelegraph > 0 || (e.aimTimer > 0 && e.aimTimer < 0.16)) {
      const r = 11 + Math.sin(time * 40) * 3;
      ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(f * 14 - r, -32); ctx.lineTo(f * 14 + r, -32); ctx.moveTo(f * 14, -32 - r); ctx.lineTo(f * 14, -32 + r); ctx.stroke();
    }

    if (e.alertIcon > 0) {
      ctx.fillStyle = '#ff2952'; ctx.font = '900 16px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.strokeText('!', 0, -56); ctx.fillText('!', 0, -56);
    }
    if (e.stunTimer > 0) {
      ctx.fillStyle = '#ffbe40'; ctx.font = '900 10px Consolas, monospace'; ctx.textAlign = 'center'; ctx.fillText('STUN', 0, -56);
    }

    ctx.restore();
  };

  // Draw tumbling ragdoll corpse with real angle & grounded slide
  RZ.drawCorpse = function (ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    const pal = {
      grunt: '#3a2d48', gunner: '#2c3d52', shotgun: '#4f242c', shield: '#1e3952',
      sniper: '#301f4a', assassin: '#521022', boss_roux: '#1e0b16', boss_mercer: '#efe9e4'
    }[c.type] || '#2c293f';
    const trim = {
      grunt: '#ff708e', gunner: '#ffbe40', shotgun: '#ff5d38', shield: '#6ec9ff',
      sniper: '#f094ff', assassin: '#ff2952', boss_roux: '#ff2952', boss_mercer: '#d91640'
    }[c.type] || '#ff2952';

    // Body slab + head + limbs tumbling naturally!
    ctx.fillStyle = pal; ctx.strokeStyle = trim; ctx.lineWidth = 1.4;
    ctx.fillRect(-19, -8, 28, 15); ctx.strokeRect(-19, -8, 28, 15);
    // Legs trailing
    ctx.strokeStyle = c.type === 'boss_mercer' ? '#1e1928' : '#14111e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-19, -3); ctx.lineTo(-32, -8); ctx.moveTo(-19, 3); ctx.lineTo(-30, 10); ctx.stroke();
    // Head
    ctx.fillStyle = c.type === 'boss_roux' ? '#f5eef0' : '#dcb9a2';
    ctx.beginPath(); ctx.arc(16, -1, 7.5, 0, Math.PI * 2); ctx.fill();
    // Dark crimson wound streak across torso
    ctx.fillStyle = '#c40f33';
    ctx.fillRect(-6, -10, 5, 19);
    ctx.restore();
  };

  // ---------- HI-RES (304×344) PAINTED NOIR DIALOGUE PORTRAITS ----------
  RZ.drawPortrait = function (canvas, speaker, mood, time) {
    const ctx = canvas.getContext('2d');
    const pw = canvas.width;
    const ph = canvas.height;
    ctx.clearRect(0, 0, pw, ph);

    const sp = RZ.SPEAKERS[speaker] || RZ.SPEAKERS.KAI;
    // Rich atmospheric gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, ph);
    bg.addColorStop(0, '#100d1c');
    bg.addColorStop(0.65, '#1d162a');
    bg.addColorStop(1, RZ.rgba(sp.accent, 0.36));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, pw, ph);

    // Subtle rim backlight halo behind head
    const halo = ctx.createRadialGradient(pw * 0.5, ph * 0.38, 12, pw * 0.5, ph * 0.38, 120);
    halo.addColorStop(0, RZ.rgba(sp.accent, 0.25)); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, pw, ph);

    const bob = Math.sin(time * 2.5) * 3;
    const blink = (time % 4.3) > 4.18;
    const glitch = mood === 'glitch' && Math.sin(time * 47) > 0.65 ? (Math.random() - 0.5) * 10 : 0;

    ctx.save();
    ctx.translate(pw * 0.5 + glitch, ph * 0.56 + bob);

    if (speaker === 'TAPE') {
      ctx.fillStyle = '#181022'; ctx.strokeStyle = '#ff5b7c'; ctx.lineWidth = 4;
      ctx.fillRect(-98, -64, 196, 124); ctx.strokeRect(-98, -64, 196, 124);
      for (const rx of [-46, 46]) {
        ctx.save(); ctx.translate(rx, -8); ctx.rotate(time * 3.2);
        ctx.strokeStyle = '#2cf3e9'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.moveTo(0, -28); ctx.lineTo(0, 28); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ffbe40'; ctx.fillRect(-62, 34, 124, 12);
    } else if (speaker === 'ROUX') {
      ctx.fillStyle = '#1e0b14';
      ctx.beginPath(); ctx.moveTo(-116, 160); ctx.quadraticCurveTo(-96, 36, 0, 28); ctx.quadraticCurveTo(96, 36, 116, 160); ctx.fill();
      ctx.fillStyle = '#f5eff0';
      ctx.beginPath(); ctx.ellipse(0, -34, 56, 70, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09060d';
      ctx.beginPath(); ctx.ellipse(-22, -46, 14, 7, 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(22, -46, 14, 7, -0.14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff2952'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(4, -102); ctx.lineTo(-8, -56); ctx.lineTo(8, -22); ctx.lineTo(-4, 34); ctx.stroke();
    } else {
      const skin = speaker === 'MINA' ? '#f6d8c0' : speaker === 'NADIA' ? '#e0b79a' : speaker === 'ELENA' ? '#e8caba' : speaker === 'MERCER' ? '#e2c2ad' : '#dcb9a2';
      const skinHi = speaker === 'MERCER' ? '#f1d9c6' : '#f2d3be';
      const coat = speaker === 'MERCER' ? '#ede8e2' : speaker === 'MINA' ? '#f0c446' : speaker === 'ELENA' ? '#3a2248' : speaker === 'DIAZ' ? '#482c34' : '#161a2c';
      const hair = speaker === 'MERCER' ? '#626068' : speaker === 'MINA' ? '#2c1b29' : speaker === 'ELENA' ? '#301628' : '#111220';

      // Broad tailored shoulders + collar
      ctx.fillStyle = coat;
      ctx.beginPath(); ctx.moveTo(-124, 165); ctx.quadraticCurveTo(-108, 46, -34, 28); ctx.lineTo(34, 28); ctx.quadraticCurveTo(108, 46, 124, 165); ctx.closePath(); ctx.fill();
      if (speaker === 'MERCER') {
        ctx.fillStyle = '#181422'; ctx.beginPath(); ctx.moveTo(-34, 26); ctx.lineTo(0, 128); ctx.lineTo(34, 26); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#aba098'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-36, 26); ctx.lineTo(-4, 132); ctx.moveTo(36, 26); ctx.lineTo(4, 132); ctx.stroke();
        // Brass pocket clip / lapel pin
        ctx.fillStyle = '#ffbe40'; ctx.fillRect(42, 64, 12, 5);
      } else if (speaker === 'KAI') {
        ctx.fillStyle = '#ff2952';
        ctx.beginPath(); ctx.moveTo(-64, 34); ctx.quadraticCurveTo(0, 72, 64, 34); ctx.lineTo(48, 124); ctx.lineTo(-54, 110); ctx.closePath(); ctx.fill();
      }

      // Neck & chin cast shadow
      ctx.fillStyle = skin; ctx.fillRect(-24, -6, 48, 52);
      ctx.fillStyle = 'rgba(22,12,28,0.28)'; ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(24, -6); ctx.lineTo(24, 22); ctx.quadraticCurveTo(0, 12, -24, 22); ctx.closePath(); ctx.fill();

      // Smooth sculpted jawline & face shape
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-50, -76); ctx.quadraticCurveTo(-54, -22, -40, 2);
      ctx.quadraticCurveTo(-22, 24, 0, 26);
      ctx.quadraticCurveTo(22, 24, 40, 2);
      ctx.quadraticCurveTo(54, -22, 50, -76);
      ctx.quadraticCurveTo(0, -104, -50, -76);
      ctx.closePath(); ctx.fill();

      // Soft warm highlight on left cheek + cool noir shadow on right side
      ctx.fillStyle = skinHi; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.ellipse(-22, -32, 18, 28, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(18,10,28,0.24)';
      ctx.beginPath(); ctx.moveTo(4, -90); ctx.lineTo(50, -76); ctx.quadraticCurveTo(54, -22, 40, 2); ctx.quadraticCurveTo(22, 24, 0, 26); ctx.lineTo(6, -24); ctx.closePath(); ctx.fill();

      // Sculpted hair silhouette
      ctx.fillStyle = hair;
      if (speaker === 'MERCER') {
        ctx.beginPath();
        ctx.moveTo(-54, -46); ctx.quadraticCurveTo(-60, -102, -16, -120);
        ctx.quadraticCurveTo(32, -126, 56, -86); ctx.quadraticCurveTo(60, -56, 50, -38);
        ctx.quadraticCurveTo(36, -78, -6, -76); ctx.quadraticCurveTo(-36, -78, -46, -40);
        ctx.closePath(); ctx.fill();
        // Silver sheen streaks
        ctx.strokeStyle = 'rgba(235,232,238,0.45)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-42, -88); ctx.quadraticCurveTo(0, -112, 34, -96); ctx.stroke();
      } else if (speaker === 'MINA' || speaker === 'ELENA') {
        ctx.beginPath();
        ctx.moveTo(-58, -72); ctx.quadraticCurveTo(0, -134, 58, -72); ctx.lineTo(62, 18); ctx.lineTo(42, 12);
        ctx.lineTo(44, -64); ctx.quadraticCurveTo(0, -84, -44, -64); ctx.lineTo(-42, 12); ctx.lineTo(-62, 18); ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(-56, -46); ctx.lineTo(-52, -98); ctx.lineTo(-10, -122); ctx.lineTo(36, -106); ctx.lineTo(60, -72);
        ctx.lineTo(36, -68); ctx.lineTo(14, -84); ctx.lineTo(-26, -60); ctx.closePath(); ctx.fill();
      }

      // Expressive detailed eyes (sclera + iris + pupil + highlight!)
      const bt = mood === 'cold' || mood === 'intense' ? 4 : mood === 'scared' ? -4 : 0;
      ctx.strokeStyle = hair; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-36, -56 + bt * 0.4); ctx.lineTo(-12, -52 - bt * 0.4);
      ctx.moveTo(36, -56 + bt * 0.4); ctx.lineTo(12, -52 - bt * 0.4); ctx.stroke();

      if (blink) {
        ctx.strokeStyle = '#18121e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-34, -42); ctx.lineTo(-14, -42); ctx.moveTo(14, -42); ctx.lineTo(34, -42); ctx.stroke();
      } else {
        for (const ex of [-24, 24]) {
          ctx.fillStyle = '#f8f4f0'; ctx.beginPath(); ctx.ellipse(ex, -42, 10, 6.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = sp.accent; ctx.beginPath(); ctx.arc(ex, -42, 4.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0c0912'; ctx.beginPath(); ctx.arc(ex, -42, 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - 2.2, -44, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Thin gold-rimmed glasses for Dr. Mercer
      if (speaker === 'MERCER') {
        ctx.fillStyle = 'rgba(255,236,185,0.16)';
        ctx.strokeStyle = '#d9a432'; ctx.lineWidth = 3;
        for (const gx of [-24, 24]) {
          ctx.beginPath(); ctx.roundRect(gx - 17, -53, 34, 22, 6); ctx.fill(); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(-7, -42); ctx.lineTo(7, -42); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-34, -36); ctx.lineTo(-20, -49); ctx.moveTo(14, -36); ctx.lineTo(28, -49); ctx.stroke();
      }

      // Subtle nose contour & expressive mouth
      ctx.strokeStyle = 'rgba(72,42,40,0.42)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(4, -14); ctx.lineTo(-4, -12); ctx.stroke();
      ctx.strokeStyle = '#5a3236'; ctx.lineWidth = 3;
      ctx.beginPath();
      if (mood === 'warm') { ctx.moveTo(-14, 0); ctx.quadraticCurveTo(0, 9, 14, -1); }
      else if (mood === 'scared') { ctx.ellipse(0, 3, 9, 6, 0, 0, Math.PI * 2); }
      else { ctx.moveTo(-14, 1); ctx.lineTo(14, 0); }
      ctx.stroke();
    }

    ctx.restore();
    // Crisp accent border frame
    ctx.strokeStyle = sp.accent; ctx.lineWidth = 4; ctx.strokeRect(2, 2, pw - 4, ph - 4);
  };
})((window.RZ = window.RZ || {}));
