# TARIQI

Projet regroupé dans un seul dossier.

- `mobile/` contient l’application Expo et React Native.
- `backend/` contient l’API Java.
- `ai-service/` contient le service de classification.
- `docker-compose.yml` lance PostgreSQL/PostGIS et les services.

## Démarrage sous Windows

Ouvrir ce dossier dans VS Code et démarrer Docker Desktop.

Terminal 1

```powershell
.\start-backend.ps1
```

Pour démarrer uniquement la base et l’API

```powershell
.\start-backend.ps1 -CoreOnly
```

Terminal 2

```powershell
.\start-mobile.ps1
```

Le script utilise l’adresse IPv4 de l’interface Wi-Fi du PC. Connecter l’iPhone au même réseau et scanner le QR dans Expo Go. Si Expo demande une connexion, lancer `npx expo login` dans `mobile/` avec le compte Expo utilisé sur l’iPhone.

Si le port est déjà occupé, arrêter l’ancien Metro avec Ctrl+C ou choisir un autre port

```powershell
.\start-mobile.ps1 -Port 8094
```

Pour installer les dépendances si nécessaire

```powershell
cd mobile
npm ci
```

Pour vérifier les services

```powershell
docker compose ps
Invoke-WebRequest 'http://127.0.0.1:8082/api/system/integrations' -UseBasicParsing | Select-Object StatusCode
```

## Données et configuration

Le nom Compose `tariqi-check-20261220213802` est conservé pour réutiliser les volumes de cette installation. Ne pas lancer `docker compose down -v` si vous voulez conserver les données.

Les fichiers `.env` locaux ont été conservés. Garder ces fichiers privés et ne pas les publier. La configuration mobile peut être adaptée au lancement avec `-PcIp 192.168.x.x`.
