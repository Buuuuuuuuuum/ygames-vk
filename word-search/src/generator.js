const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1]
];

function createRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function countFreeNeighbors(occupied, size, r, c) {
  let cnt = 0;
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size && !occupied[nr * size + nc]) {
      cnt++;
    }
  }
  return cnt;
}

function checkEmptyComponents(occupied, size, remainingWords, startIdx) {
  let mask = 1n;
  for (let i = startIdx; i < remainingWords.length; i++) {
    mask |= mask << BigInt(remainingWords[i].length);
  }

  const total = size * size;
  const visited = new Uint8Array(total);
  const queue = new Int16Array(total);

  for (let idx = 0; idx < total; idx++) {
    if (occupied[idx] || visited[idx]) continue;

    let head = 0;
    let tail = 0;
    queue[tail++] = idx;
    visited[idx] = 1;

    while (head < tail) {
      const cur = queue[head++];
      const r = Math.floor(cur / size);
      const c = cur % size;
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const nIdx = nr * size + nc;
          if (!occupied[nIdx] && !visited[nIdx]) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }
    }

    if ((mask & (1n << BigInt(tail))) === 0n) {
      return false;
    }
  }
  return true;
}

function tryBacktrackingPack(size, orderedWords, rng) {
  const total = size * size;
  const occupied = new Uint8Array(total);
  const paths = new Array(orderedWords.length);
  let ops = 0;
  const MAX_OPS = 4500;

  function placeWord(wIdx) {
    if (wIdx >= orderedWords.length) return true;
    if (++ops > MAX_OPS) return false;

    const wordLen = orderedWords[wIdx].length;

    // Gather empty cells sorted by Warnsdorff degree (fewest free neighbors first)
    const starts = [];
    for (let idx = 0; idx < total; idx++) {
      if (!occupied[idx]) {
        const r = Math.floor(idx / size);
        const c = idx % size;
        starts.push({
          idx,
          r,
          c,
          deg: countFreeNeighbors(occupied, size, r, c),
          tie: rng()
        });
      }
    }
    starts.sort((a, b) => a.deg - b.deg || a.tie - b.tie);

    // Try top constrained starting cells (all ties for minimum degree, or up to 6)
    const minDeg = starts[0]?.deg ?? 0;
    const startLimit = Math.min(starts.length, Math.max(4, starts.filter((s) => s.deg <= minDeg + 1).length));

    const curPath = [];

    function extend(r, c, step) {
      if (++ops > MAX_OPS) return false;
      const idx = r * size + c;
      occupied[idx] = 1;
      curPath.push({ r, c });

      if (step === wordLen - 1) {
        if (wIdx === orderedWords.length - 1 || checkEmptyComponents(occupied, size, orderedWords, wIdx + 1)) {
          if (placeWord(wIdx + 1)) {
            paths[wIdx] = curPath.slice();
            return true;
          }
        }
        curPath.pop();
        occupied[idx] = 0;
        return false;
      }

      const nexts = [];
      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const nIdx = nr * size + nc;
          if (!occupied[nIdx]) {
            nexts.push({
              r: nr,
              c: nc,
              deg: countFreeNeighbors(occupied, size, nr, nc),
              tie: rng()
            });
          }
        }
      }

      // Prefer cells with fewest free neighbors (Warnsdorff) with mild randomness
      nexts.sort((a, b) => a.deg - b.deg || a.tie - b.tie);

      for (const n of nexts) {
        if (extend(n.r, n.c, step + 1)) return true;
      }

      curPath.pop();
      occupied[idx] = 0;
      return false;
    }

    for (let i = 0; i < startLimit; i++) {
      const s = starts[i];
      if (extend(s.r, s.c, 0)) return true;
      if (ops > MAX_OPS) return false;
    }

    return false;
  }

  if (!placeWord(0)) return null;
  return paths;
}

function generateHamiltonianFallback(size, orderedWords, rng) {
  const total = size * size;
  const path = [];

  // Build initial serpentine path with random orientation
  const transpose = rng() < 0.5;
  const flipRow = rng() < 0.5;
  const flipCol = rng() < 0.5;

  for (let r = 0; r < size; r++) {
    const rr = flipRow ? size - 1 - r : r;
    for (let c = 0; c < size; c++) {
      const snakeC = r % 2 === 0 ? c : size - 1 - c;
      const cc = flipCol ? size - 1 - snakeC : snakeC;
      path.push(transpose ? { r: cc, c: rr } : { r: rr, c: cc });
    }
  }

  // Backbite Markov chain to organically twist the Hamiltonian path
  const indexOf = new Int16Array(total);
  for (let i = 0; i < total; i++) {
    indexOf[path[i].r * size + path[i].c] = i;
  }

  const steps = total * 8;
  for (let s = 0; s < steps; s++) {
    const useTail = rng() < 0.5;
    if (useTail) {
      const end = path[total - 1];
      const candidates = [];
      for (const [dr, dc] of DIRS) {
        const nr = end.r + dr;
        const nc = end.c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const j = indexOf[nr * size + nc];
          if (j < total - 2) candidates.push(j);
        }
      }
      if (candidates.length) {
        const j = candidates[Math.floor(rng() * candidates.length)];
        let l = j + 1;
        let r = total - 1;
        while (l < r) {
          const tmp = path[l];
          path[l] = path[r];
          path[r] = tmp;
          indexOf[path[l].r * size + path[l].c] = l;
          indexOf[path[r].r * size + path[r].c] = r;
          l++;
          r--;
        }
      }
    } else {
      const start = path[0];
      const candidates = [];
      for (const [dr, dc] of DIRS) {
        const nr = start.r + dr;
        const nc = start.c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          const j = indexOf[nr * size + nc];
          if (j > 1) candidates.push(j);
        }
      }
      if (candidates.length) {
        const j = candidates[Math.floor(rng() * candidates.length)];
        let l = 0;
        let r = j - 1;
        while (l < r) {
          const tmp = path[l];
          path[l] = path[r];
          path[r] = tmp;
          indexOf[path[l].r * size + path[l].c] = l;
          indexOf[path[r].r * size + path[r].c] = r;
          l++;
          r--;
        }
      }
    }
  }

  // Slice into contiguous word segments
  const paths = [];
  let cursor = 0;
  for (const w of orderedWords) {
    const slice = path.slice(cursor, cursor + w.length);
    if (rng() < 0.5) slice.reverse();
    paths.push(slice);
    cursor += w.length;
  }
  return paths;
}

function countWordOccurrences(grid, size, word, maxCount = 2) {
  let count = 0;
  const visited = new Uint8Array(size * size);

  function dfs(r, c, idx) {
    if (count >= maxCount) return;
    if (idx === word.length - 1) {
      count++;
      return;
    }
    const nextChar = word[idx + 1];
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        const key = nr * size + nc;
        if (!visited[key] && grid[nr][nc] === nextChar) {
          visited[key] = 1;
          dfs(nr, nc, idx + 1);
          visited[key] = 0;
          if (count >= maxCount) return;
        }
      }
    }
  }

  const first = word[0];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === first) {
        visited[r * size + c] = 1;
        dfs(r, c, 0);
        visited[r * size + c] = 0;
        if (count >= maxCount) return count;
      }
    }
  }
  return count;
}

function scoreLayout(grid, size, placements) {
  let ambiguityPenalty = 0;
  let bendScore = 0;

  for (const p of placements) {
    const occ = countWordOccurrences(grid, size, p.word, 2);
    if (occ > 1) ambiguityPenalty += 100;

    // Count direction turns in word path (higher bend score = richer snake puzzle)
    const cells = p.cells;
    for (let i = 2; i < cells.length; i++) {
      const dr1 = cells[i - 1].r - cells[i - 2].r;
      const dc1 = cells[i - 1].c - cells[i - 2].c;
      const dr2 = cells[i].r - cells[i - 1].r;
      const dc2 = cells[i].c - cells[i - 1].c;
      if (dr1 !== dr2 || dc1 !== dc2) bendScore += 2;
    }
  }

  return bendScore - ambiguityPenalty;
}

export function generateBoard({ size, words, seed = 12345 }) {
  const totalLen = words.reduce((acc, w) => acc + w.length, 0);
  if (totalLen !== size * size) {
    throw new Error(`Invalid level word lengths (${totalLen} !== ${size * size})`);
  }

  const rng = createRng(seed);
  let bestBoard = null;
  let bestScore = -Infinity;

  const MAX_ATTEMPTS = 36;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const indexed = words.map((word, origIdx) => ({ word, origIdx }));
    if (attempt % 2 === 0) {
      // Longest-first with random tie-break
      indexed.sort((a, b) => b.word.length - a.word.length || rng() - 0.5);
    } else {
      shuffleInPlace(indexed, rng);
    }

    const orderedWords = indexed.map((item) => item.word);
    let paths = null;

    if (attempt < 12) {
      paths = tryBacktrackingPack(size, orderedWords, rng);
    }
    if (!paths) {
      paths = generateHamiltonianFallback(size, orderedWords, rng);
    }

    // Build grid & placements in original word order
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const placements = new Array(words.length);

    for (let i = 0; i < indexed.length; i++) {
      const { word, origIdx } = indexed[i];
      const cells = paths[i];
      for (let k = 0; k < word.length; k++) {
        const { r, c } = cells[k];
        grid[r][c] = word[k];
      }
      placements[origIdx] = {
        index: origIdx,
        word,
        cells: cells.map((cell) => ({ r: cell.r, c: cell.c }))
      };
    }

    const score = scoreLayout(grid, size, placements);
    if (score > bestScore) {
      bestScore = score;
      bestBoard = { size, grid, placements };
    }

    // Stop early once we have a zero-ambiguity twisty layout (or after 12 tries if zero-ambiguity)
    if (score >= words.length || (attempt >= 11 && score >= 0)) break;
  }

  return bestBoard;
}
