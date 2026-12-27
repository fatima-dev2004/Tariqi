package ma.tariqi.alert.entity;

import ma.tariqi.report.entity.ReportCategory;

public enum AlertType {
    ACCIDENT, ROUTE_BLOQUEE, TRAVAUX, EMBOUTEILLAGE, DANGER, IMPORTANTE;

    public static AlertType fromCategory(ReportCategory c) {
        return switch (c) {
            case ACCIDENT -> ACCIDENT;
            case ROUTE_BLOQUEE -> ROUTE_BLOQUEE;
            case TRAVAUX -> TRAVAUX;
            case EMBOUTEILLAGE -> EMBOUTEILLAGE;
            case DANGER -> DANGER;
            case AUTRE -> IMPORTANTE;
        };
    }
}
