export const TUBE_CAPACITY = 4;

export function topRunLength(tube) {
  if (!tube.length) return 0;
  const top = tube[tube.length - 1];
  let count = 1;
  for (let i = tube.length - 2; i >= 0 && tube[i] === top; i--) {
    count++;
  }
  return count;
}

export function isPureTube(tube) {
  if (!tube.length) return true;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}

export function isCompletedTube(tube) {
  return tube.length === TUBE_CAPACITY && isPureTube(tube);
}

export function canPour(src, dst) {
  if (!src || !dst || src === dst) return false;
  if (!src.length || dst.length >= TUBE_CAPACITY) return false;
  if (!dst.length) return true;
  return src[src.length - 1] === dst[dst.length - 1];
}

export function pourTube(src, dst) {
  if (!canPour(src, dst)) return 0;
  const run = topRunLength(src);
  const space = TUBE_CAPACITY - dst.length;
  const amount = Math.min(run, space);
  for (let i = 0; i < amount; i++) {
    dst.push(src.pop());
  }
  return amount;
}

export function isBoardSolved(tubes) {
  return tubes.every((t) => t.length === 0 || isCompletedTube(t));
}

function countSegments(tubes) {
  let segs = 0;
  for (const t of tubes) {
    for (let i = 0; i < t.length; i++) {
      if (i === 0 || t[i] !== t[i - 1]) segs++;
    }
  }
  return segs;
}

export function getLevelConfig(levelNum) {
  const lv = Math.max(1, Math.floor(levelNum));
  let numColors = 10;
  if (lv <= 2) numColors = 3;
  else if (lv <= 6) numColors = 4;
  else if (lv <= 14) numColors = 5;
  else if (lv <= 28) numColors = 6;
  else if (lv <= 50) numColors = 7;
  else if (lv <= 85) numColors = 8;
  else if (lv <= 140) numColors = 9;
  else numColors = 10;

  let minSegRatio = 3.0;
  if (lv <= 2) minSegRatio = 2.0;
  else if (lv <= 6) minSegRatio = 2.3;
  else if (lv <= 20) minSegRatio = 2.7;

  return {
    level: lv,
    numColors,
    emptyCount: 2,
    minSegRatio
  };
}

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function generateSolvableRack(numColors, emptyCount, seed, minSegRatio = 2.6, lowTierMode = false) {
  const rand = makeRng(seed);
  const randInt = (n) => Math.floor(rand() * n);
  const minSegs = Math.ceil(numColors * minSegRatio);
  let bestFallback = null;

  const maxAttempts = 100;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const tubes = [];
    for (let c = 0; c < numColors; c++) {
      tubes.push([c, c, c, c]);
    }
    for (let e = 0; e < emptyCount; e++) {
      tubes.push([]);
    }

    const totalTubes = tubes.length;
    const history = [];

    const doReverse = (u, v, k) => {
      for (let i = 0; i < k; i++) {
        tubes[v].push(tubes[u].pop());
      }
      history.push([v, u, k]);
    };

    const targetMoves = numColors * (lowTierMode ? 9 : 20);
    for (let step = 0; step < targetMoves; step++) {
      const candidates = [];
      for (let u = 0; u < totalTubes; u++) {
        const src = tubes[u];
        if (!src.length) continue;
        const r = topRunLength(src);
        const color = src[src.length - 1];
        const pure = r === src.length;
        const maxK = pure ? r : r - 1;
        if (maxK < 1) continue;

        for (let v = 0; v < totalTubes; v++) {
          if (u === v) continue;
          const dst = tubes[v];
          if (dst.length >= TUBE_CAPACITY) continue;
          if (dst.length > 0 && dst[dst.length - 1] === color) continue;

          const limit = Math.min(maxK, TUBE_CAPACITY - dst.length);
          for (let k = 1; k <= limit; k++) {
            if (pure && dst.length === 0 && k === src.length) continue;

            let weight = 1;
            const dstPure3 = dst.length === 3 && isPureTube(dst);
            if (dstPure3 && !lowTierMode) {
              weight = 0.25;
            } else if (dst.length === 0) {
              weight = pure && src.length >= 3 && k >= 2 ? 14 : 3;
            } else {
              if (k === 1) weight = 10;
              else if (k === 2 && dst.length <= 1) weight = 6;
              if (pure && k === src.length) weight = 14;
            }
            candidates.push([u, v, k, weight]);
          }
        }
      }

      if (!candidates.length) break;
      let sumW = 0;
      for (const c of candidates) sumW += c[3];
      let pick = rand() * sumW;
      let chosen = candidates[0];
      for (const c of candidates) {
        pick -= c[3];
        if (pick <= 0) {
          chosen = c;
          break;
        }
      }
      doReverse(chosen[0], chosen[1], chosen[2]);
    }

    // Consolidate so exactly `emptyCount` tubes are empty and `numColors` tubes are full
    let guard = 0;
    while (tubes.filter((t) => t.length === 0).length < emptyCount && guard++ < 120) {
      const moveCands = [];
      for (let u = 0; u < totalTubes; u++) {
        const src = tubes[u];
        if (!src.length || src.length === TUBE_CAPACITY) continue;
        const r = topRunLength(src);
        const color = src[src.length - 1];
        const pure = r === src.length;
        const maxK = pure ? r : r - 1;
        if (maxK < 1) continue;

        for (let v = 0; v < totalTubes; v++) {
          if (u === v) continue;
          const dst = tubes[v];
          if (dst.length === 0 || dst.length >= TUBE_CAPACITY) continue;
          if (dst[dst.length - 1] === color) continue;

          const cap = TUBE_CAPACITY - dst.length;
          const k = pure && src.length <= cap ? src.length : Math.min(maxK, cap);
          if (k >= 1) {
            const score =
              (pure && k === src.length ? 100 : 10) +
              (dst.length + k === TUBE_CAPACITY ? 30 : 0) -
              src.length * 5;
            moveCands.push([u, v, k, score]);
          }
        }
      }

      if (!moveCands.length) break;
      moveCands.sort((a, b) => b[3] - a[3]);
      const bestScore = moveCands[0][3];
      const top = moveCands.filter((m) => m[3] >= bestScore - 5);
      const chosen = top[randInt(top.length)];
      doReverse(chosen[0], chosen[1], chosen[2]);
    }

    const empties = tubes.filter((t) => t.length === 0).length;
    const fulls = tubes.filter((t) => t.length === TUBE_CAPACITY).length;
    const anySolved = tubes.some((t) => isCompletedTube(t));
    if (empties !== emptyCount || fulls !== numColors || anySolved) continue;

    // Verify exact forward solvability under actual game pour rules
    const sim = tubes.map((t) => t.slice());
    let valid = true;
    for (let i = history.length - 1; i >= 0; i--) {
      const [s, d, expectedAmt] = history[i];
      if (!canPour(sim[s], sim[d]) || pourTube(sim[s], sim[d]) !== expectedAmt) {
        valid = false;
        break;
      }
    }
    if (!valid || !isBoardSolved(sim)) continue;

    const segs = countSegments(tubes);
    const nonEmpty = tubes.filter((t) => t.length === TUBE_CAPACITY);
    for (let i = nonEmpty.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [nonEmpty[i], nonEmpty[j]] = [nonEmpty[j], nonEmpty[i]];
    }

    const rack = [...nonEmpty];
    for (let e = 0; e < emptyCount; e++) rack.push([]);
    const result = { tubes: rack, segs };
    if (!bestFallback || segs > bestFallback.segs) bestFallback = result;
    if (segs >= minSegs) return rack;
  }

  if (bestFallback) return bestFallback.tubes;

  // Deterministic guaranteed-solvable fallback (interleaved cyclic pairs)
  const fallback = [];
  for (let i = 0; i < numColors; i++) {
    const a = i;
    const b = (i + 1) % numColors;
    fallback.push([a, b, a, b]);
  }
  for (let e = 0; e < emptyCount; e++) fallback.push([]);
  return fallback;
}

export function generateLevel(levelNum) {
  const cfg = getLevelConfig(levelNum);
  const seed = (cfg.level * 2654435761 + 1013904223) >>> 0;
  const tubes = generateSolvableRack(
    cfg.numColors,
    cfg.emptyCount,
    seed,
    cfg.minSegRatio,
    cfg.level <= 4
  );

  // Rotate color indices deterministically per level so early levels show varied palettes
  const colorShift = (cfg.level - 1) % 10;
  const mappedTubes = tubes.map((t) => t.map((c) => (c + colorShift) % 10));

  return {
    level: cfg.level,
    numColors: cfg.numColors,
    tubes: mappedTubes
  };
}

function hashDateString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateDailyChallenge(dateStr) {
  const seed = hashDateString(`daily:${dateStr}`);
  const numColors = 8;
  const tubes = generateSolvableRack(numColors, 2, seed, 3.15, false);
  const colorShift = seed % 10;
  const mappedTubes = tubes.map((t) => t.map((c) => (c + colorShift) % 10));

  return {
    date: dateStr,
    numColors,
    tubes: mappedTubes
  };
}

export function safeShuffleTubes(currentTubes, seedHint = Date.now()) {
  const activeIndices = [];
  const remainingColors = new Set();

  for (let i = 0; i < currentTubes.length; i++) {
    const t = currentTubes[i];
    if (!isCompletedTube(t)) {
      activeIndices.push(i);
      for (const c of t) remainingColors.add(c);
    }
  }

  const colorList = Array.from(remainingColors);
  const numColors = colorList.length;
  if (numColors < 2) return null;

  const emptyCount = activeIndices.length - numColors;
  if (emptyCount < 1) return null;

  const rack = generateSolvableRack(numColors, emptyCount, seedHint >>> 0, 2.4, false);
  const remapped = rack.map((t) => t.map((idx) => colorList[idx]));

  const next = currentTubes.map((t) => t.slice());
  for (let k = 0; k < activeIndices.length; k++) {
    next[activeIndices[k]] = remapped[k].slice();
  }

  // Ensure layout actually changed
  const same = next.every((t, i) => t.length === currentTubes[i].length && t.every((v, j) => v === currentTubes[i][j]));
  if (same && activeIndices.length >= 2) {
    const first = activeIndices[0];
    const second = activeIndices[1];
    [next[first], next[second]] = [next[second], next[first]];
  }

  return next;
}
