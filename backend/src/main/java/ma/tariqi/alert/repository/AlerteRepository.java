package ma.tariqi.alert.repository;

import ma.tariqi.alert.entity.Alerte;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AlerteRepository extends JpaRepository<Alerte, Long> {

    Optional<Alerte> findBySignalementId(Long signalementId);

    /** Alertes actives dont la zone d'effet touche la position de l'utilisateur, ou dans le rayon demandé. */
    @Query(value = """
            SELECT a.* FROM alertes a
            WHERE a.active AND (a.expires_at IS NULL OR a.expires_at > now())
              AND ST_DWithin(a.geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
                             GREATEST(:radius, a.radius_m))
            ORDER BY a.created_at DESC
            LIMIT 200
            """, nativeQuery = true)
    List<Alerte> findActiveNear(@Param("lat") double lat, @Param("lng") double lng, @Param("radius") double radius);

    @Modifying
    @Query(value = """
            UPDATE alertes SET active = false
            WHERE active AND (
                (expires_at IS NOT NULL AND expires_at < now())
                OR signalement_id IN (SELECT id FROM signalements
                                      WHERE status NOT IN ('EN_ATTENTE', 'VALIDE', 'EN_COURS')))
            """, nativeQuery = true)
    int deactivateExpired();
}
