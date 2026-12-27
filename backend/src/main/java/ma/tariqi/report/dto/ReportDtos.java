package ma.tariqi.report.dto;

import jakarta.validation.constraints.*;

import java.time.Instant;

public final class ReportDtos {

    private ReportDtos() {
    }

    public record CreateReportRequest(
            @NotNull(message = "La catégorie est obligatoire.")
            @Pattern(regexp = "ACCIDENT|EMBOUTEILLAGE|TRAVAUX|ROUTE_BLOQUEE|DANGER|AUTRE", message = "Catégorie invalide.")
            String category,
            @Size(max = 1000, message = "La description ne doit pas dépasser 1000 caractères.") String description,
            @Size(max = 300) String address,
            @Pattern(regexp = "FAIBLE|MOYENNE|ELEVEE|CRITIQUE", message = "Gravité invalide.") String severity,
            @NotNull(message = "La localisation est obligatoire.") @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull(message = "La localisation est obligatoire.") @DecimalMin("-180") @DecimalMax("180") Double longitude
    ) {
    }

    public record VoteRequest(
            @NotNull @Pattern(regexp = "CONFIRM|REJECT", message = "Vote invalide.") String value
    ) {
    }

    public record StatusUpdateRequest(
            @NotNull @Pattern(regexp = "EN_ATTENTE|VALIDE|EN_COURS|RESOLU|REJETE", message = "Statut invalide.")
            String status
    ) {
    }

    public record ReportResponse(
            Long id,
            String category,
            String categoryLabel,
            String description,
            String address,
            String photoUrl,
            String status,
            String severity,
            int confirmations,
            int rejections,
            double latitude,
            double longitude,
            Instant createdAt,
            Instant updatedAt,
            Instant expiresAt,
            String authorName,
            boolean mine,
            String myVote,
            Double distanceMeters
    ) {
    }
}
