export const THEMES = {
  neon: {
    id: 'neon',
    free: true,
    boardBg: 'rgba(15, 18, 45, 0.92)',
    boardBorder: 'rgba(99, 102, 241, 0.55)',
    cellBg: 'rgba(30, 36, 78, 0.85)',
    cellBorder: 'rgba(129, 140, 248, 0.16)',
    trayBg: 'rgba(15, 18, 45, 0.58)',
    trayBorder: 'rgba(129, 140, 248, 0.28)',
    highlightLine: 'rgba(250, 204, 21, 0.34)',
    highlightBorder: '#fde047',
    popupColor: '#fde047',
    blocks: [
      { base: '#06b6d4', light: '#67e8f9', dark: '#0e7490', glow: 'rgba(6, 182, 212, 0.55)' },
      { base: '#f43f5e', light: '#fda4af', dark: '#be123c', glow: 'rgba(244, 63, 94, 0.55)' },
      { base: '#f59e0b', light: '#fde047', dark: '#b45309', glow: 'rgba(245, 158, 11, 0.55)' },
      { base: '#22c55e', light: '#86efac', dark: '#15803d', glow: 'rgba(34, 197, 94, 0.55)' },
      { base: '#a855f7', light: '#d8b4fe', dark: '#7e22ce', glow: 'rgba(168, 85, 247, 0.55)' },
      { base: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', glow: 'rgba(59, 130, 246, 0.55)' },
      { base: '#fb923c', light: '#fed7aa', dark: '#c2410c', glow: 'rgba(251, 146, 60, 0.55)' }
    ]
  },
  wood: {
    id: 'wood',
    free: false,
    boardBg: 'rgba(56, 29, 13, 0.94)',
    boardBorder: 'rgba(217, 119, 6, 0.6)',
    cellBg: 'rgba(84, 46, 22, 0.88)',
    cellBorder: 'rgba(245, 158, 11, 0.2)',
    trayBg: 'rgba(46, 22, 10, 0.6)',
    trayBorder: 'rgba(245, 158, 11, 0.3)',
    highlightLine: 'rgba(253, 224, 71, 0.35)',
    highlightBorder: '#fef08a',
    popupColor: '#fde047',
    blocks: [
      { base: '#d97706', light: '#fcd34d', dark: '#92400e', glow: 'rgba(217, 119, 6, 0.45)' },
      { base: '#16a34a', light: '#86efac', dark: '#166534', glow: 'rgba(22, 163, 74, 0.45)' },
      { base: '#dc2626', light: '#fca5a5', dark: '#991b1b', glow: 'rgba(220, 38, 38, 0.45)' },
      { base: '#0284c7', light: '#7dd3fc', dark: '#075985', glow: 'rgba(2, 132, 199, 0.45)' },
      { base: '#eab308', light: '#fef08a', dark: '#a16207', glow: 'rgba(234, 179, 8, 0.45)' },
      { base: '#9333ea', light: '#d8b4fe', dark: '#581c87', glow: 'rgba(147, 51, 234, 0.45)' },
      { base: '#ea580c', light: '#fdba74', dark: '#9a3412', glow: 'rgba(234, 88, 12, 0.45)' }
    ]
  },
  candy: {
    id: 'candy',
    free: false,
    boardBg: 'rgba(255, 255, 255, 0.88)',
    boardBorder: 'rgba(236, 72, 153, 0.45)',
    cellBg: 'rgba(252, 231, 243, 0.92)',
    cellBorder: 'rgba(236, 72, 153, 0.2)',
    trayBg: 'rgba(255, 255, 255, 0.72)',
    trayBorder: 'rgba(236, 72, 153, 0.28)',
    highlightLine: 'rgba(244, 63, 94, 0.25)',
    highlightBorder: '#fb7185',
    popupColor: '#be185d',
    blocks: [
      { base: '#ec4899', light: '#f9a8d4', dark: '#9d174d', glow: 'rgba(236, 72, 153, 0.4)' },
      { base: '#38bdf8', light: '#bae6fd', dark: '#0369a1', glow: 'rgba(56, 189, 248, 0.4)' },
      { base: '#fb923c', light: '#fed7aa', dark: '#c2410c', glow: 'rgba(251, 146, 60, 0.4)' },
      { base: '#4ade80', light: '#bbf7d0', dark: '#15803d', glow: 'rgba(74, 222, 128, 0.4)' },
      { base: '#c084fc', light: '#e9d5ff', dark: '#7e22ce', glow: 'rgba(192, 132, 252, 0.4)' },
      { base: '#facc15', light: '#fef08a', dark: '#a16207', glow: 'rgba(250, 204, 21, 0.4)' },
      { base: '#f43f5e', light: '#fda4af', dark: '#be123c', glow: 'rgba(244, 63, 94, 0.4)' }
    ]
  },
  royal: {
    id: 'royal',
    free: false,
    boardBg: 'rgba(30, 8, 54, 0.94)',
    boardBorder: 'rgba(250, 204, 21, 0.55)',
    cellBg: 'rgba(54, 18, 94, 0.88)',
    cellBorder: 'rgba(250, 204, 21, 0.16)',
    trayBg: 'rgba(30, 8, 54, 0.65)',
    trayBorder: 'rgba(250, 204, 21, 0.3)',
    highlightLine: 'rgba(250, 204, 21, 0.35)',
    highlightBorder: '#facc15',
    popupColor: '#facc15',
    blocks: [
      { base: '#facc15', light: '#fef08a', dark: '#a16207', glow: 'rgba(250, 204, 21, 0.55)' },
      { base: '#a855f7', light: '#e9d5ff', dark: '#6b21a8', glow: 'rgba(168, 85, 247, 0.55)' },
      { base: '#06b6d4', light: '#a5f3fc', dark: '#0e7490', glow: 'rgba(6, 182, 212, 0.55)' },
      { base: '#e11d48', light: '#fda4af', dark: '#9f1239', glow: 'rgba(225, 29, 72, 0.55)' },
      { base: '#10b981', light: '#a7f3d0', dark: '#047857', glow: 'rgba(16, 185, 129, 0.55)' },
      { base: '#3b82f6', light: '#bfdbfe', dark: '#1d4ed8', glow: 'rgba(59, 130, 246, 0.55)' },
      { base: '#f97316', light: '#fed7aa', dark: '#c2410c', glow: 'rgba(249, 115, 22, 0.55)' }
    ]
  }
};

export const THEME_LIST = Object.values(THEMES);

export function getTheme(id) {
  return THEMES[id] || THEMES.neon;
}
