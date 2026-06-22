param(
    [switch]$SkipBuildRunner
)

$ErrorActionPreference = "Stop"
$MobileDir = Join-Path $PSScriptRoot ".." "apps" "mobile"

if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
    Write-Host "Flutter SDK not found in PATH." -ForegroundColor Yellow
    Write-Host "Install from https://docs.flutter.dev/get-started/install/windows"
    Write-Host "Then re-run: pnpm setup:mobile"
    exit 1
}

Push-Location $MobileDir
try {
    flutter pub get

    if (-not $SkipBuildRunner) {
        dart run build_runner build --delete-conflicting-outputs
    }

    Write-Host "Mobile app ready. Run: pnpm dev:mobile" -ForegroundColor Green
} finally {
    Pop-Location
}
