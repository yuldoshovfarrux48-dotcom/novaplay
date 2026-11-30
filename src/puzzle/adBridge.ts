import { AdMob, RewardAdPluginEvents } from '@capacitor-community/admob';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';

// Official Google AdMob Android Test Rewarded Ad Unit ID (safe for USB device testing)
const GOOGLE_TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';

export interface NativeAdBridge {
  showRewardedAd?: () => Promise<boolean> | boolean;
}

declare global {
  interface Window {
    NovaPlayAds?: NativeAdBridge;
    AndroidAds?: {
      showRewardedAd?: () => void;
    };
  }
}

let adMobInitialized = false;

async function ensureAdMobInitialized(): Promise<void> {
  if (adMobInitialized) return;
  const customAdId = import.meta.env.VITE_ADMOB_REWARDED_ID?.trim();
  await AdMob.initialize({
    initializeForTesting: !customAdId,
  });
  adMobInitialized = true;
}

export function hasNativeRewardedAdBridge(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    Capacitor.isNativePlatform() ||
      window.NovaPlayAds?.showRewardedAd ||
      window.AndroidAds?.showRewardedAd
  );
}

/**
 * Triggers real Google AdMob Rewarded Video Ad when running inside Capacitor Android/iOS build,
 * or custom native bridge if present; returns 'unavailable' on plain web/desktop browsers so
 * the interactive preview modal handles it.
 */
export async function tryNativeRewardedAd(): Promise<'rewarded' | 'cancelled' | 'unavailable'> {
  if (typeof window === 'undefined') return 'unavailable';

  // 1. Capacitor + @capacitor-community/admob native Play Market SDK
  if (Capacitor.isNativePlatform()) {
    const customAdId = import.meta.env.VITE_ADMOB_REWARDED_ID?.trim();
    const adId = customAdId || GOOGLE_TEST_REWARDED_ID;
    const isTesting = !customAdId;

    const handles: PluginListenerHandle[] = [];
    const cleanupListeners = async () => {
      for (const h of handles) {
        try {
          await h.remove();
        } catch {
          // Ignore listener cleanup errors
        }
      }
    };

    try {
      await ensureAdMobInitialized();

      let rewardEarned = false;
      handles.push(
        await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
          rewardEarned = true;
        })
      );

      await AdMob.prepareRewardVideoAd({
        adId,
        isTesting,
        immersiveMode: true,
      });

      const rewardItem = await AdMob.showRewardVideoAd();
      await cleanupListeners();
      return rewardEarned || Boolean(rewardItem) ? 'rewarded' : 'cancelled';
    } catch {
      await cleanupListeners();
      return 'cancelled';
    }
  }

  // 2. Optional custom JS bridge
  if (typeof window.NovaPlayAds?.showRewardedAd === 'function') {
    try {
      const ok = await window.NovaPlayAds.showRewardedAd();
      return ok ? 'rewarded' : 'cancelled';
    } catch {
      return 'cancelled';
    }
  }

  if (typeof window.AndroidAds?.showRewardedAd === 'function') {
    return new Promise((resolve) => {
      let settled = false;
      const onResult = (ev: Event) => {
        if (settled) return;
        settled = true;
        cleanup();
        const detail = (ev as CustomEvent<{ rewarded?: boolean }>).detail;
        resolve(detail?.rewarded !== false ? 'rewarded' : 'cancelled');
      };
      const timeoutId = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve('rewarded');
      }, 30000);

      const cleanup = () => {
        window.removeEventListener('novaplay:adRewarded', onResult);
        window.clearTimeout(timeoutId);
      };

      window.addEventListener('novaplay:adRewarded', onResult);
      try {
        window.AndroidAds?.showRewardedAd?.();
      } catch {
        cleanup();
        resolve('unavailable');
      }
    });
  }

  return 'unavailable';
}
