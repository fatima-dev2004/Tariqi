package ma.tariqi.user.repository;

import ma.tariqi.user.entity.LieuFavori;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LieuFavoriRepository extends JpaRepository<LieuFavori, Long> {
    List<LieuFavori> findByUtilisateurIdOrderByCreatedAtDesc(Long userId);

    Optional<LieuFavori> findByIdAndUtilisateurId(Long id, Long userId);

    boolean existsByUtilisateurIdAndLabelIgnoreCase(Long userId, String label);
}
