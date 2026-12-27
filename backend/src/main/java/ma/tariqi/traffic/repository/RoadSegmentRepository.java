package ma.tariqi.traffic.repository;

import ma.tariqi.traffic.entity.RoadSegment;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RoadSegmentRepository extends JpaRepository<RoadSegment, Long> {
    long countByActiveTrue();

    @Query(value = """
            SELECT s.* FROM traffic_road_segments s
            LEFT JOIN LATERAL (
                SELECT MAX(o.observed_at) AS latest
                FROM traffic_observations o WHERE o.road_segment_id = s.id
            ) history ON TRUE
            WHERE s.active = TRUE
            ORDER BY history.latest ASC NULLS FIRST, s.id ASC
            """, nativeQuery = true)
    List<RoadSegment> findCollectionCandidates(Pageable pageable);
}
