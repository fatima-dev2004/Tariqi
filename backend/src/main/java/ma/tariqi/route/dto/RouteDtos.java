package ma.tariqi.route.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

public final class RouteDtos {

    private RouteDtos() {
    }

    public record LatLng(double latitude, double longitude) {
    }

    public record RouteRequest(
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double originLat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double originLng,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double destinationLat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double destinationLng,
            @Pattern(regexp = "CAR|FOOT|BIKE", message = "Mode de transport invalide.") String mode
    ) {
    }

    public record RouteStep(String instruction, String maneuverType, String modifier, String roadName,
                            double distanceMeters, double durationSeconds, double latitude, double longitude) {
    }

    public record IncidentOnRoute(Long id, String category, String severity, double latitude, double longitude) {
    }

    public record RouteOption(
            String kind,
            String label,
            int routeIndex,
            String sameAsKind,
            double durationSeconds,
            Double trafficDurationSeconds,
            double distanceMeters,
            String congestionLevel,
            String congestionSource,
            int incidentCount,
            List<IncidentOnRoute> incidents,
            int safetyScore,
            String conditions,
            List<Double> speedProfileKmh,
            List<LatLng> geometry,
            List<RouteStep> steps
    ) {
    }

    public record RoutePlanResponse(
            String mode,
            String provider,
            boolean liveTraffic,
            List<RouteOption> options,
            Instant generatedAt,
            String note
    ) {
    }

    // ---- Trajets ----

    public record StartTripRequest(
            @NotBlank @Size(max = 300) String originLabel,
            @NotNull Double originLat,
            @NotNull Double originLng,
            @NotBlank @Size(max = 300) String destinationLabel,
            @NotNull Double destinationLat,
            @NotNull Double destinationLng,
            @Pattern(regexp = "CAR|FOOT|BIKE") String mode,
            @Pattern(regexp = "RAPIDE|EQUILIBRE|RECOMMANDE") String routeKind,
            @NotNull @PositiveOrZero Double distanceMeters,
            @NotNull @PositiveOrZero Double plannedDurationSeconds
    ) {
    }

    public record PositionSample(
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            Double speedMps,
            Double heading,
            @NotNull Instant recordedAt
    ) {
    }

    public record PositionBatch(@NotEmpty @Size(max = 500) List<@Valid PositionSample> positions) {
    }

    public record FinishTripRequest(@NotNull @Pattern(regexp = "TERMINE|ANNULE") String status) {
    }

    public record TripResponse(Long id, String originLabel, double originLat, double originLng,
                               String destinationLabel, double destinationLat, double destinationLng,
                               String mode, String routeKind, double distanceMeters, double plannedDurationSeconds,
                               double travelledMeters, String status, Instant startedAt, Instant endedAt) {
    }
}
