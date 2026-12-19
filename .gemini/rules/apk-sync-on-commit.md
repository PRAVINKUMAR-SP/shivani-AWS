# Latest APK Sync Rule On Every Commit

Before creating or pushing any Git commit in this repository, **always verify and keep the website download APK up to date**:

1. If any files in `mobile-app/` changed, rebuild the standalone Android release APK (`mobile-app/android/app/build/outputs/apk/release/app-release.apk`).
2. Copy/sync the latest release APK into `frontend/public/shivani-app.apk` so the website `Get App` buttons (`/shivani-app.apk`) always download the newest mobile build.
3. Run the verification check (`powershell -ExecutionPolicy Bypass -File scripts/sync-latest-apk.ps1 -VerifyOnly`, or run without `-VerifyOnly` to build and sync) and include `frontend/public/shivani-app.apk` in the commit when updated.
