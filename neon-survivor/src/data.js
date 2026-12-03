export const HEROES = [
  {
    id: 'runner',
    icon: '💠',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    unlockGold: 0,
    iapId: null,
    baseHp: 110,
    baseSpeed: 215,
    baseDamage: 18,
    fireRate: 2.7,
    projectiles: 1,
    pierce: 1,
    goldBonus: 0,
    starterSkill: null
  },
  {
    id: 'ranger',
    icon: '⚡',
    color: '#a3e635',
    glow: 'rgba(163, 230, 53, 0.55)',
    unlockGold: 450,
    iapId: null,
    baseHp: 100,
    baseSpeed: 230,
    baseDamage: 15,
    fireRate: 3.15,
    projectiles: 2,
    pierce: 2,
    goldBonus: 0,
    starterSkill: null
  },
  {
    id: 'samurai',
    icon: '⚔️',
    color: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.65)',
    unlockGold: 2500,
    iapId: 'cyber_hero',
    baseHp: 140,
    baseSpeed: 245,
    baseDamage: 24,
    fireRate: 3.25,
    projectiles: 3,
    pierce: 2,
    goldBonus: 0.25,
    starterSkill: 'orbital_blades'
  }
];

export const HERO_MAP = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export const SKILLS = [
  {
    id: 'orbital_blades',
    icon: '🌀',
    color: '#22d3ee',
    maxLevel: 5
  },
  {
    id: 'chain_lightning',
    icon: '⚡',
    color: '#facc15',
    maxLevel: 5
  },
  {
    id: 'plasma_pulse',
    icon: '💥',
    color: '#e879f9',
    maxLevel: 5
  },
  {
    id: 'combat_drone',
    icon: '🛸',
    color: '#4ade80',
    maxLevel: 5
  },
  {
    id: 'turbo_boots',
    icon: '🚀',
    color: '#fb923c',
    maxLevel: 5
  },
  {
    id: 'magnet_field',
    icon: '🧲',
    color: '#60a5fa',
    maxLevel: 5
  }
];

export const SKILL_MAP = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export const META_UPGRADES = [
  {
    id: 'attack',
    icon: '🔥',
    maxLevel: 10,
    baseCost: 60,
    costStep: 55
  },
  {
    id: 'maxHp',
    icon: '🛡️',
    maxLevel: 10,
    baseCost: 50,
    costStep: 50
  },
  {
    id: 'speed',
    icon: '💨',
    maxLevel: 10,
    baseCost: 55,
    costStep: 50
  },
  {
    id: 'greed',
    icon: '🪙',
    maxLevel: 10,
    baseCost: 65,
    costStep: 60
  }
];

export function getMetaUpgradeCost(upgradeDef, currentLevel) {
  return upgradeDef.baseCost + currentLevel * upgradeDef.costStep + Math.floor(currentLevel * currentLevel * 6);
}

export const SHOP_ITEMS = [
  {
    id: 'no_ads',
    icon: '🚫',
    accent: '#22d3ee',
    consumable: false
  },
  {
    id: 'cyber_hero',
    icon: '⚔️',
    accent: '#f43f5e',
    consumable: false
  },
  {
    id: 'gold_pack',
    icon: '🪙',
    accent: '#fbbf24',
    consumable: true
  }
];

export const ARENA_MAPS = [
  {
    id: 'cyber_grid',
    icon: '🌐',
    accent: '#38bdf8',
    bgStops: ['#0f1738', '#080c1f', '#040611'],
    gridColor: 'rgba(56, 189, 248, 0.13)',
    nodeColor: 'rgba(129, 140, 248, 0.25)',
    ambientColor: '#38bdf8',
    speedBonus: 0.05,
    damageBonus: 0,
    pickupBonus: 0,
    hpBonus: 0
  },
  {
    id: 'magma_core',
    icon: '🌋',
    accent: '#fb923c',
    bgStops: ['#2b0d12', '#17060a', '#090204'],
    gridColor: 'rgba(251, 146, 60, 0.14)',
    nodeColor: 'rgba(244, 63, 94, 0.28)',
    ambientColor: '#fb923c',
    speedBonus: 0,
    damageBonus: 0.08,
    pickupBonus: 0,
    hpBonus: 0
  },
  {
    id: 'cryo_void',
    icon: '❄️',
    accent: '#2dd4bf',
    bgStops: ['#082436', '#051422', '#02070f'],
    gridColor: 'rgba(45, 212, 191, 0.14)',
    nodeColor: 'rgba(125, 211, 252, 0.28)',
    ambientColor: '#5eead4',
    speedBonus: 0,
    damageBonus: 0,
    pickupBonus: 0.15,
    hpBonus: 15
  }
];

export const MAP_BY_ID = Object.fromEntries(ARENA_MAPS.map((m) => [m.id, m]));

export const DAILY_REWARDS = [50, 100, 150, 225, 325, 450, 750];
