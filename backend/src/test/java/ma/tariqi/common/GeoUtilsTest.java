package ma.tariqi.common;

import ma.tariqi.common.util.GeoUtils;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class GeoUtilsTest {

    @Test
    void haversineCasablancaToRabat() {
        // Casablanca (centre) -> Rabat (centre) ≈ 87 km à vol d'oiseau
        double d = GeoUtils.haversine(33.5731, -7.5898, 34.0209, -6.8416);
        assertThat(d / 1000).isCloseTo(86.5, within(2.0));
    }

    @Test
    void simplifyKeepsEndpoints() {
        List<double[]> pts = new ArrayList<>();
        for (int i = 0; i < 1000; i++) {
            pts.add(new double[]{-7.6 + i * 0.0001, 33.5});
        }
        List<double[]> s = GeoUtils.simplify(pts, 50);
        assertThat(s).hasSize(50);
        assertThat(s.get(0)).isEqualTo(pts.get(0));
        assertThat(s.get(49)).isEqualTo(pts.get(999));
    }

    @Test
    void wktUsesLngLatOrder() {
        String wkt = GeoUtils.toLineStringWkt(List.of(new double[]{-7.5, 33.5}, new double[]{-7.6, 33.6}));
        assertThat(wkt).isEqualTo("LINESTRING(-7.500000 33.500000, -7.600000 33.600000)");
    }
}
