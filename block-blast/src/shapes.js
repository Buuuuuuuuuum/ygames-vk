export const BOARD_SIZE = 8;

export const SHAPES = [
  // Single & small lines
  { matrix: [[1]], weight: 4 },
  { matrix: [[1, 1]], weight: 6 },
  { matrix: [[1], [1]], weight: 6 },
  { matrix: [[1, 1, 1]], weight: 7 },
  { matrix: [[1], [1], [1]], weight: 7 },
  { matrix: [[1, 1, 1, 1]], weight: 5 },
  { matrix: [[1], [1], [1], [1]], weight: 5 },
  { matrix: [[1, 1, 1, 1, 1]], weight: 3 },
  { matrix: [[1], [1], [1], [1], [1]], weight: 3 },

  // Squares & rectangles
  { matrix: [[1, 1], [1, 1]], weight: 8 },
  { matrix: [[1, 1, 1], [1, 1, 1]], weight: 3 },
  { matrix: [[1, 1], [1, 1], [1, 1]], weight: 3 },
  { matrix: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], weight: 3 },

  // Small L-corners (2x2)
  { matrix: [[1, 0], [1, 1]], weight: 5 },
  { matrix: [[0, 1], [1, 1]], weight: 5 },
  { matrix: [[1, 1], [1, 0]], weight: 5 },
  { matrix: [[1, 1], [0, 1]], weight: 5 },

  // Large L-corners (3x3)
  { matrix: [[1, 0, 0], [1, 0, 0], [1, 1, 1]], weight: 3 },
  { matrix: [[0, 0, 1], [0, 0, 1], [1, 1, 1]], weight: 3 },
  { matrix: [[1, 1, 1], [1, 0, 0], [1, 0, 0]], weight: 3 },
  { matrix: [[1, 1, 1], [0, 0, 1], [0, 0, 1]], weight: 3 },

  // T-shapes
  { matrix: [[1, 1, 1], [0, 1, 0]], weight: 4 },
  { matrix: [[0, 1, 0], [1, 1, 1]], weight: 4 },
  { matrix: [[1, 0], [1, 1], [1, 0]], weight: 4 },
  { matrix: [[0, 1], [1, 1], [0, 1]], weight: 4 },

  // S / Z shapes
  { matrix: [[1, 1, 0], [0, 1, 1]], weight: 3 },
  { matrix: [[0, 1, 1], [1, 1, 0]], weight: 3 },
  { matrix: [[1, 0], [1, 1], [0, 1]], weight: 3 },
  { matrix: [[0, 1], [1, 1], [1, 0]], weight: 3 }
];

export function canPlaceMatrix(board, matrix, startRow, startCol) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  if (startRow < 0 || startCol < 0 || startRow + rows > BOARD_SIZE || startCol + cols > BOARD_SIZE) {
    return false;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (matrix[r][c] && board[startRow + r][startCol + c] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function canFitAnywhere(board, matrix) {
  const maxR = BOARD_SIZE - matrix.length;
  const maxC = BOARD_SIZE - matrix[0].length;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlaceMatrix(board, matrix, r, c)) {
        return true;
      }
    }
  }
  return false;
}

function pickWeightedShape(pool) {
  let total = 0;
  for (const s of pool) total += s.weight;
  let roll = Math.random() * total;
  for (const s of pool) {
    roll -= s.weight;
    if (roll <= 0) return s;
  }
  return pool[0];
}

export function createPiece(shape, colorCount = 7) {
  let cells = 0;
  for (const row of shape.matrix) {
    for (const v of row) {
      if (v) cells++;
    }
  }
  return {
    matrix: shape.matrix.map((row) => [...row]),
    rows: shape.matrix.length,
    cols: shape.matrix[0].length,
    cells,
    colorIdx: Math.floor(Math.random() * colorCount)
  };
}

/**
 * Generates a tray of `count` pieces. Guarantees at least 1–2 pieces fit on the current board
 * whenever any valid shape fits, keeping the game fair and rewarding.
 */
export function generateTray(board, count = 3, colorCount = 7) {
  const fitting = SHAPES.filter((s) => canFitAnywhere(board, s.matrix));
  const tray = [];

  for (let i = 0; i < count; i++) {
    if (fitting.length > 0 && i < 2) {
      tray.push(createPiece(pickWeightedShape(fitting), colorCount));
    } else if (fitting.length > 0 && Math.random() < 0.75) {
      tray.push(createPiece(pickWeightedShape(fitting), colorCount));
    } else {
      tray.push(createPiece(pickWeightedShape(SHAPES), colorCount));
    }
  }
  return tray;
}

export function generateSafeTray(board, count = 3, colorCount = 7) {
  const smallPool = SHAPES.slice(0, 10).filter((s) => canFitAnywhere(board, s.matrix));
  const pool = smallPool.length > 0 ? smallPool : SHAPES.filter((s) => canFitAnywhere(board, s.matrix));
  const tray = [];
  for (let i = 0; i < count; i++) {
    const picked = pool.length > 0 ? pickWeightedShape(pool) : SHAPES[0];
    tray.push(createPiece(picked, colorCount));
  }
  return tray;
}

export function createEmptyBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
}

export function createAdventureBoard(level, colorCount = 7) {
  const board = createEmptyBoard();
  const targetGems = Math.min(20, 5 + level);
  const prefillCount = Math.min(18, 6 + level * 2);

  // Pick random positions avoiding completely filling a full row/col at start
  const coords = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      coords.push([r, c]);
    }
  }
  for (let i = coords.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [coords[i], coords[j]] = [coords[j], coords[i]];
  }

  let placed = 0;
  let gemsPlaced = 0;
  const maxRowFill = 5;

  for (const [r, c] of coords) {
    if (placed >= prefillCount) break;
    const rowFill = board[r].filter(Boolean).length;
    if (rowFill >= maxRowFill) continue;

    const hasGem = gemsPlaced < Math.min(targetGems, Math.ceil(targetGems * 0.65));
    board[r][c] = {
      colorIdx: Math.floor(Math.random() * colorCount),
      gem: hasGem
    };
    placed++;
    if (hasGem) gemsPlaced++;
  }

  return { board, targetGems };
}
