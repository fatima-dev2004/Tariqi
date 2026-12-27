package ma.tariqi.common.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Journalise clairement l'état des intégrations externes au démarrage. */
@Slf4j
@Component
@RequiredArgsConstructor
public class StartupValidator {

    private final AppProperties props;

    @EventListener(ApplicationReadyEvent.class)
    public void logIntegrations() {
        log.info("=== TARIQI - état des intégrations ===");
        log.info("Routage OSRM (voiture)  : {}", props.getIntegrations().getRouting().getCarUrl());
        log.info("Trafic temps réel TomTom: {}", props.getIntegrations().getTraffic().isConfigured()
                ? "CONFIGURÉ" : "NON CONFIGURÉ (TOMTOM_API_KEY manquante) - seules les données communautaires seront affichées");
        
        String aiProvider = props.getIntegrations().getAi().getProvider();
        String providerDisplay = "openai".equalsIgnoreCase(aiProvider) ? "OpenAI" : "Anthropic";
        String keyName = "openai".equalsIgnoreCase(aiProvider) ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
        
        log.info("Assistant IA ({}): {}", providerDisplay, props.getIntegrations().getAi().isConfigured()
                ? "CONFIGURÉ (modèle " + props.getIntegrations().getAi().getModel() + ")"
                : "NON CONFIGURÉ (" + keyName + " manquante)");
    }
}
