package com.novaplaygame.novablockpuzzle.ads

import android.app.Activity
import android.content.Context
import android.util.DisplayMetrics
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.RequestConfiguration
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.concurrent.atomic.AtomicBoolean

class AdsController(private val appContext: Context) {

    private val _canRequestAds = MutableStateFlow(false)
    val canRequestAds: StateFlow<Boolean> = _canRequestAds.asStateFlow()

    private val isMobileAdsInitialized = AtomicBoolean(false)
    private var interstitialAd: InterstitialAd? = null
    private var isLoadingInterstitial = false

    fun initializeWithConsent(activity: Activity) {
        val consentInfo: ConsentInformation = UserMessagingPlatform.getConsentInformation(activity)
        val params = ConsentRequestParameters.Builder()
            .setTagForUnderAgeOfConsent(false)
            .build()

        consentInfo.requestConsentInfoUpdate(
            activity,
            params,
            {
                UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) {
                    if (consentInfo.canRequestAds()) {
                        startMobileAdsSdk()
                    }
                }
            },
            {
                if (consentInfo.canRequestAds()) {
                    startMobileAdsSdk()
                }
            }
        )

        if (consentInfo.canRequestAds()) {
            startMobileAdsSdk()
        }
    }

    private fun startMobileAdsSdk() {
        _canRequestAds.value = true
        if (isMobileAdsInitialized.getAndSet(true)) {
            preloadInterstitial()
            return
        }

        val requestConfig = RequestConfiguration.Builder()
            .setMaxAdContentRating(AdConfig.MAX_AD_CONTENT_RATING)
            .build()
        MobileAds.setRequestConfiguration(requestConfig)

        MobileAds.initialize(appContext) {
            preloadInterstitial()
        }
    }

    fun preloadInterstitial() {
        if (!_canRequestAds.value || interstitialAd != null || isLoadingInterstitial) return
        isLoadingInterstitial = true
        val request = AdRequest.Builder().build()
        InterstitialAd.load(
            appContext,
            AdConfig.INTERSTITIAL_AD_UNIT_ID,
            request,
            object : InterstitialAdLoadCallback() {
                override fun onAdLoaded(ad: InterstitialAd) {
                    interstitialAd = ad
                    isLoadingInterstitial = false
                }

                override fun onAdFailedToLoad(error: LoadAdError) {
                    interstitialAd = null
                    isLoadingInterstitial = false
                }
            }
        )
    }

    fun showInterstitialIfReady(
        activity: Activity?,
        onWillShow: () -> Unit = {},
        onFinished: () -> Unit = {}
    ) {
        val ad = interstitialAd
        if (activity == null || ad == null || !_canRequestAds.value) {
            preloadInterstitial()
            onFinished()
            return
        }

        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() {
                interstitialAd = null
                preloadInterstitial()
                onFinished()
            }

            override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                interstitialAd = null
                preloadInterstitial()
                onFinished()
            }

            override fun onAdShowedFullScreenContent() {
                onWillShow()
            }
        }
        ad.show(activity)
    }
}

@Composable
fun BannerAdSlot(
    adsController: AdsController,
    modifier: Modifier = Modifier
) {
    val canRequest by adsController.canRequestAds.collectAsState()
    val context = LocalContext.current

    val adSize = remember(context) {
        val metrics: DisplayMetrics = context.resources.displayMetrics
        val adWidthDp = (metrics.widthPixels / metrics.density).toInt().coerceAtLeast(320)
        AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(context, adWidthDp)
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .heightIn(min = 52.dp)
            .background(Color(0xFF0A1332)),
        contentAlignment = Alignment.Center
    ) {
        if (canRequest) {
            val adView = remember(context, adSize) {
                AdView(context).apply {
                    adUnitId = AdConfig.BANNER_AD_UNIT_ID
                    setAdSize(adSize)
                }
            }

            DisposableEffect(adView) {
                adView.loadAd(AdRequest.Builder().build())
                onDispose {
                    adView.destroy()
                }
            }

            AndroidView(
                factory = { adView },
                modifier = Modifier.fillMaxWidth()
            )
        }
    }
}
