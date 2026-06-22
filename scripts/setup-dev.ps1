# Shop OS — local dev setup (Windows)
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

Write-Host "Shop OS dev setup" -ForegroundColor Cyan

# 1. Env files
$envCopies = @(
    @{ Example = ".env.example"; Target = ".env" },
    @{ Example = "apps\api\.env.example"; Target = "apps\api\.env" },
    @{ Example = "apps\web\.env.local.example"; Target = "apps\web\.env.local" }
)

foreach ($pair in $envCopies) {
    $example = Join-Path $Root $pair.Example
    $target = Join-Path $Root $pair.Target
    if (-not (Test-Path $target)) {
        Copy-Item $example $target
        Write-Host "Created $($pair.Target)" -ForegroundColor Green
    } else {
        Write-Host "Exists $($pair.Target)" -ForegroundColor DarkGray
    }
}

Write-Host ""
Write-Host "Dev OTP: 123456 (DEV_OTP in apps/api/.env)" -ForegroundColor Yellow
Write-Host "Optional: MSG91_*, RAZORPAY_* in apps/api/.env" -ForegroundColor DarkGray

# 2. Postgres via Docker
$docker = Get-Command docker -ErrorAction SilentlyContinue
if (-not $docker) {
    $dockerExe = "C:\Program Files\Docker\Docker\resources\bin\docker.exe"
    if (Test-Path $dockerExe) { $docker = $dockerExe }
}

if ($docker) {
    Write-Host ""
    Write-Host "Starting Postgres (docker compose)..." -ForegroundColor Cyan
    Push-Location $Root
    & $docker compose up -d
    Pop-Location
    Start-Sleep -Seconds 5
    Write-Host "Running migrations + seed..." -ForegroundColor Cyan
    Push-Location $Root
    npm run db:migrate
    npm run db:seed
    Pop-Location
} else {
    Write-Host ""
    Write-Host "Docker not found — install Docker Desktop, then run:" -ForegroundColor Yellow
    Write-Host "  npm run db:up && npm run db:migrate && npm run db:seed"
}

Write-Host ""
Write-Host "Start servers (two terminals):" -ForegroundColor Cyan
Write-Host "  npm run dev:api   # http://localhost:3000"
Write-Host "  npm run dev:web   # http://localhost:3001"
