package ma.tariqi.alert.service;

import lombok.RequiredArgsConstructor;
import ma.tariqi.alert.dto.AlertDtos.*;
import ma.tariqi.alert.entity.AlertType;
import ma.tariqi.alert.entity.Alerte;
import ma.tariqi.alert.repository.AlerteRepository;
import ma.tariqi.alert.repository.NotificationRepository;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.util.GeoUtils;
import ma.tariqi.realtime.RealtimeEventPublisher;
import ma.tariqi.report.entity.Severity;
import ma.tariqi.report.entity.Signalement;
import ma.tariqi.user.entity.Utilisateur;
import ma.tariqi.user.repository.UtilisateurRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AlertService {

    private final AlerteRepository alertes;
    private final NotificationRepository notifications;
    private final UtilisateurRepository users;
    private final PushService pushService;
    private final RealtimeEventPublisher realtime;

    /** Crée (une seule fois) l'alerte associée à un signalement validé par la communauté. */
    @Transactional
    public void createFromReport(Signalement s) {
        if (alertes.findBySignalementId(s.getId()).isPresent()) {
            return;
        }
        Alerte a = new Alerte();
        a.setType(AlertType.fromCategory(s.getCategory()));
        a.setTitle(s.getCategory().label() + (s.getAddress() != null ? " - " + s.getAddress() : " signalé"));
        a.setMessage(s.getDescription() != null && !s.getDescription().isBlank()
                ? s.getDescription()
                : s.getCategory().label() + " confirmé par " + s.getConfirmations() + " usager(s).");
        a.setSeverity(s.getSeverity());
        a.setAddress(s.getAddress());
        a.setRadiusM(s.getSeverity().weight() >= Severity.ELEVEE.weight() ? 3000 : 1500);
        a.setSignalementId(s.getId());
        a.setLatitude(s.getLatitude());
        a.setLongitude(s.getLongitude());
        a.setExpiresAt(s.getExpiresAt());
        dispatch(alertes.save(a), s.getAuteur().getId());
    }

    @Transactional
    public AlertResponse createManual(CreateAlertRequest req) {
        Alerte a = new Alerte();
        a.setType(AlertType.valueOf(req.type()));
        a.setTitle(req.title().trim());
        a.setMessage(req.message().trim());
        a.setSeverity(Severity.valueOf(req.severity()));
        a.setAddress(req.address());
        a.setRadiusM(req.radiusM() != null ? req.radiusM() : 2000);
        a.setLatitude(req.latitude());
        a.setLongitude(req.longitude());
        if (req.durationHours() != null) {
            a.setExpiresAt(Instant.now().plus(Duration.ofHours(req.durationHours())));
        }
        alertes.save(a);
        dispatch(a, null);
        return toDto(a, false, null);
    }

    /** Remise aux utilisateurs concernés : notification en base, push Expo et événement WebSocket. */
    private void dispatch(Alerte a, Long excludeUserId) {
        List<Utilisateur> targets = users.findNotifiableNear(a.getLatitude(), a.getLongitude(), a.getRadiusM());
        List<String> tokens = targets.stream()
                .filter(u -> !Objects.equals(u.getId(), excludeUserId))
                .peek(u -> notifications.deliver(u.getId(), a.getId()))
                .map(Utilisateur::getPushToken).filter(Objects::nonNull).toList();
        pushService.send(tokens, a.getTitle(), a.getMessage(), Map.of("type", "ALERT", "alertId", a.getId()));
        realtime.publish("ALERT_CREATED", toDto(a, false, null));
    }

    @Transactional
    public void deactivateForReport(Long reportId) {
        alertes.findBySignalementId(reportId).ifPresent(a -> a.setActive(false));
    }

    @Transactional
    public void deactivateExpired() {
        alertes.deactivateExpired();
    }

    @Transactional(readOnly = true)
    public AlertListResponse list(Long userId, double lat, double lng, double radius, String type, Boolean unreadOnly) {
        List<Alerte> found = alertes.findActiveNear(lat, lng, Math.min(Math.max(radius, 500), 50_000));
        Set<Long> read = found.isEmpty() ? Set.of()
                : new HashSet<>(notifications.findReadAlertIds(userId, found.stream().map(Alerte::getId).toList()));
        List<AlertResponse> all = found.stream()
                .map(a -> toDto(a, read.contains(a.getId()),
                        GeoUtils.haversine(lat, lng, a.getLatitude(), a.getLongitude())))
                .toList();
        long unread = all.stream().filter(a -> !a.read()).count();
        List<AlertResponse> filtered = all.stream()
                .filter(a -> type == null || type.isBlank() || a.type().equals(type))
                .filter(a -> unreadOnly == null || !unreadOnly || !a.read())
                .toList();
        return new AlertListResponse(filtered, unread);
    }

    @Transactional(readOnly = true)
    public AlertResponse get(Long userId, Long id) {
        Alerte a = alertes.findById(id).orElseThrow(() -> ApiException.notFound("Alerte"));
        boolean read = !notifications.findReadAlertIds(userId, List.of(id)).isEmpty();
        return toDto(a, read, null);
    }

    @Transactional
    public void markRead(Long userId, Long alertId) {
        if (!alertes.existsById(alertId)) {
            throw ApiException.notFound("Alerte");
        }
        notifications.markRead(userId, alertId);
    }

    @Transactional
    public void markAllRead(Long userId, List<Long> alertIds) {
        alertIds.stream().distinct().limit(500).filter(alertes::existsById)
                .forEach(id -> notifications.markRead(userId, id));
    }

    public static AlertResponse toDto(Alerte a, boolean read, Double distance) {
        return new AlertResponse(a.getId(), a.getType().name(), a.getTitle(), a.getMessage(), a.getSeverity().name(),
                a.getAddress(), a.getRadiusM(), a.getSignalementId(), a.getLatitude(), a.getLongitude(),
                a.getCreatedAt(), a.getExpiresAt(), read, distance == null ? null : (double) Math.round(distance));
    }
}
