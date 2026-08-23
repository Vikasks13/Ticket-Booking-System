# Convenience PowerShell script to execute backend concurrency stress test

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path (Split-Path -Parent $scriptDir) "backend"

Set-Location $backendDir
Write-Host "⚡ Running 20-Parallel Requests Concurrency Test in $backendDir..." -ForegroundColor Cyan
npm run test:concurrency
