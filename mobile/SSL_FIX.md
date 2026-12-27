# SSL Certificate Fix - Development Mode

## Problème
L'erreur "unable to verify the first certificate" apparaît lors de la connexion au backend en développement. Cela est causé par:

1. **Avast Antivirus** (ou autre) intercepte le trafic HTTPS et injecte son propre certificat
2. **Node.js/Expo** ne reconnaît pas ce certificat comme fiable
3. Les requêtes HTTPS échouent avec une erreur de certificat

## Solution Appliquée

### Dans `mobile/src/services/api.ts`:
```typescript
// Désactive la vérification SSL en développement uniquement
if (__DEV__) {
  if (typeof process !== 'undefined' && process.env) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  }
}
```

### Configuration `.env`:
```env
EXPO_PUBLIC_API_URL=http://192.168.11.107:8082
```

### Backend `Dockerfile`:
Le certificat Avast est ajouté au truststore Java dans l'image runtime:
```dockerfile
COPY certs/avast-root.cer /tmp/avast-root.cer
RUN keytool -importcert -noprompt \
    -alias avast-web-mail-shield \
    -file /tmp/avast-root.cer \
    -cacerts \
    -storepass changeit
```

## Utilisation

1. **Redémarrer l'app avec cache clear:**
   ```bash
   cd mobile
   npx expo start -c
   ```

2. **Scanner le QR code** avec Expo Go

3. L'app devrait maintenant se connecter au backend sans erreur SSL

## ⚠️ Important - Production

**CETTE CONFIGURATION EST POUR LE DÉVELOPPEMENT UNIQUEMENT!**

Avant de déployer en production:
1. Supprimer `NODE_TLS_REJECT_UNAUTHORIZED` 
2. Utiliser des certificats SSL valides
3. Le code dans `api.ts` utilise `__DEV__` donc sera automatiquement désactivé en production

## Tests

Pour vérifier que ça fonctionne:
1. Ouvrir l'app mobile
2. Essayer de se connecter ou créer un compte
3. Vérifier les logs Expo (ne devrait plus montrer "unable to verify certificate")
4. Vérifier les logs backend: `docker logs project-backend-1`

## Alternative - Désinstaller Avast temporairement

Si vous ne voulez pas désactiver la vérification SSL:
1. Désactiver temporairement Avast Web Shield
2. Ou ajouter une exception pour localhost/192.168.x.x dans Avast
3. Redémarrer Expo

---
Créé le: 2026-12-21
Raison: Fix erreur "une erreur interne est survenue" causée par certificat SSL Avast
