package ma.tariqi.user.dto;

import ma.tariqi.user.entity.Utilisateur;

import java.time.Instant;
import java.util.Set;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        String avatarUrl,
        String themePreference,
        boolean notificationsEnabled,
        Set<String> roles,
        Instant createdAt
) {
    public static UserResponse from(Utilisateur u) {
        return new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAvatarUrl(),
                u.getThemePreference().name(), u.isNotificationsEnabled(), u.roleNames(), u.getCreatedAt());
    }
}
