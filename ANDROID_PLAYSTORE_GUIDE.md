# NovaPlay — Noutbukka yuklash, USB orqali telefonda sinash va Play Market ga chiqazish qo'llanmasi

## 1. Loyihani noutbukka yuklab olish
1. AI Studio yuqori o'ng burchagidagi **Download / Export** tugmasi orqali loyihani ZIP qilib noutbukingizga yuklab oling va papkaga oching.
2. Noutbukda **Node.js (v20+)** va **Android Studio** o'rnatilgan bo'lsin.
3. Terminal (CMD / PowerShell) da loyiha papkasiga kirib buyruqlarni bajaring:
   ```bash
   npm install
   npm run build
   npx cap add android
   npx cap sync android
   ```

## 2. AdMob App ID ni AndroidManifest.xml ga qo'shish
`android/app/src/main/AndroidManifest.xml` ichida `<application ...>` tegi ichiga quyidagini qo'shing (USB test uchun Google'ning rasmiy test App ID si keltirilgan):
```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-3940256099942544~3347511713" />
```
> Play Market ga chiqarishdan oldin yuqoridagi `APPLICATION_ID` ni o'zingizning AdMob App ID ingizga, `.env` faylidagi `VITE_ADMOB_REWARDED_ID` ni esa o'zingizning Rewarded Ad Unit ID ingizga almashtiring.

## 3. Telefonga USB kabel orqali o'tkazib sinash
1. Telefonda **Settings → About phone → Build number** ustiga 7 marta bosib **Developer options** ni yoqing va **USB debugging** ni faollashtiring.
2. Telefonni USB kabel bilan noutbukka ulang (telefonda *Allow USB debugging* ni tasdiqlang).
3. Noutbukda quyidagini ishga tushiring:
   ```bash
   npm run cap:open
   ```
4. Android Studio ochilganda yuqoridagi **Run ▶** tugmasini bosing — o'yin to'g'ridan-to'g'ri telefoningizga o'rnatiladi!
   - Yoki APK fayl olish uchun: **Build → Build Bundle(s) / APK(s) → Build APK(s)** ni tanlab, tayyor `app-debug.apk` faylni USB orqali telefonga tashlab o'rnatishingiz mumkin.

## 4. Play Market ko‘rinishi (Ikonka va Banner tayyor!)
Loyihada Play Market uchun professional 3D grafikalar tayyorlab qo‘yilgan:
- **Ilova ikonkasi (512×512):** `public/store-assets/playstore-icon-512.png` (va `public/pwa-512x512.png`)
- **Play Market asosiy banneri (Feature Graphic, 1024×500):** `public/store-assets/feature-graphic.png`
Android Studio da `app` papkasiga o'ng tugma → **New → Image Asset** ga kirib `public/pwa-512x512.png` ni tanlasangiz, Android telefonda ham xuddi shunday 3D NovaPlay ikonkasi chiqadi.

## 5. Play Market ga joylash (.aab)
1. `.env` faylida `VITE_ADMOB_REWARDED_ID="ca-app-pub-..."` ni yozing va `npm run cap:sync` bajaring.
2. Android Studio da **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** orqali imzolangan `.aab` faylni yaratib Google Play Console ga yuklang, hamda **Store listing** bo‘limiga `public/store-assets/playstore-icon-512.png` va `public/store-assets/feature-graphic.png` rasmlarini qo‘shing.
3. **MUHIM:** Keystore (`.jks`) faylingiz va parolini xavfsiz joyga saqlab qo‘ying! Keyingi barcha yangilanishlar (Update) faqat **xuddi o‘sha keystore** bilan imzolangan taqdirdagina Play Marketga yuklanadi.

## 6. Keyinchalik o‘yinga yangiliklar qo‘shish va yangilash (Update)
O‘yinni Play Marketdan yuklab o‘ynayotgan foydalanuvchilar **Update** qilganda ularning rekordi va bosqichi o‘chib ketmaydi — avtomatik saqlanib qoladi! Yangi funksiya yoki bosqich qo‘shgandan keyin quyidagi 4 qadamni bajaring:
1. `src/puzzle/appVersion.ts` faylida `APP_VERSION` ni oshiring (masalan `'1.1.0'` → `'1.2.0'`) va `RELEASE_NOTES` ro‘yxatiga yangiliklarni yozib qo‘ying — foydalanuvchi yangilagan zahoti unga «Yangiliklar» oynasi ko‘rinadi.
2. `android/app/build.gradle` faylida **`versionCode`** ni har safar +1 ga oshiring (masalan `1` → `2` → `3`) va **`versionName`** ni `"1.2.0"` ga o‘zgartiring.
3. Terminalda `npm run cap:sync` buyrug‘ini bering.
4. Android Studio da o‘sha eski keystore bilan yangi `.aab` fayl yasab Google Play Console → **Production → Create new release** ga yuklang. Play Market o‘yinchilarga avtomatik yangilanish yuboradi!
