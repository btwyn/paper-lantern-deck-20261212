'use strict';
/* LANTERNFALL data: 42 cards, 18 relics, 6 potions, 17 enemies, 8 events, 3 keepers.
   Card effect specs are interpreted by game.js. `up` is merged over the base
   spec when the card is upgraded (+). Text uses {dmg} style placeholders that
   game.js fills with the live numbers, so upgraded cards read correctly. */

const KEYWORDS = {
  Block: 'Block absorbs damage before HP. It fades at the start of your turn.',
  Weak: 'Weakened creatures deal 25% less attack damage.',
  Vulnerable: 'Vulnerable creatures take 50% more attack damage.',
  Poison: 'At the start of its turn, a poisoned creature loses HP equal to Poison, then Poison drops by 1.',
  Burn: 'At the end of its turn, a burning creature takes damage equal to Burn, then Burn drops by 1.',
  Strength: 'Each point of Strength adds 1 damage to every attack hit.',
  Exhaust: 'Exhausted cards leave the fight instead of going to the discard pile.',
  Thorns: 'Attackers take damage equal to Thorns whenever they hit you.',
  Regen: 'Regain HP equal to Regen at the start of your turn, then Regen drops by 1.',
  Ritual: 'Gain Strength equal to Ritual at the end of each of your turns.',
  Energy: 'Energy pays for cards. You refill to 3 at the start of each turn.',
  Relic: 'Relics are permanent treasures. Their effects last the whole run.',
};

/* type: attack | skill | power. rarity: common | uncommon | rare.
   fx keys: dmg hits block draw energy str weak vuln poison burn heal gold
            thorns regen ritual all exhaust self special */
const CARDS = [
  // ---- commons (18) ----
  { id:'strike',        name:'Paper Strike',    cost:1, type:'attack', rarity:'common',   art:'🏮', text:'Deal {dmg} damage.', fx:{dmg:6}, up:{dmg:9} },
  { id:'guard',         name:'Bamboo Guard',    cost:1, type:'skill',  rarity:'common',   art:'🎋', text:'Gain {block} Block.', fx:{block:5}, up:{block:8} },
  { id:'paper-cut',     name:'Paper Cut',       cost:0, type:'attack', rarity:'common',   art:'✂️', text:'Deal {dmg} damage. Draw {draw} card.', fx:{dmg:3,draw:1}, up:{dmg:5} },
  { id:'twin-sparks',   name:'Twin Sparks',     cost:1, type:'attack', rarity:'common',   art:'✨', text:'Deal {dmg} damage {hits} times.', fx:{dmg:4,hits:2}, up:{dmg:5} },
  { id:'ember-toss',    name:'Ember Toss',      cost:1, type:'attack', rarity:'common',   art:'🔥', text:'Deal {dmg} damage. Apply {burn} Burn.', fx:{dmg:5,burn:2}, up:{dmg:7,burn:3} },
  { id:'lantern-swing', name:'Lantern Swing',   cost:2, type:'attack', rarity:'common',   art:'🏮', text:'Deal {dmg} damage.', fx:{dmg:13}, up:{dmg:18} },
  { id:'ribbon-slash',  name:'Ribbon Slash',    cost:1, type:'attack', rarity:'common',   art:'🎀', text:'Deal {dmg} damage. Apply {weak} Weak.', fx:{dmg:7,weak:1}, up:{dmg:9,weak:2} },
  { id:'kite-dive',     name:'Kite Dive',       cost:1, type:'attack', rarity:'common',   art:'🪁', text:'Deal {dmg} damage. Gain {block} Block.', fx:{dmg:6,block:4}, up:{dmg:8,block:6} },
  { id:'firecracker',   name:'Firecracker',     cost:1, type:'attack', rarity:'common',   art:'🧨', text:'Deal {dmg} damage to ALL enemies.', fx:{dmg:5,all:1}, up:{dmg:8} },
  { id:'sidestep',      name:'Sidestep',        cost:1, type:'skill',  rarity:'common',   art:'👣', text:'Gain {block} Block. Draw {draw} card.', fx:{block:4,draw:1}, up:{block:7} },
  { id:'deep-breath',   name:'Deep Breath',     cost:0, type:'skill',  rarity:'common',   art:'🌬️', text:'Draw {draw} cards. Exhaust.', fx:{draw:2,exhaust:1}, up:{draw:3} },
  { id:'mend',          name:'Mend the Paper',  cost:1, type:'skill',  rarity:'common',   art:'🩹', text:'Heal {heal} HP. Exhaust.', fx:{heal:6,exhaust:1}, up:{heal:10} },
  { id:'oil-wick',      name:'Oil the Wick',    cost:0, type:'skill',  rarity:'common',   art:'🪔', text:'Gain {energy} Energy. Exhaust.', fx:{energy:1,exhaust:1}, up:{draw:1} },
  { id:'festival-drum', name:'Festival Drum',   cost:1, type:'skill',  rarity:'common',   art:'🥁', text:'Gain {str} Strength.', fx:{str:1}, up:{str:2} },
  { id:'smoke-bomb',    name:'Smoke Bomb',      cost:1, type:'skill',  rarity:'common',   art:'💨', text:'Apply {weak} Weak to ALL enemies. Gain {block} Block.', fx:{weak:1,all:1,block:5}, up:{weak:2,block:7} },
  { id:'ink-splash',    name:'Ink Splash',      cost:1, type:'attack', rarity:'common',   art:'🖌️', text:'Deal {dmg} damage. Apply {vuln} Vulnerable.', fx:{dmg:5,vuln:1}, up:{dmg:7,vuln:2} },
  { id:'toxin-dart',    name:'Toxin Dart',      cost:1, type:'attack', rarity:'common',   art:'🎯', text:'Deal {dmg} damage. Apply {poison} Poison.', fx:{dmg:3,poison:3}, up:{dmg:5,poison:5} },
  { id:'wish-coin',     name:'Wish Coin',       cost:0, type:'skill',  rarity:'common',   art:'🪙', text:'Gain {gold} gold. Draw {draw} card. Exhaust.', fx:{gold:8,draw:1,exhaust:1}, up:{gold:14} },
  // ---- uncommons (15) ----
  { id:'dragon-dance',  name:'Dragon Dance',    cost:2, type:'attack', rarity:'uncommon', art:'🐉', text:'Deal {dmg} damage {hits} times.', fx:{dmg:5,hits:3}, up:{dmg:7} },
  { id:'rocket-barrage',name:'Rocket Barrage',  cost:2, type:'attack', rarity:'uncommon', art:'🚀', text:'Deal {dmg} damage to ALL enemies. Apply {burn} Burn to ALL.', fx:{dmg:7,all:1,burn:2}, up:{dmg:10,burn:3} },
  { id:'lion-bite',     name:'Lion Bite',       cost:2, type:'attack', rarity:'uncommon', art:'🦁', text:'Deal {dmg} damage. Heal {heal} HP.', fx:{dmg:11,heal:3}, up:{dmg:15,heal:5} },
  { id:'moon-arc',      name:'Moon Arc',        cost:1, type:'attack', rarity:'uncommon', art:'🌙', text:'Deal {dmg} damage. Double damage if the enemy is below half HP.', fx:{dmg:8,special:'execute'}, up:{dmg:11} },
  { id:'paper-storm',   name:'Paper Storm',     cost:1, type:'attack', rarity:'uncommon', art:'🌪️', text:'Deal {dmg} damage {hits} times to a random enemy.', fx:{dmg:3,hits:4,special:'random'}, up:{hits:6} },
  { id:'venom-lantern', name:'Venom Lantern',   cost:1, type:'skill',  rarity:'uncommon', art:'🧪', text:'Apply {poison} Poison to ALL enemies.', fx:{poison:4,all:1}, up:{poison:6} },
  { id:'iron-fan',      name:'Iron Fan',        cost:1, type:'skill',  rarity:'uncommon', art:'🪭', text:'Gain {block} Block and {thorns} Thorns.', fx:{block:7,thorns:2}, up:{block:10,thorns:3} },
  { id:'tea-ceremony',  name:'Tea Ceremony',    cost:1, type:'skill',  rarity:'uncommon', art:'🍵', text:'Gain {regen} Regen. Draw {draw} card.', fx:{regen:3,draw:1}, up:{regen:5} },
  { id:'second-wind',   name:'Second Wind',     cost:1, type:'skill',  rarity:'uncommon', art:'🍃', text:'Gain {energy} Energy. Draw {draw} cards. Exhaust.', fx:{energy:1,draw:2,exhaust:1}, up:{draw:3} },
  { id:'mirror-shield', name:'Mirror Shield',   cost:2, type:'skill',  rarity:'uncommon', art:'🪞', text:'Gain {block} Block. Deal damage equal to your Block to ALL enemies.', fx:{block:10,special:'blockboom'}, up:{block:14} },
  { id:'candle-pact',   name:'Candle Pact',     cost:0, type:'skill',  rarity:'uncommon', art:'🕯️', text:'Lose {self} HP. Gain {energy} Energy and draw {draw} cards.', fx:{self:3,energy:1,draw:2}, up:{draw:3} },
  { id:'eternal-flame', name:'Eternal Flame',   cost:1, type:'power',  rarity:'uncommon', art:'♾️', text:'At the end of your turn, apply {burn} Burn to ALL enemies.', fx:{special:'flameaura',burn:1}, up:{burn:2} },
  { id:'paper-armor',   name:'Paper Armor Form',cost:1, type:'power',  rarity:'uncommon', art:'🦢', text:'Gain {block} Block at the start of each of your turns.', fx:{special:'armorform',block:4}, up:{block:6} },
  { id:'wind-rider',    name:'Wind Rider',      cost:1, type:'power',  rarity:'uncommon', art:'🕊️', text:'Draw {draw} extra card at the start of each of your turns.', fx:{special:'windrider',draw:1}, up:{cost:0} },
  { id:'ink-soul',      name:'Ink Soul',        cost:1, type:'power',  rarity:'uncommon', art:'🐙', text:'Whenever you play a Skill, deal {dmg} damage to a random enemy.', fx:{special:'inksoul',dmg:3}, up:{dmg:5} },
  // ---- rares (9) ----
  { id:'thousand-lanterns', name:'Thousand Lanterns', cost:3, type:'attack', rarity:'rare', art:'🎇', text:'Deal {dmg} damage to ALL enemies. Draw {draw} cards.', fx:{dmg:16,all:1,draw:2}, up:{dmg:22} },
  { id:'phoenix-rise',  name:'Phoenix Rise',    cost:2, type:'attack', rarity:'rare',     art:'🐦‍🔥', text:'Deal {dmg} damage. Apply {burn} Burn. Heal {heal} HP.', fx:{dmg:14,burn:4,heal:6}, up:{dmg:19,heal:9} },
  { id:'grand-finale',  name:'Grand Finale',    cost:3, type:'attack', rarity:'rare',     art:'🎆', text:'Deal {dmg} damage {hits} times.', fx:{dmg:9,hits:3}, up:{dmg:12} },
  { id:'starfall',      name:'Starfall',        cost:2, type:'attack', rarity:'rare',     art:'🌠', text:'Deal {dmg} damage to ALL enemies, plus {poison} Poison to ALL.', fx:{dmg:10,all:1,poison:3}, up:{dmg:14,poison:5} },
  { id:'festival-heart',name:'Festival Heart',  cost:2, type:'power',  rarity:'rare',     art:'❤️', text:'Gain {ritual} Ritual and {regen} Regen.', fx:{ritual:1,regen:2}, up:{ritual:2} },
  { id:'golden-dragon', name:'Golden Dragon',   cost:2, type:'power',  rarity:'rare',     art:'🐲', text:'Gain {str} Strength. Attacks also grant {gold} gold.', fx:{str:2,special:'golden'}, up:{str:3} },
  { id:'time-lantern',  name:'Time Lantern',    cost:1, type:'skill',  rarity:'rare',     art:'⏳', text:'Gain {energy} Energy. Draw {draw} cards.', fx:{energy:2,draw:2}, up:{draw:3} },
  { id:'full-moon',     name:'Full Moon Feast', cost:2, type:'skill',  rarity:'rare',     art:'🥮', text:'Heal {heal} HP. Gain {block} Block. Exhaust.', fx:{heal:14,block:10,exhaust:1}, up:{heal:20,block:14} },
  { id:'sky-palace',    name:'Sky Palace',      cost:3, type:'power',  rarity:'rare',     art:'🏯', text:'Gain {block} Block and {str} Strength at the start of each turn.', fx:{special:'skypalace',block:6,str:1}, up:{block:9} },
];
const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

const RELICS = [
  { id:'paper-crane',  name:'Paper Crane',   art:'🦢', text:'Draw 1 extra card on the first turn of each combat.' },
  { id:'iron-bell',    name:'Iron Bell',     art:'🔔', text:'Start each combat with 8 Block.' },
  { id:'ember-heart',  name:'Ember Heart',   art:'🧡', text:'Start each combat with 1 Strength.' },
  { id:'goldfish',     name:'Golden Goldfish',art:'🐠', text:'Gain 25% more gold from battles.' },
  { id:'tea-cup',      name:'Cracked Tea Cup',art:'🍵', text:'Heal 4 HP after each combat.' },
  { id:'jade-comb',    name:'Jade Comb',     art:'🪮', text:'Shop prices are 20% lower.' },
  { id:'red-string',   name:'Red String',    art:'🧶', text:'+12 Max HP. Heal 12 HP now.' },
  { id:'bamboo-flute', name:'Bamboo Flute',  art:'🪈', text:'Gain 1 extra Energy on the first turn of each combat.' },
  { id:'ink-stone',    name:'Ink Stone',     art:'🪨', text:'Draw 1 card whenever you Exhaust a card.' },
  { id:'lucky-cat',    name:'Lucky Cat',     art:'🐱', text:'Card rewards offer a 4th card to choose from.' },
  { id:'moon-rabbit',  name:'Moon Rabbit',   art:'🐰', text:'Rest sites heal 50% more.' },
  { id:'thorn-crown',  name:'Thorn Crown',   art:'👑', text:'Start each combat with 3 Thorns.' },
  { id:'sugar-gourd',  name:'Sugar Gourd',   art:'🍡', text:'Potions are 50% stronger.' },
  { id:'wind-chime',   name:'Wind Chime',    art:'🎐', text:'Every 3rd card you play each turn grants 4 Block.' },
  { id:'phoenix-feather',name:'Phoenix Feather',art:'🪶', text:'The first time you would die, revive at 30% HP instead.' },
  { id:'dragon-pearl', name:'Dragon Pearl',  art:'🔮', text:'Elites and bosses drop an extra relic choice of gold (+60).' },
  { id:'silk-umbrella',name:'Silk Umbrella', art:'☂️', text:'Weak and Vulnerable applied to you last 1 fewer turn.' },
  { id:'star-compass', name:'Star Compass',  art:'🧭', text:'See one extra node choice: map rows have +1 node.' },
];
const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

const POTIONS = [
  { id:'fire',    name:'Fire Potion',    art:'🧨', text:'Deal 12 damage to an enemy.' },
  { id:'block',   name:'Stone Potion',   art:'🛡️', text:'Gain 12 Block.' },
  { id:'energy',  name:'Spark Potion',   art:'⚡', text:'Gain 2 Energy.' },
  { id:'heal',    name:'Moon Potion',    art:'🌙', text:'Heal 12 HP.' },
  { id:'strength',name:'Tiger Potion',   art:'🐯', text:'Gain 2 Strength this combat.' },
  { id:'draw',    name:'Wind Potion',    art:'🌪️', text:'Draw 3 cards.' },
];
const POTION_BY_ID = Object.fromEntries(POTIONS.map(p => [p.id, p]));

/* Enemy patterns: list of intents cycled in order.
   intent: {k:'attack',dmg,hits} {k:'defend',block} {k:'buff',str} {k:'debuff',weak|vuln}
           {k:'poison',n} {k:'summon',id} {k:'heal',n} {k:'charge'} (telegraphs a big hit next) */
const ENEMIES = {
  // Act 1 — Paper Lane
  'moth':       { name:'Lantern Moth',   art:'🦋', hp:[20,26],  pattern:[{k:'attack',dmg:6},{k:'attack',dmg:5,hits:2},{k:'defend',block:6}] },
  'frog':       { name:'Pond Frog',      art:'🐸', hp:[26,32],  pattern:[{k:'attack',dmg:7},{k:'debuff',weak:1},{k:'attack',dmg:9}] },
  'rat':        { name:'Market Rat',     art:'🐀', hp:[17,22],  pattern:[{k:'attack',dmg:4,hits:2},{k:'attack',dmg:8},{k:'buff',str:1}] },
  'crab':       { name:'River Crab',     art:'🦀', hp:[31,37],  pattern:[{k:'defend',block:10},{k:'attack',dmg:10},{k:'attack',dmg:7}] },
  'kite-thief': { name:'Kite Thief',     art:'🪁', hp:[24,29],  pattern:[{k:'attack',dmg:8},{k:'debuff',vuln:1},{k:'attack',dmg:6,hits:2}] },
  // Act 2 — Festival Heights
  'lion-dancer':{ name:'Lion Dancer',    art:'🦁', hp:[44,53],  pattern:[{k:'attack',dmg:9,hits:2},{k:'buff',str:2},{k:'attack',dmg:14}] },
  'drum-spirit':{ name:'Drum Spirit',    art:'🥁', hp:[39,48],  pattern:[{k:'debuff',weak:2},{k:'attack',dmg:12},{k:'defend',block:12}] },
  'fox':        { name:'Nine-Tail Fox',  art:'🦊', hp:[41,49],  pattern:[{k:'attack',dmg:7,hits:3},{k:'poison',n:3},{k:'attack',dmg:13}] },
  'turtle':     { name:'Old Turtle',     art:'🐢', hp:[60,71],  pattern:[{k:'defend',block:16},{k:'attack',dmg:11},{k:'heal',n:8}] },
  'firework-imp':{name:'Firework Imp',   art:'👺', hp:[34,41],  pattern:[{k:'charge'},{k:'attack',dmg:20},{k:'attack',dmg:8}] },
  // Act 3 — The Dark Above
  'shadow-crane':{name:'Shadow Crane',   art:'🪶', hp:[56,66],  pattern:[{k:'attack',dmg:11,hits:2},{k:'debuff',vuln:2},{k:'attack',dmg:18}] },
  'moon-eater': { name:'Moon Eater',     art:'🌑', hp:[68,81],  pattern:[{k:'attack',dmg:16},{k:'buff',str:2},{k:'attack',dmg:9,hits:3}] },
  'storm-dragon':{name:'Storm Dragon',   art:'🐉', hp:[73,85], pattern:[{k:'charge'},{k:'attack',dmg:26},{k:'debuff',weak:2},{k:'attack',dmg:14}] },
  // Elites
  'elite-boar': { name:'Lantern Boar',   art:'🐗', hp:[56,65],  elite:1, pattern:[{k:'attack',dmg:12},{k:'buff',str:2},{k:'attack',dmg:8,hits:2}] },
  'elite-oni':  { name:'Festival Oni',   art:'👹', hp:[81,94], elite:1, pattern:[{k:'attack',dmg:15},{k:'debuff',weak:2},{k:'charge'},{k:'attack',dmg:24}] },
  'elite-serpent':{name:'River Serpent',art:'🐍', hp:[89,102],elite:1, pattern:[{k:'poison',n:4},{k:'attack',dmg:13,hits:2},{k:'defend',block:14}] },
  // Bosses
  'boss-lantern-king': { name:'The Lantern King', art:'👑', hp:[73,73], boss:1, pattern:[{k:'attack',dmg:10,hits:2},{k:'summon',id:'moth'},{k:'buff',str:2},{k:'attack',dmg:16}] },
  'boss-festival-queen':{name:'Festival Queen',   art:'👸', hp:[126,126], boss:1, pattern:[{k:'debuff',weak:2},{k:'attack',dmg:11,hits:3},{k:'heal',n:14},{k:'charge'},{k:'attack',dmg:28}] },
  'boss-night-itself': { name:'The Night Itself', art:'🌌', hp:[177,177], boss:1, final:1, pattern:[{k:'attack',dmg:16,hits:2},{k:'debuff',vuln:2},{k:'buff',str:3},{k:'charge'},{k:'attack',dmg:34},{k:'summon',id:'shadow-crane'}] },
};
const ACTS = [
  { name:'Act I · Paper Lane',      pool:['moth','frog','rat','crab','kite-thief'], elite:'elite-boar',    boss:'boss-lantern-king',   sky:'🏮' },
  { name:'Act II · Festival Heights',pool:['lion-dancer','drum-spirit','fox','turtle','firework-imp'], elite:'elite-oni', boss:'boss-festival-queen', sky:'🎆' },
  { name:'Act III · The Dark Above', pool:['shadow-crane','moon-eater','storm-dragon','fox','lion-dancer'], elite:'elite-serpent', boss:'boss-night-itself', sky:'🌙' },
];

const KEEPERS = [
  { id:'mei', name:'Mei the Kindler', role:'Balanced · fire & block', art:'🧑‍🎨', hp:82, gold:60,
    blurb:'The festival’s youngest keeper. Her lanterns burn steady and bright — a forgiving first climb.',
    deck:['strike','strike','strike','strike','guard','guard','guard','guard','ember-toss','festival-drum'],
    relic:'ember-heart', potion:'fire' },
  { id:'bo', name:'Bo the Inkhand', role:'Combo · draw & poison', art:'🧑‍🏫', hp:74, gold:75,
    blurb:'A calligrapher who fights with brushes and toxin darts. Fragile, but the cards never stop coming.',
    deck:['strike','strike','strike','guard','guard','guard','toxin-dart','toxin-dart','deep-breath','paper-cut'],
    relic:'paper-crane', potion:'draw' },
  { id:'zhu', name:'Zhu the Bellkeeper', role:'Sturdy · thorns & strength', art:'🧑‍🚒', hp:94, gold:45,
    blurb:'She rings the great bell and lets the dark break itself against her. Slow, immovable, inevitable.',
    deck:['strike','strike','strike','strike','guard','guard','guard','guard','guard','iron-fan'],
    relic:'iron-bell', potion:'block' },
];

const EVENTS = [
  { id:'well', art:'⛲', title:'The Wishing Well', story:'A stone well glitters with a hundred drowned coins. The water is very still, and very dark, and something at the bottom is holding its breath.',
    choices:[
      { label:'Toss in 30 gold and wish', hint:'Lose 30 gold · gain a random relic', fx:{gold:-30,relic:1} },
      { label:'Reach in and grab', hint:'Lose 6 HP · gain 55 gold', fx:{hp:-6,gold:55} },
      { label:'Walk away', hint:'Nothing happens', fx:{} },
    ] },
  { id:'shrine', art:'⛩️', title:'Shrine of Small Fires', story:'A roadside shrine keeps one candle for every keeper who never came down. The oldest flame leans toward you, curious.',
    choices:[
      { label:'Pray for strength', hint:'Upgrade a random card', fx:{upgradeRandom:1} },
      { label:'Rest in the warm light', hint:'Heal 16 HP', fx:{hp:16} },
      { label:'Take the candle', hint:'Gain a Fire Potion · lose 4 HP', fx:{potion:'fire',hp:-4} },
    ] },
  { id:'merchant', art:'🧙', title:'The Mask Merchant', story:'“A mask for the dark, keeper? Only a little of your light. You won’t even miss it.” Every mask on his cart is smiling with your face.',
    choices:[
      { label:'Buy the smiling mask', hint:'Lose 8 Max HP · gain 2 random cards', fx:{maxhp:-8,cards:2} },
      { label:'Sell him a memory', hint:'Remove a random card · gain 60 gold', fx:{removeRandom:1,gold:60} },
      { label:'Refuse politely', hint:'Gain 10 gold for your manners', fx:{gold:10} },
    ] },
  { id:'bridge', art:'🌉', title:'The Paper Bridge', story:'The bridge is folded from a single sheet, and it sighs under your weight. Halfway across, a crane made of old love letters blocks the way, weeping ink.',
    choices:[
      { label:'Comfort the crane', hint:'Heal 10 HP · gain a random card', fx:{hp:10,cards:1} },
      { label:'Push past quickly', hint:'Lose 7 HP · gain 40 gold', fx:{hp:-7,gold:40} },
      { label:'Read a letter aloud', hint:'Upgrade a random card · lose 3 HP', fx:{upgradeRandom:1,hp:-3} },
    ] },
  { id:'feast', art:'🍜', title:'Midnight Noodle Stall', story:'Steam, star anise, and a cook with no shadow. “First bowl is free, keeper. The second one costs whatever you’re carrying in your heart.”',
    choices:[
      { label:'Eat the free bowl', hint:'Heal 12 HP', fx:{hp:12} },
      { label:'Order the second bowl', hint:'Lose 40 gold · +6 Max HP and heal 6', fx:{gold:-40,maxhp:6,hp:6} },
      { label:'Ask about the dark above', hint:'Gain a random potion', fx:{potion:'random'} },
    ] },
  { id:'statue', art:'🗿', title:'The Sleeping Statue', story:'A stone keeper the size of a house, asleep for a century, one hand open. In the palm: a lantern that has never been lit. It is warm.',
    choices:[
      { label:'Light the lantern', hint:'Gain a random relic · lose 8 HP', fx:{relic:1,hp:-8} },
      { label:'Leave an offering of gold', hint:'Lose 25 gold · heal 20 HP', fx:{gold:-25,hp:20} },
      { label:'Climb up and look around', hint:'Gain 35 gold', fx:{gold:35} },
    ] },
  { id:'gamblers', art:'🎲', title:'Gamblers of the Heights', story:'Three foxes are playing dice for memories. “One throw, keeper. Win, and the pot is yours. Lose…” They all grin. “Well. You’ll remember.”',
    choices:[
      { label:'Bet 50 gold on the throw', hint:'50% win 120 gold · 50% lose your 50', fx:{gamble:50} },
      { label:'Bet a card from your deck', hint:'50% upgrade 2 cards · 50% lose a random card', fx:{gambleCard:1} },
      { label:'Keep your memories', hint:'Nothing happens', fx:{} },
    ] },
  { id:'garden', art:'🌸', title:'The Hanging Garden', story:'Cherry trees grow upside-down from the festival scaffolding, raining petals upward into the dark. Your lantern flares, approving.',
    choices:[
      { label:'Gather fallen petals', hint:'Gain 2 random potions', fx:{potion:'random',potion2:'random'} },
      { label:'Meditate under the trees', hint:'Remove a random card from your deck', fx:{removeRandom:1} },
      { label:'Shake a tree', hint:'Gain 45 gold · lose 5 HP', fx:{gold:45,hp:-5} },
    ] },
];
