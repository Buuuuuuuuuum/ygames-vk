export const BUBBLE_COLORS = [
  {
    id: 0,
    name: 'cyan',
    light: '#b8fbff',
    mid: '#00e5ff',
    dark: '#007299',
    glow: 'rgba(0, 229, 255, 0.62)',
    symbol: 'diamond'
  },
  {
    id: 1,
    name: 'magenta',
    light: '#ffc4df',
    mid: '#ff2a85',
    dark: '#9e0b4a',
    glow: 'rgba(255, 42, 133, 0.62)',
    symbol: 'triangle'
  },
  {
    id: 2,
    name: 'lime',
    light: '#c4ffd8',
    mid: '#2ef26e',
    dark: '#0b8535',
    glow: 'rgba(46, 242, 110, 0.62)',
    symbol: 'ring'
  },
  {
    id: 3,
    name: 'gold',
    light: '#fff4b3',
    mid: '#ffcb1f',
    dark: '#a16207',
    glow: 'rgba(255, 203, 31, 0.62)',
    symbol: 'star'
  },
  {
    id: 4,
    name: 'violet',
    light: '#ebd4ff',
    mid: '#a855f7',
    dark: '#5b21b6',
    glow: 'rgba(168, 85, 247, 0.62)',
    symbol: 'hex'
  },
  {
    id: 5,
    name: 'orange',
    light: '#ffd1bd',
    mid: '#ff5e26',
    dark: '#9a2f0c',
    glow: 'rgba(255, 94, 38, 0.62)',
    symbol: 'cross'
  }
];

export const THEMES = {
  cyber: {
    id: 'cyber',
    milestone: 1,
    swatches: ['#00e5ff', '#ff2a85', '#a855f7'],
    bgTop: '#080e24',
    bgMid: '#111d42',
    bgBottom: '#050814',
    gridLine: 'rgba(56, 189, 248, 0.08)',
    wallGlow: '#22d3ee',
    cannonCore: '#22d3ee',
    cannonBase: '#162447',
    cannonRim: '#67e8f9',
    dangerColor: '#f43f5e',
    ambientColor: 'rgba(34, 211, 238, 0.16)',
    bucketStroke: 'rgba(56, 189, 248, 0.48)'
  },
  ocean: {
    id: 'ocean',
    milestone: 6,
    swatches: ['#0ea5e9', '#2dd4bf', '#38bdf8'],
    bgTop: '#05152c',
    bgMid: '#0d2e59',
    bgBottom: '#030b18',
    gridLine: 'rgba(125, 211, 252, 0.09)',
    wallGlow: '#38bdf8',
    cannonCore: '#38bdf8',
    cannonBase: '#0b254a',
    cannonRim: '#bae6fd',
    dangerColor: '#fb7185',
    ambientColor: 'rgba(56, 189, 248, 0.18)',
    bucketStroke: 'rgba(56, 189, 248, 0.5)'
  },
  sunset: {
    id: 'sunset',
    milestone: 14,
    swatches: ['#f97316', '#ec4899', '#facc15'],
    bgTop: '#260b36',
    bgMid: '#4f1747',
    bgBottom: '#13051e',
    gridLine: 'rgba(251, 146, 60, 0.09)',
    wallGlow: '#fb923c',
    cannonCore: '#fb923c',
    cannonBase: '#3d123a',
    cannonRim: '#fed7aa',
    dangerColor: '#ef4444',
    ambientColor: 'rgba(251, 146, 60, 0.18)',
    bucketStroke: 'rgba(251, 146, 60, 0.5)'
  },
  galaxy: {
    id: 'galaxy',
    milestone: 24,
    swatches: ['#a855f7', '#ec4899', '#38bdf8'],
    bgTop: '#110a29',
    bgMid: '#241452',
    bgBottom: '#070414',
    gridLine: 'rgba(192, 132, 252, 0.09)',
    wallGlow: '#c084fc',
    cannonCore: '#c084fc',
    cannonBase: '#1d1245',
    cannonRim: '#e9d5ff',
    dangerColor: '#fb7185',
    ambientColor: 'rgba(192, 132, 252, 0.2)',
    bucketStroke: 'rgba(192, 132, 252, 0.52)'
  }
};

export const THEME_IDS = Object.keys(THEMES);

export function getTheme(id) {
  return THEMES[id] || THEMES.cyber;
}

export function applyDomTheme(id) {
  const valid = THEMES[id] ? id : 'cyber';
  if (typeof document !== 'undefined') {
    document.body.setAttribute('data-theme', valid);
  }
  return valid;
}
