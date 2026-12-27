package ma.tariqi.route.entity;

public enum RouteKind {
    RAPIDE("Plus rapide"), EQUILIBRE("Équilibré"), RECOMMANDE("Plus sûr");

    private final String label;

    RouteKind(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
