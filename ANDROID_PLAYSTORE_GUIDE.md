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

## 4. Bir xil ilova ikonkasini Android Studio ga qo'yish
Android Studio da `app` papkasiga o'ng tugma → **New → Image Asset** ga kirib, loyihadagi `public/pwa-512x512.png` rasmini tanlasangiz, Android telefonda ham xuddi shunday bir xil NovaPlay ikonkasi chiqadi.

## 5. Play Market ga joylash (.aab)
1. `.env` faylida `VITE_ADMOB_REWARDED_ID="ca-app-pub-..."` ni yozing va `npm run cap:sync` bajaring.
2. Android Studio da **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** orqali imzolangan `.aab` faylni yaratib Google Play Console ga yuklang.
