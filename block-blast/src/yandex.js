import { t } from './i18n.js';

const STORAGE_KEY = 'block_blast_neon_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 75000;

export const DEFAULT_CATALOG = {
  no_ads: {
    id: 'no_ads',
    priceValue: '14',
    price: '14',
    priceCurrencyCode: 'VK',
    consumable: false,
    titleKey: 'shopNoAdsTitle',
    descKey: 'shopNoAdsDesc'
  },
  all_themes: {
    id: 'all_themes',
    priceValue: '18',
    price: '18',
    priceCurrencyCode: 'VK',
    consumable: false,
    titleKey: 'shopAllThemesTitle',
    descKey: 'shopAllThemesDesc'
  },
  boosters_pack: {
    id: 'boosters_pack',
    priceValue: '7',
    price: '7',
    priceCurrencyCode: 'VK',
    consumable: true,
    titleKey: 'shopBoostersTitle',
    descKey: 'shopBoostersDesc'
  }
};

function sanitizeBoosters(raw) {
  if (!raw || typeof raw !== 'object') {
    return { bomb: 1, bolt: 1, reroll: 1 };
  }
  return {
    bomb: typeof raw.bomb === 'number' && Number.isFinite(raw.bomb) ? Math.max(0, Math.floor(raw.bomb)) : 1,
    bolt: typeof raw.bolt === 'number' && Number.isFinite(raw.bolt) ? Math.max(0, Math.floor(raw.bolt)) : 1,
    reroll: typeof raw.reroll === 'number' && Number.isFinite(raw.reroll) ? Math.max(0, Math.floor(raw.reroll)) : 1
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
    this._loadingReadySent = false;
    this._lastInterstitialAt = 0;
    this._adBusy = false;
    this._lastSubmittedScore = 0;
    this._catalogCache = null;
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
    if (this.payments) return this.payments;
    try {
      this.payments = await this.ysdk.getPayments({ signed: false });
      return this.payments;
    } catch (err) {
      console.warn('[YandexSDK] Payments init failed:', err);
      this.payments = null;
      return null;
    }
  }

  async getCatalog() {
    const catalog = {};
    for (const [id, item] of Object.entries(DEFAULT_CATALOG)) {
      catalog[id] = { ...item };
    }

    if (!this.isMock && !this.payments) {
      await this.initPayments();
    }

    if (!this.isMock && this.payments?.getCatalog) {
      try {
        const list = await this.payments.getCatalog();
        if (Array.isArray(list)) {
          for (const entry of list) {
            if (!entry?.id || !catalog[entry.id]) continue;
            const numericPrice = entry.priceValue != null
              ? String(entry.priceValue)
              : String(entry.price || catalog[entry.id].priceValue).replace(/[^\d.,]/g, '') || catalog[entry.id].priceValue;
            catalog[entry.id] = {
              ...catalog[entry.id],
              priceValue: numericPrice,
              price: entry.price || numericPrice,
              priceCurrencyCode: entry.priceCurrencyCode || 'VK',
              platformTitle: entry.title || null,
              platformDesc: entry.description || null
            };
          }
        }
      } catch (err) {
        console.warn('[YandexSDK] getCatalog failed, using fallback prices:', err);
      }
    }

    this._catalogCache = catalog;
    return catalog;
  }

  async purchase(productId, { consumable, onGrant } = {}) {
    if (this._adBusy) {
      return { ok: false, reason: 'busy' };
    }

    const meta = DEFAULT_CATALOG[productId];
    const isConsumable = typeof consumable === 'boolean' ? consumable : Boolean(meta?.consumable);
    this._adBusy = true;

    try {
      if (!this.isMock && !this.payments) {
        await this.initPayments();
      }

      if (!this.isMock && this.payments?.purchase) {
        const purchase = await this.payments.purchase({ id: productId });
        if (productId === 'no_ads') {
          this.noAds = true;
        }
        if (typeof onGrant === 'function') {
          await onGrant(purchase);
        }
        if (isConsumable && purchase?.purchaseToken && this.payments?.consumePurchase) {
          try {
            await this.payments.consumePurchase(purchase.purchaseToken);
          } catch (err) {
            console.warn('[YandexSDK] consumePurchase failed:', err);
          }
        }
        return { ok: true, purchase };
      }

      const confirmed = await this._runMockIap(productId);
      if (!confirmed) {
        return { ok: false, cancelled: true };
      }

      if (productId === 'no_ads') {
        this.noAds = true;
      }
      const mockPurchase = {
        productID: productId,
        purchaseToken: `mock_${productId}_${Date.now()}`
      };
      if (typeof onGrant === 'function') {
        await onGrant(mockPurchase);
      }
      return { ok: true, purchase: mockPurchase };
    } catch (err) {
      console.warn('[YandexSDK] Purchase cancelled or failed:', err);
      return { ok: false, error: err };
    } finally {
      this._adBusy = false;
    }
  }

  async restorePurchases(onGrant) {
    if (this.isMock) return [];
    if (!this.payments) {
      await this.initPayments();
    }
    if (!this.payments?.getPurchases) return [];

    try {
      const purchases = await this.payments.getPurchases();
      if (!Array.isArray(purchases)) return [];

      for (const p of purchases) {
        const id = p?.productID;
        if (!id) continue;
        if (id === 'no_ads') {
          this.noAds = true;
        }
        if (typeof onGrant === 'function') {
          await onGrant(id, p);
        }
        if (DEFAULT_CATALOG[id]?.consumable && p.purchaseToken && this.payments?.consumePurchase) {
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

  markReady() {
    if (this._loadingReadySent) return;
    this._loadingReadySent = true;
    try {
      this.ysdk?.features?.LoadingAPI?.ready?.();
    } catch {
      // Ignore outside Yandex
    }
  }

  loadingReady() {
    this.markReady();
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
    if (this.isMock) return;
    try {
      this.ysdk?.on?.('game_api_pause', () => onPause?.());
      this.ysdk?.on?.('game_api_resume', () => onResume?.());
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
      durationMs: 1600,
      onOpen,
      onRewarded
    });
    this._adBusy = false;
    onClose?.(true);
    return true;
  }

  showRewardedVideo(opts) {
    return this.showRewarded(opts);
  }

  async tryRequestReview() {
    if (this.isMock || !this.ysdk?.feedback?.canReview) {
      return { shown: false, reason: 'unavailable' };
    }
    try {
      const check = await this.ysdk.feedback.canReview();
      if (!check?.value) {
        return { shown: false, reason: check?.reason || 'cannot_review' };
      }
      const res = await this.ysdk.feedback.requestReview();
      return { shown: true, feedbackSent: Boolean(res?.feedbackSent) };
    } catch (err) {
      console.warn('[YandexSDK] tryRequestReview failed:', err);
      return { shown: false, reason: 'error' };
    }
  }

  async tryShowShortcut() {
    if (this.isMock || !this.ysdk?.shortcut?.canShowPrompt) {
      return { shown: false, reason: 'unavailable' };
    }
    try {
      const check = await this.ysdk.shortcut.canShowPrompt();
      if (!check?.canShow) {
        return { shown: false, reason: 'cannot_show' };
      }
      const res = await this.ysdk.shortcut.showPrompt();
      return { shown: true, outcome: res?.outcome || 'unknown' };
    } catch (err) {
      console.warn('[YandexSDK] tryShowShortcut failed:', err);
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

    const localTs = Number(local.updatedAt) || 0;
    const cloudTs = Number(cloud.updatedAt) || 0;
    const primary = cloudTs > localTs ? cloud : local;
    const secondary = cloudTs > localTs ? local : cloud;

    const mergedThemes = Array.from(
      new Set([
        'neon',
        ...(Array.isArray(local.unlockedThemes) ? local.unlockedThemes : []),
        ...(Array.isArray(cloud.unlockedThemes) ? cloud.unlockedThemes : [])
      ])
    );

    const activeTheme = primary.activeTheme || secondary.activeTheme || 'neon';
    const noAds = Boolean(local.noAds || cloud.noAds);
    const allThemesOwned = Boolean(local.allThemesOwned || cloud.allThemesOwned);

    const rawBoosters = (primary.boosters && typeof primary.boosters === 'object')
      ? primary.boosters
      : (secondary.boosters && typeof secondary.boosters === 'object' ? secondary.boosters : null);

    const lDate = typeof local.dailyLastClaimDate === 'string' ? local.dailyLastClaimDate : null;
    const cDate = typeof cloud.dailyLastClaimDate === 'string' ? cloud.dailyLastClaimDate : null;
    let dailyLastClaimDate = null;
    let rawStreak = 0;
    if (lDate && cDate) {
      if (cDate > lDate) {
        dailyLastClaimDate = cDate;
        rawStreak = cloud.dailyStreak;
      } else if (lDate > cDate) {
        dailyLastClaimDate = lDate;
        rawStreak = local.dailyStreak;
      } else {
        dailyLastClaimDate = lDate;
        rawStreak = Math.max(Number(local.dailyStreak) || 0, Number(cloud.dailyStreak) || 0);
      }
    } else if (cDate) {
      dailyLastClaimDate = cDate;
      rawStreak = cloud.dailyStreak;
    } else if (lDate) {
      dailyLastClaimDate = lDate;
      rawStreak = local.dailyStreak;
    }

    this.noAds = noAds;

    return {
      bestScore: Math.max(0, Number(local.bestScore) || 0, Number(cloud.bestScore) || 0),
      adventureLevel: Math.max(1, Number(local.adventureLevel) || 1, Number(cloud.adventureLevel) || 1),
      unlockedThemes: mergedThemes,
      activeTheme: mergedThemes.includes(activeTheme) ? activeTheme : 'neon',
      lang: primary.lang || secondary.lang || null,
      muted: typeof primary.muted === 'boolean' ? primary.muted : Boolean(secondary.muted),
      noAds,
      allThemesOwned,
      boosters: sanitizeBoosters(rawBoosters),
      dailyLastClaimDate,
      dailyStreak: Math.min(6, Math.max(0, Math.floor(Number(rawStreak) || 0))),
      onboardingDone: Boolean(local.onboardingDone || cloud.onboardingDone),
      reviewPrompted: Boolean(local.reviewPrompted || cloud.reviewPrompted),
      shortcutPrompted: Boolean(local.shortcutPrompted || cloud.shortcutPrompted),
      gameOverCount: Math.max(0, Math.floor(Number(local.gameOverCount) || 0), Math.floor(Number(cloud.gameOverCount) || 0))
    };
  }

  async saveData(data) {
    const unlocked = Array.isArray(data.unlockedThemes) && data.unlockedThemes.length
      ? Array.from(new Set(['neon', ...data.unlockedThemes]))
      : ['neon'];

    const clean = {
      bestScore: Math.max(0, Math.floor(Number(data.bestScore) || 0)),
      adventureLevel: Math.max(1, Math.floor(Number(data.adventureLevel) || 1)),
      unlockedThemes: unlocked,
      activeTheme: unlocked.includes(data.activeTheme) ? data.activeTheme : 'neon',
      lang: data.lang || 'ru',
      muted: Boolean(data.muted),
      noAds: Boolean(data.noAds),
      allThemesOwned: Boolean(data.allThemesOwned),
      boosters: sanitizeBoosters(data.boosters),
      dailyLastClaimDate: typeof data.dailyLastClaimDate === 'string' ? data.dailyLastClaimDate : null,
      dailyStreak: Math.min(6, Math.max(0, Math.floor(Number(data.dailyStreak) || 0))),
      onboardingDone: Boolean(data.onboardingDone),
      reviewPrompted: Boolean(data.reviewPrompted),
      shortcutPrompted: Boolean(data.shortcutPrompted),
      gameOverCount: Math.max(0, Math.floor(Number(data.gameOverCount) || 0)),
      updatedAt: Date.now()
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

  _runMockIap(productId) {
    return new Promise((resolve) => {
      const modal = document.getElementById('dev-iap-modal');
      const productEl = document.getElementById('dev-iap-product');
      const priceEl = document.getElementById('dev-iap-price');
      const buyBtn = document.getElementById('dev-iap-confirm');
      const cancelBtn = document.getElementById('dev-iap-cancel');

      const meta = (this._catalogCache && this._catalogCache[productId]) || DEFAULT_CATALOG[productId];
      if (!modal || !productEl || !priceEl || !buyBtn || !cancelBtn) {
        resolve(true);
        return;
      }

      productEl.textContent = meta?.titleKey ? t(meta.titleKey) : productId;
      priceEl.textContent = `${meta?.priceValue || '0'} ${t('yanCurrency')}`;
      modal.classList.remove('hidden');

      const cleanup = (result) => {
        buyBtn.removeEventListener('click', onConfirm);
        cancelBtn.removeEventListener('click', onCancel);
        modal.classList.add('hidden');
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel = () => cleanup(false);

      buyBtn.addEventListener('click', onConfirm);
      cancelBtn.addEventListener('click', onCancel);
    });
  }
}
