'use strict';
/* ============================================================
   ECLIPSE OF AETHEL — The Twofold Curse
   data.js : world definitions, enemies, quests, skills, shop
   ============================================================ */

const ITEM_NAMES = {
  key: 'Ruin Key',
  locket: 'Silver Locket',
  courage: 'Relic of Courage',
  wisdom: 'Relic of Wisdom',
  mercy: 'Relic of Mercy',
  charm: 'Lucky Charm',
  whetstone: 'Sun Whetstone',
  talisman: 'Moon Talisman',
  crystal: 'Mana Crystal'
};

const QUEST_DEFS = {
  curse: {
    name: 'The Twofold Curse',
    giver: 'Elder Rowan',
    desc: 'Shift between Sol and Luna with Q to prove you command both halves of your soul.',
    reward: '1 SP'
  },
  slimes: {
    name: 'Clear the Road',
    giver: 'Mira',
    desc: 'Defeat 5 meadow slimes east of Emberfall Village to reopen trade.',
    reward: '60 shards, Ruin Key, 20% shop discount, 1 SP'
  },
  locket: {
    name: 'The Lost Locket',
    giver: 'Finn',
    desc: 'Slip through the narrow well cleft east of the village as Luna and return Elen’s silver locket.',
    reward: '50 shards, 1 SP'
  },
  beacon: {
    name: 'The Beacon',
    giver: 'Sister Ivy',
    desc: 'Use Luna’s spirit magic (K) to ignite all 3 mountain braziers around Frostspine Lake and awaken Wisdom.',
    reward: 'Relic of Wisdom, 40 shards, 1 SP'
  },
  truth: {
    name: 'The Spirit’s Truth',
    giver: 'Elen’s Spirit',
    desc: 'Commune with Elen’s spirit in Whisperwood Grove as Luna to learn the true origin of the Eclipse Stone.',
    reward: 'Mercy Ending clue, 1 SP'
  },
  ballad: {
    name: 'The Ballad of Ash',
    giver: 'Elder Rowan',
    desc: 'Unseal Castle Gate (2 Relics). Blade: always open. Seal: all 3 Relics (spare Kaelen). Mercy: Spirit’s Truth + Twin Harmony.',
    reward: 'The fate of Aethel'
  }
};

const SKILL_DEFS = [
  // Sol branch
  { id: 'powerStrike', branch: 'sol', row: 0, name: 'Power Strike', cost: 1, req: null, desc: '+1 Sol damage and shatters Reinforced walls (R).' },
  { id: 'whirlwind', branch: 'sol', row: 1, name: 'Whirlwind', cost: 1, req: 'powerStrike', desc: 'Sol sword sweeps a full 360° circle.' },
  { id: 'stoneSkin', branch: 'sol', row: 2, name: 'Stone Skin', cost: 1, req: 'powerStrike', desc: 'Reduces damage taken by Sol and resists knockback.' },
  { id: 'earthshaker', branch: 'sol', row: 3, name: 'Earthshaker', cost: 2, req: 'whirlwind', desc: 'Sol strikes send a shockwave that stuns nearby foes.' },
  // Luna branch
  { id: 'manaFlow', branch: 'luna', row: 0, name: 'Mana Flow', cost: 1, req: null, desc: '+60% MP regen and bolts cost less mana.' },
  { id: 'arcaneBolt', branch: 'luna', row: 1, name: 'Arcane Bolt+', cost: 1, req: 'manaFlow', desc: 'Stronger, piercing spirit bolts that cut through foes.' },
  { id: 'phaseDash', branch: 'luna', row: 2, name: 'Phase Dash', cost: 1, req: 'manaFlow', desc: 'Longer, invulnerable dash with shorter cooldown.' },
  { id: 'spiritSight', branch: 'luna', row: 3, name: 'Spirit Sight', cost: 2, req: 'arcaneBolt', desc: 'Wider awareness aura that exposes and weakens wraiths.' },
  // Concord (Shared) branch
  { id: 'vitality', branch: 'concord', row: 0, name: 'Vitality', cost: 1, req: null, desc: '+2 max hearts immediately and restores 2 hearts.' },
  { id: 'quickShift', branch: 'concord', row: 1, name: 'Swift Shift', cost: 1, req: 'vitality', desc: 'Faster shifting with a brief protective ward after Q.' },
  { id: 'twinHarmony', branch: 'concord', row: 2, name: 'Twin Harmony', cost: 2, req: 'quickShift', desc: 'Swap mid-combo to trigger a Twin Burst nova. Required for Mercy.' }
];

const SHOP_ITEMS = [
  { id: 'potion', name: 'Red Potion', price: 20, desc: 'Restores 3 hearts (press 1).', once: false },
  { id: 'ether', name: 'Blue Ether', price: 18, desc: 'Restores 15 mana (press 2).', once: false },
  { id: 'heartContainer', name: 'Heart Container', price: 55, desc: '+1 max heart and heals fully.', once: false, maxBuys: 3 },
  { id: 'whetstone', name: 'Sun Whetstone', price: 45, desc: 'Permanent +1 damage for Sol’s blade.', once: true, item: 'whetstone' },
  { id: 'talisman', name: 'Moon Talisman', price: 45, desc: 'Permanent +2 damage for Luna’s spirit bolts.', once: true, item: 'talisman' },
  { id: 'crystal', name: 'Mana Crystal', price: 40, desc: 'Permanent +10 max MP.', once: true, item: 'crystal' },
  { id: 'charm', name: 'Lucky Charm', price: 35, desc: '50% more shards dropped by enemies.', once: true, item: 'charm' }
];

const ENEMY_DEFS = {
  slime: { name: 'Meadow Slime', hp: 3, dmg: 0.5, spd: 46, r: 12, xp: 12, gold: [4, 8], color: '#58b858', agro: 170 },
  bat: { name: 'Dusk Bat', hp: 3, dmg: 0.5, spd: 92, r: 10, xp: 15, gold: [5, 10], color: '#5a4a78', agro: 220 },
  skeleton: { name: 'Bone Sentinel', hp: 6, dmg: 1, spd: 60, r: 12, xp: 24, gold: [9, 15], color: '#d0cbb8', agro: 200, resistMagic: true, weakSol: true },
  wraith: { name: 'Pale Wraith', hp: 5, dmg: 1, spd: 72, r: 12, xp: 30, gold: [12, 18], color: '#6fd8d0', agro: 230, immuneSteel: true },
  archer: { name: 'Ruins Archer', hp: 5, dmg: 1, spd: 50, r: 12, xp: 26, gold: [10, 16], color: '#9c7848', agro: 260, ranged: 'arrow' },
  golem: { name: 'Stone Guardian', hp: 11, dmg: 1.5, spd: 38, r: 17, xp: 42, gold: [18, 28], color: '#8f8574', agro: 190, armor: true, weakSol: true },
  knight: { name: 'Eclipse Knight', hp: 10, dmg: 1.5, spd: 78, r: 13, xp: 48, gold: [20, 32], color: '#4a3d60', agro: 230, armor: true },
  imp: { name: 'Gloom Imp', hp: 4, dmg: 0.5, spd: 80, r: 11, xp: 20, gold: [8, 14], color: '#9b59d0', agro: 240, ranged: 'orb' },
  boar: { name: 'Dusk Boar', hp: 8, dmg: 1, spd: 66, r: 15, xp: 32, gold: [12, 20], color: '#6e4a3a', agro: 225 },
  golemKing: { name: 'Golem King', hp: 34, dmg: 1.5, spd: 44, r: 24, xp: 110, gold: [50, 75], color: '#a0947c', agro: 300, boss: true, armor: true, weakSol: true },
  demonKing: { name: 'Vael’Zaroth', hp: 52, dmg: 1.5, spd: 64, r: 26, xp: 250, gold: [100, 140], color: '#3b1558', agro: 380, boss: true }
};

const NPCS = [
  { id: 'rowan', name: 'Elder Rowan', x: 20, y: 43, color: '#8a96b0', cloak: '#48526e', role: 'Elder' },
  { id: 'mira', name: 'Mira', x: 24, y: 44, color: '#d89b64', cloak: '#9c4e38', role: 'Merchant' },
  { id: 'finn', name: 'Finn', x: 17, y: 48, color: '#b4bcc8', cloak: '#4c5e4a', role: 'Villager' },
  { id: 'ivy', name: 'Sister Ivy', x: 54, y: 35, color: '#a8d8d0', cloak: '#356a78', role: 'Shrine Keeper' },
  { id: 'elen', name: 'Elen’s Spirit', x: 16, y: 74, color: '#8fe8dc', cloak: '#5fb8e8', role: 'Spirit', spiritOnly: true },
  { id: 'kaelen', name: 'Wounded Knight', x: 103, y: 29, color: '#b894d8', cloak: '#422854', role: 'Knight' }
];

const CRYSTALS = [
  { id: 'emberfall', name: 'Emberfall Plaza', x: 24, y: 41 },
  { id: 'peaks', name: 'Frostspine Base', x: 58, y: 36 },
  { id: 'ruins', name: 'Sunken Ruins Gate', x: 62, y: 50 },
  { id: 'castle', name: 'Castle Courtyard', x: 94, y: 30 }
];

const BRAZIERS = [
  { id: 'b1', x: 66, y: 16, label: 'Lake Island Brazier' },
  { id: 'b2', x: 50, y: 24, label: 'West Cleft Brazier' },
  { id: 'b3', x: 76, y: 10, label: 'Ridge Brazier' }
];

const PEDESTAL = { x: 66, y: 24 };

const DOORS = [
  { id: 'ruinEntry', x: 66, y: 52, kind: 'key', label: 'Ruin Door (needs Ruin Key)' },
  { id: 'ruinArena', x: 88, y: 52, kind: 'plate', label: 'Puzzle Door (press weight plate)' }
];

const PLATES = [
  { id: 'p1', x: 84, y: 56, doorId: 'ruinArena' }
];

const BLOCKS_INIT = [
  { id: 'blk1', x: 81, y: 56 }
];

const CHESTS = [
  { id: 'wellLocket', x: 41, y: 55, item: 'locket', label: 'Silver Locket' },
  { id: 'forestCache', x: 34, y: 80, gold: 45, potion: 1, label: 'Whisperwood Cache' },
  { id: 'summitCache', x: 78, y: 8, gold: 50, ether: 1, label: 'Summit Cache' },
  { id: 'ruinsTreasury', x: 71, y: 67, gold: 65, potion: 1, ether: 1, label: 'Ruins Treasury' }
];

const SIGNS = [
  { x: 22, y: 54, text: 'South: Whisperwood Grove\nEast: Verdant Meadow, Ruins & Peaks' },
  { x: 39, y: 47, text: 'Meadow Road — Clear slimes for Mira.\nSoutheast cleft: Old Well (Luna only).' },
  { x: 54, y: 33, text: 'Frostspine Ascent\nCracked stone blocks the pass — Sol can smash it (J).' },
  { x: 64, y: 53, text: 'Sunken Ruins\nKey held by Mira after clearing the road.' },
  { x: 96, y: 36, text: 'Castle of the Eclipse\nTwo Relics unseal the gate. Three unlock the Seal.' }
];

// Encounter placements (AET-04). Every spawn sits on Sol-walkable ground after buildMap(),
// with safe approach space around NPCs, save crystals, braziers, puzzle plates and chests.
const SPAWNS = [
  // Verdant Meadow — Mira's slime quest (8 baseline-reachable slimes east of the village)
  { type: 'slime', x: 42, y: 44 },
  { type: 'slime', x: 45, y: 49 },
  { type: 'slime', x: 48, y: 43 },
  { type: 'slime', x: 51, y: 49 },
  { type: 'slime', x: 54, y: 44 },
  { type: 'slime', x: 46, y: 53 },
  { type: 'slime', x: 56, y: 50 },
  { type: 'slime', x: 50, y: 55 },
  // Meadow outskirts — varied field encounters
  { type: 'boar', x: 42, y: 40 },
  { type: 'archer', x: 59, y: 42 },
  { type: 'skeleton', x: 60, y: 56 },
  { type: 'bat', x: 62, y: 58 },

  // Whisperwood forest — spirit awareness and forest packs (Elen's grove kept peaceful)
  { type: 'bat', x: 23, y: 63 },
  { type: 'slime', x: 18, y: 67 },
  { type: 'bat', x: 26, y: 76 },
  { type: 'wraith', x: 11, y: 68 },
  { type: 'wraith', x: 30, y: 71 },
  { type: 'skeleton', x: 27, y: 77 },
  { type: 'boar', x: 36, y: 73 },
  { type: 'slime', x: 41, y: 83 },
  { type: 'wraith', x: 40, y: 65 },

  // Frostspine Peaks — beyond Sol's cracked boulder gate; guardians + spirits
  { type: 'bat', x: 56, y: 27 },
  { type: 'slime', x: 54, y: 28 },
  { type: 'golem', x: 50, y: 17 },
  { type: 'wraith', x: 58, y: 18 },
  { type: 'skeleton', x: 60, y: 10 },
  { type: 'wraith', x: 70, y: 10 },
  { type: 'golem', x: 74, y: 18 },
  { type: 'archer', x: 75, y: 23 },

  // Sunken Ruins — west hall, middle halls (puzzle lane kept clear, treasury reward room safe)
  { type: 'skeleton', x: 71, y: 48 },
  { type: 'skeleton', x: 73, y: 52 },
  { type: 'bat', x: 72, y: 56 },
  { type: 'imp', x: 69, y: 47 },
  { type: 'skeleton', x: 80, y: 48 },
  { type: 'archer', x: 85, y: 47 },
  { type: 'knight', x: 79, y: 65 },
  { type: 'wraith', x: 85, y: 65 },
  { type: 'golem', x: 83, y: 70 },
  // Golem King arena (east of plate door)
  { type: 'golemKing', x: 95, y: 58 },

  // Castle exterior approach — Seal Gate approach kept clear
  { type: 'knight', x: 88, y: 31 },
  { type: 'knight', x: 104, y: 38 },
  { type: 'archer', x: 89, y: 40 },
  { type: 'boar', x: 110, y: 38 },

  // Castle courtyard — Kaelen (103,29) and courtyard crystal (94,30) approachable
  { type: 'knight', x: 98, y: 26 },
  { type: 'archer', x: 111, y: 26 },
  { type: 'wraith', x: 110, y: 32 },
  { type: 'golem', x: 114, y: 28 },
  { type: 'skeleton', x: 92, y: 26 },
  { type: 'imp', x: 108, y: 27 },

  // Throne room — Vael'Zaroth
  { type: 'demonKing', x: 103, y: 15 }
];

const LANDMARKS = [
  { name: 'Emberfall', x: 22, y: 46, color: '#ffd76a' },
  { name: 'Whisperwood', x: 16, y: 74, color: '#78d890' },
  { name: 'Meadow', x: 50, y: 47, color: '#9fe89f' },
  { name: 'Frostspine', x: 65, y: 16, color: '#8fe8dc' },
  { name: 'Sunken Ruins', x: 84, y: 58, color: '#d0cbb8' },
  { name: 'Eclipse Castle', x: 103, y: 18, color: '#c48aff' }
];
