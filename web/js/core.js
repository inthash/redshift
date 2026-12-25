// REDSHIFT // Core constants, math, input, and persistent archive state
(function (RZ) {
  'use strict';

  RZ.W = 1280;
  RZ.H = 720;

  RZ.PHYSICS = {
    GRAVITY: 1520,
    MAX_FALL: 920,
    RUN_SPEED: 325,
    GROUND_ACCEL: 2900,
    GROUND_DECEL: 2600,
    AIR_ACCEL: 2100,
    AIR_DECEL: 1100,
    JUMP_VEL: -600,
    WALL_SLIDE_MAX: 155,
    WALL_JUMP_X: 390,
    WALL_JUMP_Y: -575,
    ROLL_SPEED: 520,
    ROLL_TIME: 0.25,
    ROLL_COOLDOWN: 0.34,
    SLASH_RANGE: 86,
    DEFLECT_RANGE: 102,
    SLASH_HALF_ANGLE: 1.18,
    SLASH_ACTIVE: 0.12,
    SLASH_COOLDOWN: 0.19,
    SLASH_LUNGE: 520,
    SLAM_SPEED: 820,
    COYOTE_TIME: 0.12,
    JUMP_BUFFER: 0.125,
    CHRONO_MAX: 100,
    CHRONO_DRAIN: 30,     // per real-ish sec while active
    CHRONO_REGEN: 18,
    SLOWMO_SCALE: 0.24,
    PLAYER_W: 18,
    PLAYER_H: 42
  };

  RZ.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  RZ.lerp = (a, b, t) => a + (b - a) * t;
  RZ.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  RZ.rand = (lo, hi) => lo + Math.random() * (hi - lo);
  RZ.randInt = (lo, hi) => Math.floor(lo + Math.random() * (hi - lo + 1));
  RZ.choose = (arr) => arr[Math.floor(Math.random() * arr.length)];
  RZ.angleDiff = (a, b) => {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  RZ.rectsOverlap = (a, b) =>
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  RZ.formatTime = (sec) => {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s - m * 60;
    return `${String(m).padStart(2, '0')}:${r.toFixed(1).padStart(4, '0')}`;
  };

  RZ.formatTimecode = (sec) => {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const whole = Math.floor(s % 60);
    const fr = Math.floor((s % 1) * 30);
    return `${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
  };

  RZ.hexToRgb = (hex) => {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.replace(/(.)/g, '$1$1') : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  RZ.rgba = (hex, a) => {
    const [r, g, b] = RZ.hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  };

  // Persistent save data (flags, unlocked tapes, best ranks)
  const SAVE_KEY = 'redshift_sl09_save_v1';
  const defaultSave = () => ({
    unlockedUpTo: 1,
    lastNode: null,
    ranks: {},      // roomId -> { rank, time, deaths }
    flags: {},      // story flags across sessions
    crt: true,
    muted: false,
    endingSeen: {}
  });

  RZ.loadSave = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      return Object.assign(defaultSave(), JSON.parse(raw));
    } catch (_) {
      return defaultSave();
    }
  };

  RZ.save = RZ.loadSave();
  RZ.persistSave = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(RZ.save));
    } catch (_) {
      // Ignore storage errors (private mode / file:// restrictions)
    }
  };

  // Unified Input Manager
  class Input {
    constructor(canvas) {
      this.canvas = canvas;
      this.keys = new Set();
      this.pressed = new Set();
      this.mouseX = RZ.W * 0.65;
      this.mouseY = RZ.H * 0.5;
      this.mouseLeft = false;
      this.mouseLeftPressed = false;
      this.mouseRight = false;
      this.mouseRightPressed = false;
      this.jumpBuffer = 0;
      this.slashBuffer = 0;
      this.rollBuffer = 0;
      this.throwBuffer = 0;
      this.bind();
    }

    bind() {
      window.addEventListener('keydown', (e) => {
        const k = e.code;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(k)) {
          e.preventDefault();
        }
        if (!this.keys.has(k)) {
          this.pressed.add(k);
          if (k === 'Space' || k === 'KeyW' || k === 'ArrowUp') this.jumpBuffer = RZ.PHYSICS.JUMP_BUFFER;
          if (k === 'KeyJ' || k === 'KeyX' || k === 'KeyZ') this.slashBuffer = 0.12;
          if (k === 'KeyS' || k === 'ArrowDown' || k === 'ControlLeft' || k === 'ControlRight') this.rollBuffer = 0.12;
          if (k === 'KeyF' || k === 'KeyK') this.throwBuffer = 0.12;
        }
        this.keys.add(k);
        if (RZ.audio) RZ.audio.unlock();
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.mouseLeft = false;
        this.mouseRight = false;
      });

      const toCanvas = (e) => {
        const r = this.canvas.getBoundingClientRect();
        this.mouseX = RZ.clamp(((e.clientX - r.left) / Math.max(1, r.width)) * RZ.W, 0, RZ.W);
        this.mouseY = RZ.clamp(((e.clientY - r.top) / Math.max(1, r.height)) * RZ.H, 0, RZ.H);
      };

      this.canvas.addEventListener('mousemove', toCanvas);
      this.canvas.addEventListener('mousedown', (e) => {
        toCanvas(e);
        if (RZ.audio) RZ.audio.unlock();
        if (e.button === 0) {
          this.mouseLeft = true;
          this.mouseLeftPressed = true;
          this.slashBuffer = 0.12;
        } else if (e.button === 2) {
          this.mouseRight = true;
          this.mouseRightPressed = true;
        } else if (e.button === 1) {
          e.preventDefault();
          this.throwBuffer = 0.12;
        }
      });

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.mouseLeft = false;
        else if (e.button === 2) this.mouseRight = false;
      });

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    isDown(codes) {
      for (let i = 0; i < codes.length; i++) {
        if (this.keys.has(codes[i])) return true;
      }
      return false;
    }

    wasPressed(code) {
      return this.pressed.has(code);
    }

    get moveX() {
      const l = this.isDown(['KeyA', 'ArrowLeft']) ? -1 : 0;
      const r = this.isDown(['KeyD', 'ArrowRight']) ? 1 : 0;
      return l + r;
    }

    get jumpHeld() {
      return this.isDown(['Space', 'KeyW', 'ArrowUp']);
    }

    get slowmoHeld() {
      return this.isDown(['ShiftLeft', 'ShiftRight', 'KeyQ']) || this.mouseRight;
    }

    get dropHeld() {
      return this.isDown(['KeyS', 'ArrowDown']);
    }

    tick(realDt) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - realDt);
      this.slashBuffer = Math.max(0, this.slashBuffer - realDt);
      this.rollBuffer = Math.max(0, this.rollBuffer - realDt);
      this.throwBuffer = Math.max(0, this.throwBuffer - realDt);
    }

    endFrame() {
      this.pressed.clear();
      this.mouseLeftPressed = false;
      this.mouseRightPressed = false;
    }
  }

  RZ.Input = Input;
})((window.RZ = window.RZ || {}));
