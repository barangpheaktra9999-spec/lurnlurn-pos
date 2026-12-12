# LurnLurn POS (offline-first)

Run: `npm install`, then `npm run dev` (phone: open the Network URL shown).
Test money helpers: `npm test`. Production build: `npm run build`, `npm run preview`.

Folders: `src/db` (Dexie + repositories), `src/hooks`, `src/screens`, `src/components`, `src/i18n` (km/en), `src/utils` (money).
`design/prototype.html` is the original clickable UI mock.

## Features (v1 + v2)
Sell with cart, per-item and whole-bill discounts, stock tracking with low-stock warning, barcode scan (camera or typed),
KHQR payment QR (USD/KHR), bilingual receipt (share/download PNG, print/PDF), owner/cashier PIN login, shift open/close,
dark mode, JSON backup. Everything works offline.

UI: product search, collapsible cart dock, on-screen number pad for payment and PIN, sales dashboard (trend vs yesterday,
KPIs, 7-day chart, top products, payment mix), hand-drawn SVG icon set, animated empty states.

KHQR: set your Bakong account in Settings. Scan-test the QR with a real banking app before using it with customers.
PINs are a convenience lock on the device (salted hash, stored locally), not strong security.

## Android APK (Phase 7)
Needs Android Studio (or the Android SDK) and JDK 17+. Set `ANDROID_HOME`, then:
`npm run android:apk` -> `android/app/build/outputs/apk/debug/app-debug.apk`
Copy it to the phone and install (allow "unknown sources").

## Updating the app for your users (v2.0+)

The app checks a small `version.json` file that **you** host (any https static host: GitHub Pages/Releases, Netlify, your own server). No backend needed.

1. Set it once: build with `VITE_UPDATE_URL=https://your-host.com/downloads/version.json npm run android:apk`
   (or type the link in the app: Settings → Updates → owner only).
2. For every new release:
   ```
   npm run release -- 2.1.0 https://your-host.com/downloads "Faster scanning" "ស្កេនលឿនជាងមុន"
   npm run android:apk
   cp android/app/build/outputs/apk/debug/app-debug.apk releases/LurnLurn-POS-2.1.0.apk
   ```
   Upload `releases/LurnLurn-POS-2.1.0.apk` and `releases/version.json` to that folder.
3. Shops see a gold **"New version available"** banner (checked on open, at most every 6 hours, only when online) and a
   **Check for updates** button in Settings. Tapping *Download update* opens the APK in the browser; they tap it to install. Data is kept.
   Set `"mandatory": true` in version.json to remove the "Later" button.

**Important:** Android only installs an update that is signed with the **same key** as the installed app and has a **higher versionCode**
(the release script bumps it). Debug builds are signed with a debug key stored on *this* computer (`~/.android/debug.keystore`) —
back it up, or builds made on another computer cannot update the installed app. For real distribution, create a release keystore
and keep it safe forever.

Other v2.0 additions: product categories, 7/30-day reports, void sales (restores stock), CSV export, restore from JSON backup,
shop address/phone/footer on receipts.
