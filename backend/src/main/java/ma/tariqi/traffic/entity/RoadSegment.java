package ma.tariqi.traffic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "traffic_road_segments", uniqueConstraints =
        @UniqueConstraint(name = "ux_traffic_road_segment_source_id", columnNames = {"source", "external_id"}))
@Getter
@Setter
@NoArgsConstructor
public class RoadSegment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String source;

    @Column(name = "external_id", nullable = false, length = 160)
    private String externalId;

    @Column(name = "road_name", length = 300)
    private String roadName;

    @Column(name = "center_latitude", nullable = false)
    private double centerLatitude;

    @Column(name = "center_longitude", nullable = false)
    private double centerLongitude;

    @Column(name = "geometry_geojson", nullable = false, columnDefinition = "text")
    private String geometryGeojson;

    @Column(nullable = false)
    private boolean active = true;
}
