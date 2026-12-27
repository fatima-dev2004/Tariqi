package ma.tariqi.ai.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ma.tariqi.ai.dto.AiDtos.*;
import ma.tariqi.ai.service.AiService;
import ma.tariqi.ai.service.DemoAiService;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.security.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Assistant IA")
@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
public class AiController {

    // Utiliser DemoAiService au lieu de AiService pour mode DEMO sans API
    private final DemoAiService aiService;

    @Operation(summary = "État de l'intégration IA")
    @GetMapping("/status")
    public AiStatus status() {
        return aiService.status();
    }

    @Operation(summary = "Envoyer un message à l'Assistant Tariqi")
    @PostMapping("/chat")
    public ChatResponse chat(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody ChatRequest req) {
        return aiService.chat(user, req);
    }

    @GetMapping("/conversations")
    public PageResponse<ConversationDto> conversations(@AuthenticationPrincipal AuthenticatedUser user,
                                                       @RequestParam(defaultValue = "0") int page) {
        return aiService.list(user.id(), page);
    }

    @GetMapping("/conversations/{id}/messages")
    public List<MessageDto> messages(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return aiService.history(user.id(), id);
    }

    @DeleteMapping("/conversations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        aiService.delete(user.id(), id);
    }
}
