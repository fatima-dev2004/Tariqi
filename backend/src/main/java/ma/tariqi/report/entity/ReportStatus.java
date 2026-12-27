package ma.tariqi.report.entity;

import java.util.List;

public enum ReportStatus {
    EN_ATTENTE, VALIDE, EN_COURS, RESOLU, REJETE, EXPIRE;

    public static final List<ReportStatus> ACTIVE = List.of(EN_ATTENTE, VALIDE, EN_COURS);

    public boolean isActive() {
        return ACTIVE.contains(this);
    }
}
