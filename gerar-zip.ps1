# Script para gerar QRmenu.zip excluindo node_modules e dist
# Funciona no Windows e macOS
# Uso: pwsh .\gerar-zip.ps1  (ou  powershell .\gerar-zip.ps1)

$projectDir  = $PSScriptRoot
$projectName = Split-Path $projectDir -Leaf
$zipPath     = Join-Path (Split-Path $projectDir -Parent) "$projectName.zip"
$excludeDirs = @("node_modules", "dist", ".git")
$excludeFiles = @("gerar-zip.ps1")

Write-Host ""
Write-Host "=== Gerando $projectName.zip ===" -ForegroundColor Cyan
Write-Host ""

if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
    Write-Host "[1/4] Zip anterior removido." -ForegroundColor Yellow
} else {
    Write-Host "[1/4] Nenhum zip anterior encontrado." -ForegroundColor DarkGray
}

Write-Host "[2/4] Coletando arquivos (excluindo: $($excludeDirs -join ', '))..." -ForegroundColor Cyan

$allFiles = Get-ChildItem $projectDir -Recurse -File -Force -ErrorAction SilentlyContinue | Where-Object {
    $path = $_.FullName
    $excluded = $false
    foreach ($dir in $excludeDirs) {
        if ($path -match "(\\|/)$dir(\\|/)") {
            $excluded = $true
            break
        }
    }
    if (-not $excluded) {
        foreach ($f in $excludeFiles) {
            if ($_.Name -eq $f) {
                $excluded = $true
                break
            }
        }
    }
    -not $excluded
}

$totalFiles = $allFiles.Count
Write-Host "     $totalFiles arquivos encontrados." -ForegroundColor DarkGray

Write-Host "[3/4] Compactando..." -ForegroundColor Cyan

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)

$count = 0
foreach ($file in $allFiles) {
    $relativePath = $file.FullName.Substring($projectDir.Length + 1)
    $entryName = $projectName + "/" + ($relativePath -replace '\\', '/')

    $entry = $zip.CreateEntry($entryName, [System.IO.Compression.CompressionLevel]::Optimal)
    $entryStream = $entry.Open()
    $fileStream = [System.IO.File]::OpenRead($file.FullName)
    $fileStream.CopyTo($entryStream)
    $fileStream.Close()
    $entryStream.Close()

    $count++
    if ($count % 50 -eq 0) {
        Write-Host "     $count / $totalFiles arquivos..." -ForegroundColor DarkGray
    }
}

$zip.Dispose()

Write-Host "[4/4] Validando zip..." -ForegroundColor Cyan

$zipCheck = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$zipEntries = $zipCheck.Entries
$zipFolders = $zipEntries | ForEach-Object { ($_.FullName -split '/')[0..1] -join '/' } | Sort-Object -Unique
$zipCheck.Dispose()

$sizeMB = [math]::Round((Get-Item $zipPath).Length / 1MB, 2)

Write-Host ""
Write-Host "Zip criado com sucesso!" -ForegroundColor Green
Write-Host "  Arquivo:  $zipPath" -ForegroundColor Green
Write-Host "  Tamanho:  $sizeMB MB" -ForegroundColor Green
Write-Host "  Arquivos: $($zipEntries.Count)" -ForegroundColor Green
Write-Host ""
Write-Host "Pastas no zip:" -ForegroundColor Cyan
$zipFolders | ForEach-Object { Write-Host "  $_" -ForegroundColor White }
Write-Host ""
