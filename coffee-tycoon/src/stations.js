export const MAX_OFFLINE_SECONDS = 4 * 3600; // 4 hours cap
export const MIN_OFFLINE_SECONDS = 5;
export const BASE_PRESTIGE_THRESHOLD = 50000;
export const MILESTONE_LEVELS = [10, 25, 50, 100];

export const STATIONS = [
  {
    id: 'espresso',
    nameKey: 'stationEspresso',
    descKey: 'descEspresso',
    icon: '☕',
    accent: '#d97706',
    unlockCost: 0,
    baseCost: 15,
    costGrowth: 1.16,
    baseIncome: 8,
    cycleSec: 1.2,
    managerCost: 120,
    initialLevel: 1
  },
  {
    id: 'bakery',
    nameKey: 'stationBakery',
    descKey: 'descBakery',
    icon: '🥐',
    accent: '#ea580c',
    unlockCost: 100,
    baseCost: 100,
    costGrowth: 1.17,
    baseIncome: 42,
    cycleSec: 2.4,
    managerCost: 750,
    initialLevel: 0
  },
  {
    id: 'latte',
    nameKey: 'stationLatte',
    descKey: 'descLatte',
    icon: '🎨',
    accent: '#f59e0b',
    unlockCost: 850,
    baseCost: 850,
    costGrowth: 1.18,
    baseIncome: 210,
    cycleSec: 4.0,
    managerCost: 4500,
    initialLevel: 0
  },
  {
    id: 'matcha',
    nameKey: 'stationMatcha',
    descKey: 'descMatcha',
    icon: '🍵',
    accent: '#65a30d',
    unlockCost: 6000,
    baseCost: 6000,
    costGrowth: 1.18,
    baseIncome: 1050,
    cycleSec: 6.0,
    managerCost: 22000,
    initialLevel: 0
  },
  {
    id: 'patisserie',
    nameKey: 'stationPatisserie',
    descKey: 'descPatisserie',
    icon: '🧁',
    accent: '#db2777',
    unlockCost: 35000,
    baseCost: 35000,
    costGrowth: 1.19,
    baseIncome: 4800,
    cycleSec: 9.0,
    managerCost: 110000,
    initialLevel: 0
  },
  {
    id: 'roastery',
    nameKey: 'stationRoastery',
    descKey: 'descRoastery',
    icon: '🔥',
    accent: '#b45309',
    unlockCost: 180000,
    baseCost: 180000,
    costGrowth: 1.2,
    baseIncome: 22000,
    cycleSec: 13.0,
    managerCost: 500000,
    initialLevel: 0
  },
  {
    id: 'coldbrew',
    nameKey: 'stationColdbrew',
    descKey: 'descColdbrew',
    icon: '🧊',
    accent: '#0284c7',
    unlockCost: 2500000,
    baseCost: 2500000,
    costGrowth: 1.21,
    baseIncome: 220000,
    cycleSec: 18.0,
    managerCost: 12000000,
    initialLevel: 0
  },
  {
    id: 'academy',
    nameKey: 'stationAcademy',
    descKey: 'descAcademy',
    icon: '🎓',
    accent: '#7c3aed',
    unlockCost: 65000000,
    baseCost: 65000000,
    costGrowth: 1.22,
    baseIncome: 4200000,
    cycleSec: 26.0,
    managerCost: 350000000,
    initialLevel: 0
  },
  {
    id: 'plantation',
    nameKey: 'stationPlantation',
    descKey: 'descPlantation',
    icon: '🌿',
    accent: '#15803d',
    unlockCost: 2500000000,
    baseCost: 2500000000,
    costGrowth: 1.23,
    baseIncome: 135000000,
    cycleSec: 36.0,
    managerCost: 15000000000,
    initialLevel: 0
  }
];

export const DAILY_REWARDS = [
  { day: 1, icon: '🪙', labelKey: 'dailyPack1', warpSec: 300, minCash: 500, x2Minutes: 0 },
  { day: 2, icon: '⏱️', labelKey: 'dailyPack2', warpSec: 900, minCash: 1200, x2Minutes: 0 },
  { day: 3, icon: '⚡', labelKey: 'dailyPack3', warpSec: 1800, minCash: 3000, x2Minutes: 0 },
  { day: 4, icon: '💼', labelKey: 'dailyPack4', warpSec: 3600, minCash: 7500, x2Minutes: 0 },
  { day: 5, icon: '💎', labelKey: 'dailyPack5', warpSec: 7200, minCash: 18000, x2Minutes: 0 },
  { day: 6, icon: '👑', labelKey: 'dailyPack6', warpSec: 14400, minCash: 40000, x2Minutes: 0 },
  { day: 7, icon: '🏆', labelKey: 'dailyPack7', warpSec: 28800, minCash: 100000, x2Minutes: 5 }
];

export const CITY_THEMES = [
  { key: 'city1', skyTop: '#3e2315', skyBottom: '#6f3e22', glow: '#fbbf24' },
  { key: 'city2', skyTop: '#3b1d2e', skyBottom: '#7c3448', glow: '#f59e0b' },
  { key: 'city3', skyTop: '#1f2b3d', skyBottom: '#4e3c2c', glow: '#fcd34d' },
  { key: 'city4', skyTop: '#261f3b', skyBottom: '#5a2f4d', glow: '#fde047' },
  { key: 'city5', skyTop: '#1b2836', skyBottom: '#3c4856', glow: '#f59e0b' },
  { key: 'city6', skyTop: '#331e16', skyBottom: '#6a3c24', glow: '#fbbf24' }
];

export function createInitialStations() {
  return STATIONS.map((def) => ({
    id: def.id,
    level: def.initialLevel,
    managerHired: false,
    progress: def.initialLevel > 0 ? 1 : 0,
    ready: def.initialLevel > 0,
    brewing: false
  }));
}

export function mergeSavedStations(saved) {
  const byId = new Map();
  if (Array.isArray(saved)) {
    for (const item of saved) {
      if (item && item.id) byId.set(item.id, item);
    }
  }
  return STATIONS.map((def) => {
    const s = byId.get(def.id);
    if (!s) {
      return {
        id: def.id,
        level: def.initialLevel,
        managerHired: false,
        progress: def.initialLevel > 0 ? 1 : 0,
        ready: def.initialLevel > 0,
        brewing: false
      };
    }
    const level = Math.max(def.initialLevel, Math.floor(Number(s.level) || 0));
    const managerHired = Boolean(s.managerHired);
    const ready = level > 0 && !managerHired ? Boolean(s.ready) : false;
    const brewing = level > 0 ? (managerHired ? true : Boolean(s.brewing) && !ready) : false;
    const progress = ready ? 1 : Math.max(0, Math.min(1, Number(s.progress) || 0));
    return {
      id: def.id,
      level,
      managerHired,
      progress,
      ready,
      brewing
    };
  });
}

export function getMilestoneMultiplier(level) {
  if (level >= 100) return 16;
  if (level >= 50) return 8;
  if (level >= 25) return 4;
  if (level >= 10) return 2;
  return 1;
}

export function getMilestoneSpeedMultiplier(level) {
  if (level >= 100) return 2.0;
  if (level >= 50) return 1.75;
  if (level >= 25) return 1.5;
  if (level >= 10) return 1.25;
  return 1;
}

export function getEffectiveCycleSec(def, level) {
  return def.cycleSec / getMilestoneSpeedMultiplier(Math.max(1, level));
}

export function getMilestoneProgress(level) {
  let prev = 0;
  let next = null;
  for (const m of MILESTONE_LEVELS) {
    if (level < m) {
      next = m;
      break;
    }
    prev = m;
  }
  if (next === null) {
    return { prev: 100, next: null, pct: 100, multiplier: getMilestoneMultiplier(level), isMax: true };
  }
  const span = Math.max(1, next - prev);
  const pct = Math.max(0, Math.min(100, ((level - prev) / span) * 100));
  return { prev, next, pct, multiplier: getMilestoneMultiplier(level), isMax: false };
}

export function getCrossedMilestones(oldLevel, newLevel) {
  const crossed = [];
  for (const m of MILESTONE_LEVELS) {
    if (oldLevel < m && newLevel >= m) crossed.push(m);
  }
  return crossed;
}

export function getCityMultiplier(cityIndex) {
  return 1 + Math.max(0, cityIndex) * 0.5;
}

export function getPrestigeThreshold(cityIndex) {
  return Math.floor(BASE_PRESTIGE_THRESHOLD * Math.pow(2.5, Math.max(0, cityIndex)));
}

export function getSingleLevelCost(def, level) {
  if (level <= 0) return def.unlockCost;
  return Math.floor(def.baseCost * Math.pow(def.costGrowth, level - 1));
}

export function getBulkUpgradeCost(def, level, count = 1) {
  if (level <= 0) return def.unlockCost;
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += getSingleLevelCost(def, level + i);
  }
  return total;
}

export function getStationCycleIncome(def, level, globalMultiplier) {
  if (level <= 0) return 0;
  const base = def.baseIncome * level * getMilestoneMultiplier(level);
  return Math.max(1, Math.floor(base * globalMultiplier));
}

export function getGlobalMultiplier({ cityIndex, x2Forever, x2ProfitActive }) {
  let mult = getCityMultiplier(cityIndex);
  if (x2Forever) mult *= 2;
  if (x2ProfitActive) mult *= 2;
  return mult;
}

export function getTotalIncomePerSec(stations, { cityIndex, x2Forever, x2ProfitActive, managedOnly = false }) {
  const mult = getGlobalMultiplier({ cityIndex, x2Forever, x2ProfitActive });
  let total = 0;
  for (let i = 0; i < STATIONS.length; i++) {
    const def = STATIONS[i];
    const st = stations[i];
    if (!st || st.level <= 0) continue;
    if (managedOnly && !st.managerHired) continue;
    total += getStationCycleIncome(def, st.level, mult) / getEffectiveCycleSec(def, st.level);
  }
  return total;
}

export function calculateOfflineEarnings({ stations, cityIndex, x2Forever, lastSavedAt, nowMs }) {
  if (!lastSavedAt || lastSavedAt <= 0) {
    return { earnings: 0, elapsedSec: 0 };
  }
  const rawElapsed = Math.floor((nowMs - lastSavedAt) / 1000);
  if (rawElapsed < MIN_OFFLINE_SECONDS) {
    return { earnings: 0, elapsedSec: 0 };
  }
  const cappedElapsed = Math.min(MAX_OFFLINE_SECONDS, rawElapsed);
  const managedPerSec = getTotalIncomePerSec(stations, {
    cityIndex,
    x2Forever,
    x2ProfitActive: false,
    managedOnly: true
  });
  if (managedPerSec <= 0) {
    return { earnings: 0, elapsedSec: cappedElapsed };
  }
  const earnings = Math.floor(managedPerSec * cappedElapsed);
  return { earnings, elapsedSec: cappedElapsed };
}

export function getTodayDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCalendarDayDiff(fromKey, toKey) {
  if (!fromKey || !toKey) return Infinity;
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return Infinity;
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function getDailyRewardCash(dayIndex, activeRatePerSec) {
  const def = DAILY_REWARDS[Math.max(0, Math.min(DAILY_REWARDS.length - 1, dayIndex))];
  const rate = Math.max(10, Number(activeRatePerSec) || 0);
  return Math.max(def.minCash, Math.floor(rate * def.warpSec));
}

export function formatMoney(val) {
  const n = Math.floor(Number(val) || 0);
  if (n < 1000) return String(n);
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  const tier = Math.min(suffixes.length - 1, Math.floor(Math.log10(n) / 3));
  const scaled = n / Math.pow(10, tier * 3);
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  const formatted = Number(scaled.toFixed(decimals)).toString();
  return `${formatted}${suffixes[tier]}`;
}

export function formatDuration(seconds, tFn) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}${tFn('unitHour')} ${m}${tFn('unitMin')}`;
  }
  if (m > 0) {
    return `${m}${tFn('unitMin')} ${rem}${tFn('unitSec')}`;
  }
  return `${rem}${tFn('unitSec')}`;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
