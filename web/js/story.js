// REDSHIFT // Complete Branching Neo-Noir Story, Interrupts & Campaign Sequence
(function (RZ) {
  'use strict';

  RZ.SPEAKERS = {
    KAI:    { name: 'KAI',             role: 'SUBJECT 04 // APT 4B',     accent: '#2cf3e9' },
    MERCER: { name: 'DR. MERCER',      role: 'PSYCHIATRIST // HANDLER',  accent: '#ffbe40' },
    MINA:   { name: 'MINA',            role: 'NEIGHBOR // UNIT 4A',      accent: '#ffe27a' },
    DIAZ:   { name: 'MARCO DIAZ',      role: 'THE COURIER // TARGET 01', accent: '#ff708e' },
    NADIA:  { name: 'NADIA KOVA',      role: 'SPLICER // PIRATE RADIO',  accent: '#63ffb8' },
    ROUX:   { name: 'ROUX',            role: 'CLEANER // SL-09',         accent: '#ff2952' },
    ELENA:  { name: 'ELENA VANCE',     role: 'PROJECT SOLSTICE LEAD',    accent: '#e09eff' },
    TAPE:   { name: 'CASSETTE // LOG', role: 'ARCHIVE PLAYBACK',         accent: '#ff5b7c' }
  };

  // Every tape card shown in Tape Select
  RZ.TAPE_CARDS = [
    { id: 'tape01_a',   tape: 'TAPE 01', title: 'NEON TRANSIT',   sub: 'Subway Platform & Diaz',       unlock: 1, track: 'nightline' },
    { id: 'apt4b_1',    tape: 'HUB 01',  title: 'APT 4B // RAIN', sub: 'Mina & Dr. Mercer Session 01', unlock: 2, track: 'rain' },
    { id: 'tape02_a',   tape: 'TAPE 02', title: 'GLASS ARCADE',   sub: 'Rooftops & Nadia Broadcast',   unlock: 3, track: 'arcade' },
    { id: 'session_02', tape: 'LOG 02',  title: 'WARD 4A STATIC', sub: 'Nightmare & Mercer Session 02',unlock: 4, track: 'rain' },
    { id: 'tape03_a',   tape: 'TAPE 03', title: 'COLD STORAGE',   sub: 'Black-Site & Boss: ROUX',      unlock: 5, track: 'redward' },
    { id: 'tape04_a',   tape: 'TAPE 04', title: 'ORCHID ROOF',    sub: 'Snipers & Elena Vance',        unlock: 6, track: 'orchid' },
    { id: 'tape05_a',   tape: 'TAPE 05', title: 'ZERO HOUR',      sub: 'Clinic & Boss: DR. MERCER',    unlock: 7, track: 'zerohour' },
    { id: 'tape05_boss',tape: 'CLIMAX',  title: 'THE ARCHIVIST',  sub: 'Final Boss Duel + Endings',    unlock: 7, track: 'zerohour' }
  ];

  // Campaign flow map: sceneId -> next metadata
  RZ.FLOW = {
    prologue_dlg:    { type: 'dialogue', dlg: 'prologue',       bg: 'apt4b',     track: 'rain',     rain: 'heavy',  unlock: 1, next: 'tape01_a' },
    tape01_a:        { type: 'level',    level: 'tape01_a',     unlock: 1,       next: 'tape01_b' },
    tape01_b:        { type: 'level',    level: 'tape01_b',     unlock: 1,       next: 'diaz_dlg' },
    diaz_dlg:        { type: 'dialogue', dlg: 'diaz',           bg: 'transit',   track: 'rain',     rain: 'light',  unlock: 2, next: 'apt4b_1' },
    apt4b_1:         { type: 'hub',      level: 'apt4b',        unlock: 2,       next: 'session_01' },
    session_01:      { type: 'dialogue', dlg: 'session01',      bg: 'clinic_dim',track: 'rain',     rain: 'indoor', unlock: 3, next: 'tape02_a' },
    tape02_a:        { type: 'level',    level: 'tape02_a',     unlock: 3,       next: 'tape02_b' },
    tape02_b:        { type: 'level',    level: 'tape02_b',     unlock: 3,       next: 'nadia_dlg' },
    nadia_dlg:       { type: 'dialogue', dlg: 'nadia',          bg: 'arcade',    track: 'rain',     rain: 'indoor', unlock: 4, next: 'session_02' },
    session_02:      { type: 'dialogue', dlg: 'session02',      bg: 'nightmare', track: 'rain',     rain: 'indoor', unlock: 4, next: 'tape03_a' },
    tape03_a:        { type: 'level',    level: 'tape03_a',     unlock: 5,       next: 'tape03_boss' },
    tape03_boss:     { type: 'level',    level: 'tape03_boss',  unlock: 5,       next: 'roux_dlg' },
    roux_dlg:        { type: 'dialogue', dlg: 'roux',           bg: 'storage',   track: 'rain',     rain: 'none',   unlock: 6, next: 'tape04_a' },
    tape04_a:        { type: 'level',    level: 'tape04_a',     unlock: 6,       next: 'elena_dlg' },
    elena_dlg:       { type: 'dialogue', dlg: 'elena',          bg: 'orchid',    track: 'orchid',   rain: 'heavy',  unlock: 7, next: 'tape05_a' },
    tape05_a:        { type: 'level',    level: 'tape05_a',     unlock: 7,       next: 'tape05_boss' },
    tape05_boss:     { type: 'level',    level: 'tape05_boss',  unlock: 7,       next: 'final_choice' },
    final_choice:    { type: 'dialogue', dlg: 'finalChoice',    bg: 'clinic_red',track: 'rain',     rain: 'light',  unlock: 7, next: null }
  };

  // Dialogue scripts with live red-bar INTERRUPT windows & dynamic flag branching
  RZ.DIALOGUES = {
    prologue: {
      start: 'p1',
      nodes: {
        p1: {
          speaker: 'TAPE',
          mood: 'glitch',
          text: '[TAPE 01 — 11:42 PM] Subject 04 dosage verified: 12mg Solstice (SL-09). Play the cassette while you work. Leave no witnesses on Platform A.',
          next: 'p2'
        },
        p2: {
          speaker: 'KAI',
          mood: 'calm',
          text: 'Every night, the same brown envelope under the door. A name. A keycard. And a cold little clock ticking behind my eyes.',
          next: 'p3'
        },
        p3: {
          speaker: 'KAI',
          mood: 'intense',
          text: 'When the drug hits, bullets crawl like moths. If I die, the tape rewinds and I try again. Only the run where I breathe gets printed.',
          choices: [
            { label: 'BEGIN TAPE 01 — NEON TRANSIT', next: null, setFlag: { started: true } }
          ]
        }
      }
    },

    diaz: {
      start: 'd1',
      nodes: {
        d1: {
          speaker: 'DIAZ',
          mood: 'scared',
          text: 'Wait—wait, put the blade down! I\'m just a courier, man! I don\'t even know who—',
          interruptAfter: 1.5,
          interruptDuration: 4.5,
          interruptChoice: { label: '[CUT HIM OFF] Silence him now.', next: 'd_cut', interrupt: true, setFlag: { cutDiaz: true } },
          next: 'd2'
        },
        d2: {
          speaker: 'DIAZ',
          mood: 'scared',
          text: 'Hold on—your left hand is shaking. You\'re one of them! From the fire in \'91! Look at the burn scar on your wrist—',
          interruptAfter: 1.3,
          interruptDuration: 5.0,
          interruptChoice: { label: '[CUT HIM OFF] "You\'re lying."', next: 'd_cut', interrupt: true, setFlag: { cutDiaz: true } },
          next: 'd3'
        },
        d3: {
          speaker: 'DIAZ',
          mood: 'intense',
          text: 'She\'s already dead, Hal! Ward 4A burned three years ago! Whoever keeps handing you those envelopes is erasing the receipts!',
          setFlag: { WRIST_SCAR: true, heardDiaz: true },
          choices: [
            { label: '"Who told you that name?"', next: 'd_ask' },
            { label: 'Take his reel and leave him breathing.', next: 'd_spare', setFlag: { sparedDiaz: true } }
          ]
        },
        d_ask: {
          speaker: 'DIAZ',
          mood: 'scared',
          text: 'A pirate radio girl at the Glass Arcade—Nadia Kova. And the clinic on the hill. Please... don\'t go back to sleep.',
          next: 'd_end'
        },
        d_spare: {
          speaker: 'DIAZ',
          mood: 'calm',
          text: '...You really don\'t remember me, do you? Check the light outside 4A when you get home. Nobody\'s lived there in years.',
          next: 'd_end'
        },
        d_cut: {
          speaker: 'KAI',
          mood: 'intense',
          text: 'No more static. Dossier closed. Rain covers the rest.',
          next: 'd_end'
        },
        d_end: {
          speaker: 'TAPE',
          mood: 'glitch',
          text: '[PLAYBACK COMPLETE] Returning to Apartment 4B.',
          next: null
        }
      }
    },

    minaDoor: {
      start: 'm1',
      nodes: {
        m1: {
          speaker: 'MINA',
          mood: 'warm',
          text: 'Mr. Kai! Your light was still blinking. I brought you a yellow crane so the hallway monsters stay out tonight.',
          next: 'm2'
        },
        m2: {
          speaker: 'KAI',
          mood: 'calm',
          text: 'You shouldn\'t be awake this late, Mina. Where\'s your mom?',
          next: 'm3'
        },
        m3: {
          speaker: 'MINA',
          mood: 'warm',
          text: 'Night shift, same as always. Hey... why does your shiny broom have red paint on the tip? And why does it smell like burnt paper in our hall?',
          choices: [
            { label: '"It\'s just rust. Stay inside and lock the chain."', next: 'm_promise', setFlag: { PROMISED_MINA: true } },
            { label: '"Mina... what year is it right now?"', next: 'm_weird', setFlag: { questionedMina: true } }
          ]
        },
        m_promise: {
          speaker: 'MINA',
          mood: 'warm',
          text: 'Promise you won\'t leave me when the alarm rings? I hid your spare tape under the radiator. Goodnight, Hal.',
          next: 'm_wait'
        },
        m_weird: {
          speaker: 'MINA',
          mood: 'glitch',
          text: 'It\'s always Tuesday when you open the door. Don\'t look at the yellow tape on 4A, okay? It hurts your head.',
          next: 'm_wait'
        },
        m_wait: {
          speaker: 'KAI',
          mood: 'intense',
          text: '...She never told me my old name.',
          next: null
        }
      }
    },

    session01: {
      start: 's1',
      nodes: {
        s1: {
          speaker: 'MERCER',
          mood: 'warm',
          text: 'Sit, Kai. Jasmine tea? Your shoulders are pulled tight as piano wire. How did the courier run feel?',
          choices: [
            { label: '"Clean. You sent the envelope?"', next: 's_clean' },
            { label: () => RZ.save.flags.WRIST_SCAR ? '"He called me Hal. Mentioned Ward 4A."' : '"He kept begging. Like he knew me."', next: 's_probe', setFlag: { CONFRONTED_MERCER: true } }
          ]
        },
        s_clean: {
          speaker: 'MERCER',
          mood: 'warm',
          text: 'You know I only help you process the dreams. Without Solstice, the tremors return inside forty-eight hours.',
          next: 's_dose'
        },
        s_probe: {
          speaker: 'MERCER',
          mood: 'cold',
          text: 'Ah. Delusional projection is common before withdrawal. The men on those dossiers are criminals—they say anything to buy ten seconds.',
          interruptAfter: 1.4,
          interruptDuration: 4.5,
          interruptChoice: { label: '[SLAM THE TEA CUP] "STOP LYING TO ME."', next: 's_slam', interrupt: true, setFlag: { slammedCup: true } },
          next: 's_dose'
        },
        s_slam: {
          speaker: 'MERCER',
          mood: 'cold',
          text: '...Porcelain is cheap, Kai. Your stability isn\'t. Breathe. Look at the second hand on my watch.',
          next: 's_dose'
        },
        s_dose: {
          speaker: 'MERCER',
          mood: 'warm',
          text: 'One more vial for tonight. Your next tape is already at the Glass Arcade. Find Nadia Kova before she leaks another hallucination.',
          choices: [
            { label: 'Accept the SL-09 dose.', next: 's_take', setFlag: { tookDose1: true } },
            { label: 'Hide the vial in your coat. Refuse it.', next: 's_refuse', setFlag: { REFUSED_DOSE: true } }
          ]
        },
        s_take: {
          speaker: 'KAI',
          mood: 'calm',
          text: 'Cold mercury down the throat. The shaking stops. The hallway goes quiet again.',
          next: null
        },
        s_refuse: {
          speaker: 'KAI',
          mood: 'intense',
          text: 'My hands shake all the way down the stairwell. For the first time in three years, the rain feels sharp.',
          next: null
        }
      }
    },

    nadia: {
      start: 'n1',
      nodes: {
        n1: {
          speaker: 'NADIA',
          mood: 'intense',
          text: 'Freeze, ghost-boy! I already pushed the Ward 4A audio out on every dead TV channel in the district! You\'re too late!',
          interruptAfter: 1.3,
          interruptDuration: 4.8,
          interruptChoice: { label: '[CUT HER OFF] Smash the console.', next: 'n_smash', interrupt: true },
          next: 'n2'
        },
        n2: {
          speaker: 'NADIA',
          mood: 'calm',
          text: 'Listen to the reel. Really listen. That\'s not a crime scene—that\'s the night they burned the children\'s wing.',
          next: 'n_tape'
        },
        n_smash: {
          speaker: 'NADIA',
          mood: 'intense',
          text: 'Too late—the cassette in the deck is still spinning! Listen to your own voice, Hal!',
          next: 'n_tape'
        },
        n_tape: {
          speaker: 'TAPE',
          mood: 'glitch',
          text: '[REEL 1991-09-14] *glass shattering* — child\'s laughter — then Kai\'s voice: "Mina, close your eyes. Don\'t look at the fire. I\'ve got you—"',
          setFlag: { HEARD_TAPE: true },
          next: 'n3'
        },
        n3: {
          speaker: 'KAI',
          mood: 'glitch',
          text: 'No. No, Mina lives down the hall in 4A. She just gave me a paper crane twenty minutes ago—',
          next: 'n4'
        },
        n4: {
          speaker: 'NADIA',
          mood: 'cold',
          text: 'Hal... there IS no apartment 4A. Cold Storage on Pier 7 holds Mercer\'s ledger. Go see what he really turned you into.',
          next: null
        }
      }
    },

    session02: {
      start: 's2_1',
      nodes: {
        s2_1: {
          speaker: 'TAPE',
          mood: 'glitch',
          text: '[MEMORY CORRUPTION // 03:11 AM] You stand outside Apartment 4A. The wooden door is blackened with soot. Yellow police tape crosses the frame: "CONDEMNED — 1991."',
          next: 's2_2'
        },
        s2_2: {
          speaker: 'MINA',
          mood: 'glitch',
          text: '(static whisper) You couldn\'t outrun the fire in slow motion, Hal. Why did you leave the crane on the floor?',
          next: 's2_3'
        },
        s2_3: {
          speaker: 'MERCER',
          mood: 'cold',
          text: 'Look at me, Kai. You disobeyed protocol. You listened to the pirate broadcast. Give me the reel from the arcade.',
          interruptAfter: 1.2,
          interruptDuration: 4.5,
          interruptChoice: { label: '[DRAW THE BLADE] "Who died in Ward 4A, Julian?"', next: 's2_draw', interrupt: true, setFlag: { drewOnMercer: true } },
          next: 's2_4'
        },
        s2_4: {
          speaker: 'MERCER',
          mood: 'cold',
          text: 'Ward 4A never existed as an apartment. I built that hallway inside your head with twelve milligrams a day so you\'d stop screaming.',
          next: 's2_5'
        },
        s2_draw: {
          speaker: 'MERCER',
          mood: 'cold',
          text: 'Careful. Even with a katana, you cannot cut a man who owns your memories. You want the truth? Pier 7. Roux is waiting to cancel your tape.',
          next: 's2_5'
        },
        s2_5: {
          speaker: 'KAI',
          mood: 'intense',
          text: 'No more envelopes. No more tea. Tonight I cut the projector.',
          next: null
        }
      }
    },

    roux: {
      start: 'r1',
      nodes: {
        r1: {
          speaker: 'ROUX',
          mood: 'glitch',
          text: '*porcelain mask cracks in half* ...Still... faster than the clock, Hal. Good.',
          next: 'r2'
        },
        r2: {
          speaker: 'KAI',
          mood: 'intense',
          text: 'Who are you? Why does Mercer keep us locked in the same tape?',
          next: 'r3'
        },
        r3: {
          speaker: 'ROUX',
          mood: 'cold',
          text: 'We weren\'t assassins. We were the guards who tried to blow the whistle on Project Solstice. He broke me with needles. He broke you with a ghost of a little girl.',
          next: 'r4'
        },
        r4: {
          speaker: 'ROUX',
          mood: 'intense',
          text: 'The penthouse conservatory. Elena Vance still has the last truth. Hurry... before the withdrawal stops your heart.',
          next: null
        }
      }
    },

    elena: {
      start: 'e1',
      nodes: {
        e1: {
          speaker: 'ELENA',
          mood: 'calm',
          text: 'Lower your blade, Hal. I kept the rain doors unlocked because I knew you\'d remember the way up eventually.',
          next: 'e2'
        },
        e2: {
          speaker: 'KAI',
          mood: 'intense',
          text: 'Is she dead? Tell me straight. No riddles. No static.',
          next: 'e3'
        },
        e3: {
          speaker: 'ELENA',
          mood: 'warm',
          text: 'When Mercer torched Ward 4A, you swallowed a lethal dose of SL-09 to buy four seconds inside a burning corridor. You threw your coat around her and pushed her out the chute.',
          next: 'e4'
        },
        e4: {
          speaker: 'ELENA',
          mood: 'warm',
          text: '*She pulls a creased yellow paper crane from her pocket.* She survived, Hal. She\'s eight years old now—waiting on the dawn train out of Sector 9. Mercer made you forget so you\'d stay his weapon.',
          choices: [
            { label: '"Take me to Mercer\'s clinic. I\'m finishing the tape."', next: 'e5', setFlag: { knowsTruth: true } }
          ]
        },
        e5: {
          speaker: 'ELENA',
          mood: 'intense',
          text: 'Destroy the master reel in his office. When his loop breaks, stop taking the drug. Even if it hurts. Especially if it hurts.',
          next: null
        }
      }
    },

    finalChoice: {
      start: 'f1',
      nodes: {
        f1: {
          speaker: 'MERCER',
          mood: 'cold',
          text: '*On the shattered marble floor, bleeding beneath the glass skylight.* ...Look at what you\'ve become, Hal. Take my last vial. Five seconds and all this blood fades back into warm rain.',
          next: 'f2'
        },
        f2: {
          speaker: 'MERCER',
          mood: 'warm',
          text: 'Back to Apartment 4B. Back to Mina knocking gently with her paper cranes. You don\'t have to carry the fire alone. Isn\'t a kind lie better than an empty morning?',
          choices: [
            { label: 'CRUSH THE VIAL. BURN THE MASTER TAPE.', next: 'f_good', setFlag: { ending: 'true' } },
            { label: 'TAKE THE VIAL. KEEP THE DREAM ALIVE.', next: 'f_bad', setFlag: { ending: 'overwrite' } }
          ]
        },
        f_good: {
          speaker: 'KAI',
          mood: 'calm',
          text: 'She\'s not a ghost on your cassette, Julian. I don\'t need to rewind anymore.',
          triggerEnding: 'true',
          next: null
        },
        f_bad: {
          speaker: 'MERCER',
          mood: 'cold',
          text: '*A soft metallic click. The VHS spool whirs backward.* Sleep well, Hal. I\'ll slide Tape 06 under your door at midnight.',
          triggerEnding: 'overwrite',
          next: null
        }
      }
    }
  };
})((window.RZ = window.RZ || {}));
