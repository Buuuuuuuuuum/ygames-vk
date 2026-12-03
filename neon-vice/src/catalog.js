export const WORLD_HALF = 1500; // 3000 x 3000 m Leonida / Neon Vice
export const COAST_X = 780;
export const ISLAND_BOUNDS = { minX: 1000, maxX: 1400, minZ: -460, maxZ: 460 };
export const BRIDGES = [
  { id: 'north', minX: 745, maxX: 1025, minZ: -265, maxZ: -215, height: 7.5 },
  { id: 'south', minX: 745, maxX: 1025, minZ: 215, maxZ: 265, height: 7.5 }
];

export const DISTRICTS = [
  { id: 'downtown', center: { x: -80, z: -80 }, bounds: { minX: -460, maxX: 320, minZ: -460, maxZ: 360 }, color: '#00f0ff', accent: 0x00f0ff, bounty: 4000 },
  { id: 'villas', center: { x: -810, z: -50 }, bounds: { minX: -1360, maxX: -460, minZ: -460, maxZ: 360 }, color: '#ff6ec7', accent: 0xff6ec7, bounty: 3200 },
  { id: 'beach', center: { x: 550, z: 0 }, bounds: { minX: 320, maxX: 780, minZ: -600, maxZ: 500 }, color: '#ffe066', accent: 0xffe066, bounty: 3600 },
  { id: 'island', center: { x: 1200, z: 0 }, bounds: { minX: 1000, maxX: 1400, minZ: -460, maxZ: 460 }, color: '#ff3bd4', accent: 0xff3bd4, bounty: 6500 },
  { id: 'strip', center: { x: -80, z: -720 }, bounds: { minX: -460, maxX: 320, minZ: -1360, maxZ: -460 }, color: '#ff52a8', accent: 0xff52a8, bounty: 5000 },
  { id: 'airport', center: { x: -860, z: 880 }, bounds: { minX: -1360, maxX: -380, minZ: 380, maxZ: 1360 }, color: '#5ef2ff', accent: 0x5ef2ff, bounty: 5400 },
  { id: 'harbor', center: { x: 240, z: 880 }, bounds: { minX: -380, maxX: 780, minZ: 500, maxZ: 1360 }, color: '#ff944d', accent: 0xff944d, bounty: 4600 },
  { id: 'desert', center: { x: -900, z: -900 }, bounds: { minX: -1360, maxX: -460, minZ: -1360, maxZ: -460 }, color: '#ffae42', accent: 0xffae42, bounty: 4200 },
  { id: 'military', center: { x: 540, z: -980 }, bounds: { minX: 320, maxX: 780, minZ: -1360, maxZ: -600 }, color: '#ff4757', accent: 0xff4757, bounty: 8500 }
];

export const VEHICLES_CATALOG = [
  // City & Classic (6)
  { id: 'sedan', cat: 'city', kind: 'car', shape: 'sedan', price: 2000, vip: false, maxSpeed: 39, accel: 28, turn: 2.55, drift: 0.90, hp: 140, color: 0x3b82f6, accent: 0x00f0ff },
  { id: 'taxi', cat: 'city', kind: 'car', shape: 'sedan', price: 3500, vip: false, maxSpeed: 41, accel: 30, turn: 2.6, drift: 0.89, hp: 150, color: 0xfacc15, accent: 0x1e293b },
  { id: 'convertible', cat: 'city', kind: 'car', shape: 'cabrio', price: 6500, vip: false, maxSpeed: 45, accel: 32, turn: 2.7, drift: 0.88, hp: 135, color: 0xff4791, accent: 0xfef08a },
  { id: 'pickup', cat: 'city', kind: 'car', shape: 'pickup', price: 5500, vip: false, maxSpeed: 37, accel: 26, turn: 2.3, drift: 0.92, hp: 210, color: 0xf97316, accent: 0xfef3c7 },
  { id: 'suv', cat: 'city', kind: 'car', shape: 'suv', price: 9000, vip: false, maxSpeed: 40, accel: 28, turn: 2.25, drift: 0.93, hp: 240, color: 0x1e293b, accent: 0x38bdf8 },
  { id: 'van', cat: 'city', kind: 'car', shape: 'van', price: 7500, vip: false, maxSpeed: 35, accel: 23, turn: 2.05, drift: 0.94, hp: 260, color: 0xe2e8f0, accent: 0xa855f7 },

  // Sport & Drift (5)
  { id: 'muscle', cat: 'sport', kind: 'car', shape: 'muscle', price: 14000, vip: false, maxSpeed: 52, accel: 39, turn: 2.5, drift: 0.84, hp: 185, color: 0xdc2626, accent: 0xfde047 },
  { id: 'drift', cat: 'sport', kind: 'car', shape: 'coupe', price: 0, starter: true, vip: false, maxSpeed: 54, accel: 42, turn: 2.85, drift: 0.82, hp: 175, color: 0xa855f7, accent: 0x00f5d4 },
  { id: 'rally', cat: 'sport', kind: 'car', shape: 'coupe', price: 22000, vip: false, maxSpeed: 56, accel: 44, turn: 2.9, drift: 0.85, hp: 200, color: 0x0ea5e9, accent: 0xfacc15 },
  { id: 'sportscar', cat: 'sport', kind: 'car', shape: 'super', price: 38000, vip: false, maxSpeed: 64, accel: 49, turn: 2.8, drift: 0.87, hp: 185, color: 0xff2a85, accent: 0x00f0ff },
  { id: 'hypercar', cat: 'sport', kind: 'car', shape: 'hyper', price: 85000, vip: true, maxSpeed: 78, accel: 60, turn: 2.9, drift: 0.89, hp: 230, color: 0x111827, accent: 0x00ffff },

  // Special & Fun (5)
  { id: 'police_sedan', cat: 'special', kind: 'car', shape: 'sedan', price: 16000, vip: false, maxSpeed: 50, accel: 37, turn: 2.65, drift: 0.88, hp: 215, color: 0x0f172a, accent: 0xf8fafc, siren: true },
  { id: 'interceptor', cat: 'special', kind: 'car', shape: 'super', price: 32000, vip: false, maxSpeed: 62, accel: 47, turn: 2.8, drift: 0.87, hp: 235, color: 0x090d16, accent: 0x38bdf8, siren: true },
  { id: 'swat', cat: 'special', kind: 'car', shape: 'van', price: 48000, vip: false, maxSpeed: 43, accel: 31, turn: 2.05, drift: 0.93, hp: 440, color: 0x1e293b, accent: 0xef4444, siren: true },
  { id: 'monster', cat: 'special', kind: 'monster', shape: 'pickup', price: 55000, vip: false, maxSpeed: 48, accel: 39, turn: 2.4, drift: 0.88, hp: 380, color: 0xef4444, accent: 0xfacc15 },
  { id: 'buggy', cat: 'special', kind: 'car', shape: 'cabrio', price: 18000, vip: false, maxSpeed: 52, accel: 43, turn: 3.0, drift: 0.84, hp: 165, color: 0xf59e0b, accent: 0x22d3ee },

  // Motorcycles (3)
  { id: 'scooter', cat: 'moto', kind: 'moto', shape: 'moto', price: 1500, vip: false, maxSpeed: 36, accel: 30, turn: 3.1, drift: 0.90, hp: 100, color: 0x2dd4bf, accent: 0xffffff },
  { id: 'dirtbike', cat: 'moto', kind: 'moto', shape: 'moto', price: 11000, vip: false, maxSpeed: 51, accel: 44, turn: 3.3, drift: 0.87, hp: 125, color: 0x84cc16, accent: 0x111827 },
  { id: 'superbike', cat: 'moto', kind: 'moto', shape: 'moto', price: 42000, vip: false, maxSpeed: 70, accel: 57, turn: 3.4, drift: 0.88, hp: 140, color: 0x111827, accent: 0xff00aa },

  // Heavy, Water & Air (5)
  { id: 'apc', cat: 'heavy', kind: 'apc', shape: 'van', price: 110000, vip: true, maxSpeed: 45, accel: 34, turn: 2.05, drift: 0.92, hp: 680, color: 0x334155, accent: 0x00ffaa, armed: 'rocket' },
  { id: 'tank', cat: 'heavy', kind: 'tank', shape: 'tank', price: 180000, vip: true, maxSpeed: 34, accel: 27, turn: 1.8, drift: 0.94, hp: 1150, color: 0x3f4f3c, accent: 0xf59e0b, armed: 'cannon' },
  { id: 'boat', cat: 'water', kind: 'boat', shape: 'boat', price: 28000, vip: false, maxSpeed: 58, accel: 42, turn: 2.45, drift: 0.92, hp: 260, color: 0xf8fafc, accent: 0xff2a85 },
  { id: 'helicopter', cat: 'air', kind: 'heli', shape: 'heli', price: 160000, vip: true, maxSpeed: 60, accel: 38, turn: 2.5, drift: 0.92, hp: 420, color: 0x1e293b, accent: 0x00f5d4 },
  { id: 'jet', cat: 'air', kind: 'jet', shape: 'jet', price: 250000, vip: true, maxSpeed: 102, accel: 65, turn: 2.05, drift: 0.95, hp: 400, color: 0x1e1b4b, accent: 0xff007f }
];

export const WEAPONS_CATALOG = [
  { id: 'pistol', price: 0, starter: true, dmg: 26, rate: 0.28, range: 62, spread: 0.03, pellets: 1, ammo: Infinity, color: 0x00f0ff, icon: '🔫' },
  { id: 'smg', price: 2200, starter: false, dmg: 17, rate: 0.10, range: 58, spread: 0.07, pellets: 1, ammo: 240, color: 0x38bdf8, icon: '⚡' },
  { id: 'rifle', price: 5500, starter: false, dmg: 29, rate: 0.14, range: 88, spread: 0.03, pellets: 1, ammo: 180, color: 0xa855f7, icon: '🎯' },
  { id: 'shotgun', price: 4200, starter: false, dmg: 20, rate: 0.56, range: 40, spread: 0.18, pellets: 6, ammo: 64, color: 0xfacc15, icon: '💥' },
  { id: 'railgun', price: 14000, starter: false, dmg: 96, rate: 0.50, range: 120, spread: 0.005, pellets: 1, ammo: 45, color: 0x00ffea, icon: '🔮' },
  { id: 'rpg', price: 22000, starter: false, dmg: 190, rate: 0.90, range: 115, spread: 0.01, pellets: 1, explosive: 12, ammo: 20, color: 0xff4757, icon: '🚀' }
];

// 9 Houses & Businesses (one iconic real estate in each of 9 districts)
export const PROPERTIES_CATALOG = [
  { id: 'villa_house', type: 'house', district: 'villas', x: -820, z: -220, price: 4000, incomePerMin: 350, color: 0xff6ec7, icon: '🏠' },
  { id: 'auto_club', type: 'business', district: 'downtown', x: -200, z: 120, price: 10000, incomePerMin: 850, color: 0x00f0ff, icon: '🏎️' },
  { id: 'beach_club', type: 'business', district: 'beach', x: 550, z: 160, price: 18000, incomePerMin: 1500, color: 0xffe066, icon: '🌴' },
  { id: 'harbor_docks', type: 'business', district: 'harbor', x: 240, z: 880, price: 26000, incomePerMin: 2200, color: 0xff944d, icon: '⚓' },
  { id: 'desert_casino', type: 'business', district: 'desert', x: -880, z: -880, price: 36000, incomePerMin: 3000, color: 0xffae42, icon: '🌵' },
  { id: 'strip_hotel', type: 'business', district: 'strip', x: -80, z: -720, price: 48000, incomePerMin: 3900, color: 0xff52a8, icon: '🎰' },
  { id: 'airport_hangar', type: 'business', district: 'airport', x: -860, z: 680, price: 62000, incomePerMin: 5000, color: 0x5ef2ff, icon: '✈️' },
  { id: 'island_mansion', type: 'house', district: 'island', x: 1200, z: 0, price: 92000, incomePerMin: 7400, color: 0xff3bd4, icon: '🏰' },
  { id: 'military_bunker', type: 'business', district: 'military', x: 540, z: -980, price: 135000, incomePerMin: 11000, color: 0xff4757, icon: '🛡️' }
];

// 8 Character Skins & Outfits (GTA 6 Jason & Lucia / Miami Vice vibes)
export const SKINS_CATALOG = [
  { id: 'vice_classic', price: 0, adUnlock: false, shirt: 0xff2a85, pants: 0x0ea5e9, hair: 0x2b1d0e, hat: null, visor: false, icon: '🌴' },
  { id: 'sunset_jacket', price: 1500, adUnlock: true, shirt: 0xf97316, pants: 0xf8fafc, hair: 0x111827, hat: null, visor: false, icon: '🌅' },
  { id: 'miami_suit', price: 4500, adUnlock: true, shirt: 0xf8fafc, pants: 0xe2e8f0, hair: 0x1e293b, hat: null, visor: false, icon: '🤍' },
  { id: 'beach_surfer', price: 6000, adUnlock: true, shirt: 0x06b6d4, pants: 0xfacc15, hair: 0xfbbf24, hat: 'cap', visor: false, icon: '🏄' },
  { id: 'cyber_racer', price: 9000, adUnlock: false, shirt: 0xa855f7, pants: 0x111827, hair: 0x00f0ff, hat: 'helmet', visor: true, icon: '🏍️' },
  { id: 'swat_tactical', price: 16000, adUnlock: true, shirt: 0x1e293b, pants: 0x0f172a, hair: 0x334155, hat: 'helmet', visor: true, icon: '🛡️' },
  { id: 'club_star', price: 24000, adUnlock: true, shirt: 0xf59e0b, pants: 0x111827, hair: 0xff2a85, hat: 'crown', visor: false, icon: '🌟' },
  { id: 'cyber_phantom', price: 40000, adUnlock: false, shirt: 0x00f5d4, pants: 0x312e81, hair: 0xffffff, hat: 'helmet', visor: true, icon: '🤖' }
];

// 6-Category Auto Customs Tuning Config
export const TUNING_PAINTS = [
  { id: 'p_purple', hex: 0xa855f7, css: '#a855f7', price: 0 },
  { id: 'p_pink', hex: 0xff2a85, css: '#ff2a85', price: 450 },
  { id: 'p_cyan', hex: 0x00f0ff, css: '#00f0ff', price: 450 },
  { id: 'p_crimson', hex: 0xef4444, css: '#ef4444', price: 500 },
  { id: 'p_gold', hex: 0xfacc15, css: '#facc15', price: 900 },
  { id: 'p_lime', hex: 0x22c55e, css: '#22c55e', price: 500 },
  { id: 'p_sunset', hex: 0xf97316, css: '#f97316', price: 650 },
  { id: 'p_pearl', hex: 0xf8fafc, css: '#f8fafc', price: 800 },
  { id: 'p_obsidian', hex: 0x0f172a, css: '#0f172a', price: 750 },
  { id: 'p_emerald', hex: 0x10b981, css: '#10b981', price: 700 },
  { id: 'p_cobalt', hex: 0x2563eb, css: '#2563eb', price: 550 },
  { id: 'p_chrome', hex: 0xcbd5e1, css: '#cbd5e1', price: 1500 }
];

export const TUNING_NEONS = [
  { id: 'n_cyan', hex: 0x00f5d4, css: '#00f5d4', price: 0 },
  { id: 'n_pink', hex: 0xff007f, css: '#ff007f', price: 500 },
  { id: 'n_gold', hex: 0xfde047, css: '#fde047', price: 600 },
  { id: 'n_purple', hex: 0xc084fc, css: '#c084fc', price: 500 },
  { id: 'n_lime', hex: 0x4ade80, css: '#4ade80', price: 500 },
  { id: 'n_red', hex: 0xff3b30, css: '#ff3b30', price: 600 },
  { id: 'n_blue', hex: 0x38bdf8, css: '#38bdf8', price: 500 },
  { id: 'n_white', hex: 0xffffff, css: '#ffffff', price: 800 }
];

export const TUNING_UPGRADE_CATS = ['engine', 'nitro', 'handling', 'armor'];

// 12 VK Voices IAP SKUs
export const IAP_CATALOG = {
  starter_boss: { id: 'starter_boss', priceValue: '7', price: '7', priceCurrencyCode: 'VK', consumable: false, cashGrant: 25000 },
  empire_pack: { id: 'empire_pack', priceValue: '14', price: '14', priceCurrencyCode: 'VK', consumable: false, cashGrant: 45000 },
  military_pack: { id: 'military_pack', priceValue: '25', price: '25', priceCurrencyCode: 'VK', consumable: false, cashGrant: 60000 },
  neon_pass: { id: 'neon_pass', priceValue: '21', price: '21', priceCurrencyCode: 'VK', consumable: false, cashGrant: 15000 },
  no_ads: { id: 'no_ads', priceValue: '14', price: '14', priceCurrencyCode: 'VK', consumable: false, cashGrant: 0 },
  cash_starter: { id: 'cash_starter', priceValue: '5', price: '5', priceCurrencyCode: 'VK', consumable: true, cashGrant: 15000 },
  cash_tycoon: { id: 'cash_tycoon', priceValue: '14', price: '14', priceCurrencyCode: 'VK', consumable: true, cashGrant: 50000 },
  cash_millionaire: { id: 'cash_millionaire', priceValue: '35', price: '35', priceCurrencyCode: 'VK', consumable: true, cashGrant: 200000 },
  vip_garage: { id: 'vip_garage', priceValue: '28', price: '28', priceCurrencyCode: 'VK', consumable: false, cashGrant: 10000 },
  all_weapons: { id: 'all_weapons', priceValue: '21', price: '21', priceCurrencyCode: 'VK', consumable: false, cashGrant: 5000 },
  crate_neon: { id: 'crate_neon', priceValue: '4', price: '4', priceCurrencyCode: 'VK', consumable: true, cashGrant: 0 },
  crate_legendary: { id: 'crate_legendary', priceValue: '11', price: '11', priceCurrencyCode: 'VK', consumable: true, cashGrant: 0 }
};

export const NEON_PASS_TIERS = Array.from({ length: 20 }, (_, i) => {
  const r = i + 1;
  const free = r === 5
    ? { kind: 'skin', skinId: 'sunset_jacket', label: '🧥 Sunset Jacket' }
    : r === 10
      ? { kind: 'vehicle', vehicleId: 'muscle', label: '🚗 V8 Muscle GT' }
      : r === 15
        ? { kind: 'weapon', weaponId: 'shotgun', label: '💥 Shotgun' }
        : r === 20
          ? { kind: 'cash', amt: 25000, label: '💵 $25,000' }
          : { kind: 'cash', amt: r * 900, label: `💵 $${(r * 900).toLocaleString('en-US')}` };

  const vip = r === 2
    ? { kind: 'skin', skinId: 'miami_suit', label: '🤍 White Suit' }
    : r === 4
      ? { kind: 'vehicle', vehicleId: 'rally', label: '🏎️ Canyon Rally' }
      : r === 8
        ? { kind: 'weapon', weaponId: 'rifle', label: '🎯 Assault Rifle' }
        : r === 12
          ? { kind: 'vehicle', vehicleId: 'superbike', label: '🏍️ Superbike R1' }
          : r === 16
            ? { kind: 'skin', skinId: 'cyber_phantom', label: '🤖 Chrome Cyborg' }
            : r === 20
              ? { kind: 'vehicle', vehicleId: 'jet', label: '✈️ Stealth Jet' }
              : { kind: 'cash', amt: r * 2800, label: `💰 $${(r * 2800).toLocaleString('en-US')}` };

  return { rank: r, free, vip };
});

export const LOOTBOX_CATALOG = [
  { id: 'street', icon: '📦', cashPrice: 3500, adUnlock: true, yanSku: null },
  { id: 'neon', icon: '🎁', cashPrice: 15000, adUnlock: false, yanSku: 'crate_neon' },
  { id: 'legendary', icon: '👑', cashPrice: 0, adUnlock: false, yanSku: 'crate_legendary' }
];

export const DAILY_REWARDS = [
  { day: 1, icon: '💵', cash: 1500, weapon: null },
  { day: 2, icon: '💰', cash: 3000, weapon: null },
  { day: 3, icon: '⚡', cash: 4500, weapon: 'smg' },
  { day: 4, icon: '💎', cash: 7500, weapon: null },
  { day: 5, icon: '💥', cash: 10000, weapon: 'shotgun' },
  { day: 6, icon: '🏎️', cash: 15000, weapon: 'rifle' },
  { day: 7, icon: '👑', cash: 30000, weapon: 'rpg' }
];

export const WHEEL_REWARDS = [
  { id: 'w1', kind: 'cash', amt: 2500, label: '$2,500', color: '#0ea5e9' },
  { id: 'w2', kind: 'cash', amt: 6000, label: '$6,000', color: '#a855f7' },
  { id: 'w3', kind: 'vehicle', vehicleId: 'hypercar', label: '🏎️ Hypercar 2m', color: '#ff2a85' },
  { id: 'w4', kind: 'cash', amt: 1500, label: '$1,500', color: '#10b981' },
  { id: 'w5', kind: 'cash', amt: 15000, label: '$15,000', color: '#f97316' },
  { id: 'w6', kind: 'vehicle', vehicleId: 'tank', label: '🛡️ Tank 2m', color: '#ef4444' },
  { id: 'w7', kind: 'ammo', weaponId: 'rpg', amt: 10, label: '🚀 +10 RPG', color: '#38bdf8' },
  { id: 'w8', kind: 'cash', amt: 35000, label: '👑 $35,000', color: '#facc15' }
];

export function generateStashCases() {
  const cases = [];
  let s = 9001;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 50; i++) {
    const dist = DISTRICTS[i % DISTRICTS.length];
    const b = dist.bounds;
    const x = b.minX + 55 + rng() * Math.max(40, b.maxX - b.minX - 110);
    const z = b.minZ + 55 + rng() * Math.max(40, b.maxZ - b.minZ - 110);
    cases.push({
      id: `case_${i}`,
      x: Math.round(x),
      z: Math.round(z),
      district: dist.id,
      cash: 750 + (i % 5) * 650,
      xp: 60
    });
  }
  return cases;
}

export const STASH_CASES = generateStashCases();

export function getRankForXp(xp) {
  let rank = 1;
  let need = 150;
  let rem = Math.max(0, Math.floor(xp || 0));
  while (rank < 20 && rem >= need) {
    rem -= need;
    rank++;
    need = 150 + rank * 85;
  }
  return { rank, cur: rem, need, pct: Math.min(100, (rem / need) * 100) };
}

export const MISSIONS_CATALOG = [
  { id: 'm1', kind: 'drive_to', district: 'beach', target: { x: 550, z: 160 }, reward: 1400, stars: 0 },
  { id: 'm2', kind: 'stunt', count: 1, target: { x: 640, z: -120 }, reward: 1800, stars: 0 },
  { id: 'm3', kind: 'race', waypoints: [{ x: 140, z: 0 }, { x: 520, z: 0 }, { x: 520, z: -420 }, { x: -80, z: -420 }], timeLimit: 55, reward: 2400, stars: 0 },
  { id: 'm4', kind: 'clear', district: 'villas', target: { x: -810, z: -50 }, enemies: 4, reward: 2800, stars: 1 },
  { id: 'm5', kind: 'deliver', from: { x: -820, z: -220 }, to: { x: -200, z: 120 }, vehicle: 'convertible', reward: 3000, stars: 1 },
  { id: 'm6', kind: 'police_evade', minStars: 2, duration: 25, reward: 3400, stars: 2 },
  { id: 'm7', kind: 'clear', district: 'strip', target: { x: -80, z: -720 }, enemies: 5, reward: 3800, stars: 1 },
  { id: 'm8', kind: 'race', waypoints: [{ x: 520, z: 240 }, { x: 1080, z: 240 }, { x: 1200, z: 0 }, { x: 1200, z: -240 }, { x: 520, z: -240 }], timeLimit: 68, reward: 4400, stars: 0 },
  { id: 'm9', kind: 'deliver', from: { x: 240, z: 880 }, to: { x: -860, z: 880 }, vehicle: 'sportscar', reward: 4800, stars: 2 },
  { id: 'm10', kind: 'clear', district: 'beach', target: { x: 550, z: -180 }, enemies: 6, reward: 5200, stars: 2 },
  { id: 'm11', kind: 'stunt', count: 2, target: { x: -740, z: 900 }, reward: 5500, stars: 0 },
  { id: 'm12', kind: 'race', waypoints: [{ x: -900, z: -900 }, { x: -1200, z: -900 }, { x: -1200, z: -560 }, { x: -320, z: -560 }], timeLimit: 62, reward: 6000, stars: 0 },
  { id: 'm13', kind: 'clear', district: 'desert', target: { x: -880, z: -880 }, enemies: 7, reward: 6400, stars: 2 },
  { id: 'm14', kind: 'deliver', from: { x: -880, z: -880 }, to: { x: 1200, z: 0 }, vehicle: 'muscle', reward: 7200, stars: 2 },
  { id: 'm15', kind: 'police_evade', minStars: 3, duration: 35, reward: 7800, stars: 3 },
  { id: 'm16', kind: 'clear', district: 'downtown', target: { x: -80, z: -80 }, enemies: 8, reward: 8500, stars: 3 },
  { id: 'm17', kind: 'drive_to', district: 'harbor', target: { x: 760, z: 820 }, reward: 9000, stars: 0 },
  { id: 'm18', kind: 'clear', district: 'airport', target: { x: -860, z: 680 }, enemies: 8, reward: 9800, stars: 3 },
  { id: 'm19', kind: 'race', waypoints: [{ x: -1160, z: 900 }, { x: -460, z: 900 }, { x: 520, z: 900 }, { x: 520, z: 0 }], timeLimit: 72, reward: 11200, stars: 1 },
  { id: 'm20', kind: 'clear', district: 'island', target: { x: 1200, z: 0 }, enemies: 9, reward: 12500, stars: 3 },
  { id: 'm21', kind: 'deliver', from: { x: -860, z: 680 }, to: { x: 540, z: -980 }, vehicle: 'hypercar', reward: 13800, stars: 3 },
  { id: 'm22', kind: 'clear', district: 'military', target: { x: 540, z: -980 }, enemies: 10, reward: 15500, stars: 4 },
  { id: 'm23', kind: 'police_evade', minStars: 4, duration: 40, reward: 17500, stars: 4 },
  { id: 'm24', kind: 'race', waypoints: [{ x: 1200, z: 0 }, { x: 540, z: -1240 }, { x: -1240, z: -1240 }, { x: -1240, z: 1240 }, { x: 640, z: 1240 }], timeLimit: 120, reward: 28000, stars: 2 }
];
