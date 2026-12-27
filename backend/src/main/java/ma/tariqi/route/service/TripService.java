package ma.tariqi.route.service;

import lombok.RequiredArgsConstructor;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.util.GeoUtils;
import ma.tariqi.route.dto.RouteDtos.*;
import ma.tariqi.route.entity.*;
import ma.tariqi.route.repository.PositionRepository;
import ma.tariqi.route.repository.TrajetRepository;
import ma.tariqi.user.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TripService {

    private final TrajetRepository trajets;
    private final PositionRepository positions;
    private final UserService userService;

    @Transactional
    public TripResponse start(Long userId, StartTripRequest req) {
        Trajet t = new Trajet();
        t.setUtilisateur(userService.getEntity(userId));
        t.setOriginLabel(req.originLabel());
        t.setOriginLat(req.originLat());
        t.setOriginLng(req.originLng());
        t.setDestinationLabel(req.destinationLabel());
        t.setDestinationLat(req.destinationLat());
        t.setDestinationLng(req.destinationLng());
        t.setMode(req.mode() == null ? TravelMode.CAR : TravelMode.valueOf(req.mode()));
        t.setRouteKind(req.routeKind() == null ? RouteKind.RAPIDE : RouteKind.valueOf(req.routeKind()));
        t.setDistanceM(req.distanceMeters());
        t.setPlannedDurationS(req.plannedDurationSeconds());
        return toDto(trajets.save(t));
    }

    /** Ajout d'un lot de positions GPS ; la distance parcourue est recalculée côté serveur. */
    @Transactional
    public TripResponse addPositions(Long userId, Long tripId, PositionBatch batch) {
        Trajet t = find(userId, tripId);
        if (t.getStatus() != TripStatus.EN_COURS) {
            throw ApiException.badRequest("TRIP_CLOSED", "Ce trajet est terminé.");
        }
        List<PositionSample> sorted = batch.positions().stream()
                .sorted(Comparator.comparing(PositionSample::recordedAt)).toList();
        double[] last = positions.findFirstByTrajetIdOrderByRecordedAtDesc(tripId)
                .map(p -> new double[]{p.getLatitude(), p.getLongitude()}).orElse(null);
        double added = 0;
        for (PositionSample s : sorted) {
            if (last != null) {
                double d = GeoUtils.haversine(last[0], last[1], s.latitude(), s.longitude());
                if (d < 2_000) { // filtre les sauts GPS aberrants
                    added += d;
                }
            }
            Position p = new Position();
            p.setTrajet(t);
            p.setLatitude(s.latitude());
            p.setLongitude(s.longitude());
            p.setSpeedMps(s.speedMps());
            p.setHeading(s.heading());
            p.setRecordedAt(s.recordedAt());
            positions.save(p);
            last = new double[]{s.latitude(), s.longitude()};
        }
        t.setTravelledM(t.getTravelledM() + added);
        return toDto(t);
    }

    @Transactional
    public TripResponse finish(Long userId, Long tripId, FinishTripRequest req) {
        Trajet t = find(userId, tripId);
        if (t.getStatus() == TripStatus.EN_COURS) {
            t.setStatus(TripStatus.valueOf(req.status()));
            t.setEndedAt(Instant.now());
        }
        return toDto(t);
    }

    @Transactional(readOnly = true)
    public PageResponse<TripResponse> mine(Long userId, int page, int size) {
        return PageResponse.of(trajets.findByUtilisateurIdOrderByStartedAtDesc(userId,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))), TripService::toDto);
    }

    @Transactional(readOnly = true)
    public List<LatLng> track(Long userId, Long tripId) {
        find(userId, tripId);
        return positions.findByTrajetIdOrderByRecordedAtAsc(tripId).stream()
                .map(p -> new LatLng(p.getLatitude(), p.getLongitude())).toList();
    }

    private Trajet find(Long userId, Long tripId) {
        return trajets.findByIdAndUtilisateurId(tripId, userId).orElseThrow(() -> ApiException.notFound("Trajet"));
    }

    static TripResponse toDto(Trajet t) {
        return new TripResponse(t.getId(), t.getOriginLabel(), t.getOriginLat(), t.getOriginLng(),
                t.getDestinationLabel(), t.getDestinationLat(), t.getDestinationLng(), t.getMode().name(),
                t.getRouteKind().name(), t.getDistanceM(), t.getPlannedDurationS(), Math.round(t.getTravelledM()),
                t.getStatus().name(), t.getStartedAt(), t.getEndedAt());
    }
}
