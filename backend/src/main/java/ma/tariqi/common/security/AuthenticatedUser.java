package ma.tariqi.common.security;

import java.util.Set;

/** Principal stocké dans le SecurityContext après validation du JWT. */
public record AuthenticatedUser(Long id, String email, Set<String> roles) {

    public boolean hasRole(String role) {
        return roles.contains(role);
    }

    public boolean isModerator() {
        return roles.contains("ROLE_ADMIN") || roles.contains("ROLE_MODERATOR");
    }
}
