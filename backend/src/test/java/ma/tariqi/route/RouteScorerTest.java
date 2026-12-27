package ma.tariqi.route;

import ma.tariqi.report.entity.ReportCategory;
import ma.tariqi.report.entity.Severity;
import ma.tariqi.route.service.RouteScorer;
import ma.tariqi.route.service.RouteScorer.Candidate;
import ma.tariqi.route.service.RouteScorer.Incident;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RouteScorerTest {

    private final Incident accident = new Incident(ReportCategory.ACCIDENT, Severity.ELEVEE);

    @Test
    void safetyIsMaxWithoutIncidents() {
        assertThat(RouteScorer.safetyScore(List.of(), null)).isEqualTo(100);
        assertThat(RouteScorer.safetyScore(List.of(accident), null)).isLessThan(100);
    }

    @Test
    void picksFastestBalancedAndSafest() {
        List<Candidate> cs = List.of(
                new Candidate(1080, null, 6800, null, List.of(accident, accident)), // rapide mais 2 accidents
                new Candidate(1440, null, 7900, null, List.of(accident)),
                new Candidate(1620, null, 8500, null, List.of()));                   // plus sûr
        assertThat(RouteScorer.fastestIndex(cs)).isEqualTo(0);
        assertThat(RouteScorer.safestIndex(cs)).isEqualTo(2);
        assertThat(RouteScorer.balancedIndex(cs)).isBetween(0, 2);
    }

    @Test
    void trafficDurationOverridesFreeFlow() {
        List<Candidate> cs = List.of(
                new Candidate(1000, 2000.0, 6000, "BLOQUE", List.of()),
                new Candidate(1200, 1300.0, 7000, "FLUIDE", List.of()));
        assertThat(RouteScorer.fastestIndex(cs)).isEqualTo(1);
    }
}
