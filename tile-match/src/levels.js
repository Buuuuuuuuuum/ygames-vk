export const TILE_SYMBOLS = [
  'sakura',
  'cherry',
  'star',
  'moon',
  'gem',
  'potion',
  'coin',
  'leaf',
  'sun',
  'crown',
  'strawberry',
  'shell',
  'lantern',
  'butterfly',
  'clover'
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function isTileBlocked(tile, tiles) {
  for (let i = 0; i < tiles.length; i++) {
    const other = tiles[i];
    if (other === tile) continue;
    if (
      other.z > tile.z &&
      Math.abs(other.col - tile.col) < 0.95 &&
      Math.abs(other.row - tile.row) < 0.95
    ) {
      return true;
    }
  }
  return false;
}

export function getFreeTiles(tiles) {
  const free = [];
  for (let i = 0; i < tiles.length; i++) {
    if (!isTileBlocked(tiles[i], tiles)) {
      free.push(tiles[i]);
    }
  }
  return free;
}

function hasSameLayerOverlap(positions, candidate) {
  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];
    if (
      p.z === candidate.z &&
      Math.abs(p.col - candidate.col) < 0.95 &&
      Math.abs(p.row - candidate.row) < 0.95
    ) {
      return true;
    }
  }
  return false;
}

function addUniqueLayerPositions(target, candidates) {
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (!hasSameLayerOverlap(target, c)) {
      target.push({ col: c.col, row: c.row, z: c.z });
    }
  }
}

function makeRectLayer(cols, rows, z, offsetCol = 0, offsetRow = 0, skipFn = null) {
  const out = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (skipFn && skipFn(c, r, cols, rows)) continue;
      out.push({ col: c + offsetCol, row: r + offsetRow, z });
    }
  }
  return out;
}

function buildTemplatePositions(templateIdx, targetTriples) {
  const targetCount = targetTriples * 3;
  const positions = [];

  const arch = templateIdx % 10;

  if (arch === 0) {
    // Grand Pyramid
    addUniqueLayerPositions(positions, makeRectLayer(6, 5, 0, 0, 0));
    addUniqueLayerPositions(positions, makeRectLayer(5, 4, 1, 0.5, 0.5));
    addUniqueLayerPositions(positions, makeRectLayer(4, 3, 2, 1, 1));
    addUniqueLayerPositions(positions, makeRectLayer(3, 2, 3, 1.5, 1.5));
    addUniqueLayerPositions(positions, [{ col: 2, row: 2, z: 4 }, { col: 3, row: 2, z: 4 }]);
  } else if (arch === 1) {
    // Twin Pagodas
    addUniqueLayerPositions(positions, makeRectLayer(6, 5, 0, 0, 0, (c, r) => c === 2 && (r === 0 || r === 4)));
    addUniqueLayerPositions(positions, makeRectLayer(2, 4, 1, 0.5, 0.5));
    addUniqueLayerPositions(positions, makeRectLayer(2, 4, 1, 3.5, 0.5));
    addUniqueLayerPositions(positions, makeRectLayer(2, 2, 2, 0.5, 1.5));
    addUniqueLayerPositions(positions, makeRectLayer(2, 2, 2, 3.5, 1.5));
    addUniqueLayerPositions(positions, [{ col: 1, row: 2, z: 3 }, { col: 4, row: 2, z: 3 }]);
  } else if (arch === 2) {
    // Lotus Diamond
    addUniqueLayerPositions(positions, makeRectLayer(7, 5, 0, 0, 0, (c, r) => (c === 0 || c === 6) && (r === 0 || r === 4)));
    addUniqueLayerPositions(positions, makeRectLayer(5, 3, 1, 1, 1));
    addUniqueLayerPositions(positions, makeRectLayer(3, 2, 2, 2, 1.5));
    addUniqueLayerPositions(positions, [{ col: 2.5, row: 2, z: 3 }, { col: 3.5, row: 2, z: 3 }]);
  } else if (arch === 3) {
    // Fortress Crown
    addUniqueLayerPositions(positions, makeRectLayer(6, 6, 0, 0, 0, (c, r) => (c === 2 || c === 3) && (r === 2 || r === 3)));
    addUniqueLayerPositions(positions, makeRectLayer(4, 4, 1, 1, 1));
    addUniqueLayerPositions(positions, makeRectLayer(2, 2, 2, 2, 2));
    addUniqueLayerPositions(positions, [
      { col: 0.5, row: 0.5, z: 2 },
      { col: 4.5, row: 0.5, z: 2 },
      { col: 0.5, row: 4.5, z: 2 },
      { col: 4.5, row: 4.5, z: 2 }
    ]);
    addUniqueLayerPositions(positions, [{ col: 2.5, row: 2.5, z: 3 }]);
  } else if (arch === 4) {
    // Butterfly Wings
    addUniqueLayerPositions(positions, makeRectLayer(7, 5, 0, 0, 0, (c, r) => c === 3 && (r === 0 || r === 4)));
    addUniqueLayerPositions(positions, makeRectLayer(2, 3, 1, 0.5, 1));
    addUniqueLayerPositions(positions, makeRectLayer(2, 3, 1, 4.5, 1));
    addUniqueLayerPositions(positions, [{ col: 3, row: 1.5, z: 1 }, { col: 3, row: 2.5, z: 1 }]);
    addUniqueLayerPositions(positions, [{ col: 1, row: 2, z: 2 }, { col: 5, row: 2, z: 2 }, { col: 3, row: 2, z: 2 }]);
    addUniqueLayerPositions(positions, [{ col: 3, row: 2, z: 3 }]);
  } else if (arch === 5) {
    // Jade Bridge
    addUniqueLayerPositions(positions, makeRectLayer(7, 4, 0, 0, 0));
    addUniqueLayerPositions(positions, makeRectLayer(5, 3, 1, 1, 0.5));
    addUniqueLayerPositions(positions, makeRectLayer(3, 2, 2, 2, 1));
    addUniqueLayerPositions(positions, [{ col: 2.5, row: 1.5, z: 3 }, { col: 3.5, row: 1.5, z: 3 }]);
    addUniqueLayerPositions(positions, makeRectLayer(5, 1, 0, 1, 4));
  } else if (arch === 6) {
    // Imperial Cross
    addUniqueLayerPositions(positions, makeRectLayer(6, 6, 0, 0, 0, (c, r) => (c === 0 || c === 5) && (r === 0 || r === 5)));
    addUniqueLayerPositions(positions, makeRectLayer(4, 4, 1, 1, 1, (c, r) => (c === 0 || c === 3) && (r === 0 || r === 3)));
    addUniqueLayerPositions(positions, makeRectLayer(3, 3, 2, 1.5, 1.5));
    addUniqueLayerPositions(positions, [{ col: 2.5, row: 2.5, z: 3 }]);
  } else if (arch === 7) {
    // Stepped Terrace
    addUniqueLayerPositions(positions, makeRectLayer(6, 5, 0, 0, 0));
    addUniqueLayerPositions(positions, makeRectLayer(5, 4, 1, 0.5, 0));
    addUniqueLayerPositions(positions, makeRectLayer(4, 3, 2, 1, 0.5));
    addUniqueLayerPositions(positions, makeRectLayer(2, 2, 3, 2, 1));
    addUniqueLayerPositions(positions, [{ col: 2.5, row: 1.5, z: 4 }]);
  } else if (arch === 8) {
    // Turtle Classic
    addUniqueLayerPositions(positions, makeRectLayer(7, 5, 0, 0, 0, (c, r) => (c === 0 || c === 6) && (r !== 2)));
    addUniqueLayerPositions(positions, makeRectLayer(5, 5, 1, 1, 0, (c, r) => (c === 0 || c === 4) && (r === 0 || r === 4)));
    addUniqueLayerPositions(positions, makeRectLayer(3, 3, 2, 2, 1));
    addUniqueLayerPositions(positions, makeRectLayer(2, 2, 3, 2.5, 1.5));
    addUniqueLayerPositions(positions, [{ col: 3, row: 2, z: 4 }]);
  } else {
    // Starlight Citadel
    addUniqueLayerPositions(positions, makeRectLayer(6, 6, 0, 0, 0));
    addUniqueLayerPositions(positions, makeRectLayer(4, 4, 1, 1, 1));
    addUniqueLayerPositions(positions, makeRectLayer(3, 3, 2, 1.5, 1.5));
    addUniqueLayerPositions(positions, makeRectLayer(2, 2, 3, 2, 2));
    addUniqueLayerPositions(positions, [{ col: 2.5, row: 2.5, z: 4 }]);
  }

  // If more tiles needed for high levels, add extra upper/side tiles symmetrically
  if (positions.length < targetCount) {
    const extras = [];
    for (let z = 1; z <= 4; z++) {
      for (let r = 0.5; r <= 4.5; r += 1) {
        for (let c = 0.5; c <= 5.5; c += 1) {
          extras.push({ col: c, row: r, z });
        }
      }
    }
    for (let i = 0; i < extras.length && positions.length < targetCount; i++) {
      if (!hasSameLayerOverlap(positions, extras[i])) {
        positions.push(extras[i]);
      }
    }
  }

  // Trim from highest/outermost uncovered tiles first if oversized
  while (positions.length > targetCount) {
    positions.sort((a, b) => {
      if (a.z !== b.z) return b.z - a.z;
      const distA = Math.abs(a.col - 2.8) + Math.abs(a.row - 2.2);
      const distB = Math.abs(b.col - 2.8) + Math.abs(b.row - 2.2);
      return distB - distA;
    });
    positions.shift();
  }

  // Normalize bounding box to start at (0, 0)
  let minCol = Infinity;
  let minRow = Infinity;
  for (let i = 0; i < positions.length; i++) {
    if (positions[i].col < minCol) minCol = positions[i].col;
    if (positions[i].row < minRow) minRow = positions[i].row;
  }
  for (let i = 0; i < positions.length; i++) {
    positions[i].col = Math.round((positions[i].col - minCol) * 2) / 2;
    positions[i].row = Math.round((positions[i].row - minRow) * 2) / 2;
  }

  return positions;
}

function pickSpreadFreePosition(freeList, lastPos, rng) {
  if (freeList.length === 1) return freeList[0];
  if (!lastPos || rng() < 0.35) {
    return freeList[Math.floor(rng() * freeList.length)];
  }
  // Prefer a position well-separated from the previous tile of the same symbol
  let best = freeList[0];
  let bestScore = -1;
  const sampleCount = Math.min(freeList.length, 6);
  for (let i = 0; i < sampleCount; i++) {
    const cand = freeList[Math.floor(rng() * freeList.length)];
    const dist = Math.abs(cand.col - lastPos.col) + Math.abs(cand.row - lastPos.row) + (cand.z !== lastPos.z ? 1.5 : 0);
    if (dist > bestScore) {
      bestScore = dist;
      best = cand;
    }
  }
  return best;
}

/**
 * Reverse-peel triple placement with bounded virtual dock simulation.
 * Guarantees 100% mathematical solvability in a 7-slot dock and exact 3*k counts per symbol.
 */
export function assignSolvableSymbols(positions, symbolPool, rng, {
  maxOpenSyms = 3,
  maxSimDock = 5,
  openProb = 0.45,
  pureTriples = false
} = {}) {
  const total = positions.length;
  if (total === 0 || total % 3 !== 0) {
    throw new Error(`Invalid tile count (${total}); must be a positive multiple of 3.`);
  }

  const numTriples = total / 3;
  const triples = [];
  const pool = symbolPool.slice();
  shuffleInPlace(pool, rng);
  for (let i = 0; i < numTriples; i++) {
    triples.push(pool[i % pool.length]);
  }
  shuffleInPlace(triples, rng);

  const remaining = positions.map((p, idx) => ({
    col: p.col,
    row: p.row,
    z: p.z,
    _pid: idx
  }));

  const assigned = [];
  const lastPosBySym = new Map();

  if (pureTriples) {
    while (remaining.length > 0 && triples.length > 0) {
      const sym = triples.pop();
      for (let k = 0; k < 3; k++) {
        const free = getFreeTiles(remaining);
        const chosen = pickSpreadFreePosition(free, lastPosBySym.get(sym), rng);
        lastPosBySym.set(sym, chosen);
        const idx = remaining.indexOf(chosen);
        remaining.splice(idx, 1);
        assigned.push({
          col: chosen.col,
          row: chosen.row,
          z: chosen.z,
          symbol: sym
        });
      }
    }
    return assigned;
  }

  // Interleaved reverse-peel with virtual dock bound (never exceeds 6 < 7)
  // Track each open triple instance separately so duplicate symbols in `triples` never collide.
  const openTriples = [];
  let dockSlots = 0;

  const pickNewTriple = () => {
    // Prefer a symbol not currently open so triples stay nicely distinct
    const openSymSet = new Set(openTriples.map((o) => o.sym));
    const distinctIdx = triples.findIndex((s) => !openSymSet.has(s));
    const idx = distinctIdx !== -1 ? distinctIdx : triples.length - 1;
    const [sym] = triples.splice(idx, 1);
    return sym;
  };

  while (remaining.length > 0) {
    const free = getFreeTiles(remaining);

    const canOpenNew =
      triples.length > 0 &&
      openTriples.length < maxOpenSyms &&
      dockSlots + 1 <= maxSimDock;

    let sym;
    if (openTriples.length === 0) {
      sym = pickNewTriple();
      openTriples.push({ sym, count: 1 });
      dockSlots += 1;
    } else if (canOpenNew && rng() < openProb) {
      sym = pickNewTriple();
      openTriples.push({ sym, count: 1 });
      dockSlots += 1;
    } else {
      const pairs = openTriples.filter((o) => o.count === 2);
      const chosenOpen =
        pairs.length > 0 && (dockSlots >= maxSimDock - 1 || rng() < 0.65)
          ? pairs[Math.floor(rng() * pairs.length)]
          : openTriples[Math.floor(rng() * openTriples.length)];
      sym = chosenOpen.sym;
      chosenOpen.count += 1;
      if (chosenOpen.count >= 3) {
        openTriples.splice(openTriples.indexOf(chosenOpen), 1);
        dockSlots -= 2;
      } else {
        dockSlots += 1;
      }
    }

    const chosen = pickSpreadFreePosition(free, lastPosBySym.get(sym), rng);
    lastPosBySym.set(sym, chosen);
    const idx = remaining.indexOf(chosen);
    remaining.splice(idx, 1);
    assigned.push({
      col: chosen.col,
      row: chosen.row,
      z: chosen.z,
      symbol: sym
    });
  }

  return assigned;
}

/**
 * Reassigns existing remaining board symbols in a guaranteed-solvable peel order,
 * prioritizing matches for tiles currently sitting in the dock.
 */
export function safeShuffleRemaining(boardTiles, dockTiles, seed) {
  if (boardTiles.length < 2) return null;
  const rng = mulberry32(seed >>> 0);

  const boardCounts = new Map();
  for (const t of boardTiles) {
    boardCounts.set(t.symbol, (boardCounts.get(t.symbol) || 0) + 1);
  }

  const dockCounts = new Map();
  for (const t of dockTiles) {
    dockCounts.set(t.symbol, (dockCounts.get(t.symbol) || 0) + 1);
  }

  // Priority symbols already started in dock, followed by random remaining symbols
  const prioritySymbols = [];
  for (const [sym, cnt] of dockCounts.entries()) {
    const avail = boardCounts.get(sym) || 0;
    const take = Math.min(avail, 3 - (cnt % 3));
    for (let i = 0; i < take; i++) {
      prioritySymbols.push(sym);
    }
    if (take > 0) {
      boardCounts.set(sym, avail - take);
    }
  }

  const restSymbols = [];
  for (const [sym, cnt] of boardCounts.entries()) {
    for (let i = 0; i < cnt; i++) {
      restSymbols.push(sym);
    }
  }
  shuffleInPlace(restSymbols, rng);

  // Order slots by reverse-peel accessibility (free positions first)
  const remaining = boardTiles.map((t, idx) => ({
    col: t.col,
    row: t.row,
    z: t.z,
    _idx: idx
  }));
  const peelOrder = [];
  while (remaining.length > 0) {
    const free = getFreeTiles(remaining);
    const picked = free[Math.floor(rng() * free.length)];
    remaining.splice(remaining.indexOf(picked), 1);
    peelOrder.push(picked._idx);
  }

  // Group restSymbols by triples where possible so shuffle remains crisp and fair
  const restBySym = new Map();
  for (const s of restSymbols) {
    restBySym.set(s, (restBySym.get(s) || 0) + 1);
  }
  const orderedRest = [];
  const symsLeft = Array.from(restBySym.keys());
  shuffleInPlace(symsLeft, rng);
  for (const s of symsLeft) {
    const n = restBySym.get(s);
    for (let i = 0; i < n; i++) orderedRest.push(s);
  }

  const finalSymbols = [...prioritySymbols, ...orderedRest];
  const result = boardTiles.map((t) => ({ ...t }));
  for (let i = 0; i < peelOrder.length; i++) {
    result[peelOrder[i]].symbol = finalSymbols[i];
  }
  return result;
}

function getHandcraftedLevel(levelNum) {
  const rng = mulberry32(hashString(`handcrafted_${levelNum}_v1`));

  if (levelNum === 1) {
    // 9 tiles, 3 symbols, 2 layers: 3 bright top tiles + 6 lower tiles
    const positions = [
      { col: 0, row: 0, z: 0 },
      { col: 1, row: 0, z: 0 },
      { col: 2, row: 0, z: 0 },
      { col: 0, row: 1, z: 0 },
      { col: 1, row: 1, z: 0 },
      { col: 2, row: 1, z: 0 },
      { col: 0, row: 0.5, z: 1 },
      { col: 1, row: 0.5, z: 1 },
      { col: 2, row: 0.5, z: 1 }
    ];
    const tiles = assignSolvableSymbols(positions, ['sakura', 'star', 'gem'], rng, {
      pureTriples: true
    });
    return { level: 1, tiles, numSymbols: 3, isDaily: false };
  }

  if (levelNum === 2) {
    // 15 tiles, 5 symbols, 2 layers
    const positions = [
      ...makeRectLayer(4, 3, 0, 0, 0),
      { col: 0.5, row: 1, z: 1 },
      { col: 1.5, row: 1, z: 1 },
      { col: 2.5, row: 1, z: 1 }
    ];
    const tiles = assignSolvableSymbols(positions, TILE_SYMBOLS.slice(0, 5), rng, {
      pureTriples: true
    });
    return { level: 2, tiles, numSymbols: 5, isDaily: false };
  }

  if (levelNum === 3) {
    // 21 tiles, 6 symbols, 3-layer pyramid with half-step offsets
    const positions = [
      ...makeRectLayer(4, 3, 0, 0, 0),
      ...makeRectLayer(3, 2, 1, 0.5, 0.5),
      { col: 0.5, row: 1, z: 2 },
      { col: 1.5, row: 1, z: 2 },
      { col: 2.5, row: 1, z: 2 }
    ];
    const tiles = assignSolvableSymbols(positions, TILE_SYMBOLS.slice(0, 6), rng, {
      maxOpenSyms: 2,
      maxSimDock: 4,
      openProb: 0.25
    });
    return { level: 3, tiles, numSymbols: 6, isDaily: false };
  }

  if (levelNum === 4) {
    // 27 tiles, 7 symbols, Twin Pavilions (3 layers, half-step)
    const positions = [
      ...makeRectLayer(5, 3, 0, 0, 0),
      { col: 1, row: 3, z: 0 },
      { col: 2, row: 3, z: 0 },
      { col: 3, row: 3, z: 0 },
      { col: 0.5, row: 0.5, z: 1 },
      { col: 0.5, row: 1.5, z: 1 },
      { col: 2, row: 0.5, z: 1 },
      { col: 2, row: 1.5, z: 1 },
      { col: 3.5, row: 0.5, z: 1 },
      { col: 3.5, row: 1.5, z: 1 },
      { col: 0.5, row: 1, z: 2 },
      { col: 2, row: 1, z: 2 },
      { col: 3.5, row: 1, z: 2 }
    ];
    const tiles = assignSolvableSymbols(positions, TILE_SYMBOLS.slice(0, 7), rng, {
      maxOpenSyms: 2,
      maxSimDock: 4,
      openProb: 0.32
    });
    return { level: 4, tiles, numSymbols: 7, isDaily: false };
  }

  // Level 5: 36 tiles, 9 symbols, 3-layer Lotus Diamond
  const positions = [
    ...makeRectLayer(5, 4, 0, 0, 0),
    ...makeRectLayer(4, 3, 1, 0.5, 0.5),
    { col: 1, row: 1, z: 2 },
    { col: 2, row: 1, z: 2 },
    { col: 3, row: 1, z: 2 },
    { col: 2, row: 2, z: 2 }
  ];
  const tiles = assignSolvableSymbols(positions, TILE_SYMBOLS.slice(0, 9), rng, {
    maxOpenSyms: 2,
    maxSimDock: 4,
    openProb: 0.36
  });
  return { level: 5, tiles, numSymbols: 9, isDaily: false };
}

function finalizeTiles(rawTiles) {
  return rawTiles
    .map((t, i) => ({
      id: i + 1,
      col: t.col,
      row: t.row,
      z: t.z,
      symbol: t.symbol
    }))
    .sort((a, b) => {
      if (a.z !== b.z) return a.z - b.z;
      if (a.row !== b.row) return a.row - b.row;
      return a.col - b.col;
    });
}

export function generateLevel(levelNum) {
  const lv = Math.max(1, Math.floor(Number(levelNum) || 1));

  if (lv <= 5) {
    const hc = getHandcraftedLevel(lv);
    return {
      level: lv,
      tiles: finalizeTiles(hc.tiles),
      numSymbols: hc.numSymbols,
      isDaily: false
    };
  }

  // Deterministic progression for Levels 6..60 (and smoothly beyond 60)
  const clamped = Math.min(lv, 60);
  const progress = (clamped - 6) / 54; // 0..1 across levels 6..60
  const triples = 13 + Math.round(progress * 17); // 39 tiles at Lv6 up to 90 tiles at Lv60
  const numSymbols = Math.min(TILE_SYMBOLS.length, 9 + Math.floor(progress * 6.4));

  const seed = hashString(`mahjong_tile_match_level_${lv}_v1`);
  const rng = mulberry32(seed);
  const templateIdx = (lv - 6 + Math.floor(rng() * 3)) % 10;
  const positions = buildTemplatePositions(templateIdx, triples);

  const pool = TILE_SYMBOLS.slice();
  shuffleInPlace(pool, rng);
  const chosenPool = pool.slice(0, numSymbols);

  const tiles = assignSolvableSymbols(positions, chosenPool, rng, {
    maxOpenSyms: lv < 16 ? 2 : 3,
    maxSimDock: lv < 20 ? 4 : 5,
    openProb: 0.35 + progress * 0.23,
    pureTriples: false
  });

  return {
    level: lv,
    tiles: finalizeTiles(tiles),
    numSymbols,
    isDaily: false
  };
}

export function generateDailyLevel(dateKey) {
  const cleanKey = String(dateKey || '2026-01-01');
  const rng = mulberry32(hashString(`mahjong_daily_${cleanKey}_v1`));

  const templateIdx = Math.floor(rng() * 10);
  const triples = 18 + Math.floor(rng() * 5); // 54..66 tiles
  const numSymbols = 11 + Math.floor(rng() * 4); // 11..14 symbols

  const positions = buildTemplatePositions(templateIdx, triples);
  const pool = TILE_SYMBOLS.slice();
  shuffleInPlace(pool, rng);
  const chosenPool = pool.slice(0, numSymbols);

  const tiles = assignSolvableSymbols(positions, chosenPool, rng, {
    maxOpenSyms: 3,
    maxSimDock: 5,
    openProb: 0.48,
    pureTriples: false
  });

  return {
    date: cleanKey,
    tiles: finalizeTiles(tiles),
    numSymbols,
    isDaily: true
  };
}
