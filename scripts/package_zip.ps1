$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$zipPath = Join-Path $rootDir "ticket-booking-system.zip"

Write-Host "Packaging Ticket Booking System into $zipPath..." -ForegroundColor Cyan

if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
}

$tempDir = Join-Path $env:TEMP "ticket_booking_package_$(Get-Random)"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

$excludeFolders = @('node_modules', '.git', 'dist', '.vscode', '.idea')

Get-ChildItem -Path $rootDir -Recurse | Where-Object {
    $item = $_
    $skip = $false
    foreach ($ex in $excludeFolders) {
        if ($item.FullName -like "*\$ex\*" -or $item.FullName -like "*\$ex") {
            $skip = $true
            break
        }
    }
    -not $skip
} | ForEach-Object {
    $targetPath = $_.FullName.Replace($rootDir, $tempDir)
    if ($_.PSIsContainer) {
        New-Item -ItemType Directory -Path $targetPath -Force | Out-Null
    } else {
        $parent = Split-Path -Parent $targetPath
        if (-not (Test-Path $parent)) {
            New-Item -ItemType Directory -Path $parent -Force | Out-Null
        }
        Copy-Item -Path $_.FullName -Destination $targetPath -Force
    }
}

Compress-Archive -Path "$tempDir\*" -DestinationPath $zipPath -Force
Remove-Item -Path $tempDir -Recurse -Force

$zipSize = (Get-Item $zipPath).Length / 1MB
Write-Host "Created package: $zipPath ($([Math]::Round($zipSize, 2)) MB)" -ForegroundColor Green
