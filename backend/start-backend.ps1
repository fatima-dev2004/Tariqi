# Configuration de Java 17
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

# Affichage de la version de Java
Write-Host "Utilisation de Java:" -ForegroundColor Green
& "$env:JAVA_HOME\bin\java.exe" -version
Write-Host ""

# Chargement des variables d'environnement depuis .env
Write-Host "Chargement des variables d'environnement depuis .env..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim()
            [Environment]::SetEnvironmentVariable($key, $value, "Process")
            Write-Host "  $key configuré" -ForegroundColor Gray
        }
    }
    Write-Host "Variables d'environnement chargées avec succès!" -ForegroundColor Green
} else {
    Write-Host "Fichier .env non trouvé!" -ForegroundColor Red
    exit 1
}
Write-Host ""

Write-Host ""

# Démarrage de l'application Spring Boot
Write-Host "Démarrage de l'application TARIQI Backend..." -ForegroundColor Cyan
mvn spring-boot:run
