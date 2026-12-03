import { t } from './i18n.js';

const STORAGE_KEY = 'word_fill_master_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 75000;

export const SKU_CATALOG_DEFAULTS = {
  no_ads: { id: 'no_ads', defaultPrice: 14, consumable: false },
  hints_pack: { id: 'hints_pack', defaultPrice: 5, consumable: true },
  master_pack: { id: 'master_pack', defaultPrice: 17, consumable: true }
};

export const CONSUMABLE_SKUS = new Set(['hints_pack', 'master_pack']);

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
    for (const [id, meta] of Object.entries(SKU_CATALOG_DEFAULTS)) {
      fallback[id] = {
        id,
        priceValue: meta.defaultPrice,
        priceLabel: `${meta.defaultPrice} ${t('yanUnit')}`,
        consumable: meta.consumable
      };
    }

    if (this.isMock || !this.payments?.getCatalog) {
      this._catalogCache = fallback;
      return fallback;
    }

    try {
      const items = await this.payments.getCatalog();
      if (Array.isArray(items)) {
        for (const item of items) {
          if (!item?.id || !fallback[item.id]) continue;
          const numeric = Number(item.priceValue) || fallback[item.id].priceValue;
          const label = item.price || `${numeric} ${t('yanUnit')}`;
          fallback[item.id] = {
            id: item.id,
            priceValue: numeric,
            priceLabel: label,
            consumable: SKU_CATALOG_DEFAULTS[item.id].consumable
          };
        }
      }
    } catch {
      // Fallback to default prices
    }

    this._catalogCache = fallback;
    return fallback;
  }

  async purchase(productId, { consumable = false, itemTitle = productId, onGrant } = {}) {
    if (this._adBusy || this._iapBusy) {
      return { ok: false, cancelled: true };
    }

    this._iapBusy = true;

    try {
      if (!this.isMock && this.payments?.purchase) {
        try {
          const purchase = await this.payments.purchase({ id: productId });
          if (typeof onGrant === 'function') {
            await onGrant(productId, purchase);
          }
          if (consumable && purchase?.purchaseToken && this.payments?.consumePurchase) {
            try {
              await this.payments.consumePurchase(purchase.purchaseToken);
            } catch (err) {
              console.warn('[YandexSDK] consumePurchase failed:', err);
            }
          }
          return { ok: true, purchase };
        } catch (err) {
          const msg = String(err?.message || err || '').toLowerCase();
          const cancelled = msg.includes('cancel') || msg.includes('abort') || msg.includes('closed');
          return { ok: false, cancelled, error: err };
        }
      }

      // Local Dev Mock IAP dialog
      const catalog = this._catalogCache || (await this.getCatalog());
      const priceLabel = catalog[productId]?.priceValue ?? SKU_CATALOG_DEFAULTS[productId]?.defaultPrice ?? 99;
      const confirmed = await this._runMockIap({
        itemTitle,
        price: priceLabel
      });

      if (!confirmed) {
        return { ok: false, cancelled: true };
      }

      const mockPurchase = {
        productID: productId,
        purchaseToken: `mock_tok_${Date.now()}`
      };

      if (typeof onGrant === 'function') {
        await onGrant(productId, mockPurchase);
      }

      return { ok: true, purchase: mockPurchase };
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
        if (!p?.productID) continue;
        if (typeof onGrant === 'function') {
          await onGrant(p.productID, p);
        }
        if (CONSUMABLE_SKUS.has(p.productID) && p.purchaseToken && this.payments?.consumePurchase) {
          try {
            await this.payments.consumePurchase(p.purchaseToken);
          } catch {
            // Will retry next startup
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

  async canReview() {
    if (this.isMock || typeof this.ysdk?.feedback?.canReview !== 'function') {
      return { value: false, reason: 'DEV_MOCK' };
    }
    try {
      return await this.ysdk.feedback.canReview();
    } catch {
      return { value: false, reason: 'ERROR' };
    }
  }

  async tryRequestReview() {
    if (this.isMock || typeof this.ysdk?.feedback?.requestReview !== 'function') {
      return { ok: false, mock: this.isMock };
    }
    try {
      const check = await this.canReview();
      if (!check?.value) return { ok: false, reason: check?.reason };
      const res = await this.ysdk.feedback.requestReview();
      return { ok: true, feedbackSent: Boolean(res?.feedbackSent) };
    } catch {
      return { ok: false };
    }
  }

  async tryShowShortcut() {
    if (
      this.isMock ||
      typeof this.ysdk?.shortcut?.canShowPrompt !== 'function' ||
      typeof this.ysdk?.shortcut?.showPrompt !== 'function'
    ) {
      return { ok: false, mock: this.isMock };
    }
    try {
      const check = await this.ysdk.shortcut.canShowPrompt();
      if (!check?.canShow) return { ok: false };
      const res = await this.ysdk.shortcut.showPrompt();
      return { ok: true, outcome: res?.outcome || 'dismissed' };
    } catch {
      return { ok: false };
    }
  }

  setNoAds(enabled) {
    this.noAds = Boolean(enabled);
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
      durationMs: 1100,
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

    const levelsByLang = {
      ru: Math.max(1, Number(local.levelsByLang?.ru) || 1, Number(cloud.levelsByLang?.ru) || 1),
      en: Math.max(1, Number(local.levelsByLang?.en) || 1, Number(cloud.levelsByLang?.en) || 1),
      tr: Math.max(1, Number(local.levelsByLang?.tr) || 1, Number(cloud.levelsByLang?.tr) || 1)
    };

    const localScore = Number(local.score) || 0;
    const cloudScore = Number(cloud.score) || 0;
    const preferCloud = cloudScore > localScore;

    const noAds = Boolean(local.noAds || cloud.noAds);
    this.noAds = noAds;

    const dailyCompleted = {
      ru: local.dailyCompleted?.ru || cloud.dailyCompleted?.ru || '',
      en: local.dailyCompleted?.en || cloud.dailyCompleted?.en || '',
      tr: local.dailyCompleted?.tr || cloud.dailyCompleted?.tr || ''
    };

    const wordsSolved = Math.max(Number(local.wordsSolved) || 0, Number(cloud.wordsSolved) || 0);
    const onboardingDone = Boolean(local.onboardingDone || cloud.onboardingDone || wordsSolved > 0);

    const localClaim = String(local.dailyLastClaimDate || '');
    const cloudClaim = String(cloud.dailyLastClaimDate || '');
    const dailyLastClaimDate = localClaim >= cloudClaim ? localClaim : cloudClaim;
    const rawStreak = localClaim >= cloudClaim
      ? Number(local.dailyStreak ?? cloud.dailyStreak ?? 0)
      : Number(cloud.dailyStreak ?? local.dailyStreak ?? 0);
    const dailyStreak = Math.min(6, Math.max(0, Math.floor(rawStreak) || 0));

    return {
      levelsByLang,
      coins: preferCloud
        ? Math.max(0, Number(cloud.coins ?? 50))
        : Math.max(0, Number(local.coins ?? cloud.coins ?? 50)),
      hints: preferCloud
        ? Math.max(0, Number(cloud.hints ?? 2))
        : Math.max(0, Number(local.hints ?? cloud.hints ?? 2)),
      score: Math.max(localScore, cloudScore),
      wordsSolved,
      bonusWordsTotal: Math.max(Number(local.bonusWordsTotal) || 0, Number(cloud.bonusWordsTotal) || 0),
      noAds,
      dailyCompleted,
      dailyLastClaimDate,
      dailyStreak,
      onboardingDone,
      reviewPrompted: Boolean(local.reviewPrompted || cloud.reviewPrompted),
      shortcutPrompted: Boolean(local.shortcutPrompted || cloud.shortcutPrompted),
      lang: local.lang || cloud.lang || null,
      muted: typeof local.muted === 'boolean' ? local.muted : Boolean(cloud.muted)
    };
  }

  async saveData(data) {
    const clean = {
      levelsByLang: {
        ru: Math.max(1, Math.floor(Number(data.levelsByLang?.ru) || 1)),
        en: Math.max(1, Math.floor(Number(data.levelsByLang?.en) || 1)),
        tr: Math.max(1, Math.floor(Number(data.levelsByLang?.tr) || 1))
      },
      coins: Math.max(0, Math.floor(Number(data.coins) || 0)),
      hints: Math.max(0, Math.floor(Number(data.hints) || 0)),
      score: Math.max(0, Math.floor(Number(data.score) || 0)),
      wordsSolved: Math.max(0, Math.floor(Number(data.wordsSolved) || 0)),
      bonusWordsTotal: Math.max(0, Math.floor(Number(data.bonusWordsTotal) || 0)),
      noAds: Boolean(data.noAds),
      dailyCompleted: {
        ru: String(data.dailyCompleted?.ru || ''),
        en: String(data.dailyCompleted?.en || ''),
        tr: String(data.dailyCompleted?.tr || '')
      },
      dailyLastClaimDate: String(data.dailyLastClaimDate || ''),
      dailyStreak: Math.min(6, Math.max(0, Math.floor(Number(data.dailyStreak) || 0))),
      onboardingDone: Boolean(data.onboardingDone),
      reviewPrompted: Boolean(data.reviewPrompted),
      shortcutPrompted: Boolean(data.shortcutPrompted),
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
        }, 350);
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

  _runMockIap({ itemTitle, price }) {
    return new Promise((resolve) => {
      const modal = document.getElementById('dev-iap-modal');
      const titleEl = document.getElementById('dev-iap-title');
      const descEl = document.getElementById('dev-iap-desc');
      const confirmBtn = document.getElementById('btn-dev-iap-confirm');
      const cancelBtn = document.getElementById('btn-dev-iap-cancel');

      if (!modal || !titleEl || !descEl || !confirmBtn || !cancelBtn) {
        resolve(true);
        return;
      }

      titleEl.textContent = t('devIapTitle');
      descEl.textContent = t('devIapDesc', { item: itemTitle, price });
      confirmBtn.textContent = t('devIapConfirm');
      cancelBtn.textContent = t('devIapCancel');
      modal.classList.remove('hidden');

      const cleanup = () => {
        confirmBtn.removeEventListener('click', onConfirm);
        cancelBtn.removeEventListener('click', onCancel);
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

      confirmBtn.addEventListener('click', onConfirm);
      cancelBtn.addEventListener('click', onCancel);
    });
  }
}
