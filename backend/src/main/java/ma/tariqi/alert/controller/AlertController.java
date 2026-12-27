package ma.tariqi.alert.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ma.tariqi.alert.dto.AlertDtos.*;
import ma.tariqi.alert.service.AlertService;
import ma.tariqi.common.security.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Alertes")
@RestController
@RequestMapping("/api/alerts")
@RequiredArgsConstructor
public class AlertController {

    private final AlertService alertService;

    @Operation(summary = "Alertes actives autour d'une position, avec statut lu / non lu")
    @GetMapping
    public AlertListResponse list(@AuthenticationPrincipal AuthenticatedUser user,
                                  @RequestParam double lat, @RequestParam double lng,
                                  @RequestParam(defaultValue = "10000") double radius,
                                  @RequestParam(required = false) String type,
                                  @RequestParam(required = false) Boolean unreadOnly) {
        return alertService.list(user.id(), lat, lng, radius, type, unreadOnly);
    }

    @GetMapping("/{id}")
    public AlertResponse get(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return alertService.get(user.id(), id);
    }

    @PostMapping("/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        alertService.markRead(user.id(), id);
    }

    @PostMapping("/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void readAll(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody MarkAllReadRequest req) {
        alertService.markAllRead(user.id(), req.alertIds());
    }

    @Operation(summary = "Publier une alerte officielle (administrateur / modérateur)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','MODERATOR')")
    public AlertResponse create(@Valid @RequestBody CreateAlertRequest req) {
        return alertService.createManual(req);
    }
}
