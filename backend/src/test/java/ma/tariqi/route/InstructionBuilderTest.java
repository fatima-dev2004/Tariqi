package ma.tariqi.route;

import ma.tariqi.route.service.InstructionBuilder;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class InstructionBuilderTest {

    @Test
    void turnRight() {
        assertThat(InstructionBuilder.build("turn", "right", "Boulevard d'Anfa", null))
                .isEqualTo("Tournez à droite sur Boulevard d'Anfa");
    }

    @Test
    void roundaboutExit() {
        assertThat(InstructionBuilder.build("roundabout", "right", "", 2))
                .isEqualTo("Au rond-point, prenez la 2e sortie");
        assertThat(InstructionBuilder.build("roundabout", null, "", 1))
                .startsWith("Au rond-point, prenez la 1re sortie");
    }

    @Test
    void arrival() {
        assertThat(InstructionBuilder.build("arrive", null, "X", null)).isEqualTo("Vous êtes arrivé à destination");
    }
}
