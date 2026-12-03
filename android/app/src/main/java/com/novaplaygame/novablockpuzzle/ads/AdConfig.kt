package com.novaplaygame.novablockpuzzle.ads

import com.google.android.gms.ads.RequestConfiguration

/**
 * Single centralized file for all Google AdMob & UMP ad configuration.
 * Replace the Google Test IDs below with your real AdMob IDs before production release.
 * Note: Gradle automatically reads ADMOB_APP_ID from this file into AndroidManifest.xml.
 */
object AdConfig {
    const val ADMOB_APP_ID: String = "ca-app-pub-3940256099942544~3347511713"
    const val BANNER_AD_UNIT_ID: String = "ca-app-pub-3940256099942544/9214589741"
    const val INTERSTITIAL_AD_UNIT_ID: String = "ca-app-pub-3940256099942544/1033173712"

    const val MAX_AD_CONTENT_RATING: String = RequestConfiguration.MAX_AD_CONTENT_RATING_PG
    const val INTERSTITIAL_EVERY_N_GAME_OVERS: Int = 3
}
