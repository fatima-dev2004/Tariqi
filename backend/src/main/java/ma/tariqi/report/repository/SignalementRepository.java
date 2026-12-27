package ma.tariqi.report.repository;

import ma.tariqi.report.entity.ReportStatus;
import ma.tariqi.report.entity.Signalement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface SignalementRepository extends JpaRepository<Signalement, Long> {

    @EntityGraph(attributePaths = "auteur")
    Page<Signalement> findByAuteurIdOrderByCreatedAtDesc(Long auteurId, Pageable pageable);

    long countByAuteurId(Long auteurId);

    long countByAuteurIdAndStatusIn(Long auteurId, Collection<ReportStatus> statuses);

    /** Signalements actifs dans un rayon (index GIST sur geom). */
    @Query(value = """
            SELECT s.* FROM signalements s
            WHERE s.status IN ('EN_ATTENTE', 'VALIDE', 'EN_COURS')
              AND s.expires_at > now()
              AND ST_DWithin(s.geom, ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radius)
            ORDER BY s.created_at DESC
            LIMIT :limit
            """, nativeQuery = true)
    List<Signalement> findActiveNear(@Param("lat") double lat, @Param("lng") double lng,
                                     @Param("radius") double radiusMeters, @Param("limit") int limit);

    /** Signalements actifs à moins de :buffer mètres d'un tracé d'itinéraire (WKT LINESTRING). */
    @Query(value = """
            SELECT s.* FROM signalements s
            WHERE s.status IN ('EN_ATTENTE', 'VALIDE', 'EN_COURS')
              AND s.expires_at > now()
              AND ST_DWithin(s.geom, ST_GeogFromText(:wkt), :buffer)
            """, nativeQuery = true)
    List<Signalement> findActiveAlongLine(@Param("wkt") String lineWkt, @Param("buffer") double bufferMeters);

    @Query(value = """
            SELECT s.* FROM signalements s
            WHERE s.status IN ('EN_ATTENTE', 'VALIDE', 'EN_COURS')
              AND s.expires_at > now()
              AND s.latitude BETWEEN :south AND :north
              AND s.longitude BETWEEN :west AND :east
            """, nativeQuery = true)
    List<Signalement> findActiveInBox(@Param("south") double south, @Param("west") double west,
                                      @Param("north") double north, @Param("east") double east);

    @Modifying
    @Query("update Signalement s set s.status = ma.tariqi.report.entity.ReportStatus.EXPIRE, s.updatedAt = :now "
            + "where s.expiresAt < :now and s.status in :active")
    int expireOld(@Param("now") Instant now, @Param("active") Collection<ReportStatus> active);
}
