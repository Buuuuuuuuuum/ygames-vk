import { t } from './i18n.js';

const STORAGE_KEY = 'neon_bubble_shooter_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 75000;

export const SKU_DEFS = {
  no_ads: { id: 'no_ads', defaultPrice: 14, consumable: false },
  boosters_pack: { id: 'boosters_pack', defaultPrice: 7, consumable: true },
  all_themes: { id: 'all_themes', defaultPrice: 18, consumable: false }
};

const CONSUMABLE_SKUS = new Set(['boosters_pack']);
const ALL_THEME_IDS = ['cyber', 'ocean', 'sunset', 'galaxy'];

function sanitizeBoosters(raw) {
  if (!raw || typeof raw !== 'object') {
    return { fireball: 2, rainbow: 2, laser: 1 };
  }
  return {
    fireball: typeof raw.fireball === 'number' ? Math.max(0, Math.floor(raw.fireball)) : 2,
    rainbow: typeof raw.rainbow === 'number' ? Math.max(0, Math.floor(raw.rainbow)) : 2,
    laser: typeof raw.laser === 'number' ? Math.max(0, Math.floor(raw.laser)) : 1
  };
}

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
    this._catalog = null;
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
    if (this.isMock || typeof this.ysdk?.getPayments !== 'function') {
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
    const fallback = {};
    for (const [id, def] of Object.entries(SKU_DEFS)) {
      fallback[id] = {
        id,
        priceValue: def.defaultPrice,
        price: `${def.defaultPrice} ${t('yanUnit')}`,
        consumable: def.consumable
      };
    }

    if (!this.isMock && this.payments?.getCatalog) {
      try {
        const items = await this.payments.getCatalog();
        if (Array.isArray(items)) {
          for (const item of items) {
            if (!item?.id || !SKU_DEFS[item.id]) continue;
            fallback[item.id] = {
              id: item.id,
              title: item.title || '',
              description: item.description || '',
              price: item.price || `${SKU_DEFS[item.id].defaultPrice} ${t('yanUnit')}`,
              priceValue: item.priceValue || SKU_DEFS[item.id].defaultPrice,
              priceCurrencyCode: item.priceCurrencyCode || 'VK',
              consumable: SKU_DEFS[item.id].consumable
            };
          }
        }
      } catch {
        // Fallback to default prices
      }
    }

    this._catalog = fallback;
    return fallback;
  }

  async purchase(productId, { consumable = false, title = '', priceText = '', onOpen, onGrant, onClose } = {}) {
    if (this._adBusy) {
      onClose?.(false);
      return { ok: false, busy: true };
    }
    this._adBusy = true;
    onOpen?.();

    if (!this.isMock && this.payments?.purchase) {
      try {
        const purchase = await this.payments.purchase({ id: productId });
        await onGrant?.(purchase);
        if (consumable && purchase?.purchaseToken && this.payments.consumePurchase) {
          try {
            await this.payments.consumePurchase(purchase.purchaseToken);
          } catch {
            // Will be consumed on restorePurchases if needed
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

    // Dev mock IAP confirmation modal
    const confirmed = await this._runMockIap({
      productId,
      title,
      priceText
    });

    if (confirmed) {
      const mockPurchase = { productID: productId, purchaseToken: `mock_${Date.now()}` };
      await onGrant?.(mockPurchase);
      this._adBusy = false;
      onClose?.(true);
      return { ok: true, purchase: mockPurchase };
    }

    this._adBusy = false;
    onClose?.(false);
    return { ok: false, cancelled: true };
  }

  async restorePurchases(onGrant) {
    if (this.isMock || !this.payments?.getPurchases) return;
    try {
      const purchases = await this.payments.getPurchases();
      if (!Array.isArray(purchases)) return;
      for (const p of purchases) {
        if (!p?.productID) continue;
        await onGrant?.(p.productID, p);
        if (CONSUMABLE_SKUS.has(p.productID) && p.purchaseToken && this.payments.consumePurchase) {
          try {
            await this.payments.consumePurchase(p.purchaseToken);
          } catch {
            // Ignore consume retry errors
          }
        }
      }
    } catch {
      // Purchases unavailable or user unauthenticated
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
      durationMs: 1500,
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

    const noAds = Boolean(local.noAds) || Boolean(cloud.noAds);
    const allThemesOwned = Boolean(local.allThemesOwned) || Boolean(cloud.allThemesOwned);
    this.noAds = noAds;

    const mergedThemes = Array.from(
      new Set([
        'cyber',
        ...(Array.isArray(local.unlockedThemes) ? local.unlockedThemes : []),
        ...(Array.isArray(cloud.unlockedThemes) ? cloud.unlockedThemes : []),
        ...(allThemesOwned ? ALL_THEME_IDS : [])
      ])
    ).filter((id) => ALL_THEME_IDS.includes(id));

    const localTs = Number(local.updatedAt) || 0;
    const cloudTs = Number(cloud.updatedAt) || 0;
    const newer = cloudTs > localTs ? cloud : local;
    const older = cloudTs > localTs ? local : cloud;

    const boosters = sanitizeBoosters(newer.boosters || older.boosters);
    const activeTheme = newer.activeTheme || older.activeTheme || 'cyber';
    const level = Math.max(1, Number(local.level) || 1, Number(cloud.level) || 1);

    const localDailyChallenge = typeof local.dailyChallengeDate === 'string' ? local.dailyChallengeDate : '';
    const cloudDailyChallenge = typeof cloud.dailyChallengeDate === 'string' ? cloud.dailyChallengeDate : '';
    const dailyChallengeDate = localDailyChallenge >= cloudDailyChallenge ? localDailyChallenge : cloudDailyChallenge;

    const localClaim = typeof local.dailyLastClaimDate === 'string' ? local.dailyLastClaimDate : '';
    const cloudClaim = typeof cloud.dailyLastClaimDate === 'string' ? cloud.dailyLastClaimDate : '';
    const dailyLastClaimDate = localClaim >= cloudClaim ? localClaim : cloudClaim;
    const claimSource = localClaim >= cloudClaim ? local : cloud;
    const dailyStreak = Math.max(0, Math.min(6, Math.floor(Number(claimSource.dailyStreak) || 0)));

    const mergedStars = {};
    for (const src of [older.levelStars, newer.levelStars]) {
      if (src && typeof src === 'object') {
        for (const [lv, st] of Object.entries(src)) {
          const val = Math.max(0, Math.min(3, Math.floor(Number(st) || 0)));
          if (val > 0) mergedStars[lv] = Math.max(mergedStars[lv] || 0, val);
        }
      }
    }

    return {
      level,
      highestLevel: Math.max(1, Number(local.highestLevel) || 1, Number(cloud.highestLevel) || 1),
      score: Math.max(Number(local.score) || 0, Number(cloud.score) || 0),
      levelStars: mergedStars,
      unlockedThemes: mergedThemes.length ? mergedThemes : ['cyber'],
      activeTheme: mergedThemes.includes(activeTheme) ? activeTheme : 'cyber',
      noAds,
      allThemesOwned,
      boosters,
      dailyChallengeDate,
      dailyLastClaimDate,
      dailyStreak,
      reviewPrompted: Boolean(local.reviewPrompted) || Boolean(cloud.reviewPrompted),
      shortcutPrompted: Boolean(local.shortcutPrompted) || Boolean(cloud.shortcutPrompted),
      onboardingDone: Boolean(local.onboardingDone) || Boolean(cloud.onboardingDone) || level > 1,
      lang: local.lang || cloud.lang || null,
      muted: typeof local.muted === 'boolean' ? local.muted : Boolean(cloud.muted)
    };
  }

  async saveData(data) {
    const unlocked = Array.isArray(data.unlockedThemes) && data.unlockedThemes.length
      ? Array.from(new Set(['cyber', ...data.unlockedThemes])).filter((id) => ALL_THEME_IDS.includes(id))
      : ['cyber'];

    const noAds = Boolean(data.noAds);
    this.noAds = noAds;

    const clean = {
      level: Math.max(1, Math.floor(Number(data.level) || 1)),
      highestLevel: Math.max(1, Math.floor(Number(data.highestLevel) || 1)),
      score: Math.max(0, Math.floor(Number(data.score) || 0)),
      levelStars: data.levelStars && typeof data.levelStars === 'object' ? data.levelStars : {},
      unlockedThemes: unlocked,
      activeTheme: unlocked.includes(data.activeTheme) ? data.activeTheme : 'cyber',
      noAds,
      allThemesOwned: Boolean(data.allThemesOwned),
      boosters: sanitizeBoosters(data.boosters),
      dailyChallengeDate: typeof data.dailyChallengeDate === 'string' ? data.dailyChallengeDate : '',
      dailyLastClaimDate: typeof data.dailyLastClaimDate === 'string' ? data.dailyLastClaimDate : '',
      dailyStreak: Math.max(0, Math.min(6, Math.floor(Number(data.dailyStreak) || 0))),
      reviewPrompted: Boolean(data.reviewPrompted),
      shortcutPrompted: Boolean(data.shortcutPrompted),
      onboardingDone: Boolean(data.onboardingDone),
      lang: data.lang || 'ru',
      muted: Boolean(data.muted),
      updatedAt: Date.now()
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota errors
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

  async tryRequestReview() {
    if (this.isMock || !this.ysdk?.feedback?.canReview) return false;
    try {
      const res = await this.ysdk.feedback.canReview();
      if (res?.value && typeof this.ysdk.feedback.requestReview === 'function') {
        await this.ysdk.feedback.requestReview();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async tryShowShortcut() {
    if (this.isMock || !this.ysdk?.shortcut?.canShowPrompt) return false;
    try {
      const res = await this.ysdk.shortcut.canShowPrompt();
      if (res?.canShow && typeof this.ysdk.shortcut.showPrompt === 'function') {
        const promptRes = await this.ysdk.shortcut.showPrompt();
        return promptRes?.outcome === 'accepted';
      }
      return false;
    } catch {
      return false;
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

  _runMockIap({ productId, title, priceText }) {
    return new Promise((resolve) => {
      const modal = document.getElementById('dev-iap-modal');
      const titleEl = document.getElementById('dev-iap-item-title');
      const priceEl = document.getElementById('dev-iap-item-price');
      const btnConfirm = document.getElementById('btn-dev-iap-confirm');
      const btnCancel = document.getElementById('btn-dev-iap-cancel');

      if (!modal || !btnConfirm || !btnCancel) {
        resolve(true);
        return;
      }

      if (titleEl) titleEl.textContent = title || productId;
      if (priceEl) priceEl.textContent = priceText || '';
      modal.classList.remove('hidden');

      const cleanup = () => {
        btnConfirm.removeEventListener('click', onConfirm);
        btnCancel.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        modal.classList.add('hidden');
      };

      const onConfirm = () => {
        cleanup();
        resolve(true);
      };

      const onCancel = () => {
        cleanup();
        resolve(false);
      };

      const onBackdrop = (e) => {
        if (e.target === modal) onCancel();
      };

      btnConfirm.addEventListener('click', onConfirm);
      btnCancel.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
    });
  }
}
