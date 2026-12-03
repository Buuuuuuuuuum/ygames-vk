export const LIQUID_COLORS = [
  { top: '#fb7185', mid: '#e11d48', bottom: '#9f1239', glow: 'rgba(244, 63, 94, 0.55)' },   // 0 Ruby Rose
  { top: '#60a5fa', mid: '#2563eb', bottom: '#1e40af', glow: 'rgba(59, 130, 246, 0.55)' },  // 1 Cobalt Azure
  { top: '#34d399', mid: '#10b981', bottom: '#047857', glow: 'rgba(16, 185, 129, 0.55)' },  // 2 Emerald Jade
  { top: '#fde047', mid: '#eab308', bottom: '#a16207', glow: 'rgba(250, 204, 21, 0.55)' },  // 3 Amber Gold
  { top: '#c084fc', mid: '#9333ea', bottom: '#6b21a8', glow: 'rgba(168, 85, 247, 0.55)' },  // 4 Royal Violet
  { top: '#f472b6', mid: '#ec4899', bottom: '#be185d', glow: 'rgba(236, 72, 153, 0.55)' },  // 5 Sakura Pink
  { top: '#22d3ee', mid: '#06b6d4', bottom: '#0e7490', glow: 'rgba(6, 182, 212, 0.55)' },   // 6 Aqua Cyan
  { top: '#fb923c', mid: '#ea580c', bottom: '#9a3412', glow: 'rgba(249, 115, 22, 0.55)' },  // 7 Tangerine
  { top: '#a3e635', mid: '#65a30d', bottom: '#3f6212', glow: 'rgba(132, 204, 22, 0.55)' },  // 8 Citrus Lime
  { top: '#f1f5f9', mid: '#cbd5e1', bottom: '#64748b', glow: 'rgba(226, 232, 240, 0.55)' }  // 9 Glacier Pearl
];

export const THEMES = {
  zen: {
    id: 'zen',
    milestone: 1,
    swatches: ['#10b981', '#22d3ee', '#fde047'],
    bgTop: '#0d2621',
    bgMid: '#133a31',
    bgBottom: '#081714',
    ambientColor: 'rgba(110, 231, 183, 0.14)',
    glassStroke: 'rgba(209, 250, 229, 0.48)',
    glassInner: 'rgba(255, 255, 255, 0.05)',
    selectGlow: '#34d399',
    capFill: '#fbbf24',
    capRim: '#fef08a'
  },
  ocean: {
    id: 'ocean',
    milestone: 5,
    swatches: ['#2563eb', '#06b6d4', '#38bdf8'],
    bgTop: '#081b38',
    bgMid: '#0f305e',
    bgBottom: '#050e20',
    ambientColor: 'rgba(56, 189, 248, 0.16)',
    glassStroke: 'rgba(186, 230, 253, 0.5)',
    glassInner: 'rgba(186, 230, 253, 0.06)',
    selectGlow: '#38bdf8',
    capFill: '#38bdf8',
    capRim: '#e0f2fe'
  },
  sunset: {
    id: 'sunset',
    milestone: 12,
    swatches: ['#f97316', '#ec4899', '#facc15'],
    bgTop: '#2b0f35',
    bgMid: '#521b3f',
    bgBottom: '#1a0721',
    ambientColor: 'rgba(251, 146, 60, 0.16)',
    glassStroke: 'rgba(254, 215, 170, 0.5)',
    glassInner: 'rgba(255, 237, 213, 0.06)',
    selectGlow: '#fb923c',
    capFill: '#f59e0b',
    capRim: '#fef3c7'
  },
  crystal: {
    id: 'crystal',
    milestone: 25,
    swatches: ['#8b5cf6', '#f472b6', '#e2e8f0'],
    bgTop: '#130f2e',
    bgMid: '#241b54',
    bgBottom: '#09071a',
    ambientColor: 'rgba(196, 181, 253, 0.18)',
    glassStroke: 'rgba(233, 213, 255, 0.56)',
    glassInner: 'rgba(233, 213, 255, 0.07)',
    selectGlow: '#c084fc',
    capFill: '#e879f9',
    capRim: '#fae8ff'
  }
};

export const THEME_IDS = Object.keys(THEMES);

export const SHAPES = {
  classic: { id: 'classic', milestone: 1 },
  potion: { id: 'potion', milestone: 10 },
  crystal: { id: 'crystal', milestone: 20 },
  amphora: { id: 'amphora', milestone: 30 }
};

export const SHAPE_IDS = Object.keys(SHAPES);

export function getTheme(id) {
  return THEMES[id] || THEMES.zen;
}

export function getShape(id) {
  return SHAPES[id] || SHAPES.classic;
}

export function applyDomTheme(id) {
  const valid = THEMES[id] ? id : 'zen';
  document.body.setAttribute('data-theme', valid);
  return valid;
}
