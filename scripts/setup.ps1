# One-shot setup for Windows — run in a FRESH PowerShell window (close Cursor terminals first)
# Usage: cd C:\Users\pnalh\nsmq-platform; .\scripts\setup.ps1

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

function Remove-NodeModules {
    if (-not (Test-Path node_modules)) { return }

    Write-Host "Removing node_modules (may take 1-2 min)..."
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
    Start-Sleep -Seconds 3

    # Method 1: cmd rmdir (fastest when it works)
    cmd /c "rmdir /s /q node_modules" 2>$null
    if (-not (Test-Path node_modules)) { return }

    # Method 2: robocopy mirror trick (handles locked/partial trees)
    $empty = Join-Path $env:TEMP "nsmq-empty-$(Get-Random)"
    New-Item -ItemType Directory -Path $empty -Force | Out-Null
    robocopy $empty node_modules /MIR /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
    Remove-Item $empty -Force -Recurse -ErrorAction SilentlyContinue
    Remove-Item node_modules -Force -Recurse -ErrorAction SilentlyContinue

    if (Test-Path node_modules) {
        throw "Could not delete node_modules. Close Cursor/VS Code, run 'taskkill /F /IM node.exe', then retry."
    }
}

Write-Host "=== NSMQ Platform Setup ==="

Remove-NodeModules

if (Test-Path package-lock.json) {
    Remove-Item package-lock.json -Force
}

Write-Host "Installing dependencies..."
npm install --no-audit --no-fund

if (-not (Test-Path "node_modules\next\package.json")) {
    throw "Next.js did not install. Retry after closing all other terminals."
}

Write-Host "Running build check..."
npm run build

Write-Host ""
Write-Host "Done! Start dev server: npm run dev"