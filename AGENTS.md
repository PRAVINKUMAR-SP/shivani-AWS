# Repository Rules

## Mandatory Every-Commit Latest APK Check
- Every commit must verify `frontend/public/shivani-app.apk` is valid and matches the latest `mobile-app/android/app/build/outputs/apk/release/app-release.apk`.
- If `mobile-app/` was modified, rebuild `:app:assembleRelease` and sync it to `frontend/public/shivani-app.apk` (for example via `scripts/sync-latest-apk.ps1`) before committing and pushing.
