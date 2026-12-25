// REDSHIFT // VHS Death Rewind & 1.0x Real-Speed Security Cam Replay Buffer
(function (RZ) {
  'use strict';

  const SAMPLE_INTERVAL = 1 / 30;
  const MAX_FRAMES = 3600; // up to 2 minutes of simulation at 30fps

  class ReplaySystem {
    constructor() {
      this.frames = [];
      this.accum = 0;
      this.mode = 'idle'; // idle | rewind | replay
      this.cursor = 0;
      this.rewindSpeed = 120;
      this.simTime = 0;
      this.onFinish = null;
      this.message = '';
    }

    reset() {
      this.frames.length = 0;
      this.accum = 0;
      this.simTime = 0;
      this.mode = 'idle';
      this.cursor = 0;
      this.onFinish = null;
    }

    record(worldDt, engine) {
      if (this.mode !== 'idle') return;
      this.simTime += worldDt;
      this.accum += worldDt;
      if (this.accum < SAMPLE_INTERVAL) return;
      this.accum -= SAMPLE_INTERVAL;
      if (this.frames.length >= MAX_FRAMES) this.frames.shift();

      const p = engine.player;
      this.frames.push({
        t: this.simTime,
        p: {
          x: p.x, y: p.y, w: p.w, h: p.h, vx: p.vx,
          facing: p.facing, rolling: p.rolling,
          slashTimer: p.slashTimer, slashAngle: p.slashAngle,
          scarf: p.scarf.map((n) => ({ x: n.x, y: n.y }))
        },
        enemies: engine.enemies
          .filter((e) => e.alive)
          .map((e) => ({
            type: e.type, x: e.x, y: e.y, w: e.w, h: e.h, dir: e.dir, vx: e.vx,
            alive: true, seed: e.seed,
            aimTimer: e.aimTimer,
            aimTarget: e.aimTarget ? { x: e.aimTarget.x, y: e.aimTarget.y } : null,
            attackTelegraph: e.attackTelegraph,
            dashTelegraph: e.dashTelegraph,
            dashTarget: e.dashTarget ? { x: e.dashTarget.x, y: e.dashTarget.y } : null,
            stunTimer: e.stunTimer,
            alertIcon: e.alertIcon
          })),
        bullets: engine.bullets.map((b) => ({
          x: b.x, y: b.y, vx: b.vx, vy: b.vy, deflected: b.deflected, color: b.color, r: b.r
        })),
        slashes: engine.slashes.map((s) => ({
          x: s.x, y: s.y, angle: s.angle, range: s.range, life: s.life, maxLife: s.maxLife, color: s.color
        })),
        doors: engine.doors.map((d) => ({ open: d.open, broken: d.broken })),
        barrels: engine.barrels.map((b) => ({ alive: b.alive })),
        glass: engine.glass.map((g) => ({ broken: g.broken }))
      });
    }

    startRewind(onFinish, customMsg) {
      const msgs = [
        "NO. THAT WON'T WORK.",
        'SIGNAL LOST — REWINDING.',
        'TRY A DIFFERENT TIMELINE.',
        'SL-09 SIMULATION FAILED.'
      ];
      this.message = customMsg || RZ.choose(msgs);
      this.mode = 'rewind';
      this.cursor = Math.max(0, this.frames.length - 1);
      // Rewind in ~0.72 seconds regardless of frame count
      this.rewindSpeed = Math.max(24, this.frames.length / 0.72);
      this.onFinish = onFinish;
      if (RZ.audio) RZ.audio.sfx('rewind');
    }

    startReplay(onFinish, customMsg) {
      this.message = customMsg || 'YES. THAT SHOULD WORK.';
      this.mode = 'replay';
      this.cursor = 0;
      this.onFinish = onFinish;
    }

    finishNow() {
      const cb = this.onFinish;
      this.mode = 'idle';
      this.onFinish = null;
      if (cb) cb();
    }

    update(realDt) {
      if (this.mode === 'idle') return null;
      if (this.frames.length === 0) {
        this.finishNow();
        return null;
      }
      if (this.mode === 'rewind') {
        this.cursor -= this.rewindSpeed * realDt;
        if (this.cursor <= 0) {
          this.cursor = 0;
          this.finishNow();
        }
      } else if (this.mode === 'replay') {
        this.cursor += 30 * realDt; // True 1.0x real speed!
        if (this.cursor >= this.frames.length) {
          this.finishNow();
          return this.frames[this.frames.length - 1];
        }
      }
      return this.frames[RZ.clamp(Math.floor(this.cursor), 0, this.frames.length - 1)];
    }

    drawVHSArtifacts(ctx, time, isRewind) {
      const W = RZ.W;
      const H = RZ.H;
      ctx.save();

      // Subtle tint wash
      ctx.fillStyle = isRewind ? 'rgba(255,32,74,0.14)' : 'rgba(20,28,38,0.08)';
      ctx.fillRect(0, 0, W, H);

      // Horizontal tracking tear bars
      const bands = isRewind ? 7 : 3;
      for (let i = 0; i < bands; i++) {
        const y = ((time * (isRewind ? 900 : 120) + i * 119) % H);
        ctx.fillStyle = isRewind ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)';
        ctx.fillRect(0, y, W, isRewind ? 4 + (i % 3) * 3 : 2);
      }

      // Film grain / snow specks
      const specks = isRewind ? 140 : 40;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < specks; i++) {
        const x = Math.random() * W;
        const y = Math.random() * H;
        ctx.fillRect(x, y, Math.random() * 14 + 2, 1.5);
      }

      // Corner chromatic bars on rewind
      if (isRewind) {
        ctx.fillStyle = 'rgba(44,243,233,0.14)';
        ctx.fillRect(0, 0, 14, H);
        ctx.fillStyle = 'rgba(255,41,82,0.16)';
        ctx.fillRect(W - 14, 0, 14, H);
      }

      ctx.restore();
    }
  }

  RZ.ReplaySystem = ReplaySystem;
})((window.RZ = window.RZ || {}));
