'use strict';
/* LANTERNFALL data: 78 cards, 32 relics, 12 potions, 28 enemies, 14 events,
   4 keepers, 6 lantern oaths (run modifiers) and 12 achievements.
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
  Combo: 'Combo cards grow stronger for every other card you played this turn.',
  Oath: 'Lantern Oaths are optional run modifiers: harder climbs, richer rewards, more score.',
  Forecast: 'The forecast totals every telegraphed enemy attack against your current Block.',
  Synergy: 'Your build tag is read from your deck: Burn, Poison, Block, Combo, Thorns or Gold.',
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
  // ---- v2 expansion: combo / burst / ward archetypes ----
  // commons (+14)
  { id:'spark-step',    name:'Spark Step',      cost:0, type:'attack', rarity:'common',   art:'⚡', text:'Deal {dmg} damage. Combo: +{combo} damage per card played this turn.', fx:{dmg:2,combo:1}, up:{dmg:4} },
  { id:'paper-shuriken',name:'Paper Shuriken',  cost:0, type:'attack', rarity:'common',   art:'⭐', text:'Deal {dmg} damage {hits} times to a random enemy.', fx:{dmg:2,hits:2,special:'random'}, up:{hits:3} },
  { id:'wax-seal',      name:'Wax Seal',        cost:1, type:'skill',  rarity:'common',   art:'🔴', text:'Gain {block} Block. Apply {weak} Weak to an enemy.', fx:{block:6,weak:1}, up:{block:9} },
  { id:'bamboo-spear',  name:'Bamboo Spear',    cost:1, type:'attack', rarity:'common',   art:'🎋', text:'Deal {dmg} damage. If you have Block, deal {ifBlock} more.', fx:{dmg:6,ifBlock:4}, up:{dmg:8,ifBlock:6} },
  { id:'ash-palm',      name:'Ash Palm',        cost:1, type:'attack', rarity:'common',   art:'✋', text:'Deal {dmg} damage, plus {perBurn} per Burn on the enemy.', fx:{dmg:4,perBurn:2}, up:{dmg:6,perBurn:3} },
  { id:'venom-needle',  name:'Venom Needle',    cost:0, type:'skill',  rarity:'common',   art:'🪡', text:'Apply {poison} Poison. Draw {draw} card. Exhaust.', fx:{poison:3,draw:1,exhaust:1}, up:{poison:5} },
  { id:'lantern-ward',  name:'Lantern Ward',    cost:1, type:'skill',  rarity:'common',   art:'🛡️', text:'Gain {block} Block. Gain {thorns} Thorns.', fx:{block:6,thorns:1}, up:{block:9,thorns:2} },
  { id:'festival-step', name:'Festival Step',   cost:1, type:'skill',  rarity:'common',   art:'💃', text:'Draw {draw} cards. Combo: gain {block} Block per card played this turn.', fx:{draw:1,block:0,comboBlock:2}, up:{draw:2} },
  { id:'cinder-kick',   name:'Cinder Kick',     cost:1, type:'attack', rarity:'common',   art:'🦶', text:'Deal {dmg} damage. Apply {burn} Burn.', fx:{dmg:6,burn:1}, up:{dmg:9} },
  { id:'red-envelope',  name:'Red Envelope',    cost:1, type:'skill',  rarity:'common',   art:'🧧', text:'Gain {gold} gold. Gain {block} Block.', fx:{gold:12,block:4}, up:{gold:20,block:6} },
  { id:'moon-tea',      name:'Moon Tea',        cost:1, type:'skill',  rarity:'common',   art:'🍵', text:'Heal {heal} HP. Draw {draw} card. Exhaust.', fx:{heal:5,draw:1,exhaust:1}, up:{heal:9} },
  { id:'kite-string',   name:'Kite String',     cost:1, type:'attack', rarity:'common',   art:'🪁', text:'Deal {dmg} damage. Apply {vuln} Vulnerable and {weak} Weak.', fx:{dmg:4,vuln:1,weak:1}, up:{dmg:6,vuln:2} },
  { id:'drumbeat',      name:'Drumbeat',        cost:0, type:'skill',  rarity:'common',   art:'🥁', text:'Gain {energy} Energy if you played 2+ cards this turn. Exhaust.', fx:{special:'drumbeat',energy:1,exhaust:1}, up:{draw:1} },
  { id:'paper-shield-wall',name:'Paper Shield Wall',cost:2,type:'skill', rarity:'common',   art:'🧱', text:'Gain {block} Block.', fx:{block:13}, up:{block:18} },
  // uncommons (+13)
  { id:'combo-flourish',name:'Combo Flourish',  cost:1, type:'attack', rarity:'uncommon', art:'🎭', text:'Deal {dmg} damage. Combo: +{combo} per card played.', fx:{dmg:5,combo:3}, up:{dmg:7,combo:4} },
  { id:'poison-burst',  name:'Poison Burst',    cost:1, type:'attack', rarity:'uncommon', art:'☠️', text:'Deal {dmg} damage, plus {perPoison} per Poison on the enemy.', fx:{dmg:3,perPoison:3}, up:{dmg:5,perPoison:4} },
  { id:'burning-offering',name:'Burning Offering',cost:1,type:'attack', rarity:'uncommon', art:'🔥', text:'Deal {dmg} damage to ALL, plus {perBurn} per Burn on each enemy.', fx:{dmg:4,all:1,perBurn:2}, up:{dmg:6,perBurn:3} },
  { id:'ward-counter',  name:'Ward Counter',    cost:1, type:'attack', rarity:'uncommon', art:'🪞', text:'Deal damage equal to your Block. Gain {block} Block.', fx:{special:'blockstrike',block:5}, up:{block:8} },
  { id:'thorn-garden',  name:'Thorn Garden',    cost:1, type:'power',  rarity:'uncommon', art:'🌹', text:'Gain {thorns} Thorns at the start of each of your turns.', fx:{special:'thornform',thorns:2}, up:{thorns:3} },
  { id:'venom-incense', name:'Venom Incense',   cost:1, type:'power',  rarity:'uncommon', art:'🕯️', text:'At the end of your turn, apply {poison} Poison to ALL enemies.', fx:{special:'poisonaura',poison:2}, up:{poison:3} },
  { id:'keeper-oath',   name:'Keeper’s Oath',   cost:1, type:'power',  rarity:'uncommon', art:'📿', text:'Gain {regen} Regen and {ritual} Ritual.', fx:{regen:2,ritual:1}, up:{regen:4} },
  { id:'sky-dancer',    name:'Sky Dancer',      cost:2, type:'attack', rarity:'uncommon', art:'🩰', text:'Deal {dmg} damage {hits} times. Draw {draw} card.', fx:{dmg:4,hits:3,draw:1}, up:{dmg:5} },
  { id:'golden-abacus', name:'Golden Abacus',   cost:1, type:'skill',  rarity:'uncommon', art:'🧮', text:'Gain {gold} gold for every enemy. Draw {draw} card.', fx:{special:'abacus',gold:7,draw:1}, up:{gold:11} },
  { id:'second-lantern',name:'Second Lantern',  cost:2, type:'skill',  rarity:'uncommon', art:'🏮', text:'Gain {energy} Energy next turn and draw {draw} cards. Exhaust.', fx:{special:'nextenergy',energy:1,draw:2,exhaust:1}, up:{draw:3} },
  { id:'iron-umbrella', name:'Iron Umbrella',   cost:1, type:'skill',  rarity:'uncommon', art:'☂️', text:'Gain {block} Block. Your Block is retained next turn.', fx:{block:7,special:'retainblock'}, up:{block:11} },
  { id:'foxfire',       name:'Foxfire',         cost:1, type:'attack', rarity:'uncommon', art:'🦊', text:'Deal {dmg} damage. Apply {burn} Burn and {poison} Poison.', fx:{dmg:6,burn:2,poison:2}, up:{dmg:8,burn:3,poison:3} },
  { id:'bell-toll',     name:'Bell Toll',       cost:2, type:'skill',  rarity:'uncommon', art:'🔔', text:'Apply {weak} Weak and {vuln} Vulnerable to ALL enemies. Gain {block} Block.', fx:{weak:1,vuln:1,all:1,block:6}, up:{weak:2,vuln:2,block:9} },
  // rares (+9)
  { id:'lantern-supernova',name:'Lantern Supernova',cost:3,type:'attack',rarity:'rare',    art:'💥', text:'Deal {dmg} to ALL. Apply {burn} Burn, {vuln} Vulnerable to ALL.', fx:{dmg:14,all:1,burn:3,vuln:1}, up:{dmg:19,burn:4} },
  { id:'thousand-cuts', name:'Thousand Cuts',   cost:2, type:'attack', rarity:'rare',     art:'✂️', text:'Deal {dmg} damage {hits} times. Combo: +{combo} per hit, per card played.', fx:{dmg:3,hits:4,combo:1}, up:{hits:5} },
  { id:'night-market',  name:'Night Market',    cost:1, type:'power',  rarity:'rare',     art:'🌃', text:'Gain {gold} gold and draw {draw} card at the start of each turn.', fx:{special:'marketform',gold:6,draw:1}, up:{gold:10} },
  { id:'ancestor-blessing',name:'Ancestor Blessing',cost:2,type:'power',rarity:'rare',    art:'🙏', text:'Gain {str} Strength, {regen} Regen and {thorns} Thorns.', fx:{str:2,regen:3,thorns:2}, up:{str:3,regen:5} },
  { id:'moonfall',      name:'Moonfall',        cost:3, type:'attack', rarity:'rare',     art:'🌕', text:'Deal {dmg} damage. Double damage if the enemy is below half HP. Draw {draw} cards.', fx:{dmg:16,special:'execute',draw:2}, up:{dmg:22} },
  { id:'paper-army',    name:'Paper Army',      cost:2, type:'skill',  rarity:'rare',     art:'🎎', text:'Gain {block} Block. Deal {dmg} damage to ALL enemies for each 10 Block you have.', fx:{block:12,dmg:6,all:1,special:'army'}, up:{block:16,dmg:8} },
  { id:'eternal-festival',name:'Eternal Festival',cost:3,type:'power',  rarity:'rare',     art:'🎪', text:'At the end of your turn, apply {burn} Burn and {poison} Poison to ALL enemies.', fx:{special:'festivalaura',burn:1,poison:1}, up:{burn:2,poison:2} },
  { id:'dragon-pearl-strike',name:'Dragon Pearl Strike',cost:2,type:'attack',rarity:'rare',art:'🐲',text:'Deal {dmg} damage, plus {perPoison} per Poison and {perBurn} per Burn on the enemy.', fx:{dmg:8,perPoison:2,perBurn:2}, up:{dmg:12} },
  { id:'relight-the-night',name:'Relight the Night',cost:2,type:'skill',rarity:'rare',    art:'🌅', text:'Heal {heal} HP. Gain {energy} Energy. Draw {draw} cards. Exhaust.', fx:{heal:10,energy:1,draw:2,exhaust:1}, up:{heal:16,draw:3} },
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
  { id:'glass-lantern',name:'Glass Lantern', art:'🔍', text:'Your first attack each combat deals 8 extra damage.' },
  { id:'iron-sandals', name:'Iron Sandals',  art:'🩴', text:'Start each combat with 5 Block and 2 Thorns.' },
  { id:'merchant-ledger',name:'Merchant Ledger',art:'📒',text:'Shop prices are a further 15% lower. Gain 40 gold now.' },
  { id:'wide-belt',    name:'Wide Potion Belt',art:'🎒',text:'Gain an extra potion slot (and a random potion).' },
  { id:'ancestor-tablet',name:'Ancestor Tablet',art:'🪦',text:'+8 Max HP. Upgrade a random card now.' },
  { id:'ember-fox',    name:'Ember Fox',     art:'🦊', text:'Enemies start each combat with 2 Burn.' },
  { id:'venom-vial',   name:'Venom Vial',    art:'🧪', text:'Enemies start each combat with 3 Poison.' },
  { id:'paper-crown',  name:'Paper Crown',   art:'👑', text:'Draw 1 extra card every turn.' },
  { id:'festival-mask',name:'Festival Mask', art:'🎭', text:'The 5th card you play each turn costs 0 Energy refunded.' },
  { id:'moon-mirror',  name:'Moon Mirror',   art:'🪞', text:'Retain up to 10 Block between turns.' },
  { id:'golden-kite',  name:'Golden Kite',   art:'🪁', text:'Gain 15 gold whenever you defeat an elite or boss.' },
  { id:'healing-bell', name:'Healing Bell',  art:'🔔', text:'Heal 8 HP after elite and boss fights.' },
  { id:'storm-drum',   name:'Storm Drum',    art:'🪘', text:'Gain 1 Energy whenever an enemy dies.' },
  { id:'keeper-seal',  name:'Keeper’s Seal', art:'🔖', text:'Card rewards always include a rare card choice.' },
];
const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

const POTIONS = [
  { id:'fire',    name:'Fire Potion',    art:'🧨', text:'Deal 12 damage to an enemy.' },
  { id:'block',   name:'Stone Potion',   art:'🛡️', text:'Gain 12 Block.' },
  { id:'energy',  name:'Spark Potion',   art:'⚡', text:'Gain 2 Energy.' },
  { id:'heal',    name:'Moon Potion',    art:'🌙', text:'Heal 12 HP.' },
  { id:'strength',name:'Tiger Potion',   art:'🐯', text:'Gain 2 Strength this combat.' },
  { id:'draw',    name:'Wind Potion',    art:'🌪️', text:'Draw 3 cards.' },
  { id:'venom',   name:'Venom Potion',   art:'☠️', text:'Apply 6 Poison to ALL enemies.' },
  { id:'weak',    name:'Smoke Potion',   art:'💨', text:'Apply 2 Weak to ALL enemies.' },
  { id:'vuln',    name:'Lantern Oil',    art:'🪔', text:'Apply 2 Vulnerable to ALL enemies.' },
  { id:'thorns',  name:'Thorn Potion',   art:'🌵', text:'Gain 5 Thorns this combat.' },
  { id:'regen',   name:'Spring Potion',  art:'🌸', text:'Gain 5 Regen.' },
  { id:'combo',   name:'Festival Wine',  art:'🍶', text:'Gain 1 Energy and draw 2 cards.' },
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
  // v2 additions — one new foe per act, three new elites, three lieutenants
  'paper-golem':{ name:'Paper Golem',    art:'🗿', hp:[38,45],  pattern:[{k:'defend',block:12},{k:'attack',dmg:11},{k:'attack',dmg:7,hits:2}] },
  'mask-dancer':{ name:'Mask Dancer',    art:'🎭', hp:[46,55],  pattern:[{k:'debuff',vuln:1},{k:'attack',dmg:8,hits:2},{k:'buff',str:1}] },
  'void-moth':  { name:'Void Moth',      art:'🦇', hp:[52,62],  pattern:[{k:'poison',n:3},{k:'attack',dmg:12},{k:'attack',dmg:7,hits:3}] },
  'elite-tiger':{ name:'Paper Tiger',    art:'🐯', hp:[68,78],  elite:1, pattern:[{k:'attack',dmg:9,hits:3},{k:'charge'},{k:'attack',dmg:22}] },
  'elite-puppet':{name:'Puppet Master',  art:'🎎', hp:[84,96],  elite:1, pattern:[{k:'summon',id:'moth'},{k:'debuff',weak:2},{k:'attack',dmg:16}] },
  'elite-moon-witch':{name:'Moon Witch',art:'🧙', hp:[92,105], elite:1, pattern:[{k:'poison',n:5},{k:'attack',dmg:13,hits:2},{k:'heal',n:12}] },
  'lantern-wraith':{name:'Lantern Wraith',art:'👻',hp:[48,57],  pattern:[{k:'attack',dmg:13},{k:'debuff',weak:1},{k:'attack',dmg:6,hits:3}] },
  'ink-serpent':{ name:'Ink Serpent',    art:'🐍', hp:[58,69],  pattern:[{k:'poison',n:4},{k:'attack',dmg:14},{k:'defend',block:10}] },
  'star-eater': { name:'Star Eater',     art:'🌠', hp:[76,88],  pattern:[{k:'charge'},{k:'attack',dmg:24},{k:'buff',str:2},{k:'attack',dmg:12,hits:2}] },
};
const ACTS = [
  { name:'Act I · Paper Lane',      pool:['moth','frog','rat','crab','kite-thief','paper-golem'], elites:['elite-boar','elite-tiger'], boss:'boss-lantern-king',   sky:'🏮', blurb:'Rooftops, market stalls and the first stolen lights.' },
  { name:'Act II · Festival Heights',pool:['lion-dancer','drum-spirit','fox','turtle','firework-imp','mask-dancer','lantern-wraith'], elites:['elite-oni','elite-puppet'], boss:'boss-festival-queen', sky:'🎆', blurb:'Drums, masks and a queen who collects bright things.' },
  { name:'Act III · The Dark Above', pool:['shadow-crane','moon-eater','storm-dragon','void-moth','ink-serpent','star-eater'], elites:['elite-serpent','elite-moon-witch'], boss:'boss-night-itself', sky:'🌙', blurb:'Above the last roof, the dark has a face.' },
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
  { id:'lin', name:'Lin the Dancer', role:'Combo · tempo & gold', art:'💃', hp:78, gold:90,
    blurb:'She fights to festival drums no one else can hear. Every card is a step; the fifth step breaks bones.',
    deck:['strike','strike','guard','guard','spark-step','paper-cut','festival-step','twin-sparks','wish-coin','red-envelope'],
    relic:'festival-mask', potion:'combo' },
];

const OATHS = [
  { id:'glass',   art:'🪟', name:'Glass Lantern', text:'−10 Max HP · +25% score · elites drop +30 gold' },
  { id:'greed',   art:'🪙', name:'Oath of Greed', text:'Shops cost 20% more · battle gold +50%' },
  { id:'embers',  art:'🔥', name:'Oath of Embers', text:'Enemies start with +1 Strength · card rewards are rarer' },
  { id:'silence', art:'🤫', name:'Oath of Silence', text:'No potions drop · +20% score' },
  { id:'haste',   art:'⏱️', name:'Oath of Haste', text:'The dark presses in from turn 7 · +15% score' },
  { id:'plenty',  art:'🎁', name:'Oath of Plenty', text:'Start with a random relic · enemies have +10% HP' },
];
const OATH_BY_ID = Object.fromEntries(OATHS.map(o => [o.id, o]));

const ACHIEVEMENTS = [
  { id:'first-climb', art:'🏮', name:'First Climb', text:'Begin a run' },
  { id:'floor-10', art:'🎆', name:'Festival Heights', text:'Reach floor 10' },
  { id:'floor-15', art:'🌙', name:'The Dark Above', text:'Reach floor 15' },
  { id:'relit', art:'🌅', name:'Relight the Night', text:'Defeat The Night Itself' },
  { id:'elite-hunter', art:'👹', name:'Elite Hunter', text:'Slay 3 elites in one run' },
  { id:'collector', art:'🎒', name:'Collector', text:'Hold 8 relics at once' },
  { id:'big-deck', art:'🃏', name:'Paper Library', text:'Build a 25-card deck' },
  { id:'lean-deck', art:'✂️', name:'Lean & Bright', text:'Win with a deck of 12 or fewer' },
  { id:'rich', art:'🪙', name:'Night Market Rich', text:'Hold 300 gold at once' },
  { id:'oathbound', art:'📿', name:'Oathbound', text:'Win with an oath sworn' },
  { id:'combo-5', art:'🎭', name:'Fifth Step', text:'Play 5 cards in one turn' },
  { id:'untouched', art:'🛡️', name:'Untouched', text:'Win a fight at full HP' },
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
  { id:'calligrapher', art:'🖌️', title:'The Calligrapher’s Roof', story:'An old woman paints one character per night across the tiles. Tonight’s character is your name, written very carefully, with one stroke missing.',
    choices:[
      { label:'Complete the stroke', hint:'Upgrade 2 random cards · lose 5 HP', fx:{upgradeRandom:1,hp:-5,cards:1} },
      { label:'Ask what it means', hint:'Gain a random card and a potion', fx:{cards:1,potion:'random'} },
      { label:'Bow and leave it unfinished', hint:'Heal 14 HP', fx:{hp:14} },
    ] },
  { id:'kite-festival', art:'🪁', title:'A Thousand Kites', story:'Every kite in the city has escaped at once. Their strings braid into a rope that climbs past the rooftops, humming like a plucked instrument.',
    choices:[
      { label:'Climb the braid a little way', hint:'Gain 70 gold · lose 9 HP', fx:{gold:70,hp:-9} },
      { label:'Cut one kite free', hint:'Gain a random relic', fx:{relic:1} },
      { label:'Tie your lantern to the string', hint:'+6 Max HP · heal 6', fx:{maxhp:6,hp:6} },
    ] },
  { id:'tea-house', art:'🍵', title:'The Teahouse at the Edge', story:'The last teahouse before the dark serves exactly one blend: yesterday, steeped. The keeper pours without asking. “You look like a second-cup person.”',
    choices:[
      { label:'Drink the first cup', hint:'Heal 18 HP', fx:{hp:18} },
      { label:'Drink the second cup', hint:'Lose 35 gold · gain 2 random cards', fx:{gold:-35,cards:2} },
      { label:'Buy the whole pot', hint:'Lose 60 gold · gain a random relic', fx:{gold:-60,relic:1} },
    ] },
  { id:'paper-moon', art:'🌕', title:'The Paper Moon', story:'Stagehands are hoisting a paper moon for the festival play. It is brighter than the real one and, up close, covered in tiny handwritten wishes.',
    choices:[
      { label:'Add your wish', hint:'Gain a random potion · heal 8 HP', fx:{potion:'random',hp:8} },
      { label:'Read every wish', hint:'Remove a random card · upgrade a random card', fx:{removeRandom:1,upgradeRandom:1} },
      { label:'Help hoist it higher', hint:'Gain 50 gold', fx:{gold:50} },
    ] },
  { id:'drum-tower', art:'🪘', title:'The Drum Tower', story:'The great drum beats itself on festival nights. Each beat shakes a year of dust from the rafters — and, keepers swear, a little strength into whoever listens.',
    choices:[
      { label:'Beat the drum yourself', hint:'Lose 6 HP · gain a random card', fx:{hp:-6,cards:1} },
      { label:'Listen with your whole body', hint:'Heal 12 HP · gain 25 gold', fx:{hp:12,gold:25} },
      { label:'Carve your name in the frame', hint:'Upgrade a random card', fx:{upgradeRandom:1} },
    ] },
  { id:'lost-child', art:'🧒', title:'The Lost Lantern Child', story:'A small child carrying a lantern bigger than herself is lost three roofs from home. The dark is very interested in that lantern.',
    choices:[
      { label:'Walk her home', hint:'Lose 5 HP · gain a random relic', fx:{hp:-5,relic:1} },
      { label:'Give her 30 gold for a guide', hint:'Lose 30 gold · heal 16 HP', fx:{gold:-30,hp:16} },
      { label:'Point the way and hurry on', hint:'Gain 20 gold', fx:{gold:20} },
    ] },
];
