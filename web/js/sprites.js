// REDSHIFT // Neo-Noir Environments, Articulated Characters, Katana FX & Expressive Portraits
(function (RZ) {
  'use strict';

  const W = RZ.W;
  const H = RZ.H;
  const FLOOR = 652;

  // Deterministic pseudo-random for stable skyline architecture
  function hash(i) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Draw glowing neon sign
  function drawNeonSign(ctx, s, time) {
    const flicker = Math.sin(time * 9 + s.x * 0.1) > 0.965 ? 0.35 : 1;
    ctx.save();
    ctx.font = `900 ${s.size || 20}px Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.24 * flicker;
    ctx.fillStyle = s.color;
    ctx.fillText(s.text, s.x, s.y);
    ctx.globalAlpha = 0.92 * flicker;
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 18;
    ctx.fillText(s.text, s.x, s.y);
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.55 * flicker;
    ctx.fillText(s.text, s.x, s.y);
    ctx.restore();
  }

  // Shared rainy megacity skyline
  function drawSkyline(ctx, time, opts = {}) {
    const {
      top = '#070917', bot = '#161b36', windowColor = '#2cf3e9',
      windowColor2 = '#ffbe40', fog = 'rgba(20,24,48,0.4)', count = 26, shift = 0
    } = opts;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(0.75, bot);
    g.addColorStop(1, '#090710');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Moon / crimson atmospheric eclipse glow
    const moon = ctx.createRadialGradient(W * 0.72, 195, 16, W * 0.72, 195, 310);
    moon.addColorStop(0, opts.glow || 'rgba(255,41,82,0.34)');
    moon.addColorStop(0.55, 'rgba(130,18,64,0.12)');
    moon.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, W, H);

    // Subtle rain-cloud band haze across upper skyline
    const haze = ctx.createLinearGradient(0, 260, 0, FLOOR);
    haze.addColorStop(0, 'rgba(255,41,82,0.0)');
    haze.addColorStop(0.5, 'rgba(44,243,233,0.05)');
    haze.addColorStop(1, 'rgba(255,41,82,0.14)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 260, W, FLOOR - 260);

    // Far towers
    for (let layer = 0; layer < 2; layer++) {
      const n = layer === 0 ? count : Math.floor(count * 0.65);
      const col = layer === 0 ? 'rgba(9,11,22,0.92)' : 'rgba(13,15,28,0.96)';
      for (let i = 0; i < n; i++) {
        const bw = 42 + hash(i + layer * 40) * 68;
        const bh = (layer === 0 ? 180 : 120) + hash(i * 3 + layer * 71) * 280;
        const bx = ((i * (W / n) * 1.15 - shift * (layer === 0 ? 0.08 : 0.16)) % (W + 120)) - 60;
        const by = FLOOR - bh;
        ctx.fillStyle = col;
        ctx.fillRect(bx, by, bw, bh + 80);

        // Beacon on tall towers
        if (bh > 320 && hash(i * 7 + layer) > 0.45) {
          const blink = Math.sin(time * 2.2 + i) > 0.2;
          ctx.fillStyle = blink ? '#ff2952' : '#4a1120';
          ctx.fillRect(bx + bw * 0.5 - 1, by - 26, 2, 26);
          if (blink) {
            ctx.beginPath();
            ctx.arc(bx + bw * 0.5, by - 26, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Tiny lit windows
        const cols = Math.max(2, Math.floor((bw - 12) / 11));
        const rows = Math.max(2, Math.floor((bh - 30) / 16));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const h = hash(i * 97 + r * 17 + c * 31 + layer * 5);
            if (h > 0.78) {
              ctx.fillStyle = h > 0.91 ? windowColor : windowColor2;
              ctx.globalAlpha = layer === 0 ? 0.22 : 0.34;
              ctx.fillRect(bx + 7 + c * 11, by + 16 + r * 16, 5, 8);
            }
          }
        }
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = fog;
      ctx.fillRect(0, FLOOR - 230, W, 230);
    }
  }

  // Full theme background renderer
  RZ.drawEnvironment = function (ctx, level, time, rainDrops, lightningFlash) {
    const pal = RZ.PALETTES[level.palette || 'transit'];
    const theme = level.theme || 'transit';

    if (theme === 'clinic') {
      // Stark brutalist white-ivory marble clinic!
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#cfc9c5');
      g.addColorStop(0.55, '#e8e2de');
      g.addColorStop(1, '#d3cbc6');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Tall skylight arches
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      for (let i = 0; i < 6; i++) {
        const ax = 110 + i * 210;
        ctx.beginPath();
        ctx.moveTo(ax, FLOOR);
        ctx.lineTo(ax, 170);
        ctx.arc(ax + 65, 170, 65, Math.PI, 0);
        ctx.lineTo(ax + 130, FLOOR);
        ctx.closePath();
        ctx.fill();
      }
      // Subtle marble veining
      ctx.strokeStyle = 'rgba(130,118,114,0.16)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 120, 0);
        ctx.bezierCurveTo(i * 120 + 40, 220, i * 120 - 30, 440, i * 120 + 20, FLOOR);
        ctx.stroke();
      }
      // Bold red architectural stripe
      ctx.fillStyle = 'rgba(255,31,74,0.85)';
      ctx.fillRect(0, 34, W, 6);
      ctx.fillRect(0, FLOOR - 6, W, 6);
    } else if (theme === 'storage') {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#071019');
      g.addColorStop(1, '#122230');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Industrial vertical steel ribs
      ctx.fillStyle = 'rgba(42,68,92,0.22)';
      for (let x = 80; x < W; x += 140) {
        ctx.fillRect(x, 0, 18, FLOOR);
      }
      // Hanging steel chains & meat hooks
      ctx.strokeStyle = 'rgba(130,175,205,0.26)';
      ctx.lineWidth = 2;
      for (let x = 140; x < W; x += 220) {
        const sway = Math.sin(time * 0.9 + x * 0.01) * 5;
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x + sway, 220);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + sway, 232, 11, -Math.PI * 0.4, Math.PI * 0.9);
        ctx.stroke();
      }
      // Rotating crimson alarm beacon wash
      const pulse = 0.08 + 0.08 * Math.sin(time * 4.5);
      const rg = ctx.createRadialGradient(W * 0.5, 90, 10, W * 0.5, 90, 560);
      rg.addColorStop(0, `rgba(255,41,82,${pulse * 2.2})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);

      // Cold mist drift
      ctx.fillStyle = 'rgba(160,220,255,0.06)';
      for (let i = 0; i < 4; i++) {
        const mx = ((time * (18 + i * 7) + i * 330) % (W + 400)) - 200;
        ctx.beginPath();
        ctx.ellipse(mx, FLOOR - 40 - i * 25, 220, 48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'apt4b') {
      // Cozy haunted Apartment 4B interior
      ctx.fillStyle = '#15101e';
      ctx.fillRect(0, 0, W, H);
      // Rain window overlooking skyline
      ctx.save();
      ctx.beginPath();
      ctx.rect(520, 130, 340, 310);
      ctx.clip();
      drawSkyline(ctx, time, { top: '#070615', bot: '#1b1130', windowColor: '#ff48b0', windowColor2: '#ffbe40' });
      ctx.restore();
      ctx.strokeStyle = '#3b2b3d';
      ctx.lineWidth = 8;
      ctx.strokeRect(520, 130, 340, 310);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(690, 130); ctx.lineTo(690, 440);
      ctx.moveTo(520, 290); ctx.lineTo(860, 290);
      ctx.stroke();

      // Warm amber lamp glow
      const lamp = ctx.createRadialGradient(410, 470, 8, 410, 470, 280);
      lamp.addColorStop(0, 'rgba(255,190,64,0.28)');
      lamp.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, W, H);

      // Desk + spinning cassette deck
      ctx.fillStyle = '#241926';
      ctx.fillRect(310, FLOOR - 90, 210, 12);
      ctx.fillRect(324, FLOOR - 78, 12, 78);
      ctx.fillRect(494, FLOOR - 78, 12, 78);
      ctx.fillStyle = '#120d16';
      ctx.fillRect(365, FLOOR - 118, 92, 28);
      ctx.fillStyle = '#2cf3e9';
      ctx.beginPath();
      ctx.arc(392, FLOOR - 104, 6, 0, Math.PI * 2);
      ctx.arc(430, FLOOR - 104, 6, 0, Math.PI * 2);
      ctx.fill();

      // Couch & rug
      ctx.fillStyle = '#381e2c';
      ctx.fillRect(100, FLOOR - 62, 160, 42);
      ctx.fillRect(100, FLOOR - 94, 24, 74);
      ctx.fillRect(100, FLOOR - 20, 160, 20);
      ctx.fillStyle = '#4e2234';
      ctx.fillRect(120, FLOOR - 4, 240, 4);

      // Unit 4A door on the right with subtle paper crane taped beside it
      ctx.fillStyle = '#2a1e28';
      ctx.fillRect(990, FLOOR - 190, 96, 190);
      ctx.strokeStyle = '#ffbe40';
      ctx.lineWidth = 2;
      ctx.strokeRect(998, FLOOR - 182, 80, 174);
      ctx.fillStyle = '#ffbe40';
      ctx.font = 'bold 18px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('4A', 1038, FLOOR - 150);
      // Warm light leaking under 4A door
      ctx.fillStyle = 'rgba(255,220,120,0.45)';
      ctx.fillRect(998, FLOOR - 6, 80, 6);
      // Origami crane marker on floor
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(966, FLOOR - 2);
      ctx.lineTo(978, FLOOR - 14);
      ctx.lineTo(988, FLOOR - 6);
      ctx.lineTo(996, FLOOR - 18);
      ctx.lineTo(990, FLOOR - 2);
      ctx.closePath();
      ctx.fill();

      // Wallpaper stripes
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      for (let x = 0; x < W; x += 48) ctx.fillRect(x, 32, 2, FLOOR - 32);
    } else if (theme === 'arcade') {
      drawSkyline(ctx, time, {
        top: pal.skyTop, bot: pal.skyBot,
        windowColor: '#ff48b0', windowColor2: '#46ffd0',
        glow: 'rgba(255,72,176,0.24)'
      });
      // Background glowing arcade cabinets
      const cabColors = ['#ff48b0', '#46ffd0', '#ffbe40', '#9f6cff'];
      for (let i = 0; i < 8; i++) {
        const cx = 80 + i * 155;
        ctx.fillStyle = '#140c21';
        ctx.fillRect(cx, FLOOR - 120, 64, 120);
        const col = cabColors[i % cabColors.length];
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.25 + 0.12 * Math.sin(time * 5 + i);
        ctx.fillRect(cx + 8, FLOOR - 96, 48, 36);
        ctx.globalAlpha = 0.7;
        ctx.fillRect(cx + 6, FLOOR - 114, 52, 8);
        ctx.globalAlpha = 1;
      }
    } else if (theme === 'orchid') {
      drawSkyline(ctx, time, {
        top: '#120826', bot: '#2e1848',
        windowColor: '#f094ff', windowColor2: '#63ffb8',
        glow: 'rgba(240,148,255,0.24)'
      });
      // Conservatory glass roof trusses
      ctx.strokeStyle = 'rgba(180,150,220,0.24)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= W; x += 160) {
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x + 80, FLOOR);
        ctx.moveTo(x + 160, 32);
        ctx.lineTo(x + 80, FLOOR);
        ctx.stroke();
      }
      // Swaying orchid silhouettes at base
      for (let i = 0; i < 14; i++) {
        const ox = 55 + i * 94;
        const sway = Math.sin(time * 1.4 + i) * 6;
        ctx.strokeStyle = 'rgba(72,188,140,0.34)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ox, FLOOR);
        ctx.quadraticCurveTo(ox + sway, FLOOR - 55, ox + sway * 1.5, FLOOR - 100);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(240,148,255,0.52)' : 'rgba(255,215,245,0.42)';
        ctx.beginPath();
        ctx.arc(ox + sway * 1.5, FLOOR - 102, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      if (lightningFlash > 0) {
        ctx.fillStyle = `rgba(235,230,255,${lightningFlash * 0.48})`;
        ctx.fillRect(0, 0, W, H);
      }
    } else {
      // TRANSIT: rainy skyline + elevated subway train rushing past!
      drawSkyline(ctx, time, {
        top: pal.skyTop, bot: pal.skyBot,
        windowColor: '#2cf3e9', windowColor2: '#ffbe40',
        glow: 'rgba(44,243,233,0.18)'
      });
      // Distant passing neon subway train silhouette
      const trainX = ((time * 185) % (W + 900)) - 750;
      ctx.fillStyle = 'rgba(10,14,24,0.85)';
      ctx.fillRect(trainX, 340, 660, 74);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = 'rgba(255,196,92,0.52)';
        ctx.fillRect(trainX + 18 + i * 52, 358, 34, 26);
      }
      ctx.fillStyle = 'rgba(44,243,233,0.55)';
      ctx.fillRect(trainX, 396, 660, 4);

      // Station hanging sodium lamps
      for (let x = 160; x < W; x += 280) {
        ctx.fillStyle = '#1b2233';
        ctx.fillRect(x - 2, 32, 4, 88);
        ctx.fillRect(x - 28, 118, 56, 8);
        const lg = ctx.createRadialGradient(x, 126, 4, x, 240, 220);
        lg.addColorStop(0, 'rgba(255,204,112,0.22)');
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.fillRect(x - 220, 110, 440, 320);
      }
    }

    // Neon signs inside room
    if (level.signs) {
      for (const s of level.signs) drawNeonSign(ctx, s, time);
    }

    // Atmospheric rain streaks
    if (rainDrops && rainDrops.length > 0 && level.rain !== 'none') {
      ctx.save();
      ctx.strokeStyle = theme === 'clinic' ? 'rgba(60,70,90,0.22)' : 'rgba(195,228,255,0.28)';
      ctx.lineWidth = level.rain === 'heavy' ? 1.4 : 1.0;
      ctx.beginPath();
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
      }
      ctx.stroke();
      ctx.restore();
    }
  };

  // Dialogue backdrop renderer
  RZ.drawDialogueBackdrop = function (ctx, bg, time, rainDrops) {
    if (bg === 'nightmare') {
      ctx.fillStyle = '#160409';
      ctx.fillRect(0, 0, W, H);
      const pulse = 0.2 + 0.16 * Math.sin(time * 7);
      const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.42, 580);
      g.addColorStop(0, `rgba(255,24,62,${pulse})`);
      g.addColorStop(1, '#080104');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // Burnt door 4A with yellow tape!
      ctx.fillStyle = '#0d0609';
      ctx.fillRect(W * 0.5 - 110, 120, 220, 460);
      ctx.strokeStyle = '#ff2952';
      ctx.lineWidth = 4;
      ctx.strokeRect(W * 0.5 - 110, 120, 220, 460);
      ctx.fillStyle = '#ffbe40';
      ctx.save();
      ctx.translate(W * 0.5, 310);
      ctx.rotate(-0.18);
      ctx.fillRect(-165, -18, 330, 36);
      ctx.fillStyle = '#110a0a';
      ctx.font = '900 18px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CONDEMNED  //  WARD 4A  //  1991', 0, 6);
      ctx.restore();
      ctx.save();
      ctx.translate(W * 0.5, 380);
      ctx.rotate(0.14);
      ctx.fillStyle = '#ffbe40';
      ctx.fillRect(-160, -16, 320, 32);
      ctx.fillStyle = '#110a0a';
      ctx.font = '900 16px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DO NOT CROSS  //  FIRE ZONE', 0, 5);
      ctx.restore();
      return;
    }

    if (bg === 'clinic_dim' || bg === 'clinic_red') {
      const red = bg === 'clinic_red';
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, red ? '#320b16' : '#120f1a');
      g.addColorStop(1, red ? '#120408' : '#231b24');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Venetian rain blinds casting noir stripes on left & right walls
      ctx.fillStyle = red ? 'rgba(255,41,82,0.08)' : 'rgba(130,200,255,0.07)';
      for (const wx of [120, 940]) {
        ctx.fillRect(wx, 70, 220, 360);
        ctx.fillStyle = red ? '#18050b' : '#0f0c16';
        for (let by = 78; by < 428; by += 18) ctx.fillRect(wx, by, 220, 9);
        ctx.fillStyle = red ? 'rgba(255,41,82,0.08)' : 'rgba(130,200,255,0.07)';
      }

      // Hanging banker lamp beam
      ctx.fillStyle = 'rgba(255,190,64,0.0)';
      const cone = ctx.createLinearGradient(W * 0.5, 130, W * 0.5, 560);
      cone.addColorStop(0, red ? 'rgba(255,41,82,0.28)' : 'rgba(255,190,64,0.22)');
      cone.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 52, 132);
      ctx.lineTo(W * 0.5 + 52, 132);
      ctx.lineTo(W * 0.5 + 330, 560);
      ctx.lineTo(W * 0.5 - 330, 560);
      ctx.closePath();
      ctx.fill();

      // Lamp cord & shade
      ctx.fillStyle = '#0d0a12';
      ctx.fillRect(W * 0.5 - 2, 0, 4, 118);
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 58, 134); ctx.lineTo(W * 0.5 - 22, 112); ctx.lineTo(W * 0.5 + 22, 112); ctx.lineTo(W * 0.5 + 58, 134);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = red ? '#ff5b7c' : '#ffd878';
      ctx.fillRect(W * 0.5 - 46, 133, 92, 4);

      // Wall clock & desk silhouette + steaming jasmine teacup
      ctx.strokeStyle = red ? 'rgba(255,41,82,0.55)' : 'rgba(255,190,64,0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(W * 0.5, 232, 46, 0, Math.PI * 2); ctx.stroke();
      const a = time * 0.9;
      ctx.beginPath(); ctx.moveTo(W * 0.5, 232);
      ctx.lineTo(W * 0.5 + Math.cos(a) * 32, 232 + Math.sin(a) * 32); ctx.stroke();
      ctx.fillStyle = '#140f18';
      ctx.fillRect(W * 0.5 - 260, 440, 520, 120);
      // Teacup & steam
      ctx.fillStyle = '#ece6e2';
      ctx.fillRect(W * 0.5 + 110, 422, 26, 18);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const sy = 414 - ((time * 18 + i * 18) % 44);
        ctx.beginPath(); ctx.arc(W * 0.5 + 122 + Math.sin(time * 2 + i) * 5, sy, 5, 0, Math.PI * 2); ctx.stroke();
      }
      return;
    }

    const fakeTheme = bg === 'arcade' ? 'arcade' : bg === 'storage' ? 'storage' : bg === 'orchid' ? 'orchid' : bg === 'apt4b' ? 'apt4b' : 'transit';
    RZ.drawEnvironment(ctx, { theme: fakeTheme, palette: fakeTheme, rain: 'heavy', signs: [] }, time, rainDrops, 0);
  };

  // Animated Title Screen Skyline + Cinematic Samurai Silhouette
  RZ.drawTitleScene = function (ctx, time, rainDrops) {
    drawSkyline(ctx, time, {
      top: '#05040f', bot: '#240f2a',
      windowColor: '#2cf3e9', windowColor2: '#ffbe40',
      glow: 'rgba(255,41,82,0.36)', shift: time * 10
    });

    // Atmospheric giant crimson eclipse disc behind towers
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#ff2952';
    ctx.beginPath();
    ctx.arc(W * 0.74, 210, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = '#2cf3e9';
    ctx.beginPath();
    ctx.arc(W * 0.74 - 18, 210, 134, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant vertical neon billboards in the haze
    const billboards = [
      { x: W * 0.56, y: 240, h: 120, col: '#2cf3e9', txt: ['S', 'L', '0', '9'] },
      { x: W * 0.65, y: 280, h: 96,  col: '#ff2952', txt: ['N', 'O', 'I', 'R'] },
      { x: W * 0.91, y: 225, h: 128, col: '#ffbe40', txt: ['2', '4', 'H', 'R'] },
      { x: W * 0.85, y: 315, h: 78,  col: '#ff48b0', txt: ['B', 'A', 'R'] }
    ];
    for (const bb of billboards) {
      const fl = Math.sin(time * 7 + bb.x) > 0.96 ? 0.3 : 1;
      ctx.save();
      ctx.globalAlpha = 0.22 * fl;
      ctx.fillStyle = bb.col;
      ctx.fillRect(bb.x - 14, bb.y, 28, bb.h);
      ctx.globalAlpha = 0.85 * fl;
      ctx.strokeStyle = bb.col;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = bb.col; ctx.shadowBlur = 14;
      ctx.strokeRect(bb.x - 14, bb.y, 28, bb.h);
      ctx.font = 'bold 14px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      bb.txt.forEach((ch, idx) => ctx.fillText(ch, bb.x, bb.y + 22 + idx * 24));
      ctx.restore();
    }

    // Backlight mist separating silhouette from towers
    const backMist = ctx.createRadialGradient(W * 0.77, 455, 24, W * 0.77, 455, 240);
    backMist.addColorStop(0, 'rgba(44,243,233,0.18)');
    backMist.addColorStop(0.55, 'rgba(255,41,82,0.12)');
    backMist.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = backMist;
    ctx.fillRect(0, 0, W, H);

    // Rain streaks
    ctx.strokeStyle = 'rgba(210,235,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const d of rainDrops) {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
    }
    ctx.stroke();

    // Rooftop concrete ledge & AC unit + steam
    ctx.fillStyle = '#090710';
    ctx.fillRect(W * 0.50, 548, W * 0.50, 172);
    ctx.fillStyle = '#181322';
    ctx.fillRect(W * 0.55, 492, 74, 56);
    ctx.fillStyle = '#0e0b16';
    for (let ry = 502; ry < 542; ry += 8) ctx.fillRect(W * 0.55 + 8, ry, 42, 4);
    // Warm amber rooftop beacon
    ctx.fillStyle = '#ffbe40';
    ctx.fillRect(W * 0.55 + 58, 502, 6, 6);
    // Rising AC steam wisps
    for (let i = 0; i < 4; i++) {
      const sy = 486 - ((time * 24 + i * 28) % 92);
      const sx = W * 0.55 + 32 - ((time * 22 + i * 16) % 45);
      const sa = 0.08 * (1 - (486 - sy) / 92);
      ctx.fillStyle = `rgba(215,235,255,${Math.max(0, sa)})`;
      ctx.beginPath(); ctx.ellipse(sx, sy, 28, 12, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Ledge rim highlight + puddle reflection
    const rim = ctx.createLinearGradient(W * 0.50, 548, W, 548);
    rim.addColorStop(0, '#ff2952');
    rim.addColorStop(0.55, '#2cf3e9');
    rim.addColorStop(1, '#ff48b0');
    ctx.fillStyle = rim;
    ctx.fillRect(W * 0.50, 548, W * 0.50, 3);
    ctx.fillStyle = 'rgba(255,41,82,0.14)';
    ctx.fillRect(W * 0.50, 554, W * 0.50, 22);
    ctx.fillStyle = 'rgba(44,243,233,0.12)';
    ctx.fillRect(W * 0.68, 554, 180, 14);

    // Railing
    ctx.strokeStyle = '#241e33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W * 0.50, 494); ctx.lineTo(W, 494);
    ctx.moveTo(W * 0.50, 518); ctx.lineTo(W, 518);
    ctx.stroke();
    for (let x = W * 0.52; x < W; x += 68) {
      ctx.beginPath(); ctx.moveTo(x, 494); ctx.lineTo(x, 548); ctx.stroke();
    }

    // Animated rain splashes on railing
    ctx.strokeStyle = 'rgba(220,245,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const rx = W * 0.54 + ((i * 97 + Math.floor(time * 9) * 31) % 520);
      const rp = (time * 3 + i * 0.37) % 1;
      if (rp < 0.35) {
        ctx.beginPath();
        ctx.arc(rx, 494, rp * 16, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Hero Samurai Silhouette (detailed windblown coat, spiky hair, twin-tail crimson scarf, katana hilt/blade!)
    const kx = W * 0.77;
    const ky = 548;

    // Tapered twin-tail flowing scarf ribbon
    for (let tail = 0; tail < 2; tail++) {
      const offsetY = tail * 11;
      const lenScale = tail === 0 ? 1.0 : 0.78;
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const px = kx - 6 - i * 24 * lenScale;
        const py = ky - 122 + offsetY + Math.sin(time * (5.2 + tail) - i * 0.72) * (5 + i * 3.1) - i * (tail === 0 ? 1.6 : -2.2);
        pts.push({ x: px, y: py });
      }
      ctx.save();
      ctx.fillStyle = tail === 0 ? '#ff2952' : '#bf123b';
      ctx.shadowColor = '#ff2952';
      ctx.shadowBlur = tail === 0 ? 18 : 6;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const hw = Math.max(1.2, (1 - i / 9.2) * (tail === 0 ? 8.5 : 5.5));
        if (i === 0) ctx.moveTo(p.x, p.y - hw);
        else ctx.lineTo(p.x, p.y - hw);
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        const hw = Math.max(1.2, (1 - i / 9.2) * (tail === 0 ? 8.5 : 5.5));
        ctx.lineTo(p.x, p.y + hw);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Flared wide-stance boots & legs
    ctx.fillStyle = '#07060d';
    ctx.beginPath();
    ctx.moveTo(kx - 28, ky); ctx.lineTo(kx - 18, ky - 58); ctx.lineTo(kx - 4, ky - 58); ctx.lineTo(kx - 10, ky); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(kx + 8, ky); ctx.lineTo(kx + 2, ky - 58); ctx.lineTo(kx + 18, ky - 58); ctx.lineTo(kx + 28, ky); ctx.fill();

    // Flowing windblown trenchcoat silhouette
    const coatFlutter = Math.sin(time * 4.4) * 8;
    ctx.beginPath();
    ctx.moveTo(kx - 16, ky - 128);
    ctx.lineTo(kx + 16, ky - 128);
    ctx.lineTo(kx + 24, ky - 82);
    ctx.lineTo(kx + 32 + coatFlutter * 0.4, ky - 30);
    ctx.lineTo(kx + 6, ky - 42);
    ctx.lineTo(kx - 18, ky - 32);
    ctx.lineTo(kx - 52 + coatFlutter, ky - 22);
    ctx.lineTo(kx - 26 + coatFlutter * 0.5, ky - 82);
    ctx.closePath();
    ctx.fill();

    // Cyan rim lighting along front shoulder & coat edge
    ctx.strokeStyle = '#2cf3e9';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#2cf3e9'; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(kx + 14, ky - 126);
    ctx.lineTo(kx + 24, ky - 82);
    ctx.lineTo(kx + 32 + coatFlutter * 0.4, ky - 32);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Head with windblown anime-noir spiky hair silhouette!
    ctx.fillStyle = '#07060d';
    ctx.beginPath(); ctx.arc(kx + 2, ky - 144, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(kx - 14, ky - 142);
    ctx.lineTo(kx - 28, ky - 150);
    ctx.lineTo(kx - 12, ky - 154);
    ctx.lineTo(kx - 22, ky - 164);
    ctx.lineTo(kx - 2, ky - 159);
    ctx.lineTo(kx + 8, ky - 168);
    ctx.lineTo(kx + 14, ky - 154);
    ctx.lineTo(kx + 22, ky - 148);
    ctx.lineTo(kx + 10, ky - 144);
    ctx.closePath();
    ctx.fill();
    // Hair cyan edge glint + sharp glowing eye slit
    ctx.strokeStyle = '#2cf3e9'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(kx + 8, ky - 166); ctx.lineTo(kx + 14, ky - 154); ctx.lineTo(kx + 20, ky - 148); ctx.stroke();
    ctx.fillStyle = '#2cf3e9';
    ctx.shadowColor = '#2cf3e9'; ctx.shadowBlur = 10;
    ctx.fillRect(kx + 6, ky - 146, 8, 2.5);
    ctx.shadowBlur = 0;

    // Detailed katana: hilt, gold tsuba guard, gleaming tapered blade
    ctx.save();
    ctx.translate(kx + 10, ky - 82);
    ctx.rotate(-0.78);
    // Wrapped tsuka handle
    ctx.fillStyle = '#1d1424';
    ctx.fillRect(-30, -3.5, 28, 7);
    ctx.fillStyle = '#ff2952';
    for (let hx = -27; hx < -4; hx += 6) ctx.fillRect(hx, -3.5, 3, 7);
    // Gold tsuba guard
    ctx.fillStyle = '#ffbe40';
    ctx.fillRect(-2, -10, 4, 20);
    // Tapered glowing steel blade
    ctx.fillStyle = '#eefaff';
    ctx.shadowColor = '#2cf3e9'; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.lineTo(132, -1.2);
    ctx.lineTo(146, 1.5);
    ctx.lineTo(2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Draw crisp articulated Kai sprite with Verlet scarf
  RZ.drawPlayer = function (ctx, p, time, lightMode) {
    ctx.save();
    // Motion ghosts
    if (p.ghosts) {
      for (const g of p.ghosts) {
        ctx.save();
        ctx.globalAlpha = g.alpha * 0.45;
        ctx.fillStyle = g.color || '#2cf3e9';
        ctx.fillRect(g.x - 9, g.y - 42, 18, 42);
        ctx.restore();
      }
    }

    // Flowing tapered crimson scarf ribbon
    if (p.scarf && p.scarf.length > 1) {
      ctx.save();
      ctx.fillStyle = '#ff2952';
      ctx.shadowColor = '#ff2952';
      ctx.shadowBlur = lightMode ? 4 : 11;
      ctx.beginPath();
      for (let i = 0; i < p.scarf.length; i++) {
        const hw = Math.max(1.0, (1 - i / p.scarf.length) * 4.2);
        if (i === 0) ctx.moveTo(p.scarf[i].x, p.scarf[i].y - hw);
        else ctx.lineTo(p.scarf[i].x, p.scarf[i].y - hw);
      }
      for (let i = p.scarf.length - 1; i >= 0; i--) {
        const hw = Math.max(1.0, (1 - i / p.scarf.length) * 4.2);
        ctx.lineTo(p.scarf[i].x, p.scarf[i].y + hw);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const cx = p.x + p.w * 0.5;
    const by = p.y + p.h;
    const f = p.facing;
    ctx.translate(cx, by);
    if (p.rolling > 0) {
      ctx.translate(0, -18);
      ctx.rotate(f * (1 - p.rolling / RZ.PHYSICS.ROLL_TIME) * Math.PI * 2);
      ctx.translate(0, 18);
    }

    const bodyCol = lightMode ? '#14111c' : '#0f0e1c';
    const rimCol = p.rolling > 0 ? '#ffbe40' : '#2cf3e9';

    // Run cycle legs
    const moving = Math.abs(p.vx) > 25 && p.onGround && p.rolling <= 0;
    const stride = moving ? Math.sin(time * 18) * 9 : 0;
    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -18); ctx.lineTo(-3 + stride, -2);
    ctx.moveTo(3, -18); ctx.lineTo(3 - stride, -2);
    ctx.stroke();

    // Coat torso with flared tail
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-f * 13, -14);
    ctx.lineTo(-9, -34);
    ctx.lineTo(9, -34);
    ctx.lineTo(f * 11, -16);
    ctx.closePath();
    ctx.fill();
    // Rim highlight
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(f * 9, -34);
    ctx.lineTo(f * 11, -16);
    ctx.stroke();

    // Head + spiky hair silhouette
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.arc(0, -39, 7.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-f * 6, -42); ctx.lineTo(-f * 12, -46); ctx.lineTo(-f * 3, -47);
    ctx.lineTo(f * 2, -50); ctx.lineTo(f * 7, -44); ctx.closePath(); ctx.fill();
    // Glowing eye
    ctx.fillStyle = rimCol;
    ctx.fillRect(f > 0 ? 1 : -5, -40.5, 4, 2);

    // Katana in hand with gold tsuba guard
    ctx.save();
    ctx.translate(0, -24);
    const bladeAng = p.slashTimer > 0 ? p.slashAngle + 0.35 * f : (f > 0 ? 0.55 : Math.PI - 0.55);
    ctx.rotate(bladeAng);
    ctx.fillStyle = '#ffbe40';
    ctx.fillRect(0, -4, 3, 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.shadowColor = '#2cf3e9';
    ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(31, 0); ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  // Draw enemy silhouettes & telegraphs
  RZ.drawEnemy = function (ctx, e, time, lightMode) {
    if (!e.alive) return;
    ctx.save();
    const cx = e.x + e.w * 0.5;
    const by = e.y + e.h;
    const f = e.dir;

    // Laser sight telegraph (gunner / sniper / shotgun)
    if (e.aimTimer > 0 && e.aimTarget) {
      const hot = e.aimTimer < 0.2;
      ctx.save();
      ctx.strokeStyle = hot ? '#ffffff' : 'rgba(255,41,82,0.72)';
      ctx.lineWidth = hot ? 2.6 : e.type === 'sniper' ? 2.0 : 1.3;
      if (e.type === 'sniper' && !hot) ctx.setLineDash([8, 6]);
      ctx.shadowColor = '#ff2952';
      ctx.shadowBlur = hot ? 14 : 5;
      ctx.beginPath();
      ctx.moveTo(cx + f * 10, e.y + 18);
      ctx.lineTo(e.aimTarget.x, e.aimTarget.y);
      ctx.stroke();
      ctx.restore();
    }

    // Dash telegraph for assassin / bosses
    if (e.dashTelegraph > 0 && e.dashTarget) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,41,82,0.75)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, e.y + 20);
      ctx.lineTo(e.dashTarget.x, e.dashTarget.y);
      ctx.stroke();
      ctx.restore();
    }

    ctx.translate(cx, by);
    if (e.stunTimer > 0) {
      ctx.rotate(Math.sin(time * 28) * 0.14);
    }

    const isBoss = e.type === 'boss_roux' || e.type === 'boss_mercer';
    const scale = isBoss ? 1.18 : 1.0;
    ctx.scale(scale, scale);

    // Distinct silhouette colors
    const palette = {
      grunt:       { body: '#272638', trim: '#ff708e' },
      gunner:      { body: '#1f2b3a', trim: '#ffbe40' },
      shotgun:     { body: '#30212a', trim: '#ff5229' },
      shield:      { body: '#1d2730', trim: '#6ec9ff' },
      sniper:      { body: '#1c182c', trim: '#f094ff' },
      assassin:    { body: '#360d19', trim: '#ff2952' },
      boss_roux:   { body: '#180912', trim: '#ff2952' },
      boss_mercer: { body: '#e7e1dc', trim: '#ff1f4a' }
    }[e.type] || { body: '#252538', trim: '#ff2952' };

    // Legs
    const moving = Math.abs(e.vx) > 20;
    const stride = moving ? Math.sin(time * 14 + e.seed) * 7 : 0;
    ctx.strokeStyle = e.type === 'boss_mercer' ? '#231f2e' : palette.body;
    ctx.lineWidth = e.type === 'shotgun' || e.type === 'shield' ? 7 : 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -18); ctx.lineTo(-4 + stride, -2);
    ctx.moveTo(4, -18); ctx.lineTo(4 - stride, -2);
    ctx.stroke();

    // Torso
    const tw = e.type === 'shotgun' || e.type === 'shield' ? 13 : 10;
    ctx.fillStyle = palette.body;
    ctx.fillRect(-tw, -36, tw * 2, 20);
    if (lightMode && e.type === 'boss_mercer') {
      ctx.strokeStyle = '#1d1826'; ctx.lineWidth = 1.6;
      ctx.strokeRect(-tw, -36, tw * 2, 20);
    }
    ctx.fillStyle = palette.trim;
    ctx.fillRect(-tw, -36, tw * 2, 3);

    // Boss flowing coat/scarf
    if (isBoss) {
      ctx.strokeStyle = e.type === 'boss_roux' ? '#ff2952' : '#ff1f4a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-f * 6, -34);
      ctx.lineTo(-f * 26, -24 + Math.sin(time * 9) * 6);
      ctx.stroke();
    }

    // Draw head + collar clearly connected to torso
    ctx.fillStyle = e.type === 'boss_roux' ? '#f5eef0' : e.type === 'boss_mercer' ? '#f0d8c8' : '#161424';
    ctx.fillRect(-4, -39, 8, 6);
    ctx.beginPath(); ctx.arc(0, -42, 7.6, 0, Math.PI * 2); ctx.fill();
    if (e.type === 'boss_roux') {
      // Cracked porcelain theater mask
      ctx.strokeStyle = '#ff2952'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-2, -49); ctx.lineTo(2, -42); ctx.lineTo(-1, -36); ctx.stroke();
      ctx.fillStyle = '#09060d';
      ctx.fillRect(f * 2, -44, 3, 2);
    } else if (e.type === 'boss_mercer') {
      // Hair + crisp gold-rimmed glasses
      ctx.fillStyle = '#6f6b6d';
      ctx.beginPath(); ctx.arc(0, -45, 7.4, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 1.6;
      ctx.strokeRect(f > 0 ? 1 : -6, -45, 5, 3.5);
    } else {
      ctx.fillStyle = palette.trim;
      ctx.fillRect(f > 0 ? 1 : -6, -43.5, 5, 2.5);
    }

    // Weapon / Shield
    if (e.type === 'shield') {
      ctx.fillStyle = '#243a4f';
      ctx.fillRect(f * 9 - 3, -40, 6, 38);
      ctx.fillStyle = '#6ec9ff';
      ctx.fillRect(f * 9 - 1, -34, 2, 16);
    } else if (e.type === 'gunner' || e.type === 'shotgun' || e.type === 'sniper') {
      ctx.fillStyle = '#181822';
      const len = e.type === 'sniper' ? 28 : e.type === 'shotgun' ? 22 : 14;
      ctx.fillRect(f > 0 ? 2 : -2 - len, -27, len, 4);
    } else {
      // Melee blade / baton / Mercer injector
      ctx.strokeStyle = e.type === 'boss_mercer' ? '#ff2952' : e.type === 'boss_roux' ? '#ff5b7c' : '#e6f2ff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(f * 6, -24);
      ctx.lineTo(f * 28, e.attackTelegraph > 0 ? -42 : -18);
      ctx.stroke();
    }

    // Golden parry glint star when attacking!
    if (e.attackTelegraph > 0 || e.aimTimer > 0 && e.aimTimer < 0.16) {
      const r = 10 + Math.sin(time * 40) * 4;
      ctx.strokeStyle = '#ffbe40';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(f * 14 - r, -32); ctx.lineTo(f * 14 + r, -32);
      ctx.moveTo(f * 14, -32 - r); ctx.lineTo(f * 14, -32 + r);
      ctx.stroke();
    }

    // Alert "!" icon
    if (e.alertIcon > 0) {
      ctx.fillStyle = '#ff2952';
      ctx.font = '900 18px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -58);
    }
    // Stunned stars
    if (e.stunTimer > 0) {
      ctx.fillStyle = '#ffbe40';
      ctx.font = 'bold 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('STUN', 0, -58);
    }

    ctx.restore();
  };

  // Expressive Neo-Noir Dialogue Portraits
  RZ.drawPortrait = function (canvas, speaker, mood, time) {
    const ctx = canvas.getContext('2d');
    const pw = canvas.width;
    const ph = canvas.height;
    ctx.clearRect(0, 0, pw, ph);

    const sp = RZ.SPEAKERS[speaker] || RZ.SPEAKERS.KAI;
    // Backdrop gradient
    const g = ctx.createLinearGradient(0, 0, 0, ph);
    g.addColorStop(0, '#0a0915');
    g.addColorStop(1, RZ.rgba(sp.accent, 0.28));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, pw, ph);

    const bob = Math.sin(time * 2.8) * 2.2;
    const blink = (time % 4.1) > 3.96;
    const glitch = mood === 'glitch' ? (Math.sin(time * 47) > 0.65 ? (Math.random() - 0.5) * 8 : 0) : 0;

    ctx.save();
    ctx.translate(pw * 0.5 + glitch, ph * 0.56 + bob);

    if (speaker === 'TAPE') {
      // Spinning cassette reel icon!
      ctx.strokeStyle = '#ff5b7c';
      ctx.lineWidth = 3;
      ctx.strokeRect(-48, -32, 96, 62);
      ctx.fillStyle = '#181022';
      ctx.fillRect(-45, -29, 90, 56);
      for (const rx of [-22, 22]) {
        ctx.save();
        ctx.translate(rx, -4);
        ctx.rotate(time * 3.5);
        ctx.strokeStyle = '#2cf3e9';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#ffbe40';
      ctx.fillRect(-28, 18, 56, 6);
    } else if (speaker === 'ROUX') {
      // Cracked porcelain mask bust
      ctx.fillStyle = '#1c0c14';
      ctx.beginPath(); ctx.moveTo(-48, 72); ctx.quadraticCurveTo(-40, 16, 0, 12); ctx.quadraticCurveTo(40, 16, 48, 72); ctx.fill();
      ctx.fillStyle = '#f2eaec';
      ctx.beginPath(); ctx.ellipse(0, -16, 26, 33, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#09060d';
      ctx.fillRect(-13, -24, 9, 5);
      ctx.fillRect(4, -24, 9, 5);
      ctx.strokeStyle = '#ff2952'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(2, -48); ctx.lineTo(-4, -28); ctx.lineTo(4, -10); ctx.lineTo(-2, 16); ctx.stroke();
    } else {
      // Dramatic chiaroscuro noir bust portraits!
      const skin = speaker === 'MINA' ? '#f3d5be' : speaker === 'NADIA' ? '#deb79c' : speaker === 'ELENA' ? '#e7cbb9' : speaker === 'MERCER' ? '#e0c2ae' : '#dcbaa3';
      const skinDark = 'rgba(20,10,24,0.34)';
      const hair = speaker === 'MERCER' ? '#58565d' : speaker === 'MINA' ? '#241724' : speaker === 'ELENA' ? '#2e1828' : speaker === 'NADIA' ? '#132426' : '#0f101b';
      const coat = speaker === 'MERCER' ? '#dcd6d0' : speaker === 'MINA' ? '#e8bc3e' : speaker === 'ELENA' ? '#2d1a38' : speaker === 'DIAZ' ? '#3d242c' : '#121322';

      // Shoulders + sharp suit lapels / collar
      ctx.fillStyle = coat;
      ctx.beginPath();
      ctx.moveTo(-58, 72); ctx.lineTo(-48, 22); ctx.lineTo(-18, 12); ctx.lineTo(18, 12); ctx.lineTo(48, 22); ctx.lineTo(58, 72);
      ctx.closePath(); ctx.fill();
      if (speaker === 'MERCER') {
        // Dark turtleneck + sharp coat lapels
        ctx.fillStyle = '#191622';
        ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(0, 54); ctx.lineTo(16, 10); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#9e948c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(0, 56); ctx.lineTo(18, 12); ctx.stroke();
      } else if (speaker === 'KAI') {
        ctx.fillStyle = '#ff2952';
        ctx.beginPath(); ctx.moveTo(-30, 20); ctx.quadraticCurveTo(0, 36, 30, 20); ctx.lineTo(22, 54); ctx.lineTo(-26, 48); ctx.closePath(); ctx.fill();
      }

      // Neck w/ chin cast shadow
      ctx.fillStyle = skin;
      ctx.fillRect(-10, -2, 20, 22);
      ctx.fillStyle = skinDark;
      ctx.fillRect(-10, -2, 20, 9);

      // Angular noir jaw & cheekbones
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-22, -32);
      ctx.lineTo(22, -32);
      ctx.lineTo(20, -4);
      ctx.lineTo(8, 12);
      ctx.lineTo(-8, 12);
      ctx.lineTo(-20, -4);
      ctx.closePath();
      ctx.fill();

      // Half-face dramatic chiaroscuro shadow!
      ctx.fillStyle = skinDark;
      ctx.beginPath();
      ctx.moveTo(2, -32); ctx.lineTo(22, -32); ctx.lineTo(20, -4); ctx.lineTo(8, 12); ctx.lineTo(0, 12);
      ctx.closePath(); ctx.fill();

      // Stylized hair per character
      ctx.fillStyle = hair;
      if (speaker === 'MERCER') {
        // Swept-back silver-charcoal hair w/ sharp side part
        ctx.beginPath();
        ctx.moveTo(-26, -24); ctx.lineTo(-28, -44); ctx.lineTo(-10, -56); ctx.lineTo(18, -54); ctx.lineTo(28, -40); ctx.lineTo(24, -22);
        ctx.lineTo(16, -38); ctx.lineTo(-14, -40); ctx.closePath(); ctx.fill();
        // Silver temple streaks
        ctx.strokeStyle = '#bcb8bd'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-23, -38); ctx.lineTo(-6, -49); ctx.stroke();
      } else if (speaker === 'MINA' || speaker === 'ELENA') {
        ctx.beginPath();
        ctx.moveTo(-27, -42); ctx.quadraticCurveTo(0, -60, 27, -42); ctx.lineTo(28, 10); ctx.lineTo(18, 8); ctx.lineTo(18, -32);
        ctx.lineTo(-18, -32); ctx.lineTo(-18, 8); ctx.lineTo(-28, 10); ctx.closePath(); ctx.fill();
      } else {
        // Sharp swept anime-noir hair
        ctx.beginPath();
        ctx.moveTo(-27, -26); ctx.lineTo(-24, -50); ctx.lineTo(-4, -58); ctx.lineTo(16, -50); ctx.lineTo(28, -36);
        ctx.lineTo(14, -34); ctx.lineTo(4, -42); ctx.lineTo(-18, -28); ctx.closePath(); ctx.fill();
      }

      // Sharp brows & eyes
      ctx.fillStyle = '#0e0b14';
      const browTilt = mood === 'cold' || mood === 'intense' ? 2.5 : mood === 'scared' ? -2.5 : 0;
      ctx.fillRect(-15, -26 + browTilt * 0.3, 11, 2.5);
      ctx.fillRect(4, -26 - browTilt * 0.3, 11, 2.5);
      if (blink) {
        ctx.fillRect(-13, -19, 9, 2);
        ctx.fillRect(5, -19, 9, 2);
      } else {
        ctx.fillRect(-14, -21, 10, 4.5);
        ctx.fillRect(5, -21, 10, 4.5);
        ctx.fillStyle = sp.accent;
        ctx.fillRect(-10, -20, 3.5, 3);
        ctx.fillRect(8, -20, 3.5, 3);
      }

      // Mercer gleaming round-rectangular gold spectacles (cold glint!)
      if (speaker === 'MERCER') {
        ctx.fillStyle = mood === 'cold' ? 'rgba(255,215,120,0.45)' : 'rgba(255,255,255,0.12)';
        ctx.fillRect(-17, -24, 15, 10);
        ctx.fillRect(3, -24, 15, 10);
        ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 1.8;
        ctx.strokeRect(-17, -24, 15, 10);
        ctx.strokeRect(3, -24, 15, 10);
        ctx.beginPath(); ctx.moveTo(-2, -19); ctx.lineTo(3, -19); ctx.stroke();
        // Diagonal lens reflection slash
        ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-14, -15); ctx.lineTo(-7, -23); ctx.moveTo(6, -15); ctx.lineTo(13, -23); ctx.stroke();
      }

      // Nose bridge shadow + subtle noir mouth
      ctx.fillStyle = 'rgba(20,10,20,0.28)';
      ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(3, -5); ctx.lineTo(-2, -5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4f3034'; ctx.lineWidth = 2;
      ctx.beginPath();
      if (mood === 'warm') { ctx.moveTo(-7, 2); ctx.quadraticCurveTo(0, 5, 7, 1); }
      else if (mood === 'scared') { ctx.ellipse(0, 3, 4.5, 3.5, 0, 0, Math.PI * 2); }
      else { ctx.moveTo(-7, 3); ctx.lineTo(6, 2); }
      ctx.stroke();
    }

    ctx.restore();

    // Subtle scanlines on portrait
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < ph; y += 3) ctx.fillRect(0, y, pw, 1);

    // Accent border gleam
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, pw - 2, ph - 2);
  };
})((window.RZ = window.RZ || {}));
