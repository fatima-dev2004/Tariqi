package ma.tariqi.route.repository;

import ma.tariqi.route.entity.Trajet;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface TrajetRepository extends JpaRepository<Trajet, Long> {

    Page<Trajet> findByUtilisateurIdOrderByStartedAtDesc(Long userId, Pageable pageable);

    Optional<Trajet> findByIdAndUtilisateurId(Long id, Long userId);

    long countByUtilisateurId(Long userId);

    @Query("select coalesce(sum(t.travelledM), 0) from Trajet t where t.utilisateur.id = :userId")
    double sumTravelledMeters(@Param("userId") Long userId);
}
