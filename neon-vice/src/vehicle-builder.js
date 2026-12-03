import * as THREE from '../vendor/three.module.min.js';
import { createContactShadowTexture, createGlowTexture } from './gfx-materials.js';
import { cloneVehicleAsset, hasAsset } from './asset-loader.js';

let sharedShadowTex = null;
function getShadowTex() {
  if (!sharedShadowTex) sharedShadowTex = createContactShadowTexture();
  return sharedShadowTex;
}

const VEHICLE_GLB_MAP = {
  sedan: { key: 'veh_sedan', length: 4.9, tint: 0.45 },
  taxi: { key: 'veh_taxi', length: 4.9, tint: 0.0 },
  convertible: { key: 'veh_sedan_sports', length: 5.0, tint: 0.55 },
  pickup: { key: 'veh_truck', length: 5.35, tint: 0.45 },
  suv: { key: 'veh_suv_luxury', length: 5.35, tint: 0.45 },
  van: { key: 'veh_van', length: 5.65, tint: 0.35 },
  muscle: { key: 'veh_hatchback_sports', length: 5.0, tint: 0.55 },
  drift: { key: 'veh_sedan_sports', length: 5.0, tint: 0.6 },
  rally: { key: 'veh_hatchback_sports', length: 5.0, tint: 0.5 },
  sportscar: { key: 'veh_race', length: 5.2, tint: 0.55 },
  hypercar: { key: 'veh_race_future', length: 5.2, tint: 0.55 },
  police_sedan: { key: 'veh_police', length: 5.05, tint: 0.0 },
  interceptor: { key: 'veh_race', length: 5.2, tint: 0.5 },
  swat: { key: 'veh_van', length: 5.65, tint: 0.65 },
  monster: { key: 'veh_truck', length: 6.1, tint: 0.5 },
  buggy: { key: 'veh_suv', length: 4.85, tint: 0.48 },
  tank: { key: 'veh_tank', length: 6.2, tint: 0.0 },
  boat: { key: 'veh_boat_speed', length: 6.0, tint: 0.0 }
};

function makeCarProfileGeometry(shapeKind, len, width) {
  const halfL = len * 0.5;
  const s = new THREE.Shape();
  if (shapeKind === 'hyper' || shapeKind === 'super') {
    s.moveTo(-halfL, 0.28);
    s.lineTo(-halfL + 0.15, 0.88);
    s.lineTo(-halfL * 0.45, 0.96);
    s.lineTo(-0.2, 1.24);
    s.lineTo(0.75, 1.22);
    s.lineTo(halfL * 0.62, 0.72);
    s.lineTo(halfL, 0.48);
    s.lineTo(halfL - 0.08, 0.24);
  } else if (shapeKind === 'coupe' || shapeKind === 'muscle') {
    s.moveTo(-halfL, 0.30);
    s.lineTo(-halfL + 0.1, 0.96);
    s.lineTo(-halfL * 0.4, 1.02);
    s.lineTo(-0.1, 1.38);
    s.lineTo(0.8, 1.36);
    s.lineTo(halfL * 0.55, 0.90);
    s.lineTo(halfL, 0.78);
    s.lineTo(halfL - 0.05, 0.28);
  } else if (shapeKind === 'cabrio') {
    s.moveTo(-halfL, 0.30);
    s.lineTo(-halfL + 0.1, 0.95);
    s.lineTo(halfL * 0.55, 0.95);
    s.lineTo(halfL, 0.78);
    s.lineTo(halfL - 0.05, 0.28);
  } else if (shapeKind === 'suv' || shapeKind === 'van') {
    const topH = shapeKind === 'van' ? 1.85 : 1.65;
    s.moveTo(-halfL, 0.34);
    s.lineTo(-halfL + 0.05, topH);
    s.lineTo(0.95, topH);
    s.lineTo(halfL * 0.68, 1.08);
    s.lineTo(halfL, 0.92);
    s.lineTo(halfL, 0.34);
  } else if (shapeKind === 'pickup') {
    s.moveTo(-halfL, 0.38);
    s.lineTo(-halfL, 1.05);
    s.lineTo(-0.3, 1.05);
    s.lineTo(-0.2, 1.68);
    s.lineTo(0.85, 1.66);
    s.lineTo(halfL * 0.65, 1.06);
    s.lineTo(halfL, 0.96);
    s.lineTo(halfL, 0.38);
  } else {
    s.moveTo(-halfL, 0.30);
    s.lineTo(-halfL + 0.08, 0.92);
    s.lineTo(-halfL * 0.45, 0.98);
    s.lineTo(-0.15, 1.44);
    s.lineTo(0.75, 1.42);
    s.lineTo(halfL * 0.58, 0.92);
    s.lineTo(halfL, 0.80);
    s.lineTo(halfL, 0.30);
  }
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 2
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

function makeWheel(radius, width, tireMat, accentMat) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 12),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.03, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3, flatShading: true })
  );
  rim.rotation.z = Math.PI / 2;

  const neonRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.54, 0.035, 6, 12),
    accentMat
  );
  neonRing.rotation.y = Math.PI / 2;
  const rLeft = neonRing.clone();
  rLeft.position.x = -width * 0.52;
  neonRing.position.x = width * 0.52;

  g.add(tire, rim, neonRing, rLeft);
  return g;
}

export function buildVehicleModel(spec, tuning = null) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintColor = tuning?.paintHex ?? spec.color;
  const neonColor = tuning?.neonHex ?? spec.accent;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: paintColor,
    metalness: 0.25,
    roughness: 0.38,
    flatShading: true
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: neonColor });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b172a,
    metalness: 0.6,
    roughness: 0.15,
    flatShading: true
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x11131a, roughness: 0.8, flatShading: true });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.55, roughness: 0.28, flatShading: true });

  const wheels = [];
  let turret = null;
  let mainRotor = null;
  let tailRotor = null;
  let afterburner = null;
  let sirens = [];
  let brakeLights = [];
  let underglowMesh = null;
  let underglowDecal = null;
  let spoilerGroup = null;
  let bullbarGroup = null;
  let glbMaterials = null;
  let headlightCones = [];

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.kind === 'tank' ? 5.2 : 3.4, spec.kind === 'jet' ? 8.2 : 5.8),
    new THREE.MeshBasicMaterial({ map: getShadowTex(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  // Check GLB CC0 mapping first
  const glbCfg = VEHICLE_GLB_MAP[spec.id];
  if (glbCfg && hasAsset(glbCfg.key)) {
    const tintStr = tuning?.paintHex ? 0.62 : glbCfg.tint;
    const cloned = cloneVehicleAsset(glbCfg.key, glbCfg.length, paintColor, tintStr);
    if (cloned) {
      if (spec.kind === 'monster') {
        cloned.group.position.y = 0.26;
      }
      chassis.add(cloned.group);
      glbMaterials = cloned.bodyMaterials;

      const sx = cloned.size.x || 2.1;
      const sy = cloned.size.y || 1.5;
      const sz = cloned.size.z || glbCfg.length;

      if (spec.kind !== 'boat') {
        underglowMesh = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.72, 0.05, sz * 0.68), accentMat);
        underglowMesh.position.set(0, 0.08, 0);
        chassis.add(underglowMesh);

        underglowDecal = new THREE.Mesh(
          new THREE.PlaneGeometry(sx * 2.25, sz * 1.55),
          new THREE.MeshBasicMaterial({
            map: createGlowTexture(),
            color: neonColor,
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          })
        );
        underglowDecal.rotation.x = -Math.PI / 2;
        underglowDecal.position.y = 0.06;
        root.add(underglowDecal);

        for (const hx of [-sx * 0.34, sx * 0.34]) {
          const tlMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
          const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tlMat);
          tl.position.set(hx, sy * 0.42, sz * 0.5 + 0.03);
          chassis.add(tl);
          brakeLights.push(tl);
        }

        spoilerGroup = new THREE.Group();
        spoilerGroup.position.set(0, sy * 0.56 + 0.22, sz * 0.43);
        const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.96, 0.08, 0.36), accentMat);
        for (const lx of [-sx * 0.28, sx * 0.28]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.2), bodyMat);
          leg.position.set(lx, -0.09, 0);
          spoilerGroup.add(leg);
        }
        spoilerGroup.add(wingBlade);
        spoilerGroup.visible = spec.cat === 'sport' || (tuning?.handling || 1) >= 2;
        chassis.add(spoilerGroup);

        bullbarGroup = new THREE.Group();
        bullbarGroup.position.set(0, 0.48, -sz * 0.5 - 0.12);
        bullbarGroup.add(new THREE.Mesh(new THREE.BoxGeometry(sx * 0.85, 0.3, 0.18), chromeMat));
        bullbarGroup.visible = spec.kind === 'monster' || (tuning?.armor || 1) >= 2;
        chassis.add(bullbarGroup);

        if (spec.siren) {
          const rLight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: 0xff2244 }));
          const bLight = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: 0x00d9ff }));
          rLight.position.set(-0.32, sy + 0.06, -0.1);
          bLight.position.set(0.32, sy + 0.06, -0.1);
          chassis.add(rLight, bLight);
          sirens = [rLight, bLight];
        }

        // Translucent Night Headlight Cones
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide
        });
        const beamGeo = new THREE.ConeGeometry(1.15, 8.5, 10, 1, true);
        beamGeo.rotateX(Math.PI / 2);
        for (const hx of [-sx * 0.3, sx * 0.3]) {
          const beam = new THREE.Mesh(beamGeo, beamMat);
          beam.position.set(hx, 0.56, -sz * 0.5 - 4.1);
          beam.visible = false;
          chassis.add(beam);
          headlightCones.push(beam);
        }
      }

      root.userData = {
        chassis,
        bodyMat,
        glbMaterials,
        glbWheels: cloned.wheels,
        glbFacesPosZ: cloned.facesPosZ,
        accentMat,
        wheels,
        headlightCones,
        turret,
        mainRotor,
        tailRotor,
        afterburner,
        sirens,
        brakeLights,
        underglowMesh,
        underglowDecal,
        spoilerGroup,
        bullbarGroup
      };
      return root;
    }
  }

  // Flat-shaded POLYGON procedural models for Tank / APC / Heli / Jet / Moto / Fallback
  if (spec.kind === 'moto') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 1.9), bodyMat);
    body.position.set(0, 0.72, 0);
    body.castShadow = true;
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.7), bodyMat);
    fairing.position.set(0, 0.94, -0.58);
    fairing.rotation.x = -0.35;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.35), glassMat);
    visor.position.set(0, 1.15, -0.68);
    visor.rotation.x = -0.5;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 1.5), accentMat);
    stripe.position.set(0, 0.76, 0.05);
    chassis.add(body, fairing, visor, stripe);

    for (const wz of [-0.76, 0.76]) {
      const w = makeWheel(0.4, 0.24, tireMat, accentMat);
      w.position.set(0, 0.4, wz);
      chassis.add(w);
      wheels.push(w);
    }
  } else if (spec.kind === 'boat') {
    const hullGeo = makeCarProfileGeometry('cabrio', 5.4, 2.2);
    const hull = new THREE.Mesh(hullGeo, bodyMat);
    hull.castShadow = true;
    const deckTrim = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 5.5), accentMat);
    deckTrim.position.set(0, 0.96, 0);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 0.65), glassMat);
    shield.position.set(0, 1.15, -0.55);
    shield.rotation.x = -0.45;
    const engine1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.5), chromeMat);
    engine1.position.set(-0.5, 0.72, 2.8);
    const engine2 = engine1.clone();
    engine2.position.x = 0.5;
    chassis.add(hull, deckTrim, shield, engine1, engine2);
  } else if (spec.kind === 'heli') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.65, 4.3), bodyMat);
    body.position.set(0, 1.4, 0);
    body.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.25, 1.7), glassMat);
    nose.position.set(0, 1.45, -1.7);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.16, 4.4), accentMat);
    stripe.position.set(0, 1.1, 0);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 4.3), bodyMat);
    boom.position.set(0, 1.65, 3.8);
    for (const sx of [-0.95, 0.95]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.9), chromeMat);
      skid.position.set(sx, 0.14, -0.2);
      chassis.add(skid);
    }
    mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.48, 0);
    mainRotor.add(
      new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.08, 0.34), accentMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 9.2), accentMat)
    );
    tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.22), accentMat);
    tailRotor.position.set(0.34, 1.9, 5.8);
    chassis.add(body, nose, stripe, boom, mainRotor, tailRotor);
  } else if (spec.kind === 'jet') {
    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 7.2), bodyMat);
    fuse.position.set(0, 1.2, 0);
    fuse.castShadow = true;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.84, 2.8, 8), bodyMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 1.18, -4.9);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, -2.5);
    wingShape.lineTo(4.6, 1.6);
    wingShape.lineTo(4.6, 2.4);
    wingShape.lineTo(0, 1.6);
    wingShape.lineTo(-4.6, 2.4);
    wingShape.lineTo(-4.6, 1.6);
    wingShape.closePath();
    const wGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: false });
    wGeo.rotateX(Math.PI / 2);
    const wings = new THREE.Mesh(wGeo, bodyMat);
    wings.position.set(0, 1.18, 0.2);
    wings.castShadow = true;
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 2.3), glassMat);
    cockpit.position.set(0, 1.78, -1.7);
    const wingNeon = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 0.22), accentMat);
    wingNeon.position.set(0, 1.18, 2.1);
    for (const fx of [-0.72, 0.72]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.5, 1.4), accentMat);
      fin.position.set(fx, 1.95, 2.8);
      fin.rotation.z = fx < 0 ? 0.25 : -0.25;
      chassis.add(fin);
    }
    afterburner = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.2, 10), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
    afterburner.rotation.x = Math.PI / 2;
    afterburner.position.set(0, 1.2, 4.6);
    chassis.add(fuse, nose, wings, cockpit, wingNeon, afterburner);
  } else if (spec.kind === 'tank') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 5.6), bodyMat);
    hull.position.set(0, 0.92, 0);
    hull.castShadow = true;
    for (const tx of [-1.65, 1.65]) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 5.9), tireMat);
      tread.position.set(tx, 0.46, 0);
      chassis.add(tread);
    }
    turret = new THREE.Group();
    turret.position.set(0, 1.75, 0.15);
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.92, 2.7), bodyMat);
    head.castShadow = true;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 3.8, 8), chromeMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, -2.6);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.45, 8), accentMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.05, -4.4);
    turret.add(head, barrel, muzzle);
    chassis.add(hull, turret);
  } else {
    const isMonster = spec.kind === 'monster';
    const isApc = spec.kind === 'apc';
    const len = isApc || spec.id === 'swat' || spec.id === 'van' ? 5.1 : spec.cat === 'sport' ? 4.55 : 4.35;
    const w = isApc || spec.id === 'swat' ? 2.28 : 2.02;
    const liftY = isMonster ? 0.62 : 0.12;

    const bodyMesh = new THREE.Mesh(makeCarProfileGeometry(spec.shape || 'sedan', len, w), bodyMat);
    bodyMesh.position.y = liftY;
    bodyMesh.castShadow = true;
    chassis.add(bodyMesh);

    if (spec.shape !== 'cabrio' && !isApc) {
      const glassW = w + 0.06;
      const winH = spec.shape === 'van' || spec.shape === 'suv' ? 0.56 : 0.36;
      const winY = liftY + (spec.shape === 'van' ? 1.46 : spec.shape === 'suv' ? 1.32 : spec.shape === 'hyper' || spec.shape === 'super' ? 1.0 : 1.15);
      const winZ = spec.shape === 'pickup' ? -0.32 : 0.12;
      const winLen = spec.shape === 'pickup' ? 1.0 : spec.shape === 'van' ? 3.2 : 1.75;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(glassW, winH, winLen), glassMat);
      glass.position.set(0, winY, winZ);
      chassis.add(glass);
    }

    underglowMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.08, len - 0.35), accentMat);
    underglowMesh.position.set(0, liftY + 0.24, 0);
    chassis.add(underglowMesh);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    for (const hx of [-w * 0.36, w * 0.36]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.1), hlMat);
      hl.position.set(hx, liftY + 0.56, -len * 0.5 - 0.04);
      chassis.add(hl);

      const tlMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.1), tlMat);
      tl.position.set(hx, liftY + 0.62, len * 0.5 + 0.04);
      chassis.add(tl);
      brakeLights.push(tl);
    }

    spoilerGroup = new THREE.Group();
    spoilerGroup.position.set(0, liftY + 1.04, len * 0.43);
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.1, 0.42), accentMat);
    for (const sx of [-w * 0.3, w * 0.3]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.22), bodyMat);
      leg.position.set(sx, -0.1, 0);
      spoilerGroup.add(leg);
    }
    spoilerGroup.add(wingBlade);
    spoilerGroup.visible = spec.cat === 'sport' || (tuning?.handling || 1) >= 2;
    chassis.add(spoilerGroup);

    bullbarGroup = new THREE.Group();
    bullbarGroup.position.set(0, liftY + 0.46, -len * 0.5 - 0.14);
    bullbarGroup.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.34, 0.2), chromeMat));
    bullbarGroup.visible = isMonster || isApc || (tuning?.armor || 1) >= 2;
    chassis.add(bullbarGroup);

    if (isApc) {
      turret = new THREE.Group();
      turret.position.set(0, liftY + 1.95, 0);
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 1.35), accentMat);
      turret.add(pod);
      chassis.add(turret);
    }

    const wRad = isMonster ? 0.92 : 0.44;
    const wx = w * 0.5 + (isMonster ? 0.22 : 0.04);
    const wz = len * 0.32;
    for (const [xPos, zPos] of [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]]) {
      const wheel = makeWheel(wRad, isMonster ? 0.56 : 0.3, tireMat, accentMat);
      wheel.position.set(xPos, wRad, zPos);
      root.add(wheel);
      wheels.push(wheel);
    }
  }

  root.userData = {
    chassis,
    bodyMat,
    glbMaterials,
    accentMat,
    wheels,
    turret,
    mainRotor,
    tailRotor,
    afterburner,
    sirens,
    brakeLights,
    underglowMesh,
    underglowDecal,
    spoilerGroup,
    bullbarGroup
  };
  return root;
}

export function applyVehicleTuningVisuals(mesh, spec, tuning) {
  if (!mesh?.userData || !tuning) return;
  const ud = mesh.userData;
  if (tuning.paintHex) {
    if (ud.bodyMat) ud.bodyMat.color.setHex(tuning.paintHex);
    if (ud.glbMaterials?.length) {
      const tinted = new THREE.Color(0xffffff).lerp(new THREE.Color(tuning.paintHex), 0.74);
      for (const m of ud.glbMaterials) {
        if (m.color) m.color.copy(tinted);
      }
    }
  }
  if (tuning.neonHex && ud.accentMat) ud.accentMat.color.setHex(tuning.neonHex);
  if (tuning.neonHex && ud.underglowDecal?.material) ud.underglowDecal.material.color.setHex(tuning.neonHex);
  if (ud.spoilerGroup) ud.spoilerGroup.visible = spec.cat === 'sport' || (tuning.handling || 1) >= 2;
  if (ud.bullbarGroup) ud.bullbarGroup.visible = spec.kind === 'monster' || spec.kind === 'apc' || (tuning.armor || 1) >= 2;
}
