param([switch]$CoreOnly)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if ($CoreOnly) {
        & docker compose up -d --build db backend
    } else {
        & docker compose up -d --build
    }
    if ($LASTEXITCODE -ne 0) { throw "Docker Compose a terminé avec le code $LASTEXITCODE" }
    & docker compose ps
} finally {
    Pop-Location
}
