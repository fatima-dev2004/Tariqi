package ma.tariqi.common;

import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.security.JwtService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static AppProperties props(String secret) {
        AppProperties p = new AppProperties();
        p.getSecurity().setJwtSecret(secret);
        return p;
    }

    @Test
    void roundTrip() {
        JwtService jwt = new JwtService(props("une-cle-de-test-suffisamment-longue-pour-hs256"));
        String token = jwt.generateAccessToken(42L, "fatima@example.ma", List.of("ROLE_USER"));
        var user = jwt.parse(token).orElseThrow();
        assertThat(user.id()).isEqualTo(42L);
        assertThat(user.email()).isEqualTo("fatima@example.ma");
        assertThat(user.roles()).containsExactly("ROLE_USER");
    }

    @Test
    void rejectsTamperedToken() {
        JwtService jwt = new JwtService(props("une-cle-de-test-suffisamment-longue-pour-hs256"));
        String token = jwt.generateAccessToken(1L, "a@b.ma", List.of());
        assertThat(jwt.parse(token + "x")).isEmpty();
    }

    @Test
    void refusesWeakSecret() {
        assertThatThrownBy(() -> new JwtService(props("court"))).isInstanceOf(IllegalStateException.class);
    }
}
