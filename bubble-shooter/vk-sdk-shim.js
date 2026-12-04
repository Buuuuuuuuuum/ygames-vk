(function () {
  'use strict';

  var VK_VOICES_CATALOG = {
    // Neon Vice (12 SKUs)
    starter_boss: 7,
    empire_pack: 14,
    military_pack: 25,
    neon_pass: 21,
    no_ads: 14,
    cash_starter: 5,
    cash_tycoon: 14,
    cash_millionaire: 35,
    vip_garage: 28,
    all_weapons: 21,
    crate_neon: 4,
    crate_legendary: 11,
    // Portfolio games SKUs
    all_themes: 18,
    boosters_pack: 7,
    x2_forever: 28,
    cash_pack: 7,
    x2_speed_forever: 21,
    gems_pack: 7,
    cyber_hero: 21,
    gold_pack: 7,
    flasks_pack: 5,
    vip_themes: 18,
    hints_pack: 5,
    master_pack: 17
  };

  var STORAGE_CHUNK_SIZE = 3500;
  var STORAGE_PREFETCH_CHUNKS = 6;

  function withTimeout(promise, ms, fallbackValue) {
    return new Promise(function (resolve) {
      var settled = false;
      var timer = setTimeout(function () {
        if (!settled) {
          settled = true;
          resolve(fallbackValue);
        }
      }, ms);

      Promise.resolve(promise).then(
        function (val) {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(val);
          }
        },
        function () {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(fallbackValue);
          }
        }
      );
    });
  }

  function detectVkLang() {
    try {
      var params = new URLSearchParams(window.location.search || '');
      var raw = String(params.get('vk_language') || '').trim().toLowerCase();
      if (raw === 'en' || raw === 'tr' || raw === 'ru') return raw;
    } catch (e) {
      // Ignore URL parsing issues
    }
    return 'ru';
  }

  function getBridge() {
    return typeof window.vkBridge !== 'undefined' && window.vkBridge && typeof window.vkBridge.send === 'function'
      ? window.vkBridge
      : null;
  }

  async function safeBridgeSend(method, params, timeoutMs) {
    var bridge = getBridge();
    if (!bridge) return null;
    if (timeoutMs > 0) {
      return withTimeout(bridge.send(method, params || {}), timeoutMs, null);
    }
    return bridge.send(method, params || {});
  }

  var earlyInitSent = false;
  var earlyInitPromise = null;
  try {
    var earlyBridge = getBridge();
    if (earlyBridge) {
      earlyInitSent = true;
      earlyInitPromise = withTimeout(earlyBridge.send('VKWebAppInit', {}), 1500, null);
    }
  } catch (e) {}

  window.YaGames = {
    init: async function () {
      var lang = detectVkLang();
      var bridge = getBridge();
      var initSent = false;
      var shortcutShown = false;
      var listeners = {
        game_api_pause: [],
        game_api_resume: []
      };

      function emit(eventName) {
        var list = listeners[eventName] || [];
        for (var i = 0; i < list.length; i++) {
          try {
            list[i]();
          } catch (err) {
            console.warn('[VKShim] lifecycle callback error:', err);
          }
        }
      }

      async function ensureInit() {
        if (initSent) return;
        initSent = true;
        if (earlyInitSent) {
          if (earlyInitPromise) await earlyInitPromise;
          return;
        }
        if (!bridge) return;
        await safeBridgeSend('VKWebAppInit', {}, 1500);
      }

      await ensureInit();

      if (bridge && typeof bridge.subscribe === 'function') {
        try {
          bridge.subscribe(function (ev) {
            var evType = ev && ev.detail && ev.detail.type;
            if (evType === 'VKWebAppViewHide') emit('game_api_pause');
            else if (evType === 'VKWebAppViewRestore') emit('game_api_resume');
          });
        } catch (err) {
          console.warn('[VKShim] vkBridge.subscribe warning:', err);
        }
      }

      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', function () {
          if (document.hidden) emit('game_api_pause');
          else emit('game_api_resume');
        });
      }

      var playerApi = {
        getData: async function () {
          if (!bridge) return {};
          try {
            var keys = ['s_n'];
            for (var i = 0; i < STORAGE_PREFETCH_CHUNKS; i++) {
              keys.push('s_' + i);
            }
            var res = await safeBridgeSend('VKWebAppStorageGet', { keys: keys }, 2000);
            if (!res || !Array.isArray(res.keys)) return {};

            var map = {};
            for (var j = 0; j < res.keys.length; j++) {
              var entry = res.keys[j];
              if (entry && entry.key) map[entry.key] = entry.value || '';
            }

            var chunkCount = parseInt(map.s_n, 10) || 0;
            if (chunkCount <= 0) return {};

            if (chunkCount > STORAGE_PREFETCH_CHUNKS) {
              var extraKeys = [];
              for (var k = STORAGE_PREFETCH_CHUNKS; k < chunkCount; k++) {
                extraKeys.push('s_' + k);
              }
              var extraRes = await safeBridgeSend('VKWebAppStorageGet', { keys: extraKeys }, 2000);
              if (extraRes && Array.isArray(extraRes.keys)) {
                for (var m = 0; m < extraRes.keys.length; m++) {
                  var ex = extraRes.keys[m];
                  if (ex && ex.key) map[ex.key] = ex.value || '';
                }
              }
            }

            var joined = '';
            for (var idx = 0; idx < chunkCount; idx++) {
              joined += map['s_' + idx] || '';
            }
            if (!joined) return {};
            var parsed = JSON.parse(joined);
            return parsed && typeof parsed === 'object' ? parsed : {};
          } catch (err) {
            console.warn('[VKShim] StorageGet failed:', err);
            return {};
          }
        },

        setData: async function (state) {
          if (!bridge) return;
          try {
            var raw = JSON.stringify(state || {});
            var chunks = [];
            for (var pos = 0; pos < raw.length; pos += STORAGE_CHUNK_SIZE) {
              chunks.push(raw.slice(pos, pos + STORAGE_CHUNK_SIZE));
            }
            if (!chunks.length) chunks.push('{}');

            await safeBridgeSend('VKWebAppStorageSet', { key: 's_n', value: String(chunks.length) }, 2000);
            for (var i = 0; i < chunks.length; i++) {
              await safeBridgeSend('VKWebAppStorageSet', { key: 's_' + i, value: chunks[i] }, 2000);
            }
          } catch (err) {
            console.warn('[VKShim] StorageSet failed:', err);
          }
        }
      };

      var paymentsApi = {
        getCatalog: async function () {
          var unit = lang === 'ru' ? 'гол.' : 'Votes';
          var out = [];
          var ids = Object.keys(VK_VOICES_CATALOG);
          for (var i = 0; i < ids.length; i++) {
            var id = ids[i];
            var voices = VK_VOICES_CATALOG[id];
            out.push({
              id: id,
              priceValue: String(voices),
              price: String(voices) + ' ' + unit,
              priceCurrencyCode: 'VK'
            });
          }
          return out;
        },

        getPurchases: async function () {
          return [];
        },

        consumePurchase: async function () {
          return true;
        },

        purchase: async function (opts) {
          var productId = opts && opts.id;
          if (!productId) {
            var missingErr = new Error('vk_invalid_product');
            missingErr.code = 'vk_invalid_product';
            throw missingErr;
          }
          if (!bridge) {
            var noBridgeErr = new Error('vk_bridge_unavailable');
            noBridgeErr.code = 'vk_bridge_unavailable';
            throw noBridgeErr;
          }
          var res = await bridge.send('VKWebAppShowOrderBox', {
            type: 'item',
            item: productId
          });
          if (res && res.success === true) {
            return {
              productID: productId,
              purchaseToken: 'vk_' + productId + '_' + Date.now()
            };
          }
          var cancelErr = new Error('vk_order_cancelled');
          cancelErr.code = 'vk_order_cancelled';
          throw cancelErr;
        }
      };

      return {
        environment: {
          i18n: {
            lang: lang,
            tld: 'ru'
          }
        },
        features: {
          LoadingAPI: {
            ready: function () {
              ensureInit();
            }
          },
          GameplayAPI: {
            start: function () {},
            stop: function () {}
          }
        },
        on: function (eventName, cb) {
          if (typeof cb === 'function' && listeners[eventName]) {
            listeners[eventName].push(cb);
          }
        },
        getPlayer: async function () {
          return playerApi;
        },
        getPayments: async function () {
          return paymentsApi;
        },
        getLeaderboards: async function () {
          return {
            setLeaderboardScore: async function () {}
          };
        },
        adv: {
          showFullscreenAdv: function (opts) {
            var callbacks = (opts && opts.callbacks) || {};
            var done = false;
            function finishClose(wasShown) {
              if (done) return;
              done = true;
              try {
                if (callbacks.onClose) callbacks.onClose(Boolean(wasShown));
              } catch (e) {
                console.warn('[VKShim] interstitial onClose error:', e);
              }
            }

            try {
              if (callbacks.onOpen) callbacks.onOpen();
            } catch (e) {}

            if (!bridge) {
              finishClose(false);
              return;
            }

            (async function () {
              try {
                await safeBridgeSend('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }, 2500);
                var res = await withTimeout(
                  bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' }),
                  15000,
                  { result: false }
                );
                finishClose(Boolean(res && res.result));
              } catch (err) {
                try {
                  if (callbacks.onError) callbacks.onError(err);
                } catch (e) {}
                finishClose(false);
              }
            })();
          },

          showRewardedVideo: function (opts) {
            var callbacks = (opts && opts.callbacks) || {};
            var done = false;
            function finishClose(rewarded) {
              if (done) return;
              done = true;
              try {
                if (callbacks.onClose) callbacks.onClose(Boolean(rewarded));
              } catch (e) {
                console.warn('[VKShim] rewarded onClose error:', e);
              }
            }

            try {
              if (callbacks.onOpen) callbacks.onOpen();
            } catch (e) {}

            if (!bridge) {
              finishClose(false);
              return;
            }

            (async function () {
              try {
                var res = await withTimeout(
                  bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' }),
                  40000,
                  { result: false }
                );
                var ok = Boolean(res && res.result === true);
                if (ok && callbacks.onRewarded) {
                  try {
                    callbacks.onRewarded();
                  } catch (e) {
                    console.warn('[VKShim] onRewarded callback error:', e);
                  }
                }
                finishClose(ok);
              } catch (err) {
                try {
                  if (callbacks.onError) callbacks.onError(err);
                } catch (e) {}
                finishClose(false);
              }
            })();
          }
        },
        feedback: {
          canReview: async function () {
            return { value: false, reason: 'vk_unsupported' };
          },
          requestReview: async function () {
            return { feedbackSent: false };
          }
        },
        shortcut: {
          canShowPrompt: async function () {
            return { canShow: Boolean(bridge && !shortcutShown) };
          },
          showPrompt: async function () {
            shortcutShown = true;
            if (!bridge) return { outcome: 'rejected' };
            try {
              await safeBridgeSend('VKWebAppAddToFavorites', {}, 5000);
              return { outcome: 'accepted' };
            } catch (err) {
              return { outcome: 'rejected' };
            }
          }
        }
      };
    }
  };
})();
