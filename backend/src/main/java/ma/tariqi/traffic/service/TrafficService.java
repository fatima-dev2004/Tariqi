package ma.tariqi.traffic.service;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.util.TtlCache;
import ma.tariqi.report.entity.Signalement;
import ma.tariqi.report.repository.SignalementRepository;
import ma.tariqi.traffic.dto.TrafficDtos.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

/**
 * Données de circulation.
 * - Flux temps réel : TomTom Traffic Flow (clé TOMTOM_API_KEY). Sans clé, aucun pourcentage n'est inventé.
 * - Données communautaires : signalements actifs (toujours disponibles).
 */
@Slf4j
@Service
public class TrafficService {

    public static final String FLUIDE = "FLUIDE";
    public static final String DENSE = "DENSE";
    public static final String BLOQUE = "BLOQUE";

    private final RestClient client;
    private final AppProperties props;
    private final SignalementRepository reports;
    private final ExecutorService pool = Executors.newFixedThreadPool(8);
    private final TtlCache<String, List<FlowSample>> gridCache;
    private final TtlCache<String, Optional<FlowSample>> pointCache;
    private final TtlCache<String, byte[]> tileCache = new TtlCache<>(Duration.ofSeconds(90), 2_000);

    public TrafficService(RestClient.Builder builder, AppProperties props, SignalementRepository reports) {
        this.client = builder.baseUrl("https://api.tomtom.com").build();
        this.props = props;
        this.reports = reports;
        int ttl = props.getIntegrations().getTraffic().getCacheSeconds();
        this.gridCache = new TtlCache<>(Duration.ofSeconds(ttl), 4);
        this.pointCache = new TtlCache<>(Duration.ofSeconds(ttl), 5_000);
    }

    @PreDestroy
    void shutdown() {
        pool.shutdownNow();
    }

    public boolean isLiveConfigured() {
        return props.getIntegrations().getTraffic().isConfigured();
    }

    /** Live sample used only by the opt-in history collector; no sample is returned when disabled. */
    public Optional<FlowSample> sampleForHistory(double latitude, double longitude) {
        if (!isLiveConfigured()) return Optional.empty();
        // Do not use the coarse live-map cache here: neighboring road segments must
        // not inherit one another's sampled speed.
        return fetchPoint(latitude, longitude);
    }

    /** Classement du niveau de circulation à partir du ratio vitesse actuelle / vitesse libre. */
    public static String levelFromRatio(double ratio, boolean closure) {
        if (closure || ratio < 0.4) {
            return BLOQUE;
        }
        return ratio < 0.75 ? DENSE : FLUIDE;
    }

    @Transactional(readOnly = true)
    public TrafficSummary summary() {
        var city = props.getCity();
        List<Signalement> active = reports.findActiveInBox(city.getBboxSouth(), city.getBboxWest(),
                city.getBboxNorth(), city.getBboxEast());
        Map<String, Long> byCategory = active.stream()
                .collect(Collectors.groupingBy(s -> s.getCategory().name(), TreeMap::new, Collectors.counting()));

        if (!isLiveConfigured()) {
            return new TrafficSummary(city.getName(), "NONE", false, null, null, null, null, byCategory,
                    active.size(), Instant.now(),
                    "Flux de trafic temps réel non configuré (TOMTOM_API_KEY). Seuls les signalements communautaires sont affichés.");
        }
        List<FlowSample> samples = gridCache.get("grid", this::sampleCityGrid);
        if (samples == null || samples.isEmpty()) {
            return new TrafficSummary(city.getName(), "TOMTOM", true, null, null, null, 0, byCategory,
                    active.size(), Instant.now(), "Le fournisseur de trafic n'a renvoyé aucune donnée exploitable.");
        }
        long fluid = samples.stream().filter(s -> FLUIDE.equals(s.level())).count();
        long dense = samples.stream().filter(s -> DENSE.equals(s.level())).count();
        long blocked = samples.size() - fluid - dense;
        double n = samples.size();
        return new TrafficSummary(city.getName(), "TOMTOM", true, round(fluid * 100 / n), round(dense * 100 / n),
                round(blocked * 100 / n), samples.size(), byCategory, active.size(), Instant.now(),
                "Estimation sur " + samples.size() + " segments routiers échantillonnés (TomTom Traffic Flow).");
    }

    /** Niveau de congestion le long d'un itinéraire, échantillonné en quelques points. */
    public RouteCongestion congestionAlong(List<double[]> lngLatCoords) {
        if (!isLiveConfigured() || lngLatCoords.size() < 2) {
            return new RouteCongestion(null, null, 0, "NONE");
        }
        int samplesWanted = Math.min(6, lngLatCoords.size());
        List<CompletableFuture<Optional<FlowSample>>> futures = new ArrayList<>();
        for (int i = 0; i < samplesWanted; i++) {
            int idx = (int) Math.round((lngLatCoords.size() - 1) * (i + 0.5) / samplesWanted);
            double[] c = lngLatCoords.get(Math.min(idx, lngLatCoords.size() - 1));
            futures.add(CompletableFuture.supplyAsync(() -> samplePoint(c[1], c[0]), pool));
        }
        List<FlowSample> samples = futures.stream().map(CompletableFuture::join).flatMap(Optional::stream).toList();
        if (samples.isEmpty()) {
            return new RouteCongestion(null, null, 0, "TOMTOM");
        }
        double ratio = samples.stream().mapToDouble(s -> s.freeFlowSpeed() > 0 ? s.currentSpeed() / s.freeFlowSpeed() : 1)
                .average().orElse(1);
        boolean closure = samples.stream().anyMatch(FlowSample::roadClosure);
        return new RouteCongestion(levelFromRatio(ratio, closure), round(ratio * 100) / 100, samples.size(), "TOMTOM");
    }

    /** Tuile raster de trafic TomTom (proxy : la clé ne quitte jamais le serveur). */
    public byte[] tile(int z, int x, int y) {
        if (!isLiveConfigured()) {
            throw ApiException.notConfigured("Le flux de trafic temps réel", "TOMTOM_API_KEY");
        }
        if (z < 0 || z > 22) {
            throw ApiException.badRequest("BAD_TILE", "Niveau de zoom invalide.");
        }
        return tileCache.get(z + "/" + x + "/" + y, () -> {
            try {
                return client.get()
                        .uri("/traffic/map/4/tile/flow/relative0-dark/{z}/{x}/{y}.png?key={key}&thickness=6&tileSize=256",
                                z, x, y, props.getIntegrations().getTraffic().getTomtomApiKey())
                        .retrieve().body(byte[].class);
            } catch (Exception e) {
                log.warn("Tuile trafic indisponible {}/{}/{} : {}", z, x, y, e.getMessage());
                throw ApiException.upstream("TomTom Traffic");
            }
        });
    }

    private List<FlowSample> sampleCityGrid() {
        var city = props.getCity();
        int n = Math.max(2, Math.min(8, props.getIntegrations().getTraffic().getSampleGridSize()));
        List<CompletableFuture<Optional<FlowSample>>> futures = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                double lat = city.getBboxSouth() + (city.getBboxNorth() - city.getBboxSouth()) * (i + 0.5) / n;
                double lng = city.getBboxWest() + (city.getBboxEast() - city.getBboxWest()) * (j + 0.5) / n;
                futures.add(CompletableFuture.supplyAsync(() -> samplePoint(lat, lng), pool));
            }
        }
        return futures.stream().map(CompletableFuture::join).flatMap(Optional::stream).toList();
    }

    private Optional<FlowSample> samplePoint(double lat, double lng) {
        String key = String.format(Locale.ROOT, "%.3f,%.3f", lat, lng);
        return pointCache.get(key, () -> fetchPoint(lat, lng));
    }

    private Optional<FlowSample> fetchPoint(double lat, double lng) {
        String key = String.format(Locale.ROOT, "%.5f,%.5f", lat, lng);
        try {
            JsonNode root = client.get()
                    .uri("/traffic/services/4/flowSegmentData/absolute/10/json?point={p}&unit=KMPH&key={key}",
                            key, props.getIntegrations().getTraffic().getTomtomApiKey())
                    .retrieve().body(JsonNode.class);
            JsonNode d = root == null ? null : root.path("flowSegmentData");
            if (d == null || d.isMissingNode() || !d.has("currentSpeed")) {
                return Optional.empty();
            }
            double cur = d.path("currentSpeed").asDouble();
            double free = d.path("freeFlowSpeed").asDouble();
            boolean closure = d.path("roadClosure").asBoolean(false);
            double ratio = free > 0 ? cur / free : 1;
            return Optional.of(new FlowSample(lat, lng, cur, free, closure, levelFromRatio(ratio, closure)));
        } catch (Exception e) {
            // Point hors réseau routier ou quota dépassé : ignoré
            log.debug("Échantillon trafic indisponible ({}): {}", key, e.getMessage());
            return Optional.empty();
        }
    }

    private static double round(double v) {
        return Math.round(v * 10) / 10.0;
    }
}
