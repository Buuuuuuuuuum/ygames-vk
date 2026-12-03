import { t, getLanguage } from './i18n.js';

const STORAGE_KEY = 'neon_arena_survivor_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 75000;

const VALID_MAPS = new Set(['cyber_grid', 'magma_core', 'cryo_void']);

const DEFAULT_META = {
  attack: 0,
  maxHp: 0,
  speed: 0,
  greed: 0
};

export const DEFAULT_CATALOG = {
  no_ads: { id: 'no_ads', priceValue: '14', price: '14 гол.', priceEn: '14 Votes', consumable: false },
  cyber_hero: { id: 'cyber_hero', priceValue: '21', price: '21 гол.', priceEn: '21 Votes', consumable: false },
  gold_pack: { id: 'gold_pack', priceValue: '7', price: '7 гол.', priceEn: '7 Votes', consumable: true }
};

export class YandexSDK {
  constructor() {
    this.ysdk = null;
    this.player = null;
    this.payments = null;
    this.isMock = true;
    this.lang = null;
    this.noAds = false;
    this._gameplayActive = false;
    this._lastInterstitialAt = 0;
    this._adBusy = false;
    this._iapBusy = false;
    this._lastSubmittedScore = 0;
    this._catalogMap = null;
  }

  async init() {
    if (typeof window.YaGames !== 'undefined' && typeof window.YaGames.init === 'function') {
      try {
        this.ysdk = await window.YaGames.init();
        this.isMock = false;
        this.lang = this.ysdk?.environment?.i18n?.lang || null;

        try {
          this.player = await this.ysdk.getPlayer({ scopes: false });
        } catch {
          this.player = null;
        }

        await this.initPayments();
        return this.ysdk;
      } catch (err) {
        console.warn('[YandexSDK] Init failed, using dev mock:', err);
      }
    }

    this.isMock = true;
    this.lang = null;
    this.payments = null;
    return null;
  }

  async initPayments() {
    if (this.isMock || !this.ysdk?.getPayments) {
      this.payments = null;
      return null;
    }
    try {
      this.payments = await this.ysdk.getPayments({ signed: false });
      return this.payments;
    } catch {
      this.payments = null;
      return null;
    }
  }

  async getCatalog() {
    const unit = getLanguage() === 'ru' ? 'гол.' : 'Votes';
    const fallback = {};
    for (const [id, item] of Object.entries(DEFAULT_CATALOG)) {
      fallback[id] = `${item.priceValue} ${unit}`;
    }

    if (!this.isMock && this.payments?.getCatalog) {
      try {
        const products = await this.payments.getCatalog();
        if (Array.isArray(products) && products.length) {
          const map = { ...fallback };
          for (const p of products) {
            if (p && p.id) {
              map[p.id] = p.price || (p.priceValue ? `${p.priceValue} ${p.priceCurrencyCode || unit}` : fallback[p.id]);
            }
          }
          this._catalogMap = map;
          return map;
        }
      } catch {
        // Fallback to default prices
      }
    }

    this._catalogMap = fallback;
    return fallback;
  }

  async purchase(productId, { consumable = false, onGrant } = {}) {
    if (this._iapBusy || this._adBusy) {
      return { ok: false, busy: true };
    }
    this._iapBusy = true;

    try {
      if (!this.isMock && this.payments?.purchase) {
        try {
          const purchase = await this.payments.purchase({ id: productId });
          await onGrant?.(productId, purchase);
          if (consumable && purchase?.purchaseToken && this.payments.consumePurchase) {
            try {
              await this.payments.consumePurchase(purchase.purchaseToken);
            } catch {
              // Consume retry happens on restorePurchases next session if needed
            }
          }
          return { ok: true, purchase };
        } catch (err) {
          return { ok: false, error: err };
        }
      }

      const catalog = this._catalogMap || (await this.getCatalog());
      const priceText = catalog[productId] || DEFAULT_CATALOG[productId]?.price || 'Votes';
      const title = t(`iap_${productId}_name`);
      const desc = t(`iap_${productId}_desc`);

      const confirmed = await this._runMockIap({ title, desc, priceText });
      if (!confirmed) {
        return { ok: false, cancelled: true };
      }

      await onGrant?.(productId, null);
      return { ok: true, mock: true };
    } finally {
      this._iapBusy = false;
    }
  }

  async restorePurchases(onGrant) {
    if (this.isMock || !this.payments?.getPurchases) return [];
    try {
      const purchases = await this.payments.getPurchases();
      if (!Array.isArray(purchases)) return [];
      for (const p of purchases) {
        if (!p || !p.productID) continue;
        const isConsumable = Boolean(DEFAULT_CATALOG[p.productID]?.consumable);
        await onGrant?.(p.productID, p);
        if (isConsumable && p.purchaseToken && this.payments.consumePurchase) {
          try {
            await this.payments.consumePurchase(p.purchaseToken);
          } catch {
            // Ignore consume failure
          }
        }
      }
      return purchases;
    } catch {
      return [];
    }
  }

  loadingReady() {
    try {
      this.ysdk?.features?.LoadingAPI?.ready?.();
    } catch {
      // Ignore outside Yandex
    }
  }

  gameplayStart() {
    if (this._gameplayActive) return;
    this._gameplayActive = true;
    try {
      this.ysdk?.features?.GameplayAPI?.start?.();
    } catch {
      // Ignore
    }
  }

  gameplayStop() {
    if (!this._gameplayActive) return;
    this._gameplayActive = false;
    try {
      this.ysdk?.features?.GameplayAPI?.stop?.();
    } catch {
      // Ignore
    }
  }

  bindLifecycleEvents({ onPause, onResume } = {}) {
    if (this.isMock || typeof this.ysdk?.on !== 'function') return;
    try {
      this.ysdk.on('game_api_pause', () => onPause?.());
      this.ysdk.on('game_api_resume', () => onResume?.());
    } catch {
      // Ignore if unsupported
    }
  }

  async showInterstitial({ onOpen, onClose } = {}) {
    if (this.noAds) {
      onClose?.(false);
      return false;
    }

    if (this._adBusy || this._iapBusy) {
      onClose?.(false);
      return false;
    }

    const now = Date.now();
    if (now - this._lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) {
      onClose?.(false);
      return false;
    }

    this._adBusy = true;
    this._lastInterstitialAt = now;

    if (!this.isMock && this.ysdk?.adv?.showFullscreenAdv) {
      return new Promise((resolve) => {
        try {
          this.ysdk.adv.showFullscreenAdv({
            callbacks: {
              onOpen: () => onOpen?.(),
              onClose: (wasShown) => {
                this._adBusy = false;
                onClose?.(Boolean(wasShown));
                resolve(Boolean(wasShown));
              },
              onError: () => {
                this._adBusy = false;
                onClose?.(false);
                resolve(false);
              }
            }
          });
        } catch {
          this._adBusy = false;
          onClose?.(false);
          resolve(false);
        }
      });
    }

    await this._runMockAd({
      title: t('devAdTitleFullscreen'),
      desc: t('devAdDescFullscreen'),
      durationMs: 950,
      onOpen
    });
    this._adBusy = false;
    onClose?.(true);
    return true;
  }

  async showRewarded({ onOpen, onRewarded, onClose } = {}) {
    if (this._adBusy || this._iapBusy) {
      onClose?.(false);
      return false;
    }
    this._adBusy = true;

    if (!this.isMock && this.ysdk?.adv?.showRewardedVideo) {
      return new Promise((resolve) => {
        let rewarded = false;
        try {
          this.ysdk.adv.showRewardedVideo({
            callbacks: {
              onOpen: () => onOpen?.(),
              onRewarded: () => {
                rewarded = true;
                onRewarded?.();
              },
              onClose: () => {
                this._adBusy = false;
                onClose?.(rewarded);
                resolve(rewarded);
              },
              onError: () => {
                this._adBusy = false;
                onClose?.(false);
                resolve(false);
              }
            }
          });
        } catch {
          this._adBusy = false;
          onClose?.(false);
          resolve(false);
        }
      });
    }

    await this._runMockAd({
      title: t('devAdTitleRewarded'),
      desc: t('devAdDescRewarded'),
      durationMs: 1300,
      onOpen,
      onRewarded
    });
    this._adBusy = false;
    onClose?.(true);
    return true;
  }

  async showRewardedVideo(opts) {
    return this.showRewarded(opts);
  }

  async tryRequestReview() {
    if (this.isMock || !this.ysdk?.feedback?.canReview || !this.ysdk?.feedback?.requestReview) {
      return { shown: false, reason: 'mock_or_unsupported' };
    }
    try {
      const { value, reason } = await this.ysdk.feedback.canReview();
      if (!value) return { shown: false, reason };
      const res = await this.ysdk.feedback.requestReview();
      return { shown: Boolean(res?.feedbackSent ?? true), res };
    } catch {
      return { shown: false, reason: 'error' };
    }
  }

  async tryShowShortcut() {
    if (this.isMock || !this.ysdk?.shortcut?.canShowPrompt || !this.ysdk?.shortcut?.showPrompt) {
      return { shown: false, reason: 'mock_or_unsupported' };
    }
    try {
      const { canShow } = await this.ysdk.shortcut.canShowPrompt();
      if (!canShow) return { shown: false, reason: 'cannot_show' };
      const res = await this.ysdk.shortcut.showPrompt();
      return { shown: true, outcome: res?.outcome || null };
    } catch {
      return { shown: false, reason: 'error' };
    }
  }

  async loadData() {
    let local = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) local = JSON.parse(raw) || {};
    } catch {
      local = {};
    }

    let cloud = {};
    if (!this.isMock && this.player?.getData) {
      try {
        const res = await this.player.getData();
        if (res && typeof res === 'object') cloud = res;
      } catch {
        cloud = {};
      }
    }

    const noAds = Boolean(local.noAds || cloud.noAds);
    const cyberHeroPack = Boolean(local.cyberHeroPack || cloud.cyberHeroPack);

    const heroSet = new Set([
      'runner',
      ...(Array.isArray(local.unlockedHeroes) ? local.unlockedHeroes : []),
      ...(Array.isArray(cloud.unlockedHeroes) ? cloud.unlockedHeroes : [])
    ]);
    if (cyberHeroPack) heroSet.add('samurai');

    const unlockedHeroes = Array.from(heroSet);
    const preferredHero = local.selectedHero || cloud.selectedHero || 'runner';
    const selectedHero = unlockedHeroes.includes(preferredHero) ? preferredHero : 'runner';

    const preferredMap = local.selectedMap || cloud.selectedMap || 'cyber_grid';
    const selectedMap = VALID_MAPS.has(preferredMap) ? preferredMap : 'cyber_grid';

    const localMeta = local.metaUpgrades || {};
    const cloudMeta = cloud.metaUpgrades || {};
    const metaUpgrades = {
      attack: Math.max(0, Number(localMeta.attack) || 0, Number(cloudMeta.attack) || 0),
      maxHp: Math.max(0, Number(localMeta.maxHp) || 0, Number(cloudMeta.maxHp) || 0),
      speed: Math.max(0, Number(localMeta.speed) || 0, Number(cloudMeta.speed) || 0),
      greed: Math.max(0, Number(localMeta.greed) || 0, Number(cloudMeta.greed) || 0)
    };

    const localDate = typeof local.dailyLastClaimDate === 'string' ? local.dailyLastClaimDate : '';
    const cloudDate = typeof cloud.dailyLastClaimDate === 'string' ? cloud.dailyLastClaimDate : '';
    let dailyLastClaimDate = null;
    let dailyStreak = 0;
    if (localDate >= cloudDate && localDate) {
      dailyLastClaimDate = localDate;
      dailyStreak = Number(local.dailyStreak) || 0;
    } else if (cloudDate) {
      dailyLastClaimDate = cloudDate;
      dailyStreak = Number(cloud.dailyStreak) || 0;
    } else {
      dailyStreak = Math.max(Number(local.dailyStreak) || 0, Number(cloud.dailyStreak) || 0);
    }
    dailyStreak = Math.max(0, Math.min(6, Math.floor(dailyStreak)));

    this.noAds = noAds;

    return {
      bestScore: Math.max(Number(local.bestScore) || 0, Number(cloud.bestScore) || 0),
      gold: Math.max(0, Number(local.gold) || 0, Number(cloud.gold) || 0),
      unlockedHeroes,
      selectedHero,
      selectedMap,
      metaUpgrades,
      noAds,
      cyberHeroPack,
      onboardingDone: Boolean(local.onboardingDone || cloud.onboardingDone),
      dailyLastClaimDate,
      dailyStreak,
      reviewPrompted: Boolean(local.reviewPrompted || cloud.reviewPrompted),
      shortcutPrompted: Boolean(local.shortcutPrompted || cloud.shortcutPrompted),
      totalPlaySeconds: Math.max(0, Number(local.totalPlaySeconds) || 0, Number(cloud.totalPlaySeconds) || 0),
      lang: local.lang || cloud.lang || null,
      muted: typeof local.muted === 'boolean' ? local.muted : Boolean(cloud.muted)
    };
  }

  async saveData(data) {
    const unlockedHeroes = Array.from(
      new Set(['runner', ...(Array.isArray(data.unlockedHeroes) ? data.unlockedHeroes : [])])
    );
    const meta = { ...DEFAULT_META, ...(data.metaUpgrades || {}) };

    const clean = {
      bestScore: Math.max(0, Math.floor(Number(data.bestScore) || 0)),
      gold: Math.max(0, Math.floor(Number(data.gold) || 0)),
      unlockedHeroes,
      selectedHero: unlockedHeroes.includes(data.selectedHero) ? data.selectedHero : 'runner',
      selectedMap: VALID_MAPS.has(data.selectedMap) ? data.selectedMap : 'cyber_grid',
      metaUpgrades: {
        attack: Math.max(0, Math.floor(Number(meta.attack) || 0)),
        maxHp: Math.max(0, Math.floor(Number(meta.maxHp) || 0)),
        speed: Math.max(0, Math.floor(Number(meta.speed) || 0)),
        greed: Math.max(0, Math.floor(Number(meta.greed) || 0))
      },
      noAds: Boolean(data.noAds),
      cyberHeroPack: Boolean(data.cyberHeroPack),
      onboardingDone: Boolean(data.onboardingDone),
      dailyLastClaimDate: typeof data.dailyLastClaimDate === 'string' ? data.dailyLastClaimDate : null,
      dailyStreak: Math.max(0, Math.min(6, Math.floor(Number(data.dailyStreak) || 0))),
      reviewPrompted: Boolean(data.reviewPrompted),
      shortcutPrompted: Boolean(data.shortcutPrompted),
      totalPlaySeconds: Math.max(0, Math.floor(Number(data.totalPlaySeconds) || 0)),
      lang: data.lang || 'ru',
      muted: Boolean(data.muted)
    };

    this.noAds = clean.noAds;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore quota errors
    }

    if (!this.isMock && this.player?.setData) {
      try {
        await this.player.setData(clean, true);
      } catch {
        // Ignore cloud sync errors
      }
    }
  }

  async submitScore(score) {
    const intScore = Math.max(0, Math.floor(Number(score) || 0));
    if (intScore <= 0 || intScore <= this._lastSubmittedScore) return;
    this._lastSubmittedScore = intScore;

    if (!this.isMock && this.ysdk?.getLeaderboards) {
      try {
        const lb = await this.ysdk.getLeaderboards();
        if (lb?.setLeaderboardScore) {
          await lb.setLeaderboardScore('main', intScore);
        }
      } catch {
        // Leaderboard optional / user unauthorized
      }
    }
  }

  _runMockAd({ title, desc, durationMs, onOpen, onRewarded }) {
    return new Promise((resolve) => {
      onOpen?.();

      const modal = document.getElementById('dev-ad-modal');
      const titleEl = document.getElementById('dev-ad-title');
      const descEl = document.getElementById('dev-ad-desc');
      const barEl = document.getElementById('dev-ad-bar');
      const timerEl = document.getElementById('dev-ad-timer');

      if (!modal || !titleEl || !descEl || !barEl || !timerEl) {
        setTimeout(() => {
          onRewarded?.();
          resolve();
        }, 400);
        return;
      }

      titleEl.textContent = title;
      descEl.textContent = desc;
      barEl.style.width = '0%';
      modal.classList.remove('hidden');

      const started = performance.now();
      const tick = () => {
        const elapsed = performance.now() - started;
        const pct = Math.min(100, (elapsed / durationMs) * 100);
        const remSec = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
        barEl.style.width = `${pct}%`;
        timerEl.textContent = `${remSec}s`;

        if (elapsed >= durationMs) {
          modal.classList.add('hidden');
          onRewarded?.();
          resolve();
        } else {
          requestAnimationFrame(tick);
        }
      };

      requestAnimationFrame(tick);
    });
  }

  _runMockIap({ title, desc, priceText }) {
    return new Promise((resolve) => {
      const modal = document.getElementById('dev-iap-modal');
      const titleEl = document.getElementById('dev-iap-item');
      const descEl = document.getElementById('dev-iap-desc');
      const priceEl = document.getElementById('dev-iap-price');
      const btnConfirm = document.getElementById('dev-iap-confirm');
      const btnCancel = document.getElementById('dev-iap-cancel');

      if (!modal || !btnConfirm || !btnCancel) {
        resolve(true);
        return;
      }

      if (titleEl) titleEl.textContent = title;
      if (descEl) descEl.textContent = desc;
      if (priceEl) priceEl.textContent = priceText;
      modal.classList.remove('hidden');

      const cleanup = (result) => {
        btnConfirm.removeEventListener('click', onConfirm);
        btnCancel.removeEventListener('click', onCancel);
        modal.classList.add('hidden');
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel = () => cleanup(false);

      btnConfirm.addEventListener('click', onConfirm);
      btnCancel.addEventListener('click', onCancel);
    });
  }
}
