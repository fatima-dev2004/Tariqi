package ma.tariqi.alert.dto;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

public final class AlertDtos {

    private AlertDtos() {
    }

    public record AlertResponse(
            Long id,
            String type,
            String title,
            String message,
            String severity,
            String address,
            int radiusM,
            Long reportId,
            double latitude,
            double longitude,
            Instant createdAt,
            Instant expiresAt,
            boolean read,
            Double distanceMeters
    ) {
    }

    public record CreateAlertRequest(
            @NotNull @Pattern(regexp = "ACCIDENT|ROUTE_BLOQUEE|TRAVAUX|EMBOUTEILLAGE|DANGER|IMPORTANTE") String type,
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 2000) String message,
            @NotNull @Pattern(regexp = "FAIBLE|MOYENNE|ELEVEE|CRITIQUE") String severity,
            @Size(max = 300) String address,
            @Min(50) @Max(100000) Integer radiusM,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            @Min(1) @Max(720) Integer durationHours
    ) {
    }

    public record AlertListResponse(List<AlertResponse> alerts, long unreadCount) {
    }

    public record MarkAllReadRequest(@NotEmpty List<Long> alertIds) {
    }
}
