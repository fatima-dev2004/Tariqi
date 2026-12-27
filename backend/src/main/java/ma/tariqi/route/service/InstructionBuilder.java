package ma.tariqi.route.service;

/** Traduction des manœuvres OSRM en instructions de navigation en français. */
public final class InstructionBuilder {

    private InstructionBuilder() {
    }

    public static String build(String type, String modifier, String name, Integer exit) {
        String road = name == null || name.isBlank() ? "" : " sur " + name;
        String dir = direction(modifier);
        if (type == null) {
            return "Continuez" + road;
        }
        return switch (type) {
            case "depart" -> "Démarrez" + road;
            case "arrive" -> "Vous êtes arrivé à destination";
            case "roundabout", "rotary", "roundabout turn" -> exit != null
                    ? "Au rond-point, prenez la " + ordinal(exit) + " sortie" + road
                    : "Entrez dans le rond-point" + road;
            case "exit roundabout", "exit rotary" -> "Sortez du rond-point" + road;
            case "merge" -> "Insérez-vous" + road;
            case "on ramp" -> "Prenez la bretelle" + (dir.isEmpty() ? "" : " " + dir) + road;
            case "off ramp" -> "Prenez la sortie" + (dir.isEmpty() ? "" : " " + dir) + road;
            case "fork" -> "À l'embranchement, restez " + (dir.isEmpty() ? "dans l'axe" : dir) + road;
            case "end of road" -> "Au bout de la route, tournez " + (dir.isEmpty() ? "" : dir) + road;
            case "new name", "continue", "notification" -> "uturn".equals(modifier)
                    ? "Faites demi-tour" + road : "Continuez" + (dir.isEmpty() || "tout droit".equals(dir) ? "" : " " + dir) + road;
            default -> turn(modifier) + road;
        };
    }

    private static String turn(String modifier) {
        if (modifier == null) {
            return "Continuez";
        }
        return switch (modifier) {
            case "left" -> "Tournez à gauche";
            case "right" -> "Tournez à droite";
            case "slight left" -> "Serrez à gauche";
            case "slight right" -> "Serrez à droite";
            case "sharp left" -> "Tournez franchement à gauche";
            case "sharp right" -> "Tournez franchement à droite";
            case "uturn" -> "Faites demi-tour";
            default -> "Continuez tout droit";
        };
    }

    private static String direction(String modifier) {
        if (modifier == null) {
            return "";
        }
        return switch (modifier) {
            case "left", "sharp left" -> "à gauche";
            case "right", "sharp right" -> "à droite";
            case "slight left" -> "légèrement à gauche";
            case "slight right" -> "légèrement à droite";
            case "straight" -> "tout droit";
            default -> "";
        };
    }

    static String ordinal(int n) {
        return n == 1 ? "1re" : n + "e";
    }
}
