package ma.tariqi.user.service;

import lombok.RequiredArgsConstructor;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.storage.FileStorageService;
import ma.tariqi.report.entity.ReportStatus;
import ma.tariqi.report.repository.SignalementRepository;
import ma.tariqi.route.repository.TrajetRepository;
import ma.tariqi.user.dto.UserDtos.*;
import ma.tariqi.user.dto.UserResponse;
import ma.tariqi.user.entity.LieuFavori;
import ma.tariqi.user.entity.ThemePreference;
import ma.tariqi.user.entity.Utilisateur;
import ma.tariqi.user.repository.LieuFavoriRepository;
import ma.tariqi.user.repository.RefreshTokenRepository;
import ma.tariqi.user.repository.UtilisateurRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UtilisateurRepository users;
    private final LieuFavoriRepository favorites;
    private final RefreshTokenRepository refreshTokens;
    private final TrajetRepository trajets;
    private final SignalementRepository signalements;
    private final PasswordEncoder encoder;
    private final FileStorageService storage;

    public Utilisateur getEntity(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("Utilisateur"));
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long id) {
        return UserResponse.from(getEntity(id));
    }

    @Transactional
    public UserResponse updateProfile(Long id, UpdateProfileRequest req) {
        Utilisateur u = getEntity(id);
        u.setFullName(req.fullName().trim());
        u.setPhone(AuthService.normalizePhone(req.phone()));
        return UserResponse.from(u);
    }

    @Transactional
    public void changePassword(Long id, ChangePasswordRequest req) {
        Utilisateur u = getEntity(id);
        if (!encoder.matches(req.currentPassword(), u.getPasswordHash())) {
            throw ApiException.badRequest("PASSWORD_MISMATCH", "Le mot de passe actuel est incorrect.");
        }
        u.setPasswordHash(encoder.encode(req.newPassword()));
        refreshTokens.revokeAllForUser(id);
    }

    @Transactional
    public UserResponse updatePreferences(Long id, PreferencesRequest req) {
        Utilisateur u = getEntity(id);
        u.setThemePreference(ThemePreference.valueOf(req.themePreference()));
        u.setNotificationsEnabled(req.notificationsEnabled());
        return UserResponse.from(u);
    }

    @Transactional
    public UserResponse updateAvatar(Long id, MultipartFile file) {
        Utilisateur u = getEntity(id);
        u.setAvatarUrl(storage.publicUrl(storage.storeImage(file)));
        return UserResponse.from(u);
    }

    @Transactional
    public void updatePushToken(Long id, PushTokenRequest req) {
        getEntity(id).setPushToken(req.token());
    }

    @Transactional
    public void updateLocation(Long id, LocationUpdateRequest req) {
        Utilisateur u = getEntity(id);
        u.setLastLatitude(req.latitude());
        u.setLastLongitude(req.longitude());
    }

    @Transactional(readOnly = true)
    public UserStatsResponse stats(Long id) {
        long trips = trajets.countByUtilisateurId(id);
        double km = trajets.sumTravelledMeters(id) / 1000.0;
        long reports = signalements.countByAuteurId(id);
        long validated = signalements.countByAuteurIdAndStatusIn(id,
                List.of(ReportStatus.VALIDE, ReportStatus.EN_COURS, ReportStatus.RESOLU));
        long favs = favorites.findByUtilisateurIdOrderByCreatedAtDesc(id).size();
        return new UserStatsResponse(trips, Math.round(km * 10) / 10.0, reports, validated, favs);
    }

    // ---- Lieux favoris ----

    @Transactional(readOnly = true)
    public List<FavoriteResponse> listFavorites(Long userId) {
        return favorites.findByUtilisateurIdOrderByCreatedAtDesc(userId).stream().map(UserService::toDto).toList();
    }

    @Transactional
    public FavoriteResponse addFavorite(Long userId, FavoriteRequest req) {
        if (favorites.existsByUtilisateurIdAndLabelIgnoreCase(userId, req.label().trim())) {
            throw ApiException.conflict("FAVORITE_EXISTS", "Un lieu favori porte déjà ce nom.");
        }
        LieuFavori f = new LieuFavori();
        f.setUtilisateur(getEntity(userId));
        f.setLabel(req.label().trim());
        f.setAddress(req.address());
        f.setIcon(req.icon() == null || req.icon().isBlank() ? "star" : req.icon());
        f.setLatitude(req.latitude());
        f.setLongitude(req.longitude());
        return toDto(favorites.save(f));
    }

    @Transactional
    public void deleteFavorite(Long userId, Long favoriteId) {
        LieuFavori f = favorites.findByIdAndUtilisateurId(favoriteId, userId)
                .orElseThrow(() -> ApiException.notFound("Lieu favori"));
        favorites.delete(f);
    }

    private static FavoriteResponse toDto(LieuFavori f) {
        return new FavoriteResponse(f.getId(), f.getLabel(), f.getAddress(), f.getIcon(), f.getLatitude(), f.getLongitude());
    }
}
