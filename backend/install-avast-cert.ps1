# Script pour installer le certificat Avast dans Java 17
# DOIT ÊTRE EXÉCUTÉ EN TANT QU'ADMINISTRATEUR

$javaHome = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot"
$certFile = "certs\avast-root.cer"

Write-Host "Installation du certificat Avast dans Java 17..." -ForegroundColor Cyan

if (Test-Path $certFile) {
    & "$javaHome\bin\keytool.exe" -importcert -noprompt `
        -alias avast-web-mail-shield `
        -file $certFile `
        -cacerts `
        -storepass changeit
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Certificat Avast installé avec succès!" -ForegroundColor Green
    } else {
        Write-Host "✗ Erreur lors de l'installation" -ForegroundColor Red
    }
} else {
    Write-Host "✗ Fichier certificat non trouvé: $certFile" -ForegroundColor Red
}
