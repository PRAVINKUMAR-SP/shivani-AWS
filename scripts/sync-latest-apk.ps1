param(
    [switch]$VerifyOnly,
    [switch]$ForceRebuild
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$mobileDir = Join-Path $repoRoot 'mobile-app'
$releaseApk = Join-Path $mobileDir 'android\app\build\outputs\apk\release\app-release.apk'
$webApk = Join-Path $repoRoot 'frontend\public\shivani-app.apk'

function Get-LatestMobileSourceTime {
    $candidates = @(
        (Join-Path $mobileDir 'App.tsx'),
        (Join-Path $mobileDir 'index.js'),
        (Join-Path $mobileDir 'package.json'),
        (Join-Path $mobileDir 'app.json')
    )
    $dirs = @(
        (Join-Path $mobileDir 'src'),
        (Join-Path $mobileDir 'android\app\src'),
        (Join-Path $mobileDir 'android\app\build.gradle')
    )
    $latest = [datetime]::MinValue
    foreach ($f in $candidates) {
        if (Test-Path $f -PathType Leaf) {
            $t = (Get-Item $f).LastWriteTimeUtc
            if ($t -gt $latest) { $latest = $t }
        }
    }
    foreach ($d in $dirs) {
        if (Test-Path $d) {
            Get-ChildItem $d -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
                if ($_.LastWriteTimeUtc -gt $latest) { $latest = $_.LastWriteTimeUtc }
            }
        }
    }
    return $latest
}

function Invoke-ReleaseApkBuild {
    Write-Output "Building latest Android release APK..."
    $drv = ('Z','Y','X','W','V','U','T','S','R') | Where-Object { -not (Test-Path "${_}:") } | Select-Object -First 1
    if (-not $drv) { throw "No free temporary drive letter available for subst." }
    subst "${drv}:" $repoRoot
    if ($LASTEXITCODE -ne 0) { throw "subst failed with exit code $LASTEXITCODE" }
    try {
        Get-Item "${drv}:\mobile-app\node_modules\*\android\build\kotlin\compileReleaseKotlin",
                 "${drv}:\mobile-app\node_modules\@*\*\android\build\kotlin\compileReleaseKotlin" -ErrorAction SilentlyContinue |
            Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
        Push-Location "${drv}:\mobile-app\android"
        try {
            & .\gradlew.bat :app:assembleRelease "-Pkotlin.incremental=false" --no-daemon
            if ($LASTEXITCODE -ne 0) { throw "Gradle :app:assembleRelease failed with exit code $LASTEXITCODE" }
        } finally {
            Pop-Location
        }
    } finally {
        Set-Location $repoRoot
        subst "${drv}:" /D | Out-Null
    }
}

$latestSrcUtc = Get-LatestMobileSourceTime
$apkExists = Test-Path $releaseApk -PathType Leaf
$apkStale = (-not $apkExists) -or ((Get-Item $releaseApk).LastWriteTimeUtc -lt $latestSrcUtc)

if ($VerifyOnly) {
    if (-not (Test-Path $webApk -PathType Leaf)) {
        Write-Error "Missing frontend/public/shivani-app.apk. Run powershell -ExecutionPolicy Bypass -File scripts/sync-latest-apk.ps1 before committing."
        exit 1
    }
    if (-not $apkExists) {
        Write-Error "Missing built APK at mobile-app/android/app/build/outputs/apk/release/app-release.apk. Build and sync APK before committing."
        exit 1
    }
    if ($apkStale) {
        Write-Error "mobile-app sources are newer than app-release.apk. Run powershell -ExecutionPolicy Bypass -File scripts/sync-latest-apk.ps1 before committing."
        exit 1
    }
    $releaseHash = (Get-FileHash $releaseApk -Algorithm SHA256).Hash
    $webHash = (Get-FileHash $webApk -Algorithm SHA256).Hash
    if ($releaseHash -ne $webHash) {
        Write-Error "frontend/public/shivani-app.apk does not match latest app-release.apk! Run scripts/sync-latest-apk.ps1 to sync."
        exit 1
    }
    $size = (Get-Item $webApk).Length
    if ($size -lt 5000000) {
        Write-Error "frontend/public/shivani-app.apk looks too small ($size bytes)."
        exit 1
    }
    Write-Output "APK check passed: frontend/public/shivani-app.apk ($size bytes, SHA256=$webHash)"
    exit 0
}

if ($ForceRebuild -or $apkStale) {
    Invoke-ReleaseApkBuild
}

if (-not (Test-Path $releaseApk -PathType Leaf)) {
    throw "Expected APK was not generated at $releaseApk"
}

$releaseHash = (Get-FileHash $releaseApk -Algorithm SHA256).Hash
$webHash = if (Test-Path $webApk -PathType Leaf) { (Get-FileHash $webApk -Algorithm SHA256).Hash } else { '' }

if ($releaseHash -ne $webHash) {
    Copy-Item -Path $releaseApk -Destination $webApk -Force
    Write-Output "Synced latest APK -> frontend/public/shivani-app.apk"
} else {
    Write-Output "frontend/public/shivani-app.apk already matches latest release APK."
}

$finalItem = Get-Item $webApk
Write-Output "Verified APK: $($finalItem.FullName) ($($finalItem.Length) bytes, SHA256=$releaseHash)"
