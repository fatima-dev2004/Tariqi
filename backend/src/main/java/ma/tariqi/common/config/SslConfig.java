package ma.tariqi.common.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;
import javax.net.ssl.*;
import java.security.KeyManagementException;
import java.security.NoSuchAlgorithmException;
import java.security.cert.X509Certificate;

/**
 * Configuration SSL pour le développement.
 * ⚠️ UNIQUEMENT pour résoudre le problème de certificat Avast en développement.
 * NE JAMAIS utiliser en production !
 */
@Slf4j
@Configuration
@ConditionalOnProperty(
    value = "ssl.verification.disabled",
    havingValue = "true",
    matchIfMissing = false
)
public class SslConfig {

    @PostConstruct
    public void disableSslVerification() {
        log.warn("⚠️  DÉSACTIVATION DE LA VÉRIFICATION SSL - MODE DÉVELOPPEMENT UNIQUEMENT ⚠️");
        log.warn("Cette configuration NE DOIT PAS être utilisée en production!");
        
        try {
            // Créer un TrustManager qui accepte tous les certificats
            TrustManager[] trustAllCerts = new TrustManager[]{
                new X509TrustManager() {
                    public X509Certificate[] getAcceptedIssuers() {
                        return null;
                    }
                    public void checkClientTrusted(X509Certificate[] certs, String authType) {
                    }
                    public void checkServerTrusted(X509Certificate[] certs, String authType) {
                    }
                }
            };

            // Installer le TrustManager qui accepte tout
            SSLContext sc = SSLContext.getInstance("SSL");
            sc.init(null, trustAllCerts, new java.security.SecureRandom());
            HttpsURLConnection.setDefaultSSLSocketFactory(sc.getSocketFactory());

            // Créer un HostnameVerifier qui accepte tous les noms d'hôtes
            HostnameVerifier allHostsValid = (hostname, session) -> true;
            HttpsURLConnection.setDefaultHostnameVerifier(allHostsValid);

            log.info("✓ Vérification SSL désactivée pour résoudre le problème de certificat Avast");
            
        } catch (NoSuchAlgorithmException | KeyManagementException e) {
            log.error("Erreur lors de la désactivation de la vérification SSL", e);
        }
    }
}
