# Kirana Store POS — Android APK Build Instructions

## Overview
Kirana Store POS is an offline-first Grocery & Kirana Point of Sale Android application built with:
- **Frontend POS Engine:** HTML5, CSS3, modular JavaScript (`app/src/main/assets/`)
- **Local Persistence:** Browser `IndexedDB` (`KiranaStorePOS_DB`) hosted over a local offline HTTPS WebView origin (`https://appassets.androidplatform.net/assets/index.html`)
- **Android Native Host:** Jetpack Compose + `WebView` + CameraX & ML Kit Barcode Scanner + Bluetooth Classic SPP 80mm ESC/POS Thermal Printing + Android `PrintManager` (80mm Thermal) + Storage Access Framework (JSON Backup & CSV Reports)

---

## Prerequisites
1. **Android Studio** (Ladybug / Meerkat or newer) **or** Command-Line Android SDK (`compileSdk 36`, `minSdk 24`, `targetSdk 36`)
2. **JDK 17+** (or JDK 11+ compatible with AGP 9.1)
3. **ANDROID_SDK_ROOT** configured in your environment

---

## Building the Debug APK
1. Open a terminal in the project root directory.
2. Run:
   ```bash
   gradle :app:assembleDebug
   ```
   *(Or in Android Studio: **Build > Build Bundle(s) / APK(s) > Build APK(s)**)*
3. Locate the generated APK at:
   ```
   app/build/outputs/apk/debug/app-debug.apk
   ```

---

## Building the Release Signed APK / App Bundle (AAB)
1. Generate or locate your upload keystore (`.jks`).
2. Set the signing environment variables:
   ```bash
   export KEYSTORE_PATH="/path/to/my-upload-key.jks"
   export STORE_PASSWORD="your_store_password"
   export KEY_PASSWORD="your_key_password"
   ```
3. Build the release APK or AAB:
   ```bash
   gradle :app:assembleRelease
   # Or for Google Play AAB:
   gradle :app:bundleRelease
   ```
4. Output paths:
   - APK: `app/build/outputs/apk/release/app-release.apk`
   - AAB: `app/build/outputs/bundle/release/app-release.aab`

---

## Hardware Setup Notes (On Device)
- **80mm Bluetooth Thermal Printer:** Pair your 80mm ESC/POS printer in Android Bluetooth settings first, then open **Settings -> 80mm Thermal Printer Settings -> Refresh** inside Kirana Store POS, select the paired printer, and tap **Test 80mm Receipt**.
- **USB / Bluetooth Barcode Scanner:** Plug in a USB OTG or pair a Bluetooth HID barcode scanner. Scanning works automatically on the Billing screen.
- **Camera Barcode Scanner:** Tap **Camera Scan** on the Billing top bar or Product form and allow Camera permission.
- **UPI QR Payments:** Configure your **Merchant UPI ID** in **Settings**. Use **Manual Cashier Verification** (enter UTR/Ref after confirming payment in your merchant UPI app) or configure a real **Payment Gateway Status Endpoint**.
