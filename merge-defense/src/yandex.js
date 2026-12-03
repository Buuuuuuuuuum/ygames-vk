import { t } from './i18n.js';

const STORAGE_KEY = 'merge_defense_bastion_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 75000;

export const SHOP_SKUS = {
  no_ads: { id: 'no_ads', consumable: false, defaultPriceKey: 'defaultPriceNoAds' },
  x2_speed_forever: { id: 'x2_speed_forever', consumable: false, defaultPriceKey: 'defaultPriceX2' },
  gems_pack: { id: 'gems_pack', consumable: true, defaultPriceKey: 'defaultPriceGems' }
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
    this._catalogMap = {};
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
    const prices = {
      no_ads: t('defaultPriceNoAds'),
      x2_speed_forever: t('defaultPriceX2'),
      gems_pack: t('defaultPriceGems')
    };

    if (!this.isMock && this.payments?.getCatalog) {
      try {
        const products = await this.payments.getCatalog();
        if (Array.isArray(products)) {
          for (const item of products) {
            if (item?.id) {
              const priceStr = item.price || (item.priceValue ? `${item.priceValue} ${item.priceCurrencyCode || 'VK'}` : null);
              if (priceStr) {
                prices[item.id] = priceStr;
                this._catalogMap[item.id] = item;
              }
            }
          }
        }
      } catch {
        // Use localized default prices on failure
      }
    }

    return prices;
  }

  async restorePurchases(onGrant) {
    if (this.isMock || !this.payments?.getPurchases) return;
    try {
      const purchases = await this.payments.getPurchases();
      if (!Array.isArray(purchases)) return;

      for (const p of purchases) {
        const productId = p?.productID;
        if (!productId) continue;

        if (productId === 'no_ads') {
          this.noAds = true;
        }

        if (typeof onGrant === 'function') {
          await onGrant(productId, p);
        }

        const sku = SHOP_SKUS[productId];
        if (sku?.consumable && p.purchaseToken && this.payments?.consumePurchase) {
          try {
            await this.payments.consumePurchase(p.purchaseToken);
          } catch {
            // Ignore consume retry failure
          }
        }
      }
    } catch {
      // Ignore if player unauthorized or offline
    }
  }

  async purchase(productId, { consumable = false, onOpen, onGrant, onClose } = {}) {
    if (this._iapBusy || this._adBusy) {
      return { ok: false, busy: true };
    }
    this._iapBusy = true;
    onOpen?.();

    if (!this.isMock && this.payments?.purchase) {
      try {
        const purchase = await this.payments.purchase({ id: productId });
        if (productId === 'no_ads') {
          this.noAds = true;
        }
        if (typeof onGrant === 'function') {
          await onGrant(productId, purchase);
        }
        if (consumable && purchase?.purchaseToken && this.payments?.consumePurchase) {
          await this.payments.consumePurchase(purchase.purchaseToken);
        }
        this._iapBusy = false;
        onClose?.(true);
        return { ok: true, purchase };
      } catch (err) {
        this._iapBusy = false;
        onClose?.(false);
        return { ok: false, error: err };
      }
    }

    // Dev mock IAP confirmation modal
    const confirmed = await this._runMockIap(productId);
    if (confirmed) {
      if (productId === 'no_ads') {
        this.noAds = true;
      }
      if (typeof onGrant === 'function') {
        await onGrant(productId, { productID: productId, mock: true });
      }
      this._iapBusy = false;
      onClose?.(true);
      return { ok: true, purchase: { productID: productId, mock: true } };
    }

    this._iapBusy = false;
    onClose?.(false);
    return { ok: false, cancelled: true };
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
      durationMs: 1450,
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

    const lu = local.upgrades || {};
    const cu = cloud.upgrades || {};
    const noAds = Boolean(local.noAds || cloud.noAds);
    this.noAds = noAds;

    const localDailyDate = typeof local.dailyLastClaimDate === 'string' ? local.dailyLastClaimDate : null;
    const cloudDailyDate = typeof cloud.dailyLastClaimDate === 'string' ? cloud.dailyLastClaimDate : null;
    let dailyLastClaimDate = null;
    let dailyStreak = 0;
    const ls = Math.max(0, Math.min(6, Number(local.dailyStreak) || 0));
    const cs = Math.max(0, Math.min(6, Number(cloud.dailyStreak) || 0));

    if (localDailyDate && cloudDailyDate) {
      if (localDailyDate > cloudDailyDate) {
        dailyLastClaimDate = localDailyDate;
        dailyStreak = ls;
      } else if (cloudDailyDate > localDailyDate) {
        dailyLastClaimDate = cloudDailyDate;
        dailyStreak = cs;
      } else {
        dailyLastClaimDate = localDailyDate;
        dailyStreak = Math.max(ls, cs);
      }
    } else if (localDailyDate || cloudDailyDate) {
      dailyLastClaimDate = localDailyDate || cloudDailyDate;
      dailyStreak = localDailyDate ? ls : cs;
    }

    return {
      bestScore: Math.max(Number(local.bestScore) || 0, Number(cloud.bestScore) || 0),
      bestWave: Math.max(1, Number(local.bestWave) || 1, Number(cloud.bestWave) || 1),
      gems: Math.max(0, Number(local.gems) || 0, Number(cloud.gems) || 0),
      bonusStartGold: Math.max(0, Number(local.bonusStartGold) || 0, Number(cloud.bonusStartGold) || 0),
      upgrades: {
        damage: Math.max(0, Number(lu.damage) || 0, Number(cu.damage) || 0),
        crit: Math.max(0, Number(lu.crit) || 0, Number(cu.crit) || 0),
        wallHp: Math.max(0, Number(lu.wallHp) || 0, Number(cu.wallHp) || 0),
        goldBonus: Math.max(0, Number(lu.goldBonus) || 0, Number(cu.goldBonus) || 0)
      },
      noAds,
      x2SpeedForever: Boolean(local.x2SpeedForever || cloud.x2SpeedForever),
      onboardingDone: Boolean(local.onboardingDone || cloud.onboardingDone),
      dailyLastClaimDate,
      dailyStreak,
      reviewPrompted: Boolean(local.reviewPrompted || cloud.reviewPrompted),
      shortcutPrompted: Boolean(local.shortcutPrompted || cloud.shortcutPrompted),
      lang: local.lang || cloud.lang || null,
      muted: typeof local.muted === 'boolean' ? local.muted : Boolean(cloud.muted)
    };
  }

  async saveData(data) {
    const upg = data.upgrades || {};
    const clean = {
      bestScore: Math.max(0, Math.floor(Number(data.bestScore) || 0)),
      bestWave: Math.max(1, Math.floor(Number(data.bestWave) || 1)),
      gems: Math.max(0, Math.floor(Number(data.gems) || 0)),
      bonusStartGold: Math.max(0, Math.floor(Number(data.bonusStartGold) || 0)),
      upgrades: {
        damage: Math.max(0, Math.floor(Number(upg.damage) || 0)),
        crit: Math.max(0, Math.floor(Number(upg.crit) || 0)),
        wallHp: Math.max(0, Math.floor(Number(upg.wallHp) || 0)),
        goldBonus: Math.max(0, Math.floor(Number(upg.goldBonus) || 0))
      },
      noAds: Boolean(data.noAds),
      x2SpeedForever: Boolean(data.x2SpeedForever),
      onboardingDone: Boolean(data.onboardingDone),
      dailyLastClaimDate: typeof data.dailyLastClaimDate === 'string' ? data.dailyLastClaimDate : null,
      dailyStreak: Math.max(0, Math.min(6, Math.floor(Number(data.dailyStreak) || 0))),
      reviewPrompted: Boolean(data.reviewPrompted),
      shortcutPrompted: Boolean(data.shortcutPrompted),
      lang: data.lang || 'ru',
      muted: Boolean(data.muted)
    };

    this.noAds = clean.noAds;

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
    if (this.isMock || !this.ysdk?.feedback) {
      return { prompted: false, mock: true };
    }
    try {
      const check = await this.ysdk.feedback.canReview?.();
      if (check?.value) {
        const result = await this.ysdk.feedback.requestReview?.();
        return { prompted: true, result };
      }
      return { prompted: false, reason: check?.reason || 'unavailable' };
    } catch {
      return { prompted: false, error: true };
    }
  }

  async tryShowShortcut() {
    if (this.isMock || !this.ysdk?.shortcut) {
      return { prompted: false, mock: true };
    }
    try {
      const check = await this.ysdk.shortcut.canShowPrompt?.();
      if (check?.canShow) {
        const result = await this.ysdk.shortcut.showPrompt?.();
        return { prompted: true, result };
      }
      return { prompted: false };
    } catch {
      return { prompted: false, error: true };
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

  _runMockIap(productId) {
    return new Promise((resolve) => {
      const modal = document.getElementById('dev-iap-modal');
      const itemEl = document.getElementById('dev-iap-item');
      const priceEl = document.getElementById('dev-iap-price');
      const confirmBtn = document.getElementById('btn-dev-iap-confirm');
      const cancelBtn = document.getElementById('btn-dev-iap-cancel');

      if (!modal || !itemEl || !priceEl || !confirmBtn || !cancelBtn) {
        resolve(true);
        return;
      }

      const nameMap = {
        no_ads: t('shopNoAdsName'),
        x2_speed_forever: t('shopX2Name'),
        gems_pack: t('shopGemsName')
      };
      const priceMap = {
        no_ads: t('defaultPriceNoAds'),
        x2_speed_forever: t('defaultPriceX2'),
        gems_pack: t('defaultPriceGems')
      };

      itemEl.textContent = nameMap[productId] || productId;
      priceEl.textContent = priceMap[productId] || '14 Votes';
      modal.classList.remove('hidden');

      const cleanup = (result) => {
        confirmBtn.removeEventListener('click', onConfirm);
        cancelBtn.removeEventListener('click', onCancel);
        modal.classList.add('hidden');
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel = () => cleanup(false);

      confirmBtn.addEventListener('click', onConfirm);
      cancelBtn.addEventListener('click', onCancel);
    });
  }
}
