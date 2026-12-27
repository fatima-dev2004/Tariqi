package ma.tariqi.user;

import ma.tariqi.user.dto.AuthDtos;
import ma.tariqi.user.service.AuthService;
import ma.tariqi.user.service.TokenHasher;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ValidationRulesTest {

    @Test
    void passwordPolicy() {
        assertThat("Tariqi2026".matches(AuthDtos.PASSWORD_REGEX)).isTrue();
        assertThat("tariqi2026".matches(AuthDtos.PASSWORD_REGEX)).isFalse();
        assertThat("Court1".matches(AuthDtos.PASSWORD_REGEX)).isFalse();
    }

    @Test
    void moroccanPhone() {
        assertThat("0612345678".matches(AuthDtos.PHONE_REGEX)).isTrue();
        assertThat("+212712345678".matches(AuthDtos.PHONE_REGEX)).isTrue();
        assertThat("0812345678".matches(AuthDtos.PHONE_REGEX)).isFalse();
        assertThat(AuthService.normalizePhone("06 12 34 56 78")).isEqualTo("+212612345678");
    }

    @Test
    void tokensAreHashed() {
        String raw = TokenHasher.randomToken(32);
        assertThat(TokenHasher.sha256(raw)).hasSize(64).isNotEqualTo(raw);
        assertThat(TokenHasher.numericCode()).matches("\\d{6}");
    }
}
