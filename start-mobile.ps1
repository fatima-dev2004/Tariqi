param(
    [string]$PcIp,
    [int]$Port = 8093,
    [switch]$Clear
)
$ErrorActionPreference = 'Stop'
if (-not $PcIp) {
    $interfaces = & node -e "const n=require('os').networkInterfaces();const v=(n['Wi-Fi']||[]).find(x=>x.family==='IPv4'&&!x.internal);if(v)process.stdout.write(v.address)"
    if ($LASTEXITCODE -ne 0 -or -not $interfaces) {
        throw 'Adresse Wi-Fi introuvable. Utilisez .\start-mobile.ps1 -PcIp 192.168.x.x'
    }
    $PcIp = $interfaces.Trim()
}
$oldApi = $env:EXPO_PUBLIC_API_URL
$oldHost = $env:REACT_NATIVE_PACKAGER_HOSTNAME
$oldCa = $env:NODE_USE_SYSTEM_CA
Push-Location (Join-Path $PSScriptRoot 'mobile')
try {
    if (-not (Test-Path 'node_modules')) { throw 'Dans mobile, lancez npm ci avant de démarrer.' }
    $env:EXPO_PUBLIC_API_URL = "http://${PcIp}:8082"
    $env:REACT_NATIVE_PACKAGER_HOSTNAME = $PcIp
    $env:NODE_USE_SYSTEM_CA = '1'
    Write-Host "API locale : $env:EXPO_PUBLIC_API_URL"
    $expoArgs = @('expo','start','--lan','--port',"$Port")
    if ($Clear) { $expoArgs += '--clear' }
    & npx.cmd @expoArgs
    if ($LASTEXITCODE -ne 0) { throw "Expo a terminé avec le code $LASTEXITCODE" }
} finally {
    Pop-Location
    $env:EXPO_PUBLIC_API_URL = $oldApi
    $env:REACT_NATIVE_PACKAGER_HOSTNAME = $oldHost
    $env:NODE_USE_SYSTEM_CA = $oldCa
}
