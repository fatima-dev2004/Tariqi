package ma.tariqi.route.repository;

import ma.tariqi.route.entity.Position;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PositionRepository extends JpaRepository<Position, Long> {

    Optional<Position> findFirstByTrajetIdOrderByRecordedAtDesc(Long trajetId);

    List<Position> findByTrajetIdOrderByRecordedAtAsc(Long trajetId);
}
