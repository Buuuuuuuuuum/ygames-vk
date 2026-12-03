import * as THREE from '../vendor/three.module.min.js';
import {
  WORLD_HALF,
  COAST_X,
  ISLAND_BOUNDS,
  BRIDGES,
  DISTRICTS,
  PROPERTIES_CATALOG,
  STASH_CASES
} from './catalog.js';
import {
  setupSunsetLighting,
  applyDayNightCycle,
  createGrassTexture,
  createDesertTexture,
  createUrbanBlockTexture,
  createSandTexture,
  createWaterTexture
} from './gfx-materials.js';
import {
  cloneVehicleAsset,
  cloneStaticProp,
  hasAsset
} from './asset-loader.js';
import {
  buildLeonidaStreets,
  buildLeonidaBuildings,
  buildTropicalCoastlineProps,
  buildPropertyBeacons
} from './city-kit.js';
import { buildWorldLandmarks, PAY_N_SPRAY_STATIONS } from './landmarks.js';

export class CityWorld {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.spatial = new Map();
    this.cellSize = 64;
    this.ramps = [];
    this.reservedZones = [];
    this.roadsX = [-1220, -900, -580, -320, -140, 140, 380, 560];
    this.roadsZ = [-1220, -920, -640, -400, -120, 140, 400, 680, 980, 1220];
    this.minimapBg = null;
    this.nightMode = 'auto';
    this.timeOfDay = 0.08;
    this.nightFactor = 0;
    this.destructibles = [];
    this.activeGeysers = [];
    this.showcasePos = { x: -115, z: 22 };
    this.showcaseGroup = null;

    this.atm = setupSunsetLighting(scene);
    this.skyDome = this.atm.skyDome;
    this.sunLight = this.atm.sunLight;

    this._buildTerrainZones();
    buildLeonidaStreets(scene, this);
    this._buildBridgesAndSpecialStructures();
    this._buildRamps();
    this.landmarks = buildWorldLandmarks(scene, this);
    buildLeonidaBuildings(scene, this);
    buildTropicalCoastlineProps(scene, this);
    this._buildDestructibles();
    this._buildShowcasePedestal();
    this.propertyBeacons = buildPropertyBeacons(scene);
    this.caseMeshes = this._buildStashCases();
    this._buildMinimapBackground();
  }

  _registerCollider(minX, maxX, minZ, maxZ, maxY = 20) {
    const box = { minX, maxX, minZ, maxZ, maxY };
    this.colliders.push(box);
    const x0 = Math.floor(minX / this.cellSize);
    const x1 = Math.floor(maxX / this.cellSize);
    const z0 = Math.floor(minZ / this.cellSize);
    const z1 = Math.floor(maxZ / this.cellSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = `${cx},${cz}`;
        if (!this.spatial.has(key)) this.spatial.set(key, []);
        this.spatial.get(key).push(box);
      }
    }
  }

  _buildTerrainZones() {
    // Lush Tropical Meadow Base (Villas & Countryside)
    const grassMat = new THREE.MeshLambertMaterial({ map: createGrassTexture() });
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2),
      grassMat
    );
    base.rotation.x = -Math.PI / 2;
    base.receiveShadow = true;
    this.scene.add(base);

    // Urban Concrete City District Slab (Downtown + Neon Strip + Beachblocks + Harbor)
    const urbanMat = new THREE.MeshStandardMaterial({
      map: createUrbanBlockTexture(),
      roughness: 0.78,
      metalness: 0.05
    });
    const urbanCore = new THREE.Mesh(new THREE.PlaneGeometry(1060, 2740), urbanMat);
    urbanCore.rotation.x = -Math.PI / 2;
    urbanCore.position.set(60, 0.015, 0);
    urbanCore.receiveShadow = true;
    this.scene.add(urbanCore);

    // Grassrivers / Countryside Ranch & Canyon
    const desert = new THREE.Mesh(
      new THREE.PlaneGeometry(980, 940),
      new THREE.MeshLambertMaterial({ map: createDesertTexture() })
    );
    desert.rotation.x = -Math.PI / 2;
    desert.position.set(-900, 0.025, -900);
    desert.receiveShadow = true;
    this.scene.add(desert);

    // Vice Beach Golden Rippled Sand
    const beach = new THREE.Mesh(
      new THREE.PlaneGeometry(195, 2720),
      new THREE.MeshLambertMaterial({ map: createSandTexture() })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(685, 0.03, 0);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Sparkling Tropical Ocean with Animated Wave Texture
    this.waterTex = createWaterTexture();
    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(780, WORLD_HALF * 2),
      new THREE.MeshStandardMaterial({
        map: this.waterTex,
        color: 0x38bdf8,
        emissive: 0x064e63,
        metalness: 0.42,
        roughness: 0.14,
        envMapIntensity: 1.4,
        transparent: true,
        opacity: 0.93
      })
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(1140, -0.65, 0);
    this.scene.add(this.waterMesh);

    // Crisp White Coastline Surf Foam Line
    this.foamStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 2680),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.52 })
    );
    this.foamStrip.rotation.x = -Math.PI / 2;
    this.foamStrip.position.set(778, -0.45, 0);
    this.scene.add(this.foamStrip);

    // Leonida Keys / Starfish Island
    const iw = ISLAND_BOUNDS.maxX - ISLAND_BOUNDS.minX;
    const il = ISLAND_BOUNDS.maxZ - ISLAND_BOUNDS.minZ;
    const islandMesh = new THREE.Mesh(
      new THREE.BoxGeometry(iw, 2.2, il),
      new THREE.MeshLambertMaterial({ map: createGrassTexture() })
    );
    islandMesh.position.set((ISLAND_BOUNDS.minX + ISLAND_BOUNDS.maxX) * 0.5, -0.9, 0);
    islandMesh.receiveShadow = true;
    const islandSand = new THREE.Mesh(
      new THREE.BoxGeometry(iw + 28, 1.2, il + 28),
      new THREE.MeshLambertMaterial({ map: createSandTexture() })
    );
    islandSand.position.set((ISLAND_BOUNDS.minX + ISLAND_BOUNDS.maxX) * 0.5, -0.6, 0);
    this.scene.add(islandMesh, islandSand);

    // Harbor Boat Pier extending into bay
    const dock = new THREE.Mesh(
      new THREE.BoxGeometry(105, 1.2, 66),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 })
    );
    dock.position.set(785, -0.05, 820);
    this.scene.add(dock);

    // Vice International Airport Tarmac + 850m Runway
    const airport = new THREE.Mesh(
      new THREE.PlaneGeometry(1000, 960),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 })
    );
    airport.rotation.x = -Math.PI / 2;
    airport.position.set(-870, 0.03, 880);
    airport.receiveShadow = true;
    this.scene.add(airport);

    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(860, 62),
      new THREE.MeshStandardMaterial({ color: 0x0f121c, roughness: 0.55 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(-860, 0.07, 900);
    runway.receiveShadow = true;
    this.scene.add(runway);

    const dashGeo = new THREE.PlaneGeometry(26, 3.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0x5ef2ff });
    for (let x = -1240; x <= -460; x += 48) {
      const d = new THREE.Mesh(dashGeo, dashMat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(x, 0.09, 900);
      this.scene.add(d);
    }
  }

  _buildBridgesAndSpecialStructures() {
    for (const b of BRIDGES) {
      const span = b.maxX - b.minX;
      const w = b.maxZ - b.minZ;
      const midX = (b.minX + b.maxX) * 0.5;
      const midZ = (b.minZ + b.maxZ) * 0.5;

      const deck = new THREE.Mesh(new THREE.BoxGeometry(span, 1.5, w), new THREE.MeshLambertMaterial({ color: 0x263248 }));
      deck.position.set(midX, b.height - 0.75, midZ);
      this.scene.add(deck);

      const rampW = new THREE.Mesh(new THREE.BoxGeometry(58, 1.2, w), new THREE.MeshLambertMaterial({ color: 0x334155 }));
      rampW.position.set(b.minX - 27, b.height * 0.5 - 0.5, midZ);
      rampW.rotation.z = Math.atan2(b.height, 58);

      const rampE = new THREE.Mesh(new THREE.BoxGeometry(58, 1.2, w), new THREE.MeshLambertMaterial({ color: 0x334155 }));
      rampE.position.set(b.maxX + 27, b.height * 0.5 - 0.5, midZ);
      rampE.rotation.z = -Math.atan2(b.height, 58);
      this.scene.add(rampW, rampE);

      const pylonMat = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
      for (const px of [midX - 75, midX, midX + 75]) {
        for (const pz of [midZ - w * 0.5 + 1.5, midZ + w * 0.5 - 1.5]) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.4, 24, 2.4), pylonMat);
          pylon.position.set(px, b.height + 11, pz);
          this.scene.add(pylon);
        }
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, w), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
        bar.position.set(px, b.height + 22, midZ);
        this.scene.add(bar);
      }
    }

    // Airport ATC Tower
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(9, 13, 72, 8), new THREE.MeshLambertMaterial({ color: 0x475569 }));
    tower.position.set(-940, 36, 700);
    tower.castShadow = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(18, 13, 11, 8), new THREE.MeshBasicMaterial({ color: 0x5ef2ff }));
    top.position.set(-940, 75, 700);
    this.scene.add(tower, top);
    this._registerCollider(-954, -926, 686, 714, 72);

    // Helipad Ring
    const helipad = new THREE.Mesh(new THREE.RingGeometry(11, 15, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    helipad.rotation.x = -Math.PI / 2;
    helipad.position.set(-660, 0.14, 680);
    this.scene.add(helipad);

    // Fort Leonida Military Perimeter Walls (wide gates open)
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const addWall = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 10, d), wallMat);
      m.position.set(x, 5, z);
      m.castShadow = true;
      this.scene.add(m);
      this._registerCollider(x - w * 0.5, x + w * 0.5, z - d * 0.5, z + d * 0.5, 10);
    };
    addWall(380, -610, 120, 4);
    addWall(660, -610, 120, 4);
    addWall(325, -780, 4, 240);
    addWall(325, -1160, 4, 240);
  }

  _isNearRoadOrSpecial(x, z, pad = 17.5) {
    if (x < -340 && z > 580 && z < 1100) return true; // Airport runway & tarmac apron clear
    if (x > 960 && Math.abs(x - 1120) < 22) return true; // Island road
    for (const rx of this.roadsX) {
      if (Math.abs(x - rx) < pad) return true;
    }
    for (const rz of this.roadsZ) {
      if (Math.abs(z - rz) < pad) return true;
    }
    for (const p of PROPERTIES_CATALOG) {
      if (Math.hypot(x - p.x, z - p.z) < 28) return true;
    }
    for (const rz of this.reservedZones) {
      if (Math.hypot(x - rz.x, z - rz.z) < rz.r) return true;
    }
    return false;
  }

  _buildRamps() {
    const specs = [
      { cx: 640, cz: -120, width: 15, length: 24, height: 6.5, rotY: 0 },
      { cx: 640, cz: 160, width: 15, length: 24, height: 6.5, rotY: Math.PI },
      { cx: -60, cz: -160, width: 14, length: 22, height: 5.5, rotY: Math.PI / 2 },
      { cx: -660, cz: 900, width: 18, length: 30, height: 8.5, rotY: Math.PI / 2 },
      { cx: -980, cz: 900, width: 18, length: 30, height: 8.5, rotY: -Math.PI / 2 },
      { cx: 240, cz: 880, width: 14, length: 24, height: 6.5, rotY: 0 },
      { cx: 1200, cz: -160, width: 14, length: 24, height: 6.5, rotY: 0 },
      { cx: -900, cz: -900, width: 16, length: 26, height: 7.5, rotY: Math.PI / 2 },
      { cx: 540, cz: -840, width: 14, length: 24, height: 6.5, rotY: 0 }
    ];
    for (const s of specs) {
      const geo = new THREE.BoxGeometry(s.width, s.height, s.length);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getZ(i) > 0 && pos.getY(i) > 0) pos.setY(i, -s.height * 0.5 + 0.25);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xff2a85, emissive: 0x3b0722 }));
      mesh.position.set(s.cx, s.height * 0.5, s.cz);
      mesh.rotation.y = s.rotY;
      this.scene.add(mesh);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(s.width + 0.4, 0.35, 1.4), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
      strip.position.set(s.cx, s.height, s.cz);
      strip.rotation.y = s.rotY;
      this.scene.add(strip);
      this.ramps.push({ ...s });
    }
  }

  _buildStashCases() {
    const map = new Map();
    const caseGeo = new THREE.BoxGeometry(1.4, 0.9, 0.7);
    const caseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x6b4f00, metalness: 0.7, roughness: 0.2 });
    const ringGeo = new THREE.TorusGeometry(1.1, 0.1, 6, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    for (const c of STASH_CASES) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(caseGeo, caseMat);
      box.position.y = 1.2;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.25;
      g.add(box, ring);
      g.position.set(c.x, 0, c.z);
      this.scene.add(g);
      map.set(c.id, g);
    }
    return map;
  }

  updateCaseVisuals(dt, collectedIds) {
    for (const [id, mesh] of this.caseMeshes.entries()) {
      const hidden = collectedIds.includes(id);
      mesh.visible = !hidden;
      if (!hidden) {
        mesh.children[0].rotation.y += dt * 2.2;
      }
    }
  }

  setPropertyOwnedVisual(propId, owned) {
    const entry = this.propertyBeacons.get(propId);
    if (!entry) return;
    const col = owned ? 0x10b981 : PROPERTIES_CATALOG.find((p) => p.id === propId)?.color || 0x00f0ff;
    entry.ring.material.color.setHex(col);
    entry.beam.material.color.setHex(col);
    entry.beam.material.opacity = owned ? 0.12 : 0.26;
  }

  toggleDayNight() {
    if (this.nightMode === 'auto') this.nightMode = 'night';
    else if (this.nightMode === 'night') this.nightMode = 'day';
    else this.nightMode = 'auto';
    return this.nightMode;
  }

  _buildDestructibles() {
    const spots = [];
    for (const rx of [-580, -320, -140, 140, 380, 560]) {
      for (const rz of [-640, -400, -120, 140, 400]) {
        spots.push({ x: rx + 8.6, z: rz + 14.5, kind: 'cone' });
        spots.push({ x: rx - 8.6, z: rz - 14.5, kind: 'crate' });
        spots.push({ x: rx + 8.8, z: rz - 28, kind: 'hydrant' });
      }
    }
    // Starter Plaza interactive cones, crates & hydrant in clear view
    spots.push(
      { x: -129, z: 18, kind: 'hydrant' },
      { x: -130, z: 12, kind: 'cone' },
      { x: -130, z: 9, kind: 'cone' },
      { x: -129, z: 4, kind: 'crate' }
    );

    const coneFallback = new THREE.ConeGeometry(0.42, 0.9, 6);
    const crateFallback = new THREE.BoxGeometry(1.0, 1.0, 1.0);
    const hydBaseGeo = new THREE.CylinderGeometry(0.28, 0.34, 1.15, 8);
    const hydCapGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 8);
    const coneMat = new THREE.MeshLambertMaterial({ color: 0xf97316, flatShading: true });
    const crateMat = new THREE.MeshLambertMaterial({ color: 0xb45309, flatShading: true });
    const hydMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, flatShading: true });
    const hydSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 });

    for (const s of spots) {
      let mesh = null;
      if (s.kind === 'hydrant') {
        const g = new THREE.Group();
        const body = new THREE.Mesh(hydBaseGeo, hydMat);
        body.position.y = 0.58;
        const cap = new THREE.Mesh(hydCapGeo, hydSilver);
        cap.position.y = 1.15;
        g.add(body, cap);
        mesh = g;
      } else {
        const key = s.kind === 'cone' ? 'prop_cone' : 'prop_crate';
        mesh = hasAsset(key) ? cloneStaticProp(key, s.kind === 'cone' ? 0.9 : 1.1) : null;
        if (!mesh) {
          mesh = new THREE.Mesh(s.kind === 'cone' ? coneFallback : crateFallback, s.kind === 'cone' ? coneMat : crateMat);
          mesh.position.y = 0.45;
        }
      }
      mesh.position.set(s.x, 0, s.z);
      this.scene.add(mesh);
      this.destructibles.push({
        mesh,
        kind: s.kind,
        homeX: s.x,
        homeZ: s.z,
        hit: false,
        vx: 0,
        vy: 0,
        vz: 0,
        respawn: 0
      });
    }
  }

  updateDestructibles(dt, vehiclePos, vehicleSpeed, fx, audio, onSmash, onHydrantSmash) {
    const spd = Math.abs(vehicleSpeed || 0);
    for (const d of this.destructibles) {
      if (d.hit) {
        d.respawn -= dt;
        d.vy -= 24 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y = Math.max(0, d.mesh.position.y + d.vy * dt);
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += dt * 7;
        d.mesh.rotation.z += dt * 5;
        if (d.mesh.position.y <= 0.05) {
          d.vx *= 0.85;
          d.vz *= 0.85;
          d.vy = Math.abs(d.vy) > 3 ? Math.abs(d.vy) * 0.35 : 0;
        }
        if (d.respawn <= 0) {
          d.hit = false;
          d.mesh.position.set(d.homeX, 0, d.homeZ);
          d.mesh.rotation.set(0, 0, 0);
          d.mesh.visible = true;
        }
      } else if (vehiclePos && spd > 5) {
        const dx = d.mesh.position.x - vehiclePos.x;
        const dz = d.mesh.position.z - vehiclePos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < 7.2) {
          d.hit = true;
          d.respawn = 18;
          const dist = Math.max(0.5, Math.sqrt(distSq));
          const impulse = 12 + spd * 0.45;
          d.vx = (dx / dist) * impulse;
          d.vz = (dz / dist) * impulse;
          d.vy = 8 + Math.random() * 5;
          fx?.emitDriftSmoke(d.mesh.position.x, 0.3, d.mesh.position.z);
          audio?.playSmash?.();
          if (d.kind === 'hydrant') {
            this.activeGeysers.push({ x: d.homeX, z: d.homeZ, life: 6.0 });
            onHydrantSmash?.(60);
          } else {
            onSmash?.(35);
          }
        }
      }
    }

    for (let i = this.activeGeysers.length - 1; i >= 0; i--) {
      const g = this.activeGeysers[i];
      g.life -= dt;
      if (Math.random() < 0.72) fx?.emitWaterGeyser(g.x, g.z);
      if (g.life <= 0) this.activeGeysers.splice(i, 1);
    }
  }

  updateWorldSystems(dt, player, fx, audio, callbacks) {
    this.landmarks?.update(dt, performance.now() * 0.001, this, player, fx, audio, callbacks);
  }

  _buildShowcasePedestal() {
    const g = new THREE.Group();
    g.position.set(this.showcasePos.x, 0, this.showcasePos.z);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 4.3, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.28;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.6, 0.28, 20),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, flatShading: true })
    );
    base.position.y = 0.14;
    g.add(base, ring);

    if (hasAsset('veh_race_future')) {
      const hyper = cloneVehicleAsset('veh_race_future', 4.9, 0xfacc15, 0.55);
      if (hyper) {
        hyper.group.position.y = 0.3;
        g.add(hyper.group);
        this.showcaseCar = hyper.group;
      }
    }
    this.scene.add(g);
    this.showcaseGroup = g;
  }

  updateAtmosphere(playerPos, camPos, dt) {
    if (this.nightMode === 'night') {
      this.nightFactor = THREE.MathUtils.lerp(this.nightFactor, 1, Math.min(1, dt * 8));
    } else if (this.nightMode === 'day') {
      this.nightFactor = THREE.MathUtils.lerp(this.nightFactor, 0, Math.min(1, dt * 8));
    } else {
      this.timeOfDay = (this.timeOfDay + dt / 220) % 1;
      const autoNight = Math.max(0, Math.sin(this.timeOfDay * Math.PI * 2 - Math.PI * 0.5) * 0.5 + 0.5);
      this.nightFactor = Math.pow(autoNight, 1.5);
    }
    applyDayNightCycle(this.atm, this.scene, this.nightFactor, dt);

    if (this.showcaseCar) {
      this.showcaseCar.rotation.y += dt * 0.75;
    }
    if (this.skyDome) {
      this.skyDome.position.set(camPos.x, 0, camPos.z);
    }
    if (this.sunLight) {
      this.sunLight.position.set(playerPos.x + 95, 130, playerPos.z - 80);
      this.sunLight.target.position.set(playerPos.x, 0, playerPos.z);
      this.sunLight.target.updateMatrixWorld();
    }
    if (this.waterMesh) {
      const t = performance.now() * 0.002;
      this.waterMesh.position.y = -0.65 + Math.sin(t) * 0.06;
      if (this.waterTex) {
        this.waterTex.offset.y = (this.waterTex.offset.y + dt * 0.04) % 1;
        this.waterTex.offset.x = Math.sin(t * 0.3) * 0.02;
      }
      if (this.foamStrip) {
        this.foamStrip.material.opacity = 0.34 + Math.sin(t * 1.4) * 0.18;
      }
    }
  }

  _buildMinimapBackground() {
    const c = document.createElement('canvas');
    c.width = 240;
    c.height = 240;
    const ctx = c.getContext('2d');
    const toPx = (v) => ((v + WORLD_HALF) / (WORLD_HALF * 2)) * 240;

    ctx.fillStyle = '#182436';
    ctx.fillRect(0, 0, 240, 240);

    // Urban District Core
    ctx.fillStyle = '#252945';
    ctx.fillRect(toPx(-470), 0, toPx(590) - toPx(-470), 240);

    // Central Park green square
    ctx.fillStyle = '#2f6d4c';
    ctx.fillRect(toPx(-48), toPx(-38), toPx(48) - toPx(-48), toPx(58) - toPx(-38));

    ctx.fillStyle = '#5c3138';
    ctx.fillRect(toPx(-1360), toPx(-1360), toPx(-460) - toPx(-1360), toPx(-460) - toPx(-1360));

    ctx.fillStyle = '#1a2238';
    ctx.fillRect(toPx(-1360), toPx(380), toPx(-380) - toPx(-1360), toPx(1360) - toPx(380));

    ctx.fillStyle = '#c49d5e';
    ctx.fillRect(toPx(590), 0, toPx(780) - toPx(590), 240);

    ctx.fillStyle = '#08728a';
    ctx.fillRect(toPx(780), 0, 240 - toPx(780), 240);

    // Ocean Beach Boardwalk Pier
    ctx.fillStyle = '#a16207';
    ctx.fillRect(toPx(685), toPx(-14), toPx(860) - toPx(685), toPx(14) - toPx(-14));

    ctx.fillStyle = '#243b55';
    ctx.fillRect(toPx(ISLAND_BOUNDS.minX), toPx(ISLAND_BOUNDS.minZ), toPx(ISLAND_BOUNDS.maxX) - toPx(ISLAND_BOUNDS.minX), toPx(ISLAND_BOUNDS.maxZ) - toPx(ISLAND_BOUNDS.minZ));

    ctx.fillStyle = '#ff2a85';
    for (const b of BRIDGES) {
      ctx.fillRect(toPx(b.minX - 50), toPx(b.minZ), toPx(b.maxX + 50) - toPx(b.minX - 50), toPx(b.maxZ) - toPx(b.minZ));
    }

    ctx.fillStyle = '#3d3463';
    for (const rx of this.roadsX) ctx.fillRect(toPx(rx) - 1.5, 0, 3, 240);
    for (const rz of this.roadsZ) ctx.fillRect(0, toPx(rz) - 1.5, toPx(760), 3);

    ctx.fillStyle = '#475569';
    ctx.fillRect(toPx(-1280), toPx(885), toPx(-440) - toPx(-1280), 6);

    ctx.fillStyle = '#6c5ce7';
    for (const b of this.colliders) {
      if (b.maxX - b.minX > 65 || b.maxZ - b.minZ > 65) continue;
      ctx.fillRect(toPx(b.minX), toPx(b.minZ), Math.max(1.5, toPx(b.maxX) - toPx(b.minX)), Math.max(1.5, toPx(b.maxZ) - toPx(b.minZ)));
    }

    // Pay 'n' Spray emerald markers on minimap background
    ctx.fillStyle = '#10b981';
    for (const st of PAY_N_SPRAY_STATIONS) {
      ctx.fillRect(toPx(st.x) - 2, toPx(st.z) - 2, 4, 4);
    }
    this.minimapBg = c;
  }

  getDistrictAt(x, z) {
    for (const d of DISTRICTS) {
      const b = d.bounds;
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return d;
    }
    return DISTRICTS[0];
  }

  isWater(x, z) {
    if (x < COAST_X) return false;
    if (x >= ISLAND_BOUNDS.minX && x <= ISLAND_BOUNDS.maxX && z >= ISLAND_BOUNDS.minZ && z <= ISLAND_BOUNDS.maxZ) return false;
    for (const b of BRIDGES) {
      if (x >= b.minX - 58 && x <= b.maxX + 58 && z >= b.minZ && z <= b.maxZ) return false;
    }
    if (x >= 685 && x <= 865 && z >= -14 && z <= 14) return false; // Ocean Beach Boardwalk Pier
    if (x >= 730 && x <= 840 && z >= 785 && z <= 855) return false; // Harbor Marina Dock
    return true;
  }

  getGroundHeight(x, z) {
    let h = 0;
    if (x >= ISLAND_BOUNDS.minX && x <= ISLAND_BOUNDS.maxX && z >= ISLAND_BOUNDS.minZ && z <= ISLAND_BOUNDS.maxZ) {
      h = Math.max(h, 0.2);
    }
    // Central Park lawn / boardwalk pier slight elevation
    if (x >= 685 && x <= 865 && z >= -14 && z <= 14) {
      h = Math.max(h, x < 695 ? ((x - 685) / 10) * 0.85 : 0.85);
    }
    for (const b of BRIDGES) {
      if (z >= b.minZ && z <= b.maxZ) {
        if (x >= b.minX && x <= b.maxX) h = Math.max(h, b.height);
        else if (x >= b.minX - 58 && x < b.minX) h = Math.max(h, ((x - (b.minX - 58)) / 58) * b.height);
        else if (x > b.maxX && x <= b.maxX + 58) h = Math.max(h, ((b.maxX + 58 - x) / 58) * b.height);
      }
    }
    for (const r of this.ramps) {
      const dx = x - r.cx;
      const dz = z - r.cz;
      const cos = Math.cos(-r.rotY);
      const sin = Math.sin(-r.rotY);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= r.width * 0.5 && Math.abs(lz) <= r.length * 0.5) {
        const t = 1 - (lz + r.length * 0.5) / r.length;
        h = Math.max(h, Math.max(0, t * r.height));
      }
    }
    return h;
  }

  resolveCircleCollision(pos, radius, y = 0) {
    const cx = Math.floor(pos.x / this.cellSize);
    const cz = Math.floor(pos.z / this.cellSize);
    let hit = false;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.spatial.get(`${cx + dx},${cz + dz}`);
        if (!list) continue;
        for (const box of list) {
          if (y >= box.maxY) continue;
          const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
          const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
          const distX = pos.x - closestX;
          const distZ = pos.z - closestZ;
          const d2 = distX * distX + distZ * distZ;
          if (d2 < radius * radius && d2 > 1e-8) {
            const dist = Math.sqrt(d2);
            const push = radius - dist;
            pos.x += (distX / dist) * push;
            pos.z += (distZ / dist) * push;
            hit = true;
          } else if (d2 <= 1e-8) {
            pos.x += radius;
            hit = true;
          }
        }
      }
    }
    pos.x = Math.max(-WORLD_HALF + 25, Math.min(WORLD_HALF - 25, pos.x));
    pos.z = Math.max(-WORLD_HALF + 25, Math.min(WORLD_HALF - 25, pos.z));
    return hit;
  }

  raycastBuildings(ox, oy, oz, dx, dy, dz, maxDist) {
    const steps = Math.ceil(maxDist / 2.2);
    const stepLen = maxDist / steps;
    for (let i = 1; i <= steps; i++) {
      const px = ox + dx * stepLen * i;
      const py = oy + dy * stepLen * i;
      const pz = oz + dz * stepLen * i;
      if (py < 0) return stepLen * i;
      const cx = Math.floor(px / this.cellSize);
      const cz = Math.floor(pz / this.cellSize);
      const list = this.spatial.get(`${cx},${cz}`);
      if (!list) continue;
      for (const b of list) {
        if (py <= b.maxY && px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ) {
          return stepLen * i;
        }
      }
    }
    return maxDist;
  }
}
