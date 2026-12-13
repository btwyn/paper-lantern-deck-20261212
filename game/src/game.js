'use strict';
/* LANTERNFALL — a complete roguelike deckbuilder.
   3 acts x 5 floors, branching map, turn-based card combat with enemy
   intents and a live damage forecast, 78 cards, 32 relics, 12 potions,
   28 enemies, 14 events, 4 keepers, 6 lantern oaths, 12 achievements,
   a card/relic/foe compendium, shop / rest / events / treasure, elites
   and bosses, seeded runs, keyboard + mouse, WebAudio synth sound.
   No build step, no network, no external assets. */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, S && S.instant ? 0 : ms));

/* ---------------- seeded RNG (mulberry32) ---------------- */
let rngState = 1;
function seedRng(seed) { rngState = (seed >>> 0) || 1; }
function rnd() {
  rngState |= 0; rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function sample(arr, n) { return shuffle(arr).slice(0, n); }

/* ---------------- sound (WebAudio synth) ---------------- */
let audioCtx = null;
function beep(freq, dur, type, vol) {
  if (S && S.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (dur || 0.15));
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + (dur || 0.15));
  } catch (e) { /* audio is decoration */ }
}
const sfx = {
  play: () => beep(520, 0.12, 'triangle'),
  hit: () => beep(160, 0.16, 'sawtooth', 0.06),
  block: () => beep(300, 0.12, 'square', 0.04),
  coin: () => { beep(880, 0.1, 'sine'); setTimeout(() => beep(1320, 0.14, 'sine'), 70); },
  hurt: () => beep(110, 0.22, 'sawtooth', 0.08),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle'), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'triangle'), i * 140)),
  select: () => beep(700, 0.06, 'sine', 0.04),
};

/* ---------------- records (localStorage) ---------------- */
function loadRecords() {
  try {
    const r = JSON.parse(localStorage.getItem('lanternfall-records')) || {};
    return { runs: 0, wins: 0, bestFloor: 0, bestScore: 0, achievements: [], ...r };
  } catch (e) { return { runs: 0, wins: 0, bestFloor: 0, bestScore: 0, achievements: [] }; }
}
function unlock(id) {
  if (!S.records.achievements) S.records.achievements = [];
  if (S.records.achievements.includes(id)) return;
  S.records.achievements.push(id);
  saveRecords();
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (a && S.screen !== 'title') toast(`${a.art} Achievement: ${a.name} — ${a.text}`);
}
function checkAchievements() {
  if (S.screen === 'title') return;
  if (floorNum() >= 10) unlock('floor-10');
  if (floorNum() >= 15) unlock('floor-15');
  if (S.stats.elites >= 3) unlock('elite-hunter');
  if (S.relics.length >= 8) unlock('collector');
  if (S.deck.length >= 25) unlock('big-deck');
  if (S.gold >= 300) unlock('rich');
  if (S.combat && S.combat.playedThisTurn >= 5) unlock('combo-5');
}
function saveRecords() { try { localStorage.setItem('lanternfall-records', JSON.stringify(S.records)); } catch (e) {} }

/* ---------------- state ---------------- */
let uid = 1;
const inst = (id, up) => ({ uid: uid++, id, up: !!up });
let S = null;
function freshState() {
  return {
    screen: 'title', keeperId: 'mei', difficulty: 'normal', oaths: [], libraryTab: 'cards',
    seed: Math.floor(Math.random() * 900000) + 100000,
    hp: 72, maxhp: 72, gold: 60, deck: [], relics: [], potions: [null, null, null],
    act: 0, floor: 0, map: null, combat: null, reward: null, shop: null,
    event: null, restPick: false, overlay: null, selected: -1, busy: false,
    muted: false, instant: false, startedAt: Date.now(), phoenixUsed: false,
    records: loadRecords(), toastMsg: null,
    stats: { kills: 0, cardsPlayed: 0, dmgDealt: 0, dmgTaken: 0, goldEarned: 0, elites: 0, bosses: 0 },
  };
}
S = freshState();
const keeper = () => KEEPERS.find(k => k.id === S.keeperId);
const hasRelic = id => S.relics.includes(id);
const hasOath = id => (S.oaths || []).includes(id);
const floorNum = () => S.act * 5 + S.floor + 1;

function newRun(keeperId, difficulty, seed) {
  const keepRecords = S.records, keepMuted = S.muted, keepOaths = S.oaths || [];
  S = freshState();
  S.records = keepRecords; S.muted = keepMuted; S.oaths = keepOaths;
  S.keeperId = keeperId || S.keeperId;
  S.difficulty = difficulty || 'normal';
  S.seed = seed || S.seed;
  seedRng(S.seed);
  const k = keeper();
  S.maxhp = k.hp + (S.difficulty === 'story' ? 14 : S.difficulty === 'nightmare' ? -8 : 0);
  S.hp = S.maxhp;
  S.gold = k.gold + (S.difficulty === 'story' ? 30 : 0);
  S.deck = k.deck.map(id => inst(id));
  S.relics = [k.relic];
  S.potions = [k.potion, null, null];
  if (hasOath('glass')) { S.maxhp = Math.max(30, S.maxhp - 10); S.hp = S.maxhp; }
  if (hasOath('plenty')) { const id = randomRelicId(); if (id) gainRelic(id); }
  S.startedAt = Date.now();
  S.records.runs++; saveRecords();
  unlock('first-climb');
  genActMap(0);
  S.screen = 'map';
  log0 = [];
  render();
}

/* ---------------- map generation ---------------- */
const NODE_META = {
  battle:   { art: '⚔️', label: 'Battle' },
  elite:    { art: '👹', label: 'Elite' },
  shop:     { art: '🏪', label: 'Shop' },
  rest:     { art: '🔥', label: 'Rest' },
  event:    { art: '❓', label: 'Event' },
  treasure: { art: '🎁', label: 'Treasure' },
  boss:     { art: '👑', label: 'Boss' },
};
function genActMap(act) {
  S.act = act; S.floor = 0;
  const wide = hasRelic('star-compass') ? 1 : 0;
  const widths = [3, 3 + wide, 4, 3 + wide, 1];
  const rows = widths.map((w, r) => Array.from({ length: w }, (_, i) => ({
    row: r, col: i, type: 'battle', x: (i + 1) / (w + 1), y: 0.88 - r * 0.195, done: false, next: [],
  })));
  // guaranteed variety in the middle rows
  const middle = rows.slice(1, 4).flat();
  const types = shuffle(['shop', 'rest', 'elite', 'event', 'treasure', 'battle', 'battle', 'event', 'elite', 'rest', 'battle', 'shop', 'battle']);
  middle.forEach((n, i) => { n.type = types[i % types.length]; });
  rows[4][0].type = 'boss';
  // edges: each node links to the 1-2 nearest nodes above; ensure coverage
  for (let r = 0; r < 4; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    cur.forEach(n => {
      const sorted = [...nxt].sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x));
      n.next = [sorted[0].col];
      if (sorted[1] && rnd() < 0.55) n.next.push(sorted[1].col);
    });
    nxt.forEach(m => {
      if (!cur.some(n => n.next.includes(m.col))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
        nearest.next.push(m.col);
      }
    });
  }
  S.map = { rows, current: null }; // current = {row,col} or null before first pick
}
function reachableNodes() {
  if (!S.map) return [];
  if (!S.map.current) return S.map.rows[0];
  const cur = S.map.rows[S.map.current.row][S.map.current.col];
  if (cur.row >= 4) return [];
  return cur.next.map(c => S.map.rows[cur.row + 1][c]);
}
function enterNode(node) {
  S.map.current = { row: node.row, col: node.col };
  S.floor = node.row;
  node.done = true;
  S.records.bestFloor = Math.max(S.records.bestFloor, floorNum()); saveRecords();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') openShop();
  else if (node.type === 'rest') { S.screen = 'rest'; S.restPick = false; render(); }
  else if (node.type === 'event') { S.event = pick(EVENTS); S.screen = 'event'; render(); }
  else if (node.type === 'treasure') openTreasure();
}
function advanceAfterNode() {
  // called when a node is finished: back to map, or next act / victory
  const cur = S.map.current;
  if (cur && cur.row === 4) {
    if (S.act >= 2) { endRun(true); return; }
    S.hp = clamp(S.hp + Math.round(S.maxhp * 0.35), 1, S.maxhp);
    toast('Act cleared! The lanterns relight — you recover 35% HP.');
    genActMap(S.act + 1);
  }
  S.screen = 'map';
  render();
}

/* ---------------- cards helpers ---------------- */
function cardFx(card) {
  const base = CARD_BY_ID[card.id];
  const fx = { ...base.fx };
  if (card.up) Object.assign(fx, base.up);
  return fx;
}
function cardCost(card) {
  const base = CARD_BY_ID[card.id];
  if (card.up && base.up && base.up.cost !== undefined) return base.up.cost;
  return base.cost;
}
function cardText(card) {
  const base = CARD_BY_ID[card.id], fx = cardFx(card);
  return base.text.replace(/\{(\w+)\}/g, (_, k) => `<b>${fx[k] !== undefined ? fx[k] : ''}</b>`);
}
function randomCardId(rareBoost) {
  const roll = rnd();
  const rarity = roll < (rareBoost ? 0.16 : 0.07) ? 'rare' : roll < 0.42 ? 'uncommon' : 'common';
  return pick(CARDS.filter(c => c.rarity === rarity)).id;
}
function randomRelicId() {
  const pool = RELICS.filter(r => !S.relics.includes(r.id));
  return pool.length ? pick(pool).id : null;
}
function gainRelic(id) {
  if (!id || S.relics.includes(id)) return;
  S.relics.push(id);
  if (id === 'red-string') { S.maxhp += 12; S.hp += 12; }
  if (id === 'merchant-ledger') gainGold(40);
  if (id === 'wide-belt') { S.potions.push(null); gainPotion(pick(POTIONS).id); }
  if (id === 'ancestor-tablet') {
    S.maxhp += 8; S.hp += 8;
    const pool = S.deck.filter(c => !c.up);
    if (pool.length) pick(pool).up = true;
  }
}
function gainGold(n) {
  if (n > 0) S.stats.goldEarned += n;
  S.gold = Math.max(0, S.gold + n);
}
function gainPotion(id) {
  const slot = S.potions.indexOf(null);
  if (slot === -1) { toast('Potion belt is full — the potion is left behind.'); return false; }
  S.potions[slot] = id; return true;
}
function heal(n) { const before = S.hp; S.hp = clamp(S.hp + n, 0, S.maxhp); return S.hp - before; }

function toast(msg) {
  S.toastMsg = msg; renderToast();
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { S.toastMsg = null; renderToast(); }, 3400);
}
function renderToast() {
  let el = $('#toast');
  if (!S.toastMsg) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = S.toastMsg;
}
function floater(anchorId, text, color) {
  const el = document.querySelector(`[data-fid="${anchorId}"]`);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'floater'; f.textContent = text; f.style.color = color || '#b2322e';
  f.style.left = (r.left + r.width / 2 + ri(-24, 24)) + 'px';
  f.style.top = (r.top + r.height * 0.32) + 'px';
  $('#floaters').appendChild(f);
  setTimeout(() => f.remove(), 1100);
}
let log0 = [];

/* ---------------- combat ---------------- */
function spawnEnemy(id, scale) {
  const base = ENEMIES[id];
  const diffMul = S.difficulty === 'story' ? 0.82 : S.difficulty === 'nightmare' ? 1.18 : 1;
  const hp = Math.round(ri(base.hp[0], base.hp[1]) * (scale || 1) * diffMul);
  return {
    uid: uid++, id, name: base.name, art: base.art, hp, maxhp: hp, block: 0,
    str: 0, weak: 0, vuln: 0, poison: 0, burn: 0,
    pattern: base.pattern, pIdx: ri(0, base.pattern.length - 1),
    boss: !!base.boss, elite: !!base.elite, final: !!base.final, dead: false, intent: null,
  };
}
function rollIntent(e) { e.intent = e.pattern[e.pIdx % e.pattern.length]; e.pIdx++; }
function intentText(e) {
  const it = e.intent; if (!it) return '';
  const dmg = it.dmg ? Math.max(0, Math.floor((it.dmg + e.str) * (e.weak > 0 ? 0.75 : 1))) : 0;
  switch (it.k) {
    case 'attack': return `⚔️ ${dmg}${it.hits > 1 ? '×' + it.hits : ''}`;
    case 'defend': return `🛡️ Defend ${it.block}`;
    case 'buff': return `💪 +${it.str} Strength`;
    case 'debuff': return it.weak ? `🌀 Weak ${it.weak}` : `🎯 Vulnerable ${it.vuln}`;
    case 'poison': return `🧪 Poison ${it.n}`;
    case 'summon': return '📣 Summoning!';
    case 'heal': return `💚 Heal ${it.n}`;
    case 'charge': return '⚠️ Charging…';
    default: return '?';
  }
}
function startCombat(kind) {
  const act = ACTS[S.act];
  let enemies = [];
  if (kind === 'boss') enemies = [spawnEnemy(act.boss)];
  else if (kind === 'elite') enemies = [spawnEnemy(pick(act.elites))];
  else {
    const count = S.floor === 0 ? 1 : S.act === 2 ? (rnd() < 0.3 ? 3 : 2) : (rnd() < 0.55 ? 1 : 2);
    const scale = 1 + S.act * 0.1;
    for (let i = 0; i < count; i++) enemies.push(spawnEnemy(pick(act.pool), scale));
  }
  const C = {
    kind, enemies, draw: shuffle(S.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 0, block: 0, str: 0, weak: 0, vuln: 0, poison: 0,
    thorns: 0, regen: 0, ritual: 0, powers: [], playedThisTurn: 0, over: false, log: [],
    firstAttack: true, retainBlock: 0, nextEnergy: 0, hpAtStart: S.hp,
  };
  S.combat = C; S.screen = 'combat'; S.selected = -1;
  if (hasRelic('iron-bell')) C.block += 8;
  if (hasRelic('ember-heart')) C.str += 1;
  if (hasRelic('thorn-crown')) C.thorns += 3;
  if (hasRelic('iron-sandals')) { C.block += 5; C.thorns += 2; }
  if (hasRelic('ember-fox')) enemies.forEach(e => { e.burn += 2; });
  if (hasRelic('venom-vial')) enemies.forEach(e => { e.poison += 3; });
  if (hasOath('embers')) enemies.forEach(e => { e.str += 1; });
  if (hasOath('plenty')) enemies.forEach(e => { e.maxhp = Math.round(e.maxhp * 1.1); e.hp = e.maxhp; });
  enemies.forEach(rollIntent);
  const names = enemies.map(e => e.name).join(', ');
  clog(kind === 'boss' ? `👑 <b>${names}</b> bars the way up!` : kind === 'elite' ? `👹 Elite: <b>${names}</b>!` : `⚔️ ${names} appear${enemies.length > 1 ? '' : 's'}!`);
  startPlayerTurn(true);
}
function clog(msg) { if (S.combat) { S.combat.log.push(msg); if (S.combat.log.length > 30) S.combat.log.shift(); } }
function drawCards(n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.draw.length) {
      if (!C.discard.length) return;
      C.draw = shuffle(C.discard); C.discard = [];
      clog('🔀 Discard pile reshuffled into the draw pile.');
    }
    C.hand.push(C.draw.pop());
  }
}
function startPlayerTurn(first) {
  const C = S.combat;
  C.turn++;
  const retainCap = Math.max(C.retainBlock || 0, hasRelic('moon-mirror') ? 10 : 0);
  C.block = first ? C.block : Math.min(C.block, retainCap);
  C.retainBlock = 0;
  C.energy = C.maxEnergy + (C.nextEnergy || 0);
  C.nextEnergy = 0;
  C.playedThisTurn = 0;
  if (C.poison > 0) { damagePlayer(C.poison, true); clog(`🧪 Poison bites you for ${C.poison}.`); C.poison--; if (checkDeath()) return; }
  if (C.regen > 0) { const h = heal(C.regen); if (h) clog(`💚 Regen restores ${h} HP.`); C.regen--; }
  C.powers.forEach(p => {
    if (p.special === 'armorform') C.block += p.block;
    if (p.special === 'skypalace') { C.block += p.block; C.str += p.str; }
    if (p.special === 'thornform') C.thorns += p.thorns;
    if (p.special === 'marketform') gainGold(p.gold);
  });
  let draw = 5 + C.powers.filter(p => p.special === 'windrider').length
    + C.powers.filter(p => p.special === 'marketform').length
    + (hasRelic('paper-crown') ? 1 : 0);
  if (first && hasRelic('paper-crane')) draw += 1;
  if (first && hasRelic('bamboo-flute')) C.energy += 1;
  drawCards(draw);
  if (!first) clog(`— Turn ${C.turn}: your move. —`);
  S.selected = -1;
  render();
}
function attackDamage(base, attackerStr, attackerWeak, targetVuln) {
  let d = base + attackerStr;
  if (attackerWeak > 0) d = Math.floor(d * 0.75);
  if (targetVuln > 0) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}
function damageEnemy(e, raw, opts) {
  opts = opts || {};
  if (e.dead) return 0;
  let dmg = opts.pierce ? raw : attackDamage(raw, opts.fromPlayer ? S.combat.str : 0, opts.fromPlayer ? S.combat.weak : 0, e.vuln);
  if (opts.fromPlayer && S.combat.firstAttack && hasRelic('glass-lantern')) {
    dmg += 8; S.combat.firstAttack = false;
    clog('🔍 Glass Lantern: first attack +8 damage.');
  } else if (opts.fromPlayer) S.combat.firstAttack = false;
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg;
  S.stats.dmgDealt += dmg;
  floater('e' + e.uid, dmg > 0 ? '-' + dmg : 'Blocked', dmg > 0 ? '#b2322e' : '#3d639f');
  const el = document.querySelector(`[data-fid="e${e.uid}"]`);
  if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; e.hp = 0; S.stats.kills++;
    clog(`💥 <b>${e.name}</b> bursts into paper scraps!`);
    if (hasRelic('storm-drum')) { S.combat.energy += 1; clog('🪘 Storm Drum: +1 Energy.'); }
    sfx.hit();
  }
  return dmg;
}
function damagePlayer(raw, pierce) {
  const C = S.combat;
  let dmg = raw;
  if (!pierce && C) {
    const blocked = Math.min(C.block, dmg);
    C.block -= blocked; dmg -= blocked;
    if (blocked > 0) sfx.block();
  }
  S.hp -= dmg;
  S.stats.dmgTaken += dmg;
  floater('hero', dmg > 0 ? '-' + dmg : 'Blocked', dmg > 0 ? '#b2322e' : '#3d639f');
  if (dmg > 0) sfx.hurt();
  return dmg;
}
function checkDeath() {
  if (S.hp > 0) return false;
  if (hasRelic('phoenix-feather') && !S.phoenixUsed) {
    S.phoenixUsed = true;
    S.hp = Math.max(1, Math.round(S.maxhp * 0.3));
    clog('🪶 The Phoenix Feather flares — you rise again!');
    toast('🪶 Phoenix Feather: you revive at 30% HP!');
    return false;
  }
  S.hp = 0;
  endRun(false);
  return true;
}
function needsTarget(card) {
  const fx = cardFx(card);
  if (fx.all || fx.special === 'random') return false;
  return !!(fx.dmg || fx.weak || fx.vuln || fx.poison || fx.burn || fx.special === 'blockstrike');
}
async function playCard(handIdx, targetUid) {
  const C = S.combat;
  if (!C || C.over || S.busy) return false;
  const card = C.hand[handIdx];
  if (!card) return false;
  const cost = cardCost(card);
  if (cost > C.energy) { toast('Not enough Energy for that card.'); return false; }
  const fx = cardFx(card), base = CARD_BY_ID[card.id];
  const alive = C.enemies.filter(e => !e.dead);
  let target = alive.find(e => e.uid === targetUid) || alive[0];
  if (needsTarget(card) && !targetUid) { S.selected = handIdx; sfx.select(); render(); return 'select'; }
  C.energy -= cost;
  C.hand.splice(handIdx, 1);
  S.selected = -1;
  S.stats.cardsPlayed++;
  C.playedThisTurn++;
  sfx.play();
  clog(`🏮 You play <b>${base.name}${card.up ? '+' : ''}</b>.`);
  if (hasRelic('wind-chime') && C.playedThisTurn % 3 === 0) { C.block += 4; clog('🎐 Wind Chime grants 4 Block.'); }
  if (hasRelic('festival-mask') && C.playedThisTurn === 5 && cost > 0) { C.energy += cost; clog('🎭 Festival Mask refunds the 5th card.'); }
  if (fx.comboBlock) C.block += fx.comboBlock * (C.playedThisTurn - 1);
  if (fx.special === 'retainblock') C.retainBlock = 999;
  if (fx.special === 'nextenergy') C.nextEnergy += fx.energy;
  if (fx.special === 'abacus') { const g = fx.gold * alive.length; gainGold(g); clog(`🧮 Golden Abacus counts ${g} gold.`); sfx.coin(); }
  if (fx.self) damagePlayer(fx.self, true);
  if (fx.block) C.block += fx.block;
  if (fx.str && base.type !== 'power') C.str += fx.str;
  if (fx.thorns) C.thorns += fx.thorns;
  if (fx.regen && base.type !== 'power') C.regen += fx.regen;
  if (fx.ritual) C.ritual += fx.ritual;
  if (fx.heal) { const h = heal(fx.heal); if (h) floater('hero', '+' + h, '#3d7a35'); }
  if (fx.gold && fx.special !== 'abacus' && base.type !== 'power') { gainGold(fx.gold); sfx.coin(); }
  if (fx.energy && fx.special !== 'nextenergy') {
    if (fx.special === 'drumbeat') { if (C.playedThisTurn >= 3) C.energy += fx.energy; }
    else C.energy += fx.energy;
  }
  // offensive part
  const targets = fx.all ? alive : target ? [target] : [];
  if (fx.special === 'blockboom') {
    alive.forEach(e => damageEnemy(e, C.block, { pierce: true }));
    clog(`🪞 Mirror Shield flashes for ${C.block} damage to all!`);
  }
  if (fx.special === 'blockstrike' && target) {
    damageEnemy(target, C.block, { pierce: true });
    clog(`🪞 Ward Counter strikes for ${C.block}.`);
  }
  if (fx.dmg && fx.special !== 'blockboom') {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (fx.special === 'random') {
        const pool = C.enemies.filter(e => !e.dead);
        if (!pool.length) break;
        const e = pick(pool);
        damageEnemy(e, fx.dmg + (fx.combo ? fx.combo * (C.playedThisTurn - 1) : 0), { fromPlayer: true });
      } else {
        for (const e of targets) {
          let d = fx.dmg;
          if (fx.combo) d += fx.combo * (C.playedThisTurn - 1);
          if (fx.perPoison) d += fx.perPoison * e.poison;
          if (fx.perBurn) d += fx.perBurn * e.burn;
          if (fx.ifBlock && C.block > 0) d += fx.ifBlock;
          if (fx.special === 'army') d = fx.dmg * Math.floor(C.block / 10);
          if (fx.special === 'execute' && e.hp < e.maxhp / 2) d *= 2;
          if (d > 0) damageEnemy(e, d, { fromPlayer: true });
        }
      }
      if (hits > 1) { render(); await sleep(160); }
    }
    sfx.hit();
    if (C.powers.some(p => p.special === 'golden')) gainGold(2);
  }
  for (const e of targets) {
    if (e.dead) continue;
    if (fx.weak) e.weak += fx.weak;
    if (fx.vuln) e.vuln += fx.vuln;
    if (fx.poison) e.poison += fx.poison;
    if (fx.burn) e.burn += fx.burn;
  }
  if (fx.draw) drawCards(fx.draw);
  if (base.type === 'skill') {
    C.powers.filter(p => p.special === 'inksoul').forEach(p => {
      const pool = C.enemies.filter(e => !e.dead);
      if (pool.length) { damageEnemy(pick(pool), p.dmg, { pierce: true }); clog('🐙 Ink Soul lashes out.'); }
    });
  }
  if (base.type === 'power') {
    C.powers.push({ id: card.id, ...fx });
    if (fx.str) C.str += fx.str;
    if (fx.regen) C.regen += fx.regen;
    clog(`✨ <b>${base.name}</b> takes hold for the rest of the fight.`);
  } else if (fx.exhaust) {
    C.exhaust.push(card);
    if (hasRelic('ink-stone')) { drawCards(1); clog('🪨 Ink Stone: draw 1.'); }
  } else {
    C.discard.push(card);
  }
  render();
  if (checkDeath()) return true;
  if (C.enemies.every(e => e.dead)) await winCombat();
  return true;
}
async function usePotion(slot) {
  const C = S.combat;
  const id = S.potions[slot];
  if (!id || S.screen !== 'combat' || !C || C.over || S.busy) { if (!C) toast('Potions can only be used in combat.'); return; }
  const mul = hasRelic('sugar-gourd') ? 1.5 : 1;
  const n = v => Math.round(v * mul);
  S.potions[slot] = null;
  const alive = C.enemies.filter(e => !e.dead);
  clog(`🧪 You drink the <b>${POTION_BY_ID[id].name}</b>.`);
  if (id === 'fire' && alive.length) damageEnemy(alive[0], n(12), { pierce: true });
  if (id === 'block') C.block += n(12);
  if (id === 'energy') C.energy += n(2);
  if (id === 'heal') heal(n(12));
  if (id === 'strength') C.str += n(2);
  if (id === 'draw') drawCards(n(3));
  if (id === 'venom') alive.forEach(e => { e.poison += n(6); });
  if (id === 'weak') alive.forEach(e => { e.weak += n(2); });
  if (id === 'vuln') alive.forEach(e => { e.vuln += n(2); });
  if (id === 'thorns') C.thorns += n(5);
  if (id === 'regen') C.regen += n(5);
  if (id === 'combo') { C.energy += 1; drawCards(2); }
  sfx.play();
  render();
  if (C.enemies.every(e => e.dead)) await winCombat();
}
async function endTurn() {
  const C = S.combat;
  if (!C || C.over || S.busy) return;
  S.busy = true; S.selected = -1;
  // end-of-turn powers
  C.powers.filter(p => p.special === 'flameaura').forEach(p => {
    C.enemies.filter(e => !e.dead).forEach(e => { e.burn += p.burn; });
    clog('♾️ Eternal Flame licks every enemy.');
  });
  C.powers.filter(p => p.special === 'poisonaura').forEach(p => {
    C.enemies.filter(e => !e.dead).forEach(e => { e.poison += p.poison; });
    clog('🕯️ Venom Incense curls around every enemy.');
  });
  C.powers.filter(p => p.special === 'festivalaura').forEach(p => {
    C.enemies.filter(e => !e.dead).forEach(e => { e.burn += p.burn; e.poison += p.poison; });
    clog('🎪 The Eternal Festival burns and stings.');
  });
  if (C.ritual > 0) { C.str += C.ritual; clog(`❤️ Ritual: +${C.ritual} Strength.`); }
  C.discard.push(...C.hand); C.hand = [];
  if (C.weak > 0) C.weak--;
  if (C.vuln > 0) C.vuln--;
  render();
  await sleep(320);
  // enemy phase
  for (const e of C.enemies) {
    if (e.dead || C.over) continue;
    if (e.poison > 0) {
      e.hp -= e.poison; S.stats.dmgDealt += e.poison;
      floater('e' + e.uid, '-' + e.poison + ' 🧪', '#3d7a35');
      clog(`🧪 Poison eats <b>${e.name}</b> for ${e.poison}.`);
      e.poison--;
      if (e.hp <= 0) { e.dead = true; e.hp = 0; S.stats.kills++; clog(`💥 <b>${e.name}</b> dissolves!`); render(); continue; }
    }
    e.block = 0;
    const it = e.intent;
    const el = document.querySelector(`[data-fid="e${e.uid}"]`);
    if (el && it.k === 'attack') { el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge'); }
    if (it.k === 'attack') {
      const hits = it.hits || 1;
      for (let h = 0; h < hits; h++) {
        const raw = attackDamage(it.dmg, e.str, e.weak, C.vuln);
        const dealt = damagePlayer(raw);
        clog(`⚔️ <b>${e.name}</b> hits you for ${dealt}${C.block >= 0 && dealt < raw ? ' (blocked ' + (raw - dealt) + ')' : ''}.`);
        if (C.thorns > 0 && !e.dead) { e.hp -= C.thorns; floater('e' + e.uid, '-' + C.thorns + ' 🌵', '#14686a'); if (e.hp <= 0) { e.dead = true; e.hp = 0; S.stats.kills++; clog(`🌵 Thorns finish <b>${e.name}</b>!`); } }
        render();
        await sleep(240);
        if (checkDeath()) { S.busy = false; return; }
        if (e.dead) break;
      }
    } else if (it.k === 'defend') { e.block += it.block; clog(`🛡️ <b>${e.name}</b> gains ${it.block} Block.`); }
    else if (it.k === 'buff') { e.str += it.str; clog(`💪 <b>${e.name}</b> gains ${it.str} Strength!`); }
    else if (it.k === 'debuff') {
      const cut = hasRelic('silk-umbrella') ? 1 : 0;
      if (it.weak) { C.weak += Math.max(0, it.weak - cut); clog(`🌀 <b>${e.name}</b> weakens you.`); }
      if (it.vuln) { C.vuln += Math.max(0, it.vuln - cut); clog(`🎯 <b>${e.name}</b> marks you Vulnerable.`); }
    }
    else if (it.k === 'poison') { C.poison += it.n; clog(`🧪 <b>${e.name}</b> poisons you (${it.n}).`); }
    else if (it.k === 'heal') { e.hp = clamp(e.hp + it.n, 0, e.maxhp); floater('e' + e.uid, '+' + it.n, '#3d7a35'); clog(`💚 <b>${e.name}</b> heals ${it.n}.`); }
    else if (it.k === 'summon') {
      if (C.enemies.filter(x => !x.dead).length < 3) {
        const minion = spawnEnemy(it.id, 0.8); rollIntent(minion); C.enemies.push(minion);
        clog(`📣 <b>${e.name}</b> summons a ${minion.name}!`);
      } else clog(`📣 <b>${e.name}</b> calls out, but no one comes.`);
    }
    else if (it.k === 'charge') clog(`⚠️ <b>${e.name}</b> is charging a huge attack…`);
    if (e.burn > 0 && !e.dead) {
      e.hp -= e.burn; S.stats.dmgDealt += e.burn;
      floater('e' + e.uid, '-' + e.burn + ' 🔥', '#d95d26');
      clog(`🔥 Burn scorches <b>${e.name}</b> for ${e.burn}.`);
      e.burn--;
      if (e.hp <= 0) { e.dead = true; e.hp = 0; S.stats.kills++; clog(`💥 <b>${e.name}</b> burns away!`); }
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
    rollIntent(e);
    render();
    await sleep(300);
  }
  S.busy = false;
  if (C.turn >= (hasOath('haste') ? 7 : 10)) { C.enemies.filter(e => !e.dead).forEach(e => e.str += 1); clog('🌑 The dark presses in — enemies gain Strength!'); }
  if (C.enemies.every(e => e.dead)) { await winCombat(); return; }
  startPlayerTurn(false);
}
async function winCombat() {
  const C = S.combat;
  if (C.over) return;
  C.over = true;
  sfx.win();
  if (C.kind === 'elite') S.stats.elites++;
  if (C.kind === 'boss') S.stats.bosses++;
  heal(2); // the lantern mends a little after every victory
  if (hasRelic('tea-cup')) { const h = heal(4); if (h) toast(`🍵 Cracked Tea Cup heals ${h} HP.`); }
  if ((C.kind === 'elite' || C.kind === 'boss') && hasRelic('healing-bell')) heal(8);
  if (S.hp >= C.hpAtStart && C.hpAtStart >= S.maxhp) unlock('untouched');
  let gold = C.kind === 'boss' ? ri(70, 95) : C.kind === 'elite' ? ri(45, 65) : ri(16, 30) + S.act * 6;
  if (hasRelic('goldfish')) gold = Math.round(gold * 1.25);
  if (hasOath('greed')) gold = Math.round(gold * 1.5);
  if (C.kind === 'elite' && hasOath('glass')) gold += 30;
  if ((C.kind === 'elite' || C.kind === 'boss') && hasRelic('dragon-pearl')) gold += 60;
  if ((C.kind === 'elite' || C.kind === 'boss') && hasRelic('golden-kite')) gold += 15;
  const nCards = hasRelic('lucky-cat') ? 4 : 3;
  const choices = [];
  if (hasRelic('keeper-seal')) choices.push(pick(CARDS.filter(c => c.rarity === 'rare')).id);
  while (choices.length < nCards) {
    const id = randomCardId(C.kind !== 'battle' || hasOath('embers'));
    if (!choices.includes(id)) choices.push(id);
  }
  S.reward = {
    gold, choices, picked: false,
    relic: (C.kind === 'elite' || C.kind === 'boss') ? randomRelicId() : null,
    potion: !hasOath('silence') && rnd() < (C.kind === 'battle' ? 0.35 : 0.7) ? pick(POTIONS).id : null,
    kind: C.kind,
  };
  gainGold(gold);
  if (S.reward.relic) gainRelic(S.reward.relic);
  if (S.reward.potion) gainPotion(S.reward.potion);
  await sleep(650);
  S.screen = 'reward';
  render();
}

/* ---------------- shop / rest / event / treasure ---------------- */
function priceMul() {
  let m = 1;
  if (hasRelic('jade-comb')) m *= 0.8;
  if (hasRelic('merchant-ledger')) m *= 0.85;
  if (hasOath('greed')) m *= 1.2;
  return m;
}
function openShop() {
  const cards = [];
  while (cards.length < 3) { const id = randomCardId(true); if (!cards.includes(id)) cards.push(id); }
  S.shop = {
    cards: cards.map(id => ({ id, price: Math.round((CARD_BY_ID[id].rarity === 'rare' ? ri(130, 160) : CARD_BY_ID[id].rarity === 'uncommon' ? ri(70, 95) : ri(40, 60)) * priceMul()), sold: false })),
    relic: (() => { const id = randomRelicId(); return id ? { id, price: Math.round(ri(140, 180) * priceMul()), sold: false } : null; })(),
    potions: sample(POTIONS, 2).map(p => ({ id: p.id, price: Math.round(ri(35, 55) * priceMul()), sold: false })),
    removal: { price: Math.round(75 * priceMul()), sold: false },
    removing: false,
  };
  S.screen = 'shop';
  render();
}
function openTreasure() {
  const relic = randomRelicId();
  const gold = ri(35, 60);
  gainGold(gold);
  if (relic) gainRelic(relic);
  S.reward = { gold, choices: [], picked: true, relic, potion: null, kind: 'treasure' };
  S.screen = 'reward';
  sfx.coin();
  render();
}
function applyEventFx(fx) {
  const notes = [];
  if (fx.gold) { if (fx.gold < 0 && S.gold < -fx.gold) { toast('Not enough gold for that choice.'); return false; } gainGold(fx.gold); notes.push(`${fx.gold > 0 ? '+' : ''}${fx.gold} gold`); }
  if (fx.maxhp) { S.maxhp = Math.max(10, S.maxhp + fx.maxhp); S.hp = clamp(S.hp, 1, S.maxhp); notes.push(`${fx.maxhp > 0 ? '+' : ''}${fx.maxhp} Max HP`); }
  if (fx.hp) { if (fx.hp > 0) { const h = heal(fx.hp); notes.push(`healed ${h} HP`); } else { S.hp += fx.hp; notes.push(`lost ${-fx.hp} HP`); } }
  if (fx.relic) { const id = randomRelicId(); if (id) { gainRelic(id); notes.push(`gained relic ${RELIC_BY_ID[id].name}`); } }
  if (fx.cards) for (let i = 0; i < fx.cards; i++) { const id = randomCardId(true); S.deck.push(inst(id)); notes.push(`added ${CARD_BY_ID[id].name}`); }
  if (fx.potion) { const id = fx.potion === 'random' ? pick(POTIONS).id : fx.potion; if (gainPotion(id)) notes.push(`gained ${POTION_BY_ID[id].name}`); }
  if (fx.potion2) { const id = pick(POTIONS).id; if (gainPotion(id)) notes.push(`gained ${POTION_BY_ID[id].name}`); }
  if (fx.upgradeRandom) {
    const pool = S.deck.filter(c => !c.up);
    if (pool.length) { const c = pick(pool); c.up = true; notes.push(`upgraded ${CARD_BY_ID[c.id].name}+`); }
  }
  if (fx.removeRandom && S.deck.length > 5) {
    const i = ri(0, S.deck.length - 1);
    notes.push(`removed ${CARD_BY_ID[S.deck[i].id].name}`);
    S.deck.splice(i, 1);
  }
  if (fx.gamble) {
    if (S.gold < fx.gamble) { toast('Not enough gold to bet.'); return false; }
    if (rnd() < 0.5) { gainGold(120); notes.push('the foxes howl — you win 120 gold!'); }
    else { gainGold(-fx.gamble); notes.push('the dice hate you — lose 50 gold'); }
  }
  if (fx.gambleCard) {
    if (rnd() < 0.5) {
      const pool = shuffle(S.deck.filter(c => !c.up)).slice(0, 2);
      pool.forEach(c => { c.up = true; });
      notes.push(`won! Upgraded ${pool.map(c => CARD_BY_ID[c.id].name).join(' and ')}`);
    } else if (S.deck.length > 5) {
      const i = ri(0, S.deck.length - 1);
      notes.push(`lost ${CARD_BY_ID[S.deck[i].id].name} to the foxes`);
      S.deck.splice(i, 1);
    }
  }
  if (notes.length) toast(notes.join(' · '));
  if (S.hp <= 0) { if (!checkDeath()) return true; return true; }
  return true;
}
function scoreTally(won) {
  const floors = floorNum();
  const rows = [
    ['Floors climbed', floors, floors * 60],
    ['Enemies defeated', S.stats.kills, S.stats.kills * 25],
    ['Elites slain', S.stats.elites, S.stats.elites * 120],
    ['Bosses felled', S.stats.bosses, S.stats.bosses * 300],
    ['Relics gathered', S.relics.length, S.relics.length * 80],
    ['Cards in deck', S.deck.length, S.deck.length * 10],
    ['Gold earned', S.stats.goldEarned, Math.round(S.stats.goldEarned * 0.5)],
    ['HP remaining', Math.max(0, S.hp), Math.max(0, S.hp) * 8],
  ];
  if (won) rows.push(['The Night, relit ✦', 1, 1000]);
  let total = rows.reduce((a, r) => a + r[2], 0);
  const oathMul = 1 + (hasOath('glass') ? 0.25 : 0) + (hasOath('silence') ? 0.2 : 0) + (hasOath('haste') ? 0.15 : 0);
  if (oathMul > 1) {
    const bonus = Math.round(total * (oathMul - 1));
    rows.push(['Lantern oaths sworn', S.oaths.length, bonus]);
    total += bonus;
  }
  const grade = total >= 3200 ? 'S' : total >= 2400 ? 'A' : total >= 1500 ? 'B' : 'C';
  return { rows, total, grade };
}
function endRun(won) {
  S.screen = 'end';
  S.won = won;
  const t = scoreTally(won);
  S.finalScore = t;
  if (won) {
    S.records.wins++;
    unlock('relit');
    if (S.deck.length <= 12) unlock('lean-deck');
    if (S.oaths.length) unlock('oathbound');
  }
  S.records.bestScore = Math.max(S.records.bestScore, t.total);
  S.records.bestFloor = Math.max(S.records.bestFloor, floorNum());
  saveRecords();
  if (won) sfx.win(); else sfx.lose();
  render();
}

/* ---------------- build reading (synergy / forecast) ---------------- */
function buildTag() {
  const score = { Burn: 0, Poison: 0, Block: 0, Combo: 0, Thorns: 0, Gold: 0, Draw: 0 };
  S.deck.forEach(c => {
    const fx = cardFx(c);
    if (fx.burn) score.Burn += fx.burn;
    if (fx.poison) score.Poison += fx.poison;
    if (fx.block) score.Block += fx.block / 4;
    if (fx.combo || fx.comboBlock) score.Combo += 3;
    if (fx.thorns) score.Thorns += fx.thorns * 2;
    if (fx.gold) score.Gold += fx.gold / 6;
    if (fx.draw) score.Draw += fx.draw;
  });
  const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
  return { name: ranked[0][1] > 0 ? ranked[0][0] : 'Balanced', ranked };
}
function deckCurve() {
  const curve = [0, 0, 0, 0];
  S.deck.forEach(c => { curve[Math.min(3, cardCost(c))]++; });
  return curve;
}
function incomingForecast() {
  const C = S.combat;
  if (!C) return { raw: 0, through: 0 };
  let raw = 0;
  C.enemies.filter(e => !e.dead && e.intent && e.intent.k === 'attack').forEach(e => {
    raw += attackDamage(e.intent.dmg, e.str, e.weak, C.vuln) * (e.intent.hits || 1);
  });
  return { raw, through: Math.max(0, raw - C.block) };
}

/* ---------------- rendering ---------------- */
function hudHtml() {
  const inRun = S.screen !== 'title';
  const hpPct = clamp(S.hp / S.maxhp * 100, 0, 100);
  return `<div class="hud">
    <div class="brand">🏮 LANTERNFALL<small>ROGUELIKE DECKBUILDER</small></div>
    ${inRun ? `
    <span class="stat">🧑 ${esc(keeper().name.split(' ')[0])}</span>
    <span class="stat"><small>HP</small> ❤️ ${Math.max(0, S.hp)}/${S.maxhp}<span class="hpbar"><i style="width:${hpPct}%"></i></span></span>
    <span class="stat"><small>GOLD</small> 🪙 ${S.gold}</span>
    <span class="stat"><small>FLOOR</small> ${floorNum()}/15 · ${ACTS[S.act].sky} Act ${['I','II','III'][S.act]}</span>
    <button class="ghost" data-act="deck" title="View your deck">🃏 Deck ${S.deck.length}</button>` : `
    <span class="stat">15 floors</span><span class="stat">78 cards</span><span class="stat">32 relics</span><span class="stat">28 foes</span><span class="stat">4 keepers</span>`}
    <span class="spacer"></span>
    <span class="seed">seed ${S.seed}${S.oaths && S.oaths.length ? ' · ' + S.oaths.length + ' oath' + (S.oaths.length > 1 ? 's' : '') : ''}</span>
    <button class="ghost" data-act="library" title="Card, relic and foe compendium">📚 Compendium</button>
    <button class="ghost" data-act="mute" title="Toggle sound">${S.muted ? '🔇' : '🔊'}</button>
    <button class="ghost" data-act="help" title="How to play">? Help</button>
    ${inRun ? `<button data-act="abandon">↩ New run</button>` : ''}
  </div>`;
}
function relicRowHtml() {
  if (S.screen === 'title') return '';
  const relics = S.relics.map(id => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" data-tip="<b>${esc(r.name)}</b><br>${esc(r.text)}">${r.art}</span>`;
  }).join('');
  const potions = S.potions.map((id, i) => id
    ? `<button class="potion" data-act="potion" data-i="${i}" data-tip="<b>${esc(POTION_BY_ID[id].name)}</b><br>${esc(POTION_BY_ID[id].text)}<br><i>Click to drink (combat only)</i>">${POTION_BY_ID[id].art}</button>`
    : `<span class="potion empty" data-tip="<b>Empty potion slot</b>">·</span>`).join('');
  return `<div class="relicrow"><span class="lbl">RELICS ${S.relics.length}</span>${relics}
    <span class="lbl" style="margin-left:14px">POTIONS</span>${potions}</div>`;
}
function lanternSky(n) {
  // deterministic decorative hanging lanterns + hills as inline SVG
  let s = '';
  for (let i = 0; i < (n || 14); i++) {
    const x = 40 + ((i * 173) % 1120), y = 26 + ((i * 53) % 120), r = 13 + (i % 4) * 4;
    const col = ['#e4574f', '#f4b942', '#1f8a8c', '#e8833a'][i % 4];
    s += `<g opacity="0.8"><line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#b99b5e" stroke-width="2"/>
      <rect x="${x - 5}" y="${y - 4}" width="10" height="6" rx="2" fill="#8a6a2f"/>
      <ellipse cx="${x}" cy="${y + r}" rx="${r}" ry="${r * 1.22}" fill="${col}"/>
      <ellipse cx="${x}" cy="${y + r}" rx="${r * 0.42}" ry="${r * 1.22}" fill="rgba(255,255,255,.38)"/>
      <line x1="${x}" y1="${y + r * 2.2}" x2="${x}" y2="${y + r * 2.2 + 12}" stroke="#c93a34" stroke-width="2.5"/></g>`;
  }
  s += `<circle cx="1065" cy="82" r="44" fill="#fff3c4" opacity=".85"/><circle cx="1048" cy="72" r="38" fill="#fdeec0" opacity=".55"/>`;
  // festival rooftops along the bottom: tiled roofs, lit windows, chimneys
  const roofs = [[-20, 470, 230], [180, 500, 200], [355, 462, 240], [570, 498, 210], [755, 468, 235], [965, 502, 255]];
  roofs.forEach(([x, y, w], i) => {
    s += `<g opacity=".5"><rect x="${x + 18}" y="${y + 34}" width="${w - 36}" height="${600 - y}" fill="${i % 2 ? '#e8cf9e' : '#dfc28a'}"/>`;
    s += `<path d="M${x} ${y + 42} L${x + w / 2} ${y} L${x + w} ${y + 42} L${x + w - 26} ${y + 42} L${x + w / 2} ${y + 14} L${x + 26} ${y + 42} Z" fill="${i % 2 ? '#b96a4a' : '#a85a44'}"/>`;
    for (let wx = 0; wx < 3; wx++) for (let wy = 0; wy < 2; wy++) {
      s += `<rect x="${x + 42 + wx * (w / 3.4)}" y="${y + 58 + wy * 34}" width="17" height="22" rx="3" fill="#ffdf8a" opacity="${(wx + wy + i) % 3 ? .9 : .35}"/>`;
    }
    s += `</g>`;
  });
  s += `<path d="M0 600 L0 545 Q 300 495 620 540 T 1200 552 L1200 600 Z" fill="rgba(233,161,59,.14)"/>`;
  return `<svg class="sky" width="100%" height="100%" preserveAspectRatio="xMidYMin slice" viewBox="0 0 1200 600">${s}</svg>`;
}
function titleHtml() {
  const r = S.records;
  const keepers = KEEPERS.map(k => `
    <button class="keeper ${S.keeperId === k.id ? 'sel' : ''}" data-act="keeper" data-id="${k.id}">
      <span class="face">${k.art}</span>
      <h3>${esc(k.name)}</h3><div class="role">${esc(k.role)}</div>
      <p>${esc(k.blurb)}</p>
      <div class="kit"><span>❤️ ${k.hp} HP</span><span>🪙 ${k.gold}</span><span>${RELIC_BY_ID[k.relic].art} ${esc(RELIC_BY_ID[k.relic].name)}</span><span>🃏 10-card deck</span></div>
    </button>`).join('');
  const road = ACTS.map((a, i) => `
    <div class="stop"><div class="dot">${a.sky}</div><b>${a.name.split('·')[1].trim()}</b><small>floors ${i * 5 + 1}–${i * 5 + 5}</small></div>
    <div class="stop boss"><div class="dot">${ENEMIES[a.boss].art}</div><b>${esc(ENEMIES[a.boss].name)}</b><small>boss · floor ${i * 5 + 5}</small></div>`).join('');
  return `<div class="screen"><div class="title-wrap">
    <div class="title-main">${lanternSky(16)}
      <div class="kicker">A roguelike deckbuilder in three acts</div>
      <h1>LANTERN<span class="fall">FALL</span></h1>
      <div class="title-sub">15 floors · 78 cards · 32 relics · 28 foes · 14 events · 4 lantern-keepers</div>
      <p class="title-story">The festival lanterns are going out, one floor at a time, and something old is
      eating the light above the rooftops. Pick a keeper, build a deck of paper and fire,
      and climb all fifteen floors to relight the Night itself.</p>
      <div class="keepers">${keepers}</div>
      <div class="oathrow">
        <span class="oath-lbl">📿 Lantern oaths <small>optional modifiers — harder climb, richer score</small></span>
        <div class="oaths">${OATHS.map(o => `<button class="oath ${S.oaths.includes(o.id) ? 'sel' : ''}" data-act="oath" data-id="${o.id}"
          data-tip="<b>${o.art} ${esc(o.name)}</b><br>${esc(o.text)}">${o.art} ${esc(o.name)}</button>`).join('')}</div>
      </div>
      <div class="title-actions">
        <button class="btn" data-act="start">🏮 Light the lantern — begin the climb</button>
        <div class="diff">Difficulty
          ${['story', 'normal', 'nightmare'].map(d => `<button data-act="diff" data-id="${d}" class="${S.difficulty === d ? 'sel' : ''}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}
        </div>
      </div>
    </div>
    <div class="title-side">
      <div class="panel side-card"><h3>🗺️ The climb</h3><div class="road">${road}</div>
        <div class="sysline">
          <span class="chip">⚔️ branching map</span><span class="chip">👹 elites</span><span class="chip">🏪 shops</span>
          <span class="chip">🔥 rest sites</span><span class="chip">❓ events</span><span class="chip">🎁 treasure</span>
        </div></div>
      <div class="panel side-card"><h3>📖 How to play</h3><div class="howto">
        Each turn you have <b>⚡ 3 Energy</b> and draw <b>5 cards</b>. Click a card, then click an enemy to aim it.
        Enemies telegraph their <b>intent</b> above their heads — block the big hits, race the rest.
        Win fights to draft new cards, grab relics from elites, and spend gold wisely.
        Keys: <span class="key">1</span>–<span class="key">9</span> play cards · <span class="key">E</span> end turn · <span class="key">Esc</span> close panels.
      </div></div>
      <div class="panel side-card"><h3>🏆 Keeper records</h3><div class="records">
        <div class="rec"><b>${r.runs}</b><small>RUNS</small></div>
        <div class="rec"><b>${r.wins}</b><small>VICTORIES</small></div>
        <div class="rec"><b>${r.bestFloor}/15</b><small>BEST FLOOR</small></div>
        <div class="rec"><b>${r.bestScore}</b><small>BEST SCORE</small></div>
      </div>
      <div class="ach-row">${ACHIEVEMENTS.map(a => {
        const got = (r.achievements || []).includes(a.id);
        return `<span class="ach ${got ? 'got' : ''}" data-tip="<b>${a.art} ${esc(a.name)}</b><br>${esc(a.text)}${got ? '<br><i>Unlocked</i>' : ''}">${a.art}</span>`;
      }).join('')}<small>${(r.achievements || []).length}/12 achievements</small></div>
      </div>
      <div class="panel side-card"><h3>✦ Inside the climb</h3><div class="sysgrid">
        <span><b>78</b> cards · combo / burn / poison / ward builds</span>
        <span><b>32</b> relics · <b>12</b> potions · <b>28</b> foes, 6 elites, 3 bosses</span>
        <span><b>14</b> story events · shops, rest, treasure, card removal</span>
        <span>Live <b>damage forecast</b> · build tag · compendium · seeded runs</span>
      </div></div>
    </div>
  </div></div>`;
}
function mapHtml() {
  const act = ACTS[S.act];
  const open = reachableNodes();
  let edges = '';
  S.map.rows.forEach(row => row.forEach(n => {
    n.next.forEach(c => {
      const m = S.map.rows[n.row + 1][c];
      const walked = n.done && m.done;
      const live = open.includes(m) && S.map.current && S.map.current.row === n.row && S.map.current.col === n.col;
      edges += `<line x1="${n.x * 100}%" y1="${n.y * 100}%" x2="${m.x * 100}%" y2="${m.y * 100}%"
        stroke="${walked ? '#4d9e57' : live ? '#d64541' : '#c9b183'}" stroke-width="${walked || live ? 4 : 2.5}"
        stroke-dasharray="${walked || live ? '0' : '6 6'}" stroke-linecap="round"/>`;
    });
  }));
  const nodes = S.map.rows.flat().map(n => {
    const isHere = S.map.current && S.map.current.row === n.row && S.map.current.col === n.col;
    const isOpen = open.includes(n);
    const cls = n.done ? (isHere ? 'here' : 'done') : isOpen ? 'open' : 'locked';
    return `<button class="map-node ${cls} ${n.type === 'boss' ? 'boss' : ''}"
      style="left:${n.x * 100}%;top:${n.y * 100}%"
      ${isOpen ? `data-act="node" data-row="${n.row}" data-col="${n.col}"` : 'disabled'}
      data-tip="<b>${NODE_META[n.type].label}</b> · floor ${S.act * 5 + n.row + 1}${isOpen ? '<br>Click to travel here' : ''}">
      ${n.done && !isHere ? '✓' : NODE_META[n.type].art}<small>${NODE_META[n.type].label.toUpperCase()}</small></button>`;
  }).join('');
  const legend = Object.entries(NODE_META).map(([k, v]) => `<span><i>${v.art}</i>${v.label}${k === 'elite' ? ' — hard fight, relic reward' : k === 'boss' ? ' — ' + esc(ENEMIES[act.boss].name) : ''}</span>`).join('');
  return `<div class="screen">
    <div class="map-head"><h2>${act.sky} ${esc(act.name)}</h2>
      <p>Floor ${floorNum()} of 15 — choose your route up. Red nodes are reachable now.</p></div>
    <div class="map-wrap">
      <div class="map-board">${lanternSky(10)}<svg class="edges">${edges}</svg>${nodes}</div>
      <div class="panel map-side">
        <h3>The three acts</h3>
        <div class="acttabs">${ACTS.map((a, i) => `<span class="${i === S.act ? 'on' : i < S.act ? 'clear' : ''}">${i < S.act ? '✓ ' : ''}${a.sky} Act ${['I','II','III'][i]}</span>`).join('')}</div>
        <h3>Legend</h3><div class="legend">${legend}</div>
        <h3>Your climb so far</h3>
        <div class="legend">
          <span>❤️ ${Math.max(0, S.hp)}/${S.maxhp} HP · 🪙 ${S.gold} gold</span>
          <span>🃏 ${S.deck.length} cards · ${S.relics.length} relics · ${buildTag().name} build</span>
          <span>⚔️ ${S.stats.kills} defeated · 👹 ${S.stats.elites} elites</span>
        </div>
        <h3>Reachable now</h3>
        <div class="legend">${open.map(n => `<span><i>${NODE_META[n.type].art}</i>${NODE_META[n.type].label} · floor ${S.act * 5 + n.row + 1}${n.type === 'elite' ? ' · relic reward' : n.type === 'boss' ? ' · ' + esc(ENEMIES[act.boss].name) : ''}</span>`).join('') || '<span>—</span>'}</div>
        <div class="boss-preview"><span class="big">${ENEMIES[act.boss].art}</span>
          <div><b>${esc(ENEMIES[act.boss].name)}</b><small>Act boss · ${ENEMIES[act.boss].hp[0]} HP · floor ${S.act * 5 + 5}</small>
          <p>${esc(act.blurb)}</p></div></div>
      </div>
    </div></div>`;
}

function statusChips(o, isPlayer) {
  const chips = [];
  const add = (cls, icon, label, n, tip) => { if (n) chips.push(`<span class="status ${cls}" data-tip="<b>${label} ${n}</b><br>${esc(KEYWORDS[tip] || '')}">${icon} ${n}</span>`); };
  add('st-str', '💪', 'Strength', o.str, 'Strength');
  add('st-weak', '🌀', 'Weak', o.weak, 'Weak');
  add('st-vuln', '🎯', 'Vulnerable', o.vuln, 'Vulnerable');
  add('st-poison', '🧪', 'Poison', o.poison, 'Poison');
  add('st-burn', '🔥', 'Burn', o.burn, 'Burn');
  if (isPlayer) {
    add('st-thorns', '🌵', 'Thorns', o.thorns, 'Thorns');
    add('st-regen', '💚', 'Regen', o.regen, 'Regen');
    add('st-ritual', '❤️', 'Ritual', o.ritual, 'Ritual');
  }
  return chips.join('');
}
function cardHtml(card, opts) {
  opts = opts || {};
  const base = CARD_BY_ID[card.id];
  const cost = cardCost(card);
  const playable = opts.inHand && S.combat && cost <= S.combat.energy && !S.busy;
  const rot = opts.inHand ? (opts.idx - (opts.handSize - 1) / 2) * 2.6 : 0;
  const lift = opts.inHand ? Math.abs(opts.idx - (opts.handSize - 1) / 2) * 4 : 0;
  return `<button class="card ${base.type} r-${base.rarity} ${opts.inHand ? (playable ? 'playable' : 'unplayable') : 'static'} ${opts.selected ? 'selected' : ''}"
    style="${opts.inHand ? `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${opts.idx + 1}` : ''}"
    ${opts.act ? `data-act="${opts.act}" data-i="${opts.idx}"` : ''}
    data-tip="<b>${esc(base.name)}${card.up ? '+' : ''}</b> · ${base.type} · ${base.rarity}<br>${esc(base.text.replace(/\{(\w+)\}/g, (_, k) => cardFx(card)[k] ?? ''))}">
    <span class="cost ${cost === 0 ? 'free' : ''}">${cost}</span>
    ${opts.inHand ? `<span class="hotkey">${opts.idx + 1}</span>` : ''}
    <span class="head"><b>${esc(base.name)}${card.up ? '+' : ''}</b><small>${base.type.toUpperCase()}${card.up ? ' · UPGRADED' : ''}</small></span>
    <span class="art">${base.art}</span>
    <span class="text">${cardText(card)}</span>
    <span class="rarity">◆ ${base.rarity.toUpperCase()} ◆</span>
  </button>`;
}
function combatHtml() {
  const C = S.combat;
  const act = ACTS[S.act];
  const targetMode = S.selected >= 0;
  const enemies = C.enemies.map(e => `
    <div class="fighter enemy ${e.boss ? 'boss' : ''} ${e.dead ? 'dead' : ''} ${targetMode && !e.dead ? 'targetable' : ''}"
      data-fid="e${e.uid}" ${targetMode && !e.dead ? `data-act="target" data-uid="${e.uid}"` : ''}>
      ${e.dead ? '' : `<div class="intent ${e.intent && e.intent.k === 'attack' ? '' : e.intent && e.intent.k === 'buff' ? 'buff' : 'calm'}">${intentText(e)}</div>`}
      <span class="sprite">${e.art}</span><div class="shadow-blob"></div>
      <div class="name">${esc(e.name)}<small>${e.boss ? '👑 BOSS' : e.elite ? '👹 ELITE' : 'FLOOR ' + floorNum() + ' FOE'}</small></div>
      <div class="hpwrap"><div class="bar"><i style="width:${clamp(e.hp / e.maxhp * 100, 0, 100)}%"></i><span>❤️ ${Math.max(0, e.hp)} / ${e.maxhp}</span></div></div>
      ${e.block > 0 ? `<span class="blockbadge">🛡️ ${e.block} Block</span>` : ''}
      <div class="statuses">${statusChips(e)}</div>
    </div>`).join('');
  const hand = C.hand.map((card, i) => cardHtml(card, { inHand: true, idx: i, handSize: C.hand.length, selected: S.selected === i, act: 'card' })).join('');
  const logLines = C.log.slice(-3).map((l, i, a) => `<div class="${i < a.length - 1 ? 'old' : ''}">${l}</div>`).join('');
  const fc = incomingForecast();
  const hint = targetMode
    ? `🎯 Choose a target for <b>&nbsp;${esc(CARD_BY_ID[C.hand[S.selected].id].name)}</b>&nbsp;— click an enemy (Esc to cancel)`
    : C.over ? '🏆 Victory!' : 'Click a card to play it · ⚡ energy refills each turn';
  const powersRow = C.powers.length
    ? `<div class="powers-row"><span>POWERS</span>${C.powers.map(p => `<span class="power-chip" data-tip="<b>${esc(CARD_BY_ID[p.id].name)}</b><br>${esc(CARD_BY_ID[p.id].text.replace(/\{(\w+)\}/g, (_, k) => p[k] ?? ''))}">${CARD_BY_ID[p.id].art} ${esc(CARD_BY_ID[p.id].name)}</span>`).join('')}</div>`
    : '';
  return `<div class="screen combat">
    <div class="arena">${lanternSky(12)}
      <div class="turnbanner">⚔️ TURN ${C.turn} · ${C.kind === 'boss' ? 'BOSS FIGHT' : C.kind === 'elite' ? 'ELITE FIGHT' : 'BATTLE'}</div>
      <div class="objective">${act.sky} ${esc(act.name)} · Floor ${floorNum()}/15 · defeat ${C.enemies.filter(e => !e.dead).length} foe${C.enemies.filter(e => !e.dead).length === 1 ? '' : 's'}</div>
      <div class="forecast ${fc.through > 0 ? 'danger' : 'safe'}" data-tip="<b>Damage forecast</b><br>Telegraphed attacks total ${fc.raw}. Your Block is ${C.block}, so ${fc.through} would reach your HP if you ended the turn now.">
        🔭 Incoming <b>${fc.raw}</b> · Block <b>${C.block}</b> · HP loss <b>${fc.through}</b>${fc.through === 0 && fc.raw > 0 ? ' ✓ covered' : ''}</div>
      ${powersRow}
      <div class="fighters">
        <div class="hero-zone"><div class="fighter" data-fid="hero">
          <span class="sprite">${keeper().art}</span><div class="shadow-blob"></div>
          <div class="name">${esc(keeper().name)}<small>LANTERN-KEEPER</small></div>
          <div class="hpwrap"><div class="bar"><i style="width:${clamp(S.hp / S.maxhp * 100, 0, 100)}%"></i><span>❤️ ${Math.max(0, S.hp)} / ${S.maxhp}</span></div></div>
          ${C.block > 0 ? `<span class="blockbadge">🛡️ ${C.block} Block</span>` : ''}
          <div class="statuses">${statusChips(C, true)}</div>
        </div></div>
        <div class="enemy-zone">${enemies}</div>
      </div>
    </div>
    <div class="handbar">
      <div class="pile draw"><div class="stack">🏮<span class="count">${C.draw.length}</span></div><b>DRAW</b></div>
      <div class="energy"><div class="orb"><div><b>${C.energy}/${C.maxEnergy}</b><br><small>ENERGY</small></div></div>
        <div class="pips">${'⚡'.repeat(C.energy)}${'·'.repeat(Math.max(0, C.maxEnergy - C.energy))}</div></div>
      <div class="hand">${hand || '<div style="font-weight:900;color:#8a6a2f;padding-bottom:60px">No cards in hand — end your turn.</div>'}</div>
      <div class="pile discard"><div class="stack">🃏<span class="count">${C.discard.length}</span></div><b>DISCARD</b></div>
      <div class="pile exhaust"><div class="stack">💨<span class="count">${C.exhaust.length}</span></div><b>EXHAUST</b></div>
      <div class="endturn"><button class="btn teal" data-act="endturn" ${S.busy || C.over ? 'disabled' : ''}>End Turn ▶</button><small>press E or Space</small></div>
    </div>
    <div class="logbar"><div class="log">${logLines}</div><div class="hintbar">${hint}</div></div>
  </div>`;
}
function rewardHtml() {
  const R = S.reward;
  const title = R.kind === 'treasure' ? '🎁 A forgotten cache!' : R.kind === 'boss' ? '👑 Boss defeated!' : R.kind === 'elite' ? '👹 Elite slain!' : '🏆 Victory!';
  const loot = [
    `<div class="loot"><span class="big">🪙</span><span>+${R.gold} gold<small>BATTLE SPOILS</small></span></div>`,
    R.relic ? `<div class="loot"><span class="big">${RELIC_BY_ID[R.relic].art}</span><span>${esc(RELIC_BY_ID[R.relic].name)}<small>NEW RELIC · ${esc(RELIC_BY_ID[R.relic].text)}</small></span></div>` : '',
    R.potion ? `<div class="loot"><span class="big">${POTION_BY_ID[R.potion].art}</span><span>${esc(POTION_BY_ID[R.potion].name)}<small>POTION · ${esc(POTION_BY_ID[R.potion].text)}</small></span></div>` : '',
  ].join('');
  const choices = R.choices.length && !R.picked ? `
    <div class="lede">Choose <b>1 card</b> to add to your deck (${S.deck.length} cards) — or skip to keep it lean.</div>
    <div class="reward-row">${R.choices.map((id, i) => cardHtml(inst(id), { act: 'reward-card', idx: i })).join('')}</div>
    <button class="btn plain" data-act="reward-skip">Skip — take no card</button>`
    : `<button class="btn" data-act="reward-done">Continue the climb ▶</button>`;
  const tag = buildTag(), curve = deckCurve();
  const maxCurve = Math.max(1, ...curve);
  const synergy = `<div class="synergy panel">
    <div class="syn-main"><span class="syn-art">${{ Burn: '🔥', Poison: '🧪', Block: '🛡️', Combo: '🎭', Thorns: '🌵', Gold: '🪙', Draw: '🌬️', Balanced: '🏮' }[tag.name]}</span>
      <div><b>${tag.name} build</b><small>${S.deck.length} cards · ${S.deck.filter(c => c.up).length} upgraded · ${S.relics.length} relics · ❤️ ${Math.max(0, S.hp)}/${S.maxhp} · 🪙 ${S.gold}</small>
      <div class="syn-bars">${tag.ranked.slice(0, 4).map(([k, v]) => `<span>${k}<i><em style="width:${clamp(v / Math.max(1, tag.ranked[0][1]) * 100, 4, 100)}%"></em></i></span>`).join('')}</div></div></div>
    <div class="curve"><small>ENERGY CURVE</small><div class="curve-bars">${curve.map((n, i) => `<span><i style="height:${8 + n / maxCurve * 34}px"></i><b>${n}</b><small>${i === 3 ? '3+' : i}⚡</small></span>`).join('')}</div></div>
    <div class="next-up"><small>NEXT</small><b>${floorNum() >= 15 ? '🌅 The Night, relit' : floorNum() % 5 === 0 ? '✦ Act cleared — heal 35%' : '🗺️ Floor ' + (floorNum() + 1) + ' of 15'}</b>
      <p>${floorNum() % 5 === 4 ? 'Boss next: ' + esc(ENEMIES[ACTS[S.act].boss].name) + ' (' + ENEMIES[ACTS[S.act].boss].hp[0] + ' HP). Draft for the boss, not the hallway.' : 'Keep the deck lean: skipping a weak card is a real pick.'}</p></div>
  </div>`;
  return `<div class="screen"><div class="center-wrap reward-wrap">
    <div><div class="kicker" style="text-align:center">Floor ${floorNum()} cleared</div><h2>${title}</h2></div>
    <div class="reward-loot">${loot}</div>
    ${choices}
    ${synergy}
  </div></div>`;
}
function shopHtml() {
  const sh = S.shop;
  if (sh.removing) {
    return `<div class="screen"><div class="center-wrap" style="justify-content:flex-start">
      <h2>✂️ Card removal — ${sh.removal.price} gold</h2>
      <div class="lede">Choose a card to remove from your deck forever. Thinner decks draw their best cards more often.</div>
      <div class="deck-grid">${S.deck.map((c, i) => cardHtml(c, { act: 'shop-remove-card', idx: i })).join('')}</div>
      <button class="btn plain" data-act="shop-remove-cancel">← Back to the shop</button>
    </div></div>`;
  }
  const cardItems = sh.cards.map((it, i) => `
    <div class="panel shop-item ${it.sold ? 'sold' : ''}">${cardHtml(inst(it.id))}
      <span class="price">🪙 ${it.price}</span>
      <button class="btn gold" data-act="shop-card" data-i="${i}" ${it.sold || S.gold < it.price ? 'disabled' : ''}>${it.sold ? 'Sold' : 'Buy'}</button></div>`).join('');
  const relicItem = sh.relic ? `
    <div class="panel shop-item ${sh.relic.sold ? 'sold' : ''}"><div class="mini-item">
      <div class="big">${RELIC_BY_ID[sh.relic.id].art}</div><b>${esc(RELIC_BY_ID[sh.relic.id].name)}</b>
      <p>${esc(RELIC_BY_ID[sh.relic.id].text)}</p></div>
      <span class="price">🪙 ${sh.relic.price}</span>
      <button class="btn gold" data-act="shop-relic" ${sh.relic.sold || S.gold < sh.relic.price ? 'disabled' : ''}>${sh.relic.sold ? 'Sold' : 'Buy relic'}</button></div>` : '';
  const potionItems = sh.potions.map((it, i) => `
    <div class="panel shop-item ${it.sold ? 'sold' : ''}"><div class="mini-item">
      <div class="big">${POTION_BY_ID[it.id].art}</div><b>${esc(POTION_BY_ID[it.id].name)}</b>
      <p>${esc(POTION_BY_ID[it.id].text)}</p></div>
      <span class="price">🪙 ${it.price}</span>
      <button class="btn gold" data-act="shop-potion" data-i="${i}" ${it.sold || S.gold < it.price ? 'disabled' : ''}>${it.sold ? 'Sold' : 'Buy potion'}</button></div>`).join('');
  const removalItem = `
    <div class="panel shop-item ${sh.removal.sold ? 'sold' : ''}"><div class="mini-item">
      <div class="big">✂️</div><b>Card Removal</b><p>Remove one card from your deck forever.</p></div>
      <span class="price">🪙 ${sh.removal.price}</span>
      <button class="btn gold" data-act="shop-remove" ${sh.removal.sold || S.gold < sh.removal.price ? 'disabled' : ''}>${sh.removal.sold ? 'Used' : 'Remove a card'}</button></div>`;
  return `<div class="screen"><div class="center-wrap" style="justify-content:flex-start;padding-top:8px">
    <div><div class="kicker" style="text-align:center">Floor ${floorNum()} · you carry 🪙 ${S.gold}</div>
    <h2>🏪 The Lantern Merchant</h2>
    <div class="lede">“Paper, fire and second chances, keeper. Everything must go — the dark is coming up the stairs.”</div></div>
    <div class="shop-grid">${cardItems}${relicItem}${potionItems}${removalItem}</div>
    <button class="btn" data-act="leave-node">Leave the shop ▶</button>
  </div></div>`;
}
function restHtml() {
  const healAmt = Math.round(S.maxhp * 0.3 * (hasRelic('moon-rabbit') ? 1.5 : 1));
  if (S.restPick) {
    const upgradable = S.deck.map((c, i) => [c, i]).filter(([c]) => !c.up);
    return `<div class="screen"><div class="center-wrap" style="justify-content:flex-start">
      <h2>🔨 Upgrade a card</h2>
      <div class="lede">Choose a card to strengthen forever — upgraded cards gain a <b>+</b> and bigger numbers.</div>
      <div class="deck-grid">${upgradable.map(([c, i]) => cardHtml(c, { act: 'rest-upgrade-card', idx: i })).join('') || '<p>Every card is already upgraded!</p>'}</div>
      <button class="btn plain" data-act="rest-back">← Back</button>
    </div></div>`;
  }
  return `<div class="screen"><div class="center-wrap">
    <div><div class="kicker" style="text-align:center">Floor ${floorNum()} · a quiet landing</div>
    <h2>🔥 Rest Site</h2>
    <div class="lede">A brazier, a kettle, and a view of the whole festival below. The dark can wait a little.</div></div>
    <div class="choice-row">
      <button class="panel choice" data-act="rest-heal"><span class="big">🛏️</span><h3>Rest</h3>
        <p>Heal <b>${healAmt} HP</b> (30% of max${hasRelic('moon-rabbit') ? ', Moon Rabbit bonus included' : ''}).<br>Currently ❤️ ${Math.max(0, S.hp)}/${S.maxhp}.</p></button>
      <button class="panel choice" data-act="rest-upgrade"><span class="big">🔨</span><h3>Forge</h3>
        <p>Upgrade one card in your deck forever. Bigger numbers, same cost — the keeper’s oldest trick.</p></button>
    </div>
  </div></div>`;
}
function eventHtml() {
  const ev = S.event;
  return `<div class="screen"><div class="center-wrap">
    <div class="panel event-card">
      <div class="scene">${ev.art}</div>
      <div class="kicker" style="text-align:center">Floor ${floorNum()} · an encounter</div>
      <h2>${esc(ev.title)}</h2>
      <p class="story">${esc(ev.story)}</p>
      <div class="event-choices">${ev.choices.map((c, i) => `
        <button data-act="event-choice" data-i="${i}">${esc(c.label)}<small>${esc(c.hint)}</small></button>`).join('')}
      </div>
    </div>
  </div></div>`;
}
function endHtml() {
  const t = S.finalScore || scoreTally(S.won);
  const mins = Math.max(1, Math.round((Date.now() - S.startedAt) / 60000));
  const rows = t.rows.map(r => `<tr><td>${esc(r[0])}</td><td>× ${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  return `<div class="screen"><div class="end-wrap">
    <div class="end-hero">
      <span class="big">${S.won ? '🎆' : '🌑'}</span>
      <div class="kicker">${S.won ? 'The festival burns bright again' : 'The lantern goes out on floor ' + floorNum()}</div>
      <h2>${S.won ? 'The Night is relit!' : 'Darkness takes the stairs'}</h2>
      <p>${S.won
        ? `${esc(keeper().name)} hangs the last lantern above the rooftops, and fifteen floors of paper and fire answer with light. The festival will remember this climb.`
        : `${esc(keeper().name)}'s light gutters and fades — but every keeper who falls teaches the next one where the dark is thinnest. The lanterns are already being relit below.`}</p>
      <div style="display:flex;gap:12px;margin-top:18px;flex-wrap:wrap">
        <button class="btn" data-act="again">🏮 Climb again</button>
        <button class="btn plain" data-act="to-title">Change keeper</button>
      </div>
      <p style="margin-top:14px;font-size:13px">Run time ≈ ${mins} min · seed ${S.seed} · ${S.difficulty} · deck of ${S.deck.length} · ${S.relics.length} relics</p>
    </div>
    <div class="panel tally">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3>Score tally</h3><div class="grade">${t.grade}</div>
      </div>
      <table>${rows}
        <tr><td>Cards played</td><td>× ${S.stats.cardsPlayed}</td><td>—</td></tr>
        <tr><td>Damage dealt / taken</td><td>${S.stats.dmgDealt} / ${S.stats.dmgTaken}</td><td>—</td></tr>
        <tr class="total"><td>Total score</td><td></td><td>${t.total}</td></tr>
      </table>
      <p style="margin-top:10px;font-size:13px;color:#8a6a2f;font-weight:700">Best score ${S.records.bestScore} · victories ${S.records.wins}/${S.records.runs} runs · best floor ${S.records.bestFloor}/15</p>
    </div>
  </div></div>`;
}
function overlayHtml() {
  if (!S.overlay) return '';
  if (S.overlay === 'library') {
    const tab = S.libraryTab || 'cards';
    const tabs = [['cards', `🃏 Cards (${CARDS.length})`], ['relics', `🎒 Relics (${RELICS.length})`], ['foes', `👹 Foes (${Object.keys(ENEMIES).length})`]]
      .map(([id, label]) => `<button class="lib-tab ${tab === id ? 'sel' : ''}" data-act="library-tab" data-id="${id}">${label}</button>`).join('');
    let body = '';
    if (tab === 'cards') {
      body = ['rare', 'uncommon', 'common'].map(r => `<h3 class="lib-h">${r.toUpperCase()} · ${CARDS.filter(c => c.rarity === r).length}</h3>
        <div class="deck-grid">${CARDS.filter(c => c.rarity === r).map(c => cardHtml(inst(c.id))).join('')}</div>`).join('');
    } else if (tab === 'relics') {
      body = `<div class="lib-grid">${RELICS.map(r => `<div class="lib-item"><span>${r.art}</span><div><b>${esc(r.name)}</b><p>${esc(r.text)}</p></div></div>`).join('')}</div>`;
    } else {
      body = `<div class="lib-grid">${Object.values(ENEMIES).map(e => `<div class="lib-item"><span>${e.art}</span><div>
        <b>${esc(e.name)}${e.boss ? ' 👑' : e.elite ? ' 👹' : ''}</b>
        <p>${e.hp[0]}${e.hp[1] !== e.hp[0] ? '–' + e.hp[1] : ''} HP · pattern: ${e.pattern.map(p => p.k).join(' → ')}</p></div></div>`).join('')}</div>`;
    }
    return `<div class="overlay" data-act="close-overlay"><div class="sheet" data-stop="1" style="max-width:1080px">
      <div class="close-row"><h2>📚 Lanternfall Compendium</h2><button class="btn plain" data-act="close-overlay">✕ Close (Esc)</button></div>
      <p style="font-weight:700;color:#6d5a33">Every card, relic and foe in the climb — 78 cards, 32 relics, 12 potions, 28 foes, 14 events, 4 keepers, 6 oaths.</p>
      <div class="lib-tabs">${tabs}</div>${body}
    </div></div>`;
  }
  if (S.overlay === 'help') {
    const kw = Object.entries(KEYWORDS).map(([k, v]) => `<p style="margin:5px 0"><b>${k}.</b> ${esc(v)}</p>`).join('');
    return `<div class="overlay" data-act="close-overlay"><div class="sheet" data-stop="1">
      <div class="close-row"><h2>📖 How to play LANTERNFALL</h2><button class="btn plain" data-act="close-overlay">✕ Close (Esc)</button></div>
      <p style="line-height:1.65;margin-bottom:10px">Climb <b>15 floors</b> across 3 acts. On the map, pick a reachable red node:
      battles draft new cards, elites and bosses drop relics, shops sell power, rest sites heal or upgrade,
      and events are a gamble. In combat you draw <b>5 cards</b> and spend <b>⚡ 3 Energy</b> each turn.
      Click a card, then click an enemy to aim it. Enemy <b>intent</b> above each head tells you exactly what happens
      when you end your turn — plan Block around the big hits. Defeat the boss on floor 15 to relight the Night.</p>
      <p style="line-height:1.65;margin-bottom:10px"><b>Keys:</b> 1–9 select/play a card · E or Space end turn · Esc close panels.
      Potions (top strip) are clicked to drink during combat. Hover anything for an explanation.</p>
      <h3 style="margin:12px 0 4px">Keywords</h3>${kw}
    </div></div>`;
  }
  if (S.overlay === 'deck') {
    const sorted = [...S.deck].sort((a, b) => CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
    return `<div class="overlay" data-act="close-overlay"><div class="sheet" data-stop="1" style="max-width:1020px">
      <div class="close-row"><h2>🃏 Your deck — ${S.deck.length} cards</h2><button class="btn plain" data-act="close-overlay">✕ Close (Esc)</button></div>
      <p style="font-weight:700;color:#6d5a33">${S.deck.filter(c => CARD_BY_ID[c.id].type === 'attack').length} attacks ·
      ${S.deck.filter(c => CARD_BY_ID[c.id].type === 'skill').length} skills ·
      ${S.deck.filter(c => CARD_BY_ID[c.id].type === 'power').length} powers ·
      ${S.deck.filter(c => c.up).length} upgraded</p>
      <div class="deck-grid">${sorted.map(c => cardHtml(c)).join('')}</div>
    </div></div>`;
  }
  return '';
}
function render() {
  checkAchievements();
  const screens = { title: titleHtml, map: mapHtml, combat: combatHtml, reward: rewardHtml, shop: shopHtml, rest: restHtml, event: eventHtml, end: endHtml };
  $('#app').innerHTML = hudHtml() + relicRowHtml() + (screens[S.screen] || titleHtml)() + overlayHtml();
  window.__shotReady = true;
}

/* ---------------- input ---------------- */
document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, i = Number(el.dataset.i);
  if (act === 'close-overlay') {
    if (ev.target.closest('[data-stop]') && !ev.target.closest('button')) return;
    S.overlay = null; render(); return;
  }
  switch (act) {
    case 'keeper': S.keeperId = el.dataset.id; sfx.select(); render(); break;
    case 'diff': S.difficulty = el.dataset.id; sfx.select(); render(); break;
    case 'oath': {
      const id = el.dataset.id;
      S.oaths = S.oaths.includes(id) ? S.oaths.filter(o => o !== id) : [...S.oaths, id];
      sfx.select(); render(); break;
    }
    case 'library': S.overlay = 'library'; render(); break;
    case 'library-tab': S.libraryTab = el.dataset.id; sfx.select(); render(); break;
    case 'start': newRun(S.keeperId, S.difficulty, S.seed); sfx.win(); break;
    case 'again': newRun(S.keeperId, S.difficulty, Math.floor(Math.random() * 900000) + 100000); break;
    case 'to-title': case 'abandon': {
      const rec = S.records, muted = S.muted, oaths = S.oaths;
      S = freshState(); S.records = rec; S.muted = muted; S.oaths = oaths; render(); break;
    }
    case 'mute': S.muted = !S.muted; render(); break;
    case 'help': S.overlay = 'help'; render(); break;
    case 'deck': S.overlay = 'deck'; render(); break;
    case 'node': {
      const node = S.map.rows[Number(el.dataset.row)][Number(el.dataset.col)];
      sfx.select(); enterNode(node); break;
    }
    case 'card': {
      if (S.selected === i) { S.selected = -1; render(); break; }
      await playCard(i); break;
    }
    case 'target': {
      if (S.selected >= 0) await playCard(S.selected, Number(el.dataset.uid));
      break;
    }
    case 'endturn': await endTurn(); break;
    case 'potion': await usePotion(i); break;
    case 'reward-card': {
      const id = S.reward.choices[i];
      S.deck.push(inst(id)); S.reward.picked = true;
      toast(`🃏 ${CARD_BY_ID[id].name} added to your deck (${S.deck.length} cards).`);
      sfx.coin(); render(); break;
    }
    case 'reward-skip': S.reward.picked = true; render(); break;
    case 'reward-done': case 'leave-node': advanceAfterNode(); break;
    case 'shop-card': {
      const it = S.shop.cards[i];
      if (!it.sold && S.gold >= it.price) { gainGold(-it.price); it.sold = true; S.deck.push(inst(it.id)); sfx.coin(); toast(`🃏 Bought ${CARD_BY_ID[it.id].name}.`); }
      render(); break;
    }
    case 'shop-relic': {
      const it = S.shop.relic;
      if (it && !it.sold && S.gold >= it.price) { gainGold(-it.price); it.sold = true; gainRelic(it.id); sfx.coin(); toast(`${RELIC_BY_ID[it.id].art} ${RELIC_BY_ID[it.id].name} is yours.`); }
      render(); break;
    }
    case 'shop-potion': {
      const it = S.shop.potions[i];
      if (!it.sold && S.gold >= it.price) {
        if (gainPotion(it.id)) { gainGold(-it.price); it.sold = true; sfx.coin(); }
      }
      render(); break;
    }
    case 'shop-remove': S.shop.removing = true; render(); break;
    case 'shop-remove-cancel': S.shop.removing = false; render(); break;
    case 'shop-remove-card': {
      gainGold(-S.shop.removal.price); S.shop.removal.sold = true; S.shop.removing = false;
      const [gone] = S.deck.splice(i, 1);
      toast(`✂️ ${CARD_BY_ID[gone.id].name} removed. Deck: ${S.deck.length} cards.`);
      render(); break;
    }
    case 'rest-heal': {
      const amt = Math.round(S.maxhp * 0.3 * (hasRelic('moon-rabbit') ? 1.5 : 1));
      const h = heal(amt); toast(`🛏️ You rest and heal ${h} HP.`); sfx.win();
      advanceAfterNode(); break;
    }
    case 'rest-upgrade': S.restPick = true; render(); break;
    case 'rest-back': S.restPick = false; render(); break;
    case 'rest-upgrade-card': {
      S.deck[i].up = true;
      toast(`🔨 ${CARD_BY_ID[S.deck[i].id].name}+ forged!`);
      sfx.coin(); advanceAfterNode(); break;
    }
    case 'event-choice': {
      const choice = S.event.choices[i];
      if (applyEventFx(choice.fx)) { if (S.screen === 'event') advanceAfterNode(); }
      break;
    }
  }
});
document.addEventListener('keydown', async ev => {
  if (ev.key === 'Escape') {
    if (S.overlay) { S.overlay = null; render(); }
    else if (S.selected >= 0) { S.selected = -1; render(); }
    return;
  }
  if (S.screen !== 'combat' || S.overlay) return;
  if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); await endTurn(); return; }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9 && S.combat && S.combat.hand[n - 1]) {
    if (S.selected === n - 1) { S.selected = -1; render(); return; }
    await playCard(n - 1);
  }
});
/* tooltips */
document.addEventListener('mouseover', ev => {
  const el = ev.target.closest('[data-tip]');
  const tip = $('#tooltip');
  if (!el) { tip.hidden = true; return; }
  tip.innerHTML = el.dataset.tip;
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  tip.style.left = clamp(r.left + r.width / 2 - 130, 8, innerWidth - 290) + 'px';
  tip.style.top = (r.top > 190 ? r.top - tip.offsetHeight - 10 : r.bottom + 10) + 'px';
});
document.addEventListener('mouseout', ev => {
  if (ev.target.closest && ev.target.closest('[data-tip]')) $('#tooltip').hidden = true;
});

/* ---------------- screenshot staging (?shot=...) ----------------
   Deterministic, real game states used for the entry screenshots. */
function stageShot(kind) {
  S.instant = true;
  if (kind === 'cover') {
    S.records = { runs: 12, wins: 3, bestFloor: 15, bestScore: 3410,
      achievements: ['first-climb', 'floor-10', 'floor-15', 'relit', 'elite-hunter', 'collector', 'combo-5'] };
    S.keeperId = 'mei'; S.difficulty = 'normal'; S.seed = 20261213;
    S.oaths = ['glass', 'embers'];
    S.screen = 'title'; render(); return;
  }
  newRun('mei', 'normal', 20261213);
  S.records.achievements = ACHIEVEMENTS.map(a => a.id);
  // a believable mid-run build: act II, upgraded cards, relics, potions
  S.act = 1; S.hp = 54; S.maxhp = 84; S.gold = 186;
  S.deck = ['strike','strike','guard','guard','ember-toss','dragon-dance','iron-fan','festival-drum',
    'twin-sparks','ink-splash','deep-breath','eternal-flame','lion-bite','smoke-bomb','combo-flourish','rocket-barrage',
    'ash-palm','ward-counter']
    .map((id, i) => inst(id, i % 3 === 0));
  S.relics = ['ember-heart', 'paper-crane', 'iron-bell', 'goldfish', 'wind-chime', 'jade-comb', 'glass-lantern', 'moon-mirror'];
  S.potions = ['fire', 'block', 'energy'];
  S.stats = { kills: 23, cardsPlayed: 96, dmgDealt: 812, dmgTaken: 210, goldEarned: 640, elites: 2, bosses: 1 };
  genActMap(1);
  S.act = 1;
  // walk a path so the map shows visited + reachable nodes
  let node = S.map.rows[0][1];
  node.done = true;
  for (let r = 1; r <= 2; r++) {
    node = S.map.rows[r][node.next[0]];
    node.done = true;
  }
  S.map.current = { row: node.row, col: node.col };
  S.floor = node.row;
  if (kind === 'map') { S.screen = 'map'; render(); return; }
  if (kind === 'reward') {
    S.floor = 2;
    S.reward = { gold: 58, choices: ['lantern-supernova', 'thousand-cuts', 'eternal-festival'], picked: false, relic: 'keeper-seal', potion: 'venom', kind: 'elite' };
    S.screen = 'reward'; render(); return;
  }
  // combat: three foes with intents + statuses, fanned hand, log lines
  startCombat('battle');
  const C = S.combat;
  C.enemies = [spawnEnemy('lion-dancer'), spawnEnemy('fox'), spawnEnemy('drum-spirit')];
  C.enemies[0].maxhp = 52; C.enemies[0].hp = 41; C.enemies[0].weak = 1; C.enemies[0].intent = { k: 'attack', dmg: 9, hits: 2 };
  C.enemies[1].maxhp = 45; C.enemies[1].hp = 33; C.enemies[1].poison = 4; C.enemies[1].burn = 2; C.enemies[1].intent = { k: 'poison', n: 3 };
  C.enemies[2].maxhp = 54; C.enemies[2].hp = 48; C.enemies[2].block = 12; C.enemies[2].str = 2; C.enemies[2].intent = { k: 'buff', str: 2 };
  C.turn = 3; C.energy = 3; C.block = 9; C.str = 2; C.thorns = 2;
  C.powers = [{ id: 'eternal-flame', special: 'flameaura', burn: 1 }];
  C.hand = [inst('combo-flourish', true), inst('iron-fan'), inst('ash-palm'), inst('deep-breath'), inst('lion-bite', true)];
  C.draw = S.deck.slice(0, 8); C.discard = S.deck.slice(8, 12); C.exhaust = [inst('oil-wick')];
  C.log = ['⚔️ Lion Dancer, Nine-Tail Fox and Drum Spirit appear!',
           '🏮 You play <b>Eternal Flame</b>.',
           '🔥 Burn scorches <b>Nine-Tail Fox</b> for 2.'];
  S.screen = 'combat';
  render();
}

/* ---------------- test / automation hooks ---------------- */
window.__game = {
  get state() { return S; },
  newRun, enterNode, reachableNodes, playCard, endTurn, usePotion,
  counts: () => ({ cards: CARDS.length, relics: RELICS.length, potions: POTIONS.length, enemies: Object.keys(ENEMIES).length, events: EVENTS.length, keepers: KEEPERS.length, oaths: OATHS.length, achievements: ACHIEVEMENTS.length }),
  buildTag, incomingForecast,
};
window.LF = window.__game;

/* ---------------- init ---------------- */
(function init() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (shot) stageShot(shot);
  else render();
})();
