package ma.tariqi.report.entity;

public enum Severity {
    FAIBLE(1), MOYENNE(2), ELEVEE(3), CRITIQUE(4);

    private final int weight;

    Severity(int weight) {
        this.weight = weight;
    }

    public int weight() {
        return weight;
    }
}
