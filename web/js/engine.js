// REDSHIFT // Core Simulation Engine: Physics, Combat, AI, Bosses, Particles & Persistent Decals
(function (RZ) {
  'use strict';

  const W = RZ.W;
  const H = RZ.H;
  const P = RZ.PHYSICS;

  class GameEngine {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cb = callbacks || {};

      // Persistent blood/scorch/glass decal layer
      this.decalCanvas = document.createElement('canvas');
      this.decalCanvas.width = W;
      this.decalCanvas.height = H;
      this.decalCtx = this.decalCanvas.getContext('2d');

      this.replay = new RZ.ReplaySystem();

      this.level = null;
      this.time = 0;          // visual ambient clock
      this.runTime = 0;       // real-ish elapsed run time for current room
      this.deaths = 0;
      this.deflects = 0;
      this.styleHits = 0;     // parries + throws + barrel kills + door slams
      this.chrono = P.CHRONO_MAX;
      this.slowmoActive = false;
      this.timeScale = 1.0;
      this.hitstop = 0;
      this.shake = 0;
      this.flash = 0;
      this.flashColor = '#ffffff';
      this.lightningTimer = 4.5;
      this.lightningFlash = 0;
      this.cleared = false;
      this.dead = false;
      this.hubInteracted = new Set();
      this.roomNotice = null; // { text, timer, color }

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
      this.particles = [];
      this.rings = [];
      this.floaters = [];
      this.echoes = []; // Mercer boss afterimage echoes

      this.rainDrops = [];
      this.initRain(135);

      this.player = this.makePlayer(100, 500);
    }

    initRain(count) {
      this.rainDrops = [];
      for (let i = 0; i < count; i++) {
        this.rainDrops.push({
          x: Math.random() * W,
          y: Math.random() * H,
          speed: 620 + Math.random() * 440,
          len: 14 + Math.random() * 20
        });
      }
    }

    makePlayer(x, y) {
      const scarf = [];
      for (let i = 0; i < 8; i++) scarf.push({ x: x - i * 4, y: y + 10 });
      return {
        x, y, w: P.PLAYER_W, h: P.PLAYER_H,
        vx: 0, vy: 0,
        facing: 1,
        onGround: false,
        onWall: 0, // -1 left wall, 1 right wall
        coyote: 0,
        wallCoyote: 0,
        wallCoyoteDir: 0,
        rolling: 0,
        rollCd: 0,
        dropTimer: 0,
        slashTimer: 0,
        slashCd: 0,
        slashAngle: 0,
        slashHitIds: new Set(),
        heldItem: null,
        ghosts: [],
        ghostTimer: 0,
        scarf
      };
    }

    loadLevel(levelDef, resetDeaths = true) {
      this.level = levelDef;
      this.decalCtx.clearRect(0, 0, W, H);
      this.replay.reset();

      if (resetDeaths) {
        this.deaths = 0;
      }
      this.runTime = 0;
      this.deflects = 0;
      this.styleHits = 0;
      this.chrono = P.CHRONO_MAX;
      this.slowmoActive = false;
      this.timeScale = 1.0;
      this.hitstop = 0;
      this.shake = 0;
      this.flash = 0;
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
      this.bullets = [];
      this.thrown = [];
      this.slashes = [];
      this.particles = [];
      this.rings = [];
      this.floaters = [];
      this.echoes = [];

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
        id: idx + 1,
        type: def.type,
        x: def.x - w * 0.5,
        y: def.y - h,
        w, h,
        vx: 0, vy: 0,
        dir: def.dir || -1,
        patrol: def.patrol || [def.x - 90, def.x + 90],
        alive: true,
        hp, maxHp: hp,
        isBoss,
        bossName: def.type === 'boss_roux' ? 'ROUX' : def.type === 'boss_mercer' ? 'DR. MERCER' : '',
        bossTitle: def.type === 'boss_roux' ? 'PROJECT CLEANER // SL-09' : def.type === 'boss_mercer' ? 'THE ARCHIVIST // DIRECTOR' : '',
        alerted: isBoss, // Bosses engage immediately!
        alertIcon: 0,
        seed: idx * 2.13 + Math.random(),
        onGround: false,
        attackCd: isBoss ? 0.9 : 0.4 + Math.random() * 0.5,
        attackTelegraph: 0,
        aimTimer: 0,
        aimTarget: null,
        dashTelegraph: 0,
        dashTarget: null,
        dashTimer: 0,
        dashVx: 0,
        dashVy: 0,
        stunTimer: 0,
        invuln: 0,
        bossState: 'idle',
        bossCycle: 0
      };
    }

    // Solid query helper (including closed doors!)
    getBlockingRects(includeDoors = true) {
      const list = this.solids.slice();
      if (includeDoors) {
        for (const d of this.doors) {
          if (!d.open && !d.broken) list.push(d);
        }
      }
      return list;
    }

    lineOfSight(x1, y1, x2, y2) {
      const steps = 16;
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
          e.alertIcon = 0.7;
          if (RZ.audio) RZ.audio.sfx('alert');
        }
      }
    }

    // ---------- MAIN UPDATE ----------
    update(realDt, input) {
      this.time += realDt;
      this.updateRain(realDt);

      // Storm lightning in Orchid Conservatory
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

      // Flash decay & camera shake decay
      this.flash = Math.max(0, this.flash - realDt * 4.5);
      this.shake = Math.max(0, this.shake - realDt * 38);

      // Hitstop freeze-frame
      if (this.hitstop > 0) {
        this.hitstop -= realDt;
        return;
      }

      // Handle replay / rewind playback separately
      if (this.replay.mode !== 'idle') {
        const snap = this.replay.update(realDt);
        if (snap) this.applySnapshotToVisuals(snap);
        if (RZ.audio) RZ.audio.setSlowmo(false);
        return;
      }

      if (!this.level || this.dead) return;

      // Chronos / Redshift slow-motion meter
      const wantSlow = !this.level.hub && input.slowmoHeld && this.chrono > 1;
      this.slowmoActive = wantSlow;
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

      if (!this.cleared && !this.level.hub) {
        this.runTime += realDt;
      }

      // Update lasers
      for (const l of this.lasers) {
        const phase = ((this.time + l.offset) % l.period) / l.period;
        l.active = phase < l.onRatio;
        l.warning = !l.active && phase > 0.85;
      }

      this.updatePlayer(worldDt, realDt, input);
      this.updateEnemies(worldDt);
      this.updateEchoes(worldDt);
      this.updateBullets(worldDt);
      this.updateThrown(worldDt);
      this.updateFX(worldDt);

      // Record simulation snapshot for VHS rewind / real-speed replay!
      if (!this.level.hub && !this.cleared) {
        this.replay.record(worldDt, this);
      }

      // Check room clear & exit conditions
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
    }

    // ---------- PLAYER ----------
    updatePlayer(dt, realDt, input) {
      const p = this.player;
      p.rollCd = Math.max(0, p.rollCd - dt);
      p.slashCd = Math.max(0, p.slashCd - dt);
      p.slashTimer = Math.max(0, p.slashTimer - dt);
      p.dropTimer = Math.max(0, p.dropTimer - dt);
      p.coyote = Math.max(0, p.coyote - dt);
      p.wallCoyote = Math.max(0, p.wallCoyote - dt);

      const move = input.moveX;
      if (move !== 0 && p.rolling <= 0) p.facing = move;

      // Update facing slightly toward mouse when clicking
      if (p.slashTimer <= 0 && !this.level.hub) {
        const cx = p.x + p.w * 0.5;
        if (Math.abs(input.mouseX - cx) > 12 && move === 0) {
          p.facing = input.mouseX > cx ? 1 : -1;
        }
      }

      // Dodge Roll (i-frames, pass-through shields/enemies/lasers!)
      if (!this.level.hub && input.rollBuffer > 0 && p.rollCd <= 0 && p.rolling <= 0 && (p.onGround || Math.abs(move) > 0)) {
        input.rollBuffer = 0;
        p.rolling = P.ROLL_TIME;
        p.rollCd = P.ROLL_COOLDOWN;
        const rdir = move !== 0 ? move : p.facing;
        p.facing = rdir;
        p.vx = rdir * P.ROLL_SPEED;
        p.vy = Math.min(p.vy, 60);
        if (RZ.audio) RZ.audio.sfx('roll');
        this.spawnDust(p.x + p.w * 0.5, p.y + p.h, 6, '#ffbe40');
      }

      // Drop through one-way platforms with S/Down (when not rolling or holding down standing still)
      if (input.dropHeld && p.onGround && p.rolling <= 0 && move === 0) {
        p.dropTimer = 0.24;
        p.onGround = false;
        p.y += 4;
      }

      // Katana Slash / Deflect
      if (!this.level.hub && input.slashBuffer > 0 && p.slashCd <= 0) {
        input.slashBuffer = 0;
        this.performSlash(input);
      }

      // Pickup / Throw Item (F / E / K / Middle Click)
      if (!this.level.hub && (input.throwBuffer > 0 || input.wasPressed('KeyE'))) {
        if (input.throwBuffer > 0) input.throwBuffer = 0;
        this.handlePickupOrThrow(input);
      }

      // Horizontal velocity
      if (p.rolling > 0) {
        p.rolling -= dt;
        p.ghostTimer -= realDt;
        if (p.ghostTimer <= 0) {
          p.ghosts.push({ x: p.x + p.w * 0.5, y: p.y + p.h, alpha: 0.75, color: '#ffbe40' });
          p.ghostTimer = 0.03;
        }
      } else {
        const accel = p.onGround ? P.GROUND_ACCEL : P.AIR_ACCEL;
        const decel = p.onGround ? P.GROUND_DECEL : P.AIR_DECEL;
        if (move !== 0) {
          p.vx += move * accel * dt;
          if (Math.abs(p.vx) > P.RUN_SPEED && p.slashTimer <= 0) {
            p.vx = RZ.lerp(p.vx, move * P.RUN_SPEED, Math.min(1, dt * 10));
          }
        } else {
          if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * decel * dt;
        }
      }

      // Gravity + Wall Slide
      p.vy += P.GRAVITY * dt;
      if (p.onWall !== 0 && p.vy > P.WALL_SLIDE_MAX && move === p.onWall) {
        p.vy = P.WALL_SLIDE_MAX;
        if (Math.random() < 0.3) {
          this.spawnParticle(p.onWall > 0 ? p.x + p.w : p.x, p.y + 14, -p.onWall * 35, -30, 0.2, 2.2, '#2cf3e9');
        }
      }
      if (p.vy > P.MAX_FALL) p.vy = P.MAX_FALL;

      // Jump / Wall-Jump
      if (input.jumpBuffer > 0) {
        if (p.coyote > 0) {
          input.jumpBuffer = 0;
          p.coyote = 0;
          p.onGround = false;
          p.vy = P.JUMP_VEL;
          if (RZ.audio) RZ.audio.sfx('jump');
          this.spawnDust(p.x + p.w * 0.5, p.y + p.h, 5, '#dceeff');
        } else if (p.wallCoyote > 0) {
          input.jumpBuffer = 0;
          p.wallCoyote = 0;
          p.vx = -p.wallCoyoteDir * P.WALL_JUMP_X;
          p.vy = P.WALL_JUMP_Y;
          p.facing = -p.wallCoyoteDir;
          if (RZ.audio) RZ.audio.sfx('walljump');
          this.spawnDust(p.x + (p.wallCoyoteDir > 0 ? p.w : 0), p.y + 20, 7, '#2cf3e9');
        }
      }
      // Variable jump height cut
      if (!input.jumpHeld && p.vy < -220 && p.slashTimer <= 0) {
        p.vy *= 0.88;
      }

      // Slow-mo motion trails
      if (this.slowmoActive) {
        p.ghostTimer -= realDt;
        if (p.ghostTimer <= 0) {
          p.ghosts.push({ x: p.x + p.w * 0.5, y: p.y + p.h, alpha: 0.65, color: '#ff2952' });
          p.ghostTimer = 0.04;
        }
      }
      for (let i = p.ghosts.length - 1; i >= 0; i--) {
        p.ghosts[i].alpha -= realDt * 3.5;
        if (p.ghosts[i].alpha <= 0) p.ghosts.splice(i, 1);
      }

      // Move X & kick doors/break glass
      const blockers = this.getBlockingRects(true);
      p.x += p.vx * dt;
      p.onWall = 0;

      // Kick open doors on contact when running or rolling!
      for (const d of this.doors) {
        if (!d.open && !d.broken && RZ.rectsOverlap(p, d)) {
          if (Math.abs(p.vx) > 120 || p.rolling > 0 || p.slashTimer > 0) {
            this.slamDoor(d, p.facing || 1);
          }
        }
      }
      // Shatter glass panes when dashing/rolling/fast moving
      for (const g of this.glass) {
        if (!g.broken && RZ.rectsOverlap(p, g)) {
          this.shatterGlass(g, p.vx >= 0 ? 1 : -1);
        }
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
      p.y += p.vy * dt;
      p.onGround = false;

      for (const b of blockers) {
        if (RZ.rectsOverlap(p, b)) {
          if (p.vy > 0) { p.y = b.y - p.h; p.vy = 0; p.onGround = true; p.coyote = P.COYOTE_TIME; }
          else if (p.vy < 0) { p.y = b.y + b.h; p.vy = 0; }
        }
      }
      // One-way catwalks
      if (p.vy >= 0 && p.dropTimer <= 0) {
        for (const o of this.oneWays) {
          if (p.x + p.w > o.x && p.x < o.x + o.w && prevBottom <= o.y + 8 && p.y + p.h >= o.y) {
            p.y = o.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.coyote = P.COYOTE_TIME;
          }
        }
      }

      // Active slash hitbox during lunge frames
      if (p.slashTimer > 0) {
        this.checkSlashHits();
      }

      // Laser tripwires kill unless rolling!
      if (!this.level.hub && p.rolling <= 0) {
        for (const l of this.lasers) {
          if (l.active && RZ.rectsOverlap(p, l)) {
            this.killPlayer('LASER GRID');
            return;
          }
        }
      }

      // Clamp safety if falling below frame
      if (p.y > H + 80) this.killPlayer('FALL');

      // Update flowing crimson Verlet scarf
      const ax = p.x + p.w * 0.5 - p.facing * 4;
      const ay = p.y + 11;
      p.scarf[0].x = ax;
      p.scarf[0].y = ay;
      const segLen = 5.5;
      for (let i = 1; i < p.scarf.length; i++) {
        const cur = p.scarf[i];
        const prev = p.scarf[i - 1];
        cur.x += (-p.facing * 65 - p.vx * 0.14) * dt;
        cur.y += (55 + Math.sin(this.time * 10 + i * 0.8) * 35) * dt;
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const d = Math.hypot(dx, dy) || 1;
        cur.x = prev.x + (dx / d) * segLen;
        cur.y = prev.y + (dy / d) * segLen;
      }
    }

    performSlash(input) {
      const p = this.player;
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.48;
      let ang = Math.atan2(input.mouseY - cy, input.mouseX - cx);
      if (RZ.dist(cx, cy, input.mouseX, input.mouseY) < 10) {
        ang = p.facing > 0 ? 0 : Math.PI;
      }
      p.facing = Math.cos(ang) >= 0 ? 1 : -1;
      p.slashAngle = ang;
      p.slashTimer = P.SLASH_ACTIVE;
      p.slashCd = P.SLASH_COOLDOWN;
      p.slashHitIds.clear();
      p.rolling = 0;

      // Crisp directional lunge impulse!
      p.vx = Math.cos(ang) * P.SLASH_LUNGE;
      p.vy = Math.min(p.vy * 0.25, 0) + Math.sin(ang) * P.SLASH_LUNGE * 0.56;

      this.slashes.push({
        x: cx, y: cy, angle: ang, range: P.SLASH_RANGE,
        life: 0.18, maxLife: 0.18,
        color: this.slowmoActive ? '#ff2952' : '#2cf3e9'
      });
      if (RZ.audio) RZ.audio.sfx('slash');
      this.checkSlashHits();
    }

    checkSlashHits() {
      const p = this.player;
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.48;
      const ang = p.slashAngle;

      // 1. Deflect bullets! (generous range & cone so it feels heroic)
      for (const b of this.bullets) {
        if (b.deflected) continue;
        const d = RZ.dist(cx, cy, b.x, b.y);
        if (d <= P.DEFLECT_RANGE) {
          const ba = Math.atan2(b.y - cy, b.x - cx);
          if (Math.abs(RZ.angleDiff(ba, ang)) <= P.SLASH_HALF_ANGLE + 0.38 || d < 34) {
            this.deflectBullet(b, cx, cy);
          }
        }
      }

      // 2. Shatter glass panes
      for (const g of this.glass) {
        if (g.broken) continue;
        const gx = g.x + g.w * 0.5;
        const gy = RZ.clamp(cy, g.y, g.y + g.h);
        if (RZ.dist(cx, cy, gx, gy) <= P.SLASH_RANGE) {
          this.shatterGlass(g, Math.cos(ang) >= 0 ? 1 : -1);
        }
      }

      // 3. Kick/slam closed doors
      for (const d of this.doors) {
        if (d.open || d.broken) continue;
        const dx = d.x + d.w * 0.5;
        const dy = RZ.clamp(cy, d.y, d.y + d.h);
        if (RZ.dist(cx, cy, dx, dy) <= P.SLASH_RANGE) {
          this.slamDoor(d, Math.cos(ang) >= 0 ? 1 : -1);
        }
      }

      // 4. Detonate explosive barrels
      for (const br of this.barrels) {
        if (!br.alive) continue;
        if (RZ.dist(cx, cy, br.x + br.w * 0.5, br.y + br.h * 0.5) <= P.SLASH_RANGE + 8) {
          this.explodeBarrel(br);
        }
      }

      // 5. Destroy Mercer phantom echo clones (reflects shockwave at Mercer!)
      for (let i = this.echoes.length - 1; i >= 0; i--) {
        const ec = this.echoes[i];
        if (RZ.dist(cx, cy, ec.x, ec.y - 20) <= P.SLASH_RANGE + 8) {
          this.echoes.splice(i, 1);
          this.styleHits++;
          this.hitstop = 0.055;
          this.shake = 10;
          if (RZ.audio) RZ.audio.sfx('clash');
          this.rings.push({ x: ec.x, y: ec.y - 20, r: 10, maxR: 85, life: 0.25, color: '#ff2952' });
          this.floaters.push({ x: ec.x, y: ec.y - 45, text: 'COUNTER!', color: '#2cf3e9', life: 0.7 });
          // Fire homing cyan bolt straight toward Mercer!
          const boss = this.enemies.find((e) => e.alive && e.type === 'boss_mercer');
          if (boss) {
            const ba = Math.atan2(boss.y + 20 - (ec.y - 20), boss.x + 12 - ec.x);
            this.bullets.push({
              x: ec.x, y: ec.y - 20, vx: Math.cos(ba) * 980, vy: Math.sin(ba) * 980,
              r: 6, deflected: true, color: '#2cf3e9', owner: -1, life: 2.0
            });
          }
        }
      }

      // 6. Hit enemies
      for (const e of this.enemies) {
        if (!e.alive || p.slashHitIds.has(e.id)) continue;
        const ex = e.x + e.w * 0.5;
        const ey = e.y + e.h * 0.5;
        const d = RZ.dist(cx, cy, ex, ey);
        if (d > P.SLASH_RANGE + 14) continue;
        const ea = Math.atan2(ey - cy, ex - cx);
        if (Math.abs(RZ.angleDiff(ea, ang)) > P.SLASH_HALF_ANGLE && d > 36) continue;
        p.slashHitIds.add(e.id);

        // Shield blocks frontal slashes!
        const hittingFront = (e.dir > 0 && cx > ex) || (e.dir < 0 && cx < ex);
        if (e.type === 'shield' && e.stunTimer <= 0 && hittingFront) {
          this.hitstop = 0.05;
          this.shake = 7;
          p.vx = -Math.sign(ex - cx) * 280;
          e.vx = Math.sign(ex - cx) * 140;
          if (RZ.audio) RZ.audio.sfx('clash');
          this.spawnSparks(ex - e.dir * 12, ey, 12, '#6ec9ff');
          this.floaters.push({ x: ex, y: e.y - 14, text: 'BLOCKED — ROLL BEHIND', color: '#6ec9ff', life: 0.9 });
          continue;
        }

        // Parry clash against active melee/boss attack!
        if ((e.attackTelegraph > 0 || e.dashTimer > 0) && !e.stunTimer) {
          this.hitstop = 0.095;
          this.shake = 14;
          this.flash = 0.3;
          this.flashColor = '#ffbe40';
          this.styleHits++;
          p.vx = -Math.sign(ex - cx) * 220;
          e.vx = Math.sign(ex - cx) * 260;
          e.attackTelegraph = 0;
          e.dashTimer = 0;
          e.stunTimer = e.isBoss ? 1.15 : 1.5;
          if (RZ.audio) RZ.audio.sfx('clash');
          this.rings.push({ x: (cx + ex) * 0.5, y: ey, r: 8, maxR: 72, life: 0.24, color: '#ffbe40' });
          this.spawnSparks((cx + ex) * 0.5, ey, 20, '#ffbe40');
          this.floaters.push({ x: ex, y: e.y - 18, text: 'PARRY!', color: '#ffbe40', life: 0.8 });
          if (e.isBoss) {
            this.damageBoss(e, cx, cy, 'PARRY BREAK');
          }
          continue;
        }

        // Regular kill or boss poise damage
        if (e.isBoss) {
          this.damageBoss(e, cx, cy, 'STRIKE');
        } else {
          this.killEnemy(e, Math.cos(ang), Math.sin(ang));
        }
      }
    }

    deflectBullet(b, cx, cy) {
      b.deflected = true;
      b.color = '#2cf3e9';
      b.owner = -1;
      this.deflects++;
      this.hitstop = 0.068;
      this.shake = 12;
      this.flash = 0.24;
      this.flashColor = '#2cf3e9';
      this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 16);

      // Soft auto-aim toward closest living enemy near cursor, else straight back at shooter!
      const speed = Math.max(920, Math.hypot(b.vx, b.vy) * 1.45);
      let ang = Math.atan2(-b.vy, -b.vx);
      let best = null;
      let bestDist = 180;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const ed = RZ.dist(b.x, b.y, e.x + e.w * 0.5, e.y + e.h * 0.5);
        if (ed < 680 && Math.abs(RZ.angleDiff(Math.atan2(e.y + 20 - b.y, e.x + e.w * 0.5 - b.x), ang)) < 0.95) {
          if (ed < bestDist || !best) { best = e; bestDist = ed; }
        }
      }
      if (best) {
        ang = Math.atan2(best.y + best.h * 0.45 - b.y, best.x + best.w * 0.5 - b.x);
      }
      b.vx = Math.cos(ang) * speed;
      b.vy = Math.sin(ang) * speed;

      if (RZ.audio) RZ.audio.sfx('deflect');
      this.rings.push({ x: b.x, y: b.y, r: 6, maxR: 62, life: 0.22, color: '#2cf3e9' });
      this.spawnSparks(b.x, b.y, 16, '#ffffff');
      this.floaters.push({ x: cx, y: cy - 30, text: 'DEFLECT!', color: '#2cf3e9', life: 0.65 });
    }

    handlePickupOrThrow(input) {
      const p = this.player;
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.45;
      if (p.heldItem) {
        const ang = Math.atan2(input.mouseY - cy, input.mouseX - cx);
        this.thrown.push({
          x: cx, y: cy, vx: Math.cos(ang) * 860, vy: Math.sin(ang) * 860 - 45,
          type: p.heldItem, rot: 0, life: 3.0
        });
        p.heldItem = null;
        if (RZ.audio) RZ.audio.sfx('throw');
        return;
      }
      for (const pr of this.props) {
        if (!pr.taken && RZ.dist(cx, cy, pr.x, pr.y) < 58) {
          pr.taken = true;
          p.heldItem = pr.type;
          if (RZ.audio) RZ.audio.sfx('pickup');
          this.floaters.push({ x: cx, y: cy - 34, text: pr.type.toUpperCase(), color: '#ffbe40', life: 0.65 });
          return;
        }
      }
    }

    slamDoor(d, dir) {
      d.open = true;
      d.broken = true;
      d.openDir = dir;
      this.shake = 10;
      this.hitstop = 0.045;
      if (RZ.audio) RZ.audio.sfx('door');
      this.spawnSparks(d.x + d.w * 0.5, d.y + d.h * 0.5, 14, '#c48f5a');
      this.alertNearby(d.x, d.y + 40, 420);

      for (const e of this.enemies) {
        if (!e.alive) continue;
        const ex = e.x + e.w * 0.5;
        if (Math.abs(ex - (d.x + dir * 30)) < 68 && Math.abs(e.y + e.h - (d.y + d.h)) < 48) {
          this.styleHits++;
          if (e.isBoss) { e.stunTimer = 1.1; }
          else { this.killEnemy(e, dir, -0.35); this.floaters.push({ x: ex, y: e.y - 16, text: 'DOOR SLAM!', color: '#ffbe40', life: 0.75 }); }
        }
      }
    }

    shatterGlass(g, dir) {
      g.broken = true;
      this.shake = 6;
      if (RZ.audio) RZ.audio.sfx('glass');
      this.alertNearby(g.x, g.y + g.h * 0.5, 480);
      for (let i = 0; i < 24; i++) {
        const py = g.y + Math.random() * g.h;
        this.spawnParticle(g.x + 5, py, dir * RZ.rand(90, 340), RZ.rand(-180, 80), 0.75, RZ.rand(2.5, 5.5), '#b8f4ff');
      }
      // Persistent shattered glass gleam on floor below
      this.decalCtx.fillStyle = 'rgba(195,245,255,0.68)';
      for (let i = 0; i < 16; i++) {
        this.decalCtx.fillRect(g.x + dir * RZ.rand(4, 58), g.y + g.h - 4 + RZ.rand(-2, 4), RZ.rand(3, 8), 2.5);
      }
    }

    explodeBarrel(br) {
      if (!br.alive) return;
      br.alive = false;
      const bx = br.x + br.w * 0.5;
      const by = br.y + br.h * 0.5;
      this.shake = 22;
      this.hitstop = 0.065;
      this.flash = 0.36;
      this.flashColor = '#ff9842';
      if (RZ.audio) RZ.audio.sfx('explosion');
      this.alertNearby(bx, by, 760);

      // Persistent scorch crater
      this.decalCtx.save();
      const sg = this.decalCtx.createRadialGradient(bx, by + 16, 4, bx, by + 16, 86);
      sg.addColorStop(0, 'rgba(12,8,10,0.82)');
      sg.addColorStop(1, 'rgba(12,8,10,0)');
      this.decalCtx.fillStyle = sg;
      this.decalCtx.fillRect(bx - 90, by - 70, 180, 160);
      this.decalCtx.restore();

      this.rings.push({ x: bx, y: by, r: 12, maxR: 155, life: 0.36, color: '#ff8030' });
      for (let i = 0; i < 42; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = RZ.rand(120, 560);
        this.spawnParticle(bx, by, Math.cos(a) * spd, Math.sin(a) * spd - 60, RZ.rand(0.35, 0.85), RZ.rand(3, 8), i % 2 === 0 ? '#ff6420' : '#ffcf48');
      }

      // Chain barrels, break glass, kill nearby enemies
      for (const other of this.barrels) {
        if (other.alive && RZ.dist(bx, by, other.x + 14, other.y + 19) < 150) {
          this.explodeBarrel(other);
        }
      }
      for (const g of this.glass) {
        if (!g.broken && RZ.dist(bx, by, g.x, g.y + g.h * 0.5) < 170) this.shatterGlass(g, g.x > bx ? 1 : -1);
      }
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const ed = RZ.dist(bx, by, e.x + e.w * 0.5, e.y + e.h * 0.5);
        if (ed < 155) {
          this.styleHits++;
          if (e.isBoss) this.damageBoss(e, bx, by, 'BLAST');
          else this.killEnemy(e, (e.x - bx) >= 0 ? 1 : -1, -0.65);
        }
      }
    }

    killEnemy(e, dx, dy) {
      e.alive = false;
      const ex = e.x + e.w * 0.5;
      const ey = e.y + e.h * 0.5;
      this.hitstop = 0.055;
      this.shake = Math.max(this.shake, 11);
      this.flash = Math.max(this.flash, 0.14);
      this.flashColor = '#ff2952';
      this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 18);
      if (RZ.audio) RZ.audio.sfx('kill');
      this.alertNearby(ex, ey, 340);

      // Persistent crimson blood splatter arc!
      this.stampBlood(ex, ey, dx, dy, 28);
      this.rings.push({ x: ex, y: ey, r: 8, maxR: 54, life: 0.2, color: '#ff2952' });
      for (let i = 0; i < 24; i++) {
        const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.15;
        const spd = RZ.rand(140, 520);
        this.spawnParticle(ex, ey, Math.cos(a) * spd, Math.sin(a) * spd - 60, RZ.rand(0.28, 0.72), RZ.rand(2.2, 5.4), i % 3 === 0 ? '#ff335a' : '#8f0a26');
      }
    }

    damageBoss(e, sx, sy, label) {
      if (e.invuln > 0) return;
      e.hp -= 1;
      e.invuln = 0.75;
      e.stunTimer = 0.65;
      e.vx = Math.sign((e.x + e.w * 0.5) - sx || 1) * 320;
      e.vy = -220;
      this.hitstop = 0.095;
      this.shake = 18;
      this.flash = 0.35;
      this.flashColor = '#ff2952';
      this.chrono = Math.min(P.CHRONO_MAX, this.chrono + 28);
      this.stampBlood(e.x + e.w * 0.5, e.y + 24, Math.sign(e.x - sx || 1), -0.3, 34);
      this.floaters.push({ x: e.x + 12, y: e.y - 20, text: `${label}! (${e.hp}/${e.maxHp})`, color: '#ffbe40', life: 0.95 });
      if (RZ.audio) RZ.audio.sfx('kill');

      if (e.hp <= 0) {
        e.alive = false;
        this.hitstop = 0.22;
        this.shake = 26;
        this.flash = 0.75;
        this.flashColor = '#ffffff';
        this.rings.push({ x: e.x + 12, y: e.y + 24, r: 10, maxR: 220, life: 0.5, color: '#ff2952' });
        this.stampBlood(e.x + 12, e.y + 24, Math.sign(e.x - sx || 1), -0.4, 58);
      }
    }

    stampBlood(x, y, dx, dy, count) {
      const ctx = this.decalCtx;
      const baseAng = Math.atan2(dy || 0.2, dx || 1);
      for (let i = 0; i < count; i++) {
        const a = baseAng + (Math.random() - 0.5) * 1.1;
        const dist = RZ.rand(10, 128);
        const bx = x + Math.cos(a) * dist;
        const by = RZ.clamp(y + Math.sin(a) * dist + RZ.rand(-8, 42), 34, 668);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(210,18,52,0.82)' : 'rgba(135,8,34,0.72)';
        const r = RZ.rand(2, 6.5);
        ctx.beginPath();
        ctx.ellipse(bx, by, r * 1.4, r * 0.85, a, 0, Math.PI * 2);
        ctx.fill();
      }
      // Floor pool streak directly beneath
      ctx.fillStyle = 'rgba(155,10,36,0.78)';
      ctx.fillRect(x - RZ.rand(18, 34), 650, RZ.rand(36, 72), 5);
    }

    killPlayer(reason) {
      if (this.dead || this.cleared) return;
      this.dead = true;
      this.deaths++;
      this.slowmoActive = false;
      this.shake = 20;
      this.flash = 0.5;
      this.flashColor = '#ff2952';
      if (RZ.audio) RZ.audio.sfx('death');
      this.stampBlood(this.player.x + 9, this.player.y + 20, -this.player.facing, -0.3, 24);
      this.replay.startRewind(() => {
        this.restartRoom();
      }, reason === 'LASER GRID' ? 'SL-09 // VAPORIZED.' : undefined);
    }

    // ---------- ENEMY & BOSS AI ----------
    updateEnemies(dt) {
      const p = this.player;
      const px = p.x + p.w * 0.5;
      const py = p.y + p.h * 0.5;
      const blockers = this.getBlockingRects(true);

      for (const e of this.enemies) {
        if (!e.alive) continue;
        e.alertIcon = Math.max(0, e.alertIcon - dt);
        e.invuln = Math.max(0, e.invuln - dt);
        e.attackCd = Math.max(0, e.attackCd - dt);

        const ex = e.x + e.w * 0.5;
        const ey = e.y + e.h * 0.45;
        const dPlayer = RZ.dist(ex, ey, px, py);

        // Stun recovery
        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          e.vx *= Math.pow(0.08, dt);
          this.stepEnemyPhysics(e, dt, blockers);
          continue;
        }

        // Boss AI routes
        if (e.type === 'boss_roux') {
          this.updateRouxBoss(e, dt, px, py, blockers);
          continue;
        }
        if (e.type === 'boss_mercer') {
          this.updateMercerBoss(e, dt, px, py, blockers);
          continue;
        }

        // Vision alert
        if (!e.alerted && dPlayer < (e.type === 'sniper' ? 980 : 520)) {
          const facingPlayer = (e.dir > 0 && px > ex) || (e.dir < 0 && px < ex) || dPlayer < 130;
          if (facingPlayer && this.lineOfSight(ex, ey, px, py)) {
            e.alerted = true;
            e.alertIcon = 0.8;
            if (RZ.audio) RZ.audio.sfx('alert');
          }
        }

        // Patrol when idle
        if (!e.alerted) {
          const speed = 58;
          e.vx = e.dir * speed;
          if (ex <= e.patrol[0]) e.dir = 1;
          if (ex >= e.patrol[1]) e.dir = -1;
          this.stepEnemyPhysics(e, dt, blockers);
          continue;
        }

        e.dir = px >= ex ? 1 : -1;

        // Combat behavior per archetype
        if (e.type === 'gunner' || e.type === 'shotgun' || e.type === 'sniper') {
          e.vx *= 0.82;
          if (e.aimTimer > 0) {
            e.aimTimer -= dt;
            e.aimTarget = { x: px, y: py };
            if (e.aimTimer <= 0) {
              this.fireEnemyWeapon(e, px, py);
              e.aimTarget = null;
              e.attackCd = e.type === 'sniper' ? 1.75 : e.type === 'shotgun' ? 1.45 : 1.05;
            }
          } else if (e.attackCd <= 0 && this.lineOfSight(ex, ey, px, py)) {
            e.aimTimer = e.type === 'sniper' ? 0.88 : e.type === 'shotgun' ? 0.72 : 0.56;
            e.aimTarget = { x: px, y: py };
          }
        } else if (e.type === 'assassin') {
          if (e.dashTimer > 0) {
            e.dashTimer -= dt;
            e.vx = e.dashVx;
            e.vy = e.dashVy;
            if (RZ.rectsOverlap(e, p) && p.rolling <= 0) {
              this.killPlayer('BLADE');
            }
          } else if (e.dashTelegraph > 0) {
            e.dashTelegraph -= dt;
            e.vx = 0;
            if (e.dashTelegraph <= 0) {
              const ang = Math.atan2(e.dashTarget.y - ey, e.dashTarget.x - ex);
              e.dashVx = Math.cos(ang) * 760;
              e.dashVy = Math.sin(ang) * 320;
              e.dashTimer = 0.22;
              e.attackTelegraph = 0.22;
              e.attackCd = 1.6;
              if (RZ.audio) RZ.audio.sfx('slash');
            }
          } else if (e.attackCd <= 0 && dPlayer < 360 && this.lineOfSight(ex, ey, px, py)) {
            e.dashTelegraph = 0.42;
            e.dashTarget = { x: px, y: py };
          } else {
            e.vx = e.dir * (dPlayer > 170 ? 155 : 60);
          }
        } else {
          // grunt & shield rush
          if (e.attackTelegraph > 0) {
            e.attackTelegraph -= dt;
            e.vx = e.dir * 85;
            if (e.attackTelegraph <= 0) {
              if (dPlayer < 58 && p.rolling <= 0) this.killPlayer('MELEE');
              e.attackCd = 0.9;
            }
          } else if (dPlayer < 54 && e.attackCd <= 0) {
            e.attackTelegraph = 0.28;
          } else {
            const spd = e.type === 'shield' ? 92 : 168;
            e.vx = dPlayer > 44 ? e.dir * spd : 0;
          }
        }

        this.stepEnemyPhysics(e, dt, blockers);
      }
    }

    updateRouxBoss(e, dt, px, py, blockers) {
      const ex = e.x + e.w * 0.5;
      const ey = e.y + e.h * 0.45;
      e.dir = px >= ex ? 1 : -1;

      if (e.dashTimer > 0) {
        e.dashTimer -= dt;
        e.vx = e.dashVx; e.vy = e.dashVy;
        if (RZ.rectsOverlap(e, this.player) && this.player.rolling <= 0) {
          this.killPlayer('ROUX');
        }
        this.stepEnemyPhysics(e, dt, blockers);
        return;
      }

      if (e.dashTelegraph > 0) {
        e.dashTelegraph -= dt;
        e.vx = 0;
        if (e.dashTelegraph <= 0) {
          const ang = Math.atan2(e.dashTarget.y - ey, e.dashTarget.x - ex);
          e.dashVx = Math.cos(ang) * 860;
          e.dashVy = Math.sin(ang) * 280;
          e.dashTimer = 0.26;
          e.attackTelegraph = 0.26;
          if (RZ.audio) RZ.audio.sfx('slash');
        }
        this.stepEnemyPhysics(e, dt, blockers);
        return;
      }

      e.vx = RZ.lerp(e.vx, e.dir * 120, Math.min(1, dt * 6));
      if (e.attackCd <= 0) {
        e.bossCycle = (e.bossCycle + 1) % 3;
        if (e.bossCycle === 1 || e.bossCycle === 2) {
          // Blink-slash dash (parryable!)
          e.dashTelegraph = 0.46;
          e.dashTarget = { x: px, y: py };
          e.attackCd = 1.65;
        } else {
          // Triple deflectable throwing knives fan!
          const base = Math.atan2(py - ey, px - ex);
          for (const off of [-0.18, 0, 0.18]) {
            this.bullets.push({
              x: ex, y: ey, vx: Math.cos(base + off) * 560, vy: Math.sin(base + off) * 560,
              r: 6, deflected: false, color: '#ff5b7c', owner: e.id, life: 2.8
            });
          }
          if (RZ.audio) RZ.audio.sfx('throw');
          e.vy = -420;
          e.attackCd = 1.5;
        }
      }
      this.stepEnemyPhysics(e, dt, blockers);
    }

    updateMercerBoss(e, dt, px, py, blockers) {
      const ex = e.x + e.w * 0.5;
      const ey = e.y + e.h * 0.45;
      e.dir = px >= ex ? 1 : -1;

      if (e.dashTimer > 0) {
        e.dashTimer -= dt;
        e.vx = e.dashVx; e.vy = e.dashVy;
        if (RZ.rectsOverlap(e, this.player) && this.player.rolling <= 0) {
          this.killPlayer('MERCER');
        }
        this.stepEnemyPhysics(e, dt, blockers);
        return;
      }

      if (e.dashTelegraph > 0) {
        e.dashTelegraph -= dt;
        e.vx = 0;
        if (e.dashTelegraph <= 0) {
          const ang = Math.atan2(e.dashTarget.y - ey, e.dashTarget.x - ex);
          e.dashVx = Math.cos(ang) * 900;
          e.dashVy = Math.sin(ang) * 320;
          e.dashTimer = 0.25;
          e.attackTelegraph = 0.25;
          if (RZ.audio) RZ.audio.sfx('slash');
        }
        this.stepEnemyPhysics(e, dt, blockers);
        return;
      }

      e.vx = RZ.lerp(e.vx, e.dir * 85, Math.min(1, dt * 4));
      if (e.attackCd <= 0) {
        e.bossCycle = (e.bossCycle + 1) % 3;
        if (e.bossCycle === 0) {
          // Spawn 2 crimson Phantom Echo clones — slash one to counter-blast Mercer!
          for (const side of [-1, 1]) {
            const cx = RZ.clamp(px + side * 190, 90, W - 90);
            this.echoes.push({ x: cx, y: 652, timer: 1.0, fired: false, dir: px > cx ? 1 : -1 });
          }
          this.floaters.push({ x: ex, y: e.y - 24, text: 'ECHOES!', color: '#ff2952', life: 0.8 });
          e.attackCd = 1.9;
        } else if (e.bossCycle === 1) {
          // Fan of 4 deflectable SL-09 glowing darts!
          const base = Math.atan2(py - ey, px - ex);
          for (const off of [-0.24, -0.08, 0.08, 0.24]) {
            this.bullets.push({
              x: ex, y: ey, vx: Math.cos(base + off) * 590, vy: Math.sin(base + off) * 590,
              r: 6, deflected: false, color: '#ffbe40', owner: e.id, life: 2.8
            });
          }
          if (RZ.audio) RZ.audio.sfx('gun');
          e.attackCd = 1.55;
        } else {
          // Blazing Chronos Blink-Slash (parryable!)
          e.dashTelegraph = 0.44;
          e.dashTarget = { x: px, y: py };
          e.attackCd = 1.5;
        }
      }
      this.stepEnemyPhysics(e, dt, blockers);
    }

    updateEchoes(dt) {
      const px = this.player.x + 9;
      const py = this.player.y + 21;
      for (let i = this.echoes.length - 1; i >= 0; i--) {
        const ec = this.echoes[i];
        ec.timer -= dt;
        if (ec.timer <= 0 && !ec.fired) {
          ec.fired = true;
          const a = Math.atan2(py - (ec.y - 24), px - ec.x);
          this.bullets.push({
            x: ec.x, y: ec.y - 24, vx: Math.cos(a) * 680, vy: Math.sin(a) * 680,
            r: 5, deflected: false, color: '#ff2952', owner: -99, life: 2.4
          });
          if (RZ.audio) RZ.audio.sfx('gun');
          this.echoes.splice(i, 1);
        }
      }
    }

    fireEnemyWeapon(e, px, py) {
      const ex = e.x + e.w * 0.5 + e.dir * 14;
      const ey = e.y + 18;
      const base = Math.atan2(py - ey, px - ex);
      if (e.type === 'shotgun') {
        if (RZ.audio) RZ.audio.sfx('shotgun');
        for (const off of [-0.18, -0.09, 0, 0.09, 0.18]) {
          this.bullets.push({
            x: ex, y: ey, vx: Math.cos(base + off) * 560, vy: Math.sin(base + off) * 560,
            r: 4.5, deflected: false, color: '#ff9642', owner: e.id, life: 1.5
          });
        }
      } else if (e.type === 'sniper') {
        if (RZ.audio) RZ.audio.sfx('sniper');
        this.bullets.push({
          x: ex, y: ey, vx: Math.cos(base) * 1020, vy: Math.sin(base) * 1020,
          r: 5.5, deflected: false, color: '#ff2952', owner: e.id, life: 2.2
        });
      } else {
        if (RZ.audio) RZ.audio.sfx('gun');
        this.bullets.push({
          x: ex, y: ey, vx: Math.cos(base) * 660, vy: Math.sin(base) * 660,
          r: 4.5, deflected: false, color: '#ffbe40', owner: e.id, life: 2.4
        });
      }
      this.spawnSparks(ex, ey, 6, '#ffbe40');
      this.alertNearby(ex, ey, 500);
    }

    stepEnemyPhysics(e, dt, blockers) {
      e.vy += P.GRAVITY * dt;
      if (e.vy > P.MAX_FALL) e.vy = P.MAX_FALL;

      e.x += e.vx * dt;
      for (const b of blockers) {
        if (RZ.rectsOverlap(e, b)) {
          if (e.vx > 0) e.x = b.x - e.w;
          else if (e.vx < 0) e.x = b.x + b.w;
          e.vx = 0;
          if (!e.alerted) e.dir *= -1;
        }
      }

      const prevBottom = e.y + e.h;
      e.y += e.vy * dt;
      e.onGround = false;
      for (const b of blockers) {
        if (RZ.rectsOverlap(e, b)) {
          if (e.vy > 0) { e.y = b.y - e.h; e.vy = 0; e.onGround = true; }
          else if (e.vy < 0) { e.y = b.y + b.h; e.vy = 0; }
        }
      }
      if (e.vy >= 0) {
        for (const o of this.oneWays) {
          if (e.x + e.w > o.x && e.x < o.x + o.w && prevBottom <= o.y + 8 && e.y + e.h >= o.y) {
            e.y = o.y - e.h; e.vy = 0; e.onGround = true;
          }
        }
      }
    }

    updateBullets(dt) {
      const blockers = this.getBlockingRects(true);
      const p = this.player;

      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 0 || b.y > H) {
          this.bullets.splice(i, 1);
          continue;
        }

        // Shatter glass panes
        for (const g of this.glass) {
          if (!g.broken && b.x > g.x && b.x < g.x + g.w && b.y > g.y && b.y < g.y + g.h) {
            this.shatterGlass(g, b.vx >= 0 ? 1 : -1);
          }
        }

        // Detonate barrels
        let removed = false;
        for (const br of this.barrels) {
          if (br.alive && b.x > br.x && b.x < br.x + br.w && b.y > br.y && b.y < br.y + br.h) {
            this.explodeBarrel(br);
            this.bullets.splice(i, 1);
            removed = true;
            break;
          }
        }
        if (removed) continue;

        // Solid walls
        for (const w of blockers) {
          if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
            this.spawnSparks(b.x, b.y, 5, b.color);
            this.bullets.splice(i, 1);
            removed = true;
            break;
          }
        }
        if (removed) continue;

        // Hits
        if (b.deflected) {
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (b.x > e.x - 6 && b.x < e.x + e.w + 6 && b.y > e.y - 6 && b.y < e.y + e.h + 6) {
              if (e.isBoss) this.damageBoss(e, b.x, b.y, 'DEFLECT');
              else this.killEnemy(e, Math.sign(b.vx), Math.sign(b.vy) * 0.25);
              this.bullets.splice(i, 1);
              break;
            }
          }
        } else {
          if (p.rolling <= 0 && b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y < p.y + p.h) {
            this.bullets.splice(i, 1);
            this.killPlayer('BULLET');
            return;
          }
        }
      }
    }

    updateThrown(dt) {
      const blockers = this.getBlockingRects(true);
      for (let i = this.thrown.length - 1; i >= 0; i--) {
        const th = this.thrown[i];
        th.vy += 420 * dt;
        th.x += th.vx * dt;
        th.y += th.vy * dt;
        th.rot += 16 * dt;
        th.life -= dt;

        let gone = false;
        for (const br of this.barrels) {
          if (br.alive && th.x > br.x && th.x < br.x + br.w && th.y > br.y && th.y < br.y + br.h) {
            this.explodeBarrel(br); gone = true; break;
          }
        }
        if (!gone) {
          for (const g of this.glass) {
            if (!g.broken && th.x > g.x && th.x < g.x + g.w && th.y > g.y && th.y < g.y + g.h) {
              this.shatterGlass(g, th.vx >= 0 ? 1 : -1);
            }
          }
        }
        if (!gone) {
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (th.x > e.x - 6 && th.x < e.x + e.w + 6 && th.y > e.y - 6 && th.y < e.y + e.h + 6) {
              this.styleHits++;
              if (e.isBoss) this.damageBoss(e, th.x, th.y, 'IMPACT');
              else {
                this.killEnemy(e, Math.sign(th.vx), -0.35);
                this.floaters.push({ x: e.x + 10, y: e.y - 16, text: 'THROW KO!', color: '#ffbe40', life: 0.75 });
              }
              if (RZ.audio) RZ.audio.sfx('glass');
              gone = true;
              break;
            }
          }
        }
        if (!gone) {
          for (const b of blockers) {
            if (th.x > b.x && th.x < b.x + b.w && th.y > b.y && th.y < b.y + b.h) {
              this.spawnSparks(th.x, th.y, 10, '#ffbe40');
              if (RZ.audio) RZ.audio.sfx(th.type === 'bottle' || th.type === 'vial' ? 'glass' : 'clash');
              gone = true; break;
            }
          }
        }
        if (gone || th.life <= 0) this.thrown.splice(i, 1);
      }
    }

    updateFX(dt) {
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.vy += 420 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        r.r = RZ.lerp(r.r, r.maxR, Math.min(1, dt * 16));
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const fl = this.floaters[i];
        fl.y -= 34 * dt;
        fl.life -= dt;
        if (fl.life <= 0) this.floaters.splice(i, 1);
      }
    }

    spawnParticle(x, y, vx, vy, life, size, color) {
      this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color });
    }

    spawnSparks(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = RZ.rand(90, 420);
        this.spawnParticle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, RZ.rand(0.14, 0.36), RZ.rand(1.8, 3.6), color);
      }
    }

    spawnDust(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        this.spawnParticle(x + RZ.rand(-8, 8), y - 2, RZ.rand(-70, 70), RZ.rand(-90, -20), 0.25, RZ.rand(2, 4), color);
      }
    }

    getNearestInteractable() {
      if (!this.level || !this.level.hub || !this.level.interactables) return null;
      const cx = this.player.x + this.player.w * 0.5;
      for (const it of this.level.interactables) {
        if (Math.abs(cx - (it.x + it.w * 0.5)) < 78) return it;
      }
      return null;
    }

    checkRoomState(input) {
      if (this.level.hub) {
        const near = this.getNearestInteractable();
        if (near && (input.wasPressed('KeyE') || input.wasPressed('Enter'))) {
          if (this.cb.onHubInteract) this.cb.onHubInteract(near);
        }
        return;
      }

      const aliveCount = this.enemies.filter((e) => e.alive).length;
      if (aliveCount === 0 && !this.cleared) {
        // Boss rooms clear immediately upon defeating the boss!
        const ez = this.level.exitZone;
        const inExit = !ez || RZ.rectsOverlap(this.player, ez) || this.level.bossRoom;
        if (inExit) {
          this.cleared = true;
          this.slowmoActive = false;
          if (RZ.audio) RZ.audio.sfx('clear');
          if (this.cb.onRoomCleared) {
            this.cb.onRoomCleared({
              level: this.level,
              time: this.runTime,
              deaths: this.deaths,
              deflects: this.deflects,
              style: this.styleHits
            });
          }
        }
      }
    }

    applySnapshotToVisuals(snap) {
      this._snap = snap;
      if (snap.doors) {
        snap.doors.forEach((d, i) => {
          if (this.doors[i]) { this.doors[i].open = d.open; this.doors[i].broken = d.broken; }
        });
      }
      if (snap.barrels) {
        snap.barrels.forEach((b, i) => { if (this.barrels[i]) this.barrels[i].alive = b.alive; });
      }
      if (snap.glass) {
        snap.glass.forEach((g, i) => { if (this.glass[i]) this.glass[i].broken = g.broken; });
      }
    }

    computeRank() {
      let score = 100 - this.deaths * 20 - Math.max(0, this.runTime - 18) * 1.4 + this.deflects * 8 + this.styleHits * 6;
      if (this.deaths === 0 && score >= 95) return 'S+';
      if (score >= 82) return 'S';
      if (score >= 64) return 'A';
      if (score >= 46) return 'B';
      return 'C';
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
      // Screen shake + subtle VHS jitter during playback
      if (this.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      } else if (isReplay) {
        ctx.translate((Math.random() - 0.5) * (this.replay.mode === 'rewind' ? 8 : 1.5), 0);
      }

      // 1. Background & rain
      RZ.drawEnvironment(ctx, this.level, this.time, this.rainDrops, this.lightningFlash);

      // 2. Persistent decal layer (blood splatters, scorch craters, glass shards)
      ctx.drawImage(this.decalCanvas, 0, 0);

      // 3. Solid architecture & riveted one-way catwalks (crisp figure/ground separation!)
      for (const s of this.solids) {
        ctx.fillStyle = s.kind === 'floor' ? pal.floor : pal.wall;
        ctx.fillRect(s.x, s.y, s.w, s.h);
        // Subtle inner concrete bevel
        ctx.strokeStyle = lightMode ? 'rgba(40,32,36,0.28)' : 'rgba(180,210,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
        // Crisp bright lit walking edge!
        ctx.fillStyle = s.kind === 'floor' ? pal.accent : pal.wallEdge;
        ctx.fillRect(s.x, s.y, s.w, s.kind === 'floor' ? 4 : 3);
      }
      for (const o of this.oneWays) {
        ctx.fillStyle = lightMode ? '#2b2430' : '#1b2438';
        ctx.fillRect(o.x, o.y, o.w, 12);
        // Cross-bracing steel girder lines
        ctx.strokeStyle = lightMode ? 'rgba(255,255,255,0.2)' : 'rgba(155,205,245,0.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let gx = o.x + 8; gx < o.x + o.w - 10; gx += 18) {
          ctx.moveTo(gx, o.y + 3); ctx.lineTo(gx + 12, o.y + 11);
        }
        ctx.stroke();
        ctx.fillStyle = pal.accent;
        ctx.fillRect(o.x, o.y, o.w, 3);
      }

      // 4. Kickable doors with crisp frame & lock keypad
      for (const d of this.doors) {
        if (d.broken) {
          ctx.fillStyle = 'rgba(150,104,68,0.52)';
          ctx.fillRect(d.x + d.openDir * 14, d.y + d.h - 10, 44, 8);
          continue;
        }
        ctx.fillStyle = lightMode ? '#5b3f4a' : '#7a4a2b';
        ctx.strokeStyle = '#ffbe40';
        ctx.lineWidth = 2;
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = '#46ffd0';
        ctx.fillRect(d.x + 4, d.y + d.h * 0.48, d.w - 8, 6);
      }

      // 5. Shatterable glass panes with bright diagonal sheen
      for (const g of this.glass) {
        if (g.broken) continue;
        ctx.fillStyle = lightMode ? 'rgba(50,150,205,0.24)' : 'rgba(130,225,255,0.22)';
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = lightMode ? 'rgba(20,90,140,0.68)' : 'rgba(205,248,255,0.85)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        // Diagonal gleam stripes
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        for (let gy = g.y + 18; gy < g.y + g.h - 20; gy += 56) {
          ctx.fillRect(g.x + 2, gy, g.w - 4, 10);
        }
      }

      // 6. Lasers
      for (const l of this.lasers) {
        if (l.active) {
          ctx.save();
          ctx.fillStyle = '#ff1e4a';
          ctx.shadowColor = '#ff1e4a';
          ctx.shadowBlur = 16;
          ctx.fillRect(l.x, l.y, l.w, l.h);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(l.x + 2, l.y, Math.max(1, l.w - 4), l.h);
          ctx.restore();
        } else if (l.warning) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,41,82,0.55)';
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(l.x + 3, l.y); ctx.lineTo(l.x + 3, l.y + l.h); ctx.stroke();
          ctx.restore();
        }
      }

      // 7. Explosive red barrels
      for (const br of this.barrels) {
        if (!br.alive) continue;
        ctx.fillStyle = '#cc1b35';
        ctx.fillRect(br.x, br.y, br.w, br.h);
        ctx.fillStyle = '#ffbe40';
        ctx.fillRect(br.x, br.y + 12, br.w, 6);
        ctx.fillStyle = '#ff6b7c';
        ctx.fillRect(br.x + 3, br.y + 2, 5, br.h - 4);
      }

      // 8. Pick-up throwables
      for (const pr of this.props) {
        if (pr.taken) continue;
        const bob = Math.sin(this.time * 4 + pr.id) * 3;
        ctx.save();
        ctx.translate(pr.x, pr.y + bob);
        ctx.shadowColor = '#ffbe40'; ctx.shadowBlur = 10;
        ctx.fillStyle = pr.type === 'vial' ? '#2cf3e9' : pr.type === 'cleaver' ? '#dce8f2' : '#ffbe40';
        if (pr.type === 'bottle') ctx.fillRect(-4, -8, 8, 14);
        else if (pr.type === 'vial') ctx.fillRect(-3.5, -9, 7, 15);
        else if (pr.type === 'cleaver') ctx.fillRect(-6, -7, 12, 10);
        else { ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(8, -2); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }

      // 9. Mercer Echo clones
      for (const ec of this.echoes) {
        ctx.save();
        ctx.globalAlpha = 0.55 + Math.sin(this.time * 30) * 0.25;
        ctx.fillStyle = '#ff2952';
        ctx.fillRect(ec.x - 10, ec.y - 46, 20, 46);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
        ctx.strokeRect(ec.x - 10, ec.y - 46, 20, 46);
        ctx.restore();
      }

      // 10. Entities (snapshot during replay/rewind OR live!)
      const enemiesToDraw = snap ? snap.enemies : this.enemies;
      for (const e of enemiesToDraw) RZ.drawEnemy(ctx, e, this.time, lightMode);

      const playerToDraw = snap ? snap.p : this.player;
      RZ.drawPlayer(ctx, playerToDraw, this.time, lightMode);

      // 11. Slashes
      const slashesToDraw = snap ? snap.slashes : this.slashes;
      for (const s of slashesToDraw) {
        const alpha = s.life / s.maxLife;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 22;
        ctx.lineWidth = 14 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.range * 0.72, -1.05, 1.05);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4 * alpha;
        ctx.beginPath();
        ctx.arc(0, 0, s.range * 0.74, -0.95, 0.95);
        ctx.stroke();
        ctx.restore();
      }

      // 12. Bullets & Trails
      const bulletsToDraw = snap ? snap.bullets : this.bullets;
      for (const b of bulletsToDraw) {
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = b.deflected ? 5 : 3;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.032, b.y - b.vy * 0.032);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.deflected ? 4 : 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 13. Thrown props
      for (const th of this.thrown) {
        ctx.save();
        ctx.translate(th.x, th.y);
        ctx.rotate(th.rot);
        ctx.fillStyle = '#ffbe40';
        ctx.fillRect(-7, -3, 14, 6);
        ctx.restore();
      }

      // 14. Shockwave rings, particles & comic popups
      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.life * 3);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size);
        ctx.restore();
      }
      for (const fl of this.floaters) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, fl.life * 2);
        ctx.font = '900 13px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = fl.color;
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 6;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      // 15. Hub labels & Exit Beacon
      if (this.level.hub && this.level.interactables) {
        for (const it of this.level.interactables) {
          const glow = 0.65 + 0.3 * Math.sin(this.time * 4 + it.x);
          ctx.save();
          ctx.globalAlpha = glow;
          ctx.fillStyle = '#ffbe40';
          ctx.font = 'bold 11px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(it.id === 'mina' ? '\u25BC 4A' : '\u25BC', it.x + it.w * 0.5, 515);
          ctx.restore();
        }
      } else if (!this.level.bossRoom && this.enemies.every((e) => !e.alive) && this.level.exitZone) {
        const ez = this.level.exitZone;
        const pulse = 0.22 + 0.16 * Math.sin(this.time * 8);
        ctx.fillStyle = `rgba(44,243,233,${pulse})`;
        ctx.fillRect(ez.x, ez.y, ez.w, ez.h);
      }

      // Notice banner (e.g., looking out Apt 4B window)
      if (this.roomNotice) {
        ctx.save();
        ctx.fillStyle = 'rgba(8,7,17,0.88)';
        ctx.fillRect(W * 0.5 - 300, 96, 600, 44);
        ctx.strokeStyle = this.roomNotice.color || '#2cf3e9';
        ctx.strokeRect(W * 0.5 - 300, 96, 600, 44);
        ctx.fillStyle = '#f5ece6';
        ctx.font = '14px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.roomNotice.text, W * 0.5, 123);
        ctx.restore();
      }

      // Impact flash
      if (this.flash > 0.01) {
        ctx.fillStyle = RZ.rgba(this.flashColor, this.flash * 0.42);
        ctx.fillRect(0, 0, W, H);
      }

      // VHS tracking artifacts during rewind / replay
      if (isReplay) {
        this.replay.drawVHSArtifacts(ctx, this.time, this.replay.mode === 'rewind');
      } else if (input && !this.level.hub) {
        // Crisp Katana ZERO live aim reticle & slash direction indicator
        const mx = input.mouseX, my = input.mouseY;
        const rc = this.slowmoActive ? '#ff2952' : '#2cf3e9';
        ctx.save();
        ctx.strokeStyle = rc;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mx - 17, my); ctx.lineTo(mx - 7, my);
        ctx.moveTo(mx + 7, my); ctx.lineTo(mx + 17, my);
        ctx.moveTo(mx, my - 17); ctx.lineTo(mx, my - 7);
        ctx.moveTo(mx, my + 7); ctx.lineTo(mx, my + 17);
        ctx.stroke();
        // Faint dashed aim line from Kai toward cursor
        const px = this.player.x + this.player.w * 0.5;
        const py = this.player.y + this.player.h * 0.45;
        const ang = Math.atan2(my - py, mx - px);
        ctx.globalAlpha = this.slowmoActive ? 0.55 : 0.25;
        ctx.setLineDash([4, 6]);
        ctx.beginPath(); ctx.moveTo(px + Math.cos(ang) * 28, py + Math.sin(ang) * 28); ctx.lineTo(mx, my); ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  RZ.GameEngine = GameEngine;
})((window.RZ = window.RZ || {}));
