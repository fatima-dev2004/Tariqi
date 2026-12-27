package ma.tariqi.user.repository;

import ma.tariqi.user.entity.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {

    @Query("select u from Utilisateur u where lower(u.email) = lower(:email)")
    Optional<Utilisateur> findByEmailIgnoreCase(@Param("email") String email);

    @Query("select count(u) > 0 from Utilisateur u where lower(u.email) = lower(:email)")
    boolean existsByEmailIgnoreCase(@Param("email") String email);

    /** Utilisateurs à notifier : position connue dans le rayon (ou position inconnue). */
    @Query(value = """
            SELECT * FROM utilisateurs u
            WHERE u.enabled AND u.notifications_enabled
              AND (u.last_latitude IS NULL OR ST_DWithin(
                    ST_SetSRID(ST_MakePoint(u.last_longitude, u.last_latitude), 4326)::geography,
                    ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography, :radius))
            """, nativeQuery = true)
    List<Utilisateur> findNotifiableNear(@Param("lat") double lat, @Param("lng") double lng,
                                         @Param("radius") double radiusMeters);
}
