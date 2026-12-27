package ma.tariqi.report.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.alert.service.AlertService;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.security.AuthenticatedUser;
import ma.tariqi.common.storage.FileStorageService;
import ma.tariqi.common.util.GeoUtils;
import ma.tariqi.realtime.RealtimeEventPublisher;
import ma.tariqi.report.dto.ReportDtos.*;
import ma.tariqi.report.entity.*;
import ma.tariqi.report.repository.SignalementRepository;
import ma.tariqi.report.repository.VoteRepository;
import ma.tariqi.user.service.UserService;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReportService {

    private static final int MAX_RADIUS_M = 50_000;

    private final SignalementRepository reports;
    private final VoteRepository votes;
    private final UserService userService;
    private final FileStorageService storage;
    private final AlertService alertService;
    private final RealtimeEventPublisher realtime;
    private final AppProperties props;

    @Transactional
    public ReportResponse create(AuthenticatedUser user, CreateReportRequest req, MultipartFile photo) {
        ReportCategory category = ReportCategory.valueOf(req.category());
        Signalement s = new Signalement();
        s.setAuteur(userService.getEntity(user.id()));
        s.setCategory(category);
        s.setDescription(req.description() == null ? null : req.description().trim());
        s.setAddress(req.address());
        s.setSeverity(req.severity() != null ? Severity.valueOf(req.severity()) : category.defaultSeverity());
        s.setLatitude(req.latitude());
        s.setLongitude(req.longitude());
        s.setExpiresAt(Instant.now().plus(category.defaultLifetime()));
        if (photo != null && !photo.isEmpty()) {
            s.setPhotoPath(storage.storeImage(photo));
        }
        reports.save(s);
        ReportResponse dto = toDto(s, user.id(), null, null);
        realtime.publish("REPORT_CREATED", toDto(s, null, null, null));
        return dto;
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> nearby(AuthenticatedUser user, double lat, double lng, double radius, String category) {
        double r = Math.min(Math.max(radius, 100), MAX_RADIUS_M);
        return reports.findActiveNear(lat, lng, r, 300).stream()
                .filter(s -> category == null || category.isBlank() || s.getCategory().name().equals(category))
                .map(s -> toDto(s, user.id(), null, GeoUtils.haversine(lat, lng, s.getLatitude(), s.getLongitude())))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<ReportResponse> mine(AuthenticatedUser user, int page, int size) {
        var p = reports.findByAuteurIdOrderByCreatedAtDesc(user.id(), PageRequest.of(Math.max(page, 0),
                Math.min(Math.max(size, 1), 50)));
        return PageResponse.of(p, s -> toDto(s, user.id(), null, null));
    }

    @Transactional(readOnly = true)
    public ReportResponse get(AuthenticatedUser user, Long id) {
        Signalement s = find(id);
        String myVote = votes.findBySignalementIdAndUtilisateurId(id, user.id()).map(v -> v.getValue().name()).orElse(null);
        return toDto(s, user.id(), myVote, null);
    }

    /** Vote communautaire : confirmation ou infirmation, avec validation/rejet automatique par seuil. */
    @Transactional
    public ReportResponse vote(AuthenticatedUser user, Long id, VoteRequest req) {
        Signalement s = find(id);
        if (s.getAuteur().getId().equals(user.id())) {
            throw ApiException.badRequest("OWN_REPORT", "Vous ne pouvez pas voter pour votre propre signalement.");
        }
        if (!s.getStatus().isActive()) {
            throw ApiException.badRequest("REPORT_CLOSED", "Ce signalement n'est plus actif.");
        }
        VoteValue value = VoteValue.valueOf(req.value());
        Vote vote = votes.findBySignalementIdAndUtilisateurId(id, user.id()).orElse(null);
        if (vote != null) {
            if (vote.getValue() == value) {
                return toDto(s, user.id(), value.name(), null);
            }
            adjust(s, vote.getValue(), -1);
            vote.setValue(value);
        } else {
            vote = new Vote();
            vote.setSignalement(s);
            vote.setUtilisateur(userService.getEntity(user.id()));
            vote.setValue(value);
            votes.save(vote);
        }
        adjust(s, value, +1);

        var cfg = props.getReports();
        if (s.getStatus() == ReportStatus.EN_ATTENTE && s.getConfirmations() >= cfg.getValidationThreshold()) {
            changeStatus(s, ReportStatus.VALIDE);
        } else if (s.getRejections() >= cfg.getRejectionThreshold() && s.getRejections() > s.getConfirmations()) {
            changeStatus(s, ReportStatus.REJETE);
        } else if (value == VoteValue.CONFIRM) {
            // Une confirmation prolonge la durée de vie du signalement
            Instant extended = Instant.now().plus(s.getCategory().defaultLifetime().dividedBy(2));
            if (extended.isAfter(s.getExpiresAt())) {
                s.setExpiresAt(extended);
            }
        }
        realtime.publish("REPORT_UPDATED", toDto(s, null, null, null));
        return toDto(s, user.id(), value.name(), null);
    }

    /** Modification du statut : modérateur, ou auteur pour clôturer (RESOLU). */
    @Transactional
    public ReportResponse updateStatus(AuthenticatedUser user, Long id, StatusUpdateRequest req) {
        Signalement s = find(id);
        ReportStatus target = ReportStatus.valueOf(req.status());
        boolean author = s.getAuteur().getId().equals(user.id());
        if (!user.isModerator() && !(author && target == ReportStatus.RESOLU)) {
            throw ApiException.forbidden("Seul un modérateur peut modifier ce statut.");
        }
        changeStatus(s, target);
        realtime.publish("REPORT_UPDATED", toDto(s, null, null, null));
        return toDto(s, user.id(), null, null);
    }

    private void changeStatus(Signalement s, ReportStatus target) {
        s.setStatus(target);
        if (target == ReportStatus.VALIDE || target == ReportStatus.EN_COURS) {
            alertService.createFromReport(s);
        } else if (!target.isActive()) {
            alertService.deactivateForReport(s.getId());
        }
    }

    private static void adjust(Signalement s, VoteValue v, int delta) {
        if (v == VoteValue.CONFIRM) {
            s.setConfirmations(Math.max(0, s.getConfirmations() + delta));
        } else {
            s.setRejections(Math.max(0, s.getRejections() + delta));
        }
    }

    private Signalement find(Long id) {
        return reports.findById(id).orElseThrow(() -> ApiException.notFound("Signalement"));
    }

    public ReportResponse toDto(Signalement s, Long viewerId, String myVote, Double distance) {
        return new ReportResponse(s.getId(), s.getCategory().name(), s.getCategory().label(), s.getDescription(),
                s.getAddress(), storage.publicUrl(s.getPhotoPath()), s.getStatus().name(), s.getSeverity().name(),
                s.getConfirmations(), s.getRejections(), s.getLatitude(), s.getLongitude(), s.getCreatedAt(),
                s.getUpdatedAt(), s.getExpiresAt(), s.getAuteur().getFullName(),
                viewerId != null && s.getAuteur().getId().equals(viewerId), myVote,
                distance == null ? null : (double) Math.round(distance));
    }

    @Scheduled(fixedDelay = 300_000, initialDelay = 60_000)
    @Transactional
    public void expireReports() {
        int n = reports.expireOld(Instant.now(), ReportStatus.ACTIVE);
        if (n > 0) {
            log.info("{} signalement(s) expiré(s)", n);
            alertService.deactivateExpired();
        }
    }
}
