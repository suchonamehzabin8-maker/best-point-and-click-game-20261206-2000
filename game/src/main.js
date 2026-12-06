// The Clockwork Conservatory — a point-and-click adventure.
// Wren, a botanist-mechanic, must drain a flooded glasshouse, read the tide
// chart in its library, and ring the dawn-bell so the sun-seed can bloom.
// Mouse: click to walk / interact, verb buttons + inventory at the bottom.
// Keyboard: arrows or A/D walk, E interacts, 1-4 verbs, Tab highlights
// hotspots, H hint, M mute, Esc pause. Progress saves to localStorage.
//
// ?shot=cover|library|bell|ending&seed=N stages a deterministic scene for
// screenshots. ?selftest=1 plays the whole puzzle chain through the real
// interaction functions and reports window.__selftest.

import { drawRoom1, drawRoom2, drawRoom3, drawWren, drawPell, drawPortrait, drawItemIcon, drawTitleVista, drawVignette, drawGrain, rr, glow, CHIME_X, SYMBOLS } from './art.js';
import { ensureAudio, setMuted, setPad, sfx } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');
const SELFTEST = params.get('selftest') === '1';
const SAVE_KEY = 'clockwork-conservatory-save-v1';

const ITEM_NAMES = { shears: 'Pruning shears', key: 'Brass key', vial: 'Glass vial', glowvial: 'Glowing vial', seed: 'Sun-seed' };
const VERBS = ['Look', 'Take', 'Use', 'Talk'];
const DIAL_TARGET = [0, 1, 2]; // shell, wave, star — as the tide chart says
const CHIME_SEQ = [1, 3, 0, 2];

function freshState() {
  return {
    screen: 'title', room: 0,
    flags: {
      talkedPell: false, shearsTaken: false, vineCut: false, leverPulled: false,
      basinLooted: false, gateOpen: false, chartRead: false, vaultOpen: false,
      seedTaken: false, planted: false, watered: false, bellRung: false,
    },
    inventory: [],
    dials: [1, 2, 0], dialSpin: [0, 0, 0],
    water: 1, sprout: 0, dawn: 0, bloom: 0, bellSwing: 0,
    chimeSwing: [0, 0, 0, 0], litChime: -1,
    chimePhase: 'idle', chimeStep: 0, chimeTimer: 0, chimeInput: 0,
    verb: 'Use', selectedItem: null, highlight: false,
    player: { x: 300, y: 600, tx: 300, ty: 600, facing: 1, phase: 0, moving: false, reach: 0, pending: null },
    dialogue: null, toast: null, toastT: 0,
    hints: 0, clicks: 0, startedAt: 0, elapsed: 0, won: false,
    time: 0, hoverId: null, mouse: { x: 640, y: 360 },
    keys: {}, showHelp: false, pellTalked2: false,
  };
}
let S = freshState();

function has(id) { return S.inventory.includes(id); }
function give(id) { if (!has(id)) S.inventory.push(id); }
function takeAway(id) { S.inventory = S.inventory.filter((i) => i !== id); if (S.selectedItem === id) S.selectedItem = null; }
function announce(msg) { statusEl.textContent = msg; }

function save() {
  if (SHOT || SELFTEST) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      room: S.room, flags: S.flags, inventory: S.inventory, dials: S.dials,
      water: S.water, sprout: S.sprout, hints: S.hints, clicks: S.clicks,
      elapsed: S.elapsed, px: S.player.x, py: S.player.y,
    }));
  } catch { /* storage unavailable: progress lasts this visit */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    S.room = d.room; S.flags = d.flags; S.inventory = d.inventory; S.dials = d.dials;
    S.water = d.water; S.sprout = d.sprout; S.hints = d.hints; S.clicks = d.clicks;
    S.elapsed = d.elapsed; S.player.x = d.px; S.player.y = d.py; S.player.tx = d.px; S.player.ty = d.py;
    S.startedAt = performance.now() / 1000 - S.elapsed;
    return true;
  } catch { return false; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }

// ---- objectives & hints ----------------------------------------------------
function objective() {
  const f = S.flags;
  if (S.won) return 'Dawn has returned to Vessaline.';
  if (S.room === 0) {
    if (!f.talkedPell) return 'Talk to Pell by the plant bench.';
    if (!f.shearsTaken) return 'Find something sharp for the pump vines.';
    if (!f.vineCut) return 'Cut the vines choking the pump.';
    if (!f.leverPulled) return 'Pull the pump lever to drain the water.';
    if (!f.basinLooted) return 'Search the drained basin.';
    if (!f.gateOpen) return 'Unlock the tide-gate with the brass key.';
    return 'Go through the tide-gate to the library.';
  }
  if (S.room === 1) {
    if (!f.chartRead) return 'Read the tide chart for the sluice order.';
    if (!f.vaultOpen) return 'Set the three sluice dials: shell, wave, star.';
    if (!f.seedTaken) return 'Take the sun-seed from the vault.';
    if (!has('glowvial')) return 'Fill the vial at the plankton pool.';
    return 'Climb to the bell garden rooftop (right).';
  }
  if (!f.planted) return 'Plant the sun-seed in the central planter.';
  if (!f.watered) return 'Water the seed with the glowing vial.';
  if (!f.bellRung) return 'Ring the great bell, then answer the fireflies.';
  return 'Watch the dawn break.';
}

function hintLine() {
  const f = S.flags;
  if (S.room === 0) {
    if (!f.talkedPell) return 'Pell the gardener stands by the left bench. Choose Talk, then click him.';
    if (!f.shearsTaken) return 'Pruning shears rest on the plant bench. Take them.';
    if (!f.vineCut) return 'Select the shears in your satchel, then click the pump vines.';
    if (!f.leverPulled) return 'The red-handled lever is free now. Pull it.';
    if (!f.basinLooted) return 'The drained basin glints — a key and a vial wait there.';
    if (!f.gateOpen) return 'Select the brass key, then click the tide-gate lock.';
    return 'The gate stands open. Click it to enter the library.';
  }
  if (S.room === 1) {
    if (!f.chartRead) return 'The tide chart hangs left of the dials. Look at it closely.';
    if (!f.vaultOpen) return 'Click each dial to turn it: first shell, then wave, then star.';
    if (!f.seedTaken) return 'The vault is open. Take the sun-seed.';
    if (!has('glowvial')) return 'Select the glass vial, then click the glowing pool.';
    return 'The stair to the roof is at the right edge. Click it.';
  }
  if (!f.planted) return 'Select the sun-seed, then click the central planter.';
  if (!f.watered) return 'Select the glowing vial, then click the planted seed.';
  if (!f.bellRung) return 'Click the great bell rope, watch which chimes the fireflies light, then click them in the same order.';
  return 'Dawn is coming. Enjoy it.';
}

// ---- dialogue --------------------------------------------------------------
function say(lines, onDone = null) {
  S.dialogue = { lines, i: 0, chars: 0, onDone };
  announce(lines[0].text);
}
function advanceDialogue() {
  const d = S.dialogue;
  if (!d) return;
  const line = d.lines[d.i];
  if (line.choices) return; // must pick a choice
  if (d.chars < line.text.length) { d.chars = line.text.length; return; }
  d.i++; d.chars = 0;
  if (d.i >= d.lines.length) {
    const done = d.onDone;
    S.dialogue = null;
    if (done) done();
  } else {
    announce(d.lines[d.i].text);
  }
}
function chooseDialogue(idx) {
  const d = S.dialogue;
  if (!d) return;
  const line = d.lines[d.i];
  if (!line.choices || !line.choices[idx]) return;
  const choice = line.choices[idx];
  sfx.click();
  const rest = choice.reply || [];
  d.lines = [...d.lines.slice(0, d.i + 1), ...rest, ...d.lines.slice(d.i + 1)];
  d.lines[d.i] = { who: 'Wren', text: choice.label };
  d.i++; d.chars = 0;
  if (d.i >= d.lines.length) { const done = d.onDone; S.dialogue = null; if (done) done(); }
  else announce(d.lines[d.i].text);
}
function toast(text) { S.toast = text; S.toastT = 3.2; announce(text); }

// ---- hotspots ---------------------------------------------------------------
function hotspots() {
  const f = S.flags;
  if (S.room === 0) {
    const hs = [
      { id: 'pell', name: 'Pell the gardener', x: 300, y: 420, w: 84, h: 165, wx: 252, wy: 590 },
      { id: 'bench', name: f.shearsTaken ? 'Plant bench' : 'Pruning shears', x: 96, y: 448, w: 190, h: 84, wx: 190, wy: 590 },
      { id: 'pump', name: f.vineCut ? 'Pump lever' : 'Vine-choked pump', x: 498, y: 416, w: 130, h: 150, wx: 560, wy: 600 },
      { id: 'basin', name: 'Drained basin', x: 812, y: 496, w: 186, h: 96, wx: 905, wy: 600 },
      { id: 'gate', name: 'Tide-gate', x: 1168, y: 284, w: 104, h: 276, wx: 1120, wy: 585 },
      { id: 'tile', name: 'Loose floor tile', x: 376, y: 568, w: 108, h: 34, wx: 430, wy: 600 },
    ];
    return hs;
  }
  if (S.room === 1) {
    return [
      { id: 'chart', name: 'Tide chart', x: 116, y: 326, w: 164, h: 134, wx: 200, wy: 560 },
      { id: 'dial0', name: 'Sluice dial I', x: 472, y: 356, w: 84, h: 84, wx: 513, wy: 545 },
      { id: 'dial1', name: 'Sluice dial II', x: 572, y: 356, w: 84, h: 84, wx: 613, wy: 545 },
      { id: 'dial2', name: 'Sluice dial III', x: 672, y: 356, w: 84, h: 84, wx: 713, wy: 545 },
      { id: 'pool', name: 'Plankton pool', x: 764, y: 540, w: 232, h: 76, wx: 880, wy: 600 },
      { id: 'vault', name: 'Seed vault', x: 1076, y: 308, w: 164, h: 252, wx: 1080, wy: 560 },
      { id: 'stairs', name: 'Roof stair', x: 1228, y: 430, w: 52, h: 170, wx: 1200, wy: 585 },
      { id: 'back0', name: 'Back to conservatory', x: 0, y: 430, w: 44, h: 170, wx: 80, wy: 585 },
    ];
  }
  const hs = [
    { id: 'bell', name: 'Dawn bell', x: 232, y: 136, w: 200, h: 320, wx: 330, wy: 540 },
    { id: 'planter', name: 'Central planter', x: 552, y: 470, w: 176, h: 140, wx: 640, wy: 600 },
    { id: 'back1', name: 'Down to library', x: 0, y: 430, w: 44, h: 170, wx: 80, wy: 585 },
  ];
  CHIME_X.forEach((cx, i) => hs.push({ id: 'chime' + i, name: 'Chime ' + (i + 1), x: cx - 30, y: 196, w: 60, h: 110, wx: cx, wy: 520 }));
  return hs;
}
function hotspotAt(x, y) {
  return hotspots().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}
function verbHint(h) {
  if (!h) return '';
  if (S.selectedItem) return `Use ${ITEM_NAMES[S.selectedItem].toLowerCase()} on ${h.name.toLowerCase()}`;
  const f = S.flags;
  if (h.id === 'pell') return 'Talk to Pell';
  if (h.id === 'bench' && !f.shearsTaken) return 'Take pruning shears';
  if (h.id === 'pump') return f.vineCut ? 'Pull pump lever' : 'Examine vine-choked pump';
  if (h.id === 'basin') return 'Search drained basin';
  if (h.id === 'gate') return f.gateOpen ? 'Enter the tide library' : 'Examine tide-gate';
  if (h.id === 'chart') return 'Read tide chart';
  if (h.id.startsWith('dial')) return 'Turn sluice dial';
  if (h.id === 'pool') return 'Examine plankton pool';
  if (h.id === 'vault') return f.vaultOpen && !f.seedTaken ? 'Take sun-seed' : 'Examine seed vault';
  if (h.id === 'stairs') return 'Climb to the bell garden';
  if (h.id === 'bell') return 'Ring the dawn bell';
  if (h.id.startsWith('chime')) return 'Ring chime';
  if (h.id === 'planter') return 'Examine central planter';
  return `${S.verb} ${h.name.toLowerCase()}`;
}

// ---- puzzle interactions -----------------------------------------------------
function goRoom(room, px, py) {
  S.room = room;
  S.player.x = px; S.player.y = py; S.player.tx = px; S.player.ty = py;
  S.player.pending = null;
  setPad(room);
  save();
}

function pellTalk() {
  const f = S.flags;
  if (!f.talkedPell) {
    say([
      { who: 'Pell', text: 'Oh — little gardener. Careful, the floor drinks ankles today.' },
      { who: 'Wren', text: 'Pell! The dawn-bell stopped and the tide is rising. What happened to the pump?' },
      {
        who: 'Pell', text: 'The pump drinks only when the vines let go, little gardener. Ask, and I shall creak an answer.',
        choices: [
          { label: 'How do I free the pump?', reply: [{ who: 'Pell', text: 'Shears, dear heart. Mine rest on the bench — take them, cut the green hands, then pull the red lever.' }] },
          { label: 'Where is the sun-seed?', reply: [{ who: 'Pell', text: 'Locked in the library vault, past the tide-gate. The basin keeps the key, once the water leaves.' }] },
          { label: 'Are you hurt, Pell?', reply: [{ who: 'Pell', text: 'Only my voice-box. It crackles, but the garden still hears me. Now — shears, vines, lever.' }] },
        ],
      },
    ], () => { f.talkedPell = true; save(); });
  } else if (!f.vineCut) {
    say([{ who: 'Pell', text: 'Shears on the bench, vines on the pump, red lever after. You remember.' }]);
  } else if (!f.basinLooted) {
    say([{ who: 'Pell', text: 'Hear that? The basin is sighing dry. Something glints in it, I think.' }]);
  } else if (!f.gateOpen) {
    say([{ who: 'Pell', text: 'The brass key turns the tide-gate, Wren. The library waits beyond.' }]);
  } else {
    say([{ who: 'Pell', text: 'Go on, little gardener. I shall mind the seedlings. Bring us the dawn.' }]);
  }
}

function interact(id) {
  const f = S.flags;
  S.player.reach = 1;
  if (S.selectedItem) { useItemOn(S.selectedItem, id); return; }
  const verb = S.verb;
  if (S.room === 0) {
    if (id === 'pell') { pellTalk(); return; }
    if (id === 'bench') {
      if (!f.shearsTaken) {
        f.shearsTaken = true; give('shears'); sfx.pickup();
        say([{ who: 'Wren', text: 'Pell\u2019s pruning shears. Sharp enough for pump vines, I hope.' }], save);
      } else say([{ who: 'Wren', text: 'Seedlings in terracotta. They lean toward a sun that isn\u2019t there.' }]);
      return;
    }
    if (id === 'pump') {
      if (!f.vineCut) {
        if (has('shears')) { cutVines(); return; }
        sfx.clunk();
        say([{ who: 'Wren', text: 'The lever won\u2019t budge — vines have the whole pump in a green fist. I need something sharp.' }]);
      } else if (!f.leverPulled) {
        f.leverPulled = true; sfx.drain();
        say([{ who: 'Wren', text: 'There — the pump coughs, then roars. Watch the water go!' }], save);
      } else say([{ who: 'Wren', text: 'The pump hums contentedly. The conservatory breathes again.' }]);
      return;
    }
    if (id === 'basin') {
      if (S.water > 0.4) { say([{ who: 'Wren', text: 'Too deep to search. Drain the conservatory first.' }]); return; }
      if (!f.basinLooted) {
        f.basinLooted = true; give('key'); give('vial'); sfx.pickup();
        say([{ who: 'Wren', text: 'A brass key and a glass vial, kept safe in the basin. The key must fit the tide-gate.' }], save);
      } else say([{ who: 'Wren', text: 'Just wet stone and a few brave snails now.' }]);
      return;
    }
    if (id === 'gate') {
      if (f.gateOpen) { sfx.click(); goRoom(1, 120, 600); toast('The Tide Library'); return; }
      if (has('key')) { unlockGate(); return; }
      sfx.clunk();
      say([{ who: 'Wren', text: 'Locked fast. The keyhole is brass and old — the key must be somewhere in this room.' }]);
      return;
    }
    if (id === 'tile') {
      say([{ who: 'Wren', text: 'A loose tile. Under it: three coins, a button, and a very surprised beetle. I\u2019ll leave them be.' }]);
      return;
    }
  }
  if (S.room === 1) {
    if (id === 'chart') {
      if (!f.chartRead) {
        f.chartRead = true; sfx.success();
        say([
          { who: 'Wren', text: 'The tide chart. Three sluice marks in order: shell first…' },
          { who: 'Wren', text: '…then wave, then star. Shell, wave, star. I\u2019ll remember.' },
        ], save);
      } else say([{ who: 'Wren', text: 'Shell, wave, star. The chart is patient; the tide less so.' }]);
      return;
    }
    if (id.startsWith('dial')) {
      const i = Number(id.slice(4));
      S.dials[i] = (S.dials[i] + 1) % 3;
      S.dialSpin[i] = 0.001;
      sfx.clunk();
      checkDials();
      return;
    }
    if (id === 'pool') {
      if (has('vial')) { fillVial(); return; }
      say([{ who: 'Wren', text: 'Plankton, glowing like bottled starlight. If only I had a vial…' }]);
      return;
    }
    if (id === 'vault') {
      if (!f.vaultOpen) {
        sfx.clunk();
        say([{ who: 'Wren', text: f.chartRead ? 'The vault wheel won\u2019t turn. The sluices must be set first: shell, wave, star.' : 'A seed vault, sealed by three sluices. Something in this room must explain the order.' }]);
        return;
      }
      if (!f.seedTaken) {
        f.seedTaken = true; give('seed'); sfx.pickup();
        say([{ who: 'Wren', text: 'The sun-seed. Warm as a held hand. To the rooftop with you.' }], save);
      } else say([{ who: 'Wren', text: 'Empty cushions and the smell of stored summers.' }]);
      return;
    }
    if (id === 'stairs') {
      if (!f.seedTaken) { say([{ who: 'Wren', text: 'Not yet — the sun-seed is still in the vault.' }]); return; }
      goRoom(2, 150, 600); toast('The Bell Garden'); return;
    }
    if (id === 'back0') { goRoom(0, 1080, 600); return; }
  }
  if (S.room === 2) {
    if (id === 'back1') { goRoom(1, 1160, 600); return; }
    if (id === 'planter') {
      if (!f.planted) {
        if (has('seed')) { plantSeed(); return; }
        say([{ who: 'Wren', text: 'Rich, dark soil, waiting. The sun-seed belongs here.' }]);
        return;
      }
      if (!f.watered) {
        if (has('glowvial')) { waterSeed(); return; }
        say([{ who: 'Wren', text: 'Planted, but thirsty. Glowing plankton water would wake it.' }]);
        return;
      }
      say([{ who: 'Wren', text: 'The sprout glows faintly, listening for the bell.' }]);
      return;
    }
    if (id === 'bell') {
      if (!f.watered) { say([{ who: 'Wren', text: 'The bell will only wake a watered seed. Plant and water first.' }]); return; }
      if (f.bellRung) { say([{ who: 'Wren', text: 'It tolls in my ribs still. Dawn is on its way.' }]); return; }
      startChimeSequence();
      return;
    }
    if (id.startsWith('chime')) {
      const i = Number(id.slice(5));
      ringChime(i);
      return;
    }
  }
  if (verb === 'Look') say([{ who: 'Wren', text: 'Nothing more to learn from that just now.' }]);
}

function cutVines() {
  const f = S.flags;
  f.vineCut = true; sfx.snip();
  say([{ who: 'Wren', text: 'Snip, snip — the green hands let go. Now the red lever should move.' }], save);
}
function unlockGate() {
  const f = S.flags;
  f.gateOpen = true; sfx.unlock();
  say([{ who: 'Wren', text: 'The brass key turns with a sigh of old gears. The library is open.' }], save);
}
function fillVial() {
  takeAway('vial'); give('glowvial'); sfx.splash();
  say([{ who: 'Wren', text: 'The vial fills with living light. It hums, very softly, against my palm.' }], save);
}
function plantSeed() {
  const f = S.flags;
  f.planted = true; takeAway('seed'); sfx.grow();
  say([{ who: 'Wren', text: 'There. Sleep well, little sun. Now — water.' }], save);
}
function waterSeed() {
  const f = S.flags;
  f.watered = true; takeAway('glowvial'); give('vial'); sfx.splash();
  say([{ who: 'Wren', text: 'The glowing water sinks in… and the soil answers with light. It\u2019s sprouting!' }], save);
}

function useItemOn(item, id) {
  const f = S.flags;
  const wrong = (text) => { sfx.error(); say([{ who: 'Wren', text }]); };
  if (item === 'shears' && id === 'pump' && !f.vineCut) { S.selectedItem = null; cutVines(); return; }
  if (item === 'key' && id === 'gate' && !f.gateOpen) { S.selectedItem = null; unlockGate(); return; }
  if (item === 'vial' && id === 'pool') { S.selectedItem = null; fillVial(); return; }
  if (item === 'seed' && id === 'planter' && !f.planted) { S.selectedItem = null; plantSeed(); return; }
  if (item === 'glowvial' && id === 'planter' && f.planted && !f.watered) { S.selectedItem = null; waterSeed(); return; }
  if (item === 'shears' && id === 'pell') { wrong('Pell raises a brass eyebrow. \u201CPlease do not prune the gardener.\u201D'); return; }
  if (item === 'key' && id === 'vault') { wrong('The vault has no keyhole — only sluices and patience.'); return; }
  wrong(`The ${ITEM_NAMES[item].toLowerCase()} doesn\u2019t help with that.`);
}

function checkDials() {
  const f = S.flags;
  if (f.vaultOpen) return;
  const ok = S.dials.every((d, i) => d === DIAL_TARGET[i]);
  if (ok && f.chartRead) {
    f.vaultOpen = true; sfx.vault(); sfx.success();
    say([{ who: 'Wren', text: 'Shell… wave… star. Somewhere below, water agrees — the vault is opening!' }], save);
  } else if (ok && !f.chartRead) {
    say([{ who: 'Wren', text: 'The dials feel right, but the sluices stay shut. I should read the tide chart first.' }]);
  }
}

// ---- the firefly chime sequence ---------------------------------------------
function startChimeSequence() {
  S.chimePhase = 'showing'; S.chimeStep = 0; S.chimeTimer = 0; S.chimeInput = 0;
  S.bellSwing = 1; sfx.bell();
  say([{ who: 'Wren', text: 'The bell tolls… and the fireflies answer. Watch which chimes they light.' }]);
}
function ringChime(i) {
  S.chimeSwing[i] = 1; sfx.chime(i);
  if (S.chimePhase !== 'input') {
    if (S.chimePhase === 'idle') say([{ who: 'Wren', text: 'Pretty — but the fireflies must lead. Ring the great bell first.' }]);
    return;
  }
  if (i === CHIME_SEQ[S.chimeInput]) {
    S.chimeInput++;
    if (S.chimeInput >= CHIME_SEQ.length) {
      S.chimePhase = 'done'; S.flags.bellRung = true;
      sfx.bell(); sfx.success(); S.bellSwing = 1;
      say([
        { who: 'Wren', text: 'Shell-song, wave-song… yes! The whole roof is humming.' },
        { who: 'Pell', text: 'I can hear it from the glasshouse, little gardener. Look — look at the sky!' },
      ], () => { S.won = true; save(); });
    }
  } else {
    sfx.error();
    S.chimePhase = 'showing'; S.chimeStep = 0; S.chimeTimer = 0; S.chimeInput = 0;
    say([{ who: 'Wren', text: 'No — that broke the pattern. The fireflies will show me again.' }]);
  }
}

// ---- update ------------------------------------------------------------------
const FLOOR = { x0: 60, x1: 1220, y0: 515, y1: 604 };
function clampFloor(p) {
  p.tx = Math.max(FLOOR.x0, Math.min(FLOOR.x1, p.tx));
  p.ty = Math.max(FLOOR.y0, Math.min(FLOOR.y1, p.ty));
}
function walkTo(x, y, pending = null) {
  const p = S.player;
  p.tx = x; p.ty = y; clampFloor(p);
  p.pending = pending;
  if (x !== p.x) p.facing = x > p.x ? 1 : -1;
}
let stepTick = 0;
function update(dt) {
  S.time += dt;
  const f = S.flags;
  // water drains after the lever is pulled
  if (f.leverPulled && S.water > 0) S.water = Math.max(0, S.water - dt * 0.35);
  // sprout + dawn animation
  if (f.watered && S.sprout < 1) S.sprout = Math.min(1, S.sprout + dt * 0.25);
  if (S.won) { S.dawn = Math.min(1, S.dawn + dt * 0.12); S.bloom = Math.min(1, S.bloom + dt * 0.15); }
  S.bellSwing = Math.max(0, S.bellSwing - dt * 0.3);
  S.chimeSwing = S.chimeSwing.map((v) => Math.max(0, v - dt * 1.4));
  S.dialSpin = S.dialSpin.map((v) => (v > 0 ? Math.min(1, v + dt * 2.2) : 0));
  S.dialSpin = S.dialSpin.map((v) => (v >= 1 ? 0 : v));
  if (S.toastT > 0) S.toastT -= dt;
  // dialogue typewriter
  if (S.dialogue) {
    const line = S.dialogue.lines[S.dialogue.i];
    if (line && S.dialogue.chars < line.text.length) {
      S.dialogue.chars = Math.min(line.text.length, S.dialogue.chars + dt * 46);
      if (Math.floor(S.dialogue.chars) % 3 === 0 && line.who === 'Pell') sfx.blip();
    }
  }
  // firefly chime show-phase
  if (S.chimePhase === 'showing') {
    S.chimeTimer += dt;
    const idx = Math.floor(S.chimeTimer / 0.85);
    if (idx < CHIME_SEQ.length) {
      const lit = CHIME_SEQ[idx];
      if (S.litChime !== lit) { S.litChime = lit; S.chimeSwing[lit] = 1; sfx.chime(lit); }
    } else {
      S.litChime = -1; S.chimePhase = 'input'; S.chimeInput = 0;
      toast('Your turn — ring the chimes in the fireflies\u2019 order.');
    }
  } else if (S.chimePhase !== 'input') S.litChime = -1;
  // keyboard walking
  const p = S.player;
  if (S.screen === 'play' && !S.dialogue) {
    const left = S.keys['arrowleft'] || S.keys['a'];
    const right = S.keys['arrowright'] || S.keys['d'];
    const up = S.keys['arrowup'] || S.keys['w'];
    const down = S.keys['arrowdown'] || S.keys['s'];
    if (left || right || up || down) {
      p.pending = null;
      p.tx = p.x + ((right ? 1 : 0) - (left ? 1 : 0)) * 60;
      p.ty = p.y + ((down ? 1 : 0) - (up ? 1 : 0)) * 40;
      clampFloor(p);
    }
  }
  // movement toward target
  const dx = p.tx - p.x, dy = p.ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const speed = 235;
    const step = Math.min(dist, speed * dt);
    p.x += (dx / dist) * step; p.y += (dy / dist) * step;
    if (Math.abs(dx) > 2) p.facing = dx > 0 ? 1 : -1;
    p.moving = true; p.phase += dt * 9;
    stepTick += dt;
    if (stepTick > 0.34) { stepTick = 0; sfx.step(); }
  } else {
    p.moving = false;
    if (p.pending) { const id = p.pending; p.pending = null; interact(id); }
  }
  p.reach = Math.max(0, p.reach - dt * 1.6);
  if (S.screen === 'play' && !S.won) S.elapsed = performance.now() / 1000 - S.startedAt;
}

// ---- rendering: scenes + characters ------------------------------------------
function playerScale() { return 0.8 + ((S.player.y - FLOOR.y0) / (FLOOR.y1 - FLOOR.y0)) * 0.3; }

function drawScene() {
  const par = (S.mouse.x - 640) * 0.012;
  const t = S.time;
  if (S.room === 0) {
    drawRoom1(ctx, { water: S.water, vineCut: S.flags.vineCut, leverPulled: S.flags.leverPulled, basinLooted: S.flags.basinLooted, gateOpen: S.flags.gateOpen }, t, par);
    // shears resting on the bench until taken
    if (!S.flags.shearsTaken) {
      glow(ctx, 196, 478, 34, '#ffd98a', 0.3 + Math.sin(t * 3) * 0.08);
      drawItemIcon(ctx, 'shears', 196, 480, 1.15, t);
    }
    drawPell(ctx, 342, 582, 1.0, t, -1);
    drawWren(ctx, S.player.x, S.player.y, playerScale(), S.player.facing, S.player.phase, S.player.moving, S.player.reach);
  } else if (S.room === 1) {
    drawRoom2(ctx, { dials: S.dials, dialSpin: S.dialSpin, vaultOpen: S.flags.vaultOpen, seedTaken: S.flags.seedTaken, chartRead: S.flags.chartRead }, t, par);
    drawWren(ctx, S.player.x, S.player.y, playerScale(), S.player.facing, S.player.phase, S.player.moving, S.player.reach);
  } else {
    drawRoom3(ctx, { planted: S.flags.planted, sprout: S.sprout, litChime: S.litChime, dawn: S.dawn, bloom: S.bloom, bellSwing: S.bellSwing, chimeSwing: S.chimeSwing }, t, par);
    if (S.won || S.dawn > 0.4) drawPell(ctx, 770, 588, 0.95, t, -1);
    drawWren(ctx, S.player.x, S.player.y, playerScale(), S.player.facing, S.player.phase, S.player.moving, S.player.reach);
  }
  // gentle hotspot pulses so usable things read as usable
  const pulse = 0.16 + Math.sin(t * 2.6) * 0.06;
  for (const h of hotspots()) {
    if (h.id.startsWith('back') || h.id === 'stairs') continue;
    glow(ctx, h.x + h.w / 2, h.y + h.h / 2, Math.max(h.w, h.h) * 0.55, '#ffd98a', pulse * 0.55);
  }
  drawVignette(ctx, W, H);
  drawGrain(ctx, W, H);
}

// ---- rendering: UI -------------------------------------------------------------
const UI_Y = 612;
function panel(x, y, w, h, fill = 'rgba(24,32,38,0.88)') {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.55)'; ctx.lineWidth = 1.6; rr(ctx, x, y, w, h, 12); ctx.stroke();
}
function drawUI() {
  // objective (top-left)
  panel(16, 14, 470, 52);
  ctx.fillStyle = '#e8b34b'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', 30, 36);
  ctx.fillStyle = '#f4e9d0'; ctx.font = '15px Georgia, serif';
  ctx.fillText(objective(), 30, 56);
  // room name (top-right)
  const roomNames = ['I · The Flooded Conservatory', 'II · The Tide Library', 'III · The Bell Garden'];
  panel(W - 330, 14, 314, 40);
  ctx.fillStyle = '#f4e9d0'; ctx.font = 'italic 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(roomNames[S.room], W - 32, 40);
  // bottom bar: verbs, inventory, hint/mute
  panel(10, UI_Y, W - 20, 98);
  ctx.textAlign = 'left'; ctx.fillStyle = '#e8b34b'; ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('VERBS', 24, UI_Y + 22);
  VERBS.forEach((v, i) => {
    const x = 24 + i * 76, y = UI_Y + 30;
    const active = S.verb === v && !S.selectedItem;
    ctx.fillStyle = active ? '#e8b34b' : 'rgba(244,233,208,0.12)';
    rr(ctx, x, y, 68, 34, 8); ctx.fill();
    ctx.strokeStyle = active ? '#fff3d0' : 'rgba(232,179,75,0.5)'; ctx.lineWidth = 1.4; rr(ctx, x, y, 68, 34, 8); ctx.stroke();
    ctx.fillStyle = active ? '#2c2417' : '#f4e9d0'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(v, x + 34, y + 22);
  });
  ctx.textAlign = 'left'; ctx.fillStyle = '#e8b34b'; ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('SATCHEL', 352, UI_Y + 22);
  // inventory slots
  for (let i = 0; i < 5; i++) {
    const x = 352 + i * 74, y = UI_Y + 30;
    ctx.fillStyle = 'rgba(244,233,208,0.08)'; rr(ctx, x, y, 64, 54, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(232,179,75,0.4)'; ctx.lineWidth = 1.4; rr(ctx, x, y, 64, 54, 9); ctx.stroke();
    const id = S.inventory[i];
    if (id) {
      if (S.selectedItem === id) { ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2.6; rr(ctx, x, y, 64, 54, 9); ctx.stroke(); glow(ctx, x + 32, y + 27, 40, '#ffd98a', 0.3); }
      drawItemIcon(ctx, id, x + 32, y + 27, 1.15, S.time);
    }
  }
  // hovered item name / verb hint line
  const hoverItem = inventoryAt(S.mouse.x, S.mouse.y);
  const hintText = hoverItem ? ITEM_NAMES[hoverItem] : (S.hoverId ? verbHint(hotspotById(S.hoverId)) : (S.selectedItem ? `${ITEM_NAMES[S.selectedItem]} selected — click where to use it` : 'Click to walk · Tab highlights hotspots · H for a hint'));
  ctx.fillStyle = '#f4e9d0'; ctx.font = 'italic 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(hintText, 352, UI_Y + 96 - 2);
  // hint + mute + pause buttons
  drawSmallButton(W - 250, UI_Y + 30, 70, 34, 'Hint (H)');
  drawSmallButton(W - 170, UI_Y + 30, 70, 34, 'Sound (M)');
  drawSmallButton(W - 90, UI_Y + 30, 70, 34, 'Pause');
  ctx.fillStyle = 'rgba(244,233,208,0.65)'; ctx.font = '12px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(`Hints used: ${S.hints}`, W - 24, UI_Y + 88);
  // hotspot highlight labels (clamped on-screen)
  if (S.highlight || S.hoverId) {
    for (const h of hotspots()) {
      if (!S.highlight && h.id !== S.hoverId) continue;
      ctx.font = 'bold 14px Georgia, serif';
      const tw = ctx.measureText(h.name).width + 18;
      const cx = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, h.x + h.w / 2));
      const cy = Math.max(24, h.y - 10);
      ctx.fillStyle = h.id === S.hoverId ? 'rgba(232,179,75,0.95)' : 'rgba(24,32,38,0.85)';
      rr(ctx, cx - tw / 2, cy - 16, tw, 24, 8); ctx.fill();
      ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 1.3; rr(ctx, cx - tw / 2, cy - 16, tw, 24, 8); ctx.stroke();
      ctx.fillStyle = h.id === S.hoverId ? '#2c2417' : '#f4e9d0'; ctx.textAlign = 'center';
      ctx.fillText(h.name, cx, cy + 1);
      ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 2;
      rr(ctx, h.x, h.y, h.w, h.h, 10); ctx.stroke();
    }
  }
  // toast
  if (S.toastT > 0 && S.toast) {
    ctx.font = 'bold 17px Georgia, serif';
    const tw = ctx.measureText(S.toast).width + 36;
    panel(640 - tw / 2, 84, tw, 40, 'rgba(44,36,23,0.92)');
    ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'center';
    ctx.fillText(S.toast, 640, 110);
  }
  if (S.dialogue) drawDialogue();
}
function drawSmallButton(x, y, w, h, label) {
  const hov = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.fillStyle = hov ? 'rgba(232,179,75,0.85)' : 'rgba(244,233,208,0.12)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.6)'; ctx.lineWidth = 1.4; rr(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.fillStyle = hov ? '#2c2417' : '#f4e9d0'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 22);
}
function hotspotById(id) { return hotspots().find((h) => h.id === id) || null; }
function inventoryAt(x, y) {
  if (y < UI_Y + 30 || y > UI_Y + 84) return null;
  for (let i = 0; i < S.inventory.length; i++) {
    const sx = 352 + i * 74;
    if (x >= sx && x <= sx + 64) return S.inventory[i];
  }
  return null;
}

const DLG = { x: 56, y: 498, w: 768, h: 106 };
function choiceY(i, count) { return DLG.y - (count - i) * 44 - 8; }
function drawDialogue() {
  const d = S.dialogue;
  const line = d.lines[d.i];
  if (!line) return;
  const { x, y, w, h } = DLG;
  panel(x, y, w, h, 'rgba(250,243,224,0.96)');
  drawPortrait(ctx, line.who, x + 14, y + 14, 66);
  ctx.fillStyle = '#8a5a16'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(line.who.toUpperCase(), x + 96, y + 32);
  ctx.fillStyle = '#2c2417'; ctx.font = '18px Georgia, serif';
  const shown = line.text.slice(0, Math.floor(d.chars));
  wrapText(shown, x + 96, y + 58, w - 122, 24);
  if (line.choices && d.chars >= line.text.length) {
    line.choices.forEach((c, i) => {
      const cy = choiceY(i, line.choices.length);
      const hov = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= cy && S.mouse.y <= cy + 38;
      ctx.fillStyle = hov ? '#e8b34b' : 'rgba(250,243,224,0.95)';
      rr(ctx, x, cy, w, 38, 10); ctx.fill();
      ctx.strokeStyle = '#8a5a16'; ctx.lineWidth = 1.6; rr(ctx, x, cy, w, 38, 10); ctx.stroke();
      ctx.fillStyle = '#2c2417'; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}. ${c.label}`, x + w / 2, cy + 25);
    });
  } else if (d.chars >= line.text.length) {
    ctx.fillStyle = '#8a5a16'; ctx.font = 'italic 13px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText('click / Space ▸', x + w - 16, y + h - 10);
  }
}
function wrapText(text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lh; }
    else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

// ---- screens: title, pause, help, win -----------------------------------------
function drawTitle() {
  drawTitleVista(ctx, S.time);
  drawVignette(ctx, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Vessaline is drowning. The dawn-bell is silent.', 640, 118);
  ctx.fillStyle = '#fff6d8'; ctx.font = 'bold 64px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
  ctx.fillText('The Clockwork', 640, 186);
  ctx.fillText('Conservatory', 640, 254);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#f4e9d0'; ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('A point-and-click adventure of pumps, tides and one stubborn seed', 640, 292);
  const buttons = titleButtons();
  for (const b of buttons) {
    const hov = S.mouse.x >= b.x && S.mouse.x <= b.x + b.w && S.mouse.y >= b.y && S.mouse.y <= b.y + b.h;
    ctx.fillStyle = hov ? '#e8b34b' : 'rgba(24,32,38,0.82)';
    rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2; rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
    ctx.fillStyle = hov ? '#2c2417' : '#f4e9d0'; ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 34);
  }
  ctx.fillStyle = 'rgba(244,233,208,0.8)'; ctx.font = '14px Georgia, serif';
  ctx.fillText('Mouse + keyboard · sound on for chimes · progress saves in your browser', 640, 640);
  ctx.fillText('An original story, painted entirely in code', 640, 666);
  if (S.showHelp) drawHelp();
}
function titleButtons() {
  const bs = [{ id: 'begin', label: 'Begin the morning', x: 490, y: 356, w: 300, h: 52 }];
  if (hasSave()) bs.push({ id: 'continue', label: 'Continue', x: 490, y: 420, w: 300, h: 52 });
  bs.push({ id: 'help', label: 'How to play', x: 490, y: hasSave() ? 484 : 420, w: 300, h: 52 });
  return bs;
}
function drawHelp() {
  panel(290, 120, 700, 480, 'rgba(250,243,224,0.97)');
  ctx.fillStyle = '#2c2417'; ctx.textAlign = 'left';
  ctx.font = 'bold 26px Georgia, serif'; ctx.fillText('How to play', 330, 172);
  ctx.font = '17px Georgia, serif';
  const lines = [
    '• Click the floor to walk. Click a glowing hotspot to use it.',
    '• Pick a verb (Look, Take, Use, Talk), then click a hotspot.',
    '• Click a satchel item to select it, then click where to use it.',
    '• Click dialogue (or press Space) to continue; pick replies',
    '  when Pell offers them.',
    '• Hold Tab (or Space) to highlight every hotspot.',
    '• H asks for a hint. M mutes. Esc pauses.',
    '• Arrow keys / A,D walk; E uses the nearest hotspot;',
    '  keys 1–4 choose verbs.',
    '',
    'Drain the conservatory, read the tide chart, set the sluices,',
    'plant the sun-seed, and answer the fireflies\u2019 chime song.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 330, 212 + i * 27));
  ctx.fillStyle = '#8a5a16'; ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText('Click anywhere to close.', 330, 578);
}
function drawPause() {
  ctx.fillStyle = 'rgba(6,14,18,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(440, 190, 400, 330, 'rgba(250,243,224,0.97)');
  ctx.fillStyle = '#2c2417'; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Paused', 640, 248);
  const items = [['resume', 'Resume'], ['help', 'How to play'], ['restart', 'Restart the morning']];
  items.forEach(([id, label], i) => {
    const y = 286 + i * 62;
    const hov = S.mouse.x >= 490 && S.mouse.x <= 790 && S.mouse.y >= y && S.mouse.y <= y + 48;
    ctx.fillStyle = hov ? '#e8b34b' : 'rgba(44,36,23,0.08)';
    rr(ctx, 490, y, 300, 48, 10); ctx.fill();
    ctx.strokeStyle = '#8a5a16'; ctx.lineWidth = 1.6; rr(ctx, 490, y, 300, 48, 10); ctx.stroke();
    ctx.fillStyle = '#2c2417'; ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(label, 640, y + 31);
  });
  if (S.showHelp) drawHelp();
}
function drawWin() {
  panel(340, 100, 600, 302, 'rgba(250,243,224,0.96)');
  ctx.fillStyle = '#8a5a16'; ctx.font = 'italic 18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('The bell tolls, the seed blooms, and Vessaline wakes.', 640, 148);
  ctx.fillStyle = '#2c2417'; ctx.font = 'bold 50px Georgia, serif';
  ctx.fillText('Dawn, restored.', 640, 206);
  const mins = Math.floor(S.elapsed / 60), secs = Math.floor(S.elapsed % 60);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#4a3a22';
  ctx.fillText(`Time taken: ${mins}m ${String(secs).padStart(2, '0')}s`, 640, 252);
  ctx.fillText(`Hints used: ${S.hints} · Clicks: ${S.clicks}`, 640, 280);
  ctx.fillText(S.hints === 0 ? 'A flawless morning, gardener.' : 'The garden thanks you, little gardener.', 640, 312);
  const hov = S.mouse.x >= 490 && S.mouse.x <= 790 && S.mouse.y >= 330 && S.mouse.y <= 382;
  ctx.fillStyle = hov ? '#e8b34b' : 'rgba(44,36,23,0.08)';
  rr(ctx, 490, 330, 300, 52, 12); ctx.fill();
  ctx.strokeStyle = '#8a5a16'; ctx.lineWidth = 2; rr(ctx, 490, 330, 300, 52, 12); ctx.stroke();
  ctx.fillStyle = '#2c2417'; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Play again', 640, 364);
}

function render() {
  ctx.clearRect(0, 0, W, H);
  if (S.screen === 'title') { drawTitle(); return; }
  drawScene();
  drawUI();
  if (S.screen === 'pause') drawPause();
  if (S.won && S.dawn > 0.55) drawWin();
}

// ---- input ---------------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}
function startGame(continueSave) {
  const keep = { screen: 'play' };
  S = freshState();
  S.screen = 'play';
  S.startedAt = performance.now() / 1000;
  if (continueSave && loadSave()) { S.screen = 'play'; }
  else clearSave();
  setPad(S.room);
  announce('The flooded conservatory. ' + objective());
  if (!continueSave) {
    say([
      { who: 'Wren', text: 'Ankle-deep already, and the dawn-bell silent. Pell — where do I start?' },
    ]);
  }
}
function useHint() {
  S.hints++;
  say([{ who: 'Wren', text: hintLine() }]);
  save();
}
function onClick(x, y) {
  ensureAudio();
  S.clicks++;
  if (S.showHelp) { S.showHelp = false; return; }
  if (S.screen === 'title') {
    for (const b of titleButtons()) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        sfx.click();
        if (b.id === 'begin') startGame(false);
        else if (b.id === 'continue') startGame(true);
        else S.showHelp = true;
        return;
      }
    }
    return;
  }
  if (S.won && S.dawn > 0.55) {
    if (x >= 490 && x <= 790 && y >= 330 && y <= 382) { sfx.click(); startGame(false); }
    return;
  }
  if (S.screen === 'pause') {
    const items = ['resume', 'help', 'restart'];
    items.forEach((id, i) => {
      const by = 286 + i * 62;
      if (x >= 490 && x <= 790 && y >= by && y <= by + 48) {
        sfx.click();
        if (id === 'resume') S.screen = 'play';
        else if (id === 'help') S.showHelp = true;
        else startGame(false);
      }
    });
    return;
  }
  // dialogue first
  if (S.dialogue) {
    const line = S.dialogue.lines[S.dialogue.i];
    if (line && line.choices && S.dialogue.chars >= line.text.length) {
      for (let i = 0; i < line.choices.length; i++) {
        const cy = choiceY(i, line.choices.length);
        if (x >= DLG.x && x <= DLG.x + DLG.w && y >= cy && y <= cy + 38) { chooseDialogue(i); return; }
      }
      return;
    }
    advanceDialogue();
    return;
  }
  // bottom UI
  if (y >= UI_Y) {
    for (let i = 0; i < VERBS.length; i++) {
      const vx = 24 + i * 76;
      if (x >= vx && x <= vx + 68 && y >= UI_Y + 30 && y <= UI_Y + 64) { S.verb = VERBS[i]; S.selectedItem = null; sfx.click(); return; }
    }
    const item = inventoryAt(x, y);
    if (item) { S.selectedItem = S.selectedItem === item ? null : item; sfx.click(); return; }
    if (x >= W - 250 && x <= W - 180 && y >= UI_Y + 30 && y <= UI_Y + 64) { useHint(); return; }
    if (x >= W - 170 && x <= W - 100 && y >= UI_Y + 30 && y <= UI_Y + 64) { setMuted(!mutedFlag); mutedFlag = !mutedFlag; sfx.click(); return; }
    if (x >= W - 90 && x <= W - 20 && y >= UI_Y + 30 && y <= UI_Y + 64) { S.screen = 'pause'; sfx.click(); return; }
    return;
  }
  const h = hotspotAt(x, y);
  if (h) {
    sfx.click();
    const dist = Math.hypot(h.wx - S.player.x, h.wy - S.player.y);
    if (dist < 26) interact(h.id);
    else walkTo(h.wx, h.wy, h.id);
    return;
  }
  // floor walk (clamped to the walkable band)
  walkTo(x, Math.max(FLOOR.y0, Math.min(FLOOR.y1, y + 30)));
}
let mutedFlag = false;

canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  S.mouse = p;
  if (S.screen === 'play') {
    const h = p.y < UI_Y ? hotspotAt(p.x, p.y) : null;
    S.hoverId = h ? h.id : null;
    canvas.style.cursor = h || inventoryAt(p.x, p.y) ? 'pointer' : 'default';
  }
});
canvas.addEventListener('pointerdown', (e) => { const p = toGame(e); S.mouse = p; onClick(p.x, p.y); });
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (S.screen !== 'play') return;
  const i = VERBS.indexOf(S.verb);
  S.verb = VERBS[(i + 1) % VERBS.length];
  S.selectedItem = null;
  toast(`Verb: ${S.verb}`);
});
window.addEventListener('keydown', (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  S.keys[k] = true;
  if (k === 'tab') { e.preventDefault(); S.highlight = !S.highlight; }
  if (k === ' ') {
    e.preventDefault();
    if (S.dialogue) advanceDialogue();
    else S.highlight = true;
  }
  if (k === 'escape') {
    if (S.showHelp) S.showHelp = false;
    else if (S.screen === 'play') S.screen = 'pause';
    else if (S.screen === 'pause') S.screen = 'play';
  }
  if (k === 'm') { mutedFlag = !mutedFlag; setMuted(mutedFlag); }
  if (S.screen === 'title' && (k === 'enter' || k === ' ')) startGame(false);
  if (S.screen !== 'play') return;
  if (k === 'h' && !S.dialogue) useHint();
  if (['1', '2', '3', '4'].includes(k)) { S.verb = VERBS[Number(k) - 1]; S.selectedItem = null; }
  if (S.dialogue && ['1', '2', '3'].includes(k)) chooseDialogue(Number(k) - 1);
  if (k === 'e' && !S.dialogue) {
    let best = null, bd = 1e9;
    for (const h of hotspots()) {
      const d = Math.hypot(h.wx - S.player.x, h.wy - S.player.y);
      if (d < bd) { bd = d; best = h; }
    }
    if (best) { if (bd < 30) interact(best.id); else walkTo(best.wx, best.wy, best.id); }
  }
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  S.keys[k] = false;
  if (k === ' ' && !S.dialogue) S.highlight = false;
});

// ---- screenshot staging + self-test ---------------------------------------------
function stageShot(name) {
  S = freshState();
  S.screen = 'play';
  S.time = 12.4;
  S.startedAt = performance.now() / 1000;
  S.elapsed = 214; S.clicks = 37; S.hints = 1;
  S.highlight = true;
  if (name === 'cover') {
    S.room = 0;
    S.flags.talkedPell = true; S.flags.shearsTaken = true; S.flags.vineCut = true;
    S.flags.leverPulled = true; S.flags.basinLooted = true;
    S.water = 0.12;
    S.inventory = ['shears', 'key'];
    S.player.x = 422; S.player.y = 588; S.player.tx = 422; S.player.ty = 588; S.player.facing = -1;
    say([{ who: 'Pell', text: 'The pump drinks only when the vines let go, little gardener.' }]);
    S.dialogue.chars = 999;
  } else if (name === 'library') {
    S.room = 1;
    S.flags.talkedPell = true; S.flags.shearsTaken = true; S.flags.vineCut = true;
    S.flags.leverPulled = true; S.flags.basinLooted = true; S.flags.gateOpen = true; S.flags.chartRead = true;
    S.water = 0;
    S.inventory = ['key', 'glowvial'];
    S.dials = [0, 1, 0]; S.dialSpin = [0, 0, 0.45];
    S.player.x = 614; S.player.y = 562; S.player.tx = 614; S.player.ty = 562; S.player.facing = 1; S.player.reach = 0.8;
    say([{ who: 'Wren', text: 'Shell, wave, star — the chart said shell first. One more turn…' }]);
    S.dialogue.chars = 999;
  } else if (name === 'bell') {
    S.room = 2;
    S.flags.talkedPell = true; S.flags.shearsTaken = true; S.flags.vineCut = true;
    S.flags.leverPulled = true; S.flags.basinLooted = true; S.flags.gateOpen = true;
    S.flags.chartRead = true; S.flags.vaultOpen = true; S.flags.seedTaken = true;
    S.flags.planted = true; S.flags.watered = true;
    S.water = 0; S.sprout = 0.75;
    S.inventory = ['shears', 'vial'];
    S.litChime = 3; S.chimeSwing = [0, 0, 0, 0.7]; S.chimePhase = 'showing';
    S.player.x = 810; S.player.y = 562; S.player.tx = 810; S.player.ty = 562; S.player.facing = 1; S.player.reach = 1;
    say([{ who: 'Wren', text: 'There — the fireflies light the tall chime. I must answer in their order.' }]);
    S.dialogue.chars = 999;
  } else if (name === 'ending') {
    S.room = 2;
    S.flags.talkedPell = true; S.flags.shearsTaken = true; S.flags.vineCut = true;
    S.flags.leverPulled = true; S.flags.basinLooted = true; S.flags.gateOpen = true;
    S.flags.chartRead = true; S.flags.vaultOpen = true; S.flags.seedTaken = true;
    S.flags.planted = true; S.flags.watered = true; S.flags.bellRung = true;
    S.water = 0; S.sprout = 1; S.dawn = 1; S.bloom = 1; S.won = true;
    S.highlight = false;
    S.inventory = ['shears', 'vial', 'key'];
    S.player.x = 520; S.player.y = 590; S.player.tx = 520; S.player.ty = 590; S.player.facing = 1;
  } else {
    S.screen = 'title';
  }
}

function runSelftest() {
  const log = [];
  const check = (label, cond) => log.push(`${cond ? 'ok' : 'FAIL'} ${label}`);
  // Drain any open dialogue: finish typewriter, pick first choice when offered.
  const drain = () => {
    let guard = 0;
    while (S.dialogue && guard++ < 40) {
      const line = S.dialogue.lines[S.dialogue.i];
      S.dialogue.chars = 999;
      if (line && line.choices) chooseDialogue(0);
      else advanceDialogue();
    }
  };
  try {
    S = freshState(); S.screen = 'play'; S.startedAt = performance.now() / 1000;
    // Room 1 chain through the real interaction functions
    interact('pell'); check('pell dialogue opens', !!S.dialogue);
    drain();
    check('talked to Pell', S.flags.talkedPell);
    interact('bench'); check('took shears', has('shears'));
    drain();
    S.selectedItem = 'shears'; interact('pump'); check('vines cut', S.flags.vineCut);
    drain();
    interact('pump'); check('lever pulled', S.flags.leverPulled);
    drain();
    S.water = 0; interact('basin'); check('basin looted key+vial', has('key') && has('vial'));
    drain();
    S.selectedItem = 'key'; interact('gate'); check('gate unlocked', S.flags.gateOpen);
    drain();
    interact('gate'); check('entered library', S.room === 1);
    // Room 2 chain
    interact('chart'); check('chart read', S.flags.chartRead);
    drain();
    S.dials = [1, 2, 0];
    interact('dial0'); interact('dial0'); interact('dial1'); interact('dial1'); interact('dial2'); interact('dial2');
    check('dials shell/wave/star', S.dials.join() === '0,1,2');
    check('vault opened', S.flags.vaultOpen);
    drain();
    interact('vault'); check('seed taken', has('seed'));
    drain();
    S.selectedItem = 'vial'; interact('pool'); check('vial glowing', has('glowvial'));
    drain();
    interact('stairs'); check('reached rooftop', S.room === 2);
    // Room 3 chain
    S.selectedItem = 'seed'; interact('planter'); check('seed planted', S.flags.planted);
    drain();
    S.selectedItem = 'glowvial'; interact('planter'); check('seed watered', S.flags.watered);
    drain();
    interact('bell'); check('chime sequence started', S.chimePhase === 'showing');
    drain();
    S.chimePhase = 'input'; S.chimeInput = 0;
    for (const i of CHIME_SEQ) { ringChime(i); }
    drain();
    check('bell rung / won', S.flags.bellRung && S.won);
    check('objective final', objective().includes('Dawn'));
  } catch (err) {
    log.push('FAIL exception: ' + (err && err.message));
  }
  const pass = log.every((l) => l.startsWith('ok'));
  window.__selftest = (pass ? 'pass' : 'fail') + ' :: ' + log.join(' | ');
  document.title = 'SELFTEST ' + window.__selftest;
  statusEl.textContent = window.__selftest;
}

// ---- boot + main loop --------------------------------------------------------------
if (SHOT) {
  stageShot(SHOT);
  let painted = 0;
  const paint = () => {
    render();
    painted++;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else if (SELFTEST) {
  runSelftest();
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    render();
  };
  requestAnimationFrame(frame);
}
