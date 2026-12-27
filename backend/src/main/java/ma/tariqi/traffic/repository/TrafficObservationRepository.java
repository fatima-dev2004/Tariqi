package ma.tariqi.traffic.repository;

import ma.tariqi.traffic.entity.TrafficObservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface TrafficObservationRepository extends JpaRepository<TrafficObservation, Long> {
    boolean existsByRoadSegmentIdAndBucketAt(Long roadSegmentId, Instant bucketAt);

    long countByObservedAtAfter(Instant after);

    Optional<Instant> findFirstByOrderByObservedAtDesc();

    @Query(value = """
            SELECT COUNT(DISTINCT o.road_segment_id)
            FROM traffic_observations o
            JOIN traffic_road_segments s ON s.id = o.road_segment_id
            WHERE s.active = TRUE AND o.observed_at >= :after
            """, nativeQuery = true)
    long countActiveSegmentsObservedSince(@Param("after") Instant after);
}
