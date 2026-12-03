import {
  WORLD_HALF,
  DISTRICTS,
  VEHICLES_CATALOG,
  WEAPONS_CATALOG,
  PROPERTIES_CATALOG,
  SKINS_CATALOG,
  TUNING_PAINTS,
  TUNING_NEONS,
  TUNING_UPGRADE_CATS,
  IAP_CATALOG,
  DAILY_REWARDS,
  NEON_PASS_TIERS,
  LOOTBOX_CATALOG,
  STASH_CASES,
  getRankForXp
} from './catalog.js';
import { t, getLang } from './i18n.js';
import { STORY_NPCS } from './story-npcs.js';
import { DISTRICT_BOSSES } from './bosses.js';

const VEHICLE_CATEGORIES = ['all', 'city', 'sport', 'special', 'moto', 'heavy', 'water', 'air'];

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export class HudController {
  constructor() {
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    this.cashEl = document.getElementById('cash-value');
    this.passiveRateEl = document.getElementById('passive-rate');
    this.passiveBadgeEl = document.getElementById('passive-badge');
    this.rankTextEl = document.getElementById('rank-text');
    this.casesTextEl = document.getElementById('cases-text');
    this.wantedEl = document.getElementById('wanted-stars');
    this.districtEl = document.getElementById('district-name');
    this.adOffBadge = document.getElementById('ad-off-badge');
    this.dailyBtn = document.getElementById('btn-daily');
    this.dailyDot = document.getElementById('daily-dot');
    this.spinBtn = document.getElementById('btn-spin');
    this.spinDot = document.getElementById('spin-dot');
    this.hpFill = document.getElementById('hp-fill');
    this.speedPill = document.getElementById('speed-pill');
    this.missionStatus = document.getElementById('mission-status');
    this.weaponLabel = document.getElementById('weapon-label');
    this.langLabel = document.getElementById('lang-label');
    this.soundIcon = document.getElementById('sound-icon');
    this.onboardingBanner = document.getElementById('onboarding-banner');
    this.toastEl = document.getElementById('toast');
    this.appEl = document.getElementById('app');
    this.starterOfferBtn = document.getElementById('btn-starter-offer');
    this.offerTimerEl = document.getElementById('offer-timer');
    this.showcaseBtn = document.getElementById('btn-showcase-ad');
    this.comboBanner = document.getElementById('combo-banner');
    this.dayNightBtn = document.getElementById('btn-daynight');
    this.boostBtn = document.getElementById('btn-boost-x2');
    this.passBtn = document.getElementById('btn-pass');
    this.passDot = document.getElementById('pass-dot');
    this.rescueBtn = document.getElementById('btn-rescue-ad');
    this.talkBtn = document.getElementById('btn-talk-npc');
    this.eventPill = document.getElementById('event-pill');
    this.radioBtn = document.getElementById('btn-radio');
    this.bossBarWrap = document.getElementById('boss-bar-wrap');
    this.bossBarName = document.getElementById('boss-bar-name');
    this.bossBarFill = document.getElementById('boss-bar-fill');
    this.bigMapCanvas = document.getElementById('bigmap-canvas');
    this._toastTimer = 0;
    this._comboTimer = 0;
    this._driftStreak = 0;
    this.selectedGarageCat = 'all';
    this.garageTab = 'fleet';
  }

  showToast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.add('hidden'), 2700);
  }

  showCombo(msg) {
    if (!this.comboBanner) return;
    this.comboBanner.textContent = msg;
    this.comboBanner.classList.remove('hidden');
    clearTimeout(this._comboTimer);
    this._comboTimer = setTimeout(() => {
      this.comboBanner.classList.add('hidden');
      this._driftStreak = 0;
    }, 2400);
  }

  updateTopHud(state, world, player, aiSystem, missionSystem, storySystem = null, randomEvents = null, audio = null, bossSystem = null) {
    this.cashEl.textContent = `$${Math.floor(state.cash).toLocaleString('en-US')}`;
    const rate = missionSystem.getTotalIncomePerMin(state);
    this.passiveRateEl.textContent = t('passiveRate', { rate: rate.toLocaleString('en-US') });

    const pend = Math.floor(state.pendingPassive || 0);
    if (pend >= 50) {
      this.passiveBadgeEl.textContent = `+$${pend}`;
      this.passiveBadgeEl.classList.remove('hidden');
    } else {
      this.passiveBadgeEl.classList.add('hidden');
    }

    const rInfo = getRankForXp(state.xp || 0);
    this.rankTextEl.textContent = t('rankLabel', { r: rInfo.rank });
    this.casesTextEl.textContent = `${(state.collectedCases || []).length}/50`;

    const stars = aiSystem.wantedStars;
    this.wantedEl.textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);

    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    const dist = world.getDistrictAt(pPos.x, pPos.z);
    this.districtEl.textContent = t(`dist_${dist.id}`);

    this.adOffBadge.classList.toggle('hidden', !state.noAds);
    const today = getTodayKey();
    const canDaily = state.dailyLastClaimDate !== today;
    this.dailyBtn.classList.toggle('is-claimable', canDaily);
    this.dailyDot.classList.toggle('hidden', !canDaily);

    const canFreeSpin = Date.now() - (state.lastFreeSpinAt || 0) >= 900000;
    this.spinBtn.classList.toggle('is-claimable', canFreeSpin);
    this.spinDot.classList.toggle('hidden', !canFreeSpin);

    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    this.hpFill.style.width = `${hpPct}%`;

    if (player.vehicle) {
      const kmh = Math.round(Math.abs(player.vehicle.speed) * 3.2);
      const isAir = player.vehicle.spec.kind === 'heli' || player.vehicle.spec.kind === 'jet';
      this.speedPill.textContent = isAir ? `${kmh} km/h · ALT ${Math.round(player.vehicle.pos.y)}m` : `${kmh} km/h`;
    } else {
      this.speedPill.textContent = t(`veh_${state.equippedVehicle || 'drift'}`).slice(0, 14) + ' · 🚶';
    }

    this.missionStatus.textContent = missionSystem.activeMission
      ? missionSystem.getMissionHudText()
      : `${t('btnMission')} #${(state.missionIdx || 0) + 1}`;

    this.weaponLabel.textContent = t(`wp_${player.weaponId}`);
    this.langLabel.textContent = t('langCode');
    this.soundIcon.textContent = state.muted ? '🔇' : '🔊';
    this.onboardingBanner.classList.toggle('hidden', Boolean(state.onboardingDone));

    if (this.appEl) {
      this.appEl.classList.toggle('is-driving', Boolean(player.vehicle));
    }

    if (this.dayNightBtn) {
      this.dayNightBtn.textContent = world.nightMode === 'night' ? '🌙' : world.nightMode === 'day' ? '☀️' : '🌅';
    }

    if (this.starterOfferBtn) {
      const ladderKey = !state.starterBossOwned
        ? 'starterOfferChip'
        : !state.empirePackOwned
          ? 'offerEmpireChip'
          : !state.militaryPackOwned
            ? 'offerMilitaryChip'
            : null;
      this.starterOfferBtn.classList.toggle('hidden', !ladderKey);
      if (ladderKey) {
        const rem = Math.max(1, 900 - (Math.floor(state.totalPlaySec || 0) % 900));
        const mm = String(Math.floor(rem / 60)).padStart(2, '0');
        const ss = String(rem % 60).padStart(2, '0');
        this.starterOfferBtn.textContent = `${t(ladderKey)} ${mm}:${ss}`;
      }
    }

    if (this.boostBtn) {
      const remMs = Math.max(0, (state.boostX2Until || 0) - Date.now());
      this.boostBtn.classList.toggle('is-active', remMs > 0);
      if (remMs > 0) {
        const sec = Math.ceil(remMs / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        this.boostBtn.textContent = t('boostActive', { t: `${mm}:${ss}` });
      } else {
        this.boostBtn.textContent = '⚡ ×2 AD';
      }
    }

    if (this.passDot) {
      const freeDone = state.claimedPassFree || [];
      const vipDone = state.claimedPassVip || [];
      const hasClaimable = NEON_PASS_TIERS.some(
        (tr) => tr.rank <= rInfo.rank && (!freeDone.includes(tr.rank) || (state.neonPassOwned && !vipDone.includes(tr.rank)))
      );
      this.passDot.classList.toggle('hidden', !hasClaimable);
      this.passBtn?.classList.toggle('is-claimable', hasClaimable);
    }

    if (this.rescueBtn) {
      const needRescue = aiSystem.wantedStars >= 3 || player.hp < 45;
      this.rescueBtn.classList.toggle('hidden', !needRescue);
    }

    if (this.showcaseBtn) {
      const distShow = !player.vehicle && world.showcasePos
        ? Math.hypot(player.pos.x - world.showcasePos.x, player.pos.z - world.showcasePos.z)
        : 999;
      this.showcaseBtn.classList.toggle('hidden', distShow > 11);
    }

    if (this.talkBtn) {
      const npc = storySystem?.nearestNpc || null;
      this.talkBtn.classList.toggle('hidden', !npc);
      if (npc) {
        this.talkBtn.textContent = t('talkPrompt', { name: t(`npc_${npc.id}_name`) });
      }
    }

    if (this.eventPill) {
      const ev = randomEvents?.getActiveEventInfo?.() || null;
      this.eventPill.classList.toggle('hidden', !ev);
      if (ev) {
        this.eventPill.textContent = `${t(ev.labelKey)} • ${ev.timeLeft}s`;
      }
    }

    if (this.radioBtn && audio) {
      this.radioBtn.classList.toggle('is-radio-on', audio.radioStation > 0);
    }

    if (this.bossBarWrap) {
      const ab = bossSystem?.activeBoss || null;
      this.bossBarWrap.classList.toggle('hidden', !ab);
      if (ab) {
        this.bossBarName.textContent = `💀 ${t(ab.def.id)} (${Math.max(0, Math.round(ab.npc.hp))}/${ab.def.hp})`;
        this.bossBarFill.style.width = `${Math.max(0, Math.min(100, (ab.npc.hp / ab.def.hp) * 100))}%`;
      }
    }
  }

  renderMinimap(world, player, aiSystem, missionSystem, state, randomEvents = null, customWaypoint = null) {
    const ctx = this.minimapCtx;
    if (!world.minimapBg) return;
    ctx.clearRect(0, 0, 240, 240);
    ctx.drawImage(world.minimapBg, 0, 0, 240, 240);

    const toPx = (v) => ((v + WORLD_HALF) / (WORLD_HALF * 2)) * 240;

    // 9 Properties
    for (const p of PROPERTIES_CATALOG) {
      ctx.fillStyle = state.ownedProperties.includes(p.id) ? '#4ade80' : '#facc15';
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nearby uncollected stash cases
    ctx.fillStyle = '#38bdf8';
    for (const c of STASH_CASES) {
      if ((state.collectedCases || []).includes(c.id)) continue;
      ctx.fillRect(toPx(c.x) - 1.5, toPx(c.z) - 1.5, 3, 3);
    }

    // Active objective
    const obj = missionSystem.getObjectivePoint();
    if (obj) {
      ctx.strokeStyle = '#00ffaa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(toPx(obj.x), toPx(obj.z), 7 + Math.sin(performance.now() * 0.008) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Live pedestrian & traffic dots
    ctx.fillStyle = 'rgba(134, 239, 172, 0.65)';
    for (const ped of aiSystem.pedestrians) {
      ctx.fillRect(toPx(ped.pos.x) - 1, toPx(ped.pos.z) - 1, 2, 2);
    }
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    for (const tv of aiSystem.trafficVehicles) {
      if (tv.isDead) continue;
      ctx.fillRect(toPx(tv.pos.x) - 1.5, toPx(tv.pos.z) - 1.5, 3, 3);
    }

    // 5 Story NPC markers (T, L, R, V, K)
    ctx.font = 'bold 8px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const sn of STORY_NPCS) {
      const nx = toPx(sn.x);
      const nz = toPx(sn.z);
      ctx.fillStyle = sn.badgeCss;
      ctx.beginPath();
      ctx.arc(nx, nz, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0620';
      ctx.fillText(sn.letter, nx, nz + 0.5);
    }

    // Active Random Event radar ring
    const ev = randomEvents?.getActiveEventInfo?.();
    if (ev) {
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(toPx(ev.x), toPx(ev.z), 8 + Math.sin(performance.now() * 0.01) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Living District Bosses (red skull dots)
    for (const db of DISTRICT_BOSSES) {
      if ((state.defeatedBosses || []).includes(db.id)) continue;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(toPx(db.x), toPx(db.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Custom GPS Waypoint
    if (customWaypoint) {
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(toPx(customWaypoint.x), toPx(customWaypoint.z), 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Police blips
    ctx.fillStyle = performance.now() % 400 < 200 ? '#ff2a85' : '#00f0ff';
    for (const pv of aiSystem.policeVehicles) {
      if (pv.isDead) continue;
      ctx.beginPath();
      ctx.arc(toPx(pv.pos.x), toPx(pv.pos.z), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    const pyaw = player.vehicle ? player.vehicle.yaw : player.yaw;
    ctx.save();
    ctx.translate(toPx(pPos.x), toPx(pPos.z));
    ctx.rotate(-pyaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  renderGarageAndTuning(state, activeVehicleId, callbacks) {
    const fleetBtn = document.getElementById('tab-fleet');
    const tuneBtn = document.getElementById('tab-tuning');
    const fleetPane = document.getElementById('fleet-pane');
    const tunePane = document.getElementById('tuning-pane');

    fleetBtn.classList.toggle('is-active', this.garageTab === 'fleet');
    tuneBtn.classList.toggle('is-active', this.garageTab === 'tuning');
    fleetPane.classList.toggle('hidden', this.garageTab !== 'fleet');
    tunePane.classList.toggle('hidden', this.garageTab !== 'tuning');

    fleetBtn.onclick = () => { this.garageTab = 'fleet'; this.renderGarageAndTuning(state, activeVehicleId, callbacks); };
    tuneBtn.onclick = () => { this.garageTab = 'tuning'; this.renderGarageAndTuning(state, activeVehicleId, callbacks); };

    if (this.garageTab === 'fleet') {
      const catsEl = document.getElementById('garage-cats');
      const gridEl = document.getElementById('garage-grid');
      catsEl.innerHTML = '';
      for (const cat of VEHICLE_CATEGORIES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cat-tab${this.selectedGarageCat === cat ? ' is-active' : ''}`;
        btn.textContent = t(`cat_${cat}`);
        btn.onclick = () => {
          this.selectedGarageCat = cat;
          this.renderGarageAndTuning(state, activeVehicleId, callbacks);
        };
        catsEl.appendChild(btn);
      }
      gridEl.innerHTML = '';
      const list = this.selectedGarageCat === 'all'
        ? VEHICLES_CATALOG
        : VEHICLES_CATALOG.filter((v) => v.cat === this.selectedGarageCat);
      for (const v of list) {
        const owned = state.ownedVehicles.includes(v.id) || (v.vip && state.vipGarage);
        const card = document.createElement('div');
        card.className = `item-card${owned ? ' is-owned' : ''}`;
        card.innerHTML = `
          <div>
            <div class="item-title">${t(`veh_${v.id}`)} ${v.vip ? '⭐' : ''}</div>
            <div class="item-meta">⚡ ${Math.round(v.maxSpeed * 3.2)} km/h · 🛡️ ${v.hp} HP · ${t(`cat_${v.cat}`)}</div>
          </div>
        `;
        const btns = document.createElement('div');
        btns.className = 'item-btns';
        if (owned) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'action-sm action-cyan';
          b.textContent = t('summonBtn');
          b.onclick = () => callbacks.onSummon(v);
          btns.appendChild(b);
        } else {
          const buy = document.createElement('button');
          buy.type = 'button';
          buy.className = 'action-sm action-cyan';
          buy.textContent = t('buyBtn', { price: v.price.toLocaleString('en-US') });
          buy.onclick = () => callbacks.onBuy(v);
          const ad = document.createElement('button');
          ad.type = 'button';
          ad.className = 'action-sm action-gold';
          ad.textContent = t('testAdBtn');
          ad.onclick = () => callbacks.onTestAd(v);
          btns.append(buy, ad);
        }
        card.appendChild(btns);
        gridEl.appendChild(card);
      }
    } else {
      const targetId = activeVehicleId || state.equippedVehicle || 'drift';
      const tun = (state.vehicleTuning && state.vehicleTuning[targetId]) || { engine: 1, nitro: 1, handling: 1, armor: 1 };
      document.getElementById('tuning-vehicle-title').textContent = t(`veh_${targetId}`);
      const content = document.getElementById('tuning-content');
      content.innerHTML = '';

      // 1. Body Paint (12)
      const paintBox = document.createElement('div');
      paintBox.className = 'tune-box';
      paintBox.innerHTML = `<div class="tune-title"><span>${t('tunePaint')}</span><span>$450–1,500</span></div>`;
      const pRow = document.createElement('div');
      pRow.className = 'swatch-row';
      for (const p of TUNING_PAINTS) {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = `swatch-btn${tun.paintHex === p.hex ? ' is-active' : ''}`;
        sw.style.background = p.css;
        sw.title = `$${p.price}`;
        sw.onclick = () => callbacks.onSetPaint(targetId, p);
        pRow.appendChild(sw);
      }
      paintBox.appendChild(pRow);
      content.appendChild(paintBox);

      // 2. Neon Underglow (8)
      const neonBox = document.createElement('div');
      neonBox.className = 'tune-box';
      neonBox.innerHTML = `<div class="tune-title"><span>${t('tuneNeon')}</span><span>$500–800</span></div>`;
      const nRow = document.createElement('div');
      nRow.className = 'swatch-row';
      for (const n of TUNING_NEONS) {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = `swatch-btn${tun.neonHex === n.hex ? ' is-active' : ''}`;
        sw.style.background = n.css;
        sw.title = `$${n.price}`;
        sw.onclick = () => callbacks.onSetNeon(targetId, n);
        nRow.appendChild(sw);
      }
      neonBox.appendChild(nRow);
      content.appendChild(neonBox);

      // 3-6. Engine, Nitro, Handling+Spoiler, Armor+Bullbar (Lv 1..5)
      for (const cat of TUNING_UPGRADE_CATS) {
        const lv = tun[cat] || 1;
        const cost = lv * 1200;
        const box = document.createElement('div');
        box.className = 'tune-box';
        box.innerHTML = `<div class="tune-title"><span>${t(`tune_${cat}`)}</span><span>Lv.${lv}/5</span></div>`;
        const row = document.createElement('div');
        row.className = 'item-btns';
        if (lv >= 5) {
          const maxB = document.createElement('button');
          maxB.className = 'action-sm action-cyan';
          maxB.disabled = true;
          maxB.textContent = t('maxLevel');
          row.appendChild(maxB);
        } else {
          const b1 = document.createElement('button');
          b1.type = 'button';
          b1.className = 'action-sm action-cyan';
          b1.textContent = t('upgradeBtn', { price: cost.toLocaleString('en-US') });
          b1.onclick = () => callbacks.onUpgradeStat(targetId, cat, cost, false);
          const b2 = document.createElement('button');
          b2.type = 'button';
          b2.className = 'action-sm action-gold';
          b2.textContent = t('upgradeAdBtn');
          b2.onclick = () => callbacks.onUpgradeStat(targetId, cat, 0, true);
          row.append(b1, b2);
        }
        box.appendChild(row);
        content.appendChild(box);
      }
    }
  }

  renderSkins(state, { onBuyOrEquip, onAdUnlock }) {
    const grid = document.getElementById('skins-grid');
    grid.innerHTML = '';
    for (const s of SKINS_CATALOG) {
      const owned = state.ownedSkins.includes(s.id);
      const equipped = state.activeSkin === s.id;
      const card = document.createElement('div');
      card.className = `item-card${owned ? ' is-owned' : ''}`;
      card.innerHTML = `
        <div>
          <div class="item-title">${s.icon} ${t(`skin_${s.id}`)}</div>
          <div class="item-meta" style="display:flex;gap:6px;margin-top:4px">
            <span style="width:14px;height:14px;border-radius:4px;background:#${s.shirt.toString(16).padStart(6,'0')};display:inline-block"></span>
            <span style="width:14px;height:14px;border-radius:4px;background:#${s.pants.toString(16).padStart(6,'0')};display:inline-block"></span>
          </div>
        </div>
      `;
      const btns = document.createElement('div');
      btns.className = 'item-btns';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `action-sm ${equipped ? 'action-gold' : 'action-cyan'}`;
      b.textContent = equipped ? t('equipped') : owned ? t('owned') : t('buyBtn', { price: s.price.toLocaleString('en-US') });
      b.onclick = () => onBuyOrEquip(s);
      btns.appendChild(b);

      if (!owned && s.adUnlock) {
        const ad = document.createElement('button');
        ad.type = 'button';
        ad.className = 'action-sm action-pink';
        ad.textContent = '▶ AD';
        ad.onclick = () => onAdUnlock(s);
        btns.appendChild(ad);
      }
      card.appendChild(btns);
      grid.appendChild(card);
    }
  }

  renderSpinModal(state, { onFreeSpin, onAdSpin }) {
    const remMs = Math.max(0, 900000 - (Date.now() - (state.lastFreeSpinAt || 0)));
    const freeBtn = document.getElementById('btn-spin-free');
    const adBtn = document.getElementById('btn-spin-ad');
    freeBtn.disabled = remMs > 0;
    freeBtn.textContent = remMs > 0 ? t('spinWait', { m: Math.ceil(remMs / 60000) }) : t('spinFreeBtn');
    freeBtn.onclick = onFreeSpin;
    adBtn.onclick = onAdSpin;
  }

  renderEmpire(state, missionSystem, { onBuy, onTeleport, onCollect, onCollectX2 }) {
    document.getElementById('vault-rate').textContent = t('passiveRate', {
      rate: missionSystem.getTotalIncomePerMin(state).toLocaleString('en-US')
    });
    const pend = Math.floor(state.pendingPassive || 0);
    document.getElementById('vault-pending').textContent = `$${pend.toLocaleString('en-US')}`;

    const btnCol = document.getElementById('btn-collect-vault');
    const btnColX2 = document.getElementById('btn-collect-vault-x2');
    btnCol.textContent = t('collectIncome', { amt: pend.toLocaleString('en-US') });
    btnColX2.textContent = t('collectIncomeX2', { amt: (pend * 2).toLocaleString('en-US') });
    btnCol.onclick = onCollect;
    btnColX2.onclick = onCollectX2;

    const grid = document.getElementById('empire-grid');
    grid.innerHTML = '';
    for (const p of PROPERTIES_CATALOG) {
      const owned = state.ownedProperties.includes(p.id);
      const card = document.createElement('div');
      card.className = `item-card${owned ? ' is-owned' : ''}`;
      card.innerHTML = `
        <div>
          <div class="item-title">${p.icon} ${t(`prop_${p.id}`)}</div>
          <div class="item-meta">${t(`dist_${p.district}`)} · +$${p.incomePerMin}/min</div>
        </div>
      `;
      const btns = document.createElement('div');
      btns.className = 'item-btns';
      if (owned) {
        const tp = document.createElement('button');
        tp.type = 'button';
        tp.className = 'action-sm action-cyan';
        tp.textContent = t('fastTravelBtn');
        tp.onclick = () => onTeleport(p);
        btns.appendChild(tp);
      } else {
        const buy = document.createElement('button');
        buy.type = 'button';
        buy.className = 'action-sm action-gold';
        buy.textContent = t('buyBtn', { price: p.price.toLocaleString('en-US') });
        buy.onclick = () => onBuy(p);
        btns.appendChild(buy);
      }
      card.appendChild(btns);
      grid.appendChild(card);
    }
  }

  renderWeapons(state, player, { onBuyOrEquip, onAdAmmo }) {
    const grid = document.getElementById('weapons-grid');
    grid.innerHTML = '';
    for (const w of WEAPONS_CATALOG) {
      const owned = state.allWeapons || state.ownedWeapons.includes(w.id);
      const equipped = player.weaponId === w.id;
      const ammoTxt = Number.isFinite(w.ammo) ? `${state.ammo[w.id] ?? 0}` : '∞';
      const card = document.createElement('div');
      card.className = `item-card${owned ? ' is-owned' : ''}`;
      card.innerHTML = `
        <div>
          <div class="item-title">${w.icon} ${t(`wp_${w.id}`)}</div>
          <div class="item-meta">DMG ${w.dmg} · Ammo ${ammoTxt}</div>
        </div>
      `;
      const btns = document.createElement('div');
      btns.className = 'item-btns';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `action-sm ${equipped ? 'action-gold' : 'action-cyan'}`;
      b.textContent = equipped ? t('equipped') : owned ? t('owned') : t('buyBtn', { price: w.price.toLocaleString('en-US') });
      b.onclick = () => onBuyOrEquip(w);
      btns.appendChild(b);
      if (owned && Number.isFinite(w.ammo)) {
        const adB = document.createElement('button');
        adB.type = 'button';
        adB.className = 'action-sm action-pink';
        adB.textContent = `▶ AD +${w.ammo}`;
        adB.onclick = () => onAdAmmo(w);
        btns.appendChild(adB);
      }
      card.appendChild(btns);
      grid.appendChild(card);
    }
  }

  renderShop(state, catalog, { onPurchase, onQuickAdCash, onOpenCrate }) {
    document.getElementById('btn-quick-ad-cash').onclick = onQuickAdCash;

    const lbGrid = document.getElementById('lootbox-grid');
    if (lbGrid) {
      lbGrid.innerHTML = '';
      for (const box of LOOTBOX_CATALOG) {
        const card = document.createElement('div');
        card.className = `item-card${box.id === 'legendary' ? ' is-hot' : ''}`;
        card.innerHTML = `
          <div>
            <div class="item-title">${box.icon} ${t(`case_${box.id}_title`)}</div>
            <div class="item-meta">${t(`case_${box.id}_desc`)}</div>
          </div>
        `;
        const btns = document.createElement('div');
        btns.className = 'item-btns';
        if (box.cashPrice > 0) {
          const cb = document.createElement('button');
          cb.type = 'button';
          cb.className = 'action-sm action-cyan';
          cb.textContent = t('caseOpenCash', { price: box.cashPrice.toLocaleString('en-US') });
          cb.onclick = () => onOpenCrate?.(box, 'cash');
          btns.appendChild(cb);
        }
        if (box.adUnlock) {
          const ab = document.createElement('button');
          ab.type = 'button';
          ab.className = 'action-sm action-pink';
          ab.textContent = t('caseOpenAd');
          ab.onclick = () => onOpenCrate?.(box, 'ad');
          btns.appendChild(ab);
        }
        if (box.yanSku && catalog[box.yanSku]) {
          const yb = document.createElement('button');
          yb.type = 'button';
          yb.className = 'action-sm action-gold';
          yb.textContent = t('buyYanBtn', { price: catalog[box.yanSku].priceValue });
          yb.onclick = () => onPurchase(catalog[box.yanSku]);
          btns.appendChild(yb);
        }
        card.appendChild(btns);
        lbGrid.appendChild(card);
      }
    }

    const grid = document.getElementById('shop-grid');
    grid.innerHTML = '';
    for (const item of Object.values(catalog)) {
      const isPermOwned =
        (item.id === 'starter_boss' && state.starterBossOwned) ||
        (item.id === 'empire_pack' && state.empirePackOwned) ||
        (item.id === 'military_pack' && state.militaryPackOwned) ||
        (item.id === 'neon_pass' && state.neonPassOwned) ||
        (item.id === 'no_ads' && state.noAds) ||
        (item.id === 'vip_garage' && state.vipGarage) ||
        (item.id === 'all_weapons' && state.allWeapons);

      const card = document.createElement('div');
      card.className = `item-card${isPermOwned ? ' is-owned' : item.id === 'starter_boss' || item.id === 'neon_pass' ? ' is-hot' : ''}`;
      card.innerHTML = `
        <div>
          <div class="item-title">${t(`iap_${item.id}_title`)}</div>
          <div class="item-meta">${t(`iap_${item.id}_desc`)}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `action-sm ${isPermOwned ? 'action-cyan' : 'action-gold'}`;
      btn.disabled = isPermOwned;
      btn.textContent = isPermOwned ? t('owned') : t('buyYanBtn', { price: item.priceValue });
      btn.onclick = () => onPurchase(item);
      card.appendChild(btn);
      grid.appendChild(card);
    }
  }

  renderPassModal(state, { onClaim, onBuyVip }) {
    const curRank = getRankForXp(state.xp || 0).rank;
    const vipBtn = document.getElementById('btn-buy-pass-vip');
    vipBtn.disabled = Boolean(state.neonPassOwned);
    vipBtn.textContent = state.neonPassOwned ? t('owned') : t('passVipBtn');
    vipBtn.onclick = onBuyVip;

    const freeDone = state.claimedPassFree || [];
    const vipDone = state.claimedPassVip || [];
    const list = document.getElementById('pass-list');
    list.innerHTML = '';

    for (const tier of NEON_PASS_TIERS) {
      const unlocked = tier.rank <= curRank;
      const row = document.createElement('div');
      row.className = `pass-row${unlocked ? ' is-unlocked' : ''}`;

      const rEl = document.createElement('div');
      rEl.className = 'pass-rank';
      rEl.textContent = `#${tier.rank}`;
      row.appendChild(rEl);

      const makeCell = (reward, isVip) => {
        const cell = document.createElement('div');
        cell.className = `pass-cell${isVip ? ' is-vip' : ''}`;
        const lbl = document.createElement('span');
        lbl.textContent = `${isVip ? '👑 ' : ''}${reward.label}`;
        cell.appendChild(lbl);

        const claimed = isVip ? vipDone.includes(tier.rank) : freeDone.includes(tier.rank);
        const canClaim = unlocked && !claimed && (!isVip || state.neonPassOwned);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `action-sm ${claimed ? 'action-cyan' : canClaim ? 'action-gold' : 'action-pink'}`;
        btn.disabled = claimed || !canClaim;
        btn.textContent = claimed ? t('passClaimed') : canClaim ? t('passClaimBtn') : (isVip && !state.neonPassOwned ? 'VIP' : t('passLocked', { r: tier.rank }));
        btn.onclick = () => onClaim(tier, isVip);
        cell.appendChild(btn);
        return cell;
      };

      row.appendChild(makeCell(tier.free, false));
      row.appendChild(makeCell(tier.vip, true));
      list.appendChild(row);
    }
  }

  renderOfflineModal(amount, { onClaim, onClaimX2 }) {
    document.getElementById('offline-amt').textContent = `$${amount.toLocaleString('en-US')}`;
    const b1 = document.getElementById('btn-offline-claim');
    const b2 = document.getElementById('btn-offline-x2');
    b1.textContent = t('offlineClaimBtn', { amt: amount.toLocaleString('en-US') });
    b2.textContent = t('offlineClaimX2Btn', { amt: (amount * 2).toLocaleString('en-US') });
    b1.onclick = onClaim;
    b2.onclick = onClaimX2;
  }

  renderShortageModal(info, { onAdCash, onBuyCashPack, onTestVehicle }) {
    document.getElementById('shortage-title').textContent = t('shortageTitle', { need: info.need.toLocaleString('en-US') });
    document.getElementById('shortage-sub').textContent = t('shortageSub', { item: info.itemName });
    document.getElementById('btn-short-ad-cash').onclick = onAdCash;
    document.getElementById('btn-short-buy-yan').onclick = onBuyCashPack;
    const tb = document.getElementById('btn-short-test-ad');
    tb.classList.toggle('hidden', !info.vehicleSpec);
    tb.onclick = () => onTestVehicle?.(info.vehicleSpec);
  }

  renderDaily(state, { onClaim, onClaimX2 }) {
    const today = getTodayKey();
    const canClaim = state.dailyLastClaimDate !== today;
    const streak = state.dailyStreak || 0;
    const grid = document.getElementById('daily-grid');
    grid.innerHTML = '';
    DAILY_REWARDS.forEach((d, idx) => {
      const card = document.createElement('div');
      const claimedBefore = idx < streak || (!canClaim && idx === streak);
      card.className = `day-card${canClaim && idx === streak ? ' is-today' : claimedBefore ? ' is-claimed' : ''}`;
      const extra = d.weapon ? ` + ${t(`wp_${d.weapon}`)}` : '';
      card.innerHTML = `
        <div><strong>${t('dayLabel', { n: d.day })}</strong></div>
        <div style="font-size:20px;margin:4px 0">${d.icon}</div>
        <div>+$${d.cash.toLocaleString('en-US')}${extra}</div>
      `;
      grid.appendChild(card);
    });
    const b1 = document.getElementById('btn-daily-claim');
    const b2 = document.getElementById('btn-daily-x2');
    b1.disabled = !canClaim;
    b2.disabled = !canClaim;
    b1.onclick = onClaim;
    b2.onclick = onClaimX2;
  }

  renderDialogueModal(info, { onAccept, onClose }) {
    if (!info) return;
    const { npc, chapterNum, totalChapters, quest } = info;
    const avatar = document.getElementById('dlg-avatar');
    avatar.textContent = npc.letter;
    avatar.style.background = npc.badgeCss;
    document.getElementById('dlg-name').textContent = t(`npc_${npc.id}_name`);
    document.getElementById('dlg-role').textContent = t(`npc_${npc.id}_role`);
    document.getElementById('dlg-chapter').textContent = `${chapterNum}/${totalChapters}`;
    document.getElementById('dlg-text').textContent = t(`npc_${npc.id}_dlg_${chapterNum}`);
    document.getElementById('dlg-reward').textContent = `💵 +$${quest.reward.toLocaleString('en-US')} • ⭐ +${quest.xp || 140} XP`;
    document.getElementById('btn-dialogue-accept').onclick = () => onAccept(quest);
    document.getElementById('btn-dialogue-close').onclick = onClose;
  }

  renderBigMap(world, player, missionSystem, state, randomEvents = null, customWaypoint = null) {
    if (!this.bigMapCanvas || !world.minimapBg) return;
    const S = 440;
    const ctx = this.bigMapCanvas.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(world.minimapBg, 0, 0, S, S);

    const toPx = (v) => ((v + WORLD_HALF) / (WORLD_HALF * 2)) * S;

    // District labels
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const d of DISTRICTS) {
      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.fillText(t(`dist_${d.id}`).toUpperCase(), toPx(d.center.x), toPx(d.center.z) - 10);
    }

    // Properties
    for (const p of PROPERTIES_CATALOG) {
      ctx.fillStyle = (state.ownedProperties || []).includes(p.id) ? '#4ade80' : '#facc15';
      ctx.beginPath();
      ctx.arc(toPx(p.x), toPx(p.z), 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Story NPCs
    ctx.font = 'bold 10px Arial, sans-serif';
    for (const sn of STORY_NPCS) {
      const nx = toPx(sn.x);
      const nz = toPx(sn.z);
      ctx.fillStyle = sn.badgeCss;
      ctx.beginPath();
      ctx.arc(nx, nz, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0620';
      ctx.fillText(sn.letter, nx, nz + 0.5);
    }

    // Living District Bosses
    ctx.font = '12px Arial, sans-serif';
    for (const db of DISTRICT_BOSSES) {
      if ((state.defeatedBosses || []).includes(db.id)) continue;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(toPx(db.x), toPx(db.z), 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText('☠', toPx(db.x), toPx(db.z) + 1);
    }

    // Active Mission & Random Event
    const obj = missionSystem.getObjectivePoint();
    if (obj) {
      ctx.strokeStyle = '#00ffaa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(toPx(obj.x), toPx(obj.z), 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    const ev = randomEvents?.getActiveEventInfo?.();
    if (ev) {
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(toPx(ev.x), toPx(ev.z), 13, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Custom Waypoint
    if (customWaypoint) {
      const wx = toPx(customWaypoint.x);
      const wz = toPx(customWaypoint.z);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, wz, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(wx, wz, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    const pPos = player.vehicle ? player.vehicle.pos : player.pos;
    const pyaw = player.vehicle ? player.vehicle.yaw : player.yaw;
    ctx.save();
    ctx.translate(toPx(pPos.x), toPx(pPos.z));
    ctx.rotate(-pyaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
