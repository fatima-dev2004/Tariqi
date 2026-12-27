package ma.tariqi.route.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.util.GeoUtils;
import ma.tariqi.report.entity.Signalement;
import ma.tariqi.report.repository.SignalementRepository;
import ma.tariqi.route.dto.RouteDtos.*;
import ma.tariqi.route.entity.RouteKind;
import ma.tariqi.route.entity.TravelMode;
import ma.tariqi.traffic.dto.TrafficDtos.RouteCongestion;
import ma.tariqi.traffic.service.TrafficService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

/** Calcul et comparaison d'itinéraires à partir du moteur OSRM (OpenStreetMap). */
@Slf4j
@Service
public class RoutingService {

    private static final double INCIDENT_BUFFER_M = 60;

    private final RestClient client;
    private final AppProperties props;
    private final SignalementRepository reports;
    private final TrafficService trafficService;

    public RoutingService(RestClient.Builder builder, AppProperties props, SignalementRepository reports,
                          TrafficService trafficService) {
        this.client = builder.defaultHeader("User-Agent", props.getIntegrations().getGeocoding().getUserAgent()).build();
        this.props = props;
        this.reports = reports;
        this.trafficService = trafficService;
    }

    private record OsrmRoute(double duration, double distance, List<double[]> coords, List<RouteStep> steps) {
    }

    @Transactional(readOnly = true)
    public RoutePlanResponse plan(RouteRequest req) {
        TravelMode mode = req.mode() == null ? TravelMode.CAR : TravelMode.valueOf(req.mode());
        if (GeoUtils.haversine(req.originLat(), req.originLng(), req.destinationLat(), req.destinationLng()) < 30) {
            throw ApiException.badRequest("ROUTE_TOO_SHORT", "Le départ et la destination sont trop proches.");
        }
        List<OsrmRoute> routes = fetchRoutes(mode, req);
        if (routes.isEmpty()) {
            throw ApiException.badRequest("NO_ROUTE", "Aucun itinéraire trouvé entre ces deux points.");
        }

        boolean live = trafficService.isLiveConfigured() && mode == TravelMode.CAR;
        List<RouteScorer.Candidate> candidates = new ArrayList<>();
        List<List<Signalement>> incidentsPerRoute = new ArrayList<>();
        List<RouteCongestion> congestions = new ArrayList<>();
        for (OsrmRoute r : routes) {
            List<Signalement> inc = reports.findActiveAlongLine(
                    GeoUtils.toLineStringWkt(GeoUtils.simplify(r.coords(), 200)), INCIDENT_BUFFER_M);
            RouteCongestion cg = live ? trafficService.congestionAlong(r.coords()) : new RouteCongestion(null, null, 0, "NONE");
            Double trafficDuration = cg.speedRatio() != null
                    ? r.duration() / Math.max(0.33, Math.min(1.0, cg.speedRatio())) : null;
            incidentsPerRoute.add(inc);
            congestions.add(cg);
            candidates.add(new RouteScorer.Candidate(r.duration(), trafficDuration, r.distance(), cg.level(),
                    inc.stream().map(s -> new RouteScorer.Incident(s.getCategory(), s.getSeverity())).toList()));
        }

        Map<RouteKind, Integer> chosen = new LinkedHashMap<>();
        chosen.put(RouteKind.RAPIDE, RouteScorer.fastestIndex(candidates));
        chosen.put(RouteKind.EQUILIBRE, RouteScorer.balancedIndex(candidates));
        chosen.put(RouteKind.RECOMMANDE, RouteScorer.safestIndex(candidates));

        List<RouteOption> options = new ArrayList<>();
        Map<Integer, RouteKind> firstKindForRoute = new HashMap<>();
        for (var e : chosen.entrySet()) {
            int idx = e.getValue();
            RouteKind sameAs = firstKindForRoute.putIfAbsent(idx, e.getKey());
            OsrmRoute r = routes.get(idx);
            RouteScorer.Candidate c = candidates.get(idx);
            List<Signalement> inc = incidentsPerRoute.get(idx);
            options.add(new RouteOption(e.getKey().name(), e.getKey().label(), idx,
                    sameAs == null ? null : sameAs.name(),
                    Math.round(r.duration()), c.trafficDuration() == null ? null : (double) Math.round(c.trafficDuration()),
                    Math.round(r.distance()), c.congestionLevel(), congestions.get(idx).source(), inc.size(),
                    inc.stream().map(s -> new IncidentOnRoute(s.getId(), s.getCategory().name(), s.getSeverity().name(),
                            s.getLatitude(), s.getLongitude())).toList(),
                    RouteScorer.safetyScore(c.incidents(), c.congestionLevel()), conditions(inc, c.congestionLevel()),
                    speedProfile(r.steps()),
                    GeoUtils.simplify(r.coords(), 600).stream().map(p -> new LatLng(p[1], p[0])).toList(),
                    r.steps()));
        }

        String note = (routes.size() < 3 ? "Le moteur de routage a proposé " + routes.size()
                + " tracé(s) distinct(s) ; certaines options partagent le même tracé. " : "")
                + (live ? "Durées ajustées avec le trafic TomTom en temps réel."
                : "Durées issues d'OSRM (sans trafic temps réel). Sécurité calculée à partir des signalements actifs.");
        return new RoutePlanResponse(mode.name(), "OSRM (OpenStreetMap)", live, options, Instant.now(), note);
    }

    private List<OsrmRoute> fetchRoutes(TravelMode mode, RouteRequest req) {
        var cfg = props.getIntegrations().getRouting();
        String base = switch (mode) {
            case CAR -> cfg.getCarUrl();
            case FOOT -> cfg.getFootUrl();
            case BIKE -> cfg.getBikeUrl();
        };
        String coords = String.format(Locale.ROOT, "%.6f,%.6f;%.6f,%.6f",
                req.originLng(), req.originLat(), req.destinationLng(), req.destinationLat());
        JsonNode root;
        try {
            root = client.get().uri(base + "/route/v1/driving/" + coords
                            + "?alternatives=3&steps=true&overview=full&geometries=geojson")
                    .retrieve().body(JsonNode.class);
        } catch (HttpClientErrorException e) {
            throw ApiException.badRequest("NO_ROUTE", "Aucun itinéraire trouvé entre ces deux points.");
        } catch (Exception e) {
            log.warn("OSRM indisponible : {}", e.getMessage());
            throw ApiException.upstream("de routage (OSRM)");
        }
        if (root == null || !"Ok".equals(root.path("code").asText())) {
            return List.of();
        }
        List<OsrmRoute> out = new ArrayList<>();
        for (JsonNode r : root.path("routes")) {
            List<double[]> pts = new ArrayList<>();
            r.path("geometry").path("coordinates").forEach(c -> pts.add(new double[]{c.get(0).asDouble(), c.get(1).asDouble()}));
            List<RouteStep> steps = new ArrayList<>();
            for (JsonNode leg : r.path("legs")) {
                for (JsonNode s : leg.path("steps")) {
                    JsonNode m = s.path("maneuver");
                    String type = m.path("type").asText(null);
                    String modifier = m.path("modifier").asText(null);
                    String name = s.path("name").asText("");
                    Integer exit = m.has("exit") ? m.path("exit").asInt() : null;
                    steps.add(new RouteStep(InstructionBuilder.build(type, modifier, name, exit), type, modifier, name,
                            Math.round(s.path("distance").asDouble()), Math.round(s.path("duration").asDouble()),
                            m.path("location").get(1).asDouble(), m.path("location").get(0).asDouble()));
                }
            }
            if (pts.size() >= 2) {
                out.add(new OsrmRoute(r.path("duration").asDouble(), r.path("distance").asDouble(), pts, steps));
            }
        }
        return out;
    }

    private static String conditions(List<Signalement> incidents, String congestion) {
        String traffic = congestion == null ? "" : switch (congestion) {
            case "BLOQUE" -> "Circulation bloquée. ";
            case "DENSE" -> "Circulation dense. ";
            default -> "Circulation fluide. ";
        };
        if (incidents.isEmpty()) {
            return traffic + "Aucun incident signalé sur le trajet.";
        }
        String cats = incidents.stream().map(s -> s.getCategory().label()).distinct().collect(Collectors.joining(", "));
        return traffic + incidents.size() + " incident(s) signalé(s) : " + cats + ".";
    }

    /** Vitesse moyenne (km/h) par étape significative : profil réel issu du moteur de routage. */
    private static List<Double> speedProfile(List<RouteStep> steps) {
        List<Double> out = new ArrayList<>();
        for (RouteStep s : steps) {
            if (s.durationSeconds() > 5 && s.distanceMeters() > 30) {
                out.add(Math.round(s.distanceMeters() / s.durationSeconds() * 3.6 * 10) / 10.0);
            }
        }
        if (out.size() <= 24) {
            return out;
        }
        List<Double> sampled = new ArrayList<>();
        for (int i = 0; i < 24; i++) {
            sampled.add(out.get((int) Math.round(i * (out.size() - 1) / 23.0)));
        }
        return sampled;
    }
}
