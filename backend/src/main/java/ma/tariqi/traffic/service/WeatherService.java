package ma.tariqi.traffic.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.util.TtlCache;
import ma.tariqi.traffic.dto.TrafficDtos.WeatherResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

/** Météo courante via Open-Meteo (gratuit, sans clé). */
@Slf4j
@Service
public class WeatherService {

    private final RestClient client;
    private final AppProperties props;
    private final TtlCache<String, WeatherResponse> cache = new TtlCache<>(Duration.ofMinutes(15), 200);

    public WeatherService(RestClient.Builder builder, AppProperties props) {
        this.client = builder.build();
        this.props = props;
    }

    public WeatherResponse current(double lat, double lng) {
        String key = String.format(Locale.ROOT, "%.2f,%.2f", lat, lng);
        return cache.get(key, () -> {
            try {
                JsonNode root = client.get().uri(props.getIntegrations().getWeather().getUrl()
                                + "?latitude={lat}&longitude={lng}&current=temperature_2m,weather_code&timezone=auto",
                        lat, lng).retrieve().body(JsonNode.class);
                JsonNode c = root == null ? null : root.path("current");
                if (c == null || c.isMissingNode()) {
                    throw ApiException.upstream("météo (Open-Meteo)");
                }
                int code = c.path("weather_code").asInt();
                return new WeatherResponse(c.path("temperature_2m").asDouble(), code, describe(code), icon(code),
                        Instant.now(), "Open-Meteo");
            } catch (ApiException e) {
                throw e;
            } catch (Exception e) {
                log.warn("Open-Meteo indisponible : {}", e.getMessage());
                throw ApiException.upstream("météo (Open-Meteo)");
            }
        });
    }

    static String describe(int code) {
        if (code == 0) return "Ciel dégagé";
        if (code <= 3) return "Partiellement nuageux";
        if (code == 45 || code == 48) return "Brouillard";
        if (code >= 51 && code <= 57) return "Bruine";
        if (code >= 61 && code <= 67) return "Pluie";
        if (code >= 71 && code <= 77) return "Neige";
        if (code >= 80 && code <= 82) return "Averses";
        if (code >= 95) return "Orage";
        return "Conditions variables";
    }

    static String icon(int code) {
        if (code == 0) return "sunny";
        if (code <= 3) return "partly-sunny";
        if (code == 45 || code == 48) return "cloudy";
        if (code >= 71 && code <= 77) return "snow";
        if (code >= 95) return "thunderstorm";
        if (code >= 51) return "rainy";
        return "cloudy";
    }
}
