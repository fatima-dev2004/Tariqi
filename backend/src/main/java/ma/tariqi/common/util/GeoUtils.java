package ma.tariqi.common.util;

import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/** Outils géographiques purs (sans dépendance), testables unitairement. */
public final class GeoUtils {

    private static final double EARTH_RADIUS_M = 6_371_008.8;

    private GeoUtils() {
    }

    /** Distance orthodromique (haversine) en mètres. */
    public static double haversine(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
    }

    /**
     * Sous-échantillonne une polyligne [lng, lat] pour limiter la taille du WKT envoyé à PostGIS.
     * Conserve toujours le premier et le dernier point.
     */
    public static List<double[]> simplify(List<double[]> coords, int maxPoints) {
        if (coords.size() <= maxPoints || maxPoints < 2) {
            return coords;
        }
        double step = (coords.size() - 1) / (double) (maxPoints - 1);
        java.util.ArrayList<double[]> out = new java.util.ArrayList<>(maxPoints);
        for (int i = 0; i < maxPoints; i++) {
            out.add(coords.get((int) Math.round(i * step)));
        }
        return out;
    }

    /** Construit un WKT LINESTRING à partir de coordonnées [lng, lat]. */
    public static String toLineStringWkt(List<double[]> coords) {
        if (coords.size() < 2) {
            throw new IllegalArgumentException("Une ligne nécessite au moins deux points");
        }
        return coords.stream()
                .map(c -> String.format(Locale.ROOT, "%.6f %.6f", c[0], c[1]))
                .collect(Collectors.joining(", ", "LINESTRING(", ")"));
    }
}
