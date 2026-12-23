// Over-the-air (OTA) live updates for the native Android/iOS builds, via OtaKit
// (@otakit/capacitor-updater). Content-only changes (the bundled dist/) reach
// installed native users WITHOUT a new Play/App Store review: the CI uploads a
// new web bundle on every push to main (see .github/workflows/ota.yml), OtaKit
// downloads it in the background and swaps it in on the next cold launch — the
// native shell (plugins: push/FCM, Google Sign-In, haptics…) is untouched and
// still only changes with an actual store build.
//
// This is the native-only counterpart to the web/PWA service-worker auto-update
// already wired in main.jsx. Every call here is a no-op on web/PWA
// (Capacitor.isNativePlatform() is false there), exactly like src/push.js.
import { Capacitor } from '@capacitor/core'
import { OtaKit } from '@otakit/capacitor-updater'

// Call once as early as the app is interactive. notifyAppReady() tells OtaKit
// the freshly-applied bundle booted healthily; without it OtaKit assumes the
// update crashed and rolls back to the previous bundle on the next launch.
export async function initOta() {
  if (!Capacitor.isNativePlatform()) return
  try {
    await OtaKit.notifyAppReady()
  } catch (e) {
    console.warn('OtaKit notifyAppReady failed:', e?.message)
  }
}
