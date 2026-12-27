package ma.tariqi.report.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Valid;
import jakarta.validation.Validator;
import lombok.RequiredArgsConstructor;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.security.AuthenticatedUser;
import ma.tariqi.report.dto.ReportDtos.*;
import ma.tariqi.report.dto.ReportClassificationDtos.ClassificationRequest;
import ma.tariqi.report.dto.ReportClassificationDtos.ClassificationResponse;
import ma.tariqi.report.service.ReportClassificationService;
import ma.tariqi.report.service.ReportService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Set;

@Tag(name = "Signalements")
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final ObjectMapper objectMapper;
    private final Validator validator;
    private final ReportClassificationService classificationService;

    @Operation(summary = "Suggérer une catégorie à partir d'une description (ne crée pas de signalement)")
    @PostMapping("/classify")
    public ClassificationResponse classify(@Valid @RequestBody ClassificationRequest request) {
        return classificationService.classify(request);
    }

    @Operation(summary = "Créer un signalement (JSON 'data' + photo facultative en multipart)")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse create(@AuthenticationPrincipal AuthenticatedUser user,
                                 @RequestParam("data") String dataJson,
                                 @RequestPart(value = "photo", required = false) MultipartFile photo) {
        // La partie "data" est envoyée comme champ texte JSON (compatible FormData de React Native)
        CreateReportRequest data;
        try {
            data = objectMapper.readValue(dataJson, CreateReportRequest.class);
        } catch (Exception e) {
            throw ApiException.badRequest("BAD_REQUEST", "Données du signalement illisibles.");
        }
        Set<ConstraintViolation<CreateReportRequest>> violations = validator.validate(data);
        if (!violations.isEmpty()) {
            throw new ConstraintViolationException(violations);
        }
        return reportService.create(user, data, photo);
    }

    @Operation(summary = "Créer un signalement sans photo (JSON)")
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ReportResponse createJson(@AuthenticationPrincipal AuthenticatedUser user,
                                     @Valid @RequestBody CreateReportRequest data) {
        return reportService.create(user, data, null);
    }

    @Operation(summary = "Signalements actifs à proximité")
    @GetMapping("/nearby")
    public List<ReportResponse> nearby(@AuthenticationPrincipal AuthenticatedUser user,
                                       @RequestParam double lat, @RequestParam double lng,
                                       @RequestParam(defaultValue = "5000") double radius,
                                       @RequestParam(required = false) String category) {
        return reportService.nearby(user, lat, lng, radius, category);
    }

    @Operation(summary = "Historique de mes signalements (paginé)")
    @GetMapping("/mine")
    public PageResponse<ReportResponse> mine(@AuthenticationPrincipal AuthenticatedUser user,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        return reportService.mine(user, page, size);
    }

    @GetMapping("/{id}")
    public ReportResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return reportService.get(user, id);
    }

    @Operation(summary = "Confirmer ou infirmer un signalement")
    @PostMapping("/{id}/votes")
    public ReportResponse vote(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id,
                               @Valid @RequestBody VoteRequest req) {
        return reportService.vote(user, id, req);
    }

    @Operation(summary = "Modifier le statut de traitement (modérateur, ou auteur pour 'RESOLU')")
    @PatchMapping("/{id}/status")
    public ReportResponse status(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id,
                                 @Valid @RequestBody StatusUpdateRequest req) {
        return reportService.updateStatus(user, id, req);
    }
}
