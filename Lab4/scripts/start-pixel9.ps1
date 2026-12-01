$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$sdkRoot = $env:ANDROID_HOME
if (-not $sdkRoot) { $sdkRoot = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$adbPath = Join-Path $sdkRoot 'platform-tools\adb.exe'
$emulatorPath = Join-Path $sdkRoot 'emulator\emulator.exe'
if (-not (Test-Path -LiteralPath $adbPath) -or -not (Test-Path -LiteralPath $emulatorPath)) {
    throw 'Android SDK not found. Set ANDROID_HOME to your SDK directory.'
}

# Reuse a running Pixel_9. Do not start a second copy or change the original AVD data.
$devices = & $adbPath devices
foreach ($line in $devices) {
    if ($line -match '^(emulator-\d+)\s+device') {
        $deviceSerial = $Matches[1]
        $avdName = (& $adbPath -s $deviceSerial emu avd name | Select-Object -First 1).Trim()
        if ($avdName -eq 'Pixel_9') {
            Write-Output "Pixel_9 is already running: $deviceSerial"
            exit 0
        }
    }
}

# The original Pixel_9 data had a SettingsProvider boot failure. This separate
# persistent disk keeps the original data intact and reuses the verified lab runtime.
$runtimeDirectory = Join-Path $projectRoot 'artifacts\pixel9-runtime'
New-Item -ItemType Directory -Force -Path $runtimeDirectory | Out-Null
$arguments = @(
    '-avd', 'Pixel_9',
    '-data', ('"{0}"' -f (Join-Path $runtimeDirectory 'userdata.img')),
    '-cache', ('"{0}"' -f (Join-Path $runtimeDirectory 'cache.img')),
    '-no-snapshot', '-no-boot-anim'
)
$pixelProcess = Start-Process -FilePath $emulatorPath -ArgumentList $arguments -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru
Write-Output "Started Pixel_9 with the lab data disk. Process: $($pixelProcess.Id)"
