import { t } from './i18n.js';

const STORAGE_KEY = 'coffee_empire_tycoon_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 75000;

export const DEFAULT_IAP_CATALOG = {
  no_ads: { id: 'no_ads', priceValue: '14', consumable: false },
  x2_forever: { id: 'x2_forever', priceValue: '28', consumable: false },
  cash_pack: { id: 'cash_pack', priceValue: '7', consumable: true }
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
    this._lastSubmittedScore = 0;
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
        return this.ysdk;
      } catch (err) {
        console.warn('[YandexSDK] Init failed, using dev mock:', err);
      }
    }

    this.isMock = true;
    this.lang = null;
    return null;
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

  setNoAds(enabled) {
    this.noAds = Boolean(enabled);
  }

  async tryRequestReview({ onOpen, onClose } = {}) {
    if (this.isMock || !this.ysdk?.feedback?.canReview || !this.ysdk?.feedback?.requestReview) {
      return { prompted: false, mock: true };
    }
    try {
      const check = await this.ysdk.feedback.canReview();
      if (!check?.value) {
        return { prompted: false, reason: check?.reason || 'unavailable' };
      }
      onOpen?.();
      const res = await this.ysdk.feedback.requestReview();
      onClose?.();
      return { prompted: true, feedbackSent: Boolean(res?.feedbackSent) };
    } catch (err) {
      onClose?.();
      console.warn('[YandexSDK] tryRequestReview failed:', err);
      return { prompted: false, error: err };
    }
  }

  async tryShowShortcut({ onOpen, onClose } = {}) {
    if (this.isMock || !this.ysdk?.shortcut?.canShowPrompt || !this.ysdk?.shortcut?.showPrompt) {
      return { prompted: false, mock: true };
    }
    try {
      const check = await this.ysdk.shortcut.canShowPrompt();
      if (!check?.canShow) {
        return { prompted: false, reason: 'unavailable' };
      }
      onOpen?.();
      const res = await this.ysdk.shortcut.showPrompt();
      onClose?.();
      return { prompted: true, outcome: res?.outcome || 'unknown' };
    } catch (err) {
      onClose?.();
      console.warn('[YandexSDK] tryShowShortcut failed:', err);
      return { prompted: false, error: err };
    }
  }

  async initPayments() {
    if (this.isMock || typeof this.ysdk?.getPayments !== 'function') {
      this.payments = null;
      return null;
    }
    try {
      this.payments = await this.ysdk.getPayments({ signed: false });
      return this.payments;
    } catch (err) {
      console.warn('[YandexSDK] Payments unavailable:', err);
      this.payments = null;
      return null;
    }
  }

  async getCatalog() {
    const fallback = {};
    for (const [id, info] of Object.entries(DEFAULT_IAP_CATALOG)) {
      fallback[id] = {
        id,
        price: `${info.priceValue} ${t('currencyYan')}`,
        priceValue: info.priceValue,
        currency: t('currencyYan'),
        consumable: info.consumable
      };
    }

    if (this.isMock || !this.payments?.getCatalog) {
      return fallback;
    }

    try {
      const catalog = await this.payments.getCatalog();
      if (Array.isArray(catalog)) {
        for (const item of catalog) {
          if (!item || !item.id || !fallback[item.id]) continue;
          fallback[item.id] = {
            ...fallback[item.id],
            price: item.price || fallback[item.id].price,
            priceValue: item.priceValue || fallback[item.id].priceValue,
            title: item.title,
            description: item.description
          };
        }
      }
    } catch (err) {
      console.warn('[YandexSDK] getCatalog failed:', err);
    }

    return fallback;
  }

  async purchase(productId, { consumable = false, title = '', price = '', onOpen, onGrant, onClose } = {}) {
    if (this._adBusy) {
      return { ok: false, busy: true };
    }

    this._adBusy = true;
    onOpen?.();

    if (!this.isMock && this.payments?.purchase) {
      try {
        const purchase = await this.payments.purchase({ id: productId });
        await onGrant?.(productId, purchase);
        if (consumable && purchase?.purchaseToken && this.payments?.consumePurchase) {
          try {
            await this.payments.consumePurchase(purchase.purchaseToken);
          } catch (err) {
            console.warn('[YandexSDK] consumePurchase failed:', err);
          }
        }
        this._adBusy = false;
        onClose?.(true);
        return { ok: true, purchase };
      } catch (err) {
        this._adBusy = false;
        onClose?.(false);
        return { ok: false, error: err };
      }
    }

    const confirmed = await this._runMockIap({ productId, title, price });
    if (confirmed) {
      await onGrant?.(productId, { productID: productId, mock: true });
    }
    this._adBusy = false;
    onClose?.(confirmed);
    return confirmed ? { ok: true, mock: true } : { ok: false, cancelled: true };
  }

  async restorePurchases(onGrant) {
    if (this.isMock || !this.payments?.getPurchases || typeof onGrant !== 'function') {
      return [];
    }

    try {
      const purchases = await this.payments.getPurchases();
      if (!Array.isArray(purchases)) return [];

      for (const p of purchases) {
        if (!p || !p.productID) continue;
        const meta = DEFAULT_IAP_CATALOG[p.productID];
        await onGrant(p.productID, p);
        if (meta?.consumable && p.purchaseToken && this.payments?.consumePurchase) {
          try {
            await this.payments.consumePurchase(p.purchaseToken);
          } catch (err) {
            console.warn('[YandexSDK] restore consumePurchase failed:', err);
          }
        }
      }
      return purchases;
    } catch (err) {
      console.warn('[YandexSDK] restorePurchases failed:', err);
      return [];
    }
  }

  async showInterstitial({ onOpen, onClose } = {}) {
    if (this.noAds) {
      onClose?.(false);
      return false;
    }

    if (this._adBusy) {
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
      durationMs: 1100,
      onOpen
    });
    this._adBusy = false;
    onClose?.(true);
    return true;
  }

  async showRewarded({ onOpen, onRewarded, onClose } = {}) {
    if (this._adBusy) {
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
      durationMs: 1400,
      onOpen,
      onRewarded
    });
    this._adBusy = false;
    onClose?.(true);
    return true;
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

    const localTs = Number(local.lastSavedAt) || 0;
    const cloudTs = Number(cloud.lastSavedAt) || 0;
    const primary = cloudTs > localTs ? cloud : local;
    const secondary = cloudTs > localTs ? local : cloud;

    const noAds = Boolean(local.noAds || cloud.noAds);
    const x2Forever = Boolean(local.x2Forever || cloud.x2Forever);
    this.setNoAds(noAds);

    const hasPrimaryStations = Array.isArray(primary.stations) && primary.stations.length > 0;
    const stations = hasPrimaryStations
      ? primary.stations
      : (Array.isArray(secondary.stations) ? secondary.stations : null);

    const dailyLastClaimDate = String(primary.dailyLastClaimDate ?? secondary.dailyLastClaimDate ?? '');
    const dailyStreak = Math.max(0, Math.min(6, Math.floor(Number(primary.dailyStreak ?? secondary.dailyStreak) || 0)));
    const reviewPrompted = Boolean(local.reviewPrompted || cloud.reviewPrompted);
    const shortcutPrompted = Boolean(local.shortcutPrompted || cloud.shortcutPrompted);
    const onboardingDone = Boolean(local.onboardingDone || cloud.onboardingDone);
    const totalPlaySec = Math.max(Number(local.totalPlaySec) || 0, Number(cloud.totalPlaySec) || 0);

    return {
      cash: Math.max(0, Number(primary.cash ?? secondary.cash) || 0),
      cityEarnings: Math.max(0, Number(primary.cityEarnings ?? secondary.cityEarnings) || 0),
      lifetimeEarnings: Math.max(Number(local.lifetimeEarnings) || 0, Number(cloud.lifetimeEarnings) || 0),
      cityIndex: Math.max(0, Math.floor(Number(primary.cityIndex ?? secondary.cityIndex) || 0)),
      stations,
      x2ProfitUntil: Math.max(Number(local.x2ProfitUntil) || 0, Number(cloud.x2ProfitUntil) || 0),
      lastSavedAt: Math.max(localTs, cloudTs),
      noAds,
      x2Forever,
      dailyLastClaimDate,
      dailyStreak,
      reviewPrompted,
      shortcutPrompted,
      onboardingDone,
      totalPlaySec,
      lang: local.lang || cloud.lang || null,
      muted: typeof local.muted === 'boolean' ? local.muted : Boolean(cloud.muted)
    };
  }

  async saveData(data) {
    const clean = {
      cash: Math.max(0, Math.floor(Number(data.cash) || 0)),
      cityEarnings: Math.max(0, Math.floor(Number(data.cityEarnings) || 0)),
      lifetimeEarnings: Math.max(0, Math.floor(Number(data.lifetimeEarnings) || 0)),
      cityIndex: Math.max(0, Math.floor(Number(data.cityIndex) || 0)),
      stations: Array.isArray(data.stations)
        ? data.stations.map((s) => ({
            id: String(s.id || ''),
            level: Math.max(0, Math.floor(Number(s.level) || 0)),
            managerHired: Boolean(s.managerHired),
            progress: Math.max(0, Math.min(1, Number(s.progress) || 0)),
            ready: Boolean(s.ready),
            brewing: Boolean(s.brewing)
          }))
        : [],
      x2ProfitUntil: Math.max(0, Math.floor(Number(data.x2ProfitUntil) || 0)),
      lastSavedAt: Math.max(0, Math.floor(Number(data.lastSavedAt) || Date.now())),
      noAds: Boolean(data.noAds),
      x2Forever: Boolean(data.x2Forever),
      dailyLastClaimDate: String(data.dailyLastClaimDate || ''),
      dailyStreak: Math.max(0, Math.min(6, Math.floor(Number(data.dailyStreak) || 0))),
      reviewPrompted: Boolean(data.reviewPrompted),
      shortcutPrompted: Boolean(data.shortcutPrompted),
      onboardingDone: Boolean(data.onboardingDone),
      totalPlaySec: Math.max(0, Math.floor(Number(data.totalPlaySec) || 0)),
      lang: data.lang || 'ru',
      muted: Boolean(data.muted)
    };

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

  _runMockIap({ title, price }) {
    return new Promise((resolve) => {
      const modal = document.getElementById('dev-iap-modal');
      const itemEl = document.getElementById('dev-iap-item');
      const priceEl = document.getElementById('dev-iap-price');
      const btnConfirm = document.getElementById('btn-dev-iap-confirm');
      const btnCancel = document.getElementById('btn-dev-iap-cancel');

      if (!modal || !btnConfirm || !btnCancel) {
        resolve(true);
        return;
      }

      if (itemEl) itemEl.textContent = title || 'Item';
      if (priceEl) priceEl.textContent = price || '';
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
