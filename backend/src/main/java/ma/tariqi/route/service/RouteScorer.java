package ma.tariqi.route.service;

import ma.tariqi.report.entity.ReportCategory;
import ma.tariqi.report.entity.Severity;

import java.util.List;

/**
 * Calculs de comparaison des itinéraires, sans aucune donnée inventée :
 * - durée et distance : moteur de routage (OSRM) ;
 * - congestion : flux TomTom si configuré ;
 * - sécurité : signalements communautaires actifs le long du tracé.
 */
public final class RouteScorer {

    private RouteScorer() {
    }

    public record Candidate(double duration, Double trafficDuration, double distance, String congestionLevel,
                            List<Incident> incidents) {
        public double effectiveDuration() {
            return trafficDuration != null ? trafficDuration : duration;
        }
    }

    public record Incident(ReportCategory category, Severity severity) {
    }

    /** Score de sécurité de 0 à 100 (100 = aucun incident connu sur le tracé). */
    public static int safetyScore(List<Incident> incidents, String congestionLevel) {
        double penalty = 0;
        for (Incident i : incidents) {
            double categoryWeight = switch (i.category()) {
                case ACCIDENT, ROUTE_BLOQUEE -> 1.5;
                case DANGER -> 1.3;
                case TRAVAUX, EMBOUTEILLAGE -> 0.8;
                case AUTRE -> 0.5;
            };
            penalty += 6 * categoryWeight * i.severity().weight();
        }
        if ("BLOQUE".equals(congestionLevel)) {
            penalty += 15;
        } else if ("DENSE".equals(congestionLevel)) {
            penalty += 5;
        }
        return (int) Math.max(0, Math.round(100 - penalty));
    }

    public static int fastestIndex(List<Candidate> cs) {
        int best = 0;
        for (int i = 1; i < cs.size(); i++) {
            if (cs.get(i).effectiveDuration() < cs.get(best).effectiveDuration()) {
                best = i;
            }
        }
        return best;
    }

    /** Compromis durée / distance / perturbations, normalisé par rapport au meilleur candidat. */
    public static int balancedIndex(List<Candidate> cs) {
        double minDur = cs.stream().mapToDouble(Candidate::effectiveDuration).min().orElse(1);
        double minDist = cs.stream().mapToDouble(Candidate::distance).min().orElse(1);
        int best = 0;
        double bestScore = Double.MAX_VALUE;
        for (int i = 0; i < cs.size(); i++) {
            Candidate c = cs.get(i);
            double congestion = switch (c.congestionLevel() == null ? "" : c.congestionLevel()) {
                case "BLOQUE" -> 1.8;
                case "DENSE" -> 1.3;
                default -> 1.0;
            };
            double score = 0.45 * c.effectiveDuration() / Math.max(minDur, 1)
                    + 0.35 * c.distance() / Math.max(minDist, 1)
                    + 0.20 * (congestion + 0.15 * c.incidents().size());
            if (score < bestScore) {
                bestScore = score;
                best = i;
            }
        }
        return best;
    }

    /** Itinéraire le plus sûr ; à sécurité égale, le plus court en durée. */
    public static int safestIndex(List<Candidate> cs) {
        int best = 0;
        int bestSafety = -1;
        for (int i = 0; i < cs.size(); i++) {
            int s = safetyScore(cs.get(i).incidents(), cs.get(i).congestionLevel());
            if (s > bestSafety || (s == bestSafety && cs.get(i).effectiveDuration() < cs.get(best).effectiveDuration())) {
                bestSafety = s;
                best = i;
            }
        }
        return best;
    }
}
