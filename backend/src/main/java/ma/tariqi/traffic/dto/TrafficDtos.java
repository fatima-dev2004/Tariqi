package ma.tariqi.traffic.dto;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class TrafficDtos {

    private TrafficDtos() {
    }

    /**
     * Synthèse du trafic. "liveSource" vaut TOMTOM quand les pourcentages proviennent du flux temps réel,
     * NONE sinon (les pourcentages sont alors null et l'application l'indique clairement).
     */
    public record TrafficSummary(
            String city,
            String liveSource,
            boolean liveConfigured,
            Double fluidPercent,
            Double densePercent,
            Double blockedPercent,
            Integer sampledSegments,
            Map<String, Long> activeIncidentsByCategory,
            long activeIncidents,
            Instant updatedAt,
            String note
    ) {
    }

    public record FlowSample(double latitude, double longitude, double currentSpeed, double freeFlowSpeed,
                             boolean roadClosure, String level) {
    }

    public record RouteCongestion(String level, Double speedRatio, int samples, String source) {
    }

    public record PlaceResult(String id, String name, String address, double latitude, double longitude,
                              String type, Double distanceMeters) {
    }

    public record ParkingResult(String id, String name, double latitude, double longitude, Integer capacity,
                                String fee, String access, String parkingType, double distanceMeters,
                                String availability) {
    }

    public record WeatherResponse(double temperature, int weatherCode, String description, String icon,
                                  Instant observedAt, String source) {
    }

    public record ParkingList(List<ParkingResult> parkings, String source, String note) {
    }
}
