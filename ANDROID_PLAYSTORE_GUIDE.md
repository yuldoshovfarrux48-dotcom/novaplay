# Nova Block Puzzle — Google Play Publishing Guide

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

*(If you ever use Android Studio later, open the `android/` folder directly and run **Build → Generate Signed Bundle / APK → Android App Bundle**.)*

---

## (b) Replace Test AdMob IDs & Privacy Policy URL Before Publishing

1. **All AdMob IDs live in ONE file:**  
   `android/app/src/main/java/com/novaplaygame/novablockpuzzle/ads/AdConfig.kt`
   - Replace `ADMOB_APP_ID` with your real AdMob App ID (Gradle automatically copies it into `AndroidManifest.xml`).
   - Replace `BANNER_AD_UNIT_ID` with your real Banner Ad Unit ID.
   - Replace `INTERSTITIAL_AD_UNIT_ID` with your real Interstitial Ad Unit ID.
2. **Privacy Policy URL lives in ONE file:**  
   `android/app/src/main/java/com/novaplaygame/novablockpuzzle/config/AppConstants.kt`
   - Replace `PRIVACY_POLICY_URL = "https://example.com/privacy"` with your real Privacy Policy link.

---

## (c) Upload to Google Play Console

1. Log in to **Google Play Console** → **Create app** → Name: **Nova Block Puzzle**, Free Game.
2. Complete **App content** (Privacy policy URL, Data safety, Advertising ID = Yes, Target audience, Content rating PG).
3. In **Store listing**, upload your 512×512 icon (`public/store-assets/playstore-icon-512.png`), feature graphic (`public/store-assets/feature-graphic.png`), and phone/tablet screenshots.
4. Go to **Testing → Closed testing** (required for new personal developer accounts) or **Production → Create new release**.
5. Upload the signed **`app-release.aab`** downloaded from step (a), enter release notes (`Initial release 1.0`), save, and submit for review.
