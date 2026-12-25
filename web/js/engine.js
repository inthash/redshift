// REDSHIFT // v2.0 Physics & Katana ZERO Juice Engine
// Tumbling corpse ragdolls, flying door slabs, brass shell casings, bouncing glass shards,
// pendulum swinging lamps, dive-slam shockwaves, squash-and-stretch, slash-cleave lines,
// wet neon reflections, throw trajectory preview, combo chains, camera look-ahead & zoom punch!
(function (RZ) {
  'use strict';

  const W = RZ.W;
  const H = RZ.H;
  const P = RZ.PHYSICS;
  const FLOOR = 652;

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};

      // Persistent blood/scorch/glass decal canvas
      this.decalCanvas = document.createElement('canvas');
      this.decalCanvas.width = W;
      this.decalCanvas.height = H;
      this.decalCtx = this.decalCanvas.getContext('2d');

      this.replay = new RZ.ReplaySystem();

      this.level = null;
      this.time = 0;
      this.runTime = 0;
      this.deaths = 0;
      this.deflects = 0;
      this.styleHits = 0;
      this.chrono = P.CHRONO_MAX;
      this.slowmoActive = false;
      this.prevSlowmo = false;
      this.timeScale = 1.0;
      this.hitstop = 0;
      this.shake = 0;
      this.flash = 0;
      this.flashColor = '#ffffff';
      this.lightningTimer = 4.5;
      this.lightningFlash = 0;
      this.cleared = false;
      this.dead = false;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.hubInteracted = new Set();
      this.roomNotice = null;

      // Dynamic camera look-ahead & zoom punch
      this.camOffX = 0;
      this.camOffY = 0;
      this.camZoom = 1.0;
      this.camZoomTarget = 1.0;

      // World lists
      this.solids = [];
      this.oneWays = [];
      this.doors = [];
      this.glass = [];
      this.barrels = [];
      this.lasers = [];
      this.props = [];
      this.enemies = [];
      this.bullets = [];
      this.thrown = [];
      this.slashes = [];
      this.slashLines = [];   // Katana ZERO razor screen-cleave lines!
      this.particles = [];    // velocity-stretched sparks & smoke!
      this.rings = [];
      this.floaters = [];
      this.echoes = [];

      // Real 2D physics debris & environmental dynamics!
      this.corpses = [];
      this.flyingDoors = [];
      this.casings = [];
      this.shards = [];
      this.droppedWeapons = [];
      this.lamps = [];
      this.crates = [];
      this.splinters = [];
      this.cables = [];
      this.vents = [];
      this.puddleRipples = [];
      this.dustMotes = [];
      this.bloodDrips = [];

      this.rainDrops = [];
      this.initRain(135);
      this.initDust(36);
      this.player = this.makePlayer(100, 500);
    }

    initRain(count) {
      this.rainDrops = [];
      for (let i = 0; i < count; i++) {
        this.rainDrops.push({ x: Math.random() * W, y: Math.random() * H, speed: 620 + Math.random() * 440, len: 14 + Math.random() * 20 });
      }
    }

    initDust(count) {
      this.dustMotes = [];
      for (let i = 0; i < count; i++) {
        this.dustMotes.push({
          x: Math.random() * W, y: 80 + Math.random() * (FLOOR - 90),
          vx: RZ.rand(-12, 12), vy: RZ.rand(-8, 6), r: RZ.rand(1.2, 2.8), alpha: RZ.rand(0.12, 0.4)
        });
      }
    }

    makePlayer(x, y) {
      const scarf = [];
      for (let i = 0; i < 9; i++) scarf.push({ x: x - i * 4, y: y + 10 });
      return {
        x, y, w: P.PLAYER_W, h: P.PLAYER_H,
        vx: 0, vy: 0,
        facing: 1,
        onGround: false,
        wasOnGround: false,
        onWall: 0,
        coyote: 0,
        wallCoyote: 0,
        wallCoyoteDir: 0,
        rolling: 0,
        rollCd: 0,
        dropTimer: 0,
        slamming: false,
        slashTimer: 0,
        slashHang: 0,
        slashCd: 0,
        slashAngle: 0,
        slashHitIds: new Set(),
        heldItem: null,
        scaleX: 1,
        scaleY: 1,
        lean: 0,
        ghosts: [],
        ghostTimer: 0,
        stepTimer: 0,
        scarf
      };
    }

    loadLevel(levelDef, resetDeaths = true) {
      this.level = levelDef;
      this.decalCtx.clearRect(0, 0, W, H);
      this.replay.reset();

      if (resetDeaths) this.deaths = 0;
      this.runTime = 0;
      this.deflects = 0;
      this.styleHits = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.chrono = P.CHRONO_MAX;
      this.slowmoActive = false;
      this.prevSlowmo = false;
      this.timeScale = 1.0;
      this.hitstop = 0;
      this.shake = 0;
      this.flash = 0;
      this.camZoom = 1.0;
      this.camZoomTarget = 1.0;
      this.cleared = false;
      this.dead = false;
      this.roomNotice = null;
      if (resetDeaths) this.hubInteracted.clear();

      this.solids = (levelDef.solids || []).map((s) => Object.assign({}, s));
      this.oneWays = (levelDef.oneWays || []).map((o) => Object.assign({}, o, { h: 10 }));
      this.doors = (levelDef.doors || []).map((d) => Object.assign({}, d, { open: false, broken: false, openDir: 1 }));
      this.glass = (levelDef.glass || []).map((g) => Object.assign({}, g, { broken: false }));
      this.barrels = (levelDef.barrels || []).map((b) => ({ x: b.x - 14, y: b.y - 38, w: 28, h: 38, alive: true }));
      this.lasers = (levelDef.lasers || []).map((l) => Object.assign({}, l, { active: true }));
      this.props = (levelDef.props || []).map((pr, idx) => ({
        id: idx, x: pr.x, y: pr.y - 14, w: 16, h: 16, type: pr.type, taken: false
      }));

      this.enemies = (levelDef.enemies || []).map((e, idx) => this.makeEnemy(e, idx));
      this.bullets = []; this.thrown = []; this.slashes = []; this.slashLines = [];
      this.particles = []; this.rings = []; this.floaters = []; this.echoes = [];
      this.corpses = []; this.flyingDoors = []; this.casings = []; this.shards = [];
      this.droppedWeapons = []; this.bloodDrips = [];
      this.splinters = []; this.puddleRipples = [];

      // Destructible wooden crates with bonus throwable/chrono drops!
      this.crates = (levelDef.crates || []).map((c) => ({ x: c.x - 19, y: c.y - 36, w: 38, h: 36, alive: true, drop: c.drop || null }));

      // Real multi-node Verlet dangling physics power cables!
      this.cables = (levelDef.cables || []).map((cb) => {
        const segs = 10;
        const pts = [];
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const x = RZ.lerp(cb.x1, cb.x2, t);
          const y = RZ.lerp(cb.y1, cb.y2, t) + Math.sin(t * Math.PI) * (cb.sag || 60);
          pts.push({ x, y, ox: x, oy: y, pin: i === 0 || i === segs });
        }
        return { pts, rest: Math.hypot(cb.x2 - cb.x1, cb.y2 - cb.y1) / segs * 1.05, sparkTimer: 0 };
      });

      // Rising atmospheric steam vents
      this.vents = (levelDef.vents || []).map((v) => ({ x: v.x, y: v.y, t: Math.random() * 10 }));

      // Pendulum swinging overhead lamps that react to dashes, gunfire & explosions!
      this.lamps = [];
      if (!levelDef.hub && levelDef.theme !== 'clinic') {
        const lampColor = levelDef.theme === 'storage' ? '#8ce0ff' : levelDef.theme === 'arcade' ? '#ff9de0' : levelDef.theme === 'orchid' ? '#e8b0ff' : '#ffd87e';
        for (const lx of [220, 510, 800, 1080]) {
          this.lamps.push({ x: lx, y: 32, len: 86, angle: RZ.rand(-0.08, 0.08), angVel: 0, color: lampColor });
        }
      }

      const sp = levelDef.spawn || { x: 86, y: 610 };
      this.player = this.makePlayer(sp.x, sp.y);

      if (RZ.audio) {
        RZ.audio.setRain(levelDef.rain || 'none');
        if (levelDef.track) RZ.audio.startTrack(levelDef.track);
      }
      if (this.cb.onLevelLoaded) this.cb.onLevelLoaded(levelDef);
    }

    restartRoom() {
      if (!this.level) return;
      this.loadLevel(this.level, false);
    }

    makeEnemy(def, idx) {
      const isBoss = def.type === 'boss_roux' || def.type === 'boss_mercer';
      const w = def.type === 'shotgun' || def.type === 'shield' ? 24 : isBoss ? 24 : 20;
      const h = isBoss ? 50 : 42;
      const hp = def.type === 'boss_roux' ? 4 : def.type === 'boss_mercer' ? 5 : 1;
      return {
        id: idx + 1, type: def.type,
        x: def.x - w * 0.5, y: def.y - h, w, h, vx: 0, vy: 0,
        dir: def.dir || -1, patrol: def.patrol || [def.x - 90, def.x + 90],
        alive: true, hp, maxHp: hp, isBoss,
        bossName: def.type === 'boss_roux' ? 'ROUX' : def.type === 'boss_mercer' ? 'DR. MERCER' : '',
        bossTitle: def.type === 'boss_roux' ? 'PROJECT CLEANER // SL-09' : def.type === 'boss_mercer' ? 'THE ARCHIVIST // DIRECTOR' : '',
        alerted: isBoss, alertIcon: 0, seed: idx * 2.13 + Math.random(),
        onGround: false, attackCd: isBoss ? 0.9 : 0.4 + Math.random() * 0.5,
        attackTelegraph: 0, aimTimer: 0, aimTarget: null,
        dashTelegraph: 0, dashTarget: null, dashTimer: 0, dashVx: 0, dashVy: 0,
        stunTimer: 0, invuln: 0, bossCycle: 0
      };
    }

    getBlockingRects(includeDoors = true) {
      const list = this.solids.slice();
      if (includeDoors) {
        for (const d of this.doors) if (!d.open && !d.broken) list.push(d);
      }
      return list;
    }

    lineOfSight(x1, y1, x2, y2) {
      const steps = Math.max(16, Math.ceil(RZ.dist(x1, y1, x2, y2) / 8));
      const blockers = this.getBlockingRects(true);
      for (let i = 1; i < steps; i++) {
        const px = x1 + ((x2 - x1) * i) / steps;
        const py = y1 + ((y2 - y1) * i) / steps;
        for (const b of blockers) {
          if (px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h) return false;
        }
      }
      return true;
    }

    alertNearby(x, y, radius) {
      for (const e of this.enemies) {
        if (!e.alive || e.alerted) continue;
        if (RZ.dist(x, y, e.x + e.w * 0.5, e.y + e.h * 0.5) <= radius) {
          e.alerted = true;
          e.alertIcon = 0.75;
          if (RZ.audio) RZ.audio.sfx('alert');
        }
      }
    }

    disturbLamps(x, y, impulse, radius = 220) {
      for (const l of this.lamps) {
        const lx = l.x + Math.sin(l.angle) * l.len;
        const ly = l.y + Math.cos(l.angle) * l.len;
        const d = RZ.dist(x, y, lx, ly);
        if (d < radius) l.angVel += impulse * (1 - d / radius);
      }
      // Whip nearby dangling Verlet power cables & emit crackling sparks!
      for (const cb of this.cables) {
        for (const pt of cb.pts) {
          if (pt.pin) continue;
          const d = RZ.dist(x, y, pt.x, pt.y);
          if (d < radius * 0.9) {
            pt.ox -= impulse * (1 - d / (radius * 0.9)) * 4.5;
            pt.oy -= Math.abs(impulse) * 1.2;
            cb.sparkTimer = 0.25;
          }
        }
      }
    }

    smashCrate(cr, dir) {
      if (!cr.alive) return;
      cr.alive = false;
      const cx = cr.x + cr.w * 0.5, cy = cr.y + cr.h * 0.5;
      this.shake = Math.max(this.shake, 7);
      if (RZ.audio) RZ.audio.sfx('door');
      this.alertNearby(cx, cy, 380);
      for (let i = 0; i < 10; i++) {
        this.splinters.push({
          x: cx, y: cy + RZ.rand(-10, 10),
          vx: dir * RZ.rand(90, 360) + RZ.rand(-90, 90), vy: RZ.rand(-320, -80),
          w: RZ.rand(10, 22), h: RZ.rand(4, 7), angle: Math.random() * Math.PI, vAngle: RZ.rand(-16, 16), settled: false
        });
      }
      this.spawnDust(cx, cy, 10, '#c8a272');
      if (cr.drop === 'chrono') {
        this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 40);
        this.floaters.push({ x: cx, y: cy - 18, text: '+40% SL-09', color: '#2cf3e9', life: 0.9 });
      } else if (cr.drop) {
        this.props.push({ id: 100 + this.props.length, x: cx, y: cr.y + cr.h - 12, w: 16, h: 16, type: cr.drop, taken: false });
        this.floaters.push({ x: cx, y: cy - 18, text: cr.drop.toUpperCase() + '!', color: '#ffbe40', life: 0.85 });
      }
    }

    // ---------- MAIN UPDATE ----------
    update(realDt, input) {
      this.time += realDt;
      this.updateRain(realDt);

      if (this.level && this.level.theme === 'orchid') {
        this.lightningFlash = Math.max(0, this.lightningFlash - realDt * 2.8);
        this.lightningTimer -= realDt;
        if (this.lightningTimer <= 0) {
          this.lightningFlash = 1.0;
          this.lightningTimer = RZ.rand(5.0, 9.5);
          if (RZ.audio) RZ.audio.sfx('thunder');
        }
      }

      if (this.roomNotice) {
        this.roomNotice.timer -= realDt;
        if (this.roomNotice.timer <= 0) this.roomNotice = null;
      }

      this.flash = Math.max(0, this.flash - realDt * 4.5);
      this.shake = Math.max(0, this.shake - realDt * 42);
      this.camZoom = RZ.lerp(this.camZoom, this.camZoomTarget, Math.min(1, realDt * 12));
      this.camZoomTarget = RZ.lerp(this.camZoomTarget, 1.0, Math.min(1, realDt * 6));

      if (this.hitstop > 0) {
        this.hitstop -= realDt;
        return;
      }

      if (this.replay.mode !== 'idle') {
        const snap = this.replay.update(realDt);
        if (snap) this.applySnapshotToVisuals(snap);
        if (RZ.audio) RZ.audio.setSlowmo(false);
        return;
      }

      if (!this.level || this.dead) return;

      // Chronos / Redshift slow-motion + dramatic entry shockwave!
      const wantSlow = !this.level.hub && input.slowmoHeld && this.chrono > 1;
      this.slowmoActive = wantSlow;
      if (this.slowmoActive && !this.prevSlowmo) {
        this.rings.push({ x: this.player.x + 9, y: this.player.y + 20, r: 8, maxR: 130, life: 0.28, color: '#ff2952' });
        this.camZoomTarget = 1.035;
      }
      this.prevSlowmo = this.slowmoActive;

      if (wantSlow) {
        this.chrono = Math.max(0, this.chrono - P.CHRONO_DRAIN * realDt);
        if (this.chrono <= 0) this.slowmoActive = false;
      } else {
        this.chrono = Math.min(P.CHRONO_MAX, this.chrono + P.CHRONO_REGEN * realDt);
      }

      const targetScale = this.slowmoActive ? P.SLOWMO_SCALE : 1.0;
      this.timeScale = RZ.lerp(this.timeScale, targetScale, Math.min(1, realDt * 18));
      const worldDt = realDt * this.timeScale;
      if (RZ.audio) RZ.audio.setSlowmo(this.slowmoActive);

      if (!this.cleared && !this.level.hub) this.runTime += realDt;
      if (this.comboTimer > 0) { this.comboTimer -= realDt; if (this.comboTimer <= 0) this.comboCount = 0; }

      for (const l of this.lasers) {
        const phase = ((this.time + l.offset) % l.period) / l.period;
        l.active = phase < l.onRatio;
        l.warning = !l.active && phase > 0.85;
      }

      // Dynamic camera look-ahead toward mouse & velocity
      const pcx = this.player.x + this.player.w * 0.5;
      const pcy = this.player.y + this.player.h * 0.5;
      const tx = RZ.clamp((input.mouseX - pcx) * 0.045 + this.player.vx * 0.025, -24, 24);
      const ty = RZ.clamp((input.mouseY - pcy) * 0.03, -14, 14);
      this.camOffX = RZ.lerp(this.camOffX, tx, Math.min(1, realDt * 6));
      this.camOffY = RZ.lerp(this.camOffY, ty, Math.min(1, realDt * 6));

      this.updatePlayer(worldDt, realDt, input);
      this.updateEnemies(worldDt);
      this.updateEchoes(worldDt);
      this.updateBullets(worldDt);
      this.updateThrown(worldDt);
      this.updatePhysicsDebris(worldDt);
      this.updateLamps(worldDt);
      this.updateCablesAndVents(worldDt);
      this.updateFX(worldDt);

      if (!this.level.hub && !this.cleared) this.replay.record(worldDt, this);
      this.checkRoomState(input);
    }

    updateRain(realDt) {
      for (let i = 0; i < this.rainDrops.length; i++) {
        const d = this.rainDrops[i];
        d.y += d.speed * realDt * this.timeScale;
        d.x -= d.speed * 0.28 * realDt * this.timeScale;
        if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 180); }
        if (d.x < -30) d.x += W + 60;
      }
      for (const m of this.dustMotes) {
        m.x += m.vx * realDt * this.timeScale;
        m.y += m.vy * realDt * this.timeScale;
        if (m.x < 0) m.x = W; if (m.x > W) m.x = 0;
        if (m.y < 40) m.y = FLOOR - 20; if (m.y > FLOOR) m.y = 60;
      }
    }

    updateLamps(dt) {
      for (const l of this.lamps) {
        // Real pendulum ODE: alpha = -(g/L)*sin(theta) - damping*omega
        const alpha = -14.5 * Math.sin(l.angle) - 1.65 * l.angVel;
        l.angVel += alpha * dt;
        l.angle += l.angVel * dt;
        l.angle = RZ.clamp(l.angle, -0.78, 0.78);
      }
    }

    updateCablesAndVents(dt) {
      // Multi-node Verlet physics constraint solver for overhead power cables!
      for (const cb of this.cables) {
        if (cb.sparkTimer > 0) {
          cb.sparkTimer -= dt;
          if (Math.random() < 0.35) {
            const mp = cb.pts[Math.floor(cb.pts.length * 0.5)];
            this.spawnParticle(mp.x, mp.y, RZ.rand(-120, 120), RZ.rand(-60, 80), 0.16, 2.2, '#2cf3e9', true);
          }
        }
        for (const pt of cb.pts) {
          if (pt.pin) continue;
          const vx = (pt.x - pt.ox) * 0.985;
          const vy = (pt.y - pt.oy) * 0.985;
          pt.ox = pt.x; pt.oy = pt.y;
          pt.x += vx; pt.y += vy + 520 * dt * dt;
        }
        for (let iter = 0; iter < 4; iter++) {
          for (let i = 0; i < cb.pts.length - 1; i++) {
            const a = cb.pts[i], b = cb.pts[i + 1];
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
            const diff = (d - cb.rest) / d;
            if (!a.pin && !b.pin) { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; }
            else if (a.pin && !b.pin) { b.x -= dx * diff; b.y -= dy * diff; }
            else if (!a.pin && b.pin) { a.x += dx * diff; a.y += dy * diff; }
          }
        }
      }
      // Rising steam vent mist puffs
      for (const v of this.vents) {
        v.t += dt;
        if (v.t > 0.18) {
          v.t = 0;
          this.spawnParticle(v.x + RZ.rand(-10, 10), v.y - 4, RZ.rand(-18, 18), RZ.rand(-110, -55), RZ.rand(0.65, 1.15), RZ.rand(7, 13), 'rgba(215,235,255,0.14)', false);
        }
      }
      // Rain puddle splash ripples along wet floor!
      if (this.level && this.level.rain !== 'none' && Math.random() < 0.35) {
        this.puddleRipples.push({ x: RZ.rand(40, W - 40), r: 1, maxR: RZ.rand(9, 18), life: 0.36 });
      }
      for (let i = this.puddleRipples.length - 1; i >= 0; i--) {
        const rp = this.puddleRipples[i];
        rp.life -= dt; rp.r = RZ.lerp(rp.r, rp.maxR, Math.min(1, dt * 8));
        if (rp.life <= 0) this.puddleRipples.splice(i, 1);
      }
      // Bouncing wood crate splinters
      for (const sp of this.splinters) {
        if (sp.settled) continue;
        sp.vy += P.GRAVITY * dt; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.angle += sp.vAngle * dt;
        if (sp.y >= FLOOR - 3) {
          sp.y = FLOOR - 3;
          if (Math.abs(sp.vy) > 90) { sp.vy = -sp.vy * 0.42; sp.vx *= 0.72; sp.vAngle *= 0.6; }
          else { sp.vy = 0; sp.vx *= 0.65; if (Math.abs(sp.vx) < 10) sp.settled = true; }
        }
      }
    }

    // Real 2D physics for tumbling corpses, flying doors, shell casings, glass shards & dropped guns!
    updatePhysicsDebris(dt) {
      const blockers = this.getBlockingRects(false);

      // 1. Tumbling enemy corpses with restitution, spin damping & blood smear trails!
      for (const c of this.corpses) {
        if (c.settled) continue;
        c.vy += P.GRAVITY * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.angle += c.vAngle * dt;

        // Walls
        if (c.x < 42) { c.x = 42; c.vx = Math.abs(c.vx) * 0.42; c.vAngle *= -0.6; }
        if (c.x > W - 42) { c.x = W - 42; c.vx = -Math.abs(c.vx) * 0.42; c.vAngle *= -0.6; }

        // Solid floor & catwalks
        let hitGround = false;
        for (const s of blockers) {
          if (c.x > s.x && c.x < s.x + s.w && c.y + 10 >= s.y && c.y - 10 <= s.y + 18 && c.vy > 0) {
            c.y = s.y - 10;
            if (Math.abs(c.vy) > 130) {
              c.vy = -c.vy * 0.36;
              c.vx *= 0.72;
              c.vAngle *= 0.55;
              this.decalCtx.fillStyle = 'rgba(150,12,36,0.72)';
              this.decalCtx.fillRect(c.x - 14, s.y - 2, 28, 4);
              this.spawnSparks(c.x, s.y - 2, 5, '#b80f32');
            } else {
              c.vy = 0; hitGround = true;
            }
          }
        }
        if (hitGround) {
          c.vx *= Math.pow(0.025, dt);
          c.angle = RZ.lerp(c.angle, Math.round(c.angle / Math.PI) * Math.PI, Math.min(1, dt * 10));
          c.vAngle *= 0.5;
          // Slide blood smear!
          if (Math.abs(c.vx) > 35 && Math.random() < 0.7) {
            this.decalCtx.fillStyle = 'rgba(165,12,38,0.62)';
            this.decalCtx.fillRect(c.x - 8, c.y + 8, 16, 4);
          }
          if (Math.abs(c.vx) < 12) c.settled = true;
        }
      }

      // 2. Heavy flying wooden door slabs (bowl over enemies & shatter glass!)
      for (let i = this.flyingDoors.length - 1; i >= 0; i--) {
        const fd = this.flyingDoors[i];
        fd.vy += P.GRAVITY * 0.65 * dt;
        fd.x += fd.vx * dt;
        fd.y += fd.vy * dt;
        fd.angle += fd.vAngle * dt;
        fd.life -= dt;
        for (const g of this.glass) {
          if (!g.broken && Math.abs(fd.x - g.x) < 28 && fd.y > g.y && fd.y < g.y + g.h) this.shatterGlass(g, Math.sign(fd.vx));
        }
        for (const br of this.barrels) {
          if (br.alive && RZ.dist(fd.x, fd.y, br.x + 14, br.y + 19) < 42) this.explodeBarrel(br);
        }
        for (const e of this.enemies) {
          if (e.alive && Math.abs(fd.x - (e.x + e.w * 0.5)) < 36 && Math.abs(fd.y - (e.y + e.h * 0.5)) < 48) {
            this.styleHits++;
            if (e.isBoss) { e.stunTimer = 1.2; this.damageBoss(e, fd.x, fd.y, 'DOOR SLAM'); }
            else { this.killEnemy(e, Math.sign(fd.vx), -0.35); this.floaters.push({ x: e.x + 10, y: e.y - 20, text: 'DOOR BOWL!', color: '#ffbe40', life: 0.9 }); }
          }
        }
        if (fd.y + 16 > FLOOR) { fd.y = FLOOR - 16; fd.vy = -fd.vy * 0.34; fd.vx *= 0.68; fd.vAngle *= 0.5; }
        if (fd.x < 36 || fd.x > W - 36) { fd.vx = -fd.vx * 0.4; }
        if (fd.life <= 0) this.flyingDoors.splice(i, 1);
      }

      // 3. Ejected brass shell casings bouncing & clattering!
      for (const cs of this.casings) {
        if (cs.settled) continue;
        cs.vy += P.GRAVITY * 0.9 * dt;
        cs.x += cs.vx * dt; cs.y += cs.vy * dt; cs.angle += cs.vAngle * dt;
        if (cs.y >= FLOOR - 2) {
          cs.y = FLOOR - 2;
          if (Math.abs(cs.vy) > 65) { cs.vy = -cs.vy * 0.48; cs.vx *= 0.72; cs.vAngle *= 0.6; }
          else { cs.vy = 0; cs.vx *= 0.7; if (Math.abs(cs.vx) < 8) cs.settled = true; }
        }
        if (cs.x < 32 || cs.x > W - 32) cs.vx = -cs.vx * 0.5;
      }

      // 4. Bouncing reflective glass shards!
      for (const sh of this.shards) {
        if (sh.settled) continue;
        sh.vy += P.GRAVITY * 0.85 * dt;
        sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.angle += sh.vAngle * dt;
        if (sh.y >= FLOOR - 3) {
          sh.y = FLOOR - 3;
          if (Math.abs(sh.vy) > 80) { sh.vy = -sh.vy * 0.42; sh.vx *= 0.7; }
          else { sh.vy = 0; sh.vx *= 0.65; if (Math.abs(sh.vx) < 10) sh.settled = true; }
        }
      }

      // 5. Dropped tumbling enemy weapons!
      for (const dw of this.droppedWeapons) {
        if (dw.settled) continue;
        dw.vy += P.GRAVITY * dt;
        dw.x += dw.vx * dt; dw.y += dw.vy * dt; dw.angle += dw.vAngle * dt;
        if (dw.y >= FLOOR - 4) {
          dw.y = FLOOR - 4;
          if (Math.abs(dw.vy) > 90) { dw.vy = -dw.vy * 0.35; dw.vx *= 0.68; dw.vAngle *= 0.5; }
          else { dw.vy = 0; dw.vx *= 0.6; if (Math.abs(dw.vx) < 10) dw.settled = true; }
        }
        if (dw.x < 34 || dw.x > W - 34) dw.vx = -dw.vx * 0.4;
      }

      // 6. Blood drips descending off upper catwalks
      for (let i = this.bloodDrips.length - 1; i >= 0; i--) {
        const dr = this.bloodDrips[i];
        dr.vy += 680 * dt; dr.y += dr.vy * dt;
        if (dr.y >= FLOOR) {
          this.decalCtx.fillStyle = 'rgba(180,14,40,0.65)';
          this.decalCtx.fillRect(dr.x - 3, FLOOR - 2, 6, 3);
          this.bloodDrips.splice(i, 1);
        }
      }
    }

    // ---------- PLAYER ----------
    updatePlayer(dt, realDt, input) {
      const p = this.player;
      p.rollCd = Math.max(0, p.rollCd - dt);
      p.slashCd = Math.max(0, p.slashCd - dt);
      p.slashTimer = Math.max(0, p.slashTimer - dt);
      p.slashHang = Math.max(0, p.slashHang - dt);
      p.dropTimer = Math.max(0, p.dropTimer - dt);
      p.coyote = Math.max(0, p.coyote - dt);
      p.wallCoyote = Math.max(0, p.wallCoyote - dt);
      p.wasOnGround = p.onGround;

      // Smoothly relax squash-and-stretch back to (1,1)
      p.scaleX = RZ.lerp(p.scaleX, 1, Math.min(1, realDt * 14));
      p.scaleY = RZ.lerp(p.scaleY, 1, Math.min(1, realDt * 14));

      const move = input.moveX;
      if (move !== 0 && p.rolling <= 0) p.facing = move;
      if (p.slashTimer <= 0 && !this.level.hub && move === 0) {
        const cx = p.x + p.w * 0.5;
        if (Math.abs(input.mouseX - cx) > 12) p.facing = input.mouseX > cx ? 1 : -1;
      }

      // Dodge Roll (i-frames)
      if (!this.level.hub && input.rollBuffer > 0 && p.rollCd <= 0 && p.rolling <= 0 && (p.onGround || Math.abs(move) > 0)) {
        input.rollBuffer = 0;
        p.rolling = P.ROLL_TIME; p.rollCd = P.ROLL_COOLDOWN;
        const rdir = move !== 0 ? move : p.facing;
        p.facing = rdir; p.vx = rdir * P.ROLL_SPEED; p.vy = Math.min(p.vy, 60);
        if (RZ.audio) RZ.audio.sfx('roll');
        this.spawnDust(p.x + p.w * 0.5, p.y + p.h, 8, '#ffbe40');
      }

      // Dive-Slam (S/Down in midair!) or drop-through catwalk on ground!
      if (!this.level.hub && input.dropHeld) {
        if (p.onGround && p.rolling <= 0 && move === 0) {
          p.dropTimer = 0.24; p.onGround = false; p.y += 4;
        } else if (!p.onGround && !p.slamming && p.rolling <= 0 && p.slashHang <= 0 && p.vy > -120) {
          p.slamming = true;
          p.vy = P.SLAM_SPEED;
          p.scaleX = 0.72; p.scaleY = 1.32;
        }
      }

      // Katana Dash-Slash / Bullet Deflect
      if (!this.level.hub && input.slashBuffer > 0 && p.slashCd <= 0) {
        input.slashBuffer = 0;
        this.performSlash(input);
      }

      if (!this.level.hub && (input.throwBuffer > 0 || input.wasPressed('KeyE'))) {
        if (input.throwBuffer > 0) input.throwBuffer = 0;
        this.handlePickupOrThrow(input);
      }

      if (p.rolling > 0) {
        p.rolling -= dt;
        p.ghostTimer -= realDt;
        if (p.ghostTimer <= 0) {
          p.ghosts.push({ x: p.x + p.w * 0.5, y: p.y + p.h, alpha: 0.78, color: '#ffbe40' });
          p.ghostTimer = 0.025;
        }
      } else if (p.slashTimer > 0) {
        // Maintain fierce katana dash momentum during slash!
        p.ghostTimer -= realDt;
        if (p.ghostTimer <= 0) {
          p.ghosts.push({ x: p.x + p.w * 0.5, y: p.y + p.h, alpha: 0.85, color: this.slowmoActive ? '#ff2952' : '#2cf3e9' });
          p.ghostTimer = 0.022;
        }
      } else {
        const accel = p.onGround ? P.GROUND_ACCEL : P.AIR_ACCEL;
        const decel = p.onGround ? P.GROUND_DECEL : P.AIR_DECEL;
        if (move !== 0) {
          p.vx += move * accel * dt;
          if (Math.abs(p.vx) > P.RUN_SPEED) p.vx = RZ.lerp(p.vx, move * P.RUN_SPEED, Math.min(1, dt * 10));
        } else {
          if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * decel * dt;
        }
      }

      // Lean body dynamically into horizontal velocity!
      p.lean = RZ.lerp(p.lean, RZ.clamp(p.vx / 360, -1, 1) * 0.16, Math.min(1, realDt * 14));

      // Gravity (suspended briefly during slash hang time!)
      if (p.slashHang <= 0) p.vy += P.GRAVITY * dt;
      else p.vy *= 0.92;

      if (p.onWall !== 0 && p.vy > P.WALL_SLIDE_MAX && move === p.onWall) {
        p.vy = P.WALL_SLIDE_MAX;
        if (Math.random() < 0.45) {
          this.spawnParticle(p.onWall > 0 ? p.x + p.w : p.x, p.y + 18, -p.onWall * 65, -45, 0.22, 2.5, '#2cf3e9');
        }
      }
      if (p.vy > P.MAX_FALL && !p.slamming) p.vy = P.MAX_FALL;

      // Jump / Wall-Jump with squash & stretch!
      if (input.jumpBuffer > 0) {
        if (p.coyote > 0) {
          input.jumpBuffer = 0; p.coyote = 0; p.onGround = false; p.slamming = false;
          p.vy = P.JUMP_VEL; p.scaleX = 0.78; p.scaleY = 1.24;
          if (RZ.audio) RZ.audio.sfx('jump');
          this.spawnDust(p.x + p.w * 0.5, p.y + p.h, 7, '#dceeff');
        } else if (p.wallCoyote > 0) {
          input.jumpBuffer = 0; p.wallCoyote = 0; p.slamming = false;
          p.vx = -p.wallCoyoteDir * P.WALL_JUMP_X; p.vy = P.WALL_JUMP_Y; p.facing = -p.wallCoyoteDir;
          p.scaleX = 0.78; p.scaleY = 1.26;
          if (RZ.audio) RZ.audio.sfx('walljump');
          this.spawnDust(p.x + (p.wallCoyoteDir > 0 ? p.w : 0), p.y + 20, 9, '#2cf3e9');
        }
      }
      if (!input.jumpHeld && p.vy < -220 && p.slashTimer <= 0) p.vy *= 0.88;

      // Footstep wet puddle splash V-droplets while sprinting!
      if (p.onGround && Math.abs(p.vx) > 190) {
        p.stepTimer -= dt;
        if (p.stepTimer <= 0) {
          p.stepTimer = 0.14;
          for (const side of [-1, 1]) {
            this.spawnParticle(p.x + p.w * 0.5, p.y + p.h - 2, side * RZ.rand(35, 85) - p.facing * 20, RZ.rand(-110, -45), 0.28, 2.6, '#8ceeff', true);
          }
        }
      }

      if (this.slowmoActive) {
        p.ghostTimer -= realDt;
        if (p.ghostTimer <= 0) {
          p.ghosts.push({ x: p.x + p.w * 0.5, y: p.y + p.h, alpha: 0.65, color: '#ff2952' });
          p.ghostTimer = 0.04;
        }
      }
      for (let i = p.ghosts.length - 1; i >= 0; i--) {
        p.ghosts[i].alpha -= realDt * 3.8;
        if (p.ghosts[i].alpha <= 0) p.ghosts.splice(i, 1);
      }

      // Move X + physically kick doors & shatter glass!
      p.x += p.vx * dt; p.onWall = 0;
      for (const d of this.doors) {
        if (!d.open && !d.broken && RZ.rectsOverlap(p, d) && (Math.abs(p.vx) > 100 || p.rolling > 0 || p.slashTimer > 0)) {
          this.slamDoor(d, p.facing || 1);
        }
      }
      for (const g of this.glass) {
        if (!g.broken && RZ.rectsOverlap(p, g)) this.shatterGlass(g, p.vx >= 0 ? 1 : -1);
      }
      for (const b of this.getBlockingRects(true)) {
        if (RZ.rectsOverlap(p, b)) {
          if (p.vx > 0) { p.x = b.x - p.w; p.onWall = 1; p.wallCoyote = 0.12; p.wallCoyoteDir = 1; }
          else if (p.vx < 0) { p.x = b.x + b.w; p.onWall = -1; p.wallCoyote = 0.12; p.wallCoyoteDir = -1; }
          p.vx = 0;
        }
      }

      // Move Y
      const prevBottom = p.y + p.h;
      p.y += p.vy * dt; p.onGround = false;
      const blockers = this.getBlockingRects(true);
      for (const b of blockers) {
        if (RZ.rectsOverlap(p, b)) {
          if (p.vy > 0) { p.y = b.y - p.h; p.vy = 0; p.onGround = true; p.coyote = P.COYOTE_TIME; }
          else if (p.vy < 0) { p.y = b.y + b.h; p.vy = 0; }
        }
      }
      if (p.vy >= 0 && p.dropTimer <= 0) {
        for (const o of this.oneWays) {
          if (p.x + p.w > o.x && p.x < o.x + o.w && prevBottom <= o.y + 8 && p.y + p.h >= o.y) {
            p.y = o.y - p.h; p.vy = 0; p.onGround = true; p.coyote = P.COYOTE_TIME;
          }
        }
      }

      // Landing impact squash + dive-slam shockwave!
      if (p.onGround && !p.wasOnGround) {
        if (p.slamming) {
          p.slamming = false;
          p.scaleX = 1.42; p.scaleY = 0.62;
          this.shake = 16;
          this.rings.push({ x: p.x + 9, y: p.y + p.h, r: 10, maxR: 120, life: 0.28, color: '#2cf3e9' });
          this.spawnDust(p.x + 9, p.y + p.h, 16, '#2cf3e9');
          if (RZ.audio) RZ.audio.sfx('door');
          this.disturbLamps(p.x, p.y, 2.2, 260);
          for (const e of this.enemies) {
            if (e.alive && RZ.dist(p.x + 9, p.y + p.h, e.x + e.w * 0.5, e.y + e.h) < 115) {
              e.stunTimer = 1.4;
              e.vy = -340;
              e.vx = Math.sign((e.x - p.x) || 1) * 280;
              this.styleHits++;
              this.floaters.push({ x: e.x + 10, y: e.y - 18, text: 'SLAM!', color: '#2cf3e9', life: 0.7 });
            }
          }
        } else {
          p.scaleX = 1.24; p.scaleY = 0.78;
          this.spawnDust(p.x + p.w * 0.5, p.y + p.h, 5, 'rgba(210,230,255,0.6)');
        }
      }

      if (p.slashTimer > 0) this.checkSlashHits();
      if (!this.level.hub && p.rolling <= 0) {
        for (const l of this.lasers) {
          if (l.active && RZ.rectsOverlap(p, l)) { this.killPlayer('LASER GRID'); return; }
        }
      }
      if (p.y > H + 80) this.killPlayer('FALL');

      // Flowing crimson Verlet scarf
      const ax = p.x + p.w * 0.5 - p.facing * 5;
      const ay = p.y + 10;
      p.scarf[0].x = ax; p.scarf[0].y = ay;
      for (let i = 1; i < p.scarf.length; i++) {
        const cur = p.scarf[i], prev = p.scarf[i - 1];
        cur.x += (-p.facing * 85 - p.vx * 0.2) * dt;
        cur.y += (55 + Math.sin(this.time * 12 + i * 0.8) * 42) * dt;
        const dx = cur.x - prev.x, dy = cur.y - prev.y, d = Math.hypot(dx, dy) || 1;
        cur.x = prev.x + (dx / d) * 6; cur.y = prev.y + (dy / d) * 6;
      }
    }

    performSlash(input) {
      const p = this.player;
      const cx = p.x + p.w * 0.5, cy = p.y + p.h * 0.48;
      let ang = Math.atan2(input.mouseY - cy, input.mouseX - cx);
      if (RZ.dist(cx, cy, input.mouseX, input.mouseY) < 10) ang = p.facing > 0 ? 0 : Math.PI;
      p.facing = Math.cos(ang) >= 0 ? 1 : -1;
      p.slashAngle = ang;
      p.slashTimer = P.SLASH_ACTIVE;
      p.slashHang = 0.11;
      p.slashCd = P.SLASH_COOLDOWN;
      p.slashHitIds.clear();
      p.rolling = 0; p.slamming = false;
      p.scaleX = 1.28; p.scaleY = 0.80;

      // Explosive Katana ZERO dash-slash lunge!
      p.vx = Math.cos(ang) * P.SLASH_LUNGE;
      p.vy = Math.sin(ang) * P.SLASH_LUNGE * 0.65;

      this.disturbLamps(cx, cy, Math.cos(ang) * 2.4, 240);
      this.slashes.push({ x: cx, y: cy, angle: ang, range: P.SLASH_RANGE + 10, life: 0.19, maxLife: 0.19, color: this.slowmoActive ? '#ff2952' : '#2cf3e9' });
      if (RZ.audio) RZ.audio.sfx('slash');
      this.checkSlashHits();
    }

    checkSlashHits() {
      const p = this.player;
      const cx = p.x + p.w * 0.5, cy = p.y + p.h * 0.48, ang = p.slashAngle;

      for (const b of this.bullets) {
        if (b.deflected) continue;
        const d = RZ.dist(cx, cy, b.x, b.y);
        if (d <= P.DEFLECT_RANGE && (Math.abs(RZ.angleDiff(Math.atan2(b.y - cy, b.x - cx), ang)) <= P.SLASH_HALF_ANGLE + 0.4 || d < 36)) {
          this.deflectBullet(b, cx, cy);
        }
      }
      for (const g of this.glass) {
        if (!g.broken && RZ.dist(cx, cy, g.x + g.w * 0.5, RZ.clamp(cy, g.y, g.y + g.h)) <= P.SLASH_RANGE + 6) this.shatterGlass(g, Math.cos(ang) >= 0 ? 1 : -1);
      }
      for (const cr of this.crates) {
        if (cr.alive && RZ.dist(cx, cy, cr.x + cr.w * 0.5, cr.y + cr.h * 0.5) <= P.SLASH_RANGE + 10) this.smashCrate(cr, Math.cos(ang) >= 0 ? 1 : -1);
      }
      for (const d of this.doors) {
        if (!d.open && !d.broken && RZ.dist(cx, cy, d.x + d.w * 0.5, RZ.clamp(cy, d.y, d.y + d.h)) <= P.SLASH_RANGE + 6) this.slamDoor(d, Math.cos(ang) >= 0 ? 1 : -1);
      }
      for (const br of this.barrels) {
        if (br.alive && RZ.dist(cx, cy, br.x + br.w * 0.5, br.y + br.h * 0.5) <= P.SLASH_RANGE + 10) this.explodeBarrel(br);
      }
      for (let i = this.echoes.length - 1; i >= 0; i--) {
        const ec = this.echoes[i];
        if (RZ.dist(cx, cy, ec.x, ec.y - 20) <= P.SLASH_RANGE + 10) {
          this.echoes.splice(i, 1); this.styleHits++; this.hitstop = 0.06; this.shake = 12; this.camZoomTarget = 1.05;
          if (RZ.audio) RZ.audio.sfx('clash');
          this.rings.push({ x: ec.x, y: ec.y - 20, r: 10, maxR: 92, life: 0.25, color: '#ff2952' });
          this.floaters.push({ x: ec.x, y: ec.y - 45, text: 'COUNTER!', color: '#2cf3e9', life: 0.7 });
          const boss = this.enemies.find((e) => e.alive && e.type === 'boss_mercer');
          if (boss) {
            const ba = Math.atan2(boss.y + 20 - (ec.y - 20), boss.x + 12 - ec.x);
            this.bullets.push({ x: ec.x, y: ec.y - 20, vx: Math.cos(ba) * 980, vy: Math.sin(ba) * 980, r: 6, deflected: true, color: '#2cf3e9', owner: -1, life: 2.0 });
          }
        }
      }
      for (const e of this.enemies) {
        if (!e.alive || p.slashHitIds.has(e.id)) continue;
        const ex = e.x + e.w * 0.5, ey = e.y + e.h * 0.5;
        const d = RZ.dist(cx, cy, ex, ey);
        if (d > P.SLASH_RANGE + 18) continue;
        if (Math.abs(RZ.angleDiff(Math.atan2(ey - cy, ex - cx), ang)) > P.SLASH_HALF_ANGLE && d > 38) continue;
        p.slashHitIds.add(e.id);

        const hittingFront = (e.dir > 0 && cx > ex) || (e.dir < 0 && cx < ex);
        if (e.type === 'shield' && e.stunTimer <= 0 && hittingFront) {
          this.hitstop = 0.05; this.shake = 8;
          p.vx = -Math.sign(ex - cx) * 320; e.vx = Math.sign(ex - cx) * 160;
          if (RZ.audio) RZ.audio.sfx('clash');
          this.spawnSparks(ex - e.dir * 12, ey, 16, '#6ec9ff');
          this.floaters.push({ x: ex, y: e.y - 16, text: 'BLOCKED — ROLL BEHIND', color: '#6ec9ff', life: 0.9 });
          continue;
        }
        if ((e.attackTelegraph > 0 || e.dashTimer > 0) && !e.stunTimer) {
          this.hitstop = 0.095; this.shake = 16; this.camZoomTarget = 1.06; this.flash = 0.34; this.flashColor = '#ffbe40';
          this.styleHits++;
          p.vx = -Math.sign(ex - cx) * 260; e.vx = Math.sign(ex - cx) * 300;
          e.attackTelegraph = 0; e.dashTimer = 0; e.stunTimer = e.isBoss ? 1.15 : 1.5;
          if (RZ.audio) RZ.audio.sfx('clash');
          this.rings.push({ x: (cx + ex) * 0.5, y: ey, r: 8, maxR: 84, life: 0.24, color: '#ffbe40' });
          this.spawnSparks((cx + ex) * 0.5, ey, 24, '#ffbe40');
          this.floaters.push({ x: ex, y: e.y - 20, text: 'PARRY!', color: '#ffbe40', life: 0.85 });
          if (e.isBoss) this.damageBoss(e, cx, cy, 'PARRY BREAK');
          continue;
        }
        if (e.isBoss) this.damageBoss(e, cx, cy, 'STRIKE');
        else this.killEnemy(e, Math.cos(ang), Math.sin(ang));
      }
    }

    deflectBullet(b, cx, cy) {
      b.deflected = true; b.color = '#2cf3e9'; b.owner = -1;
      this.deflects++;
      this.hitstop = 0.07; this.shake = 14; this.camZoomTarget = 1.055; this.flash = 0.26; this.flashColor = '#2cf3e9';
      this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 18);
      const speed = Math.max(960, Math.hypot(b.vx, b.vy) * 1.48);
      let ang = Math.atan2(-b.vy, -b.vx), best = null, bestDist = 200;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const ed = RZ.dist(b.x, b.y, e.x + e.w * 0.5, e.y + e.h * 0.5);
        if (ed < 720 && Math.abs(RZ.angleDiff(Math.atan2(e.y + 20 - b.y, e.x + e.w * 0.5 - b.x), ang)) < 1.0 && (ed < bestDist || !best)) {
          best = e; bestDist = ed;
        }
      }
      if (best) ang = Math.atan2(best.y + best.h * 0.45 - b.y, best.x + best.w * 0.5 - b.x);
      b.vx = Math.cos(ang) * speed; b.vy = Math.sin(ang) * speed;
      if (RZ.audio) RZ.audio.sfx('deflect');
      this.rings.push({ x: b.x, y: b.y, r: 6, maxR: 72, life: 0.24, color: '#2cf3e9' });
      this.spawnSparks(b.x, b.y, 20, '#ffffff');
      this.slashLines.push({ x: b.x, y: b.y, ang, life: 0.14, color: '#2cf3e9' });
      this.floaters.push({ x: cx, y: cy - 32, text: 'DEFLECT!', color: '#2cf3e9', life: 0.65 });
    }

    handlePickupOrThrow(input) {
      const p = this.player, cx = p.x + p.w * 0.5, cy = p.y + p.h * 0.45;
      if (p.heldItem) {
        const ang = Math.atan2(input.mouseY - cy, input.mouseX - cx);
        this.thrown.push({ x: cx, y: cy, vx: Math.cos(ang) * 880, vy: Math.sin(ang) * 880 - 45, type: p.heldItem, rot: 0, life: 3.0 });
        p.heldItem = null;
        if (RZ.audio) RZ.audio.sfx('throw');
        return;
      }
      for (const pr of this.props) {
        if (!pr.taken && RZ.dist(cx, cy, pr.x, pr.y) < 62) {
          pr.taken = true; p.heldItem = pr.type;
          if (RZ.audio) RZ.audio.sfx('pickup');
          this.floaters.push({ x: cx, y: cy - 34, text: pr.type.toUpperCase(), color: '#ffbe40', life: 0.65 });
          return;
        }
      }
    }

    // Launch a real flying wooden door slab across the room!
    slamDoor(d, dir) {
      d.open = true; d.broken = true; d.openDir = dir;
      this.shake = 12; this.hitstop = 0.048;
      if (RZ.audio) RZ.audio.sfx('door');
      this.disturbLamps(d.x, d.y + 40, dir * 2.5, 240);
      this.flyingDoors.push({
        x: d.x + d.w * 0.5, y: d.y + d.h * 0.5, w: d.w, h: d.h,
        vx: dir * 640, vy: -140, angle: 0, vAngle: dir * 13, life: 1.8
      });
      this.spawnSparks(d.x + d.w * 0.5, d.y + d.h * 0.5, 16, '#d9a46c');
      this.alertNearby(d.x, d.y + 40, 440);
    }

    // Rain tumbling reflective glass shards with floor bounce!
    shatterGlass(g, dir) {
      g.broken = true;
      this.shake = 7;
      if (RZ.audio) RZ.audio.sfx('glass');
      this.alertNearby(g.x, g.y + g.h * 0.5, 500);
      for (let i = 0; i < 22; i++) {
        this.shards.push({
          x: g.x + 5, y: g.y + Math.random() * g.h,
          vx: dir * RZ.rand(90, 380), vy: RZ.rand(-220, 60),
          angle: Math.random() * Math.PI * 2, vAngle: RZ.rand(-16, 16),
          size: RZ.rand(5, 12), settled: false
        });
      }
    }

    explodeBarrel(br) {
      if (!br.alive) return;
      br.alive = false;
      const bx = br.x + br.w * 0.5, by = br.y + br.h * 0.5;
      this.shake = 26; this.hitstop = 0.07; this.camZoomTarget = 1.07; this.flash = 0.42; this.flashColor = '#ff9842';
      if (RZ.audio) RZ.audio.sfx('explosion');
      this.alertNearby(bx, by, 780);
      this.disturbLamps(bx, by, 5.2, 420);

      const sg = this.decalCtx.createRadialGradient(bx, by + 16, 4, bx, by + 16, 92);
      sg.addColorStop(0, 'rgba(12,8,10,0.85)'); sg.addColorStop(1, 'rgba(12,8,10,0)');
      this.decalCtx.fillStyle = sg; this.decalCtx.fillRect(bx - 96, by - 76, 192, 168);

      this.rings.push({ x: bx, y: by, r: 14, maxR: 185, life: 0.4, color: '#ff8030' });
      for (let i = 0; i < 48; i++) {
        const a = Math.random() * Math.PI * 2, spd = RZ.rand(120, 640);
        this.spawnParticle(bx, by, Math.cos(a) * spd, Math.sin(a) * spd - 90, RZ.rand(0.4, 0.95), RZ.rand(3, 8), i % 3 === 0 ? '#ff6420' : i % 3 === 1 ? '#ffcf48' : '#3a3438', i % 3 !== 2);
      }
      // Rising billowing pixel smoke column + bouncing white-hot embers!
      for (let i = 0; i < 16; i++) {
        this.spawnParticle(bx + RZ.rand(-22, 22), by + RZ.rand(-10, 10), RZ.rand(-45, 45), RZ.rand(-200, -70), RZ.rand(0.9, 1.5), RZ.rand(10, 22), 'rgba(38,32,40,0.65)', false);
      }
      for (const other of this.barrels) if (other.alive && RZ.dist(bx, by, other.x + 14, other.y + 19) < 165) this.explodeBarrel(other);
      for (const g of this.glass) if (!g.broken && RZ.dist(bx, by, g.x, g.y + g.h * 0.5) < 190) this.shatterGlass(g, g.x > bx ? 1 : -1);
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (RZ.dist(bx, by, e.x + e.w * 0.5, e.y + e.h * 0.5) < 168) {
          this.styleHits++;
          if (e.isBoss) this.damageBoss(e, bx, by, 'BLAST');
          else this.killEnemy(e, (e.x - bx) >= 0 ? 1 : -1, -0.8);
        }
      }
    }

    killEnemy(e, dx, dy) {
      e.alive = false;
      const ex = e.x + e.w * 0.5, ey = e.y + e.h * 0.5;
      this.comboCount++; this.comboTimer = 2.6;
      this.hitstop = 0.058; this.shake = Math.max(this.shake, 13); this.camZoomTarget = Math.max(this.camZoomTarget, 1.045);
      this.flash = Math.max(this.flash, 0.16); this.flashColor = '#ff2952';
      this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 20);
      if (RZ.audio) RZ.audio.sfx('kill');
      this.alertNearby(ex, ey, 340);
      this.disturbLamps(ex, ey, dx * 2.2, 220);

      // Iconic Katana ZERO razor screen-cleave line along exact slash angle!
      this.slashLines.push({ x: ex, y: ey, ang: Math.atan2(dy || 0, dx || 1), life: 0.16, color: '#ffffff' });

      // Launch real tumbling corpse ragdoll!
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len, ny = dy / len;
      this.corpses.push({
        x: ex, y: ey,
        vx: nx * RZ.rand(360, 560), vy: ny * 260 - RZ.rand(180, 320),
        angle: Math.atan2(ny, nx), vAngle: (nx >= 0 ? 1 : -1) * RZ.rand(8, 16),
        type: e.type, settled: false
      });

      // Drop tumbling enemy weapon!
      if (e.type !== 'grunt') {
        this.droppedWeapons.push({
          x: ex, y: ey - 6, vx: -nx * RZ.rand(80, 190), vy: RZ.rand(-280, -140),
          angle: 0, vAngle: RZ.rand(-15, 15), type: e.type, settled: false
        });
      }

      // Combo popup!
      if (this.comboCount >= 2) {
        this.floaters.push({ x: ex, y: ey - 42, text: `CHAIN x${this.comboCount}!`, color: '#ffbe40', life: 0.9 });
      }

      this.stampBlood(ex, ey, nx, ny, 30);
      // Spawn occasional blood drips off nearby upper catwalks!
      if (ey < FLOOR - 80) {
        for (let i = 0; i < 3; i++) {
          this.bloodDrips.push({ x: ex + RZ.rand(-24, 24), y: ey + 18, vy: RZ.rand(20, 90) });
        }
      }
      this.rings.push({ x: ex, y: ey, r: 8, maxR: 60, life: 0.22, color: '#ff2952' });
      for (let i = 0; i < 26; i++) {
        const a = Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.1;
        const spd = RZ.rand(180, 620);
        this.spawnParticle(ex, ey, Math.cos(a) * spd, Math.sin(a) * spd - 60, RZ.rand(0.28, 0.72), RZ.rand(2.4, 5.2), i % 3 === 0 ? '#ff335a' : '#8f0a26', true);
      }
    }

    damageBoss(e, sx, sy, label) {
      if (e.invuln > 0) return;
      e.hp -= 1; e.invuln = 0.75; e.stunTimer = 0.65;
      const dir = Math.sign((e.x + e.w * 0.5) - sx || 1);
      e.vx = dir * 360; e.vy = -240;
      this.hitstop = 0.095; this.shake = 20; this.camZoomTarget = 1.06; this.flash = 0.35; this.flashColor = '#ff2952';
      this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 28);
      this.slashLines.push({ x: e.x + 12, y: e.y + 24, ang: dir > 0 ? -0.22 : 0.22, life: 0.2, color: '#ff2952' });
      this.stampBlood(e.x + 12, e.y + 24, dir, -0.3, 36);
      this.floaters.push({ x: e.x + 12, y: e.y - 22, text: `${label}! (${e.hp}/${e.maxHp})`, color: '#ffbe40', life: 0.95 });
      if (RZ.audio) RZ.audio.sfx('kill');
      if (e.hp <= 0) {
        e.alive = false; this.hitstop = 0.22; this.shake = 28; this.camZoomTarget = 1.09; this.flash = 0.75; this.flashColor = '#ffffff';
        this.rings.push({ x: e.x + 12, y: e.y + 24, r: 10, maxR: 240, life: 0.55, color: '#ff2952' });
        this.corpses.push({ x: e.x + 12, y: e.y + 24, vx: dir * 480, vy: -320, angle: 0, vAngle: dir * 12, type: e.type, settled: false });
      }
    }

    stampBlood(x, y, dx, dy, count) {
      const ctx = this.decalCtx;
      const baseAng = Math.atan2(dy || 0.2, dx || 1);
      for (let i = 0; i < count; i++) {
        const a = baseAng + (Math.random() - 0.5) * 1.1;
        const dist = RZ.rand(10, 140);
        const bx = x + Math.cos(a) * dist;
        const by = RZ.clamp(y + Math.sin(a) * dist + RZ.rand(-8, 42), 34, 668);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(215,18,52,0.84)' : 'rgba(135,8,34,0.72)';
        const r = RZ.rand(2, 6.5);
        ctx.beginPath(); ctx.ellipse(bx, by, r * 1.6, r * 0.85, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(155,10,36,0.78)';
      ctx.fillRect(x - RZ.rand(18, 34), FLOOR - 2, RZ.rand(36, 72), 5);
    }

    killPlayer(reason) {
      if (this.dead || this.cleared) return;
      this.dead = true; this.deaths++; this.slowmoActive = false;
      this.shake = 22; this.flash = 0.5; this.flashColor = '#ff2952';
      if (RZ.audio) RZ.audio.sfx('death');
      this.stampBlood(this.player.x + 9, this.player.y + 20, -this.player.facing, -0.3, 28);
      this.replay.startRewind(() => this.restartRoom(), reason === 'LASER GRID' ? 'SL-09 // VAPORIZED.' : undefined);
    }

    // ---------- ENEMY & BOSS AI ----------
    updateEnemies(dt) {
      const p = this.player, px = p.x + p.w * 0.5, py = p.y + p.h * 0.5;
      const blockers = this.getBlockingRects(true);

      for (const e of this.enemies) {
        if (!e.alive) continue;
        e.alertIcon = Math.max(0, e.alertIcon - dt);
        e.invuln = Math.max(0, e.invuln - dt);
        e.attackCd = Math.max(0, e.attackCd - dt);
        const ex = e.x + e.w * 0.5, ey = e.y + e.h * 0.45;
        const dPlayer = RZ.dist(ex, ey, px, py);

        if (e.stunTimer > 0) {
          e.stunTimer -= dt; e.vx *= Math.pow(0.08, dt);
          this.stepEnemyPhysics(e, dt, blockers); continue;
        }
        if (e.type === 'boss_roux') { this.updateRouxBoss(e, dt, px, py, blockers); continue; }
        if (e.type === 'boss_mercer') { this.updateMercerBoss(e, dt, px, py, blockers); continue; }

        if (!e.alerted && dPlayer < (e.type === 'sniper' ? 980 : 520)) {
          const facingPlayer = (e.dir > 0 && px > ex) || (e.dir < 0 && px < ex) || dPlayer < 130;
          if (facingPlayer && this.lineOfSight(ex, ey, px, py)) { e.alerted = true; e.alertIcon = 0.8; if (RZ.audio) RZ.audio.sfx('alert'); }
        }
        if (!e.alerted) {
          e.vx = e.dir * 58;
          if (ex <= e.patrol[0]) e.dir = 1;
          if (ex >= e.patrol[1]) e.dir = -1;
          this.stepEnemyPhysics(e, dt, blockers); continue;
        }
        e.dir = px >= ex ? 1 : -1;
        if (e.type === 'gunner' || e.type === 'shotgun' || e.type === 'sniper') {
          e.vx *= 0.82;
          if (e.aimTimer > 0) {
            e.aimTimer -= dt; e.aimTarget = { x: px, y: py };
            if (e.aimTimer <= 0) {
              this.fireEnemyWeapon(e, px, py); e.aimTarget = null;
              e.attackCd = e.type === 'sniper' ? 1.75 : e.type === 'shotgun' ? 1.45 : 1.05;
            }
          } else if (e.attackCd <= 0 && this.lineOfSight(ex, ey, px, py)) {
            e.aimTimer = e.type === 'sniper' ? 0.88 : e.type === 'shotgun' ? 0.72 : 0.56;
            e.aimTarget = { x: px, y: py };
          }
        } else if (e.type === 'assassin') {
          if (e.dashTimer > 0) {
            e.dashTimer -= dt; e.vx = e.dashVx; e.vy = e.dashVy;
            if (RZ.rectsOverlap(e, p) && p.rolling <= 0) this.killPlayer('BLADE');
          } else if (e.dashTelegraph > 0) {
            e.dashTelegraph -= dt; e.vx = 0;
            if (e.dashTelegraph <= 0) {
              const a = Math.atan2(e.dashTarget.y - ey, e.dashTarget.x - ex);
              e.dashVx = Math.cos(a) * 760; e.dashVy = Math.sin(a) * 320;
              e.dashTimer = 0.22; e.attackTelegraph = 0.22; e.attackCd = 1.6;
              if (RZ.audio) RZ.audio.sfx('slash');
            }
          } else if (e.attackCd <= 0 && dPlayer < 360 && this.lineOfSight(ex, ey, px, py)) {
            e.dashTelegraph = 0.42; e.dashTarget = { x: px, y: py };
          } else e.vx = e.dir * (dPlayer > 170 ? 155 : 60);
        } else {
          if (e.attackTelegraph > 0) {
            e.attackTelegraph -= dt; e.vx = e.dir * 85;
            if (e.attackTelegraph <= 0) { if (dPlayer < 58 && p.rolling <= 0) this.killPlayer('MELEE'); e.attackCd = 0.9; }
          } else if (dPlayer < 54 && e.attackCd <= 0) e.attackTelegraph = 0.28;
          else e.vx = dPlayer > 44 ? e.dir * (e.type === 'shield' ? 92 : 168) : 0;
        }
        this.stepEnemyPhysics(e, dt, blockers);
      }
    }

    updateRouxBoss(e, dt, px, py, blockers) {
      const ex = e.x + e.w * 0.5, ey = e.y + e.h * 0.45; e.dir = px >= ex ? 1 : -1;
      if (e.dashTimer > 0) { e.dashTimer -= dt; e.vx = e.dashVx; e.vy = e.dashVy; if (RZ.rectsOverlap(e, this.player) && this.player.rolling <= 0) this.killPlayer('ROUX'); this.stepEnemyPhysics(e, dt, blockers); return; }
      if (e.dashTelegraph > 0) { e.dashTelegraph -= dt; e.vx = 0; if (e.dashTelegraph <= 0) { const a = Math.atan2(e.dashTarget.y - ey, e.dashTarget.x - ex); e.dashVx = Math.cos(a) * 860; e.dashVy = Math.sin(a) * 280; e.dashTimer = 0.26; e.attackTelegraph = 0.26; if (RZ.audio) RZ.audio.sfx('slash'); } this.stepEnemyPhysics(e, dt, blockers); return; }
      e.vx = RZ.lerp(e.vx, e.dir * 120, Math.min(1, dt * 6));
      if (e.attackCd <= 0) {
        e.bossCycle = (e.bossCycle + 1) % 3;
        if (e.bossCycle !== 0) { e.dashTelegraph = 0.46; e.dashTarget = { x: px, y: py }; e.attackCd = 1.65; }
        else {
          const base = Math.atan2(py - ey, px - ex);
          for (const off of [-0.18, 0, 0.18]) this.bullets.push({ x: ex, y: ey, vx: Math.cos(base + off) * 560, vy: Math.sin(base + off) * 560, r: 6, deflected: false, color: '#ff5b7c', owner: e.id, life: 2.8 });
          if (RZ.audio) RZ.audio.sfx('throw'); e.vy = -420; e.attackCd = 1.5;
        }
      }
      this.stepEnemyPhysics(e, dt, blockers);
    }

    updateMercerBoss(e, dt, px, py, blockers) {
      const ex = e.x + e.w * 0.5, ey = e.y + e.h * 0.45; e.dir = px >= ex ? 1 : -1;
      if (e.dashTimer > 0) { e.dashTimer -= dt; e.vx = e.dashVx; e.vy = e.dashVy; if (RZ.rectsOverlap(e, this.player) && this.player.rolling <= 0) this.killPlayer('MERCER'); this.stepEnemyPhysics(e, dt, blockers); return; }
      if (e.dashTelegraph > 0) { e.dashTelegraph -= dt; e.vx = 0; if (e.dashTelegraph <= 0) { const a = Math.atan2(e.dashTarget.y - ey, e.dashTarget.x - ex); e.dashVx = Math.cos(a) * 900; e.dashVy = Math.sin(a) * 320; e.dashTimer = 0.25; e.attackTelegraph = 0.25; if (RZ.audio) RZ.audio.sfx('slash'); } this.stepEnemyPhysics(e, dt, blockers); return; }
      e.vx = RZ.lerp(e.vx, e.dir * 85, Math.min(1, dt * 4));
      if (e.attackCd <= 0) {
        e.bossCycle = (e.bossCycle + 1) % 3;
        if (e.bossCycle === 0) {
          for (const side of [-1, 1]) this.echoes.push({ x: RZ.clamp(px + side * 190, 90, W - 90), y: FLOOR, timer: 1.0, fired: false, dir: px > px + side * 190 ? 1 : -1 });
          this.floaters.push({ x: ex, y: e.y - 24, text: 'ECHOES!', color: '#ff2952', life: 0.8 }); e.attackCd = 1.9;
        } else if (e.bossCycle === 1) {
          const base = Math.atan2(py - ey, px - ex);
          for (const off of [-0.24, -0.08, 0.08, 0.24]) this.bullets.push({ x: ex, y: ey, vx: Math.cos(base + off) * 590, vy: Math.sin(base + off) * 590, r: 6, deflected: false, color: '#ffbe40', owner: e.id, life: 2.8 });
          if (RZ.audio) RZ.audio.sfx('gun'); e.attackCd = 1.55;
        } else { e.dashTelegraph = 0.44; e.dashTarget = { x: px, y: py }; e.attackCd = 1.5; }
      }
      this.stepEnemyPhysics(e, dt, blockers);
    }

    updateEchoes(dt) {
      const px = this.player.x + 9, py = this.player.y + 21;
      for (let i = this.echoes.length - 1; i >= 0; i--) {
        const ec = this.echoes[i]; ec.timer -= dt;
        if (ec.timer <= 0 && !ec.fired) {
          ec.fired = true;
          const a = Math.atan2(py - (ec.y - 24), px - ec.x);
          this.bullets.push({ x: ec.x, y: ec.y - 24, vx: Math.cos(a) * 680, vy: Math.sin(a) * 680, r: 5, deflected: false, color: '#ff2952', owner: -99, life: 2.4 });
          if (RZ.audio) RZ.audio.sfx('gun');
          this.echoes.splice(i, 1);
        }
      }
    }

    fireEnemyWeapon(e, px, py) {
      const ex = e.x + e.w * 0.5 + e.dir * 14, ey = e.y + 18;
      const base = Math.atan2(py - ey, px - ex);
      // Eject spinning brass shell casing!
      this.casings.push({
        x: ex - e.dir * 8, y: ey,
        vx: -e.dir * RZ.rand(70, 150), vy: RZ.rand(-210, -110),
        angle: Math.random() * Math.PI, vAngle: RZ.rand(-18, 18),
        color: e.type === 'shotgun' ? '#e83c3c' : '#ffcf5c',
        settled: false
      });
      if (e.type === 'shotgun') {
        if (RZ.audio) RZ.audio.sfx('shotgun');
        for (const off of [-0.18, -0.09, 0, 0.09, 0.18]) this.bullets.push({ x: ex, y: ey, vx: Math.cos(base + off) * 560, vy: Math.sin(base + off) * 560, r: 4.5, deflected: false, color: '#ff9642', owner: e.id, life: 1.5 });
      } else if (e.type === 'sniper') {
        if (RZ.audio) RZ.audio.sfx('sniper');
        this.bullets.push({ x: ex, y: ey, vx: Math.cos(base) * 1020, vy: Math.sin(base) * 1020, r: 5.5, deflected: false, color: '#ff2952', owner: e.id, life: 2.2 });
      } else {
        if (RZ.audio) RZ.audio.sfx('gun');
        this.bullets.push({ x: ex, y: ey, vx: Math.cos(base) * 660, vy: Math.sin(base) * 660, r: 4.5, deflected: false, color: '#ffbe40', owner: e.id, life: 2.4 });
      }
      e.vx = -e.dir * 65; // crisp recoil kick!
      this.shake = Math.max(this.shake, e.type === 'shotgun' ? 6 : 2.5);
      this.spawnSparks(ex, ey, 8, '#ffe08a');
      this.alertNearby(ex, ey, 500);
    }

    stepEnemyPhysics(e, dt, blockers) {
      e.vy += P.GRAVITY * dt;
      if (e.vy > P.MAX_FALL) e.vy = P.MAX_FALL;
      e.x += e.vx * dt;
      for (const b of blockers) {
        if (RZ.rectsOverlap(e, b)) {
          if (e.vx > 0) e.x = b.x - e.w; else if (e.vx < 0) e.x = b.x + b.w;
          e.vx = 0; if (!e.alerted) e.dir *= -1;
        }
      }
      const prevBottom = e.y + e.h;
      e.y += e.vy * dt; e.onGround = false;
      for (const b of blockers) {
        if (RZ.rectsOverlap(e, b)) { if (e.vy > 0) { e.y = b.y - e.h; e.vy = 0; e.onGround = true; } else if (e.vy < 0) { e.y = b.y + b.h; e.vy = 0; } }
      }
      if (e.vy >= 0) {
        for (const o of this.oneWays) if (e.x + e.w > o.x && e.x < o.x + o.w && prevBottom <= o.y + 8 && e.y + e.h >= o.y) { e.y = o.y - e.h; e.vy = 0; e.onGround = true; }
      }
    }

    updateBullets(dt) {
      const blockers = this.getBlockingRects(true), p = this.player;
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        this.disturbLamps(b.x, b.y, Math.sign(b.vx) * 0.45, 70);
        if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 0 || b.y > H) { this.bullets.splice(i, 1); continue; }
        for (const g of this.glass) if (!g.broken && b.x > g.x && b.x < g.x + g.w && b.y > g.y && b.y < g.y + g.h) this.shatterGlass(g, b.vx >= 0 ? 1 : -1);
        let removed = false;
        for (const br of this.barrels) if (br.alive && b.x > br.x && b.x < br.x + br.w && b.y > br.y && b.y < br.y + br.h) { this.explodeBarrel(br); this.bullets.splice(i, 1); removed = true; break; }
        if (removed) continue;
        for (const w of blockers) if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) { this.spawnSparks(b.x, b.y, 7, b.color); this.bullets.splice(i, 1); removed = true; break; }
        if (removed) continue;
        if (b.deflected) {
          for (const e of this.enemies) if (e.alive && b.x > e.x - 6 && b.x < e.x + e.w + 6 && b.y > e.y - 6 && b.y < e.y + e.h + 6) {
            if (e.isBoss) this.damageBoss(e, b.x, b.y, 'DEFLECT'); else this.killEnemy(e, Math.sign(b.vx), Math.sign(b.vy) * 0.25);
            this.bullets.splice(i, 1); break;
          }
        } else if (p.rolling <= 0 && b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y < p.y + p.h) {
          this.bullets.splice(i, 1); this.killPlayer('BULLET'); return;
        }
      }
    }

    updateThrown(dt) {
      const blockers = this.getBlockingRects(true);
      for (let i = this.thrown.length - 1; i >= 0; i--) {
        const th = this.thrown[i]; th.vy += 420 * dt; th.x += th.vx * dt; th.y += th.vy * dt; th.rot += 16 * dt; th.life -= dt;
        let gone = false;
        for (const br of this.barrels) if (br.alive && th.x > br.x && th.x < br.x + br.w && th.y > br.y && th.y < br.y + br.h) { this.explodeBarrel(br); gone = true; break; }
        if (!gone) for (const g of this.glass) if (!g.broken && th.x > g.x && th.x < g.x + g.w && th.y > g.y && th.y < g.y + g.h) this.shatterGlass(g, th.vx >= 0 ? 1 : -1);
        if (!gone) for (const e of this.enemies) if (e.alive && th.x > e.x - 6 && th.x < e.x + e.w + 6 && th.y > e.y - 6 && th.y < e.y + e.h + 6) {
          this.styleHits++;
          if (e.isBoss) this.damageBoss(e, th.x, th.y, 'IMPACT');
          else { this.killEnemy(e, Math.sign(th.vx), -0.35); this.floaters.push({ x: e.x + 10, y: e.y - 16, text: 'THROW KO!', color: '#ffbe40', life: 0.75 }); }
          if (RZ.audio) RZ.audio.sfx('glass'); gone = true; break;
        }
        if (!gone) for (const b of blockers) if (th.x > b.x && th.x < b.x + b.w && th.y > b.y && th.y < b.y + b.h) {
          this.spawnSparks(th.x, th.y, 12, '#ffbe40'); if (RZ.audio) RZ.audio.sfx(th.type === 'bottle' || th.type === 'vial' ? 'glass' : 'clash'); gone = true; break;
        }
        if (gone || th.life <= 0) this.thrown.splice(i, 1);
      }
    }

    updateFX(dt) {
      for (let i = this.slashes.length - 1; i >= 0; i--) { this.slashes[i].life -= dt; if (this.slashes[i].life <= 0) this.slashes.splice(i, 1); }
      for (let i = this.slashLines.length - 1; i >= 0; i--) { this.slashLines[i].life -= dt; if (this.slashLines[i].life <= 0) this.slashLines.splice(i, 1); }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i]; pt.vy += 420 * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i]; r.life -= dt; r.r = RZ.lerp(r.r, r.maxR, Math.min(1, dt * 16));
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const fl = this.floaters[i]; fl.y -= 38 * dt; fl.life -= dt;
        if (fl.life <= 0) this.floaters.splice(i, 1);
      }
    }

    spawnParticle(x, y, vx, vy, life, size, color, streak = false) {
      this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color, streak });
    }
    spawnSparks(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, spd = RZ.rand(120, 480);
        this.spawnParticle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, RZ.rand(0.14, 0.36), RZ.rand(1.8, 3.2), color, true);
      }
    }
    spawnDust(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        this.spawnParticle(x + RZ.rand(-10, 10), y - 2, RZ.rand(-95, 95), RZ.rand(-110, -25), 0.28, RZ.rand(2.5, 5), color, false);
      }
    }

    getNearestInteractable() {
      if (!this.level || !this.level.hub || !this.level.interactables) return null;
      const cx = this.player.x + this.player.w * 0.5;
      for (const it of this.level.interactables) if (Math.abs(cx - (it.x + it.w * 0.5)) < 78) return it;
      return null;
    }

    checkRoomState(input) {
      if (this.level.hub) {
        const near = this.getNearestInteractable();
        if (near && (input.wasPressed('KeyE') || input.wasPressed('Enter')) && this.cb.onHubInteract) this.cb.onHubInteract(near);
        return;
      }
      if (this.enemies.filter((e) => e.alive).length === 0 && !this.cleared) {
        const ez = this.level.exitZone;
        if (!ez || RZ.rectsOverlap(this.player, ez) || this.level.bossRoom) {
          this.cleared = true; this.slowmoActive = false;
          if (RZ.audio) RZ.audio.sfx('clear');
          if (this.cb.onRoomCleared) this.cb.onRoomCleared({ level: this.level, time: this.runTime, deaths: this.deaths, deflects: this.deflects, style: this.styleHits });
        }
      }
    }

    applySnapshotToVisuals(snap) {
      this._snap = snap;
      if (snap.doors) snap.doors.forEach((d, i) => { if (this.doors[i]) { this.doors[i].open = d.open; this.doors[i].broken = d.broken; } });
      if (snap.barrels) snap.barrels.forEach((b, i) => { if (this.barrels[i]) this.barrels[i].alive = b.alive; });
      if (snap.glass) snap.glass.forEach((g, i) => { if (this.glass[i]) this.glass[i].broken = g.broken; });
    }

    computeRank() {
      let score = 100 - this.deaths * 20 - Math.max(0, this.runTime - 18) * 1.4 + this.deflects * 8 + this.styleHits * 6;
      if (this.deaths === 0 && score >= 95) return 'S+';
      if (score >= 82) return 'S'; if (score >= 64) return 'A'; if (score >= 46) return 'B'; return 'C';
    }

    // ---------- RENDER ----------
    render(input) {
      const ctx = this.ctx;
      if (!this.level) return;
      const pal = RZ.PALETTES[this.level.palette || 'transit'];
      const lightMode = !!pal.lightMode;
      const isReplay = this.replay.mode !== 'idle';
      const snap = isReplay ? this._snap : null;

      ctx.save();
      // Paint solid abyss bleed fill so camera pan/shake never exposes white canvas edges!
      ctx.fillStyle = lightMode ? '#dcd6d2' : '#050814';
      ctx.fillRect(0, 0, W, H);
      // Dynamic zoom punch & clamped camera look-ahead!
      const effZoom = Math.max(1.045, this.camZoom);
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(effZoom, effZoom);
      ctx.translate(-W * 0.5 - RZ.clamp(this.camOffX * 0.65, -20, 20), -H * 0.5 - RZ.clamp(this.camOffY * 0.65, -12, 12));
      if (this.shake > 0.2) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      else if (isReplay) ctx.translate((Math.random() - 0.5) * (this.replay.mode === 'rewind' ? 8 : 1.5), 0);

      // 1. Background & rain
      RZ.drawEnvironment(ctx, this.level, this.time, this.rainDrops, this.lightningFlash);

      // 2. Pendulum swinging overhead lamps & sweeping light cones!
      for (const l of this.lamps) {
        const bx = l.x + Math.sin(l.angle) * l.len;
        const by = l.y + Math.cos(l.angle) * l.len;
        ctx.save();
        ctx.strokeStyle = '#36435e'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(bx, by); ctx.stroke();
        // Volumetric light cone sweeping across room!
        const cone = ctx.createLinearGradient(bx, by, bx + Math.sin(l.angle) * 280, FLOOR);
        cone.addColorStop(0, RZ.rgba(l.color, 0.20)); cone.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(bx - 22, by + 4); ctx.lineTo(bx + 22, by + 4);
        ctx.lineTo(bx + 150 + Math.sin(l.angle) * 220, FLOOR);
        ctx.lineTo(bx - 150 + Math.sin(l.angle) * 220, FLOOR);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = l.color;
        ctx.fillRect(bx - 24, by, 48, 6);
        ctx.restore();
      }

      // Floating illuminated dust motes
      ctx.fillStyle = lightMode ? 'rgba(80,60,60,0.16)' : 'rgba(220,240,255,0.28)';
      for (const m of this.dustMotes) {
        ctx.globalAlpha = m.alpha;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. Persistent decal layer
      ctx.drawImage(this.decalCanvas, 0, 0);

      // 4. Solid architecture & riveted catwalks
      for (const s of this.solids) {
        ctx.fillStyle = s.kind === 'floor' ? pal.floor : pal.wall;
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.strokeStyle = lightMode ? 'rgba(40,32,36,0.28)' : 'rgba(180,210,255,0.12)';
        ctx.lineWidth = 1.5; ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
        ctx.fillStyle = s.kind === 'floor' ? pal.accent : pal.wallEdge;
        ctx.fillRect(s.x, s.y, s.w, s.kind === 'floor' ? 4 : 3);
      }
      // Wet floor neon reflection streaks!
      if (!lightMode) {
        ctx.save(); ctx.globalAlpha = 0.14;
        if (this.level.signs) {
          for (const sg of this.level.signs) {
            ctx.fillStyle = sg.color;
            ctx.fillRect(sg.x - 42, FLOOR + 5, 84, 18);
          }
        }
        ctx.fillStyle = '#2cf3e9';
        ctx.fillRect(this.player.x - 16, FLOOR + 5, 50, 14);
        ctx.restore();
      }
      for (const o of this.oneWays) {
        ctx.fillStyle = lightMode ? '#2b2430' : '#1b2438';
        ctx.fillRect(o.x, o.y, o.w, 12);
        ctx.strokeStyle = lightMode ? 'rgba(255,255,255,0.2)' : 'rgba(155,205,245,0.28)';
        ctx.lineWidth = 1.2; ctx.beginPath();
        for (let gx = o.x + 8; gx < o.x + o.w - 10; gx += 18) { ctx.moveTo(gx, o.y + 3); ctx.lineTo(gx + 12, o.y + 11); }
        ctx.stroke();
        ctx.fillStyle = pal.accent; ctx.fillRect(o.x, o.y, o.w, 3);
      }

      // 5. Doors, Glass, Lasers, Barrels, Throwables
      for (const d of this.doors) {
        if (d.broken) continue;
        ctx.fillStyle = lightMode ? '#5b3f4a' : '#7a4a2b';
        ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 2;
        ctx.fillRect(d.x, d.y, d.w, d.h); ctx.strokeRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = '#46ffd0'; ctx.fillRect(d.x + 4, d.y + d.h * 0.48, d.w - 8, 6);
      }
      for (const fd of this.flyingDoors) {
        ctx.save(); ctx.translate(fd.x, fd.y); ctx.rotate(fd.angle);
        ctx.fillStyle = '#7a4a2b'; ctx.strokeStyle = '#ffbe40'; ctx.lineWidth = 2;
        ctx.fillRect(-fd.w * 0.5, -fd.h * 0.5, fd.w, fd.h); ctx.strokeRect(-fd.w * 0.5, -fd.h * 0.5, fd.w, fd.h);
        ctx.restore();
      }
      for (const g of this.glass) {
        if (g.broken) continue;
        ctx.fillStyle = lightMode ? 'rgba(50,150,205,0.24)' : 'rgba(130,225,255,0.22)';
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = lightMode ? 'rgba(20,90,140,0.68)' : 'rgba(205,248,255,0.85)';
        ctx.lineWidth = 1.6; ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        for (let gy = g.y + 18; gy < g.y + g.h - 20; gy += 56) ctx.fillRect(g.x + 2, gy, g.w - 4, 10);
      }
      for (const l of this.lasers) {
        if (l.active) {
          ctx.save(); ctx.fillStyle = '#ff1e4a'; ctx.shadowColor = '#ff1e4a'; ctx.shadowBlur = 16;
          ctx.fillRect(l.x, l.y, l.w, l.h); ctx.fillStyle = '#ffffff'; ctx.fillRect(l.x + 2, l.y, Math.max(1, l.w - 4), l.h); ctx.restore();
        } else if (l.warning) {
          ctx.save(); ctx.strokeStyle = 'rgba(255,41,82,0.55)'; ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(l.x + 3, l.y); ctx.lineTo(l.x + 3, l.y + l.h); ctx.stroke(); ctx.restore();
        }
      }
      for (const br of this.barrels) {
        if (!br.alive) continue;
        ctx.fillStyle = '#cc1b35'; ctx.fillRect(br.x, br.y, br.w, br.h);
        ctx.fillStyle = '#ffbe40'; ctx.fillRect(br.x, br.y + 12, br.w, 6);
        ctx.fillStyle = '#ff6b7c'; ctx.fillRect(br.x + 3, br.y + 2, 5, br.h - 4);
      }
      // Destructible wooden crates with cross-bracing
      for (const cr of this.crates) {
        if (!cr.alive) continue;
        ctx.fillStyle = '#6e492c'; ctx.strokeStyle = '#d4a36a'; ctx.lineWidth = 2;
        ctx.fillRect(cr.x, cr.y, cr.w, cr.h); ctx.strokeRect(cr.x, cr.y, cr.w, cr.h);
        ctx.beginPath(); ctx.moveTo(cr.x + 3, cr.y + 3); ctx.lineTo(cr.x + cr.w - 3, cr.y + cr.h - 3);
        ctx.moveTo(cr.x + cr.w - 3, cr.y + 3); ctx.lineTo(cr.x + 3, cr.y + cr.h - 3); ctx.stroke();
        if (cr.drop === 'chrono') { ctx.fillStyle = '#2cf3e9'; ctx.fillRect(cr.x + cr.w * 0.5 - 4, cr.y + 4, 8, 4); }
      }
      // Bouncing crate splinters
      for (const sp of this.splinters) {
        ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.angle);
        ctx.fillStyle = '#8b5d38'; ctx.fillRect(-sp.w * 0.5, -sp.h * 0.5, sp.w, sp.h); ctx.restore();
      }
      // Steam vent grates
      for (const v of this.vents) {
        ctx.fillStyle = '#1f283a'; ctx.fillRect(v.x - 18, v.y - 3, 36, 6);
        ctx.fillStyle = '#6ec9ff'; for (let gx = -12; gx <= 12; gx += 8) ctx.fillRect(v.x + gx - 2, v.y - 2, 4, 3);
      }
      // Multi-node Verlet dangling power cables!
      ctx.save(); ctx.strokeStyle = '#202b40'; ctx.lineWidth = 2.6;
      for (const cb of this.cables) {
        ctx.beginPath();
        cb.pts.forEach((pt, idx) => { if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
        ctx.stroke();
      }
      ctx.restore();
      // Rain puddle splash ripples on wet floor
      ctx.save(); ctx.strokeStyle = 'rgba(200,240,255,0.34)'; ctx.lineWidth = 1.2;
      for (const rp of this.puddleRipples) {
        ctx.globalAlpha = Math.max(0, rp.life * 2.4);
        ctx.beginPath(); ctx.ellipse(rp.x, FLOOR + 2, rp.r, rp.r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      for (const pr of this.props) {
        if (pr.taken) continue;
        const bob = Math.sin(this.time * 4 + pr.id) * 3;
        ctx.save(); ctx.translate(pr.x, pr.y + bob);
        ctx.shadowColor = '#ffbe40'; ctx.shadowBlur = 10;
        ctx.fillStyle = pr.type === 'vial' ? '#2cf3e9' : pr.type === 'cleaver' ? '#dce8f2' : '#ffbe40';
        if (pr.type === 'bottle') ctx.fillRect(-4, -8, 8, 14);
        else if (pr.type === 'vial') ctx.fillRect(-3.5, -9, 7, 15);
        else if (pr.type === 'cleaver') ctx.fillRect(-6, -7, 12, 10);
        else { ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(8, -2); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }

      // 6. Real physics debris: corpses, brass casings, glass shards, dropped guns, blood drips!
      for (const c of this.corpses) RZ.drawCorpse(ctx, c);
      for (const cs of this.casings) {
        ctx.save(); ctx.translate(cs.x, cs.y); ctx.rotate(cs.angle);
        ctx.fillStyle = cs.color; ctx.fillRect(-3.5, -1.5, 7, 3); ctx.restore();
      }
      for (const sh of this.shards) {
        ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.angle);
        ctx.fillStyle = 'rgba(195,248,255,0.78)';
        ctx.beginPath(); ctx.moveTo(-sh.size * 0.5, -2); ctx.lineTo(sh.size * 0.6, 0); ctx.lineTo(-sh.size * 0.2, 4); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      for (const dw of this.droppedWeapons) {
        ctx.save(); ctx.translate(dw.x, dw.y); ctx.rotate(dw.angle);
        ctx.fillStyle = '#202634'; ctx.strokeStyle = '#9aa8be'; ctx.lineWidth = 1;
        ctx.fillRect(-9, -3, 18, 6); ctx.strokeRect(-9, -3, 18, 6); ctx.restore();
      }
      ctx.fillStyle = '#d41236';
      for (const dr of this.bloodDrips) ctx.fillRect(dr.x - 1.5, dr.y - 4, 3, 8);

      // 7. Mercer Echoes, Enemies, Player
      for (const ec of this.echoes) {
        ctx.save(); ctx.globalAlpha = 0.55 + Math.sin(this.time * 30) * 0.25;
        ctx.fillStyle = '#ff2952'; ctx.fillRect(ec.x - 10, ec.y - 46, 20, 46);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.strokeRect(ec.x - 10, ec.y - 46, 20, 46); ctx.restore();
      }
      const enemiesToDraw = snap ? snap.enemies : this.enemies;
      for (const e of enemiesToDraw) RZ.drawEnemy(ctx, e, this.time, lightMode);
      const playerToDraw = snap ? snap.p : this.player;
      RZ.drawPlayer(ctx, playerToDraw, this.time, lightMode);

      // 8. Katana Arcs + Razor Screen-Cleave Lines!
      for (const s of (snap ? snap.slashes : this.slashes)) {
        const a = s.life / s.maxLife;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle); ctx.globalAlpha = a;
        ctx.strokeStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 20; ctx.lineWidth = 15 * a;
        ctx.beginPath(); ctx.arc(0, 0, s.range * 0.72, -1.08, 1.08); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 * a;
        ctx.beginPath(); ctx.arc(0, 0, s.range * 0.74, -0.96, 0.96); ctx.stroke(); ctx.restore();
      }
      for (const sl of this.slashLines) {
        ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.ang);
        ctx.globalAlpha = sl.life / 0.16; ctx.strokeStyle = sl.color; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(-260, 0); ctx.lineTo(260, 0); ctx.stroke(); ctx.restore();
      }

      // 9. Bullets & Thrown Props + Trajectory Preview Arc!
      for (const b of (snap ? snap.bullets : this.bullets)) {
        ctx.save(); ctx.strokeStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 12;
        ctx.lineWidth = b.deflected ? 5 : 3;
        ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.deflected ? 4 : 2.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      for (const th of this.thrown) {
        ctx.save(); ctx.translate(th.x, th.y); ctx.rotate(th.rot);
        ctx.fillStyle = '#ffbe40'; ctx.fillRect(-7, -3, 14, 6); ctx.restore();
      }
      // Parabolic throw trajectory dots when holding an item!
      if (this.player.heldItem && input && !isReplay) {
        const px = this.player.x + 9, py = this.player.y + 19;
        const a = Math.atan2(input.mouseY - py, input.mouseX - px);
        const tvx = Math.cos(a) * 880, tvy = Math.sin(a) * 880 - 45;
        ctx.fillStyle = '#ffbe40';
        for (let k = 1; k <= 8; k++) {
          const tt = k * 0.045;
          ctx.globalAlpha = 0.7 - k * 0.07;
          ctx.beginPath(); ctx.arc(px + tvx * tt, py + tvy * tt + 0.5 * 420 * tt * tt, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // 10. Shockwave rings, Velocity-Stretched Spark Streaks & Floaters!
      for (const r of this.rings) {
        ctx.save(); ctx.globalAlpha = Math.max(0, r.life * 3); ctx.strokeStyle = r.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.streak) {
          // Additive glowing neon sparks with crisp white-hot core!
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = pt.color; ctx.lineWidth = pt.size * 1.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x - pt.vx * 0.04, pt.y - pt.vy * 0.04); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = pt.size * 0.5;
          ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x - pt.vx * 0.02, pt.y - pt.vy * 0.02); ctx.stroke();
        } else {
          ctx.fillStyle = pt.color; ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
        }
        ctx.restore();
      }
      // Slow-mo sparkling amber/crimson suspended time pearls!
      if (this.slowmoActive) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 16; i++) {
          const tx = ((i * 89 + this.time * 22) % W);
          const ty = ((i * 53 + Math.sin(this.time * 1.8 + i) * 35 + 120) % (FLOOR - 80));
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255,41,82,0.55)' : 'rgba(255,190,64,0.45)';
          ctx.fillRect(tx, ty, 3, 3);
        }
        ctx.restore();
      }
      for (const fl of this.floaters) {
        ctx.save(); ctx.globalAlpha = Math.min(1, fl.life * 2);
        ctx.font = '900 14px "Segoe UI", Consolas, sans-serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000'; ctx.lineWidth = 3; ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, fl.y); ctx.restore();
      }

      if (this.level.hub && this.level.interactables) {
        for (const it of this.level.interactables) {
          ctx.save(); ctx.globalAlpha = 0.7 + 0.3 * Math.sin(this.time * 4 + it.x);
          ctx.fillStyle = '#ffbe40'; ctx.font = 'bold 12px Consolas, monospace'; ctx.textAlign = 'center';
          ctx.fillText(it.id === 'mina' ? '\u25BC 4A' : '\u25BC', it.x + it.w * 0.5, 515); ctx.restore();
        }
      } else if (!this.level.bossRoom && this.enemies.every((e) => !e.alive) && this.level.exitZone) {
        const ez = this.level.exitZone;
        ctx.fillStyle = `rgba(44,243,233,${0.22 + 0.16 * Math.sin(this.time * 8)})`;
        ctx.fillRect(ez.x, ez.y, ez.w, ez.h);
      }

      if (this.roomNotice) {
        ctx.save(); ctx.fillStyle = 'rgba(8,7,17,0.9)'; ctx.fillRect(W * 0.5 - 300, 96, 600, 44);
        ctx.strokeStyle = this.roomNotice.color || '#2cf3e9'; ctx.strokeRect(W * 0.5 - 300, 96, 600, 44);
        ctx.fillStyle = '#f5ece6'; ctx.font = '14px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillText(this.roomNotice.text, W * 0.5, 123); ctx.restore();
      }

      if (this.flash > 0.01) {
        ctx.fillStyle = RZ.rgba(this.flashColor, this.flash * 0.4); ctx.fillRect(0, 0, W, H);
      }

      if (isReplay) {
        this.replay.drawVHSArtifacts(ctx, this.time, this.replay.mode === 'rewind');
      } else if (input && !this.level.hub) {
        const mx = input.mouseX, my = input.mouseY;
        const rc = this.slowmoActive ? '#ff2952' : '#2cf3e9';
        ctx.save(); ctx.strokeStyle = rc; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx - 17, my); ctx.lineTo(mx - 7, my); ctx.moveTo(mx + 7, my); ctx.lineTo(mx + 17, my);
        ctx.moveTo(mx, my - 17); ctx.lineTo(mx, my - 7); ctx.moveTo(mx, my + 7); ctx.lineTo(mx, my + 17);
        ctx.stroke();
        const px = this.player.x + this.player.w * 0.5, py = this.player.y + this.player.h * 0.45;
        const ang = Math.atan2(my - py, mx - px);
        ctx.globalAlpha = this.slowmoActive ? 0.58 : 0.25; ctx.setLineDash([4, 6]);
        ctx.beginPath(); ctx.moveTo(px + Math.cos(ang) * 28, py + Math.sin(ang) * 28); ctx.lineTo(mx, my); ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  RZ.GameEngine = GameEngine;
})((window.RZ = window.RZ || {}));
