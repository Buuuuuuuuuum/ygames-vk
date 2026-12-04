export const GRID_ROWS = 14;
export const GRID_COLS_EVEN = 11;
export const GRID_COLS_ODD = 10;
export const DANGER_ROW = 12;
export const MAX_COLORS = 6;

export function colsInRow(row) {
  return row % 2 === 0 ? GRID_COLS_EVEN : GRID_COLS_ODD;
}

export function createEmptyGrid() {
  return Array.from({ length: GRID_ROWS }, (_, r) => Array(colsInRow(r)).fill(-1));
}

export function isValidCell(row, col) {
  return row >= 0 && row < GRID_ROWS && col >= 0 && col < colsInRow(row);
}

export function getHexNeighbors(row, col) {
  const neighbors = [];
  const isEven = row % 2 === 0;
  const offsets = isEven
    ? [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0]
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1]
      ];

  for (const [dr, dc] of offsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (isValidCell(nr, nc)) {
      neighbors.push([nr, nc]);
    }
  }
  return neighbors;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function findAnchoredCells(grid) {
  const anchored = Array.from({ length: GRID_ROWS }, (_, r) => Array(colsInRow(r)).fill(false));
  const queue = [];

  for (let c = 0; c < colsInRow(0); c++) {
    if (grid[0][c] >= 0) {
      anchored[0][c] = true;
      queue.push([0, c]);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const [r, c] = queue[head++];
    for (const [nr, nc] of getHexNeighbors(r, c)) {
      if (!anchored[nr][nc] && grid[nr][nc] >= 0) {
        anchored[nr][nc] = true;
        queue.push([nr, nc]);
      }
    }
  }

  return anchored;
}

export function pruneFloating(grid) {
  const anchored = findAnchoredCells(grid);
  for (let r = 0; r < GRID_ROWS; r++) {
    const cols = colsInRow(r);
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] >= 0 && !anchored[r][c]) {
        grid[r][c] = -1;
      }
    }
  }
}

const PATTERNS = ['honeycomb', 'pyramid', 'diamond', 'arches', 'waves', 'clusters'];

function buildMask(pattern, depth, rng) {
  const mask = Array.from({ length: GRID_ROWS }, (_, r) => Array(colsInRow(r)).fill(false));

  if (pattern === 'pyramid') {
    const rows = Math.min(8, Math.max(5, depth));
    for (let r = 0; r < rows; r++) {
      const cols = colsInRow(r);
      const trim = Math.floor(r * 0.65);
      for (let c = trim; c < cols - trim; c++) {
        mask[r][c] = true;
      }
    }
  } else if (pattern === 'diamond') {
    const rows = Math.min(8, Math.max(6, depth + 1));
    const mid = Math.floor(rows / 2) - 1;
    for (let r = 0; r < rows; r++) {
      const cols = colsInRow(r);
      const dist = r <= mid ? Math.max(0, mid - r) : r - mid;
      const trim = r === 0 ? 1 : Math.min(Math.floor(cols / 2) - 1, dist);
      for (let c = trim; c < cols - trim; c++) {
        mask[r][c] = true;
      }
    }
  } else if (pattern === 'arches') {
    const rows = Math.min(8, Math.max(6, depth + 1));
    const archCount = rng() < 0.5 ? 2 : 3;
    for (let r = 0; r < rows; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (r <= 1) {
          mask[r][c] = true;
        } else if (archCount === 2) {
          const isGap = (c === 2 || c === 3 || c === cols - 3 || c === cols - 4) && r >= 2 && r < rows - 1;
          const isTipTrim = r === rows - 1 && (c === 2 || c === 3 || c === cols - 3 || c === cols - 4);
          mask[r][c] = !isGap && !isTipTrim;
        } else {
          const isGap = (c === 2 || c === 5 || c === 8) && r >= 2;
          mask[r][c] = !isGap;
        }
      }
    }
  } else if (pattern === 'waves') {
    const rows = Math.min(8, Math.max(5, depth));
    const phase = rng() * Math.PI * 2;
    for (let c = 0; c < GRID_COLS_EVEN; c++) {
      const waveDepth = rows - 1 + Math.round(Math.sin(c * 0.72 + phase) * 1.4);
      for (let r = 0; r <= Math.min(8, Math.max(2, waveDepth)); r++) {
        if (c < colsInRow(r)) {
          mask[r][c] = true;
        }
      }
    }
    // Ensure solid row 0 anchor
    for (let c = 0; c < GRID_COLS_EVEN; c++) mask[0][c] = true;
  } else if (pattern === 'clusters') {
    const rows = Math.min(8, Math.max(5, depth));
    for (let r = 0; r < rows; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (r <= 1) {
          mask[r][c] = true;
        } else {
          const pocket = (r + c) % 4 === 0 && r < rows - 1 && rng() < 0.55;
          mask[r][c] = !pocket;
        }
      }
    }
  } else {
    // honeycomb
    const rows = Math.min(8, Math.max(5, depth));
    for (let r = 0; r < rows; r++) {
      const cols = colsInRow(r);
      for (let c = 0; c < cols; c++) {
        if (r === rows - 1 && c % 2 === 1) continue;
        mask[r][c] = true;
      }
    }
  }

  return mask;
}

function populateGridFromMask(mask, numColors, pattern, levelNum, rng) {
  const grid = createEmptyGrid();
  const symmetric = pattern === 'pyramid' || pattern === 'diamond' || pattern === 'arches' || rng() < 0.45;
  const clusterBias = Math.max(0.46, 0.72 - Math.min(0.24, levelNum * 0.005));
  const wavePhase = rng() * Math.PI * 2;

  for (let r = 0; r < GRID_ROWS; r++) {
    const cols = colsInRow(r);
    for (let c = 0; c < cols; c++) {
      if (!mask[r][c]) continue;
      if (symmetric && c > Math.floor((cols - 1) / 2)) {
        const mirrorC = cols - 1 - c;
        if (mask[r][mirrorC] && grid[r][mirrorC] >= 0) {
          grid[r][c] = grid[r][mirrorC];
          continue;
        }
      }

      if (pattern === 'waves') {
        const band = Math.floor(r * 0.8 + c * 0.45 + Math.sin(c * 0.6 + wavePhase) * 1.1);
        const baseColor = ((band % numColors) + numColors) % numColors;
        if (rng() < 0.78) {
          grid[r][c] = baseColor;
          continue;
        }
      }

      const neighborColors = [];
      for (const [nr, nc] of getHexNeighbors(r, c)) {
        if (grid[nr][nc] >= 0) neighborColors.push(grid[nr][nc]);
      }

      if (neighborColors.length > 0 && rng() < clusterBias) {
        grid[r][c] = neighborColors[Math.floor(rng() * neighborColors.length)];
      } else {
        grid[r][c] = Math.floor(rng() * numColors);
      }
    }
  }

  pruneFloating(grid);

  // Guarantee every color 0..numColors-1 appears in at least 3 cells if space allows
  const counts = Array(numColors).fill(0);
  const occupied = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < colsInRow(r); c++) {
      if (grid[r][c] >= 0) {
        counts[grid[r][c]]++;
        occupied.push([r, c]);
      }
    }
  }

  for (let color = 0; color < numColors; color++) {
    let guard = 0;
    while (counts[color] < 3 && occupied.length >= numColors * 3 && guard++ < 40) {
      const idx = Math.floor(rng() * occupied.length);
      const [rr, cc] = occupied[idx];
      const prev = grid[rr][cc];
      if (prev !== color && counts[prev] > 4) {
        grid[rr][cc] = color;
        counts[prev]--;
        counts[color]++;
      }
    }
  }

  return grid;
}

function countBubbles(grid) {
  let count = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < colsInRow(r); c++) {
      if (grid[r][c] >= 0) count++;
    }
  }
  return count;
}

function buildLevelData({ seed, levelNum, isDaily, dateKey, numColors, depth, pattern }) {
  const rng = mulberry32(seed);
  const mask = buildMask(pattern, depth, rng);
  const grid = populateGridFromMask(mask, numColors, pattern, levelNum, rng);
  const bubbleCount = countBubbles(grid);

  const shotsLimit = Math.max(
    22,
    Math.min(48, Math.round(bubbleCount * 0.56 + 11 - Math.min(4.5, levelNum * 0.08)))
  );

  const star1 = Math.max(120, Math.round(bubbleCount * 10));
  const star2 = Math.round(bubbleCount * 26 + 180);
  const star3 = Math.round(bubbleCount * 42 + 420);

  return {
    level: levelNum,
    isDaily,
    date: dateKey || '',
    pattern,
    numColors,
    bubbleCount,
    shotsLimit,
    starThresholds: [star1, star2, star3],
    grid
  };
}

export function getLevelColorCount(levelNum) {
  if (levelNum <= 3) return 3;
  if (levelNum <= 10) return 4;
  if (levelNum <= 24) return 5;
  return 6;
}

export function generateLevel(levelNum) {
  const lv = Math.max(1, Math.floor(Number(levelNum) || 1));
  const numColors = getLevelColorCount(lv);
  const depth = Math.min(8, 5 + Math.floor((lv - 1) / 9));
  const pattern = PATTERNS[(lv - 1) % PATTERNS.length];
  const seed = hashString(`neon_bubble_level_${lv}_v1`);

  return buildLevelData({
    seed,
    levelNum: lv,
    isDaily: false,
    dateKey: '',
    numColors,
    depth,
    pattern
  });
}

export function generateDailyLevel(dateKey) {
  const cleanDate = String(dateKey || '2026-01-01');
  const seed = hashString(`neon_bubble_daily_${cleanDate}_v1`);
  const rng = mulberry32(seed ^ 0x9e3779b9);
  const pattern = PATTERNS[Math.floor(rng() * PATTERNS.length)];
  const numColors = rng() < 0.45 ? 5 : 6;
  const depth = 6 + Math.floor(rng() * 2);

  return buildLevelData({
    seed,
    levelNum: 0,
    isDaily: true,
    dateKey: cleanDate,
    numColors,
    depth,
    pattern
  });
}
