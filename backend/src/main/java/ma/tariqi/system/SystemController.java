package ma.tariqi.system;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.mail.MailService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/** Expose l'état réel des intégrations, affiché par l'application mobile (jamais simulé). */
@Tag(name = "Système")
@RestController
@RequestMapping("/api/system")
@RequiredArgsConstructor
public class SystemController {

    private final AppProperties props;
    private final MailService mailService;

    public record IntegrationState(boolean configured, String provider, String detail) {
    }

    @Operation(summary = "État des intégrations externes")
    @GetMapping("/integrations")
    public Map<String, Object> integrations() {
        var i = props.getIntegrations();
        Map<String, IntegrationState> states = new LinkedHashMap<>();
        states.put("routing", new IntegrationState(true, "OSRM (OpenStreetMap)", i.getRouting().getCarUrl()));
        states.put("geocoding", new IntegrationState(true, "Nominatim (OpenStreetMap)", i.getGeocoding().getNominatimUrl()));
        states.put("parkings", new IntegrationState(true, "Overpass (OpenStreetMap)", "Emplacements, sans disponibilité temps réel"));
        states.put("weather", new IntegrationState(true, "Open-Meteo", i.getWeather().getUrl()));
        states.put("liveTraffic", new IntegrationState(i.getTraffic().isConfigured(), "TomTom Traffic Flow",
                i.getTraffic().isConfigured() ? "Flux temps réel actif" : "TOMTOM_API_KEY manquante"));
        states.put("ai", new IntegrationState(i.getAi().isConfigured(), "Anthropic",
                i.getAi().isConfigured() ? i.getAi().getModel() : "ANTHROPIC_API_KEY manquante"));
        states.put("mail", new IntegrationState(mailService.isConfigured(), "SMTP",
                mailService.isConfigured() ? "Envoi d'emails actif" : "MAIL_HOST manquant"));
        states.put("push", new IntegrationState(i.getPush().isEnabled(), "Expo Push", i.getPush().getExpoUrl()));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("city", Map.of("name", props.getCity().getName(), "latitude", props.getCity().getLatitude(),
                "longitude", props.getCity().getLongitude()));
        out.put("integrations", states);
        return out;
    }
}
