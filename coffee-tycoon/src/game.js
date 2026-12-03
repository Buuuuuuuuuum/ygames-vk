import {
  STATIONS,
  CITY_THEMES,
  DAILY_REWARDS,
  createInitialStations,
  mergeSavedStations,
  getPrestigeThreshold,
  getBulkUpgradeCost,
  getStationCycleIncome,
  getEffectiveCycleSec,
  getMilestoneProgress,
  getCrossedMilestones,
  getGlobalMultiplier,
  getTotalIncomePerSec,
  getTodayDateKey,
  getCalendarDayDiff,
  getDailyRewardCash,
  formatMoney,
  formatClock
} from './stations.js';
import { t } from './i18n.js';

const VIP_SPAWN_INTERVAL_SEC = 35;
const VIP_LIFETIME_SEC = 20;

export class CoffeeGame {
  constructor({ canvas, sound, onSave, onScore, onToast, onVipChange, onMilestone, onStationUnlock }) {
    this.canvas = canvas;
    this.sound = sound;
    this.onSave = onSave;
    this.onScore = onScore;
    this.onToast = onToast;
    this.onVipChange = onVipChange;
    this.onMilestone = onMilestone;
    this.onStationUnlock = onStationUnlock;

    this.cash = 0;
    this.cityEarnings = 0;
    this.lifetimeEarnings = 0;
    this.cityIndex = 0;
    this.stations = createInitialStations();
    this.x2ProfitUntil = 0;
    this.noAds = false;
    this.x2Forever = false;

    this.dailyLastClaimDate = '';
    this.dailyStreak = 0;
    this.reviewPrompted = false;
    this.shortcutPrompted = false;
    this.onboardingDone = false;
    this.totalPlaySec = 0;

    this.buyAmount = 1;
    this.paused = false;

    this.vipOffer = null;
    this._vipTimer = VIP_SPAWN_INTERVAL_SEC;

    this._saveTimer = 0;
    this._scoreTimer = 0;
    this._lastFrameAt = performance.now();
    this._rafId = null;

    this.stationNodes = [];
    this.onboardingBanner = null;
    this.onboardingBannerText = null;
    this._buildStationCards();
  }

  hydrate(saved) {
    this.cash = Math.max(0, Number(saved.cash) || 0);
    this.cityEarnings = Math.max(0, Number(saved.cityEarnings) || 0);
    this.lifetimeEarnings = Math.max(0, Number(saved.lifetimeEarnings) || 0);
    this.cityIndex = Math.max(0, Math.floor(Number(saved.cityIndex) || 0));
    this.stations = mergeSavedStations(saved.stations);
    this.x2ProfitUntil = Math.max(0, Number(saved.x2ProfitUntil) || 0);
    this.noAds = Boolean(saved.noAds);
    this.x2Forever = Boolean(saved.x2Forever);
    this.dailyLastClaimDate = String(saved.dailyLastClaimDate || '');
    this.dailyStreak = Math.max(0, Math.min(6, Math.floor(Number(saved.dailyStreak) || 0)));
    this.reviewPrompted = Boolean(saved.reviewPrompted);
    this.shortcutPrompted = Boolean(saved.shortcutPrompted);
    this.onboardingDone = Boolean(saved.onboardingDone) || this.lifetimeEarnings > 0;
    this.totalPlaySec = Math.max(0, Number(saved.totalPlaySec) || 0);
    this.renderUI();
  }

  exportState() {
    return {
      cash: Math.floor(this.cash),
      cityEarnings: Math.floor(this.cityEarnings),
      lifetimeEarnings: Math.floor(this.lifetimeEarnings),
      cityIndex: this.cityIndex,
      stations: this.stations.map((s) => ({ ...s })),
      x2ProfitUntil: this.x2ProfitUntil,
      noAds: this.noAds,
      x2Forever: this.x2Forever,
      dailyLastClaimDate: this.dailyLastClaimDate,
      dailyStreak: this.dailyStreak,
      reviewPrompted: this.reviewPrompted,
      shortcutPrompted: this.shortcutPrompted,
      onboardingDone: this.onboardingDone,
      totalPlaySec: Math.floor(this.totalPlaySec),
      lastSavedAt: Date.now()
    };
  }

  start() {
    if (this._rafId) return;
    this._lastFrameAt = performance.now();
    const loop = (now) => {
      const rawDt = (now - this._lastFrameAt) / 1000;
      this._lastFrameAt = now;
      const dt = Math.min(0.25, Math.max(0, rawDt));

      if (!this.paused) {
        this._update(dt, now);
      }

      this.canvas.update(dt, this.stations);
      this.canvas.render(now, {
        stations: this.stations,
        cityIndex: this.cityIndex,
        x2ProfitActive: this.isX2ProfitActive(now)
      });

      this.renderUI(now);
      this._rafId = requestAnimationFrame(loop);
    };
    this._rafId = requestAnimationFrame(loop);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
  }

  completeOnboarding() {
    if (this.onboardingDone) return;
    this.onboardingDone = true;
    this.onSave?.();
  }

  isX2ProfitActive(now = Date.now()) {
    return this.x2ProfitUntil > now;
  }

  getGlobalMult(now = Date.now()) {
    return getGlobalMultiplier({
      cityIndex: this.cityIndex,
      x2Forever: this.x2Forever,
      x2ProfitActive: this.isX2ProfitActive(now)
    });
  }

  getActivePerSec(managedOnly = false, now = Date.now()) {
    return getTotalIncomePerSec(this.stations, {
      cityIndex: this.cityIndex,
      x2Forever: this.x2Forever,
      x2ProfitActive: this.isX2ProfitActive(now),
      managedOnly
    });
  }

  getRushRewardAmount() {
    const rate = this.getActivePerSec(false);
    return Math.max(300, Math.floor(rate * 900));
  }

  getVipRewardAmount() {
    const rate = Math.max(15, this.getActivePerSec(false));
    return Math.max(250, Math.floor(rate * 180));
  }

  getCashPackAmount() {
    const rate = this.getActivePerSec(false);
    return Math.max(5000, Math.floor(rate * 1800) + 5000);
  }

  isDailyClaimable(todayKey = getTodayDateKey()) {
    return this.dailyLastClaimDate !== todayKey;
  }

  getEffectiveDailyIndex(todayKey = getTodayDateKey()) {
    if (!this.dailyLastClaimDate) return 0;
    const diff = getCalendarDayDiff(this.dailyLastClaimDate, todayKey);
    if (diff === 0) {
      return (this.dailyStreak + 6) % 7;
    }
    if (diff === 1) {
      return Math.max(0, Math.min(6, this.dailyStreak));
    }
    return 0;
  }

  claimDailyReward(multiplier = 1) {
    const todayKey = getTodayDateKey();
    if (!this.isDailyClaimable(todayKey)) return 0;

    const dayIdx = this.getEffectiveDailyIndex(todayKey);
    const def = DAILY_REWARDS[dayIdx];
    const baseCash = getDailyRewardCash(dayIdx, this.getActivePerSec(false));
    const amount = Math.floor(baseCash * Math.max(1, multiplier));

    this.addEarnings(amount);
    if (def.x2Minutes > 0) {
      const now = Date.now();
      const baseTime = Math.max(now, this.x2ProfitUntil);
      this.x2ProfitUntil = baseTime + def.x2Minutes * Math.max(1, multiplier) * 60 * 1000;
    }

    this.dailyLastClaimDate = todayKey;
    this.dailyStreak = (dayIdx + 1) % 7;

    this.sound.playPurchase();
    this.canvas.spawnPopup(`🎁 +${formatMoney(amount)}`, 0.5, '#fde047');
    this.onToast?.(t('toastDaily', { day: dayIdx + 1, amount: formatMoney(amount) }));
    this.onSave?.();
    this.onScore?.(this.lifetimeEarnings);
    this.renderUI();
    return amount;
  }

  addEarnings(amount) {
    const val = Math.max(0, Math.floor(amount));
    if (val <= 0) return;
    this.cash += val;
    this.cityEarnings += val;
    this.lifetimeEarnings += val;
  }

  setBuyAmount(amount) {
    this.buyAmount = amount === 10 ? 10 : 1;
    const b1 = document.getElementById('btn-buy-x1');
    const b10 = document.getElementById('btn-buy-x10');
    b1?.classList.toggle('active', this.buyAmount === 1);
    b10?.classList.toggle('active', this.buyAmount === 10);
    this.renderUI();
  }

  _update(dt) {
    const nowWall = Date.now();
    const mult = this.getGlobalMult(nowWall);
    this.totalPlaySec += dt;

    for (let i = 0; i < STATIONS.length; i++) {
      const def = STATIONS[i];
      const st = this.stations[i];
      if (!st || st.level <= 0) continue;

      const cycleSec = getEffectiveCycleSec(def, st.level);

      if (st.managerHired) {
        st.brewing = true;
        st.ready = false;
        st.progress += dt / cycleSec;
        if (st.progress >= 1) {
          const cycles = Math.floor(st.progress);
          st.progress -= cycles;
          const earned = getStationCycleIncome(def, st.level, mult) * cycles;
          this.addEarnings(earned);
          this.canvas.spawnStationCollect(i, `+${formatMoney(earned)}`);
        }
      } else if (st.brewing && !st.ready) {
        st.progress += dt / cycleSec;
        if (st.progress >= 1) {
          st.progress = 1;
          st.brewing = false;
          st.ready = true;
        }
      }
    }

    // VIP Investor spawn & expiration
    if (this.vipOffer) {
      if (nowWall >= this.vipOffer.expiresAt) {
        this.dismissVip();
      }
    } else {
      this._vipTimer -= dt;
      if (this._vipTimer <= 0) {
        this._spawnVip(nowWall);
      }
    }

    // Auto save & leaderboard throttle
    this._saveTimer += dt;
    if (this._saveTimer >= 4) {
      this._saveTimer = 0;
      this.onSave?.();
    }

    this._scoreTimer += dt;
    if (this._scoreTimer >= 8) {
      this._scoreTimer = 0;
      this.onScore?.(this.lifetimeEarnings);
    }
  }

  _spawnVip(nowWall) {
    const amount = this.getVipRewardAmount();
    this.vipOffer = {
      amount,
      expiresAt: nowWall + VIP_LIFETIME_SEC * 1000
    };
    this._vipTimer = VIP_SPAWN_INTERVAL_SEC;
    this.sound.playVip();
    this.onVipChange?.(this.vipOffer);
  }

  dismissVip() {
    this.vipOffer = null;
    this._vipTimer = VIP_SPAWN_INTERVAL_SEC;
    this.onVipChange?.(null);
  }

  claimVip() {
    if (!this.vipOffer) return 0;
    const amount = this.vipOffer.amount;
    this.addEarnings(amount);
    this.dismissVip();
    this.sound.playVip();
    this.canvas.spawnPopup(`+${formatMoney(amount)}`, 0.5, '#4ade80');
    this.onToast?.(t('toastVip', { amount: formatMoney(amount) }));
    this.onSave?.();
    this.onScore?.(this.lifetimeEarnings);
    return amount;
  }

  collectCustomerTip(stationIndex, x, _y, isAuto = false) {
    const def = STATIONS[stationIndex] || STATIONS[0];
    const st = this.stations[stationIndex] || this.stations[0];
    const mult = this.getGlobalMult();
    const cycleIncome = getStationCycleIncome(def, Math.max(1, st.level), mult);
    const tip = Math.max(2, Math.floor(cycleIncome * (isAuto ? 0.14 : 0.35)));
    this.addEarnings(tip);
    if (!isAuto) {
      this.sound.unlock();
      this.sound.playCollect();
    }
    this.canvas.spawnPopup(`+${formatMoney(tip)} 💖`, x / Math.max(1, this.canvas.width), '#fef08a');
  }

  tapCanvas(x) {
    this.sound.unlock();
    this.completeOnboarding();
    const mult = this.getGlobalMult();
    const espressoIncome = getStationCycleIncome(STATIONS[0], Math.max(1, this.stations[0].level), mult);
    const tip = Math.max(2, Math.floor(espressoIncome * 0.25));
    this.addEarnings(tip);
    this.sound.playBrewTap();
    this.canvas.spawnPopup(`+${formatMoney(tip)}`, x / Math.max(1, this.canvas.width), '#fef08a');
  }

  tapStation(index) {
    this.sound.unlock();
    this.completeOnboarding();
    const def = STATIONS[index];
    const st = this.stations[index];
    if (!def || !st || st.level <= 0) return;

    if (st.managerHired) {
      st.progress = Math.min(0.99, st.progress + 0.18);
      this.sound.playBrewTap();
      return;
    }

    if (st.ready) {
      this._collectManualStation(index);
      st.ready = false;
      st.progress = 0;
      st.brewing = true;
      return;
    }

    if (!st.brewing) {
      st.brewing = true;
      st.progress = 0.05;
      this.sound.playBrewTap();
      return;
    }

    // Active tap speeds up current brew
    st.progress += 0.34;
    this.sound.playBrewTap();
    if (st.progress >= 1) {
      this._collectManualStation(index);
      st.ready = false;
      st.progress = 0;
      st.brewing = true;
    }
  }

  _collectManualStation(index) {
    const def = STATIONS[index];
    const st = this.stations[index];
    const earned = getStationCycleIncome(def, st.level, this.getGlobalMult());
    this.addEarnings(earned);
    this.sound.playCollect();
    const text = `+${formatMoney(earned)}`;
    this.canvas.spawnStationCollect(index, text);
    this._spawnCardFloat(index, text);
  }

  _spawnCardFloat(index, text) {
    const node = this.stationNodes[index];
    if (!node) return;
    const el = document.createElement('span');
    el.className = 'coin-float';
    el.textContent = text;
    node.card.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }

  upgradeStation(index) {
    this.sound.unlock();
    this.completeOnboarding();
    const def = STATIONS[index];
    const st = this.stations[index];
    if (!def || !st) return false;

    const count = st.level === 0 ? 1 : this.buyAmount;
    const cost = getBulkUpgradeCost(def, st.level, count);
    if (this.cash < cost) return false;

    const oldLevel = st.level;
    this.cash -= cost;
    if (st.level === 0) {
      st.level = 1;
      st.ready = true;
      st.progress = 1;
      st.brewing = false;
    } else {
      st.level += count;
    }

    this.sound.playUpgrade();
    this.canvas.spawnSparkBurst(
      ((index + 0.5) / STATIONS.length) * this.canvas.width,
      this.canvas.height * 0.58,
      10,
      '#fde047'
    );

    if (oldLevel === 0) {
      const unlockedCount = this.stations.filter((s) => s.level > 0).length;
      this.onStationUnlock?.(unlockedCount, index);
    }

    const crossed = getCrossedMilestones(oldLevel, st.level);
    if (crossed.length > 0) {
      const topMilestone = crossed[crossed.length - 1];
      this.sound.playManager();
      this.canvas.spawnMilestoneCelebration(index, `★ ${t('lvlShort')}${topMilestone} ×2!`);
      this._spawnCardFloat(index, `★ ${t('lvlShort')}${topMilestone} ×2!`);
      this.onToast?.(t('toastMilestone', { station: t(def.nameKey), level: topMilestone }));
      this.onMilestone?.(index, topMilestone);
    }

    this.onSave?.();
    this.renderUI();
    return true;
  }

  hireManager(index) {
    this.sound.unlock();
    this.completeOnboarding();
    const def = STATIONS[index];
    const st = this.stations[index];
    if (!def || !st || st.level <= 0 || st.managerHired) return false;
    if (this.cash < def.managerCost) return false;

    this.cash -= def.managerCost;
    if (st.ready) {
      this._collectManualStation(index);
    }
    st.managerHired = true;
    st.ready = false;
    st.brewing = true;
    st.progress = 0;

    this.sound.playManager();
    this.canvas.spawnSparkBurst(
      ((index + 0.5) / STATIONS.length) * this.canvas.width,
      this.canvas.height * 0.55,
      12,
      '#4ade80'
    );
    this.onSave?.();
    this.renderUI();
    return true;
  }

  activateX2Boost() {
    const now = Date.now();
    const base = Math.max(now, this.x2ProfitUntil);
    this.x2ProfitUntil = base + 5 * 60 * 1000;
    this.sound.playBoost();
    this.canvas.spawnPopup('⚡ x2 PROFIT!', 0.5, '#4ade80');
    this.onToast?.(t('toastBoostX2'));
    this.onSave?.();
    this.renderUI();
  }

  activateInstantRush() {
    const amount = this.getRushRewardAmount();
    this.addEarnings(amount);
    this.sound.playBoost();
    this.canvas.spawnPopup(`🚀 +${formatMoney(amount)}`, 0.5, '#fbbf24');
    this.onToast?.(t('toastRush', { amount: formatMoney(amount) }));
    this.onSave?.();
    this.onScore?.(this.lifetimeEarnings);
    this.renderUI();
    return amount;
  }

  canPrestige() {
    return this.cityEarnings >= getPrestigeThreshold(this.cityIndex);
  }

  performPrestige() {
    if (!this.canPrestige()) return false;
    this.cityIndex += 1;
    this.cash = 0;
    this.cityEarnings = 0;
    this.stations = createInitialStations();
    this.dismissVip();

    this.sound.playPrestige();
    this.canvas.spawnSparkBurst(this.canvas.width * 0.5, this.canvas.height * 0.5, 22, '#fde047');
    this.onToast?.(t('toastPrestige', { bonus: this.cityIndex * 50 }));
    this.onSave?.();
    this.onScore?.(this.lifetimeEarnings);
    this.renderUI();
    return true;
  }

  grantIap(productId) {
    if (productId === 'no_ads') {
      this.noAds = true;
    } else if (productId === 'x2_forever') {
      this.x2Forever = true;
    } else if (productId === 'cash_pack') {
      const amount = this.getCashPackAmount();
      this.addEarnings(amount);
      this.canvas.spawnPopup(`+${formatMoney(amount)}`, 0.5, '#fde047');
    }
    this.sound.playPurchase();
    this.onSave?.();
    this.onScore?.(this.lifetimeEarnings);
    this.renderUI();
  }

  _buildStationCards() {
    const list = document.getElementById('stations-list');
    if (!list) return;
    list.innerHTML = '';
    this.stationNodes = [];

    const onboardingBanner = document.createElement('div');
    onboardingBanner.id = 'onboarding-hint';
    onboardingBanner.className = 'onboarding-banner hidden';
    const bannerText = document.createElement('span');
    const bannerArrow = document.createElement('span');
    bannerArrow.className = 'onboarding-arrow';
    bannerArrow.textContent = '⬇️';
    onboardingBanner.append(bannerText, bannerArrow);
    list.appendChild(onboardingBanner);
    this.onboardingBanner = onboardingBanner;
    this.onboardingBannerText = bannerText;

    STATIONS.forEach((def, index) => {
      const card = document.createElement('article');
      card.className = 'station-card';

      const brewZone = document.createElement('button');
      brewZone.type = 'button';
      brewZone.className = 'station-brew-zone';
      brewZone.addEventListener('click', () => this.tapStation(index));

      const iconWrap = document.createElement('div');
      iconWrap.className = 'station-icon-wrap';
      const iconEl = document.createElement('span');
      iconEl.className = 'station-icon';
      iconEl.textContent = def.icon;
      const lvlEl = document.createElement('span');
      lvlEl.className = 'station-lvl';
      iconWrap.append(iconEl, lvlEl);

      const infoEl = document.createElement('div');
      infoEl.className = 'station-info';

      const headEl = document.createElement('div');
      headEl.className = 'station-head';
      const nameEl = document.createElement('span');
      nameEl.className = 'station-name';
      const incomeEl = document.createElement('span');
      incomeEl.className = 'station-income';
      headEl.append(nameEl, incomeEl);

      const descEl = document.createElement('div');
      descEl.className = 'station-desc';

      const trackEl = document.createElement('div');
      trackEl.className = 'station-progress-track';
      const fillEl = document.createElement('div');
      fillEl.className = 'station-progress-fill';
      const progTextEl = document.createElement('span');
      progTextEl.className = 'station-progress-text';
      trackEl.append(fillEl, progTextEl);

      const msRow = document.createElement('div');
      msRow.className = 'station-milestone-row';
      const msTrack = document.createElement('div');
      msTrack.className = 'milestone-track';
      const msFill = document.createElement('div');
      msFill.className = 'milestone-fill';
      msTrack.appendChild(msFill);
      const msBadge = document.createElement('span');
      msBadge.className = 'milestone-badge';
      msRow.append(msTrack, msBadge);

      infoEl.append(headEl, descEl, trackEl, msRow);
      brewZone.append(iconWrap, infoEl);

      const actionsEl = document.createElement('div');
      actionsEl.className = 'station-actions';

      const btnUpgrade = document.createElement('button');
      btnUpgrade.type = 'button';
      btnUpgrade.className = 'act-btn btn-upgrade';
      const upgLabel = document.createElement('span');
      const upgCost = document.createElement('span');
      upgCost.className = 'act-cost';
      btnUpgrade.append(upgLabel, upgCost);
      btnUpgrade.addEventListener('click', () => this.upgradeStation(index));

      const btnManager = document.createElement('button');
      btnManager.type = 'button';
      btnManager.className = 'act-btn btn-manager';
      const mgrLabel = document.createElement('span');
      const mgrCost = document.createElement('span');
      mgrCost.className = 'act-cost';
      btnManager.append(mgrLabel, mgrCost);
      btnManager.addEventListener('click', () => this.hireManager(index));

      actionsEl.append(btnUpgrade, btnManager);
      card.append(brewZone, actionsEl);
      list.appendChild(card);

      this.stationNodes.push({
        card,
        lvlEl,
        nameEl,
        descEl,
        incomeEl,
        fillEl,
        progTextEl,
        msRow,
        msFill,
        msBadge,
        btnUpgrade,
        upgLabel,
        upgCost,
        btnManager,
        mgrLabel,
        mgrCost
      });
    });
  }

  renderUI() {
    const nowWall = Date.now();
    const mult = this.getGlobalMult(nowWall);
    const activeAutoRate = this.getActivePerSec(true, nowWall);
    const x2Active = this.isX2ProfitActive(nowWall);

    // Top HUD
    const cashEl = document.getElementById('cash-value');
    if (cashEl) cashEl.textContent = `🪙 ${formatMoney(this.cash)}`;

    const rateEl = document.getElementById('rate-value');
    if (rateEl) rateEl.textContent = `${formatMoney(activeAutoRate)}/s`;

    // Daily Gift HUD button pulse
    const btnDaily = document.getElementById('btn-daily');
    if (btnDaily) {
      btnDaily.classList.toggle('is-claimable', this.isDailyClaimable());
    }

    // Onboarding hint
    if (this.onboardingBanner) {
      const showOnboarding = !this.onboardingDone;
      this.onboardingBanner.classList.toggle('hidden', !showOnboarding);
      if (showOnboarding && this.onboardingBannerText) {
        this.onboardingBannerText.textContent = `👆 ${t('onboardingTip')}`;
      }
      if (this.stationNodes[0]) {
        this.stationNodes[0].card.classList.toggle('is-onboarding-target', showOnboarding);
      }
    }

    // City badge & Boost pill
    const cityTheme = CITY_THEMES[this.cityIndex % CITY_THEMES.length];
    const cityBadge = document.getElementById('city-badge');
    if (cityBadge) {
      const bonusPct = this.cityIndex * 50;
      cityBadge.textContent = `📍 ${t('cityPrefix')} #${this.cityIndex + 1} · ${t(cityTheme.key)} (+${bonusPct}%)`;
    }

    const boostPill = document.getElementById('boost-pill');
    const badgeX2 = document.getElementById('badge-x2');
    if (x2Active) {
      const remSec = Math.ceil((this.x2ProfitUntil - nowWall) / 1000);
      const clock = formatClock(remSec);
      if (boostPill) {
        boostPill.classList.remove('hidden');
        boostPill.textContent = `⚡ x2 · ${clock}`;
      }
      if (badgeX2) {
        badgeX2.textContent = clock;
        badgeX2.classList.remove('is-ad');
      }
    } else {
      boostPill?.classList.add('hidden');
      if (badgeX2) {
        badgeX2.textContent = '▶ AD';
        badgeX2.classList.add('is-ad');
      }
    }

    // Multiplier & Perks badges
    const multBadge = document.getElementById('mult-badge');
    if (multBadge) {
      multBadge.textContent = `×${Number(mult.toFixed(1))}`;
    }
    document.getElementById('noads-badge')?.classList.toggle('hidden', !this.noAds);
    document.getElementById('x2perm-badge')?.classList.toggle('hidden', !this.x2Forever);

    // Prestige progress strip & button
    const threshold = getPrestigeThreshold(this.cityIndex);
    const pct = Math.min(100, Math.floor((this.cityEarnings / threshold) * 100));
    const prestigeReady = this.cityEarnings >= threshold;

    const stripLabel = document.getElementById('prestige-strip-label');
    if (stripLabel) {
      stripLabel.textContent = `${t('prestigeProgressLabel')}: ${formatMoney(this.cityEarnings)} / ${formatMoney(threshold)}`;
    }
    const fill = document.getElementById('prestige-fill');
    if (fill) fill.style.width = `${pct}%`;
    const pctEl = document.getElementById('prestige-pct');
    if (pctEl) pctEl.textContent = `${pct}%`;

    const btnPrestige = document.getElementById('btn-prestige');
    const badgePrestige = document.getElementById('badge-prestige');
    btnPrestige?.classList.toggle('is-ready', prestigeReady);
    if (badgePrestige) {
      badgePrestige.textContent = prestigeReady ? t('prestigeReadyBadge') : `${pct}%`;
    }

    // Rush button preview badge
    const badgeRush = document.getElementById('badge-rush');
    if (badgeRush) {
      badgeRush.textContent = `▶ +${formatMoney(this.getRushRewardAmount())}`;
    }

    // Station cards
    for (let i = 0; i < STATIONS.length; i++) {
      const def = STATIONS[i];
      const st = this.stations[i];
      const node = this.stationNodes[i];
      if (!node) continue;

      const unlocked = st.level > 0;
      const effCycleSec = getEffectiveCycleSec(def, st.level);
      node.card.classList.toggle('is-locked', !unlocked);
      node.card.classList.toggle('is-ready', unlocked && st.ready && !st.managerHired);
      node.card.classList.toggle('is-auto', unlocked && st.managerHired);

      node.nameEl.textContent = t(def.nameKey);
      node.descEl.textContent = t(def.descKey);
      node.lvlEl.textContent = unlocked ? `${t('lvlShort')} ${st.level}` : '🔒';

      const cycleIncome = getStationCycleIncome(def, Math.max(1, st.level), mult);
      node.incomeEl.textContent = `+${formatMoney(cycleIncome)}`;

      const barPct = unlocked ? Math.max(0, Math.min(100, st.progress * 100)) : 0;
      node.fillEl.style.width = `${barPct.toFixed(1)}%`;

      if (!unlocked) {
        node.progTextEl.textContent = t('lockedHint');
      } else if (st.managerHired) {
        const rem = Math.max(0.1, (1 - st.progress) * effCycleSec);
        node.progTextEl.textContent = `${rem.toFixed(1)}${t('unitSec')} · ${t('autoActive')}`;
      } else if (st.ready) {
        node.progTextEl.textContent = `${t('readyToCollect')} +${formatMoney(cycleIncome)}`;
      } else if (st.brewing) {
        const rem = Math.max(0.1, (1 - st.progress) * effCycleSec);
        node.progTextEl.textContent = `${t('brewing')} ${rem.toFixed(1)}${t('unitSec')}`;
      } else {
        node.progTextEl.textContent = t('tapToBrew');
      }

      // Milestone progress bar & badge
      node.msRow.classList.toggle('hidden', !unlocked);
      if (unlocked) {
        const ms = getMilestoneProgress(st.level);
        node.msFill.style.width = `${ms.pct.toFixed(1)}%`;
        node.msBadge.classList.toggle('is-max', ms.isMax);
        node.msBadge.textContent = ms.isMax
          ? t('milestoneMax')
          : `${st.level}/${ms.next} → ×2`;
      }

      // Upgrade / Unlock button
      const buyQty = unlocked ? this.buyAmount : 1;
      const upgCost = getBulkUpgradeCost(def, st.level, buyQty);
      node.btnUpgrade.classList.toggle('is-unlock', !unlocked);
      node.btnUpgrade.disabled = this.cash < upgCost;
      node.upgLabel.textContent = unlocked
        ? (buyQty > 1 ? `${t('upgrade')} ×${buyQty}` : t('upgrade'))
        : t('unlock');
      node.upgCost.textContent = formatMoney(upgCost);

      // Manager button
      if (st.managerHired) {
        node.btnManager.classList.add('is-hired');
        node.btnManager.disabled = true;
        node.mgrLabel.textContent = t('autoActive');
        node.mgrCost.textContent = '';
      } else {
        node.btnManager.classList.remove('is-hired');
        node.btnManager.disabled = !unlocked || this.cash < def.managerCost;
        node.mgrLabel.textContent = `👔 ${t('hireManager')}`;
        node.mgrCost.textContent = formatMoney(def.managerCost);
      }
    }
  }
}
