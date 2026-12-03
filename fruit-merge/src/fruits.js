export const SPAWN_MAX_TIER = 4;

export const FRUITS = [
  {
    id: 0,
    radius: 15,
    score: 2,
    bodyColor: '#e11d48',
    innerColor: '#fb7185',
    accentColor: '#4ade80',
    cheekColor: '#fecdd3',
    faceType: 'cute',
    decorType: 'stem'
  },
  {
    id: 1,
    radius: 20,
    score: 4,
    bodyColor: '#ef4444',
    innerColor: '#fca5a5',
    accentColor: '#22c55e',
    cheekColor: '#fee2e2',
    faceType: 'happy',
    decorType: 'seeds'
  },
  {
    id: 2,
    radius: 26,
    score: 8,
    bodyColor: '#7c3aed',
    innerColor: '#c4b5fd',
    accentColor: '#4ade80',
    cheekColor: '#ede9fe',
    faceType: 'wink',
    decorType: 'cluster'
  },
  {
    id: 3,
    radius: 32,
    score: 16,
    bodyColor: '#facc15',
    innerColor: '#fef08a',
    accentColor: '#16a34a',
    cheekColor: '#fef9c3',
    faceType: 'cute',
    decorType: 'citrus'
  },
  {
    id: 4,
    radius: 38,
    score: 32,
    bodyColor: '#84cc16',
    innerColor: '#bef264',
    accentColor: '#78350f',
    cheekColor: '#ecfccb',
    faceType: 'happy',
    decorType: 'kiwi'
  },
  {
    id: 5,
    radius: 45,
    score: 64,
    bodyColor: '#f97316',
    innerColor: '#fdba74',
    accentColor: '#16a34a',
    cheekColor: '#ffedd5',
    faceType: 'cool',
    decorType: 'orange'
  },
  {
    id: 6,
    radius: 53,
    score: 128,
    bodyColor: '#dc2626',
    innerColor: '#f87171',
    accentColor: '#22c55e',
    cheekColor: '#fecaca',
    faceType: 'happy',
    decorType: 'apple'
  },
  {
    id: 7,
    radius: 61,
    score: 256,
    bodyColor: '#fb7185',
    innerColor: '#fbcfe8',
    accentColor: '#f59e0b',
    cheekColor: '#ffe4e6',
    faceType: 'cute',
    decorType: 'peach'
  },
  {
    id: 8,
    radius: 70,
    score: 512,
    bodyColor: '#78350f',
    innerColor: '#b45309',
    accentColor: '#fef3c7',
    cheekColor: '#fde68a',
    faceType: 'cool',
    decorType: 'coconut'
  },
  {
    id: 9,
    radius: 80,
    score: 1024,
    bodyColor: '#bef264',
    innerColor: '#ecfccb',
    accentColor: '#65a30d',
    cheekColor: '#f7fee7',
    faceType: 'wink',
    decorType: 'melon'
  },
  {
    id: 10,
    radius: 92,
    score: 2048,
    bodyColor: '#15803d',
    innerColor: '#4ade80',
    accentColor: '#052e16',
    cheekColor: '#bbf7d0',
    faceType: 'king',
    decorType: 'watermelon'
  }
];

const SPAWN_WEIGHTS = [30, 26, 22, 14, 8];

export function pickRandomSpawnTier() {
  const total = SPAWN_WEIGHTS.reduce((sum, w) => sum + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i <= SPAWN_MAX_TIER; i++) {
    r -= SPAWN_WEIGHTS[i];
    if (r <= 0) return i;
  }
  return 0;
}
