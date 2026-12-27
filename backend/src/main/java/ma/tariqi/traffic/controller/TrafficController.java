package ma.tariqi.traffic.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import ma.tariqi.traffic.dto.TrafficDtos.*;
import ma.tariqi.traffic.service.PlaceService;
import ma.tariqi.traffic.service.TrafficService;
import ma.tariqi.traffic.service.WeatherService;
import ma.tariqi.traffic.repository.RoadSegmentRepository;
import ma.tariqi.traffic.repository.TrafficObservationRepository;
import ma.tariqi.common.config.AppProperties;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.time.Instant;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Tag(name = "Trafic, lieux & météo")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TrafficController {

    private final TrafficService trafficService;
    private final PlaceService placeService;
    private final WeatherService weatherService;
    private final RoadSegmentRepository roadSegments;
    private final TrafficObservationRepository observations;
    private final AppProperties properties;

    @Operation(summary = "Synthèse du trafic de la ville (temps réel si configuré + signalements)")
    @GetMapping("/traffic/summary")
    public TrafficSummary summary() {
        return trafficService.summary();
    }

    @Operation(summary = "Tuile raster de trafic (proxy TomTom, 503 si non configuré)")
    @GetMapping("/traffic/tiles/{z}/{x}/{y}.png")
    public ResponseEntity<byte[]> tile(@PathVariable int z, @PathVariable int x, @PathVariable int y) {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(60, TimeUnit.SECONDS))
                .contentType(MediaType.IMAGE_PNG).body(trafficService.tile(z, x, y));
    }

    @Operation(summary = "Couverture et fraîcheur de l'historique trafic (aucune prévision)")
    @GetMapping("/traffic/history/coverage")
    public TrafficHistoryCoverage historyCoverage() {
        Instant since = Instant.now().minus(Duration.ofHours(24));
        long active = roadSegments.countByActiveTrue();
        long observed = observations.countActiveSegmentsObservedSince(since);
        long count = observations.countByObservedAtAfter(since);
        Instant latest = observations.findFirstByOrderByObservedAtDesc().orElse(null);
        boolean enabled = properties.getIntegrations().getTraffic().isHistoryEnabled();
        Double coverage = active == 0 ? null : Math.round(observed * 1000.0 / active) / 10.0;
        return new TrafficHistoryCoverage(active, observed, count,
                latest, coverage,
                enabled && trafficService.isLiveConfigured() && active > 0,
                active == 0 ? "Aucun inventaire réel de segments n'est importé."
                        : !enabled ? "La collecte est désactivée par configuration."
                        : !trafficService.isLiveConfigured() ? "TOMTOM_API_KEY n'est pas configuré."
                        : count == 0 ? "Aucune observation valide n'a été collectée au cours des dernières 24 heures."
                        : "Couverture observée sur les dernières 24 heures; aucune prévision n'est générée.");
    }

    public record TrafficHistoryCoverage(long activeRoadSegments, long segmentsObservedLast24h,
                                         long observationsLast24h, Instant latestObservationAt,
                                         Double segmentCoveragePercent, boolean collectionReady, String note) {}

    @Operation(summary = "Recherche de lieux (OpenStreetMap / Nominatim)")
    @GetMapping("/places/search")
    public List<PlaceResult> search(@RequestParam String q,
                                    @RequestParam(required = false) Double lat,
                                    @RequestParam(required = false) Double lng) {
        return placeService.search(q, lat, lng);
    }

    @Operation(summary = "Adresse d'une position (géocodage inverse)")
    @GetMapping("/places/reverse")
    public PlaceResult reverse(@RequestParam double lat, @RequestParam double lng) {
        return placeService.reverse(lat, lng);
    }

    @Operation(summary = "Parkings à proximité (OpenStreetMap / Overpass)")
    @GetMapping("/places/parkings")
    public ParkingList parkings(@RequestParam double lat, @RequestParam double lng,
                                @RequestParam(defaultValue = "1500") int radius) {
        return placeService.parkings(lat, lng, radius);
    }

    @Operation(summary = "Météo actuelle (Open-Meteo)")
    @GetMapping("/weather")
    public WeatherResponse weather(@RequestParam double lat, @RequestParam double lng) {
        return weatherService.current(lat, lng);
    }
}
