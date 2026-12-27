package ma.tariqi.report.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class ReportClassificationDtos {
    private ReportClassificationDtos() {}

    public record ClassificationRequest(
            @NotBlank(message = "La description est obligatoire pour la suggestion IA.")
            @Size(min = 3, max = 1000, message = "La description doit contenir entre 3 et 1000 caractères.")
            String description
    ) {}

    public record CategoryAlternative(String category, String categoryLabel, double score) {}

    public record ClassificationResponse(
            String recommendedCategory,
            String categoryLabel,
            double confidence,
            List<CategoryAlternative> alternatives,
            String modelVersion,
            String scoreMeaning
    ) {}
}
