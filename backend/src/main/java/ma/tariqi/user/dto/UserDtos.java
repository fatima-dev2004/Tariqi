package ma.tariqi.user.dto;

import jakarta.validation.constraints.*;

public final class UserDtos {

    private UserDtos() {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Le nom complet est obligatoire.")
            @Size(min = 3, max = 120, message = "Le nom doit contenir entre 3 et 120 caractères.") String fullName,
            @NotBlank(message = "Le téléphone est obligatoire.")
            @Pattern(regexp = AuthDtos.PHONE_REGEX, message = AuthDtos.PHONE_MESSAGE) String phone
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Le mot de passe actuel est obligatoire.") String currentPassword,
            @NotBlank @Pattern(regexp = AuthDtos.PASSWORD_REGEX, message = AuthDtos.PASSWORD_MESSAGE) String newPassword
    ) {
    }

    public record PreferencesRequest(
            @NotNull @Pattern(regexp = "DARK|LIGHT|SYSTEM", message = "Thème invalide.") String themePreference,
            @NotNull Boolean notificationsEnabled
    ) {
    }

    public record PushTokenRequest(
            @NotBlank @Size(max = 255) String token
    ) {
    }

    public record LocationUpdateRequest(
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude
    ) {
    }

    public record FavoriteRequest(
            @NotBlank(message = "Le nom du lieu est obligatoire.") @Size(max = 80) String label,
            @Size(max = 300) String address,
            @Size(max = 30) String icon,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude
    ) {
    }

    public record FavoriteResponse(Long id, String label, String address, String icon,
                                   double latitude, double longitude) {
    }

    public record UserStatsResponse(long trips, double totalDistanceKm, long reports, long validatedReports,
                                    long favorites) {
    }
}
