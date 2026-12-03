const STORAGE_KEY = 'neon_vice_open_city_save_v1';
const INTERSTITIAL_COOLDOWN_MS = 90000;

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
    this._adBusy = false;
    this._iapBusy = false;
    this._lastInterstitialAt = 0;
    this._lastSubmittedScore = 0;
    this._pauseCb = null;
    this._resumeCb = null;
  }

  async init({ onPause, onResume } = {}) {
    this._pauseCb = onPause || null;
    this._resumeCb = onResume || null;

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

        if (typeof this.ysdk?.on === 'function') {
          try {
            this.ysdk.on('game_api_pause', () => this._pauseCb?.());
            this.ysdk.on('game_api_resume', () => {
              if (!this._adBusy) this._resumeCb?.();
            });
          } catch {}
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

  markReady() {
    if (this._loadingReadySent) return;
    this._loadingReadySent = true;
    try {
      this.ysdk?.features?.LoadingAPI?.ready?.();
    } catch {}
  }

  gameplayStart() {
    if (this._gameplayActive || this._adBusy) return;
    this._gameplayActive = true;
    try {
      this.ysdk?.features?.GameplayAPI?.start?.();
    } catch {}
  }

  gameplayStop() {
    if (!this._gameplayActive) return;
    this._gameplayActive = false;
    try {
      this.ysdk?.features?.GameplayAPI?.stop?.();
    } catch {}
  }

  async initPayments() {
    if (this.isMock || !this.ysdk?.getPayments) return null;
    if (this.payments) return this.payments;
    try {
      this.payments = await this.ysdk.getPayments({ signed: false });
      return this.payments;
    } catch {
      this.payments = null;
      return null;
    }
  }

  async getCatalog(fallbackCatalog) {
    const out = {};
    for (const [id, item] of Object.entries(fallbackCatalog)) {
      out[id] = { ...item };
    }
    if (!this.isMock && !this.payments) await this.initPayments();
    if (!this.isMock && this.payments?.getCatalog) {
      try {
        const list = await this.payments.getCatalog();
        if (Array.isArray(list)) {
          for (const entry of list) {
            if (!entry?.id || !out[entry.id]) continue;
            const numeric = entry.priceValue != null
              ? String(entry.priceValue)
              : String(entry.price || out[entry.id].priceValue).replace(/[^\d.,]/g, '') || out[entry.id].priceValue;
            out[entry.id] = {
              ...out[entry.id],
              priceValue: numeric,
              price: entry.price || numeric,
              priceCurrencyCode: entry.priceCurrencyCode || 'VK'
            };
          }
        }
      } catch {}
    }
    return out;
  }

  async restorePurchases(onGrant) {
    if (this.isMock || !this.payments?.getPurchases) return;
    try {
      const purchases = await this.payments.getPurchases();
      if (!Array.isArray(purchases)) return;
      for (const p of purchases) {
        const id = p?.productID;
        if (!id) continue;
        await onGrant?.(id, p);
        if ((id.startsWith('cash_')) && p.purchaseToken && this.payments.consumePurchase) {
          try {
            await this.payments.consumePurchase(p.purchaseToken);
          } catch {}
        }
      }
    } catch {}
  }

  async purchase(productId, { consumable, onGrant, fallbackItem, onDevPrompt } = {}) {
    if (this._adBusy || this._iapBusy) return { ok: false, reason: 'busy' };
    this._iapBusy = true;
    const wasPlaying = this._gameplayActive;
    if (wasPlaying) this.gameplayStop();

    try {
      if (!this.isMock && !this.payments) await this.initPayments();
      if (!this.isMock && this.payments?.purchase) {
        const purchase = await this.payments.purchase({ id: productId });
        if (productId === 'no_ads') this.noAds = true;
        await onGrant?.(productId, purchase);
        if (consumable && purchase?.purchaseToken && this.payments.consumePurchase) {
          try {
            await this.payments.consumePurchase(purchase.purchaseToken);
          } catch {}
        }
        return { ok: true, dev: false };
      }

      // Dev Mock modal prompt
      const confirmed = onDevPrompt ? await onDevPrompt(productId, fallbackItem) : true;
      if (!confirmed) return { ok: false, reason: 'cancelled' };
      if (productId === 'no_ads') this.noAds = true;
      await onGrant?.(productId, null);
      return { ok: true, dev: true };
    } catch (err) {
      return { ok: false, reason: err?.code || 'failed', err };
    } finally {
      this._iapBusy = false;
      if (wasPlaying) this.gameplayStart();
    }
  }

  async showInterstitial({ force = false, onPause, onResume } = {}) {
    if (this.noAds || this._adBusy) return false;
    const now = Date.now();
    if (!force && now - this._lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) {
      return false;
    }

    this._adBusy = true;
    const wasPlaying = this._gameplayActive;
    if (wasPlaying) this.gameplayStop();
    onPause?.();

    try {
      if (!this.isMock && this.ysdk?.adv?.showFullscreenAdv) {
        await new Promise((resolve) => {
          let done = false;
          const finish = () => {
            if (!done) {
              done = true;
              resolve();
            }
          };
          const timer = setTimeout(finish, 8000);
          this.ysdk.adv.showFullscreenAdv({
            callbacks: {
              onClose: () => { clearTimeout(timer); finish(); },
              onError: () => { clearTimeout(timer); finish(); }
            }
          });
        });
      }
      this._lastInterstitialAt = Date.now();
      return true;
    } catch {
      return false;
    } finally {
      this._adBusy = false;
      onResume?.();
      if (wasPlaying) this.gameplayStart();
    }
  }

  async showRewardedVideo({ onPause, onResume, onDevAd } = {}) {
    if (this._adBusy) return false;
    this._adBusy = true;
    const wasPlaying = this._gameplayActive;
    if (wasPlaying) this.gameplayStop();
    onPause?.();

    try {
      if (!this.isMock && this.ysdk?.adv?.showRewardedVideo) {
        return await new Promise((resolve) => {
          let rewarded = false;
          let done = false;
          const finish = (ok) => {
            if (!done) {
              done = true;
              resolve(ok);
            }
          };
          const timer = setTimeout(() => finish(rewarded), 35000);
          this.ysdk.adv.showRewardedVideo({
            callbacks: {
              onRewarded: () => { rewarded = true; },
              onClose: () => { clearTimeout(timer); finish(rewarded); },
              onError: () => { clearTimeout(timer); finish(false); }
            }
          });
        });
      }

      if (onDevAd) {
        return await onDevAd();
      }
      return true;
    } catch {
      return false;
    } finally {
      this._adBusy = false;
      onResume?.();
      if (wasPlaying) this.gameplayStart();
    }
  }

  async tryRequestReview() {
    if (this.isMock || !this.ysdk?.feedback?.canReview) return false;
    try {
      const { value } = await this.ysdk.feedback.canReview();
      if (value && this.ysdk.feedback.requestReview) {
        await this.ysdk.feedback.requestReview();
        return true;
      }
    } catch {}
    return false;
  }

  async tryShowShortcut() {
    if (this.isMock || !this.ysdk?.shortcut?.canShowPrompt) return false;
    try {
      const { canShow } = await this.ysdk.shortcut.canShowPrompt();
      if (canShow && this.ysdk.shortcut.showPrompt) {
        await this.ysdk.shortcut.showPrompt();
        return true;
      }
    } catch {}
    return false;
  }

  submitScore(score) {
    const clean = Math.max(0, Math.floor(Number(score) || 0));
    if (clean <= this._lastSubmittedScore) return;
    this._lastSubmittedScore = clean;
    if (this.isMock || !this.ysdk?.getLeaderboards) return;
    this.ysdk.getLeaderboards()
      .then((lb) => lb?.setLeaderboardScore?.('main', clean))
      .catch(() => {});
  }

  async loadData(defaults) {
    let local = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) local = JSON.parse(raw);
    } catch {}

    let cloud = null;
    if (!this.isMock && this.player?.getData) {
      try {
        cloud = await this.player.getData();
      } catch {}
    }

    const merged = { ...defaults, ...(local || {}), ...(cloud || {}) };
    if (local && cloud) {
      merged.cash = Math.max(Number(local.cash) || 0, Number(cloud.cash) || 0);
      merged.score = Math.max(Number(local.score) || 0, Number(cloud.score) || 0);
      merged.missionIdx = Math.max(Number(local.missionIdx) || 0, Number(cloud.missionIdx) || 0);
      merged.noAds = Boolean(local.noAds || cloud.noAds);
      merged.vipGarage = Boolean(local.vipGarage || cloud.vipGarage);
      merged.allWeapons = Boolean(local.allWeapons || cloud.allWeapons);
      merged.ownedVehicles = Array.from(new Set([...(local.ownedVehicles || []), ...(cloud.ownedVehicles || [])]));
      merged.ownedWeapons = Array.from(new Set([...(local.ownedWeapons || []), ...(cloud.ownedWeapons || [])]));
      merged.ownedProperties = Array.from(new Set([...(local.ownedProperties || []), ...(cloud.ownedProperties || [])]));
      merged.capturedDistricts = Array.from(new Set([...(local.capturedDistricts || []), ...(cloud.capturedDistricts || [])]));
    }
    return merged;
  }

  async saveData(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
    if (!this.isMock && this.player?.setData) {
      try {
        await this.player.setData(state);
      } catch {}
    }
  }
}
