# Install in a CLEAN copy — use when node_modules won't delete on Windows
# Run in a fresh PowerShell window (close Cursor first)
# Usage: .\scripts\fresh-install.ps1

$ErrorActionPreference = "Stop"
$source = Split-Path $PSScriptRoot -Parent
$target = Join-Path (Split-Path $source -Parent) "nsmq-platform-fresh"

Write-Host "Source: $source"
Write-Host "Target: $target"
Write-Host ""

Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

if (Test-Path $target) {
    Write-Host "Removing old fresh copy..."
    cmd /c "rmdir /s /q `"$target`"" 2>$null
}

New-Item -ItemType Directory -Path $target -Force | Out-Null

$items = @(
    "src", "supabase", "scripts", "public",
    "package.json", "tsconfig.json", "next.config.mjs",
    "postcss.config.mjs", "tailwind.config.ts", ".eslintrc.json",
    ".gitignore", ".env.local.example", "README.md"
)

foreach ($item in $items) {
    $from = Join-Path $source $item
    if (Test-Path $from) {
        Copy-Item $from (Join-Path $target $item) -Recurse -Force
        Write-Host "Copied $item"
    }
}

Set-Location $target
Write-Host ""
Write-Host "Installing in clean directory..."
npm install --no-audit --no-fund

if (-not (Test-Path "node_modules\next\package.json")) {
    throw "Install failed. Close antivirus briefly and retry."
}

Write-Host ""
Write-Host "Build check..."
npm run build

Write-Host ""
Write-Host "SUCCESS — work from the fresh copy:"
Write-Host "  cd $target"
Write-Host "  npm run dev"