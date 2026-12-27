package ma.tariqi.ai.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

public final class AiDtos {

    private AiDtos() {
    }

    public record ChatRequest(
            Long conversationId,
            @NotBlank(message = "Le message est vide.") @Size(max = 2000, message = "Message trop long (2000 caractères max).")
            String message,
            @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @DecimalMin("-180") @DecimalMax("180") Double longitude
    ) {
    }

    public record MessageDto(Long id, String role, String content, JsonNode attachments, Instant createdAt) {
    }

    public record ChatResponse(Long conversationId, MessageDto userMessage, MessageDto reply, List<String> toolsUsed) {
    }

    public record ConversationDto(Long id, String title, Instant createdAt, Instant updatedAt) {
    }

    public record AiStatus(boolean configured, String provider, String model, String message) {
    }
}
