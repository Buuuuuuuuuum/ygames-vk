import * as THREE from '../vendor/three.module.min.js';
import {
  ISLAND_BOUNDS,
  PROPERTIES_CATALOG
} from './catalog.js';
import {
  createAsphaltTexture,
  createSidewalkTexture,
  createArtDecoFacadeTexture,
  createSignTexture
} from './gfx-materials.js';
import { addInstancedAsset, hasAsset, getAsset } from './asset-loader.js';

function makeRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildLeonidaStreets(scene, world) {
  const roadTexNS = createAsphaltTexture();
  roadTexNS.repeat.set(1, 86);
  const roadMatNS = new THREE.MeshStandardMaterial({
    map: roadTexNS,
    roughness: 0.52,
    metalness: 0.1,
    envMapIntensity: 0.85
  });

  for (const rx of world.roadsX) {
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 2720), roadMatNS);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(rx, 0.055, 0);
    rMesh.receiveShadow = true;
    scene.add(rMesh);
  }

  const roadTexEW = createAsphaltTexture();
  roadTexEW.repeat.set(1, 68);
  const roadMatEW = new THREE.MeshStandardMaterial({
    map: roadTexEW,
    roughness: 0.52,
    metalness: 0.1,
    envMapIntensity: 0.85
  });
  for (const rz of world.roadsZ) {
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 2120), roadMatEW);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.rotation.z = Math.PI / 2;
    rMesh.position.set(-300, 0.065, rz);
    rMesh.receiveShadow = true;
    scene.add(rMesh);
  }
  world.atm.roadMats.push(roadMatNS, roadMatEW);

  // Island boulevard
  const islRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 680), roadMatNS);
  islRoad.rotation.x = -Math.PI / 2;
  islRoad.position.set(1120, 0.24, 0);
  islRoad.receiveShadow = true;
  scene.add(islRoad);

  // Continuous Concrete Sidewalks flanking all city roads
  const swTexNS = createSidewalkTexture();
  swTexNS.repeat.set(1, 220);
  const swMatNS = new THREE.MeshStandardMaterial({ map: swTexNS, roughness: 0.82, metalness: 0.04 });
  const swTexEW = createSidewalkTexture();
  swTexEW.repeat.set(1, 170);
  const swMatEW = new THREE.MeshStandardMaterial({ map: swTexEW, roughness: 0.82, metalness: 0.04 });

  for (const rx of world.roadsX) {
    for (const side of [-9.5, 9.5]) {
      const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2720), swMatNS);
      sMesh.rotation.x = -Math.PI / 2;
      sMesh.position.set(rx + side, 0.045, 0);
      sMesh.receiveShadow = true;
      scene.add(sMesh);
    }
  }
  for (const rz of world.roadsZ) {
    for (const side of [-9.5, 9.5]) {
      const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2120), swMatEW);
      sMesh.rotation.x = -Math.PI / 2;
      sMesh.rotation.z = Math.PI / 2;
      sMesh.position.set(-300, 0.04, rz + side);
      sMesh.receiveShadow = true;
      scene.add(sMesh);
    }
  }

  // Full 4-Sided Zebra Crosswalks at Downtown, Beach & Strip intersections (InstancedMesh)
  const stripeGeo = new THREE.PlaneGeometry(1.05, 3.2);
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const cwSpots = [];
  for (const rx of world.roadsX) {
    if (rx < -900 || rx > 620) continue;
    for (const rz of world.roadsZ) {
      if (rz < -920 || rz > 920) continue;
      for (let off = -5.2; off <= 5.2; off += 2.6) {
        cwSpots.push({ x: rx + off, z: rz + 9.8, rot: 0 });
        cwSpots.push({ x: rx + off, z: rz - 9.8, rot: 0 });
        cwSpots.push({ x: rx + 9.8, z: rz + off, rot: Math.PI / 2 });
        cwSpots.push({ x: rx - 9.8, z: rz + off, rot: Math.PI / 2 });
      }
    }
  }
  if (cwSpots.length > 0) {
    const cwMesh = new THREE.InstancedMesh(stripeGeo, stripeMat, cwSpots.length);
    const dummy = new THREE.Object3D();
    cwSpots.forEach((s, i) => {
      dummy.position.set(s.x, 0.085, s.z);
      dummy.rotation.set(-Math.PI / 2, 0, s.rot);
      dummy.updateMatrix();
      cwMesh.setMatrixAt(i, dummy.matrix);
    });
    cwMesh.instanceMatrix.needsUpdate = true;
    scene.add(cwMesh);
  }

  // Dense Streetlamp Network along BOTH roadsX AND roadsZ + Glowing Night Pools
  const lampPositions = [];
  for (const rx of [-900, -580, -320, -140, 140, 380, 560]) {
    for (let z = -960; z <= 960; z += 46) {
      if (world.roadsZ.some((rz) => Math.abs(z - rz) < 14)) continue;
      lampPositions.push([rx + 9.1, z, -1]);
      lampPositions.push([rx - 9.1, z, 1]);
    }
  }
  for (const rz of [-640, -400, -120, 140, 400, 680]) {
    for (let x = -880; x <= 540; x += 52) {
      if (world.roadsX.some((rx) => Math.abs(x - rx) < 15)) continue;
      lampPositions.push([x, rz + 9.1, 0, -1]);
      lampPositions.push([x, rz - 9.1, 0, 1]);
    }
  }

  const poleGeo = new THREE.CylinderGeometry(0.14, 0.22, 6.4, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.45 });
  const armGeo = new THREE.BoxGeometry(2.0, 0.16, 0.18);
  const bulbGeo = new THREE.BoxGeometry(0.75, 0.22, 0.42);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe99a });
  const poolGeo = new THREE.PlaneGeometry(7.2, 7.2);

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const arms = new THREE.InstancedMesh(armGeo, poleMat, lampPositions.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampPositions.length);
  const pools = new THREE.InstancedMesh(poolGeo, world.atm.lampGlowMat, lampPositions.length);

  const dummy = new THREE.Object3D();
  lampPositions.forEach(([x, z, dirX = 0, dirZ = 0], i) => {
    const yaw = dirZ !== 0 ? Math.PI / 2 : 0;
    const armSign = dirZ !== 0 ? dirZ : dirX;

    dummy.position.set(x, 3.2, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x + (dirX * 0.9), 6.35, z + (dirZ * 0.9));
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    arms.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x + (dirX * 1.7), 6.22, z + (dirZ * 1.7));
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x + (dirX * 2.2), 0.095, z + (dirZ * 2.2));
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    pools.setMatrixAt(i, dummy.matrix);
    void armSign;
  });
  poles.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  pools.instanceMatrix.needsUpdate = true;
  scene.add(poles, arms, bulbs, pools);

  // Overhead Neon Highway Boulevard Gantries
  const gantries = [
    { x: -140, z: -90, rot: 0, text: 'DOWNTOWN VICE', sub: 'CENTRAL PARK • AUTOS', col: '#00f0ff' },
    { x: 140, z: 20, rot: 0, text: 'MIDTOWN PLAZA', sub: 'PAY N SPRAY • CLUBS', col: '#a855f7' },
    { x: 380, z: -80, rot: 0, text: 'OCEAN BEACH', sub: 'BOARDWALK PIER • WHEEL', col: '#facc15' },
    { x: -140, z: 220, rot: 0, text: 'PORT & AIRPORT', sub: 'DOCKS • RUNWAY 24', col: '#ff944d' }
  ];
  const gPillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 });
  for (const g of gantries) {
    const grp = new THREE.Group();
    grp.position.set(g.x, 0, g.z);
    grp.rotation.y = g.rot;
    for (const sx of [-10.8, 10.8]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.2, 0.7), gPillarMat);
      p.position.set(sx, 4.6, 0);
      grp.add(p);
    }
    const faceMat = new THREE.MeshBasicMaterial({ map: createSignTexture(g.text, '#100826', g.col, g.sub) });
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(19, 3.0, 0.65),
      [gPillarMat, gPillarMat, gPillarMat, gPillarMat, faceMat, faceMat]
    );
    panel.position.set(0, 9.6, 0);
    grp.add(panel);
    scene.add(grp);
  }
}

export function buildLeonidaBuildings(scene, world) {
  const rng = makeRng(305);
  const useGlbBuildings = hasAsset('bld_sky_a') && hasAsset('bld_comm_a');

  const DISTRICT_TINTS = {
    downtown: [0xffffff, 0xe0f2fe, 0xf5d0fe, 0xfef3c7, 0xdbeafe, 0xe0e7ff],
    strip: [0xfbcfe8, 0xe9d5ff, 0xfef08a, 0xa5f3fc, 0xffffff],
    beach: [0xfef3c7, 0xa7f3d0, 0xfecdd3, 0xe0f2fe, 0xffffff],
    island: [0xffffff, 0xfde68a, 0xd1fae5, 0xfce7f3],
    villas: [0xfef9c3, 0xd1fae5, 0xfce7f3, 0xe0f2fe, 0xffffff],
    harbor: [0xe2e8f0, 0xfed7aa, 0xcbd5e1, 0xf1f5f9],
    airport: [0xe2e8f0, 0xdbeafe, 0xf8fafc],
    military: [0xcbd5e1, 0x94a3b8, 0xe2e8f0],
    desert: [0xfef3c7, 0xfed7aa, 0xfde68a]
  };
  const NEON_COLORS = [0x00f0ff, 0xff2a85, 0xfacc15, 0xc084fc, 0x00ffaa];

  const buckets = new Map();
  const pushGlb = (key, item) => {
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  };
  const sidewalks = [];
  const neonTrimCrowns = [];

  if (useGlbBuildings) {
    const skyKeys = ['bld_sky_a', 'bld_sky_b', 'bld_sky_c', 'bld_sky_d'];
    const commKeys = ['bld_comm_a', 'bld_comm_c', 'bld_comm_d', 'bld_comm_f'];
    const subKeys = ['bld_sub_a', 'bld_sub_g', 'bld_sub_h'];
    const indKeys = ['bld_ind_h', 'bld_ind_k'];

    for (let x = -1260; x <= 1340; x += 25) {
      for (let z = -1260; z <= 1260; z += 25) {
        if (x > 660 && (x < ISLAND_BOUNDS.minX + 22 || x > ISLAND_BOUNDS.maxX - 22 || Math.abs(z) > 400)) continue;
        if (x > 585 && x <= 780) continue; // Open golden Vice Beach sand
        if (world._isNearRoadOrSpecial(x, z, 17.5)) continue;

        const dist = world.getDistrictAt(x, z);
        if (dist.id === 'desert' && rng() > 0.16) continue;
        if (dist.id === 'military' && rng() > 0.30) continue;
        const skipChance = (dist.id === 'downtown' || dist.id === 'strip' || dist.id === 'beach') ? 0.05 : 0.11;
        if (rng() < skipChance) continue;

        let pool = commKeys;
        let targetFootprint = 14.0 + rng() * 3.5;
        let heightBoost = 1.0;

        if (dist.id === 'downtown') {
          pool = rng() > 0.28 ? skyKeys : commKeys;
          targetFootprint = pool === skyKeys ? 15.5 + rng() * 3.5 : 14.2 + rng() * 3.2;
          heightBoost = pool === skyKeys ? 1.4 + rng() * 0.48 : 1.08;
        } else if (dist.id === 'strip') {
          pool = rng() > 0.4 ? skyKeys : commKeys;
          targetFootprint = pool === skyKeys ? 15.0 + rng() * 3.5 : 14.0 + rng() * 3.0;
          heightBoost = pool === skyKeys ? 1.3 + rng() * 0.42 : 1.05;
        } else if (dist.id === 'beach' || dist.id === 'island') {
          pool = rng() > 0.4 ? commKeys : subKeys;
          targetFootprint = pool === subKeys ? 12.4 + rng() * 2.5 : 14.0 + rng() * 2.8;
        } else if (dist.id === 'villas') {
          pool = subKeys;
          targetFootprint = 12.0 + rng() * 2.8;
        } else if (dist.id === 'harbor' || dist.id === 'military' || dist.id === 'airport') {
          pool = indKeys;
          targetFootprint = 15.2 + rng() * 3.8;
        } else if (dist.id === 'desert') {
          pool = rng() > 0.5 ? subKeys : indKeys;
          targetFootprint = 12.5 + rng() * 3.0;
        }

        const key = pool[Math.floor(rng() * pool.length)];
        const asset = getAsset(key);
        if (!asset) continue;

        const horizMax = Math.max(0.2, Math.max(asset.size.x, asset.size.z));
        const baseScale = targetFootprint / horizMax;
        const sx = baseScale;
        const sy = baseScale * heightBoost;
        const sz = baseScale;

        const rotIdx = Math.floor(rng() * 4);
        const rotY = rotIdx * (Math.PI * 0.5);
        const w = asset.size.x * sx;
        const d = asset.size.z * sz;
        const h = asset.size.y * sy;
        const halfX = (rotIdx % 2 === 1 ? d : w) * 0.5;
        const halfZ = (rotIdx % 2 === 1 ? w : d) * 0.5;

        const tints = DISTRICT_TINTS[dist.id] || DISTRICT_TINTS.downtown;
        const colorHex = tints[Math.floor(rng() * tints.length)];

        pushGlb(key, { x, y: 0.22, z, sx, sy, sz, rotY, colorHex });
        sidewalks.push({ x, z, w: halfX * 2 + 4.0, d: halfZ * 2 + 4.0 });
        world._registerCollider(x - halfX, x + halfX, z - halfZ, z + halfZ, h);

        // Add sleek rooftop / upper-ledge neon trim strips on tall buildings in urban core
        if ((dist.id === 'downtown' || dist.id === 'strip' || dist.id === 'beach' || dist.id === 'island') && h > 13 && rng() > 0.28) {
          neonTrimCrowns.push({
            x,
            y: Math.max(11, h - 0.55),
            z,
            w: halfX * 2 + 0.35,
            d: halfZ * 2 + 0.35,
            col: NEON_COLORS[Math.floor(rng() * NEON_COLORS.length)]
          });
        }
      }
    }

    sidewalks.push({ x: -116, z: 28, w: 36, d: 36 });
    if (sidewalks.length > 0) {
      const swMat = new THREE.MeshStandardMaterial({ map: createSidewalkTexture(), roughness: 0.85, metalness: 0.04 });
      const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), swMat, sidewalks.length);
      swMesh.receiveShadow = true;
      const dummy = new THREE.Object3D();
      sidewalks.forEach((s, i) => {
        dummy.position.set(s.x, 0.12, s.z);
        dummy.scale.set(s.w, 0.24, s.d);
        dummy.updateMatrix();
        swMesh.setMatrixAt(i, dummy.matrix);
      });
      swMesh.instanceMatrix.needsUpdate = true;
      scene.add(swMesh);
    }

    for (const [key, list] of buckets.entries()) {
      addInstancedAsset(scene, key, list);
    }

    if (neonTrimCrowns.length > 0) {
      const crownGeo = new THREE.BoxGeometry(1, 0.55, 1);
      const crownMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, neonTrimCrowns.length);
      const dummy = new THREE.Object3D();
      const c = new THREE.Color();
      neonTrimCrowns.forEach((n, i) => {
        dummy.position.set(n.x, n.y, n.z);
        dummy.scale.set(n.w, 1, n.d);
        dummy.updateMatrix();
        crownInst.setMatrixAt(i, dummy.matrix);
        crownInst.setColorAt(i, c.setHex(n.col));
      });
      crownInst.instanceMatrix.needsUpdate = true;
      if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
      scene.add(crownInst);
    }
  } else {
    const palettes = [
      { wall: '#f4a2b8', win: '#00f0ff', trim: '#ff2a85', hex: 0xff2a85 },
      { wall: '#78d8e6', win: '#fff4b8', trim: '#00f0ff', hex: 0x00f0ff },
      { wall: '#f6d186', win: '#ff8ad8', trim: '#fbbf24', hex: 0xfbbf24 },
      { wall: '#9ce7c5', win: '#e0f2fe', trim: '#10b981', hex: 0x10b981 },
      { wall: '#28214d', win: '#00f0ff', trim: '#c084fc', hex: 0xc084fc },
      { wall: '#f8fafc', win: '#38bdf8', trim: '#ff52a8', hex: 0xff52a8 }
    ];
    const facadeMats = palettes.map((p) =>
      new THREE.MeshStandardMaterial({
        map: createArtDecoFacadeTexture(p.wall, p.win, p.trim),
        roughness: 0.45,
        metalness: 0.15
      })
    );
    const groups = palettes.map((p, idx) => ({
      mat: facadeMats[idx],
      transforms: []
    }));

    for (let x = -1260; x <= 1340; x += 40) {
      for (let z = -1260; z <= 1260; z += 40) {
        if (x > 660 && (x < ISLAND_BOUNDS.minX + 24 || x > ISLAND_BOUNDS.maxX - 24 || Math.abs(z) > 410)) continue;
        if (x > 590 && x <= 780) continue;
        if (world._isNearRoadOrSpecial(x, z, 26)) continue;
        const bw = 20 + rng() * 6;
        const bd = 20 + rng() * 6;
        const bh = 18 + rng() * 44;
        const gi = Math.floor(rng() * groups.length);
        groups[gi].transforms.push({ x, z, w: bw, h: bh, d: bd });
        world._registerCollider(x - bw * 0.5, x + bw * 0.5, z - bd * 0.5, z + bd * 0.5, bh);
      }
    }
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const dummy = new THREE.Object3D();
    for (const g of groups) {
      if (g.transforms.length === 0) continue;
      const im = new THREE.InstancedMesh(boxGeo, g.mat, g.transforms.length);
      im.castShadow = true;
      im.receiveShadow = true;
      g.transforms.forEach((tr, i) => {
        dummy.position.set(tr.x, tr.h * 0.5 + 0.2, tr.z);
        dummy.scale.set(tr.w, tr.h, tr.d);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
      scene.add(im);
    }
  }

  // 28 Iconic Double-Faced Neon Storefront & Rooftop Billboards across the whole city
  const signs = [
    { text: 'VICE AUTOS', sub: 'TURBO • TUNING • VIP', x: -120, y: 11, z: -20, rot: -Math.PI / 2, col: '#00f0ff' },
    { text: 'CYBER ARCADE', sub: 'OPEN 24 HOURS', x: -162, y: 13, z: -60, rot: Math.PI / 2, col: '#ff2a85' },
    { text: 'NEON BANK', sub: 'DOWNTOWN TOWER', x: -162, y: 18, z: -180, rot: Math.PI / 2, col: '#facc15' },
    { text: 'PALM MALL', sub: 'LUXURY BOUTIQUES', x: -120, y: 15, z: -320, rot: -Math.PI / 2, col: '#c084fc' },
    { text: 'VICE PLAZA', sub: 'CENTRAL DISTRICT', x: -55, y: 16, z: -102, rot: 0, col: '#00f5d4' },
    { text: 'VICE BURGER', sub: 'DRIVE THRU', x: 120, y: 10, z: -195, rot: -Math.PI / 2, col: '#f97316' },
    { text: 'MALIBU BAR', sub: 'LIVE NEON NIGHTS', x: 162, y: 13, z: 60, rot: Math.PI / 2, col: '#ff2a85' },
    { text: 'DIAMOND VIP', sub: 'HIGH STAKES', x: 120, y: 17, z: 240, rot: -Math.PI / 2, col: '#facc15' },
    { text: 'NEON CLUB', sub: 'DANCE • MUSIC • DJ', x: 540, y: 12, z: 160, rot: -Math.PI / 2, col: '#ff2a85' },
    { text: 'OCEAN HOTEL', sub: 'BEACHFRONT SUITES', x: 540, y: 15, z: -120, rot: -Math.PI / 2, col: '#5ef2ff' },
    { text: 'SUNSET CAFE', sub: 'ESPRESSO & CHILL', x: 400, y: 10, z: -210, rot: Math.PI / 2, col: '#ffe066' },
    { text: 'SURF SHOP', sub: 'BOARDS • OCEAN WEAR', x: 582, y: 11, z: -320, rot: -Math.PI / 2, col: '#00f0ff' },
    { text: 'STAR CASINO', sub: 'JACKPOT $500,000', x: -80, y: 18, z: -690, rot: 0, col: '#facc15' },
    { text: 'STRIP MOTEL', sub: 'NEON BOULEVARD', x: -162, y: 12, z: -780, rot: Math.PI / 2, col: '#ff52a8' },
    { text: 'DRIFT ZONE', sub: 'NIGHT STREET RACE', x: -120, y: 13, z: -560, rot: -Math.PI / 2, col: '#00f5d4' },
    { text: 'LEONIDA AIR', sub: 'INTL DEPARTURES', x: -760, y: 20, z: 640, rot: 0, col: '#ff52a8' },
    { text: 'SKYLINE JET', sub: 'PRIVATE CHARTERS', x: -920, y: 14, z: 655, rot: 0, col: '#38bdf8' },
    { text: 'VICE DOCKS', sub: 'CARGO & MARINA', x: 360, y: 14, z: 700, rot: Math.PI / 2, col: '#ff944d' },
    { text: 'YACHT CLUB', sub: 'BOAT RENTAL', x: 540, y: 12, z: 740, rot: -Math.PI / 2, col: '#00f0ff' },
    { text: 'RODEO GRILL', sub: 'RANCH & STEAKS', x: -880, y: 11, z: -660, rot: 0, col: '#f97316' },
    { text: 'VILLA ESTATES', sub: 'LITTLE VICE KEYS', x: -560, y: 11, z: -40, rot: Math.PI / 2, col: '#ff6ec7' },
    { text: 'STARFISH VIP', sub: 'ISLAND MANSION', x: 1140, y: 13, z: -40, rot: -Math.PI / 2, col: '#ff3bd4' },
    { text: 'FORT LEONIDA', sub: 'MILITARY SECTOR', x: 400, y: 15, z: -660, rot: Math.PI / 2, col: '#ef4444' },
    { text: 'TURBO GARAGE', sub: 'MODS & NITRO', x: -300, y: 11, z: 80, rot: -Math.PI / 2, col: '#22c55e' },
    { text: 'SUNSET BAR', sub: 'ROOFTOP LOUNGE', x: 360, y: 15, z: 60, rot: Math.PI / 2, col: '#ff2a85' },
    { text: 'MEGA STORE', sub: '24/7 SUPERMARKET', x: -340, y: 12, z: -220, rot: Math.PI / 2, col: '#38bdf8' }
  ];
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const signGeo = new THREE.BoxGeometry(17, 4.4, 0.5);
  for (const s of signs) {
    const faceMat = new THREE.MeshBasicMaterial({ map: createSignTexture(s.text, '#110a2a', s.col, s.sub) });
    const mesh = new THREE.Mesh(signGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    mesh.position.set(s.x, s.y, s.z);
    mesh.rotation.y = s.rot;
    scene.add(mesh);
  }
}

export function buildTropicalCoastlineProps(scene, world) {
  const rng = makeRng(404);
  const palmTallInst = [];
  const palmBendInst = [];
  const treeInst = [];
  const cactusInst = [];
  const rockInst = [];
  const tlInst = [];

  const palmTallAsset = getAsset('nat_palm_tall');
  const palmBendAsset = getAsset('nat_palm_bend');
  const treeAsset = getAsset('nat_tree');
  const cactusAsset = getAsset('nat_cactus');
  const rockAsset = getAsset('nat_rock');
  const tlAsset = getAsset('prop_traffic_light');

  // Expanded Traffic Light coverage (36 intersections)
  if (tlAsset) {
    const tlScale = 4.7 / Math.max(0.2, tlAsset.size.y);
    for (const rx of [-580, -320, -140, 140, 380, 560]) {
      for (const rz of [-640, -400, -120, 140, 400, 680]) {
        tlInst.push({ x: rx + 9.0, y: 0, z: rz + 9.0, scale: tlScale, rotY: 0 });
        tlInst.push({ x: rx - 9.0, y: 0, z: rz - 9.0, scale: tlScale, rotY: Math.PI });
      }
    }
    addInstancedAsset(scene, 'prop_traffic_light', tlInst);
  }

  const pushPalm = (x, z) => {
    const useBend = rng() > 0.52;
    const h = 8.8 + rng() * 4.2;
    if (useBend && palmBendAsset) {
      const s = h / Math.max(0.2, palmBendAsset.size.y);
      palmBendInst.push({ x, y: 0, z, scale: s, rotY: rng() * Math.PI * 2 });
    } else if (palmTallAsset) {
      const s = h / Math.max(0.2, palmTallAsset.size.y);
      palmTallInst.push({ x, y: 0, z, scale: s, rotY: rng() * Math.PI * 2 });
    }
  };

  for (let z = -1240; z <= 1240; z += 26) {
    pushPalm(582, z);
    pushPalm(624, z + 13);
  }
  for (let z = -420; z <= 420; z += 30) {
    pushPalm(1030, z);
    pushPalm(1360, z);
  }
  for (const rx of [-580, -320, -140, 140, 380]) {
    for (let z = -1040; z <= 1040; z += 56) {
      if (!world.roadsZ.some((rz) => Math.abs(z - rz) < 16)) {
        if (rng() > 0.3) pushPalm(rx + 10.8, z + 14);
        else if (treeAsset) {
          const s = (5.4 + rng() * 2.2) / Math.max(0.2, treeAsset.size.y);
          treeInst.push({ x: rx - 10.8, y: 0, z: z + 14, scale: s, rotY: rng() * Math.PI * 2 });
        }
      }
    }
  }

  // Central Park Trees (x=-44..44, z=-34..54, avoiding cross-paths x=+-6 / z=10+-6 and central fountain)
  if (treeAsset) {
    const parkTreeSpots = [
      [-34, -22], [-22, -26], [-32, -8], [22, -26], [34, -20], [30, -8],
      [-34, 28], [-22, 44], [-36, 42], [24, 42], [35, 28], [32, 45]
    ];
    for (const [px, pz] of parkTreeSpots) {
      const s = (6.0 + rng() * 2.4) / Math.max(0.2, treeAsset.size.y);
      treeInst.push({ x: px, y: 0.25, z: pz, scale: s, rotY: rng() * Math.PI * 2 });
    }
  }

  // Urban Pocket Parks & Villas Gardens
  const insideBuilding = (px, pz) =>
    world.colliders.some((c) => px >= c.minX - 2.5 && px <= c.maxX + 2.5 && pz >= c.minZ - 2.5 && pz <= c.maxZ + 2.5);
  for (let i = 0; i < 165; i++) {
    const px = -980 + rng() * 1480;
    const pz = -980 + rng() * 1920;
    if (world._isNearRoadOrSpecial(px, pz, 16) || insideBuilding(px, pz)) continue;
    if (treeAsset && rng() > 0.22) {
      const s = (5.2 + rng() * 2.8) / Math.max(0.2, treeAsset.size.y);
      treeInst.push({ x: px, y: 0, z: pz, scale: s, rotY: rng() * Math.PI * 2 });
    } else if (rockAsset) {
      const s = (1.7 + rng() * 1.4) / Math.max(0.2, rockAsset.size.y);
      rockInst.push({ x: px, y: 0, z: pz, scale: s, rotY: rng() * Math.PI * 2 });
    }
  }

  // Desert cacti & rocks
  for (let i = 0; i < 85; i++) {
    const cx = -1300 + rng() * 780;
    const cz = -1300 + rng() * 780;
    if (world._isNearRoadOrSpecial(cx, cz, 22)) continue;
    if (cactusAsset && rng() > 0.35) {
      const s = (4.4 + rng() * 3.0) / Math.max(0.2, cactusAsset.size.y);
      cactusInst.push({ x: cx, y: 0, z: cz, scale: s, rotY: rng() * Math.PI * 2 });
    } else if (rockAsset) {
      const s = (2.8 + rng() * 3.2) / Math.max(0.2, rockAsset.size.y);
      rockInst.push({ x: cx, y: 0, z: cz, scale: s, rotY: rng() * Math.PI * 2 });
    }
  }

  if (palmTallInst.length && palmTallAsset) addInstancedAsset(scene, 'nat_palm_tall', palmTallInst);
  if (palmBendInst.length && palmBendAsset) addInstancedAsset(scene, 'nat_palm_bend', palmBendInst);
  if (treeInst.length && treeAsset) addInstancedAsset(scene, 'nat_tree', treeInst);
  if (cactusInst.length && cactusAsset) addInstancedAsset(scene, 'nat_cactus', cactusInst);
  if (rockInst.length && rockAsset) addInstancedAsset(scene, 'nat_rock', rockInst);

  // Leonida Countryside / Ranch Biome
  const houseAsset = getAsset('rur_house');
  const fenceAsset = getAsset('rur_fence');
  const hayAsset = getAsset('rur_hay');
  const benchAsset = getAsset('prop_bench');

  const farmSpots = [
    { x: -1020, z: -760 },
    { x: -740, z: -760 },
    { x: -1060, z: -1080 },
    { x: -1080, z: -240 },
    { x: -1080, z: 240 }
  ];
  const houseInst = [];
  const fenceInst = [];
  const hayInst = [];

  for (const fp of farmSpots) {
    if (houseAsset) {
      const hs = 7.8 / Math.max(0.2, houseAsset.size.y);
      houseInst.push({ x: fp.x, y: 0, z: fp.z, scale: hs, rotY: Math.PI * 0.5 });
      const hw = houseAsset.size.x * hs * 0.45;
      const hd = houseAsset.size.z * hs * 0.45;
      world._registerCollider(fp.x - hw, fp.x + hw, fp.z - hd, fp.z + hd, 8);
    }
    if (fenceAsset) {
      const fs = 1.35 / Math.max(0.2, fenceAsset.size.y);
      const stepF = fenceAsset.size.x * fs;
      for (let k = -2; k <= 2; k++) {
        fenceInst.push({ x: fp.x + 22 + k * stepF, y: 0, z: fp.z - 14, scale: fs, rotY: 0 });
        fenceInst.push({ x: fp.x + 22 + k * stepF, y: 0, z: fp.z + 14, scale: fs, rotY: 0 });
        fenceInst.push({ x: fp.x + 10, y: 0, z: fp.z + k * stepF, scale: fs, rotY: Math.PI / 2 });
        fenceInst.push({ x: fp.x + 34, y: 0, z: fp.z + k * stepF, scale: fs, rotY: Math.PI / 2 });
      }
    }
    if (hayAsset) {
      const hys = 1.45 / Math.max(0.2, hayAsset.size.y);
      hayInst.push({ x: fp.x + 18, y: 0, z: fp.z - 4, scale: hys, rotY: 0.4 });
      hayInst.push({ x: fp.x + 24, y: 0, z: fp.z + 5, scale: hys, rotY: 1.2 });
    }
  }
  if (houseInst.length) addInstancedAsset(scene, 'rur_house', houseInst);
  if (fenceInst.length) addInstancedAsset(scene, 'rur_fence', fenceInst);
  if (hayInst.length) addInstancedAsset(scene, 'rur_hay', hayInst);

  // Expanded Park & Sidewalk Benches (55+)
  if (benchAsset) {
    const bs = 1.2 / Math.max(0.2, benchAsset.size.y);
    const benchInst = [];
    for (let z = -650; z <= 650; z += 85) {
      benchInst.push({ x: 575, y: 0, z, scale: bs, rotY: -Math.PI / 2 });
    }
    for (const [bx, bz, rotY] of [
      [-129, 44, -Math.PI / 2], [-129, -8, -Math.PI / 2], [-129, -74, -Math.PI / 2],
      [-151, 14, Math.PI / 2], [-151, -48, Math.PI / 2], [129, -30, Math.PI / 2],
      [-18, 2, 0], [18, 2, 0], [-18, 18, Math.PI], [18, 18, Math.PI],
      [740, -11, 0], [740, 11, Math.PI], [780, -11, 0], [780, 11, Math.PI]
    ]) {
      benchInst.push({ x: bx, y: bx > 690 ? 0.85 : 0, z: bz, scale: bs, rotY });
    }
    addInstancedAsset(scene, 'prop_bench', benchInst);
  }

  // 22 Modern Glass Bus Stops with Glowing Panels along Boulevards (InstancedMesh)
  const busSpots = [];
  for (const rx of [-320, -140, 140, 380]) {
    for (const rz of [-260, 0, 260]) {
      if (rx === -140 && rz === 0) continue; // Keep clear of Starter Plaza
      busSpots.push({ x: rx + 10.6, z: rz + 32, rotY: -Math.PI / 2 });
      busSpots.push({ x: rx - 10.6, z: rz - 32, rotY: Math.PI / 2 });
    }
  }
  const shelterGeo = new THREE.BoxGeometry(1.5, 2.8, 5.2);
  const shelterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 });
  const adGeo = new THREE.BoxGeometry(0.18, 1.9, 1.4);
  const adMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const shelters = new THREE.InstancedMesh(shelterGeo, shelterMat, busSpots.length);
  const ads = new THREE.InstancedMesh(adGeo, adMat, busSpots.length);
  const dummy = new THREE.Object3D();
  busSpots.forEach((b, i) => {
    dummy.position.set(b.x, 1.4, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.updateMatrix();
    shelters.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, 1.35, b.z + 2.2);
    dummy.updateMatrix();
    ads.setMatrixAt(i, dummy.matrix);
    world._registerCollider(b.x - 1, b.x + 1, b.z - 2.6, b.z + 2.6, 3);
  });
  shelters.instanceMatrix.needsUpdate = true;
  ads.instanceMatrix.needsUpdate = true;
  scene.add(shelters, ads);

  // 48 Curbside Static Parked Cars (makes avenues immediately feel alive!)
  const parkKeys = ['veh_sedan', 'veh_sedan_sports', 'veh_hatchback_sports', 'veh_suv_luxury', 'veh_taxi', 'veh_truck'];
  const parkColors = [0xffffff, 0xef4444, 0x3b82f6, 0xfacc15, 0xa855f7, 0x10b981, 0xf97316, 0xe2e8f0];
  const parkedBuckets = new Map();
  let parkedPlaced = 0;
  for (const rx of [-320, -140, 140, 380, 560]) {
    for (let z = -600; z <= 580; z += 76) {
      if (world.roadsZ.some((rz) => Math.abs(z - rz) < 28)) continue;
      for (const side of [-6.6, 6.6]) {
        if (rng() < 0.45 || parkedPlaced >= 52) continue;
        const px = rx + side;
        if (world.reservedZones.some((rz) => Math.hypot(px - rz.x, z - rz.z) < rz.r + 4)) continue;
        if (Math.hypot(px - (-126), z - 34) < 16) continue;
        const key = parkKeys[Math.floor(rng() * parkKeys.length)];
        const asset = getAsset(key);
        if (!asset) continue;
        const targetL = key === 'veh_truck' || key === 'veh_suv_luxury' ? 5.3 : 4.9;
        const scale = targetL / Math.max(0.2, Math.max(asset.size.x, asset.size.z));
        const rotY = (side > 0 ? 0 : Math.PI) + (asset.facesPosZ ? Math.PI : 0);
        if (!parkedBuckets.has(key)) parkedBuckets.set(key, []);
        parkedBuckets.get(key).push({
          x: px,
          y: 0.04,
          z,
          scale,
          rotY,
          colorHex: key === 'veh_taxi' ? 0xfde047 : parkColors[Math.floor(rng() * parkColors.length)]
        });
        world._registerCollider(px - 1.35, px + 1.35, z - 2.6, z + 2.6, 2.2);
        parkedPlaced++;
      }
    }
  }
  for (const [key, list] of parkedBuckets.entries()) {
    addInstancedAsset(scene, key, list);
  }

  // Villa Backyard Turquoise Swimming Pools
  const poolSlabGeo = new THREE.BoxGeometry(9.2, 0.28, 5.4);
  const poolBorderGeo = new THREE.BoxGeometry(10.4, 0.22, 6.6);
  const poolWaterMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, roughness: 0.15, metalness: 0.2 });
  const poolBorderMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const poolSpots = [];
  for (let x = -1140; x <= -600; x += 130) {
    for (let z = -340; z <= 320; z += 140) {
      if (world._isNearRoadOrSpecial(x, z, 22) || insideBuilding(x, z)) continue;
      poolSpots.push([x, z]);
    }
  }
  if (poolSpots.length > 0) {
    const pBorders = new THREE.InstancedMesh(poolBorderGeo, poolBorderMat, poolSpots.length);
    const pWaters = new THREE.InstancedMesh(poolSlabGeo, poolWaterMat, poolSpots.length);
    poolSpots.forEach(([x, z], i) => {
      dummy.position.set(x, 0.11, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      pBorders.setMatrixAt(i, dummy.matrix);
      dummy.position.set(x, 0.15, z);
      dummy.updateMatrix();
      pWaters.setMatrixAt(i, dummy.matrix);
    });
    pBorders.instanceMatrix.needsUpdate = true;
    pWaters.instanceMatrix.needsUpdate = true;
    scene.add(pBorders, pWaters);
  }

  // Beach Umbrellas & Loungers on Vice Beach Sand (InstancedMesh -> minimal draw calls)
  const umbColors = [0xff2a85, 0x00f0ff, 0xfacc15, 0xf97316];
  const umbTopGeo = new THREE.ConeGeometry(2.5, 1.1, 6);
  const umbStickGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.8, 5);
  const loungerGeo = new THREE.BoxGeometry(0.95, 0.36, 2.2);
  const umbCount = 42;
  const umbTops = new THREE.InstancedMesh(umbTopGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }), umbCount);
  const umbSticks = new THREE.InstancedMesh(umbStickGeo, new THREE.MeshLambertMaterial({ color: 0xf8fafc }), umbCount);
  const loungers = new THREE.InstancedMesh(loungerGeo, new THREE.MeshLambertMaterial({ color: 0xf8fafc }), umbCount);
  const uc = new THREE.Color();
  for (let i = 0; i < umbCount; i++) {
    const ux = 660 + rng() * 78;
    const uz = -560 + i * 27;
    if (Math.abs(uz) < 22) continue; // Keep boardwalk pier entry clear
    dummy.position.set(ux, 2.7, uz);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.updateMatrix();
    umbTops.setMatrixAt(i, dummy.matrix);
    umbTops.setColorAt(i, uc.setHex(umbColors[i % umbColors.length]));

    dummy.position.set(ux, 1.4, uz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    umbSticks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(ux + 1.5, 0.22, uz);
    dummy.rotation.set(0, -Math.PI / 6, 0);
    dummy.updateMatrix();
    loungers.setMatrixAt(i, dummy.matrix);
  }
  umbTops.instanceMatrix.needsUpdate = true;
  if (umbTops.instanceColor) umbTops.instanceColor.needsUpdate = true;
  umbSticks.instanceMatrix.needsUpdate = true;
  loungers.instanceMatrix.needsUpdate = true;
  scene.add(umbTops, umbSticks, loungers);
}

export function buildPropertyBeacons(scene) {
  const map = new Map();
  for (const p of PROPERTIES_CATALOG) {
    const group = new THREE.Group();
    group.position.set(p.x, 0.16, p.z);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(6.5, 8.2, 28),
      new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 2.2, 52, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    beam.position.y = 26;
    group.add(ring, beam);
    scene.add(group);
    map.set(p.id, { group, ring, beam });
  }
  return map;
}
