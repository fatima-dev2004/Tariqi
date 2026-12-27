package ma.tariqi.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import ma.tariqi.alert.service.AlertService;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.security.AuthenticatedUser;
import ma.tariqi.report.service.ReportService;
import ma.tariqi.route.dto.RouteDtos.RoutePlanResponse;
import ma.tariqi.route.dto.RouteDtos.RouteRequest;
import ma.tariqi.route.service.RoutingService;
import ma.tariqi.traffic.dto.TrafficDtos.PlaceResult;
import ma.tariqi.traffic.service.PlaceService;
import ma.tariqi.traffic.service.TrafficService;
import ma.tariqi.traffic.service.WeatherService;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Outils mis à disposition du modèle : il interroge les vraies données de l'application
 * (trafic, signalements, alertes, itinéraires, parkings, météo) au lieu de les inventer.
 */
@Component
@RequiredArgsConstructor
public class AiTools {

    public record Context(AuthenticatedUser user, double latitude, double longitude, boolean positionKnown) {
    }

    public record Result(Object data, JsonNode attachment) {
    }

    private final ObjectMapper mapper;
    private final TrafficService trafficService;
    private final ReportService reportService;
    private final AlertService alertService;
    private final RoutingService routingService;
    private final PlaceService placeService;
    private final WeatherService weatherService;
    private final AppProperties props;

    public ArrayNode definitions() {
        ArrayNode tools = mapper.createArrayNode();
        tools.add(tool("get_traffic_summary",
                "Synthèse du trafic de la ville : pourcentages fluide/dense/bloqué si le flux temps réel est configuré, "
                        + "et nombre de signalements actifs par catégorie.", Map.of(), List.of()));
        tools.add(tool("get_nearby_incidents",
                "Signalements communautaires actifs (accidents, embouteillages, travaux...) autour d'une position. "
                        + "Sans coordonnées, utilise la position de l'utilisateur.",
                Map.of("latitude", num("Latitude"), "longitude", num("Longitude"),
                        "radius_m", num("Rayon de recherche en mètres (défaut 3000)")), List.of()));
        tools.add(tool("get_alerts", "Alertes actives autour de l'utilisateur, avec gravité et localisation.",
                Map.of("radius_m", num("Rayon en mètres (défaut 10000)")), List.of()));
        tools.add(tool("plan_route",
                "Calcule et compare des itinéraires vers une destination (rapide, équilibré, plus sûr) avec le moteur "
                        + "de routage. Fournir 'destination' (texte) ou 'destination_latitude'/'destination_longitude'.",
                Map.of("destination", str("Nom ou adresse de la destination, ex. 'Maarif, Casablanca'"),
                        "destination_latitude", num("Latitude de la destination"),
                        "destination_longitude", num("Longitude de la destination"),
                        "mode", Map.of("type", "string", "enum", List.of("CAR", "FOOT", "BIKE"),
                                "description", "Mode de transport (défaut CAR)")), List.of()));
        tools.add(tool("find_parkings",
                "Parkings à proximité d'un lieu (OpenStreetMap). Sans lieu, autour de l'utilisateur. "
                        + "La disponibilité en temps réel n'est pas connue.",
                Map.of("near", str("Lieu de recherche (texte), facultatif"),
                        "radius_m", num("Rayon en mètres (défaut 1500)")), List.of()));
        tools.add(tool("search_place", "Recherche un lieu ou une adresse et renvoie ses coordonnées.",
                Map.of("query", str("Texte à rechercher")), List.of("query")));
        tools.add(tool("get_weather", "Météo actuelle à la position de l'utilisateur.", Map.of(), List.of()));
        return tools;
    }

    public Result execute(String name, JsonNode input, Context ctx) {
        try {
            return switch (name) {
                case "get_traffic_summary" -> new Result(trafficService.summary(), null);
                case "get_nearby_incidents" -> new Result(reportService.nearby(ctx.user(),
                        input.path("latitude").asDouble(ctx.latitude()), input.path("longitude").asDouble(ctx.longitude()),
                        input.path("radius_m").asDouble(3000), null).stream().limit(15).toList(), null);
                case "get_alerts" -> new Result(alertService.list(ctx.user().id(), ctx.latitude(), ctx.longitude(),
                        input.path("radius_m").asDouble(10000), null, null).alerts().stream().limit(15).toList(), null);
                case "plan_route" -> planRoute(input, ctx);
                case "find_parkings" -> findParkings(input, ctx);
                case "search_place" -> new Result(placeService.search(input.path("query").asText(),
                        ctx.latitude(), ctx.longitude()).stream().limit(5).toList(), null);
                case "get_weather" -> new Result(weatherService.current(ctx.latitude(), ctx.longitude()), null);
                default -> new Result(Map.of("error", "Outil inconnu : " + name), null);
            };
        } catch (ApiException e) {
            // L'erreur est transmise au modèle, qui l'explique honnêtement à l'utilisateur
            return new Result(Map.of("error", e.getMessage(), "code", e.getCode()), null);
        }
    }

    private Result planRoute(JsonNode input, Context ctx) {
        double dLat;
        double dLng;
        String label;
        if (input.hasNonNull("destination_latitude") && input.hasNonNull("destination_longitude")) {
            dLat = input.path("destination_latitude").asDouble();
            dLng = input.path("destination_longitude").asDouble();
            label = input.path("destination").asText("Destination");
        } else {
            String q = input.path("destination").asText("");
            List<PlaceResult> found = placeService.search(q, ctx.latitude(), ctx.longitude());
            if (found.isEmpty()) {
                return new Result(Map.of("error", "Destination introuvable : " + q), null);
            }
            PlaceResult p = found.get(0);
            dLat = p.latitude();
            dLng = p.longitude();
            label = p.name();
        }
        String mode = input.path("mode").asText("CAR");
        RoutePlanResponse plan = routingService.plan(new RouteRequest(ctx.latitude(), ctx.longitude(), dLat, dLng,
                List.of("CAR", "FOOT", "BIKE").contains(mode) ? mode : "CAR"));

        // Version condensée pour le modèle (sans géométrie)
        List<Map<String, Object>> summary = plan.options().stream().map(o -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("option", o.label());
            m.put("duree_min", Math.round(o.durationSeconds() / 60.0));
            if (o.trafficDurationSeconds() != null) {
                m.put("duree_avec_trafic_min", Math.round(o.trafficDurationSeconds() / 60.0));
            }
            m.put("distance_km", Math.round(o.distanceMeters() / 100.0) / 10.0);
            m.put("congestion", o.congestionLevel() == null ? "inconnue (pas de flux temps réel)" : o.congestionLevel());
            m.put("incidents", o.incidentCount());
            m.put("score_securite", o.safetyScore());
            m.put("conditions", o.conditions());
            m.put("identique_a", o.sameAsKind());
            return m;
        }).toList();

        var recommended = plan.options().stream().filter(o -> "RECOMMANDE".equals(o.kind())).findFirst()
                .orElse(plan.options().get(0));
        ObjectNode att = mapper.createObjectNode();
        att.put("type", "ROUTE");
        att.put("destinationLabel", label);
        att.put("destinationLatitude", dLat);
        att.put("destinationLongitude", dLng);
        att.put("originLatitude", ctx.latitude());
        att.put("originLongitude", ctx.longitude());
        att.put("mode", plan.mode());
        att.put("kind", recommended.kind());
        att.put("label", recommended.label());
        att.put("durationSeconds", recommended.trafficDurationSeconds() != null
                ? recommended.trafficDurationSeconds() : recommended.durationSeconds());
        att.put("distanceMeters", recommended.distanceMeters());
        return new Result(Map.of("destination", label, "options", summary, "note", plan.note()), att);
    }

    private Result findParkings(JsonNode input, Context ctx) {
        double lat = ctx.latitude();
        double lng = ctx.longitude();
        String near = input.path("near").asText("");
        if (!near.isBlank()) {
            List<PlaceResult> found = placeService.search(near, lat, lng);
            if (!found.isEmpty()) {
                lat = found.get(0).latitude();
                lng = found.get(0).longitude();
            }
        }
        var list = placeService.parkings(lat, lng, (int) input.path("radius_m").asDouble(1500));
        var top = list.parkings().stream().limit(5).toList();
        ObjectNode att = mapper.createObjectNode();
        att.put("type", "PARKINGS");
        att.set("items", mapper.valueToTree(top));
        return new Result(Map.of("parkings", top, "source", list.source(), "note", list.note()),
                top.isEmpty() ? null : att);
    }

    private ObjectNode tool(String name, String description, Map<String, Object> properties, List<String> required) {
        ObjectNode t = mapper.createObjectNode();
        t.put("name", name);
        t.put("description", description);
        ObjectNode schema = mapper.createObjectNode();
        schema.put("type", "object");
        schema.set("properties", mapper.valueToTree(properties));
        if (!required.isEmpty()) {
            schema.set("required", mapper.valueToTree(required));
        }
        t.set("input_schema", schema);
        return t;
    }

    private static Map<String, Object> num(String d) {
        return Map.of("type", "number", "description", d);
    }

    private static Map<String, Object> str(String d) {
        return Map.of("type", "string", "description", d);
    }

    public String cityName() {
        return props.getCity().getName();
    }
}
