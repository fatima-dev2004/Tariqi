package ma.tariqi.common.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Exception métier portant un statut HTTP, un code stable et un message en français. */
@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public static ApiException notFound(String what) {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", what + " introuvable.");
    }

    public static ApiException badRequest(String code, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, code, message);
    }

    public static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message);
    }

    public static ApiException forbidden(String message) {
        return new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
    }

    public static ApiException unauthorized(String code, String message) {
        return new ApiException(HttpStatus.UNAUTHORIZED, code, message);
    }

    /** Intégration externe non configurée : l'état est explicite, jamais simulé. */
    public static ApiException notConfigured(String integration, String envVar) {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "INTEGRATION_NOT_CONFIGURED",
                integration + " n'est pas configuré sur le serveur (variable " + envVar + " manquante).");
    }

    public static ApiException upstream(String integration) {
        return new ApiException(HttpStatus.BAD_GATEWAY, "UPSTREAM_ERROR",
                "Le service externe " + integration + " est momentanément indisponible. Réessayez plus tard.");
    }
}
