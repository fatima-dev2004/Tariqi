package ma.tariqi.user.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.mail.MailService;
import ma.tariqi.common.security.JwtService;
import ma.tariqi.user.dto.AuthDtos.*;
import ma.tariqi.user.dto.UserResponse;
import ma.tariqi.user.entity.PasswordResetToken;
import ma.tariqi.user.entity.RefreshToken;
import ma.tariqi.user.entity.Role;
import ma.tariqi.user.entity.Utilisateur;
import ma.tariqi.user.repository.PasswordResetTokenRepository;
import ma.tariqi.user.repository.RefreshTokenRepository;
import ma.tariqi.user.repository.RoleRepository;
import ma.tariqi.user.repository.UtilisateurRepository;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private static final int MAX_RESET_ATTEMPTS = 5;

    private final UtilisateurRepository users;
    private final RoleRepository roles;
    private final RefreshTokenRepository refreshTokens;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;
    private final MailService mailService;
    private final AppProperties props;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("EMAIL_TAKEN", "Un compte existe déjà avec cet email.");
        }
        Utilisateur u = new Utilisateur();
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        u.setPhone(normalizePhone(req.phone()));
        u.setPasswordHash(encoder.encode(req.password()));
        u.getRoles().add(roles.findByName(Role.USER)
                .orElseThrow(() -> new IllegalStateException("Rôle ROLE_USER absent (migration Flyway ?)")));
        users.save(u);
        return issueTokens(u);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        Utilisateur u = users.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BadCredentialsException("bad"));
        if (!encoder.matches(req.password(), u.getPasswordHash())) {
            throw new BadCredentialsException("bad");
        }
        if (!u.isEnabled()) {
            throw ApiException.forbidden("Ce compte est désactivé.");
        }
        return issueTokens(u);
    }

    /** Rotation du refresh token : l'ancien est révoqué, un nouveau est émis. */
    @Transactional
    public AuthResponse refresh(RefreshRequest req) {
        RefreshToken stored = refreshTokens.findByTokenHash(TokenHasher.sha256(req.refreshToken()))
                .orElseThrow(() -> ApiException.unauthorized("REFRESH_INVALID", "Session invalide. Veuillez vous reconnecter."));
        if (stored.isRevoked()) {
            // Réutilisation d'un jeton révoqué : on invalide toutes les sessions par précaution
            refreshTokens.revokeAllForUser(stored.getUtilisateur().getId());
            throw ApiException.unauthorized("REFRESH_REUSED", "Session invalide. Veuillez vous reconnecter.");
        }
        if (stored.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.unauthorized("REFRESH_EXPIRED", "Session expirée. Veuillez vous reconnecter.");
        }
        stored.setRevoked(true);
        return issueTokens(stored.getUtilisateur());
    }

    @Transactional
    public void logout(RefreshRequest req) {
        refreshTokens.findByTokenHash(TokenHasher.sha256(req.refreshToken())).ifPresent(t -> t.setRevoked(true));
    }

    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest req) {
        if (!mailService.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "INTEGRATION_NOT_CONFIGURED",
                    "L'envoi d'emails n'est pas configuré sur le serveur (MAIL_HOST). "
                            + "Contactez l'administrateur pour réinitialiser votre mot de passe.");
        }
        String generic = "Si un compte existe pour cet email, un code de réinitialisation vient d'être envoyé.";
        users.findByEmailIgnoreCase(req.email().trim()).ifPresent(u -> {
            resetTokens.invalidateAllForUser(u.getId());
            String code = TokenHasher.numericCode();
            PasswordResetToken t = new PasswordResetToken();
            t.setUtilisateur(u);
            t.setTokenHash(TokenHasher.sha256(u.getId() + ":" + code));
            t.setExpiresAt(Instant.now().plus(Duration.ofMinutes(15)));
            resetTokens.save(t);
            try {
                mailService.send(u.getEmail(), "TARIQI - Réinitialisation du mot de passe",
                        "Bonjour " + u.getFullName() + ",\n\nVotre code de réinitialisation est : " + code
                                + "\nIl est valable 15 minutes.\n\nSi vous n'êtes pas à l'origine de cette demande, "
                                + "ignorez ce message.\n\nL'équipe TARIQI");
            } catch (Exception e) {
                log.error("Échec d'envoi de l'email de réinitialisation", e);
                throw ApiException.upstream("SMTP");
            }
        });
        return new MessageResponse(generic);
    }

    @Transactional(noRollbackFor = ApiException.class)
    public MessageResponse resetPassword(ResetPasswordRequest req) {
        ApiException invalid = ApiException.badRequest("RESET_CODE_INVALID", "Code invalide ou expiré.");
        Utilisateur u = users.findByEmailIgnoreCase(req.email().trim()).orElseThrow(() -> invalid);
        PasswordResetToken t = resetTokens.findFirstByUtilisateurIdAndUsedFalseOrderByCreatedAtDesc(u.getId())
                .orElseThrow(() -> invalid);
        if (t.getExpiresAt().isBefore(Instant.now()) || t.getAttempts() >= MAX_RESET_ATTEMPTS) {
            t.setUsed(true);
            throw invalid;
        }
        if (!t.getTokenHash().equals(TokenHasher.sha256(u.getId() + ":" + req.code()))) {
            t.setAttempts(t.getAttempts() + 1);
            if (t.getAttempts() >= MAX_RESET_ATTEMPTS) {
                t.setUsed(true);
            }
            throw invalid;
        }
        t.setUsed(true);
        u.setPasswordHash(encoder.encode(req.newPassword()));
        refreshTokens.revokeAllForUser(u.getId());
        return new MessageResponse("Mot de passe modifié. Vous pouvez vous connecter.");
    }

    private AuthResponse issueTokens(Utilisateur u) {
        String access = jwtService.generateAccessToken(u.getId(), u.getEmail(), u.roleNames());
        String rawRefresh = TokenHasher.randomToken(48);
        RefreshToken rt = new RefreshToken();
        rt.setUtilisateur(u);
        rt.setTokenHash(TokenHasher.sha256(rawRefresh));
        rt.setExpiresAt(Instant.now().plus(Duration.ofDays(props.getSecurity().getRefreshTokenDays())));
        refreshTokens.save(rt);
        return new AuthResponse(access, rawRefresh, jwtService.getAccessTtlSeconds(), "Bearer", UserResponse.from(u));
    }

    public static String normalizePhone(String phone) {
        String p = phone.replaceAll("[\\s.-]", "");
        return p.startsWith("0") ? "+212" + p.substring(1) : p;
    }

    @Scheduled(cron = "0 15 3 * * *")
    @Transactional
    public void purgeTokens() {
        int n = refreshTokens.deleteExpired(Instant.now());
        log.info("Purge des refresh tokens expirés/révoqués : {}", n);
    }
}
