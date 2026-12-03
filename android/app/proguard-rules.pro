# Keep AdMob & UMP SDK classes required at runtime
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-dontwarn com.google.android.gms.ads.**
-dontwarn com.google.android.ump.**

# Keep custom data models cleanly if serialized via org.json
-keepclassmembers class com.novaplaygame.novablockpuzzle.** {
    <init>(...);
}
