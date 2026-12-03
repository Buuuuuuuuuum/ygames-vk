import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { clone as cloneSkinned } from '../vendor/SkeletonUtils.js';

export const ASSET_MANIFEST = {
  // Vehicles (Kenney CC0 + Quaternius CC0 Tank)
  veh_sedan: './assets/models/car/sedan.glb',
  veh_sedan_sports: './assets/models/car/sedan-sports.glb',
  veh_hatchback_sports: './assets/models/car/hatchback-sports.glb',
  veh_race: './assets/models/car/race.glb',
  veh_race_future: './assets/models/car/race-future.glb',
  veh_suv: './assets/models/car/suv.glb',
  veh_suv_luxury: './assets/models/car/suv-luxury.glb',
  veh_truck: './assets/models/car/truck.glb',
  veh_van: './assets/models/car/van.glb',
  veh_police: './assets/models/car/police.glb',
  veh_taxi: './assets/models/car/taxi.glb',
  veh_tank: './assets/models/car/tank.glb',
  veh_boat_speed: './assets/models/watercraft/boat-speed-a.glb',

  // Adult Low-Poly Characters (Quaternius CC0)
  char_cyber: './assets/models/chars/cyber.glb',
  char_casual: './assets/models/chars/casual.glb',
  char_beach: './assets/models/chars/beach.glb',
  char_suit: './assets/models/chars/suit.glb',
  char_swat: './assets/models/chars/swat.glb',

  // Buildings (Kenney CC0)
  bld_sky_a: './assets/models/city-commercial/building-skyscraper-a.glb',
  bld_sky_b: './assets/models/city-commercial/building-skyscraper-b.glb',
  bld_sky_c: './assets/models/city-commercial/building-skyscraper-c.glb',
  bld_sky_d: './assets/models/city-commercial/building-skyscraper-d.glb',
  bld_comm_a: './assets/models/city-commercial/building-a.glb',
  bld_comm_c: './assets/models/city-commercial/building-c.glb',
  bld_comm_d: './assets/models/city-commercial/building-d.glb',
  bld_comm_f: './assets/models/city-commercial/building-f.glb',
  bld_sub_a: './assets/models/city-suburban/building-type-a.glb',
  bld_sub_g: './assets/models/city-suburban/building-type-g.glb',
  bld_sub_h: './assets/models/city-suburban/building-type-h.glb',
  bld_ind_h: './assets/models/city-industrial/building-h.glb',
  bld_ind_k: './assets/models/city-industrial/building-k.glb',

  // Nature & Street Props
  nat_palm_tall: './assets/models/nature/tree_palmTall.glb',
  nat_palm_bend: './assets/models/nature/tree_palmBend.glb',
  nat_tree: './assets/models/nature/tree_detailed.glb',
  nat_rock: './assets/models/nature/rock_largeA.glb',
  nat_cactus: './assets/models/nature/cactus_tall.glb',
  prop_traffic_light: './assets/models/nature/traffic-light.glb',

  // Animals & Countryside Props
  ani_deer: './assets/models/animals/deer.glb',
  ani_cow: './assets/models/animals/cow.glb',
  ani_horse: './assets/models/animals/horse.glb',
  ani_dog: './assets/models/animals/dog.glb',
  rur_house: './assets/models/rural/ranch-house.glb',
  rur_fence: './assets/models/rural/fence.glb',
  rur_hay: './assets/models/rural/hay.glb',
  prop_bench: './assets/models/rural/bench.glb',
  prop_crate: './assets/models/rural/crate.glb',
  prop_cone: './assets/models/rural/cone.glb'
};

const assetCache = new Map();

function applyPolygonMaterialSettings(mat, isVehicle = false) {
  if (!mat) return mat;
  if (mat.map) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.needsUpdate = true;
  }
  if ('flatShading' in mat) {
    mat.flatShading = true;
  }
  if ('metalness' in mat) {
    mat.metalness = isVehicle ? Math.max(0.32, Math.min(0.45, mat.metalness ?? 0.34)) : Math.min(0.14, mat.metalness ?? 0.04);
  }
  if ('roughness' in mat) {
    mat.roughness = isVehicle ? Math.min(0.28, mat.roughness ?? 0.24) : Math.max(0.54, mat.roughness ?? 0.68);
  }
  if ('envMapIntensity' in mat) {
    mat.envMapIntensity = isVehicle ? 1.35 : 0.72;
  }
  mat.needsUpdate = true;
  return mat;
}

export function applyPolygonShading(root, cloneMaterials = false, isVehicle = false, castShadow = true) {
  const uniqueMats = new Set();
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = castShadow;
    obj.receiveShadow = true;
    if (Array.isArray(obj.material)) {
      if (cloneMaterials) obj.material = obj.material.map((m) => m.clone());
      obj.material.forEach((m) => uniqueMats.add(m));
    } else if (obj.material) {
      if (cloneMaterials) obj.material = obj.material.clone();
      uniqueMats.add(obj.material);
    }
  });
  for (const m of uniqueMats) {
    applyPolygonMaterialSettings(m, isVehicle);
  }
  return [...uniqueMats];
}

export async function preloadAssets() {
  const loader = new GLTFLoader();
  const entries = Object.entries(ASSET_MANIFEST);

  const results = await Promise.allSettled(
    entries.map(async ([key, url]) => {
      const gltf = await loader.loadAsync(url);
      const raw = gltf.scene;
      raw.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(raw);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());

      // Detect vehicle forward axis from named wheel nodes if present
      let frontZ = 0;
      let backZ = 0;
      let hasWheels = false;
      raw.traverse((n) => {
        if (!n.name) return;
        const nm = n.name.toLowerCase();
        const wp = new THREE.Vector3();
        n.getWorldPosition(wp);
        if (nm.includes('wheel') && nm.includes('front')) {
          frontZ += wp.z;
          hasWheels = true;
        } else if (nm.includes('wheel') && nm.includes('back')) {
          backZ += wp.z;
          hasWheels = true;
        }
      });

      const facesPosZ = hasWheels ? frontZ > backZ : true;
      const isVehicle = key.startsWith('veh_');
      applyPolygonShading(raw, false, isVehicle);

      assetCache.set(key, {
        key,
        scene: raw,
        animations: gltf.animations || [],
        box,
        center,
        size,
        minY: box.min.y,
        facesPosZ
      });
      return key;
    })
  );

  let ok = 0;
  for (const r of results) {
    if (r.status === 'fulfilled') ok += 1;
    else console.warn('Asset load skipped:', r.reason);
  }
  return ok;
}

export function hasAsset(key) {
  return assetCache.has(key);
}

export function getAsset(key) {
  return assetCache.get(key) || null;
}

export function cloneVehicleAsset(key, targetLength, paintHex = null, tintStrength = 0.0) {
  const asset = assetCache.get(key);
  if (!asset) return null;

  let hasSkinned = false;
  asset.scene.traverse((o) => { if (o.isSkinnedMesh) hasSkinned = true; });
  const cloned = hasSkinned ? cloneSkinned(asset.scene) : asset.scene.clone(true);
  const bodyMaterials = applyPolygonShading(cloned, true, true);
  const wheels = { front: [], rear: [] };
  cloned.traverse((n) => {
    if (!n.name) return;
    const nm = n.name.toLowerCase();
    if (!nm.includes('wheel')) return;
    if (nm.includes('front')) wheels.front.push(n);
    else if (nm.includes('back') || nm.includes('rear')) wheels.rear.push(n);
  });

  // Align bottom to Y=0, XZ centered, then scale uniformly so length matches targetLength
  const normHolder = new THREE.Group();
  cloned.position.set(-asset.center.x, -asset.minY, -asset.center.z);
  normHolder.add(cloned);

  // Rotate to face -Z (Three.js forward convention in Neon Vice)
  if (asset.facesPosZ) {
    normHolder.rotation.y = Math.PI;
  }

  const rawLen = Math.max(0.01, Math.max(asset.size.x, asset.size.z));
  const scale = targetLength / rawLen;

  const group = new THREE.Group();
  normHolder.scale.setScalar(scale);
  group.add(normHolder);

  if (paintHex !== null && tintStrength > 0) {
    const targetCol = new THREE.Color(paintHex);
    const tinted = new THREE.Color(0xffffff).lerp(targetCol, Math.min(0.95, tintStrength * 1.18));
    for (const m of bodyMaterials) {
      if (m.color) m.color.copy(tinted);
    }
  }

  group.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(group);
  const finalSize = finalBox.getSize(new THREE.Vector3());

  return { group, normHolder, bodyMaterials, wheels, facesPosZ: asset.facesPosZ, size: finalSize };
}

export function cloneCharacterAsset(key, targetHeight = 1.92, tintHex = null, tintStrength = 0.0) {
  const asset = assetCache.get(key);
  if (!asset) return null;

  const cloned = cloneSkinned(asset.scene);
  const mats = applyPolygonShading(cloned, true, false, false);

  if (tintHex !== null && tintStrength > 0) {
    const col = new THREE.Color(0xffffff).lerp(new THREE.Color(tintHex), tintStrength);
    for (const m of mats) {
      if (m.color) m.color.copy(col);
    }
  }

  const rawHeight = Math.max(0.01, asset.size.y);
  const scale = targetHeight / rawHeight;

  const holder = new THREE.Group();
  cloned.position.set(-asset.center.x, -asset.minY, -asset.center.z);
  holder.add(cloned);
  // Quaternius characters face +Z by default; rotate PI to face -Z
  holder.rotation.y = Math.PI;
  holder.scale.setScalar(scale);

  const group = new THREE.Group();
  group.add(holder);

  let mixer = null;
  const actions = {};
  const sharedAsset = asset.animations.length > 0 ? asset : assetCache.get('char_cyber');
  const rawClips = sharedAsset?.animations || [];
  const isRetargeted = asset.animations.length === 0 && rawClips.length > 0;

  if (rawClips.length > 0) {
    mixer = new THREE.AnimationMixer(cloned);
    const findClip = (names) => {
      for (const n of names) {
        const found = rawClips.find((a) => a.name.toLowerCase() === n);
        if (found) return found;
      }
      return rawClips.find((a) => names.some((n) => a.name.toLowerCase().includes(n))) || null;
    };

    const prepClip = (clip) => {
      if (!clip) return null;
      if (!isRetargeted) return clip;
      const clonedClip = clip.clone();
      clonedClip.tracks = clonedClip.tracks.filter((tr) => tr.name.endsWith('.quaternion'));
      return clonedClip;
    };

    const idleClip = prepClip(findClip(['characterarmature|idle_neutral', 'idle_neutral', 'idle']));
    const walkClip = prepClip(findClip(['characterarmature|walk', 'walk']));
    const sprintClip = prepClip(findClip(['characterarmature|run', 'run', 'sprint', 'walk']));

    if (idleClip) actions.idle = mixer.clipAction(idleClip);
    if (walkClip) actions.walk = mixer.clipAction(walkClip);
    if (sprintClip) actions.sprint = mixer.clipAction(sprintClip);

    if (actions.idle) {
      actions.idle.play();
    }
  }

  return { group, holder, mixer, actions, materials: mats };
}

export function cloneAnimalAsset(key, targetHeight = 1.6) {
  const asset = assetCache.get(key);
  if (!asset) return null;

  const cloned = cloneSkinned(asset.scene);
  applyPolygonShading(cloned, false, false, false);

  const rawHeight = Math.max(0.01, asset.size.y);
  const scale = targetHeight / rawHeight;

  const holder = new THREE.Group();
  cloned.position.set(-asset.center.x, -asset.minY, -asset.center.z);
  holder.add(cloned);
  // Quaternius animals face +Z; rotate PI so local forward is -Z
  holder.rotation.y = Math.PI;
  holder.scale.setScalar(scale);

  const group = new THREE.Group();
  group.add(holder);

  let mixer = null;
  const actions = {};
  if (asset.animations.length > 0) {
    mixer = new THREE.AnimationMixer(cloned);
    const findClip = (names) => {
      for (const n of names) {
        const found = asset.animations.find((a) => a.name.toLowerCase().includes(n));
        if (found) return found;
      }
      return asset.animations[0] || null;
    };
    const idleClip = findClip(['idle', 'eating']);
    const walkClip = findClip(['walk', 'trot', 'gallop']);
    if (idleClip) actions.idle = mixer.clipAction(idleClip);
    if (walkClip) actions.walk = mixer.clipAction(walkClip);
    if (actions.walk) actions.walk.play();
    else if (actions.idle) actions.idle.play();
  }

  return { group, mixer, actions };
}

export function cloneStaticProp(key, targetHeight = 1.0) {
  const asset = assetCache.get(key);
  if (!asset) return null;

  const cloned = asset.scene.clone(true);
  applyPolygonShading(cloned, false, false);
  const scale = targetHeight / Math.max(0.01, asset.size.y);

  const holder = new THREE.Group();
  cloned.position.set(-asset.center.x, -asset.minY, -asset.center.z);
  holder.add(cloned);
  holder.scale.setScalar(scale);

  const group = new THREE.Group();
  group.add(holder);
  return group;
}

export function addInstancedAsset(scene, key, instances) {
  const asset = assetCache.get(key);
  if (!asset || !instances || instances.length === 0) return [];

  // Build normalized template wrapper to bake local transforms relative to ground center (0,0,0)
  const wrapper = new THREE.Group();
  const clonedRoot = asset.scene.clone(true);
  clonedRoot.position.set(-asset.center.x, -asset.minY, -asset.center.z);
  wrapper.add(clonedRoot);
  wrapper.updateMatrixWorld(true);

  const parts = [];
  clonedRoot.traverse((obj) => {
    if (!obj.isMesh || obj.isSkinnedMesh || !obj.geometry) return;
    parts.push({
      geometry: obj.geometry,
      material: obj.material,
      localMatrix: obj.matrixWorld.clone()
    });
  });

  const hasColor = instances.some((it) => it.colorHex != null);
  const instMeshes = [];
  const instMat = new THREE.Matrix4();
  const partMat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();

  for (const part of parts) {
    const mat = Array.isArray(part.material) ? part.material[0] : part.material;
    const im = new THREE.InstancedMesh(part.geometry, mat, instances.length);
    im.castShadow = true;
    im.receiveShadow = true;

    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      pos.set(it.x, it.y ?? 0, it.z);
      euler.set(0, it.rotY ?? 0, 0);
      quat.setFromEuler(euler);
      scl.set(it.sx ?? it.scale ?? 1, it.sy ?? it.scale ?? 1, it.sz ?? it.scale ?? 1);
      instMat.compose(pos, quat, scl);
      partMat.multiplyMatrices(instMat, part.localMatrix);
      im.setMatrixAt(i, partMat);

      if (hasColor) {
        col.setHex(it.colorHex ?? 0xffffff);
        im.setColorAt(i, col);
      }
    }

    im.instanceMatrix.needsUpdate = true;
    if (hasColor && im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    scene.add(im);
    instMeshes.push(im);
  }

  return instMeshes;
}
