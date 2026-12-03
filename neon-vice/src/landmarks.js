import * as THREE from '../vendor/three.module.min.js';
import { createSignTexture, createGlowTexture } from './gfx-materials.js';
import { cloneVehicleAsset, hasAsset } from './asset-loader.js';

export const PAY_N_SPRAY_STATIONS = [
  { id: 'pns_downtown', x: -118, z: -250 },
  { id: 'pns_beach', x: 402, z: 20 },
  { id: 'pns_villas', x: -558, z: -250 }
];

const SPEED_CAMS = [
  { x: -140, z: -180, rotY: 0 },
  { x: -140, z: 220, rotY: 0 },
  { x: 140, z: -200, rotY: 0 },
  { x: 140, z: 260, rotY: 0 },
  { x: 380, z: -240, rotY: 0 },
  { x: 380, z: 260, rotY: 0 },
  { x: 560, z: 20, rotY: 0 },
  { x: -580, z: 20, rotY: 0 }
];

function buildStyledAirliner(accentHex = 0x00f0ff) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.25, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.2, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.5, flatShading: true });

  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.9, 26, 10), bodyMat);
  fuse.rotation.z = Math.PI / 2;
  fuse.position.y = 3.2;
  fuse.castShadow = true;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5.2, 10), bodyMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(15.5, 3.1, 0);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 2.2), darkMat);
  cockpit.position.set(12.2, 4.3, 0);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.45, 28), bodyMat);
  wing.position.set(1.0, 2.7, 0);
  wing.castShadow = true;

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.8, 0.55), trimMat);
  tailFin.position.set(-10.8, 6.4, 0);
  tailFin.rotation.z = 0.25;

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 10), bodyMat);
  hStab.position.set(-11.2, 3.8, 0);

  for (const ez of [-6.2, 6.2]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 8), trimMat);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(2.2, 2.0, ez);
    g.add(pod);
  }
  g.add(fuse, nose, cockpit, wing, tailFin, hStab);
  return g;
}

export function buildWorldLandmarks(scene, world) {
  const glowTex = createGlowTexture();

  // Register reserved zones so random buildings never overlap landmarks
  world.reservedZones.push(
    { x: 0, z: 10, r: 58 },      // Vice Central Park
    { x: -116, z: 28, r: 28 },   // Starter Boulevard Plaza
    { x: 690, z: 0, r: 30 },     // Boardwalk Pier Entry
    ...PAY_N_SPRAY_STATIONS.map((s) => ({ x: s.x, z: s.z, r: 24 }))
  );

  // 1. VICE CENTRAL PARK & ANIMATED NEON FOUNTAIN (x=0, z=10)
  const parkGroup = new THREE.Group();
  parkGroup.position.set(0, 0.06, 10);

  const curbOuter = new THREE.Mesh(
    new THREE.BoxGeometry(96, 0.24, 96),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
  );
  curbOuter.receiveShadow = true;
  const lawn = new THREE.Mesh(
    new THREE.BoxGeometry(91, 0.28, 91),
    new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.85 })
  );
  lawn.receiveShadow = true;
  parkGroup.add(curbOuter, lawn);

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 });
  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.31, 94), pathMat);
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(94, 0.31, 8.5), pathMat);
  parkGroup.add(pathNS, pathEW);

  // Central multi-tier neon water fountain
  const fPool = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 12.2, 1.1, 20),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, flatShading: true })
  );
  fPool.position.y = 0.65;
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(10.3, 10.3, 0.9, 20),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, roughness: 0.15, metalness: 0.35 })
  );
  fWater.position.y = 0.85;
  const fRing = new THREE.Mesh(
    new THREE.TorusGeometry(10.8, 0.24, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  fRing.rotation.x = Math.PI / 2;
  fRing.position.y = 1.25;
  const fPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2.5, 6.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, flatShading: true })
  );
  fPillar.position.y = 3.2;
  const fPlume = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 7.5, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  fPlume.rotation.x = Math.PI;
  fPlume.position.y = 7.4;
  parkGroup.add(fPool, fWater, fRing, fPillar, fPlume);
  scene.add(parkGroup);
  world._registerCollider(-11.5, 11.5, -1.5, 21.5, 6.5);

  // 2. OCEAN BEACH BOARDWALK PIER & GIANT SPINNING FERRIS WHEEL (x=685..865, z=0)
  const pierGroup = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x9c6b43, roughness: 0.82, flatShading: true });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(176, 1.4, 28), deckMat);
  pierDeck.position.set(773, 0.15, 0);
  pierDeck.receiveShadow = true;
  pierGroup.add(pierDeck);

  // Pier stilts into ocean
  const stiltGeo = new THREE.CylinderGeometry(0.45, 0.5, 5.2, 6);
  const stiltMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
  for (let px = 705; px <= 855; px += 25) {
    for (const pz of [-12.5, 12.5]) {
      const stilt = new THREE.Mesh(stiltGeo, stiltMat);
      stilt.position.set(px, -2.0, pz);
      pierGroup.add(stilt);
    }
  }
  // Neon Pier Arches & Boardwalk Stalls
  const pierArchMat = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
  const pierCyanMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  for (const ax of [700, 745, 790]) {
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.2, 0.55), pierCyanMat);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.2, 0.55), pierCyanMat);
    postL.position.set(ax, 3.8, -13);
    postR.position.set(ax, 3.8, 13);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 26.6), pierArchMat);
    topBar.position.set(ax, 6.9, 0);
    pierGroup.add(postL, postR, topBar);
  }
  // Giant Ferris Wheel at Pier End (x=835, z=0)
  const ferrisBase = new THREE.Group();
  ferrisBase.position.set(835, 0.85, 0);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.3, flatShading: true });
  for (const dz of [-4.2, 4.2]) {
    for (const tilt of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 29, 1.1), steelMat);
      leg.position.set(Math.sin(tilt) * 8.5, 13.5, dz);
      leg.rotation.z = tilt;
      leg.castShadow = true;
      ferrisBase.add(leg);
    }
  }

  const ferrisWheel = new THREE.Group();
  ferrisWheel.position.set(0, 26, 0);
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(20.5, 0.45, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xff2a85 })
  );
  const innerRim = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.3, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0x00f0ff })
  );
  const r2 = outerRim.clone();
  r2.position.z = 3.2;
  outerRim.position.z = -3.2;
  const ir2 = innerRim.clone();
  ir2.position.z = 3.2;
  innerRim.position.z = -3.2;
  ferrisWheel.add(outerRim, r2, innerRim, ir2);

  const ferrisCabins = [];
  const spokeGeo = new THREE.BoxGeometry(0.32, 41, 0.32);
  const cabGeo = new THREE.BoxGeometry(2.6, 2.8, 3.6);
  const cabColors = [0x00f0ff, 0xff2a85, 0xfacc15, 0xa855f7];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 8;
    const spoke = new THREE.Mesh(spokeGeo, steelMat);
    spoke.rotation.z = a;
    const spokeB = spoke.clone();
    spoke.position.z = -3.2;
    spokeB.position.z = 3.2;
    ferrisWheel.add(spoke, spokeB);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const cabPivot = new THREE.Group();
    cabPivot.position.set(Math.cos(a) * 20.5, Math.sin(a) * 20.5, 0);
    const cab = new THREE.Mesh(
      cabGeo,
      new THREE.MeshStandardMaterial({ color: cabColors[i % cabColors.length], emissive: 0x111122, flatShading: true })
    );
    cab.position.y = -1.4;
    cabPivot.add(cab);
    ferrisWheel.add(cabPivot);
    ferrisCabins.push(cabPivot);
  }
  ferrisBase.add(ferrisWheel);
  pierGroup.add(ferrisBase);
  scene.add(pierGroup);

  // Beach Lifeguard Towers
  for (const lz of [-280, 280]) {
    const lg = new THREE.Group();
    lg.position.set(715, 0, lz);
    const stilts = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 3.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, flatShading: true }));
    stilts.position.y = 1.7;
    const shack = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 3.6), new THREE.MeshStandardMaterial({ color: 0xef4444, flatShading: true }));
    shack.position.y = 4.6;
    shack.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.4, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.6;
    lg.add(stilts, shack, roof);
    scene.add(lg);
    world._registerCollider(713, 717, lz - 2, lz + 2, 6);
  }

  // 3. WELCOME TO NEON VICE HIGHWAY ARCH (x=-140, z=-460)
  const archGroup = new THREE.Group();
  archGroup.position.set(-140, 0, -460);
  const archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 });
  for (const sx of [-12, 12]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 13, 1.6), archMat);
    col.position.set(sx, 6.5, 0);
    col.castShadow = true;
    archGroup.add(col);
    world._registerCollider(-140 + sx - 1, -140 + sx + 1, -461, -459, 13);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(26, 4.6, 1.2), archMat);
  archBeam.position.set(0, 13.5, 0);
  const archSignMat = new THREE.MeshBasicMaterial({ map: createSignTexture('NEON VICE', '#160a33', '#ff2a85', 'WELCOME TO LEONIDA') });
  const archSign = new THREE.Mesh(new THREE.BoxGeometry(23, 4.2, 1.35), [archMat, archMat, archMat, archMat, archSignMat, archSignMat]);
  archSign.position.set(0, 13.5, 0);
  archGroup.add(archBeam, archSign);
  scene.add(archGroup);

  // 4. 3x DRIVE-THROUGH "PAY 'N' SPRAY" AUTO REPAIR BAYS
  const repairPads = [];
  const pnsSignMat = new THREE.MeshBasicMaterial({ map: createSignTexture("PAY 'N' SPRAY", '#062c22', '#10b981', 'REPAIR + RESET') });
  const bayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.4 });
  for (const st of PAY_N_SPRAY_STATIONS) {
    const bg = new THREE.Group();
    bg.position.set(st.x, 0, st.z);

    for (const px of [-7.5, 7.5]) {
      for (const pz of [-5.5, 5.5]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 0.9), bayMat);
        pillar.position.set(px, 3.1, pz);
        pillar.castShadow = true;
        bg.add(pillar);
        world._registerCollider(st.x + px - 0.6, st.x + px + 0.6, st.z + pz - 0.6, st.z + pz + 0.6, 6.5);
      }
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.6, 13.5), bayMat);
    roof.position.y = 6.8;
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.2, 0.5), [bayMat, bayMat, bayMat, bayMat, pnsSignMat, pnsSignMat]);
    fascia.position.set(0, 7.1, 7.0);
    const fasciaBack = fascia.clone();
    fasciaBack.position.z = -7.0;
    const padGlow = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 6.2, 24),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
    );
    padGlow.rotation.x = -Math.PI / 2;
    padGlow.position.y = 0.14;
    const padCenter = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 13),
      new THREE.MeshBasicMaterial({ map: glowTex, color: 0x10b981, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    padCenter.rotation.x = -Math.PI / 2;
    padCenter.position.y = 0.1;
    bg.add(roof, fascia, fasciaBack, padGlow, padCenter);
    scene.add(bg);
    repairPads.push({ ...st, ring: padGlow, cooldown: 0 });
  }

  // 5. PORT VICEGRIP CRANES, STACKED SHIPPING CONTAINERS & ROTATING LIGHTHOUSE
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.3, roughness: 0.45, flatShading: true });
  for (const [cx, cz] of [[460, 815], [460, 900], [645, 815]]) {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 34, 4.2), craneMat);
    tower.position.y = 17;
    tower.castShadow = true;
    const boom = new THREE.Mesh(new THREE.BoxGeometry(34, 2.4, 2.6), craneMat);
    boom.position.set(8, 32, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.2, 4.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, flatShading: true }));
    cab.position.set(-2, 29, 0);
    cg.add(tower, boom, cab);
    scene.add(cg);
    world._registerCollider(cx - 2.5, cx + 2.5, cz - 2.5, cz + 2.5, 34);
  }

  // Shipping containers (InstancedMesh)
  const contSpots = [];
  const contColors = [0xdc2626, 0x2563eb, 0x059669, 0xf59e0b, 0x7c3aed];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 5; col++) {
      const x = 445 + col * 14;
      const z = 740 + row * 12;
      contSpots.push({ x, y: 1.8, z, color: contColors[(row + col) % contColors.length] });
      world._registerCollider(x - 6, x + 6, z - 2.2, z + 2.2, 4);
      if ((row + col) % 2 === 0) {
        contSpots.push({ x, y: 5.4, z, color: contColors[(row + col + 2) % contColors.length] });
      }
    }
  }
  const contGeo = new THREE.BoxGeometry(11.8, 3.5, 4.2);
  const contMesh = new THREE.InstancedMesh(contGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, flatShading: true }), contSpots.length);
  contMesh.castShadow = true;
  contMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  contSpots.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    contMesh.setMatrixAt(i, dummy.matrix);
    contMesh.setColorAt(i, tmpCol.setHex(c.color));
  });
  contMesh.instanceMatrix.needsUpdate = true;
  if (contMesh.instanceColor) contMesh.instanceColor.needsUpdate = true;
  scene.add(contMesh);

  // Rotating Harbor Lighthouse (822, 795)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(822, 0.5, 795);
  const lhBody = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 4.4, 28, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, flatShading: true })
  );
  lhBody.position.y = 14;
  lhBody.castShadow = true;
  const lhStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.8, 8, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, flatShading: true })
  );
  lhStripe.position.y = 16;
  const lhTop = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 3.5, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  lhTop.position.y = 29;
  const lhBeam = new THREE.Mesh(
    new THREE.ConeGeometry(16, 95, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  lhBeam.rotation.x = Math.PI / 2;
  lhBeam.position.set(0, 29, 48);
  const lhPivot = new THREE.Group();
  lhPivot.add(lhBeam);
  lhGroup.add(lhBody, lhStripe, lhTop, lhPivot);
  scene.add(lhGroup);

  // 6. AIRPORT HANGARS, AIRLINERS, ATC RADAR & RUNWAY CHASE LIGHTS
  const hangarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35, roughness: 0.5, flatShading: true });
  for (const [hx, hz] of [[-1075, 750], [-745, 750]]) {
    const hg = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 46, 12, 1, false, 0, Math.PI), hangarMat);
    hg.rotation.z = Math.PI / 2;
    hg.rotation.y = Math.PI / 2;
    hg.scale.set(1, 0.72, 1);
    hg.position.set(hx, 0, hz);
    hg.castShadow = true;
    scene.add(hg);
    world._registerCollider(hx - 22, hx + 22, hz - 22, hz + 22, 16);
  }
  for (const [ax, az, rot, col] of [
    [-1080, 822, 0.25, 0x00f0ff],
    [-750, 822, -0.3, 0xff2a85],
    [-1130, 1045, 0.12, 0xfacc15]
  ]) {
    const jet = buildStyledAirliner(col);
    jet.position.set(ax, 0.1, az);
    jet.rotation.y = rot;
    scene.add(jet);
    world._registerCollider(ax - 12, ax + 12, az - 12, az + 12, 8);
  }

  // Spinning ATC Radar Dish above tower (-940, 82, 700)
  const atcRadar = new THREE.Mesh(new THREE.BoxGeometry(10, 2.2, 1.4), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
  atcRadar.position.set(-940, 82.5, 700);
  scene.add(atcRadar);

  // Runway Strobe Lights
  const strobeDots = [];
  for (let x = -1240; x <= -460; x += 65) {
    strobeDots.push({ x, z: 871 });
    strobeDots.push({ x, z: 929 });
  }
  const strobeGeo = new THREE.SphereGeometry(0.65, 6, 6);
  const strobeMesh = new THREE.InstancedMesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), strobeDots.length);
  strobeDots.forEach((s, i) => {
    dummy.position.set(s.x, 0.45, s.z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    strobeMesh.setMatrixAt(i, dummy.matrix);
  });
  strobeMesh.instanceMatrix.needsUpdate = true;
  scene.add(strobeMesh);

  // 7. GRASSRIVERS WINDMILLS & CANYON MESAS
  const windmills = [];
  for (const [wx, wz] of [[-1000, -795], [-720, -795], [-1040, -1115]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0, wz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.85, 16, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8, flatShading: true }));
    mast.position.y = 8;
    mast.castShadow = true;
    const hub = new THREE.Group();
    hub.position.set(0, 15.5, 0.8);
    const bladeGeo = new THREE.BoxGeometry(1.1, 10.5, 0.18);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, flatShading: true });
    for (let b = 0; b < 3; b++) {
      const bl = new THREE.Mesh(bladeGeo, bladeMat);
      bl.rotation.z = (b * Math.PI) / 3;
      hub.add(bl);
    }
    wg.add(mast, hub);
    scene.add(wg);
    windmills.push(hub);
  }
  const mesaMat = new THREE.MeshStandardMaterial({ color: 0xb96643, roughness: 0.9, flatShading: true });
  for (const [mx, mz, mr, mh] of [
    [-1330, -1330, 52, 46],
    [-1120, -1350, 42, 34],
    [-800, -1350, 46, 38],
    [-1350, -1040, 48, 42],
    [-1350, -760, 40, 32],
    [-640, -1120, 34, 26]
  ]) {
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(mr * 0.65, mr, mh, 7), mesaMat);
    mesa.position.set(mx, mh * 0.5, mz);
    mesa.castShadow = true;
    mesa.receiveShadow = true;
    scene.add(mesa);
    world._registerCollider(mx - mr * 0.72, mx + mr * 0.72, mz - mr * 0.72, mz + mr * 0.72, mh);
  }

  // 8. 8x SPEED CAMERAS (RADAR TRAPS) ALONG BOULEVARDS
  const speedCams = [];
  const camMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 });
  const radarHeadMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  for (const sc of SPEED_CAMS) {
    const g = new THREE.Group();
    g.position.set(sc.x, 0, sc.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 6.2, 6), camMat);
    pole.position.set(9.2, 3.1, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), radarHeadMat);
    box.position.set(9.2, 6.2, 0);
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 0.5),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.35 })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.09;
    g.add(pole, box, strip);
    scene.add(g);
    speedCams.push({ ...sc, cooldown: 0 });
  }

  // 9. 9x FLOATING ROTATING STUNT HOOPS ABOVE WORLD RAMPS
  const stuntHoops = [];
  const hoopGeo = new THREE.TorusGeometry(4.8, 0.38, 8, 24);
  const hoopMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const r of world.ramps) {
    const distFwd = r.length * 0.5 + 11.5;
    const hx = r.cx - Math.sin(r.rotY) * distFwd;
    const hz = r.cz - Math.cos(r.rotY) * distFwd;
    const hy = r.height + 4.4;
    const ring = new THREE.Mesh(hoopGeo, hoopMat);
    ring.position.set(hx, hy, hz);
    ring.rotation.y = r.rotY;
    scene.add(ring);
    stuntHoops.push({ mesh: ring, x: hx, y: hy, z: hz, cooldown: 0 });
  }

  // 10. AMBIENT SKY PLANES, SEAGULLS & CRUISING YACHTS
  const skyCraft = [];
  for (let i = 0; i < 3; i++) {
    const plane = buildStyledAirliner(i === 0 ? 0x00f0ff : i === 1 ? 0xff2a85 : 0xfacc15);
    plane.scale.setScalar(0.62);
    scene.add(plane);
    skyCraft.push({ mesh: plane, cx: -150 + i * 260, cz: -100 + i * 180, rx: 680 + i * 160, rz: 620 + i * 140, y: 108 + i * 18, phase: i * 2.1, spd: 0.055 - i * 0.008 });
  }

  // 24 Circling Seagulls (InstancedMesh)
  const birdCount = 24;
  const birdGeo = new THREE.ConeGeometry(0.42, 1.3, 4);
  birdGeo.rotateX(Math.PI / 2);
  const birds = new THREE.InstancedMesh(birdGeo, new THREE.MeshBasicMaterial({ color: 0xf8fafc }), birdCount);
  const birdData = Array.from({ length: birdCount }, (_, i) => ({
    cx: i < 16 ? 760 : 0,
    cz: i < 16 ? -240 + (i % 8) * 75 : 10,
    y: 26 + (i % 5) * 6,
    rad: 22 + (i % 6) * 8,
    ang: (i * Math.PI * 2) / 8,
    spd: 0.55 + (i % 4) * 0.14
  }));
  scene.add(birds);

  // 6 Cruising Ocean Yachts
  const yachts = [];
  for (let i = 0; i < 6; i++) {
    let mesh;
    if (hasAsset('veh_boat_speed')) {
      const cloned = cloneVehicleAsset('veh_boat_speed', 8.5, [0xf8fafc, 0x00f0ff, 0xff2a85][i % 3], 0.35);
      mesh = cloned?.group;
    }
    if (!mesh) {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 7.5), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    }
    const x = 865 + (i % 3) * 38;
    const z = -650 + i * 250;
    const dir = i % 2 === 0 ? 1 : -1;
    mesh.position.set(x, -0.35, z);
    mesh.rotation.y = dir > 0 ? Math.PI : 0;
    scene.add(mesh);
    yachts.push({ mesh, x, z, dir, speed: 9 + (i % 3) * 2.5 });
  }

  return {
    update(dt, time, _world, player, fx, audio, callbacks) {
      // Ferris wheel + self-leveling cabins
      ferrisWheel.rotation.z += dt * 0.22;
      for (const c of ferrisCabins) {
        c.rotation.z = -ferrisWheel.rotation.z;
      }

      // Fountain pulse & lighthouse beam sweep
      fRing.rotation.z += dt * 1.4;
      fPlume.scale.set(1 + Math.sin(time * 5) * 0.08, 0.92 + Math.sin(time * 7) * 0.14, 1 + Math.sin(time * 5) * 0.08);
      lhPivot.rotation.y += dt * 0.65;
      atcRadar.rotation.y += dt * 1.1;
      for (const wm of windmills) wm.rotation.z += dt * 1.15;

      // Sky airplanes
      for (const p of skyCraft) {
        p.phase += dt * p.spd;
        const x = p.cx + Math.cos(p.phase) * p.rx;
        const z = p.cz + Math.sin(p.phase) * p.rz;
        const nx = p.cx + Math.cos(p.phase + 0.02) * p.rx;
        const nz = p.cz + Math.sin(p.phase + 0.02) * p.rz;
        p.mesh.position.set(x, p.y, z);
        p.mesh.rotation.y = Math.atan2(nx - x, nz - z) - Math.PI * 0.5;
        p.mesh.rotation.x = 0.16;
      }

      // Circling seagulls
      for (let i = 0; i < birdData.length; i++) {
        const b = birdData[i];
        b.ang += dt * b.spd;
        const bx = b.cx + Math.cos(b.ang) * b.rad;
        const bz = b.cz + Math.sin(b.ang) * b.rad;
        dummy.position.set(bx, b.y + Math.sin(time * 4 + i) * 0.8, bz);
        dummy.rotation.set(0, -b.ang, Math.sin(time * 7 + i) * 0.18);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        birds.setMatrixAt(i, dummy.matrix);
      }
      birds.instanceMatrix.needsUpdate = true;

      // Ocean yachts
      for (const y of yachts) {
        y.z += y.dir * y.speed * dt;
        if (y.z > 900) { y.z = 900; y.dir = -1; y.mesh.rotation.y = 0; }
        else if (y.z < -900) { y.z = -900; y.dir = 1; y.mesh.rotation.y = Math.PI; }
        y.mesh.position.set(y.x, -0.35 + Math.sin(time * 2.5 + y.x) * 0.14, y.z);
      }

      // Stunt hoops spin + check
      const pPos = player.vehicle ? player.vehicle.pos : player.pos;
      for (const h of stuntHoops) {
        h.mesh.rotation.z += dt * 1.5;
        if (h.cooldown > 0) h.cooldown -= dt;
        else if (player.vehicle && Math.hypot(pPos.x - h.x, pPos.y - h.y, pPos.z - h.z) < 7.2) {
          h.cooldown = 25;
          fx?.emitBurst(h.x, h.y, h.z, 0xfacc15, 16);
          audio?.playCash?.();
          callbacks?.onStuntRing?.(1200);
        }
      }

      // Speed cameras check
      const kmh = player.vehicle ? Math.round(Math.abs(player.vehicle.speed) * 3.2) : 0;
      for (const sc of speedCams) {
        if (sc.cooldown > 0) sc.cooldown -= dt;
        else if (player.vehicle && kmh >= 105 && Math.hypot(pPos.x - sc.x, pPos.z - sc.z) < 11) {
          sc.cooldown = 20;
          fx?.emitBurst(sc.x, 2.5, sc.z, 0x00f0ff, 12);
          const amt = Math.round(250 + kmh * 2.5);
          audio?.playCash?.();
          callbacks?.onSpeedCam?.(kmh, amt);
        }
      }

      // Pay 'n' Spray repair pads check
      for (const pad of repairPads) {
        pad.ring.rotation.z += dt * 1.6;
        if (pad.cooldown > 0) pad.cooldown -= dt;
        else if (player.vehicle && Math.hypot(pPos.x - pad.x, pPos.z - pad.z) < 8.5) {
          pad.cooldown = 28;
          fx?.emitBurst(pad.x, 1.5, pad.z, 0x10b981, 16);
          audio?.playCash?.();
          callbacks?.onRepair?.();
        }
      }
    }
  };
}
