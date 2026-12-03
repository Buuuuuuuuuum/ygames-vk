import * as THREE from '../vendor/three.module.min.js';
import {
  VEHICLES_CATALOG,
  WEAPONS_CATALOG,
  PROPERTIES_CATALOG,
  SKINS_CATALOG,
  IAP_CATALOG,
  DAILY_REWARDS,
  WHEEL_REWARDS,
  NEON_PASS_TIERS,
  getRankForXp
} from './catalog.js';
import { YandexSDK } from './yandex.js';
import { SoundEngine } from './audio.js';
import { detectLanguage, setLang, cycleLang, applyTranslations, t } from './i18n.js';
import { configureRenderer, createLeonidaEnvMap } from './gfx-materials.js';
import { preloadAssets } from './asset-loader.js';
import { ParticleFX } from './fx-particles.js';
import { CityWorld } from './world.js';
import { VehicleSystem } from './vehicles.js';
import { PlayerController } from './player.js';
import { WeaponSystem } from './weapons.js';
import { AISystem } from './ai.js';
import { MissionAndEmpireSystem } from './missions.js';
import { StoryNpcSystem } from './story-npcs.js';
import { RandomEventSystem } from './random-events.js';
import { BossSystem } from './bosses.js';
import { HudController, getTodayKey } from './hud.js';

const DEFAULT_SAVE = {
  cash: 2500,
  xp: 0,
  score: 0,
  missionIdx: 0,
  lang: 'ru',
  muted: false,
  noAds: false,
  vipGarage: false,
  allWeapons: false,
  starterBossOwned: false,
  empirePackOwned: false,
  militaryPackOwned: false,
  neonPassOwned: false,
  claimedPassFree: [],
  claimedPassVip: [],
  boostX2Until: 0,
  lastSeenAt: 0,
  ownedVehicles: ['drift'],
  equippedVehicle: 'drift',
  vehicleTuning: {},
  ownedWeapons: ['pistol'],
  ammo: { smg: 240, rifle: 180, shotgun: 64, railgun: 45, rpg: 20 },
  ownedSkins: ['vice_classic'],
  activeSkin: 'vice_classic',
  ownedProperties: [],
  capturedDistricts: [],
  collectedCases: [],
  storyProgress: { tony: 0, lucia: 0, rico: 0, vito: 0, colt: 0 },
  defeatedBosses: [],
  pendingPassive: 0,
  dailyLastClaimDate: null,
  dailyStreak: 0,
  lastFreeSpinAt: 0,
  onboardingDone: false,
  reviewPrompted: false,
  shortcutPrompted: false,
  totalPlaySec: 0
};

async function bootstrap() {
  const sdk = new YandexSDK();
  const audio = new SoundEngine();

  let gamePaused = false;
  let simulationActive = false;

  const MODAL_IDS = [
    'garage-modal', 'empire-modal', 'weapons-modal', 'skins-modal',
    'spin-modal', 'shop-modal', 'daily-modal', 'pass-modal',
    'offline-modal', 'shortage-modal', 'dialogue-modal', 'map-modal', 'mission-modal',
    'wasted-modal', 'dev-ad-modal', 'dev-iap-modal'
  ];

  const hasOpenModal = () =>
    MODAL_IDS.some((id) => !document.getElementById(id)?.classList.contains('hidden'));

  const syncLifecycle = () => {
    const shouldPause = document.hidden || sdk._adBusy || hasOpenModal() || gamePaused;
    audio.setPaused(shouldPause);
    simulationActive = !shouldPause;
    if (shouldPause) sdk.gameplayStop();
    else sdk.gameplayStart();
  };

  await sdk.init({
    onPause: () => { gamePaused = true; syncLifecycle(); },
    onResume: () => { gamePaused = false; syncLifecycle(); }
  });

  let state = await sdk.loadData(DEFAULT_SAVE);
  state.ammo = { ...DEFAULT_SAVE.ammo, ...(state.ammo || {}) };
  state.vehicleTuning = state.vehicleTuning || {};
  state.ownedSkins = Array.isArray(state.ownedSkins) && state.ownedSkins.length ? state.ownedSkins : ['vice_classic'];
  state.collectedCases = Array.isArray(state.collectedCases) ? state.collectedCases : [];
  state.claimedPassFree = Array.isArray(state.claimedPassFree) ? state.claimedPassFree : [];
  state.claimedPassVip = Array.isArray(state.claimedPassVip) ? state.claimedPassVip : [];
  state.storyProgress = { ...DEFAULT_SAVE.storyProgress, ...(state.storyProgress || {}) };
  state.defeatedBosses = Array.isArray(state.defeatedBosses) ? state.defeatedBosses : [];

  let world = null;
  let player = null;
  let hud = null;

  const grantLootDrop = (tier) => {
    const r = Math.random();
    if (tier === 'legendary') {
      const pool = VEHICLES_CATALOG.filter((v) => v.vip && !state.ownedVehicles.includes(v.id));
      if (pool.length && r < 0.65) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        state.ownedVehicles.push(pick.id);
        return t(`veh_${pick.id}`);
      }
      const sPool = SKINS_CATALOG.filter((s) => !state.ownedSkins.includes(s.id));
      if (sPool.length && r < 0.85) {
        const sk = sPool[Math.floor(Math.random() * sPool.length)];
        state.ownedSkins.push(sk.id);
        return t(`skin_${sk.id}`);
      }
      state.cash += 75000;
      return '$75,000';
    }
    if (tier === 'neon') {
      const pool = VEHICLES_CATALOG.filter((v) => !v.vip && v.cat === 'sport' && !state.ownedVehicles.includes(v.id));
      if (pool.length && r < 0.4) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        state.ownedVehicles.push(pick.id);
        return t(`veh_${pick.id}`);
      }
      const cashAmt = [12000, 18000, 26000, 35000][Math.floor(Math.random() * 4)];
      state.cash += cashAmt;
      return `$${cashAmt.toLocaleString('en-US')}`;
    }
    const pool = VEHICLES_CATALOG.filter((v) => v.cat === 'city' && !state.ownedVehicles.includes(v.id));
    if (pool.length && r < 0.28) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      state.ownedVehicles.push(pick.id);
      return t(`veh_${pick.id}`);
    }
    const cashAmt = [2500, 4500, 7500, 12000][Math.floor(Math.random() * 4)];
    state.cash += cashAmt;
    return `$${cashAmt.toLocaleString('en-US')}`;
  };

  const applyPurchaseGrant = async (productId) => {
    if (productId === 'no_ads') {
      state.noAds = true;
      sdk.noAds = true;
    } else if (productId === 'starter_boss') {
      state.starterBossOwned = true;
      state.cash += 25000;
      if (!state.ownedVehicles.includes('sportscar')) state.ownedVehicles.push('sportscar');
      if (!state.ownedWeapons.includes('smg')) state.ownedWeapons.push('smg');
      state.ammo.smg = Math.max(state.ammo.smg || 0, 240);
      if (!state.ownedSkins.includes('cyber_racer')) state.ownedSkins.push('cyber_racer');
      state.equippedVehicle = 'sportscar';
    } else if (productId === 'empire_pack') {
      state.empirePackOwned = true;
      state.cash += 45000;
      if (!state.ownedProperties.includes('auto_club')) {
        state.ownedProperties.push('auto_club');
        world?.setPropertyOwnedVisual('auto_club', true);
      }
    } else if (productId === 'military_pack') {
      state.militaryPackOwned = true;
      state.cash += 60000;
      if (!state.ownedVehicles.includes('tank')) state.ownedVehicles.push('tank');
      if (!state.ownedWeapons.includes('rpg')) state.ownedWeapons.push('rpg');
      state.ammo.rpg = Math.max(state.ammo.rpg || 0, 40);
      if (!state.ownedSkins.includes('swat_tactical')) state.ownedSkins.push('swat_tactical');
      state.activeSkin = 'swat_tactical';
      player?.applySkin('swat_tactical');
    } else if (productId === 'neon_pass') {
      state.neonPassOwned = true;
      state.cash += 15000;
    } else if (productId === 'crate_neon') {
      const rw = grantLootDrop('neon');
      hud?.showToast(t('caseWonToast', { reward: rw }));
    } else if (productId === 'crate_legendary') {
      const rw = grantLootDrop('legendary');
      hud?.showToast(t('caseWonToast', { reward: rw }));
    } else if (productId === 'vip_garage') {
      state.vipGarage = true;
      state.cash += 10000;
      for (const v of VEHICLES_CATALOG) {
        if (v.vip && !state.ownedVehicles.includes(v.id)) state.ownedVehicles.push(v.id);
      }
    } else if (productId === 'all_weapons') {
      state.allWeapons = true;
      state.cash += 5000;
      for (const w of WEAPONS_CATALOG) {
        if (!state.ownedWeapons.includes(w.id)) state.ownedWeapons.push(w.id);
        if (Number.isFinite(w.ammo)) state.ammo[w.id] = Math.max(state.ammo[w.id] || 0, w.ammo * 2);
      }
    } else if (IAP_CATALOG[productId]?.cashGrant) {
      state.cash += IAP_CATALOG[productId].cashGrant;
    }
    await sdk.saveData(state);
  };

  await sdk.restorePurchases(applyPurchaseGrant);
  sdk.noAds = Boolean(state.noAds);
  audio.setMuted(Boolean(state.muted));

  const initialLang = sdk.lang ? detectLanguage(sdk.lang) : (state.lang || detectLanguage(null));
  setLang(initialLang);
  applyTranslations();

  const shopCatalog = await sdk.getCatalog(IAP_CATALOG);

  // Renderer, Scene & Camera
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  configureRenderer(renderer);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  const envTex = createLeonidaEnvMap(renderer);

  const scene = new THREE.Scene();
  if (envTex) scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / Math.max(1, window.innerHeight), 0.5, 2600);

  await preloadAssets();

  world = new CityWorld(scene);
  for (const propId of state.ownedProperties) {
    world.setPropertyOwnedVisual(propId, true);
  }
  const fx = new ParticleFX(scene);
  const vehicleSystem = new VehicleSystem(scene);
  // Apply saved tuning to spawned fleet
  for (const v of vehicleSystem.vehicles) {
    if (state.vehicleTuning[v.spec.id]) vehicleSystem.applyTuningToEntity(v, state.vehicleTuning[v.spec.id]);
  }
  player = new PlayerController(scene, camera);
  player.applySkin(state.activeSkin || 'vice_classic');

  const weaponSystem = new WeaponSystem(scene);
  const aiSystem = new AISystem(scene);
  aiSystem.seedInitialCrowd(world, player, vehicleSystem);
  const storySystem = new StoryNpcSystem(scene);
  const randomEvents = new RandomEventSystem(scene);
  const bossSystem = new BossSystem(scene, aiSystem, state.defeatedBosses);
  const missionSystem = new MissionAndEmpireSystem(scene);
  let customWaypoint = null;
  hud = new HudController();

  const rewardMult = () => ((state.boostX2Until || 0) > Date.now() ? 2 : 1);

  const grantXp = (xpGain) => {
    const mult = rewardMult() * (state.neonPassOwned ? 1.5 : 1);
    const before = getRankForXp(state.xp || 0).rank;
    state.xp = (state.xp || 0) + Math.round(xpGain * mult);
    const after = getRankForXp(state.xp).rank;
    if (after > before) {
      const bonus = after * 750;
      state.cash += bonus;
      audio.playCash();
      hud.showToast(t('rankUpToast', { r: after, amt: bonus.toLocaleString('en-US') }));
    }
  };

  const saveSoon = () => {
    state.lastSeenAt = Date.now();
    state.score = Math.max(state.score, Math.floor(state.cash + (state.xp || 0)));
    sdk.submitScore(state.score);
    sdk.saveData(state);
  };

  const runDevAd = () => new Promise((resolve) => {
    const mod = document.getElementById('dev-ad-modal');
    const timerEl = document.getElementById('dev-ad-timer');
    mod.classList.remove('hidden');
    syncLifecycle();
    let left = 1;
    timerEl.textContent = `${left}s`;
    const iv = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(iv);
        mod.classList.add('hidden');
        syncLifecycle();
        resolve(true);
      } else {
        timerEl.textContent = `${left}s`;
      }
    }, 650);
  });

  const runDevIap = (productId, item) => new Promise((resolve) => {
    const mod = document.getElementById('dev-iap-modal');
    document.getElementById('dev-iap-desc').textContent = t('devIapDesc', {
      title: t(`iap_${productId}_title`),
      price: item.priceValue
    });
    mod.classList.remove('hidden');
    syncLifecycle();
    const okBtn = document.getElementById('btn-dev-iap-ok');
    const cancelBtn = document.getElementById('btn-dev-iap-cancel');
    const done = (val) => {
      mod.classList.add('hidden');
      syncLifecycle();
      resolve(val);
    };
    okBtn.onclick = () => done(true);
    cancelBtn.onclick = () => done(false);
  });

  // Inputs
  const keys = new Set();
  const touchInput = { forward: false, backward: false, left: false, right: false, nitro: false, shoot: false };

  window.addEventListener('keydown', (e) => {
    audio.unlock();
    keys.add(e.code);
    if (e.code === 'KeyE' || e.code === 'KeyF') toggleVehicle();
    if (e.code === 'KeyQ') cycleWeapon();
    if (e.code === 'KeyM') toggleModal('garage-modal');
    if (e.code === 'KeyT') openNpcDialogue();
    if (e.code === 'KeyG') toggleModal('map-modal');
    if (e.code === 'KeyR') {
      const st = audio.cycleRadio();
      hud.showToast(t('radioToast', { name: st.name }));
      hud.updateTopHud(state, world, player, aiSystem, missionSystem, storySystem, randomEvents, audio, bossSystem);
    }
    if (e.code === 'KeyH' && player.vehicle) {
      audio.playHorn();
      aiSystem.alertNearbyPeds(player.vehicle.pos, 22);
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (!hasOpenModal()) e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  let lookDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    if (e.pointerType === 'touch') {
      window.screen?.orientation?.lock?.('landscape').catch(() => {});
    }
    lookDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    if (!lookDragging || hasOpenModal()) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    player.camYaw -= dx * 0.006;
    player.camPitch = Math.max(0.08, Math.min(0.85, player.camPitch + dy * 0.004));
  });
  window.addEventListener('pointerup', () => { lookDragging = false; });

  // Virtual Joystick
  const stickEl = document.getElementById('touch-stick');
  const knobEl = document.getElementById('touch-knob');
  let stickId = null;
  const updateStick = (clientX, clientY) => {
    const rect = stickEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / maxR;
    const ny = dy / maxR;
    touchInput.forward = ny < -0.25;
    touchInput.backward = ny > 0.25;
    touchInput.left = nx < -0.25;
    touchInput.right = nx > 0.25;
  };
  stickEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); audio.unlock(); stickId = e.pointerId;
    stickEl.setPointerCapture?.(e.pointerId); updateStick(e.clientX, e.clientY);
  });
  stickEl.addEventListener('pointermove', (e) => { if (stickId === e.pointerId) updateStick(e.clientX, e.clientY); });
  const resetStick = () => {
    stickId = null; knobEl.style.transform = 'translate(0px, 0px)';
    touchInput.forward = false; touchInput.backward = false; touchInput.left = false; touchInput.right = false;
  };
  stickEl.addEventListener('pointerup', resetStick);
  stickEl.addEventListener('pointercancel', resetStick);

  const toggleVehicle = () => {
    if (hasOpenModal()) return;
    if (player.vehicle) {
      player.exitVehicle(world);
    } else {
      const near = vehicleSystem.findNearestEnterable(player.pos.x, player.pos.z, 8.5);
      const wasTraffic = near?.driver === 'traffic';
      if (near && player.enterVehicle(near)) {
        if (wasTraffic) {
          aiSystem.spawnExDriverPed(near.pos.x, near.pos.z, near.yaw, world);
          aiSystem.alertNearbyPeds(near.pos, 18);
          aiSystem.addHeat(15);
          hud.showToast(t('hijackToast'));
        }
        if (!state.onboardingDone) { state.onboardingDone = true; saveSoon(); }
      }
    }
    hud.updateTopHud(state, world, player, aiSystem, missionSystem, storySystem, randomEvents);
  };

  const cycleWeapon = () => {
    const unlocked = WEAPONS_CATALOG.filter((w) => state.allWeapons || state.ownedWeapons.includes(w.id));
    if (!unlocked.length) return;
    const idx = unlocked.findIndex((w) => w.id === player.weaponId);
    player.weaponId = unlocked[(idx + 1) % unlocked.length].id;
  };

  const openModal = (id) => {
    for (const mid of ['garage-modal', 'empire-modal', 'weapons-modal', 'skins-modal', 'spin-modal', 'shop-modal', 'daily-modal', 'pass-modal', 'offline-modal', 'shortage-modal', 'dialogue-modal', 'map-modal']) {
      if (mid !== id) document.getElementById(mid).classList.add('hidden');
    }
    document.getElementById(id).classList.remove('hidden');
    syncLifecycle();
    refreshModals();
  };

  const closeAllModals = () => {
    for (const mid of ['garage-modal', 'empire-modal', 'weapons-modal', 'skins-modal', 'spin-modal', 'shop-modal', 'daily-modal', 'pass-modal', 'offline-modal', 'shortage-modal', 'dialogue-modal', 'map-modal', 'mission-modal']) {
      document.getElementById(mid).classList.add('hidden');
    }
    syncLifecycle();
    if (!state.shortcutPrompted && state.totalPlaySec >= 120) {
      state.shortcutPrompted = true;
      sdk.saveData(state);
      sdk.tryShowShortcut();
    }
  };

  let shortageInfo = null;
  const openShortage = (itemName, price, vehicleSpec = null) => {
    shortageInfo = {
      itemName,
      need: Math.max(1, Math.round(price - Math.floor(state.cash))),
      vehicleSpec
    };
    openModal('shortage-modal');
  };

  const toggleModal = (id) => {
    const el = document.getElementById(id);
    if (el.classList.contains('hidden')) openModal(id);
    else closeAllModals();
  };

  const deliverVehicle = (vSpec, isTemp = false) => {
    if (player.vehicle) player.exitVehicle(world);
    const tuning = state.vehicleTuning[vSpec.id] || null;
    const { vehicle, noticeKey } = vehicleSystem.summonVehicleNear(vSpec.id, player.pos.x, player.pos.z, player.yaw, world, { tuning });
    player.enterVehicle(vehicle);
    if (!isTemp) {
      state.equippedVehicle = vSpec.id;
      saveSoon();
    }
    closeAllModals();
    hud.showToast(noticeKey ? t(noticeKey) : `${t(`veh_${vSpec.id}`)}!`);
  };

  const applyTuningChange = (vehId, patch) => {
    const cur = state.vehicleTuning[vehId] || { engine: 1, nitro: 1, handling: 1, armor: 1 };
    const next = { ...cur, ...patch };
    state.vehicleTuning[vehId] = next;
    for (const v of vehicleSystem.vehicles) {
      if (v.spec.id === vehId && !v.isDead) vehicleSystem.applyTuningToEntity(v, next);
    }
    saveSoon();
    refreshModals();
  };

  let spinning = false;
  let wheelDeg = 0;

  const refreshModals = () => {
    if (!document.getElementById('garage-modal').classList.contains('hidden')) {
      const curVehId = player.vehicle?.spec.id || state.equippedVehicle || 'drift';
      hud.renderGarageAndTuning(state, curVehId, {
        onBuy: (v) => {
          if (state.cash < v.price) { openShortage(t(`veh_${v.id}`), v.price, v); return; }
          state.cash -= v.price;
          if (!state.ownedVehicles.includes(v.id)) state.ownedVehicles.push(v.id);
          grantXp(80);
          audio.playCash();
          deliverVehicle(v);
        },
        onSummon: (v) => deliverVehicle(v),
        onTestAd: async (v) => {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) { audio.playCash(); deliverVehicle(v, true); }
        },
        onSetPaint: (vehId, p) => {
          if (state.cash < p.price) { openShortage(t('tunePaint'), p.price); return; }
          state.cash -= p.price;
          audio.playCash();
          applyTuningChange(vehId, { paintHex: p.hex });
        },
        onSetNeon: (vehId, n) => {
          if (state.cash < n.price) { openShortage(t('tuneNeon'), n.price); return; }
          state.cash -= n.price;
          audio.playCash();
          applyTuningChange(vehId, { neonHex: n.hex });
        },
        onUpgradeStat: async (vehId, cat, cost, useAd) => {
          const cur = state.vehicleTuning[vehId] || { engine: 1, nitro: 1, handling: 1, armor: 1 };
          const lv = cur[cat] || 1;
          if (lv >= 5) return;
          if (useAd) {
            const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
            if (!ok) return;
          } else {
            if (state.cash < cost) { openShortage(t(`tune_${cat}`), cost); return; }
            state.cash -= cost;
          }
          audio.playCash();
          applyTuningChange(vehId, { [cat]: lv + 1 });
        }
      });
    }

    if (!document.getElementById('skins-modal').classList.contains('hidden')) {
      hud.renderSkins(state, {
        onBuyOrEquip: (s) => {
          if (state.ownedSkins.includes(s.id)) {
            state.activeSkin = s.id;
            player.applySkin(s.id);
            saveSoon();
            refreshModals();
            return;
          }
          if (state.cash < s.price) { openShortage(t(`skin_${s.id}`), s.price); return; }
          state.cash -= s.price;
          state.ownedSkins.push(s.id);
          state.activeSkin = s.id;
          player.applySkin(s.id);
          audio.playCash();
          saveSoon();
          refreshModals();
        },
        onAdUnlock: async (s) => {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) {
            if (!state.ownedSkins.includes(s.id)) state.ownedSkins.push(s.id);
            state.activeSkin = s.id;
            player.applySkin(s.id);
            audio.playCash();
            saveSoon();
            refreshModals();
          }
        }
      });
    }

    if (!document.getElementById('spin-modal').classList.contains('hidden')) {
      const doSpin = async (useAd) => {
        if (spinning) return;
        if (useAd) {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (!ok) return;
        } else {
          if (Date.now() - (state.lastFreeSpinAt || 0) < 900000) return;
          state.lastFreeSpinAt = Date.now();
        }
        spinning = true;
        const winIdx = Math.floor(Math.random() * WHEEL_REWARDS.length);
        const prize = WHEEL_REWARDS[winIdx];
        wheelDeg += 1080 + (360 - winIdx * 45) + Math.floor(Math.random() * 20);
        document.getElementById('wheel-disc').style.transform = `rotate(${wheelDeg}deg)`;
        setTimeout(() => {
          spinning = false;
          if (prize.kind === 'cash') state.cash += prize.amt;
          else if (prize.kind === 'ammo') state.ammo[prize.weaponId] = (state.ammo[prize.weaponId] || 0) + prize.amt;
          else if (prize.kind === 'vehicle') {
            const vs = VEHICLES_CATALOG.find((v) => v.id === prize.vehicleId);
            if (vs) deliverVehicle(vs, true);
          }
          audio.playCash();
          document.getElementById('spin-result').textContent = `🎉 ${prize.label}`;
          saveSoon();
          refreshModals();
        }, 700);
      };
      hud.renderSpinModal(state, { onFreeSpin: () => doSpin(false), onAdSpin: () => doSpin(true) });
    }

    if (!document.getElementById('empire-modal').classList.contains('hidden')) {
      hud.renderEmpire(state, missionSystem, {
        onBuy: (p) => {
          if (state.cash < p.price) { openShortage(t(`prop_${p.id}`), p.price); return; }
          state.cash -= p.price;
          if (!state.ownedProperties.includes(p.id)) state.ownedProperties.push(p.id);
          world.setPropertyOwnedVisual(p.id, true);
          grantXp(150);
          audio.playCash();
          saveSoon();
          refreshModals();
        },
        onTeleport: (p) => {
          if (player.vehicle) player.exitVehicle(world);
          player.pos.set(p.x + 8, world.getGroundHeight(p.x + 8, p.z + 8), p.z + 8);
          closeAllModals();
          hud.showToast(t(`prop_${p.id}`));
        },
        onCollect: () => {
          const amt = Math.floor(state.pendingPassive || 0);
          if (amt <= 0) return;
          state.cash += amt;
          state.pendingPassive = 0;
          audio.playCash();
          saveSoon();
          refreshModals();
        },
        onCollectX2: async () => {
          const amt = Math.floor(state.pendingPassive || 0);
          if (amt <= 0) return;
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) {
            state.cash += amt * 2;
            state.pendingPassive = 0;
            audio.playCash();
            saveSoon();
            refreshModals();
          }
        }
      });
    }

    if (!document.getElementById('weapons-modal').classList.contains('hidden')) {
      hud.renderWeapons(state, player, {
        onBuyOrEquip: (w) => {
          const owned = state.allWeapons || state.ownedWeapons.includes(w.id);
          if (owned) { player.weaponId = w.id; refreshModals(); return; }
          if (state.cash < w.price) { openShortage(t(`wp_${w.id}`), w.price); return; }
          state.cash -= w.price;
          state.ownedWeapons.push(w.id);
          if (Number.isFinite(w.ammo)) state.ammo[w.id] = w.ammo;
          player.weaponId = w.id;
          audio.playCash();
          saveSoon();
          refreshModals();
        },
        onAdAmmo: async (w) => {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok && Number.isFinite(w.ammo)) {
            state.ammo[w.id] = (state.ammo[w.id] || 0) + w.ammo;
            audio.playCash();
            saveSoon();
            refreshModals();
          }
        }
      });
    }

    if (!document.getElementById('shop-modal').classList.contains('hidden')) {
      hud.renderShop(state, shopCatalog, {
        onQuickAdCash: async () => {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) {
            state.cash += 3000;
            audio.playCash();
            hud.showToast('+$3,000!');
            saveSoon();
            refreshModals();
          }
        },
        onOpenCrate: async (box, mode) => {
          if (mode === 'ad') {
            const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
            if (!ok) return;
          } else {
            if (state.cash < box.cashPrice) { openShortage(t(`case_${box.id}_title`), box.cashPrice); return; }
            state.cash -= box.cashPrice;
          }
          const reward = grantLootDrop(box.id);
          audio.playCash();
          hud.showToast(t('caseWonToast', { reward }));
          saveSoon();
          refreshModals();
        },
        onPurchase: async (item) => {
          const res = await sdk.purchase(item.id, {
            consumable: item.consumable,
            onGrant: applyPurchaseGrant,
            fallbackItem: item,
            onDevPrompt: runDevIap
          });
          if (res.ok) {
            if (item.id === 'starter_boss') player.applySkin('cyber_racer');
            audio.playCash();
            hud.showToast(t('purchasedMsg'));
            refreshModals();
          }
        }
      });
    }

    if (!document.getElementById('pass-modal').classList.contains('hidden')) {
      hud.renderPassModal(state, {
        onBuyVip: async () => {
          const item = shopCatalog.neon_pass;
          if (!item) return;
          const res = await sdk.purchase(item.id, {
            consumable: false,
            onGrant: applyPurchaseGrant,
            fallbackItem: item,
            onDevPrompt: runDevIap
          });
          if (res.ok) {
            audio.playCash();
            hud.showToast(t('purchasedMsg'));
            refreshModals();
          }
        },
        onClaim: (tier, isVip) => {
          const doneList = isVip ? state.claimedPassVip : state.claimedPassFree;
          if (doneList.includes(tier.rank)) return;
          if (isVip && !state.neonPassOwned) return;
          doneList.push(tier.rank);
          const rw = isVip ? tier.vip : tier.free;
          if (rw.kind === 'cash') state.cash += rw.amt;
          else if (rw.kind === 'skin') {
            if (!state.ownedSkins.includes(rw.skinId)) state.ownedSkins.push(rw.skinId);
            state.activeSkin = rw.skinId;
            player.applySkin(rw.skinId);
          } else if (rw.kind === 'vehicle') {
            if (!state.ownedVehicles.includes(rw.vehicleId)) state.ownedVehicles.push(rw.vehicleId);
          } else if (rw.kind === 'weapon') {
            if (!state.ownedWeapons.includes(rw.weaponId)) state.ownedWeapons.push(rw.weaponId);
            const ws = WEAPONS_CATALOG.find((x) => x.id === rw.weaponId);
            if (ws && Number.isFinite(ws.ammo)) state.ammo[rw.weaponId] = Math.max(state.ammo[rw.weaponId] || 0, ws.ammo);
          }
          audio.playCash();
          hud.showToast(`🏆 ${rw.label}`);
          saveSoon();
          refreshModals();
        }
      });
    }

    if (!document.getElementById('shortage-modal').classList.contains('hidden') && shortageInfo) {
      hud.renderShortageModal(shortageInfo, {
        onAdCash: async () => {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) {
            state.cash += 3000;
            audio.playCash();
            hud.showToast('+$3,000!');
            saveSoon();
            closeAllModals();
          }
        },
        onBuyCashPack: async () => {
          const item = shopCatalog.cash_starter;
          if (!item) return;
          const res = await sdk.purchase(item.id, {
            consumable: true,
            onGrant: applyPurchaseGrant,
            fallbackItem: item,
            onDevPrompt: runDevIap
          });
          if (res.ok) {
            audio.playCash();
            hud.showToast(t('purchasedMsg'));
            closeAllModals();
          }
        },
        onTestVehicle: async (vSpec) => {
          if (!vSpec) return;
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) {
            audio.playCash();
            deliverVehicle(vSpec, true);
          }
        }
      });
    }

    if (!document.getElementById('map-modal').classList.contains('hidden')) {
      hud.renderBigMap(world, player, missionSystem, state, randomEvents, customWaypoint);
    }

    if (!document.getElementById('daily-modal').classList.contains('hidden')) {
      const claimReward = (mult) => {
        const today = getTodayKey();
        if (state.dailyLastClaimDate === today) return;
        const idx = Math.min(6, Math.max(0, state.dailyStreak || 0));
        const rew = DAILY_REWARDS[idx];
        state.cash += rew.cash * mult;
        if (rew.weapon && !state.ownedWeapons.includes(rew.weapon)) {
          state.ownedWeapons.push(rew.weapon);
          const ws = WEAPONS_CATALOG.find((x) => x.id === rew.weapon);
          if (ws && Number.isFinite(ws.ammo)) state.ammo[rew.weapon] = ws.ammo;
        }
        state.dailyLastClaimDate = today;
        state.dailyStreak = (idx + 1) % 7;
        audio.playCash();
        saveSoon();
        refreshModals();
      };
      hud.renderDaily(state, {
        onClaim: () => claimReward(1),
        onClaimX2: async () => {
          const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
          if (ok) claimReward(2);
        }
      });
    }
  };

  document.getElementById('btn-cash-pill').onclick = () => openModal('shop-modal');
  document.getElementById('btn-shop').onclick = () => openModal('shop-modal');
  document.getElementById('btn-starter-offer').onclick = () => openModal('shop-modal');
  document.getElementById('btn-daynight').onclick = () => {
    const mode = world.toggleDayNight();
    hud.showToast(t(mode === 'night' ? 'modeNightToast' : mode === 'day' ? 'modeDayToast' : 'modeAutoToast'));
  };
  document.getElementById('btn-radio').onclick = () => {
    const st = audio.cycleRadio();
    hud.showToast(t('radioToast', { name: st.name }));
    hud.updateTopHud(state, world, player, aiSystem, missionSystem, storySystem, randomEvents, audio, bossSystem);
  };
  document.getElementById('minimap-wrap').onclick = () => openModal('map-modal');
  document.getElementById('bigmap-canvas').addEventListener('click', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    customWaypoint = {
      x: Math.round((nx * 2 - 1) * 1500),
      z: Math.round((ny * 2 - 1) * 1500)
    };
    hud.renderBigMap(world, player, missionSystem, state, randomEvents, customWaypoint);
    hud.renderMinimap(world, player, aiSystem, missionSystem, state, randomEvents, customWaypoint);
    hud.showToast(t('wpSetToast'));
  });
  document.getElementById('btn-map-clear-wp').onclick = () => {
    customWaypoint = null;
    hud.renderBigMap(world, player, missionSystem, state, randomEvents, customWaypoint);
    hud.renderMinimap(world, player, aiSystem, missionSystem, state, randomEvents, customWaypoint);
  };
  document.getElementById('btn-showcase-ad').onclick = async () => {
    const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
    if (ok) {
      const hyperSpec = VEHICLES_CATALOG.find((v) => v.id === 'hypercar');
      if (hyperSpec) {
        deliverVehicle(hyperSpec, true);
        audio.playNitroPop();
      }
    }
  };
  document.getElementById('btn-empire-pill').onclick = () => openModal('empire-modal');
  document.getElementById('btn-empire').onclick = () => openModal('empire-modal');
  document.getElementById('btn-garage').onclick = () => openModal('garage-modal');
  document.getElementById('btn-weapons').onclick = () => openModal('weapons-modal');
  document.getElementById('btn-skins').onclick = () => openModal('skins-modal');
  document.getElementById('btn-spin').onclick = () => openModal('spin-modal');
  document.getElementById('btn-pass').onclick = () => openModal('pass-modal');
  document.getElementById('btn-daily').onclick = () => openModal('daily-modal');
  document.getElementById('btn-boost-x2').onclick = async () => {
    if ((state.boostX2Until || 0) > Date.now()) return;
    const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
    if (ok) {
      state.boostX2Until = Date.now() + 600000;
      audio.playCash();
      hud.showToast('⚡ ×2 (10m)!');
      saveSoon();
    }
  };
  document.getElementById('btn-rescue-ad').onclick = async () => {
    const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
    if (ok) {
      aiSystem.clearWanted(vehicleSystem);
      player.hp = player.maxHp;
      if (player.vehicle) player.vehicle.hp = player.vehicle.maxHp;
      audio.playCash();
      hud.showToast('🚨 0★ + 100% HP!');
    }
  };

  const openNpcDialogue = () => {
    if (hasOpenModal()) return;
    const npc = storySystem.nearestNpc;
    if (!npc) return;
    const info = storySystem.getQuestFor(npc.id, state);
    if (!info) return;
    hud.renderDialogueModal(info, {
      onAccept: (quest) => {
        closeAllModals();
        missionSystem.startCustomMission(quest, aiSystem, vehicleSystem);
        hud.updateTopHud(state, world, player, aiSystem, missionSystem, storySystem, randomEvents);
      },
      onClose: closeAllModals
    });
    openModal('dialogue-modal');
  };

  document.getElementById('btn-talk-npc').onclick = openNpcDialogue;
  document.getElementById('btn-map-close').onclick = closeAllModals;
  document.getElementById('btn-garage-close').onclick = closeAllModals;
  document.getElementById('btn-empire-close').onclick = closeAllModals;
  document.getElementById('btn-weapons-close').onclick = closeAllModals;
  document.getElementById('btn-skins-close').onclick = closeAllModals;
  document.getElementById('btn-spin-close').onclick = closeAllModals;
  document.getElementById('btn-pass-close').onclick = closeAllModals;
  document.getElementById('btn-short-close').onclick = closeAllModals;
  document.getElementById('btn-shop-close').onclick = closeAllModals;
  document.getElementById('btn-daily-close').onclick = closeAllModals;

  document.getElementById('btn-lang').onclick = () => {
    state.lang = cycleLang();
    applyTranslations();
    saveSoon();
    refreshModals();
  };
  document.getElementById('btn-sound').onclick = () => {
    audio.unlock();
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    saveSoon();
  };

  document.getElementById('btn-start-mission').onclick = () => {
    if (missionSystem.activeMission) missionSystem.cancelMission();
    else missionSystem.startMission(state.missionIdx || 0, aiSystem, vehicleSystem);
  };
  document.getElementById('btn-call-car').onclick = () => {
    const id = state.equippedVehicle || 'drift';
    const spec = VEHICLES_CATALOG.find((v) => v.id === id) || VEHICLES_CATALOG[7];
    deliverVehicle(spec);
  };

  document.getElementById('btn-enter').onclick = toggleVehicle;
  document.getElementById('btn-cycle-weapon').onclick = cycleWeapon;

  const nitroBtn = document.getElementById('btn-nitro');
  nitroBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); touchInput.nitro = true; audio.playNitroPop(); });
  nitroBtn.addEventListener('pointerup', () => { touchInput.nitro = false; });
  nitroBtn.addEventListener('pointercancel', () => { touchInput.nitro = false; });

  const bindDriveBtn = (id, key) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); audio.unlock(); touchInput[key] = true; });
    el.addEventListener('pointerup', () => { touchInput[key] = false; });
    el.addEventListener('pointercancel', () => { touchInput[key] = false; });
  };
  bindDriveBtn('btn-steer-left', 'left');
  bindDriveBtn('btn-steer-right', 'right');
  bindDriveBtn('btn-drive-brake', 'backward');
  bindDriveBtn('btn-drive-gas', 'forward');

  const shootBtn = document.getElementById('btn-shoot');
  shootBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); touchInput.shoot = true; });
  shootBtn.addEventListener('pointerup', () => { touchInput.shoot = false; });
  shootBtn.addEventListener('pointercancel', () => { touchInput.shoot = false; });

  const triggerWasted = () => {
    const modal = document.getElementById('wasted-modal');
    document.getElementById('wasted-title').textContent = aiSystem.wantedStars > 0 ? t('bustedTitle') : t('wastedTitle');
    modal.classList.remove('hidden');
    syncLifecycle();

    const finishRespawn = (penalty) => {
      modal.classList.add('hidden');
      state.cash = Math.max(0, state.cash - penalty);
      player.hp = player.maxHp;
      if (player.vehicle) player.exitVehicle(world);
      player.pos.set(-126, 0, 34);
      aiSystem.clearWanted(vehicleSystem);
      saveSoon();
      syncLifecycle();
      sdk.showInterstitial({ onPause: syncLifecycle, onResume: syncLifecycle });
    };

    document.getElementById('btn-respawn-ad').onclick = async () => {
      const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
      if (ok) finishRespawn(0);
    };
    document.getElementById('btn-respawn-normal').onclick = () => finishRespawn(200);
  };

  const handlePlayerHit = (dmg) => {
    if (player.vehicle) {
      player.vehicle.hp -= dmg * 0.45;
      player.hp -= dmg * 0.35;
      if (player.vehicle.hp <= 0) {
        const wrecked = player.vehicle;
        player.exitVehicle(world);
        vehicleSystem.damageVehicle(wrecked, 9999, world, audio);
      }
    } else {
      player.hp -= dmg;
    }
    player.addShake(0.35);
    if (player.hp <= 0) {
      player.hp = 0;
      triggerWasted();
    }
  };

  const handleMissionWin = (def) => {
    const mod = document.getElementById('mission-modal');
    const rew = def.reward || 1500;
    state.cash += rew;
    if (def.storyNpcId) {
      state.storyProgress = state.storyProgress || {};
      state.storyProgress[def.storyNpcId] = (state.storyProgress[def.storyNpcId] || 0) + 1;
      grantXp(def.xp || 160);
    } else {
      state.missionIdx = (state.missionIdx || 0) + 1;
      grantXp(120);
    }
    audio.playCash();
    saveSoon();

    document.getElementById('mission-win-title').textContent = t('missionComplete', { amt: rew.toLocaleString('en-US') });
    document.getElementById('mission-win-sub').textContent = `${t('btnMission')} #${state.missionIdx}`;
    mod.classList.remove('hidden');
    syncLifecycle();

    if (!state.reviewPrompted && state.missionIdx >= 3) {
      state.reviewPrompted = true;
      sdk.saveData(state);
      sdk.tryRequestReview();
    }

    document.getElementById('btn-mission-x2').onclick = async () => {
      const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
      if (ok) {
        state.cash += rew;
        audio.playCash();
        saveSoon();
      }
      closeAllModals();
      missionSystem.startMission(state.missionIdx, aiSystem, vehicleSystem);
    };
    document.getElementById('btn-mission-next').onclick = () => {
      closeAllModals();
      sdk.showInterstitial({ onPause: syncLifecycle, onResume: syncLifecycle });
      missionSystem.startMission(state.missionIdx, aiSystem, vehicleSystem);
    };
  };

  missionSystem.startMission(state.missionIdx || 0, aiSystem, vehicleSystem);
  storySystem.update(0.016, player);
  bossSystem.update(0.016, player);
  player.updateCamera(0.016, world);
  world.updateAtmosphere(player.pos, camera.position, 0.016);
  hud.updateTopHud(state, world, player, aiSystem, missionSystem, storySystem, randomEvents, audio, bossSystem);
  hud.renderMinimap(world, player, aiSystem, missionSystem, state, randomEvents, customWaypoint);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });
  document.addEventListener('visibilitychange', syncLifecycle);
  window.addEventListener('blur', syncLifecycle);

  let lastTs = performance.now();
  let saveTimer = 0;
  let hudTick = 0;
  let firstFrameDone = false;

  const frame = (ts) => {
    requestAnimationFrame(frame);
    const rawDt = Math.max(0.001, (ts - lastTs) / 1000);
    const dt = Math.min(0.05, rawDt);
    const uiDt = Math.min(0.25, rawDt);
    const eventDt = Math.min(1.0, rawDt);
    lastTs = ts;

    if (simulationActive) {
      state.totalPlaySec = (state.totalPlaySec || 0) + dt;
      missionSystem.tickPassiveIncome(state, dt);

      const input = {
        forward: keys.has('KeyW') || keys.has('ArrowUp') || touchInput.forward,
        backward: keys.has('KeyS') || keys.has('ArrowDown') || touchInput.backward,
        left: keys.has('KeyA') || keys.has('ArrowLeft') || touchInput.left,
        right: keys.has('KeyD') || keys.has('ArrowRight') || touchInput.right,
        nitro: keys.has('ShiftLeft') || keys.has('ShiftRight') || touchInput.nitro,
        up: keys.has('ShiftLeft') || keys.has('Space') || touchInput.nitro,
        down: keys.has('KeyC'),
        brake: keys.has('KeyS') || keys.has('KeyC'),
        shoot: keys.has('Space') || touchInput.shoot
      };

      if ((input.forward || input.left || input.right || input.shoot) && !state.onboardingDone && state.totalPlaySec > 3.5) {
        state.onboardingDone = true;
      }

      if (player.vehicle) {
        vehicleSystem.updatePlayerVehicle(player.vehicle, input, dt, world, audio, fx, {
          onStunt: (bonus) => {
            const multB = bonus * rewardMult();
            state.cash += multB;
            grantXp(45);
            missionSystem.notifyStunt();
            audio.playCash();
            hud.showToast(t('btnStunt', { amt: multB }));
          },
          onDriftBonus: (bonus) => {
            hud._driftStreak = Math.min(8, (hud._driftStreak || 0) + 1);
            const scaled = (bonus + (hud._driftStreak - 1) * 40) * rewardMult();
            state.cash += scaled;
            grantXp(15);
            hud.showCombo(t('comboDrift', { n: hud._driftStreak, amt: scaled }));
          },
          onFireWeapon: (ox, oy, oz, dx, dy, dz, kind) => {
            weaponSystem.spawnProjectile(ox, oy, oz, dx, dy, dz, kind, 210, 0xffaa00, 13);
          }
        });
      } else {
        player.updateFoot(input, dt, world, audio);
        if (input.shoot) {
          if (weaponSystem.firePlayerWeapon(player, player.weaponId, state, aiSystem, vehicleSystem, audio)) {
            aiSystem.alertNearbyPeds(player.pos, 28);
          }
        }
      }

      const eventCallbacks = {
        onEventStart: (type) => {
          audio.playHorn?.();
          hud.showToast(t(`evStart_${type}`));
        },
        onEventWin: (type, cashAmt, xpAmt) => {
          const scaled = cashAmt * rewardMult();
          state.cash += scaled;
          grantXp(xpAmt || 140);
          if (type === 'supply_drop') {
            for (const w of WEAPONS_CATALOG) {
              if (Number.isFinite(w.ammo)) state.ammo[w.id] = (state.ammo[w.id] || 0) + Math.ceil(w.ammo * 0.25);
            }
          }
          audio.playCash();
          hud.showCombo(t(`evWin_${type}`, { amt: scaled.toLocaleString('en-US') }));
          saveSoon();
        }
      };

      const handleNpcKilled = (npc) => {
        state.cash += 120 * rewardMult();
        grantXp(25);
        randomEvents.onNpcDefeated(npc, eventCallbacks);
        if (npc?.bossDef && !state.defeatedBosses.includes(npc.bossId)) {
          state.defeatedBosses.push(npc.bossId);
          const bossPay = npc.bossDef.reward * rewardMult();
          state.cash += bossPay;
          grantXp(npc.bossDef.xp);
          fx.emitBurst(npc.pos.x, 1.8, npc.pos.z, 0xef4444, 22);
          audio.playExplosion();
          hud.showCombo(t('bossKilledToast', { name: t(npc.bossId), amt: bossPay.toLocaleString('en-US') }));
          saveSoon();
        }
      };

      weaponSystem.update(dt, world, player, vehicleSystem, aiSystem, audio, {
        onNpcDefeated: handleNpcKilled,
        onVehicleDestroyed: (v) => {
          const b = 250 * rewardMult();
          state.cash += b;
          grantXp(60);
          player.addShake(0.6);
          randomEvents.onVehicleDestroyed(v, eventCallbacks);
        },
        onCrime: (heat) => aiSystem.addHeat(heat),
        onPlayerHit: handlePlayerHit
      });

      aiSystem.update(dt, world, player, vehicleSystem, weaponSystem, {
        onPlayerHit: handlePlayerHit,
        onNpcDefeated: handleNpcKilled
      }, audio);

      const pPosNow = player.vehicle ? player.vehicle.pos : player.pos;
      aiSystem.updateCashDrops(dt, pPosNow, (amt) => {
        const scaled = amt * rewardMult();
        state.cash += scaled;
        grantXp(15);
        audio.playCash();
        hud.showToast(t('cashDropToast', { amt: scaled.toLocaleString('en-US') }));
      });
      storySystem.update(dt, player);
      bossSystem.update(dt, player);
      randomEvents.update(eventDt, world, player, aiSystem, vehicleSystem, fx, audio, eventCallbacks);
      vehicleSystem.updateExplosions(dt);
      fx.update(dt);
      world.updateCaseVisuals(dt, state.collectedCases);
      world.updateDestructibles(
        dt,
        player.vehicle ? player.vehicle.pos : null,
        player.vehicle ? player.vehicle.speed : 0,
        fx,
        audio,
        (amt) => {
          state.cash += amt;
          grantXp(10);
          hud.showCombo(t('smashToast', { amt }));
        },
        (amt) => {
          state.cash += amt;
          grantXp(15);
          hud.showCombo(t('hydrantToast', { amt }));
        }
      );

      world.updateWorldSystems(dt, player, fx, audio, {
        onSpeedCam: (kmh, amt) => {
          const scaled = amt * rewardMult();
          state.cash += scaled;
          grantXp(35);
          hud.showCombo(t('radarToast', { kmh, amt: scaled.toLocaleString('en-US') }));
        },
        onStuntRing: (amt) => {
          const scaled = amt * rewardMult();
          state.cash += scaled;
          grantXp(80);
          missionSystem.notifyStunt();
          hud.showCombo(t('ringToast', { amt: scaled.toLocaleString('en-US') }));
        },
        onRepair: () => {
          player.hp = player.maxHp;
          if (player.vehicle) player.vehicle.hp = player.vehicle.maxHp;
          aiSystem.heat = Math.max(0, aiSystem.heat - 95);
          aiSystem._syncStars();
          hud.showToast(t('repairToast'));
        }
      });

      const lightsOn = world.nightFactor > 0.38;
      for (const veh of vehicleSystem.vehicles) {
        if (veh.isDead || !veh.mesh.userData.headlightCones?.length) continue;
        const activeLights = lightsOn && (veh.driver === 'player' || veh.driver === 'traffic' || veh.driver === 'police');
        for (const cone of veh.mesh.userData.headlightCones) {
          cone.visible = activeLights;
        }
      }

      missionSystem.update(dt, player, aiSystem, vehicleSystem, state, {
        customWaypoint,
        onWaypointReached: () => {
          customWaypoint = null;
          audio.playCash();
          hud.showToast(t('wpReachedToast'));
        },
        onMissionWin: handleMissionWin,
        onMissionFail: () => hud.showToast(t('missionFailed')),
        onDistrictCaptured: (distId, bounty) => {
          state.cash += bounty;
          grantXp(200);
          hud.showToast(t('districtCaptured', { name: t(`dist_${distId}`), amt: bounty.toLocaleString('en-US') }));
        },
        onCaseCollected: (c, total) => {
          state.cash += c.cash;
          grantXp(c.xp);
          audio.playCash();
          hud.showToast(t('caseFoundToast', { n: total, amt: c.cash.toLocaleString('en-US') }));
          saveSoon();
        },
        onLiveEvent: () => hud.showToast(t('eventBanner'))
      });

      player.updateCamera(dt, world);
      world.updateAtmosphere(player.vehicle ? player.vehicle.pos : player.pos, camera.position, dt);

      saveTimer += dt;
      if (saveTimer >= 6) { saveTimer = 0; saveSoon(); }
    } else {
      audio.updateEngine(false, 0, false);
    }

    hudTick += uiDt;
    if (hudTick >= 0.08) {
      hudTick = 0;
      hud.updateTopHud(state, world, player, aiSystem, missionSystem, storySystem, randomEvents, audio, bossSystem);
      hud.renderMinimap(world, player, aiSystem, missionSystem, state, randomEvents, customWaypoint);
    }

    renderer.render(scene, camera);

    if (!firstFrameDone) {
      firstFrameDone = true;
      sdk.markReady();
      // Offline Empire Safe prompt when returning with owned properties
      const rate = missionSystem.getTotalIncomePerMin(state);
      const elapsedMin = state.lastSeenAt ? Math.min(720, Math.max(0, (Date.now() - state.lastSeenAt) / 60000)) : 0;
      const offlineAmt = Math.round(elapsedMin * rate * 0.5);
      if (offlineAmt >= 200) {
        hud.renderOfflineModal(offlineAmt, {
          onClaim: () => {
            state.cash += offlineAmt;
            audio.playCash();
            saveSoon();
            closeAllModals();
          },
          onClaimX2: async () => {
            const ok = await sdk.showRewardedVideo({ onPause: syncLifecycle, onResume: syncLifecycle, onDevAd: runDevAd });
            if (ok) {
              state.cash += offlineAmt * 2;
              audio.playCash();
              saveSoon();
              closeAllModals();
            }
          }
        });
        openModal('offline-modal');
      }
      syncLifecycle();
    }
  };

  requestAnimationFrame(frame);
}

bootstrap().catch((err) => console.error('[NeonVice] Boot error:', err));
