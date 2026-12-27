package ma.tariqi.common.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuration typée de l'application (préfixe "tariqi").
 * Toutes les valeurs sensibles proviennent de variables d'environnement.
 */
@Data
@ConfigurationProperties(prefix = "tariqi")
public class AppProperties {

    private String publicBaseUrl = "http://localhost:8080";
    private String corsAllowedOrigins = "*";
    private Security security = new Security();
    private Admin admin = new Admin();
    private Storage storage = new Storage();
    private City city = new City();
    private Reports reports = new Reports();
    private Integrations integrations = new Integrations();

    @Data
    public static class Security {
        private String jwtSecret;
        private int accessTokenMinutes = 30;
        private int refreshTokenDays = 30;
    }

    @Data
    public static class Admin {
        private String email;
        private String password;
        private String fullName = "Administrateur TARIQI";
    }

    @Data
    public static class Storage {
        private String uploadDir = "./uploads";
    }

    @Data
    public static class City {
        private String name = "Casablanca";
        private double latitude = 33.5731;
        private double longitude = -7.5898;
        private double bboxSouth = 33.48;
        private double bboxWest = -7.73;
        private double bboxNorth = 33.64;
        private double bboxEast = -7.45;
    }

    @Data
    public static class Reports {
        private int validationThreshold = 3;
        private int rejectionThreshold = 3;
        private int expiryHours = 6;
    }

    @Data
    public static class Integrations {
        private Routing routing = new Routing();
        private Geocoding geocoding = new Geocoding();
        private Overpass overpass = new Overpass();
        private Weather weather = new Weather();
        private Traffic traffic = new Traffic();
        private Ai ai = new Ai();
        private Push push = new Push();
        private Classification classification = new Classification();
    }

    @Data
    public static class Routing {
        private String carUrl;
        private String footUrl;
        private String bikeUrl;
    }

    @Data
    public static class Geocoding {
        private String nominatimUrl;
        private String userAgent;
    }

    @Data
    public static class Overpass {
        private String url;
    }

    @Data
    public static class Weather {
        private String url;
    }

    @Data
    public static class Traffic {
        private String tomtomApiKey;
        private int sampleGridSize = 4;
        private int cacheSeconds = 120;
        private boolean historyEnabled = false;
        private int historyIntervalSeconds = 300;

        public boolean isConfigured() {
            return tomtomApiKey != null && !tomtomApiKey.isBlank();
        }
    }

    @Data
    public static class Ai {
        private String provider = "anthropic";
        private String apiKey;
        private String model;
        private String baseUrl = "https://api.anthropic.com";
        private int maxTokens = 1024;

        public boolean isConfigured() {
            return apiKey != null && !apiKey.isBlank();
        }
    }

    @Data
    public static class Push {
        private String expoUrl;
        private boolean enabled = true;
    }

    @Data
    public static class Classification {
        private String url;
        private String internalToken;
        private int timeoutSeconds = 30;
    }
}
