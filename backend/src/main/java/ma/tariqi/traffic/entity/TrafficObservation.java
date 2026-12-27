package ma.tariqi.traffic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "traffic_observations", uniqueConstraints =
        @UniqueConstraint(name = "ux_traffic_observation_segment_bucket", columnNames = {"road_segment_id", "bucket_at"}))
@Getter
@Setter
@NoArgsConstructor
public class TrafficObservation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "road_segment_id", nullable = false)
    private RoadSegment roadSegment;

    @Column(name = "bucket_at", nullable = false)
    private Instant bucketAt;

    @Column(name = "observed_at", nullable = false)
    private Instant observedAt;

    @Column(name = "current_speed_kmh", nullable = false)
    private double currentSpeedKmh;

    @Column(name = "free_flow_speed_kmh", nullable = false)
    private double freeFlowSpeedKmh;

    @Column(name = "congestion_level", nullable = false, length = 10)
    private String congestionLevel;

    @Column(name = "road_closure", nullable = false)
    private boolean roadClosure;

    @Column(nullable = false, length = 30)
    private String provider;
}
