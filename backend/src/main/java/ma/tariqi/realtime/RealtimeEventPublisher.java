package ma.tariqi.realtime;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.util.Map;

/** Publie un événement après le commit de la transaction courante (les clients relisent des données à jour). */
@Slf4j
@Component
@RequiredArgsConstructor
public class RealtimeEventPublisher {

    private final RealtimeWebSocketHandler handler;
    private final ObjectMapper mapper;

    public void publish(String type, Object payload) {
        String json;
        try {
            json = mapper.writeValueAsString(Map.of("type", type, "payload", payload, "at", Instant.now()));
        } catch (Exception e) {
            log.warn("Sérialisation de l'événement {} impossible", type, e);
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    handler.broadcast(json);
                }
            });
        } else {
            handler.broadcast(json);
        }
    }
}
