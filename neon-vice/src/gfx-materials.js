import * as THREE from '../vendor/three.module.min.js';

function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let sharedGlowTex = null;

export function configureRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
}

export function createLeonidaEnvMap(renderer) {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(30, 16, 12),
      new THREE.MeshBasicMaterial({ map: createLeonidaSkyTexture(), side: THREE.BackSide })
    );
    envScene.add(sky);

    // Bright tropical sun spot & neon bounce panels for crisp glossy car reflections
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffdf9e })
    );
    sunOrb.position.set(16, 9, -8);
    const cyanStrip = new THREE.Mesh(
      new THREE.BoxGeometry(22, 2.2, 1),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    cyanStrip.position.set(0, -1, 16);
    const pinkStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2.2, 22),
      new THREE.MeshBasicMaterial({ color: 0xff2a85 })
    );
    pinkStrip.position.set(-16, 1, 0);
    const groundBounce = new THREE.Mesh(
      new THREE.CircleGeometry(28, 16),
      new THREE.MeshBasicMaterial({ color: 0x3b2d4a })
    );
    groundBounce.rotation.x = -Math.PI / 2;
    groundBounce.position.y = -8;
    envScene.add(sunOrb, cyanStrip, pinkStrip, groundBounce);

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    sky.geometry.dispose();
    sky.material.dispose();
    sunOrb.geometry.dispose();
    sunOrb.material.dispose();
    cyanStrip.geometry.dispose();
    cyanStrip.material.dispose();
    pinkStrip.geometry.dispose();
    pinkStrip.material.dispose();
    groundBounce.geometry.dispose();
    groundBounce.material.dispose();
    return rt.texture;
  } catch (e) {
    console.warn('EnvMap fallback:', e);
    return null;
  }
}

export function createGlowTexture() {
  if (sharedGlowTex) return sharedGlowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.62)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  g.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  sharedGlowTex = new THREE.CanvasTexture(c);
  sharedGlowTex.colorSpace = THREE.SRGBColorSpace;
  return sharedGlowTex;
}

export function createLeonidaSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // GTA 6 Leonida Golden-Hour Sunset Sky (tropical sapphire -> violet -> rose coral -> warm gold)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#0f3366');
  grad.addColorStop(0.22, '#225894');
  grad.addColorStop(0.38, '#734a8d');
  grad.addColorStop(0.47, '#dc6079');
  grad.addColorStop(0.54, '#ff9852');
  grad.addColorStop(0.61, '#ffd980');
  grad.addColorStop(1.0, '#1e163b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Stylized painted sunset cloud streaks around upper horizon
  const rng = makeRng(3050);
  for (let i = 0; i < 42; i++) {
    const cx = rng() * 512;
    const cy = 190 + rng() * 88;
    const rw = 26 + rng() * 68;
    const rh = 4 + rng() * 9;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 226, 175, 0.22)' : 'rgba(255, 130, 170, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#394052';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tire-wear tracks in lanes
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillRect(72, 0, 32, 512);
  ctx.fillRect(148, 0, 32, 512);
  ctx.fillRect(332, 0, 32, 512);
  ctx.fillRect(408, 0, 32, 512);

  // Crisp micro-grain
  const rng = makeRng(501);
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.075)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }

  // Concrete curbs + glowing cyan trim strips
  ctx.fillStyle = '#d1dbe8';
  ctx.fillRect(0, 0, 12, 512);
  ctx.fillRect(500, 0, 12, 512);
  ctx.fillStyle = 'rgba(0, 240, 255, 0.65)';
  ctx.fillRect(12, 0, 5, 512);
  ctx.fillRect(495, 0, 5, 512);

  // Double yellow dashed center divider
  ctx.fillStyle = '#facc15';
  for (let y = 16; y < 512; y += 72) {
    ctx.fillRect(247, y, 6, 40);
    ctx.fillRect(259, y, 6, 40);
  }
  // White lane dashes
  ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
  for (let y = 24; y < 512; y += 96) {
    ctx.fillRect(130, y, 4, 34);
    ctx.fillRect(378, y, 4, 34);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createUrbanBlockTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b94a6';
  ctx.fillRect(0, 0, 256, 256);

  const rng = makeRng(612);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const shade = rng() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(15,23,42,0.035)';
      ctx.fillStyle = shade;
      ctx.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
    }
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(95, 240);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#bcc7d6';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 0, 10, 256);
  ctx.fillRect(246, 0, 10, 256);
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#538247';
  ctx.fillRect(0, 0, 512, 512);

  const rng = makeRng(707);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rng() > 0.5 ? '#5f9251' : '#47723c';
    ctx.fillRect(rng() * 512, rng() * 512, 4 + rng() * 6, 3 + rng() * 5);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(190, 242, 100, 0.14)' : 'rgba(20, 45, 20, 0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(96, 96);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSandTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7c183';
  ctx.fillRect(0, 0, 256, 256);

  const rng = makeRng(755);
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 214, 0.22)' : 'rgba(186, 140, 76, 0.16)';
    ctx.fillRect(rng() * 256, rng() * 256, 36 + rng() * 48, 3);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(146,102,42,0.08)';
    ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(20, 110);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWaterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#07a6c2';
  ctx.fillRect(0, 0, 256, 256);

  const rng = makeRng(912);
  for (let i = 0; i < 75; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(165, 243, 252, 0.26)' : 'rgba(14, 116, 144, 0.24)';
    ctx.beginPath();
    ctx.ellipse(rng() * 256, rng() * 256, 14 + rng() * 24, 4 + rng() * 8, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 48);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDesertTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8915d';
  ctx.fillRect(0, 0, 512, 512);

  const rng = makeRng(808);
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rng() > 0.5 ? '#d59f6d' : '#b27b48';
    ctx.fillRect(rng() * 512, rng() * 512, 4 + rng() * 8, 3 + rng() * 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(48, 48);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createArtDecoFacadeTexture(wallHex, windowGlowHex, trimHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(121, 0, 14, 512);
  ctx.fillRect(242, 0, 14, 512);

  ctx.fillStyle = '#1d3b5c';
  ctx.fillRect(16, 444, 224, 62);
  ctx.fillStyle = '#fef08a';
  ctx.globalAlpha = 0.45;
  ctx.fillRect(24, 456, 62, 42);
  ctx.fillRect(96, 456, 64, 42);
  ctx.fillRect(170, 456, 62, 42);
  ctx.globalAlpha = 1;
  ctx.fillStyle = trimHex;
  ctx.fillRect(12, 434, 232, 10);
  ctx.fillStyle = wallHex;
  ctx.fillRect(88, 444, 6, 68);
  ctx.fillRect(162, 444, 6, 68);

  const rng = makeRng(parseInt(wallHex.slice(1), 16) || 99);
  for (let row = 0; row < 11; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = rng() > 0.14;
      ctx.fillStyle = lit ? (rng() > 0.65 ? '#ffe99a' : windowGlowHex) : '#2a375c';
      ctx.globalAlpha = lit ? 0.94 : 0.85;
      ctx.fillRect(24 + col * 54, 24 + row * 36, 38, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(24 + col * 54, 24 + row * 36, 38, 4);
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 0, 256, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  g.addColorStop(0.6, 'rgba(0, 0, 0, 0.24)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createSignTexture(text, bgHex = '#110a2a', neonHex = '#00f0ff', subtitle = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, '#09061a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Subtle horizontal neon scanlines
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 128; y += 8) {
    ctx.fillRect(0, y, 512, 2);
  }

  ctx.strokeStyle = neonHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 484, 100);

  ctx.shadowColor = neonHex;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.font = subtitle ? '900 44px Arial, sans-serif' : '900 56px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, subtitle ? 52 : 66);

  if (subtitle) {
    ctx.shadowBlur = 6;
    ctx.fillStyle = neonHex;
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(subtitle, 256, 95);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function setupSunsetLighting(scene) {
  scene.fog = new THREE.Fog(0xefa69a, 280, 1650);

  const skyGeo = new THREE.SphereGeometry(1950, 28, 18);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createLeonidaSkyTexture(),
    side: THREE.BackSide,
    fog: false,
    depthWrite: false
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(148, 32),
    new THREE.MeshBasicMaterial({ color: 0xffc472, fog: false })
  );
  sunDisc.position.set(1480, 255, -520);
  sunDisc.lookAt(0, 60, 0);
  scene.add(sunDisc);

  const sunHaloMat = new THREE.SpriteMaterial({
    map: createGlowTexture(),
    color: 0xff9a52,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    fog: false
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.position.set(1460, 255, -510);
  sunHalo.scale.set(520, 520, 1);
  scene.add(sunHalo);

  // Night Starfield Dome (fades in smoothly at dusk)
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  const sRng = makeRng(4242);
  for (let i = 0; i < starCount; i++) {
    const theta = sRng() * Math.PI * 2;
    const phi = 0.08 + sRng() * 1.15;
    const r = 1780;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 7.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    fog: false
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Synthwave Neon Moon opposite sun
  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0,
    fog: false
  });
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(98, 28), moonMat);
  moonDisc.position.set(-1380, 340, 460);
  moonDisc.lookAt(0, 60, 0);
  scene.add(moonDisc);

  // Stylized drifting low-poly clouds (single InstancedMesh draw call)
  const cloudGeo = new THREE.SphereGeometry(1, 7, 5);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffefe0, transparent: true, opacity: 0.72 });
  const cloudRng = makeRng(8801);
  const cloudsData = [];
  for (let i = 0; i < 36; i++) {
    cloudsData.push({
      x: -1400 + cloudRng() * 2800,
      y: 175 + cloudRng() * 65,
      z: -1400 + cloudRng() * 2800,
      sx: 38 + cloudRng() * 48,
      sy: 7 + cloudRng() * 6,
      sz: 24 + cloudRng() * 28,
      spd: 2.2 + cloudRng() * 2.5
    });
  }
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudsData.length);
  clouds.userData.clouds = cloudsData;
  scene.add(clouds);

  // Shared ambient streetlamp pool material + night glow trim registry
  const lampGlowMat = new THREE.MeshBasicMaterial({
    map: createGlowTexture(),
    color: 0xffe082,
    transparent: true,
    opacity: 0.04,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  // Synty POLYGON bright tropical sky fill + back-rim sky fill so shaded facades stay rich
  const hemi = new THREE.HemisphereLight(0xb5f0ff, 0xf2be91, 1.56);
  scene.add(hemi);

  const fillLight = new THREE.DirectionalLight(0xc4b5fd, 0.72);
  fillLight.position.set(-95, 72, 95);
  scene.add(fillLight);

  const sunLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
  sunLight.position.set(95, 130, -80);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 380;
  const half = 95;
  sunLight.shadow.camera.left = -half;
  sunLight.shadow.camera.right = half;
  sunLight.shadow.camera.top = half;
  sunLight.shadow.camera.bottom = -half;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight);
  scene.add(sunLight.target);

  return {
    skyDome,
    sunDisc,
    sunHalo,
    starField,
    starMat,
    moonDisc,
    moonMat,
    clouds,
    cloudMat,
    sunLight,
    fillLight,
    hemi,
    lampGlowMat,
    roadMats: [],
    nightTrimMat: null
  };
}

const _cDayFog = new THREE.Color(0xefa69a);
const _cNightFog = new THREE.Color(0x0d0826);
const _cDaySun = new THREE.Color(0xfff1dc);
const _cNightSun = new THREE.Color(0x6366f1);
const _cDaySky = new THREE.Color(0xffffff);
const _cNightSky = new THREE.Color(0x160f3d);
const _cDayHemiSky = new THREE.Color(0xb5f0ff);
const _cNightHemiSky = new THREE.Color(0x38bdf8);
const _cDayHemiGnd = new THREE.Color(0xf2be91);
const _cNightHemiGnd = new THREE.Color(0x1e1b4b);
const _cDayCloud = new THREE.Color(0xffefe0);
const _cNightCloud = new THREE.Color(0x3b2c68);
const _cloudDummy = new THREE.Object3D();

export function applyDayNightCycle(atm, scene, nightFactor, dt = 0.016) {
  const n = Math.max(0, Math.min(1, nightFactor));
  if (scene.fog) {
    scene.fog.color.copy(_cDayFog).lerp(_cNightFog, n);
    if ('far' in scene.fog) {
      scene.fog.far = 1650 - n * 520;
    }
  }
  if (atm.sunLight) {
    atm.sunLight.intensity = 2.35 - n * 1.72;
    atm.sunLight.color.copy(_cDaySun).lerp(_cNightSun, n);
  }
  if (atm.fillLight) {
    atm.fillLight.intensity = 0.72 - n * 0.36;
  }
  if (atm.hemi) {
    atm.hemi.intensity = 1.56 - n * 0.82;
    atm.hemi.color.copy(_cDayHemiSky).lerp(_cNightHemiSky, n);
    atm.hemi.groundColor.copy(_cDayHemiGnd).lerp(_cNightHemiGnd, n);
  }
  if (atm.skyDome?.material?.color) {
    atm.skyDome.material.color.copy(_cDaySky).lerp(_cNightSky, n);
  }
  if (atm.sunDisc) {
    atm.sunDisc.visible = n < 0.72;
  }
  if (atm.sunHalo) {
    atm.sunHalo.visible = n < 0.72;
    atm.sunHalo.material.opacity = 0.45 * Math.max(0, 1 - n * 1.4);
  }
  if (atm.starMat) {
    atm.starMat.opacity = Math.max(0, (n - 0.3) * 1.35);
    atm.starField.visible = atm.starMat.opacity > 0.02;
  }
  if (atm.moonMat) {
    atm.moonMat.opacity = Math.max(0, (n - 0.22) * 1.28);
    atm.moonDisc.visible = atm.moonMat.opacity > 0.02;
  }
  if (atm.lampGlowMat) {
    atm.lampGlowMat.opacity = 0.04 + n * 0.68;
  }
  if (atm.cloudMat) {
    atm.cloudMat.color.copy(_cDayCloud).lerp(_cNightCloud, n);
    atm.cloudMat.opacity = 0.74 - n * 0.28;
  }
  if (atm.clouds?.userData?.clouds) {
    const list = atm.clouds.userData.clouds;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      c.x += c.spd * dt;
      if (c.x > 1450) c.x = -1450;
      _cloudDummy.position.set(c.x, c.y, c.z);
      _cloudDummy.scale.set(c.sx, c.sy, c.sz);
      _cloudDummy.updateMatrix();
      atm.clouds.setMatrixAt(i, _cloudDummy.matrix);
    }
    atm.clouds.instanceMatrix.needsUpdate = true;
  }
  if (atm.roadMats?.length) {
    for (const rm of atm.roadMats) {
      rm.roughness = 0.52 - n * 0.28; // Slight wet-neon evening sheen
      rm.metalness = 0.1 + n * 0.22;
      rm.envMapIntensity = 0.8 + n * 0.9;
    }
  }
}
