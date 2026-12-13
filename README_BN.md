# Pic2PDF Pro — GitHub APK Project

## APK Build
1. ZIP extract করুন।
2. সব ফাইল GitHub repository-তে upload করুন (root-এ `.github`, `app`, `build.gradle`, `settings.gradle` থাকবে)।
3. Actions → Build Android APK workflow শেষ হওয়া পর্যন্ত অপেক্ষা করুন।
4. Run-এর Artifacts থেকে `Pic2PDF-Pro-APK` download করুন।
5. ZIP extract করে `app-debug.apk` ইনস্টল করুন।

## বাস্তবে কাজ করে
- Android Gallery picker থেকে একাধিক ছবি নেওয়া
- ছবির preview, remove, up/down দিয়ে page order
- Rotate preview ও image rotation PDF-এ
- Grayscale/B&W/brightness/contrast/saturation filters PDF-এ প্রয়োগ
- A4-sized PDF, portrait/landscape
- High/Medium/Small-file quality
- PDF Downloads-এ save
- Local history এবং dark mode preference

## এখনো সম্পূর্ণ যুক্ত নয়
Login/Sign Up নেই; অ্যাপ চালু হলেই Splash Screen শেষে Home Dashboard খুলবে।
Camera capture, true auto-edge-detection/crop editor, PDF merge/split/compress, PDF-to-image, OCR (বিশেষত বাংলা), watermark, signature, QR scanner, PDF viewer এবং real share intent এই build-এ wired নয়। UI entry points দেখানো আছে, কিন্তু এগুলোকে production-ready বলতে হলে অতিরিক্ত native libraries, permissions এবং testing প্রয়োজন।

## Logo ও Loading Screen (v2.1)
- আপনার দেওয়া Pic2PDF logo Splash Screen ও App Launcher Icon-এ যুক্ত।
- Android launcher icon যুক্ত।
- Android 12+ native splash screen যুক্ত।
- অ্যাপ খোলার পর animated loading bar-সহ branded loading screen দেখায়।


## Offline no-login update
- Login/Sign Up screen সম্পূর্ণ বাদ দেওয়া হয়েছে।
- App চালু হলে Logo Splash + loading progress দেখিয়ে সরাসরি Home Dashboard খুলবে।
- কোনো Firebase, database, account বা server প্রয়োজন নেই।
- History এই ডিভাইসের local storage-এ থাকে।


## উন্নত History ও PDF actions
- History ও Home-এ PDF নাম দিয়ে সার্চ।
- History থেকে PDF সরানো বা সম্পূর্ণ conversion history clear করা।
- History এবং conversion success screen থেকে Android Share sheet দিয়ে PDF শেয়ার।
- History থেকে PDF খুলতে Android-এর উপযুক্ত PDF viewer বেছে নেওয়া যায়।
- মনে রাখবেন: Merge/Split/Compress, PDF-to-image, OCR, crop editor এখনো এই ZIP-এ বাস্তবায়িত নয়; UI-তে দেখানো থাকলেও এগুলোকে চালু বলা যাবে না।
