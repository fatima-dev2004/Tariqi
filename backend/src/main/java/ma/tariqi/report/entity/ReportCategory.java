package ma.tariqi.report.entity;

import java.time.Duration;

public enum ReportCategory {
    ACCIDENT("Accident", Severity.ELEVEE, Duration.ofHours(3)),
    EMBOUTEILLAGE("Embouteillage", Severity.MOYENNE, Duration.ofHours(2)),
    TRAVAUX("Travaux", Severity.FAIBLE, Duration.ofDays(3)),
    ROUTE_BLOQUEE("Route bloquée", Severity.ELEVEE, Duration.ofHours(12)),
    DANGER("Danger routier", Severity.MOYENNE, Duration.ofHours(6)),
    AUTRE("Autre", Severity.FAIBLE, Duration.ofHours(6));

    private final String label;
    private final Severity defaultSeverity;
    private final Duration defaultLifetime;

    ReportCategory(String label, Severity defaultSeverity, Duration defaultLifetime) {
        this.label = label;
        this.defaultSeverity = defaultSeverity;
        this.defaultLifetime = defaultLifetime;
    }

    public String label() {
        return label;
    }

    public Severity defaultSeverity() {
        return defaultSeverity;
    }

    public Duration defaultLifetime() {
        return defaultLifetime;
    }
}
