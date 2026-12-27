package ma.tariqi.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** DTO d'authentification. Les messages de validation sont en français. */
public final class AuthDtos {

    public static final String PASSWORD_REGEX = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,64}$";
    public static final String PASSWORD_MESSAGE =
            "Le mot de passe doit contenir 8 caractères minimum, dont une majuscule, une minuscule et un chiffre.";
    public static final String PHONE_REGEX = "^(\\+212|0)[5-7]\\d{8}$";
    public static final String PHONE_MESSAGE = "Numéro marocain invalide (ex. 0612345678 ou +212612345678).";

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "Le nom complet est obligatoire.")
            @Size(min = 3, max = 120, message = "Le nom doit contenir entre 3 et 120 caractères.") String fullName,
            @NotBlank(message = "L'email est obligatoire.")
            @Email(message = "Format d'email invalide.") @Size(max = 180) String email,
            @NotBlank(message = "Le téléphone est obligatoire.")
            @Pattern(regexp = PHONE_REGEX, message = PHONE_MESSAGE) String phone,
            @NotBlank(message = "Le mot de passe est obligatoire.")
            @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE) String password
    ) {
    }

    public record LoginRequest(
            @NotBlank(message = "L'email est obligatoire.") @Email(message = "Format d'email invalide.") String email,
            @NotBlank(message = "Le mot de passe est obligatoire.") String password
    ) {
    }

    public record RefreshRequest(@NotBlank String refreshToken) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "L'email est obligatoire.") @Email(message = "Format d'email invalide.") String email
    ) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "L'email est obligatoire.") @Email(message = "Format d'email invalide.") String email,
            @NotBlank(message = "Le code est obligatoire.")
            @Pattern(regexp = "^\\d{6}$", message = "Le code doit contenir 6 chiffres.") String code,
            @NotBlank @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MESSAGE) String newPassword
    ) {
    }

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            long expiresIn,
            String tokenType,
            UserResponse user
    ) {
    }

    public record MessageResponse(String message) {
    }
}
