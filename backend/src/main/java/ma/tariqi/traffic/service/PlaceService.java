package ma.tariqi.traffic.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.util.GeoUtils;
import ma.tariqi.common.util.TtlCache;
import ma.tariqi.traffic.dto.TrafficDtos.*;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * Recherche de lieux (Nominatim / OpenStreetMap) et parkings (Overpass API / OpenStreetMap).
 * Respecte la politique d'usage de Nominatim : User-Agent identifié, cache, requêtes limitées.
 */
@Slf4j
@Service
public class PlaceService {

    private final RestClient client;
    private final AppProperties props;
    private final TtlCache<String, List<PlaceResult>> searchCache = new TtlCache<>(Duration.ofMinutes(30), 500);
    private final TtlCache<String, ParkingList> parkingCache = new TtlCache<>(Duration.ofMinutes(10), 200);

    public PlaceService(RestClient.Builder builder, AppProperties props) {
        this.props = props;
        this.client = builder.defaultHeader("User-Agent", props.getIntegrations().getGeocoding().getUserAgent())
                .defaultHeader("Accept-Language", "fr").build();
    }

    public List<PlaceResult> search(String query, Double lat, Double lng) {
        String q = query == null ? "" : query.trim();
        if (q.length() < 2) {
            return List.of();
        }
        var city = props.getCity();
        String key = q.toLowerCase(Locale.ROOT);
        List<PlaceResult> raw = searchCache.get(key, () -> {
            try {
                JsonNode arr = client.get().uri(props.getIntegrations().getGeocoding().getNominatimUrl()
                                + "/search?format=jsonv2&addressdetails=0&limit=10&countrycodes=ma&q={q}"
                                + "&viewbox={w},{n},{e},{s}&bounded=0",
                        q, city.getBboxWest(), city.getBboxNorth(), city.getBboxEast(), city.getBboxSouth())
                        .retrieve().body(JsonNode.class);
                List<PlaceResult> out = new ArrayList<>();
                if (arr != null) {
                    arr.forEach(n -> {
                        String display = n.path("display_name").asText("");
                        String name = n.path("name").asText("");
                        if (name.isBlank()) {
                            name = display.contains(",") ? display.substring(0, display.indexOf(',')) : display;
                        }
                        out.add(new PlaceResult(n.path("osm_type").asText() + n.path("osm_id").asText(), name,
                                display, n.path("lat").asDouble(), n.path("lon").asDouble(),
                                n.path("type").asText(null), null));
                    });
                }
                return out;
            } catch (Exception e) {
                log.warn("Nominatim indisponible : {}", e.getMessage());
                throw ApiException.upstream("de recherche de lieux (Nominatim)");
            }
        });
        if (lat == null || lng == null) {
            return raw;
        }
        return raw.stream()
                .map(p -> new PlaceResult(p.id(), p.name(), p.address(), p.latitude(), p.longitude(), p.type(),
                        (double) Math.round(GeoUtils.haversine(lat, lng, p.latitude(), p.longitude()))))
                .sorted(Comparator.comparing(PlaceResult::distanceMeters))
                .toList();
    }

    public PlaceResult reverse(double lat, double lng) {
        try {
            JsonNode n = client.get().uri(props.getIntegrations().getGeocoding().getNominatimUrl()
                            + "/reverse?format=jsonv2&zoom=17&lat={lat}&lon={lng}", lat, lng)
                    .retrieve().body(JsonNode.class);
            if (n == null || n.has("error")) {
                throw ApiException.notFound("Adresse");
            }
            JsonNode a = n.path("address");
            String shortName = firstNonBlank(a.path("road").asText(null), a.path("suburb").asText(null),
                    n.path("name").asText(null), n.path("display_name").asText());
            String area = firstNonBlank(a.path("suburb").asText(null), a.path("city_district").asText(null),
                    a.path("city").asText(null), "");
            String label = area.isBlank() || area.equals(shortName) ? shortName : shortName + ", " + area;
            return new PlaceResult(n.path("osm_type").asText() + n.path("osm_id").asText(), label,
                    n.path("display_name").asText(), lat, lng, n.path("type").asText(null), 0.0);
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Géocodage inverse indisponible : {}", e.getMessage());
            throw ApiException.upstream("de géocodage (Nominatim)");
        }
    }

    /** Parkings OpenStreetMap autour d'un point. La disponibilité en temps réel n'est pas fournie par OSM. */
    public ParkingList parkings(double lat, double lng, int radius) {
        int r = Math.min(Math.max(radius, 200), 5_000);
        String key = String.format(Locale.ROOT, "%.3f,%.3f,%d", lat, lng, r);
        return parkingCache.get(key, () -> {
            String query = String.format(Locale.ROOT,
                    "[out:json][timeout:20];(node[\"amenity\"=\"parking\"](around:%d,%.6f,%.6f);"
                            + "way[\"amenity\"=\"parking\"](around:%d,%.6f,%.6f););out center 60;",
                    r, lat, lng, r, lat, lng);
            try {
                JsonNode root = client.post().uri(props.getIntegrations().getOverpass().getUrl())
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .body("data=" + java.net.URLEncoder.encode(query, java.nio.charset.StandardCharsets.UTF_8))
                        .retrieve().body(JsonNode.class);
                List<ParkingResult> out = new ArrayList<>();
                if (root != null) {
                    for (JsonNode el : root.path("elements")) {
                        double plat = el.has("lat") ? el.path("lat").asDouble() : el.path("center").path("lat").asDouble();
                        double plng = el.has("lon") ? el.path("lon").asDouble() : el.path("center").path("lon").asDouble();
                        JsonNode tags = el.path("tags");
                        if ("private".equals(tags.path("access").asText())) {
                            continue;
                        }
                        Integer capacity = tags.path("capacity").asText("").matches("\\d+")
                                ? Integer.valueOf(tags.path("capacity").asText()) : null;
                        out.add(new ParkingResult(el.path("type").asText() + el.path("id").asText(),
                                tags.path("name").asText("Parking"), plat, plng, capacity,
                                tags.path("fee").asText(null), tags.path("access").asText(null),
                                tags.path("parking").asText(null),
                                Math.round(GeoUtils.haversine(lat, lng, plat, plng)), "INCONNUE"));
                    }
                }
                out.sort(Comparator.comparingDouble(ParkingResult::distanceMeters));
                return new ParkingList(out.size() > 40 ? out.subList(0, 40) : out, "OpenStreetMap (Overpass)",
                        "Emplacements issus d'OpenStreetMap. La disponibilité des places en temps réel n'est pas connue.");
            } catch (Exception e) {
                log.warn("Overpass indisponible : {}", e.getMessage());
                throw ApiException.upstream("de recherche de parkings (Overpass)");
            }
        });
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v;
            }
        }
        return "";
    }
}
