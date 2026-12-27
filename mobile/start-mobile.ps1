# Script de démarrage pour l'application mobile TARIQI
# Configure Node.js pour ignorer les erreurs SSL en développement (Avast)

Write-Host "Démarrage de l'application mobile TARIQI..." -ForegroundColor Cyan
Write-Host ""

# Désactiver la vérification SSL pour Node.js (développement uniquement)
$env:NODE_TLS_REJECT_UNAUTHORIZED = "0"

Write-Host "⚠️  Vérification SSL désactivée pour le développement" -ForegroundColor Yellow
Write-Host "   (Nécessaire à cause du certificat Avast)" -ForegroundColor Gray
Write-Host ""

# Démarrer Expo avec cache clear
Write-Host "Démarrage d'Expo Metro Bundler..." -ForegroundColor Green
npm start -- --clear
