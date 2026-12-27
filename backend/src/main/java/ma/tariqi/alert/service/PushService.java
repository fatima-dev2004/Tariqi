package ma.tariqi.alert.service;

import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Envoi de notifications push via le service Expo Push (aucune clé requise pour Expo Go). */
@Slf4j
@Service
public class PushService {

    private final RestClient client;
    private final AppProperties.Push cfg;

    public PushService(RestClient.Builder builder, AppProperties props) {
        this.cfg = props.getIntegrations().getPush();
        this.client = builder.build();
    }

    @Async
    public void send(List<String> tokens, String title, String body, Map<String, Object> data) {
        if (!cfg.isEnabled() || tokens.isEmpty()) {
            return;
        }
        List<Map<String, Object>> messages = new ArrayList<>();
        for (String token : tokens) {
            if (token != null && token.startsWith("ExponentPushToken")) {
                messages.add(Map.of("to", token, "title", title, "body", body, "data", data,
                        "sound", "default", "priority", "high", "channelId", "alerts"));
            }
        }
        // L'API Expo accepte jusqu'à 100 messages par requête
        for (int i = 0; i < messages.size(); i += 100) {
            try {
                client.post().uri(cfg.getExpoUrl()).contentType(MediaType.APPLICATION_JSON)
                        .body(messages.subList(i, Math.min(i + 100, messages.size())))
                        .retrieve().toBodilessEntity();
            } catch (Exception e) {
                log.warn("Échec d'envoi des notifications push Expo : {}", e.getMessage());
            }
        }
    }
}
