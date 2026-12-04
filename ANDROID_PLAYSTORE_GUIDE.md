# Nova Block Puzzle — Google Play & AdMob Monetization Guide

*(Ushbu qo‘llanmaning brauzerdan yuklab olinadigan o‘zbekcha HTML shakli ham ilova ichidagi "Install / Установить" oynasida va `public/Nova_Block_Play_Market_Qollanma.html` manzilida mavjud.)*

## (a) Create a Signing Key & Build Signed `.aab` Without Installing Android Studio

Because AI Studio builds/previews the web workspace and does not host a cloud `.aab` compiler directly inside the browser, the easiest **zero-Android-Studio** way on a weak laptop is **GitHub Actions (free cloud build)**:

1. **Export this project** from AI Studio (`Download / Export ZIP`) and upload/push it to a private **GitHub repository**.
2. **Create your Upload Keystore once** (in GitHub Codespaces, Cloud Shell, or any terminal with Java `keytool`):
   ```bash
   keytool -genkeypair -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias novablock
   ```
   Encode it to Base64 so GitHub Actions can sign your `.aab` automatically:
   ```bash
   base64 -w 0 upload-keystore.jks
   ```
   *(Keep `upload-keystore.jks` and its passwords safely backed up — Google Play requires the exact same key for all future updates!)*
3. In your GitHub repository go to **Settings → Secrets and variables → Actions → New repository secret** and add 4 secrets:
   - `ANDROID_KEYSTORE_BASE64` — the Base64 string from step 2
   - `ANDROID_KEYSTORE_PASSWORD` — your keystore password
   - `ANDROID_KEY_ALIAS` — `novablock`
   - `ANDROID_KEY_PASSWORD` — your key password
4. Open the **Actions** tab → **Build Android Release AAB & Debug APK** → **Run workflow**.
5. When it finishes (~2 minutes), download **`nova-block-puzzle-release-aab`** (`app-release.aab`) ready for Google Play Console!

---

## (b) Replace Test AdMob IDs, Connect AdMob Payouts & Set Privacy Policy URL

1. Create an **AdMob** account at `https://apps.admob.com`, add an Android app (**Nova Block Puzzle**), and create two ad units: **Banner** + **Interstitial**.
2. Open the **single ad config file**:  
   `android/app/src/main/java/com/novaplaygame/novablockpuzzle/ads/AdConfig.kt`
   - Replace `ADMOB_APP_ID` with your real AdMob App ID (Gradle automatically copies it into `AndroidManifest.xml`).
   - Replace `BANNER_AD_UNIT_ID` with your real Banner Ad Unit ID.
   - Replace `INTERSTITIAL_AD_UNIT_ID` with your real Interstitial Ad Unit ID.
3. **Privacy Policy URL (single constant):**  
   `android/app/src/main/java/com/novaplaygame/novablockpuzzle/config/AppConstants.kt`
   - Replace `PRIVACY_POLICY_URL = "https://example.com/privacy"` with your real Privacy Policy page URL.
4. In AdMob → **Payments**, enter your legal name, address, and bank/card payout details, and in **Privacy & messaging → GDPR**, publish a consent message (the Android app already integrates Google UMP SDK).

---

## (c) Upload to Google Play Console

1. Log in to **Google Play Console** (`play.google.com/console`) → **Create app** → Name: **Nova Block Puzzle**, Free Game.
2. Complete **App content**: Privacy policy URL, Ads = Yes, Advertising ID = Yes, Data safety, Content rating (`PG`).
3. In **Store listing**, upload your 512×512 icon (`public/store-assets/playstore-icon-512.png`), feature graphic (`public/store-assets/feature-graphic.png`), and phone/tablet screenshots.
4. Go to **Testing → Closed testing** (required for new personal developer accounts before Production) or **Production → Create new release**.
5. Upload the signed **`app-release.aab`** downloaded from step (a), save, and submit for review. Once live on Google Play, link your Play Store listing inside AdMob (`App settings → Link to app store`).

---

## (d) Removing "Powered by Netlify" on Web Deploys

The `"Powered by Netlify"` badge in your screenshot is injected by Netlify's hosting platform (not by the app code). In Netlify Dashboard go to **Site configuration → Build & deploy → Netlify Drawer** and set it to **Disabled** (or deploy to **Cloudflare Pages** / **Firebase Hosting**, which adds zero badges).
