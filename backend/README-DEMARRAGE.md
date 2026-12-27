# Guide de Démarrage - TARIQI Backend

## ✅ Prérequis Installés

- **Java 17** (Eclipse Temurin) - Installé dans : `C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot`
- **Maven** - Pour la compilation et le démarrage de l'application
- **Docker** - Pour la base de données PostgreSQL avec PostGIS
- **PostgreSQL 15 avec PostGIS 3.3** - Conteneur Docker configuré

## 🚀 Démarrage Rapide

### 1. Démarrer la Base de Données

La base de données PostgreSQL avec PostGIS est déjà configurée dans Docker :

```powershell
docker compose up -d
```

Vérifier que la base de données est en cours d'exécution :

```powershell
docker ps | Select-String "tariqi-postgres"
```

La base de données est accessible sur :
- **Host** : localhost
- **Port** : 5433
- **Database** : tariqi
- **Username** : tariqi
- **Password** : (voir le fichier `.env`)

### 2. Démarrer l'Application Backend

Utilisez le script PowerShell fourni qui configure automatiquement Java 17 et charge les variables d'environnement :

```powershell
.\start-backend.ps1
```

L'application démarrera sur **http://localhost:8080**

### 3. Vérifier le Démarrage

Une fois l'application démarrée, vous verrez :
```
Started TariqiApplication in XX.XXX seconds
```

Vérifier la santé de l'application :

```powershell
Invoke-WebRequest -Uri http://localhost:8080/actuator/health -UseBasicParsing
```

### 4. Accéder à la Documentation API

L'interface Swagger UI est disponible à :
- **http://localhost:8080/swagger-ui.html**

La documentation OpenAPI JSON :
- **http://localhost:8080/v3/api-docs**

## 📁 Configuration

Les variables d'environnement sont définies dans le fichier `.env` à la racine du projet.

Variables principales :
- `DB_URL` : URL de connexion à PostgreSQL
- `DB_USERNAME` / `DB_PASSWORD` : Identifiants de la base de données
- `JWT_SECRET` : Secret pour les tokens JWT (minimum 32 caractères)
- `PUBLIC_BASE_URL` : URL publique du backend
- `OPENAI_API_KEY` : Clé API pour l'assistant IA

## 🛠️ Commandes Utiles

### Maven

```powershell
# Compiler le projet
mvn clean compile

# Exécuter les tests
mvn test

# Créer le package JAR
mvn package

# Nettoyer le projet
mvn clean
```

### Docker

```powershell
# Arrêter la base de données
docker compose down

# Voir les logs de la base de données
docker logs tariqi-postgres

# Redémarrer la base de données
docker compose restart
```

## 🐛 Résolution de Problèmes

### Erreur de compilation avec Lombok
✅ **Résolu** : Le projet utilise maintenant Java 17 (configuré automatiquement par `start-backend.ps1`)

### La base de données ne démarre pas
Vérifier les logs Docker :
```powershell
docker logs tariqi-postgres
```

### Port 5433 déjà utilisé
Modifier le port dans `docker-compose.yml` et `.env` (variable `DB_URL`)

### L'application ne trouve pas JWT_SECRET
Vérifier que le fichier `.env` contient bien la variable `JWT_SECRET` avec au moins 32 caractères.

## 📊 État des Services

Après le démarrage, les services suivants sont actifs :

| Service | URL | Description |
|---------|-----|-------------|
| API Backend | http://localhost:8080 | API REST principale |
| Swagger UI | http://localhost:8080/swagger-ui.html | Documentation interactive |
| Health Check | http://localhost:8080/actuator/health | Vérification de santé |
| PostgreSQL | localhost:5433 | Base de données avec PostGIS |

## 🎯 Prochaines Étapes

1. Configurer un compte administrateur dans `.env` (ADMIN_EMAIL / ADMIN_PASSWORD)
2. Ajouter une clé API TomTom pour le trafic en temps réel (TOMTOM_API_KEY)
3. Tester les endpoints via Swagger UI
4. Vérifier les migrations Flyway dans les logs

## 📝 Notes

- L'application utilise Flyway pour gérer les migrations de base de données
- Les migrations sont appliquées automatiquement au démarrage
- Le schéma PostGIS est créé lors de la première migration
- Un compte administrateur peut être créé automatiquement au premier démarrage
