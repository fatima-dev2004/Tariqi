package ma.tariqi.report.repository;

import ma.tariqi.report.entity.Vote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VoteRepository extends JpaRepository<Vote, Long> {
    Optional<Vote> findBySignalementIdAndUtilisateurId(Long signalementId, Long userId);
}
