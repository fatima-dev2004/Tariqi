package ma.tariqi.route.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.security.AuthenticatedUser;
import ma.tariqi.route.dto.RouteDtos.*;
import ma.tariqi.route.service.RoutingService;
import ma.tariqi.route.service.TripService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Itinéraires & trajets")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class RouteController {

    private final RoutingService routingService;
    private final TripService tripService;

    @Operation(summary = "Calculer et comparer les itinéraires (rapide, équilibré, plus sûr)")
    @PostMapping("/routes/plan")
    public RoutePlanResponse plan(@Valid @RequestBody RouteRequest req) {
        return routingService.plan(req);
    }

    @Operation(summary = "Démarrer un trajet (navigation)")
    @PostMapping("/trips")
    @ResponseStatus(HttpStatus.CREATED)
    public TripResponse start(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody StartTripRequest req) {
        return tripService.start(user.id(), req);
    }

    @Operation(summary = "Envoyer un lot de positions GPS du trajet")
    @PostMapping("/trips/{id}/positions")
    public TripResponse positions(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id,
                                  @Valid @RequestBody PositionBatch batch) {
        return tripService.addPositions(user.id(), id, batch);
    }

    @Operation(summary = "Terminer ou annuler un trajet")
    @PostMapping("/trips/{id}/finish")
    public TripResponse finish(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id,
                               @Valid @RequestBody FinishTripRequest req) {
        return tripService.finish(user.id(), id, req);
    }

    @Operation(summary = "Historique des trajets (paginé)")
    @GetMapping("/trips")
    public PageResponse<TripResponse> mine(@AuthenticationPrincipal AuthenticatedUser user,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        return tripService.mine(user.id(), page, size);
    }

    @GetMapping("/trips/{id}/track")
    public List<LatLng> track(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        return tripService.track(user.id(), id);
    }
}
