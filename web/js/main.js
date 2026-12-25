// REDSHIFT // Main Loop, UI Bridge, Branching Dialogue w/ Interrupts, Jukebox & Dual Endings
(function (RZ) {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const portraitCanvas = document.getElementById('portrait-canvas');
  const input = new RZ.Input(canvas);

  const $ = (id) => document.getElementById(id);

  // App state
  let mode = 'title'; // title | playing | dialogue | paused | summary | ending
  let currentFlowId = 'prologue_dlg';
  let endingKind = null;
  let globalTime = 0;
  let titleRain = [];
  for (let i = 0; i < 120; i++) {
    titleRain.push({ x: Math.random() * RZ.W, y: Math.random() * RZ.H, speed: 540 + Math.random() * 420, len: 16 + Math.random() * 20 });
  }

  // Dialogue runtime state
  let dlg = null; // { id, nodeId, bg, onDone, fullText, shown, charTimer, elapsed, interruptOpen, interruptTimeLeft }
  let pendingSummary = null;

  const engine = new RZ.GameEngine(canvas, {
    onLevelLoaded: (lvl) => {
      $('tape-badge').textContent = lvl.tape || 'REDSHIFT';
      $('room-badge').textContent = lvl.title || '';
      updateBossHud();
    },
    onHubInteract: (it) => {
      if (it.action === 'jukebox') {
        openJukebox();
      } else if (it.action === 'window') {
        engine.roomNotice = {
          text: 'Neon rain blurs the laundry sign below. Unit 4A has a strip of warm light under the door.',
          timer: 4.0,
          color: '#2cf3e9'
        };
        RZ.audio.sfx('ui');
      } else if (it.action === 'mina') {
        startDialogue('minaDoor', 'apt4b', () => {
          advanceFlow(currentFlowId);
        });
      }
    },
    onRoomCleared: (stats) => {
      pendingSummary = stats;
      const rank = engine.computeRank();
      const prev = RZ.save.ranks[stats.level.id];
      if (!prev || stats.time < prev.time || rankOrder(rank) > rankOrder(prev.rank)) {
        RZ.save.ranks[stats.level.id] = { rank, time: stats.time, deaths: stats.deaths };
      }
      const nextId = RZ.FLOW[currentFlowId] ? RZ.FLOW[currentFlowId].next : null;
      if (nextId && RZ.FLOW[nextId]) {
        RZ.save.unlockedUpTo = Math.max(RZ.save.unlockedUpTo || 1, RZ.FLOW[nextId].unlock || 1);
        RZ.save.lastNode = nextId;
      }
      RZ.persistSave();

      // Trigger Katana ZERO signature 1.0x real-speed VHS security cam playback!
      engine.replay.startReplay(() => {
        showSummary(stats, rank);
      }, stats.level.clearMsg || 'YES. THAT SHOULD WORK.');
    }
  });

  function rankOrder(r) {
    return { 'S+': 5, S: 4, A: 3, B: 2, C: 1 }[r] || 0;
  }

  // ---------- SCENE ROUTING ----------
  function showOverlay(name) {
    $('title-overlay').classList.toggle('hidden', name !== 'title');
    $('hud').classList.toggle('hidden', name !== 'playing' && name !== 'paused');
    $('dialogue-overlay').classList.toggle('hidden', name !== 'dialogue');
    $('pause-modal').classList.toggle('hidden', name !== 'paused');
    $('summary-modal').classList.toggle('hidden', name !== 'summary');
    $('ending-overlay').classList.toggle('hidden', name !== 'ending');
    if (name !== 'playing') $('vhs-hud').classList.add('hidden');
  }

  function applyCRT(on) {
    RZ.save.crt = on;
    RZ.persistSave();
    $('crt-overlay').classList.toggle('crt-on', on);
    $('btn-toggle-crt').textContent = `CRT FILTER: ${on ? 'ON' : 'OFF'}`;
    $('btn-crt').textContent = on ? 'CRT' : 'RAW';
  }

  function launchFlow(flowId) {
    const step = RZ.FLOW[flowId];
    if (!step) {
      goTitle();
      return;
    }
    currentFlowId = flowId;
    RZ.save.unlockedUpTo = Math.max(RZ.save.unlockedUpTo || 1, step.unlock || 1);
    RZ.save.lastNode = flowId;
    RZ.persistSave();
    $('tapes-modal').classList.add('hidden');
    $('jukebox-modal').classList.add('hidden');

    if (step.type === 'dialogue') {
      RZ.audio.setRain(step.rain || 'light');
      if (step.track) RZ.audio.startTrack(step.track);
      startDialogue(step.dlg, step.bg, () => advanceFlow(flowId));
    } else {
      const lvl = RZ.LEVELS[step.level];
      if (!lvl) { goTitle(); return; }
      mode = 'playing';
      showOverlay('playing');
      engine.loadLevel(lvl, true);
    }
  }

  function advanceFlow(flowId) {
    const step = RZ.FLOW[flowId];
    if (step && step.next) launchFlow(step.next);
    else goTitle();
  }

  function goTitle() {
    mode = 'title';
    endingKind = null;
    dlg = null;
    engine.replay.reset();
    showOverlay('title');
    $('btn-continue').style.display = RZ.save.lastNode && RZ.FLOW[RZ.save.lastNode] ? 'block' : 'none';
    RZ.audio.setSlowmo(false);
    RZ.audio.setRain('heavy');
    RZ.audio.startTrack('rain');
  }

  // ---------- DIALOGUE + RED-BAR INTERRUPT SYSTEM ----------
  function startDialogue(dlgId, bg, onDone) {
    const script = RZ.DIALOGUES[dlgId];
    if (!script) { if (onDone) onDone(); return; }
    mode = 'dialogue';
    showOverlay('dialogue');
    dlg = { id: dlgId, bg, onDone, nodeId: script.start, fullText: '', shown: 0, charTimer: 0, elapsed: 0, interruptOpen: false, interruptLeft: 0 };
    enterDialogueNode(script.start);
  }

  function enterDialogueNode(nodeId) {
    const script = RZ.DIALOGUES[dlg.id];
    const node = script.nodes[nodeId];
    if (!node) {
      const cb = dlg.onDone;
      dlg = null;
      if (cb) cb();
      return;
    }

    if (node.setFlag) {
      Object.assign(RZ.save.flags, node.setFlag);
      RZ.persistSave();
    }

    dlg.nodeId = nodeId;
    dlg.node = node;
    dlg.fullText = typeof node.text === 'function' ? node.text() : node.text;
    dlg.shown = 0;
    dlg.charTimer = 0;
    dlg.elapsed = 0;
    dlg.interruptOpen = false;
    dlg.interruptLeft = node.interruptDuration || 0;

    const sp = RZ.SPEAKERS[node.speaker] || RZ.SPEAKERS.KAI;
    $('dlg-speaker-tag').textContent = sp.name;
    $('dlg-speaker-tag').style.color = sp.accent;
    $('dlg-role').textContent = sp.role;
    $('dialogue-card').style.borderLeftColor = sp.accent;
    $('dlg-text').textContent = '';
    $('dlg-choices').innerHTML = '';
    $('dlg-interrupt-hint').classList.add('hidden');
    $('dlg-timer-wrap').classList.add('hidden');
    $('dlg-continue-hint').classList.add('hidden');
  }

  function renderChoicesForNode(node) {
    const wrap = $('dlg-choices');
    wrap.innerHTML = '';
    const choices = [];
    if (dlg.interruptOpen && node.interruptChoice) {
      choices.push({ data: node.interruptChoice, num: 1, interrupt: true });
    }
    if (node.choices && dlg.shown >= dlg.fullText.length) {
      node.choices.forEach((c, idx) => {
        choices.push({ data: c, num: choices.length + 1, interrupt: !!c.interrupt });
      });
    }
    choices.forEach((entry) => {
      const btn = document.createElement('button');
      btn.className = 'dlg-choice-btn' + (entry.interrupt ? ' interrupt-choice' : '');
      const label = typeof entry.data.label === 'function' ? entry.data.label() : entry.data.label;
      btn.innerHTML = `<span class="dlg-choice-num">[${entry.num}]</span><span>${label}</span>`;
      btn.addEventListener('click', () => chooseDialogueOption(entry.data));
      wrap.appendChild(btn);
    });
    dlg._activeChoices = choices.map((c) => c.data);
  }

  function chooseDialogueOption(opt) {
    if (!dlg || !opt) return;
    if (opt.interrupt) {
      RZ.audio.sfx('interrupt');
      $('dialogue-card').style.transform = 'translateX(6px)';
      setTimeout(() => { $('dialogue-card').style.transform = ''; }, 90);
    } else {
      RZ.audio.sfx('ui');
    }
    if (opt.setFlag) {
      Object.assign(RZ.save.flags, opt.setFlag);
      RZ.persistSave();
    }
    if (dlg.node.triggerEnding) {
      showEnding(dlg.node.triggerEnding);
      return;
    }
    if (opt.next) enterDialogueNode(opt.next);
    else {
      if (dlg.node.triggerEnding) showEnding(dlg.node.triggerEnding);
      else {
        const cb = dlg.onDone;
        dlg = null;
        if (cb) cb();
      }
    }
  }

  function advanceDialogue() {
    if (!dlg) return;
    const node = dlg.node;
    if (dlg.shown < dlg.fullText.length) {
      dlg.shown = dlg.fullText.length;
      $('dlg-text').textContent = dlg.fullText;
      if (node.choices) renderChoicesForNode(node);
      else $('dlg-continue-hint').classList.remove('hidden');
      return;
    }
    if (node.choices && node.choices.length > 0) return;
    if (node.triggerEnding) { showEnding(node.triggerEnding); return; }
    if (node.next) enterDialogueNode(node.next);
    else {
      const cb = dlg.onDone;
      dlg = null;
      if (cb) cb();
    }
  }

  function updateDialogue(realDt) {
    if (!dlg) return;
    const node = dlg.node;
    dlg.elapsed += realDt;

    // Typewriter reveal with character-specific voice synthesis
    if (dlg.shown < dlg.fullText.length) {
      dlg.charTimer += realDt;
      const cps = 48;
      while (dlg.charTimer >= 1 / cps && dlg.shown < dlg.fullText.length) {
        dlg.charTimer -= 1 / cps;
        dlg.shown++;
        const ch = dlg.fullText[dlg.shown - 1];
        if (ch && /[a-zA-Z0-9]/.test(ch)) RZ.audio.sfx('voice', node.speaker);
      }
      $('dlg-text').textContent = dlg.fullText.slice(0, dlg.shown);
      if (dlg.shown >= dlg.fullText.length) {
        if (node.choices) renderChoicesForNode(node);
        else $('dlg-continue-hint').classList.remove('hidden');
      }
    }

    // Live red-bar interrupt mechanic!
    if (node.interruptChoice && dlg.elapsed >= (node.interruptAfter || 1.2)) {
      if (!dlg.interruptOpen && dlg.interruptLeft > 0) {
        dlg.interruptOpen = true;
        $('dlg-interrupt-hint').classList.remove('hidden');
        $('dlg-timer-wrap').classList.remove('hidden');
        $('dlg-timer-fill').classList.add('interrupt-hot');
        renderChoicesForNode(node);
      }
      if (dlg.interruptOpen) {
        dlg.interruptLeft -= realDt;
        const pct = RZ.clamp((dlg.interruptLeft / (node.interruptDuration || 4.5)) * 100, 0, 100);
        $('dlg-timer-fill').style.width = `${pct}%`;
        if (dlg.interruptLeft <= 0) {
          dlg.interruptOpen = false;
          $('dlg-interrupt-hint').classList.add('hidden');
          $('dlg-timer-wrap').classList.add('hidden');
          renderChoicesForNode(node);
        }
      }
    }

    // Number keys 1/2/3 & Space/Enter
    if (input.wasPressed('Digit1') && dlg._activeChoices && dlg._activeChoices[0]) {
      chooseDialogueOption(dlg._activeChoices[0]);
    } else if (input.wasPressed('Digit2') && dlg._activeChoices && dlg._activeChoices[1]) {
      chooseDialogueOption(dlg._activeChoices[1]);
    } else if (input.wasPressed('Space') || input.wasPressed('Enter')) {
      if (dlg.interruptOpen && node.interruptChoice && dlg.shown < dlg.fullText.length) {
        chooseDialogueOption(node.interruptChoice);
      } else {
        advanceDialogue();
      }
    }

    // Draw backdrop + live animated portrait
    RZ.drawDialogueBackdrop(ctx, dlg.bg, globalTime, titleRain);
    RZ.drawPortrait(portraitCanvas, node.speaker, node.mood || 'calm', globalTime);
  }

  // ---------- SUMMARY & ENDINGS ----------
  function showSummary(stats, rank) {
    mode = 'summary';
    showOverlay('summary');
    $('sum-tape').textContent = `${stats.level.tape} — CLEARED`;
    $('sum-rank').textContent = rank;
    $('sum-time').textContent = RZ.formatTime(stats.time);
    $('sum-deaths').textContent = String(stats.deaths);
    $('sum-deflects').textContent = String(stats.deflects);
    $('sum-style').textContent = String(stats.style);
  }

  function showEnding(kind) {
    endingKind = kind;
    mode = 'ending';
    dlg = null;
    RZ.save.endingSeen[kind] = true;
    RZ.persistSave();
    showOverlay('ending');
    RZ.audio.setSlowmo(false);

    if (kind === 'true') {
      RZ.audio.setRain('light');
      RZ.audio.startTrack('orchid');
      $('end-tag').textContent = 'TRUE ENDING // TAPE 05 COMPLETE';
      $('end-title').textContent = 'STOP RECORDING';
      $('end-body').textContent =
        'You crush the final glass vial beneath your heel and ignite the master reel. The white clinic falls silent. ' +
        'By morning, the tremors fade—not erased, just real. At Sector 9 station, beneath a pale gold dawn, a small girl in a yellow raincoat picks up a folded paper crane from the bench and boards the outbound train.';
      $('end-meta').textContent = 'MINA SURVIVED // NO MORE REWINDS';
    } else {
      RZ.audio.setRain('heavy');
      RZ.audio.startTrack('rain');
      $('end-tag').textContent = 'TRAGEDY ENDING // LOOP RESTORED';
      $('end-title').textContent = 'OVERWRITE';
      $('end-body').textContent =
        'The cold mercury blooms behind your eyes. Blood sinks harmlessly back into the marble. ' +
        'Somewhere, a cassette clicks gently into reverse. When you wake, the rain smells sweet again, and a fresh brown envelope slides under the door of Apartment 4B: TAPE 06. "Good boy, Hal."';
      $('end-meta').textContent = 'CASE FILE SL-09 // INFINITE LOOP';
    }
  }

  // ---------- MODALS: TAPES & JUKEBOX ----------
  function openTapes() {
    const grid = $('tapes-grid');
    grid.innerHTML = '';
    RZ.TAPE_CARDS.forEach((card) => {
      const btn = document.createElement('button');
      btn.className = 'tape-card';
      const best = RZ.save.ranks[card.id];
      btn.innerHTML = `
        <div class="tape-card-id">${card.tape}</div>
        <div class="tape-card-title">${card.title}</div>
        <div class="tape-card-sub">${card.sub}</div>
        <div class="tape-card-rank">${best ? `BEST: ${best.rank} (${RZ.formatTime(best.time)})` : 'PLAY TAPE \u25B8'}</div>
      `;
      btn.addEventListener('click', () => {
        RZ.audio.unlock();
        RZ.audio.sfx('ui');
        launchFlow(card.id);
      });
      grid.appendChild(btn);
    });
    $('tapes-modal').classList.remove('hidden');
  }

  function openJukebox() {
    const list = $('jukebox-list');
    list.innerHTML = '';
    RZ.TRACK_LIST.forEach((tr) => {
      const row = document.createElement('button');
      row.className = 'jb-row' + (RZ.audio.currentTrackId === tr.id ? ' playing' : '');
      row.innerHTML = `
        <div>
          <div class="jb-title">${tr.title}</div>
          <div class="jb-meta">${tr.subtitle}</div>
        </div>
        <div class="jb-bpm">${tr.bpm} BPM</div>
      `;
      row.addEventListener('click', () => {
        RZ.audio.unlock();
        RZ.audio.startTrack(tr.id);
        $('jb-now').textContent = `NOW PLAYING: ${tr.title}`;
        Array.from(list.children).forEach((c) => c.classList.remove('playing'));
        row.classList.add('playing');
      });
      list.appendChild(row);
    });
    const cur = RZ.TRACK_LIST.find((t) => t.id === RZ.audio.currentTrackId);
    $('jb-now').textContent = cur ? `NOW PLAYING: ${cur.title}` : 'STOPPED';
    $('jukebox-modal').classList.remove('hidden');
  }

  // ---------- HUD SYNC ----------
  function updateBossHud() {
    const boss = engine.enemies.find((e) => e.alive && e.isBoss);
    const wrap = $('boss-hud');
    if (!boss || mode !== 'playing') {
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    $('boss-name').textContent = boss.bossName;
    $('boss-title').textContent = boss.bossTitle;
    const pips = $('boss-pips');
    if (pips.children.length !== boss.maxHp) {
      pips.innerHTML = '';
      for (let i = 0; i < boss.maxHp; i++) {
        const d = document.createElement('div');
        d.className = 'boss-pip';
        pips.appendChild(d);
      }
    }
    Array.from(pips.children).forEach((el, idx) => {
      el.classList.toggle('broken', idx >= boss.hp);
    });
  }

  function syncHud() {
    const pct = Math.round((engine.chrono / RZ.PHYSICS.CHRONO_MAX) * 100);
    $('chrono-fill').style.width = `${pct}%`;
    $('chrono-pct').textContent = `${pct}%`;
    $('timer-display').textContent = RZ.formatTime(engine.runTime);
    $('slowmo-overlay').style.opacity = engine.slowmoActive ? '1' : '0';

    const alive = engine.enemies.filter((e) => e.alive).length;
    $('enemy-count').textContent = engine.level && engine.level.hub ? 'SAFE ZONE' : `HOSTILES: ${alive}`;
    $('go-arrow').classList.toggle('hidden', !(engine.level && !engine.level.hub && !engine.level.bossRoom && alive === 0 && engine.replay.mode === 'idle'));

    if (engine.player.heldItem) {
      $('item-pill').classList.remove('hidden');
      $('item-name').textContent = engine.player.heldItem.toUpperCase();
    } else {
      $('item-pill').classList.add('hidden');
    }

    const near = engine.getNearestInteractable();
    if (near && mode === 'playing') {
      $('interact-prompt').classList.remove('hidden');
      $('interact-label').textContent = near.label;
    } else {
      $('interact-prompt').classList.add('hidden');
    }

    updateBossHud();

    // VHS overlay during rewind / replay
    const vhs = $('vhs-hud');
    if (engine.replay.mode === 'rewind') {
      vhs.classList.remove('hidden');
      $('vhs-mode-label').textContent = '\u25C0\u25C0 REW';
      $('vhs-cam-label').textContent = 'SL-09 // PRECOGNITION';
      $('vhs-timecode').textContent = RZ.formatTimecode((engine.replay.cursor / 30));
      $('vhs-center-msg').textContent = engine.replay.message;
      $('vhs-center-msg').classList.remove('hidden');
      $('vhs-bottom-hint').classList.add('hidden');
    } else if (engine.replay.mode === 'replay') {
      vhs.classList.remove('hidden');
      $('vhs-mode-label').textContent = '\u25B6 PLAY 1.0x';
      $('vhs-cam-label').textContent = `CAM-04 // ${engine.level.title}`;
      $('vhs-timecode').textContent = RZ.formatTimecode((engine.replay.cursor / 30));
      const msgShow = engine.replay.cursor < 42;
      $('vhs-center-msg').textContent = engine.replay.message;
      $('vhs-center-msg').classList.toggle('hidden', !msgShow);
      $('vhs-bottom-hint').classList.remove('hidden');
    } else {
      vhs.classList.add('hidden');
    }
  }

  // ---------- MAIN LOOP ----------
  let lastTs = performance.now();
  function frame(ts) {
    const realDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    globalTime += realDt;

    // Update ambient rain for title/dialogue
    for (let i = 0; i < titleRain.length; i++) {
      const d = titleRain[i];
      d.y += d.speed * realDt;
      d.x -= d.speed * 0.28 * realDt;
      if (d.y > RZ.H) { d.y = -20; d.x = Math.random() * (RZ.W + 180); }
      if (d.x < -30) d.x += RZ.W + 60;
    }

    input.tick(realDt);
    RZ.audio.update(realDt);

    // Global mute & CRT hotkeys
    if (input.wasPressed('KeyM')) {
      const m = RZ.audio.toggleMute();
      $('btn-mute').textContent = m ? 'OFF' : 'SND';
    }
    if (input.wasPressed('KeyC')) applyCRT(!RZ.save.crt);

    if (mode === 'title') {
      RZ.drawTitleScene(ctx, globalTime, titleRain);
    } else if (mode === 'dialogue') {
      updateDialogue(realDt);
    } else if (mode === 'playing') {
      // Allow skipping replay immediately!
      if (engine.replay.mode === 'replay' && (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouseLeftPressed)) {
        engine.replay.finishNow();
      } else if (engine.replay.mode === 'replay' && input.wasPressed('KeyR')) {
        engine.replay.cursor = 0;
      } else if (input.wasPressed('Escape')) {
        mode = 'paused';
        showOverlay('paused');
        RZ.audio.setSlowmo(false);
      } else if (input.wasPressed('KeyR') && engine.replay.mode === 'idle') {
        engine.restartRoom();
      } else {
        engine.update(realDt, input);
        engine.render(input);
        syncHud();
      }
    } else if (mode === 'paused') {
      engine.render();
      if (input.wasPressed('Escape')) {
        mode = 'playing';
        showOverlay('playing');
      }
    } else if (mode === 'summary') {
      engine.render();
      if (input.wasPressed('Enter')) {
        advanceFlow(currentFlowId);
      }
    } else if (mode === 'ending') {
      drawEndingCanvas();
    }

    input.endFrame();
    requestAnimationFrame(frame);
  }

  function drawEndingCanvas() {
    if (endingKind === 'true') {
      // Sector 9 pale gold dawn over calm ocean haze
      const g = ctx.createLinearGradient(0, 0, 0, RZ.H);
      g.addColorStop(0, '#1e3554');
      g.addColorStop(0.55, '#6882a6');
      g.addColorStop(0.84, '#f5b895');
      g.addColorStop(1, '#ffe2b8');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, RZ.W, RZ.H);
      // Warm dawn sun
      ctx.fillStyle = 'rgba(255,244,218,0.85)';
      ctx.beginPath(); ctx.arc(RZ.W * 0.5, 430, 88, 0, Math.PI * 2); ctx.fill();
      // Quiet train silhouette & bench
      ctx.fillStyle = '#182130';
      ctx.fillRect(0, 560, RZ.W, 160);
      // Yellow origami crane gently breathing on the bench
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.moveTo(RZ.W * 0.5 - 12, 558);
      ctx.lineTo(RZ.W * 0.5, 536 + Math.sin(globalTime * 2) * 3);
      ctx.lineTo(RZ.W * 0.5 + 14, 548);
      ctx.lineTo(RZ.W * 0.5 + 22, 530);
      ctx.lineTo(RZ.W * 0.5 + 10, 558);
      ctx.closePath();
      ctx.fill();
    } else {
      // Overwrite glitch crimson void
      ctx.fillStyle = '#090308';
      ctx.fillRect(0, 0, RZ.W, RZ.H);
      engine.replay.drawVHSArtifacts(ctx, globalTime, true);
    }
  }

  // ---------- WIRE UI BUTTONS ----------
  $('btn-start').addEventListener('click', () => {
    RZ.audio.unlock();
    RZ.audio.sfx('ui');
    launchFlow('prologue_dlg');
  });
  $('btn-continue').addEventListener('click', () => {
    RZ.audio.unlock();
    RZ.audio.sfx('ui');
    launchFlow(RZ.save.lastNode || 'prologue_dlg');
  });
  $('btn-tapes').addEventListener('click', () => { RZ.audio.unlock(); openTapes(); });
  $('btn-jukebox').addEventListener('click', () => { RZ.audio.unlock(); openJukebox(); });
  $('btn-toggle-crt').addEventListener('click', () => applyCRT(!RZ.save.crt));
  $('btn-close-tapes').addEventListener('click', () => $('tapes-modal').classList.add('hidden'));
  $('btn-close-jukebox').addEventListener('click', () => $('jukebox-modal').classList.add('hidden'));

  $('btn-jb-stop').addEventListener('click', () => { RZ.audio.stopMusic(); $('jb-now').textContent = 'STOPPED'; });
  $('btn-jb-slow').addEventListener('click', () => {
    RZ.audio.unlock();
    RZ.audio.manualSlow = !RZ.audio.manualSlow;
    $('btn-jb-slow').textContent = `SLOW-MO FILTER: ${RZ.audio.manualSlow ? 'ON' : 'OFF'}`;
  });
  $('vol-music').addEventListener('input', (e) => RZ.audio.setMusicVolume(parseInt(e.target.value, 10) / 100));
  $('vol-sfx').addEventListener('input', (e) => RZ.audio.setSfxVolume(parseInt(e.target.value, 10) / 100));
  $('title-next-track').addEventListener('click', (e) => {
    e.stopPropagation();
    RZ.audio.unlock();
    const list = RZ.TRACK_LIST;
    const idx = list.findIndex((t) => t.id === RZ.audio.currentTrackId);
    const next = list[(idx + 1) % list.length];
    RZ.audio.startTrack(next.id);
    $('title-now-playing').textContent = next.title;
    RZ.audio.sfx('ui');
  });

  $('btn-mute').addEventListener('click', () => {
    RZ.audio.unlock();
    const m = RZ.audio.toggleMute();
    $('btn-mute').textContent = m ? 'OFF' : 'SND';
  });
  $('btn-crt').addEventListener('click', () => applyCRT(!RZ.save.crt));
  $('btn-menu').addEventListener('click', () => { mode = 'paused'; showOverlay('paused'); });

  $('btn-resume').addEventListener('click', () => { mode = 'playing'; showOverlay('playing'); });
  $('btn-pause-resume').addEventListener('click', () => { mode = 'playing'; showOverlay('playing'); });
  $('btn-pause-retry').addEventListener('click', () => { mode = 'playing'; showOverlay('playing'); engine.restartRoom(); });
  $('btn-pause-jukebox').addEventListener('click', openJukebox);
  $('btn-pause-tapes').addEventListener('click', openTapes);
  $('btn-pause-title').addEventListener('click', goTitle);

  $('btn-sum-next').addEventListener('click', () => advanceFlow(currentFlowId));
  $('btn-sum-replay').addEventListener('click', () => {
    mode = 'playing';
    showOverlay('playing');
    engine.replay.startReplay(() => showSummary(pendingSummary, engine.computeRank()), 'REPLAY // CAM-04');
  });
  $('btn-sum-retry').addEventListener('click', () => {
    mode = 'playing';
    showOverlay('playing');
    engine.restartRoom();
  });

  $('btn-end-tapes').addEventListener('click', openTapes);
  $('btn-end-title').addEventListener('click', goTitle);

  // Clicking anywhere inside dialogue body advances
  $('dlg-text').addEventListener('click', advanceDialogue);
  $('dlg-continue-hint').addEventListener('click', advanceDialogue);

  // Initial audio unlock + boot
  document.addEventListener('click', () => {
    RZ.audio.unlock();
    if (mode === 'title' && !RZ.audio.playing) RZ.audio.startTrack('rain');
  }, { once: true });

  applyCRT(RZ.save.crt !== false);
  $('btn-mute').textContent = RZ.save.muted ? 'OFF' : 'SND';
  const bootTape = new URLSearchParams(window.location.search).get('tape');
  if (bootTape && RZ.FLOW[bootTape]) {
    launchFlow(bootTape);
  } else {
    goTitle();
  }
  requestAnimationFrame(frame);
})((window.RZ = window.RZ || {}));
