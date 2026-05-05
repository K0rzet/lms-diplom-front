# Сборка/запуск Android через Tauri CLI с корректным PATH (cargo) и JAVA_HOME.
# Терминал Cursor/VS Code часто не видит cargo до перезапуска – PATH берётся из системы заново.

param(
    [switch] $Dev,
    [switch] $Apk,
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]] $RemainingArgs
)

$ErrorActionPreference = "Stop"

$machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
$env:Path = "$machinePath;$userPath"

$cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
if (Test-Path $cargoBin) {
    $env:Path = "$cargoBin;$env:Path"
}

if (-not $env:JAVA_HOME) {
    $jbrCandidates = @(
        "C:\Program Files\Android\Android Studio\jbr",
        "${env:ProgramFiles}\Android\Android Studio\jbr"
    )
    foreach ($p in $jbrCandidates) {
        if (Test-Path $p) {
            $env:JAVA_HOME = $p
            break
        }
    }
}

if (-not $env:ANDROID_HOME -and $env:LOCALAPPDATA) {
    $sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
    if (Test-Path $sdk) {
        $env:ANDROID_HOME = $sdk
    }
}

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

if ($Dev) {
    Write-Host ">> npx tauri android dev $($RemainingArgs -join ' ')" -ForegroundColor Cyan
    if ($RemainingArgs.Count -eq 0) {
        & npx tauri android dev
    }
    else {
        & npx tauri android dev @RemainingArgs
    }
    exit $LASTEXITCODE
}

$buildArgs = @("android", "build")
if ($Apk) {
    $buildArgs += "--apk"
}
if ($RemainingArgs.Count -gt 0) {
    $buildArgs += $RemainingArgs
}

Write-Host ">> npx tauri $($buildArgs -join ' ')" -ForegroundColor Cyan
& npx tauri @buildArgs
exit $LASTEXITCODE
