package ma.tariqi.route.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import ma.tariqi.user.entity.Utilisateur;

import java.time.Instant;

@Entity
@Table(name = "trajets")
@Getter
@Setter
@NoArgsConstructor
public class Trajet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "utilisateur_id")
    private Utilisateur utilisateur;

    @Column(name = "origin_label", nullable = false, length = 300)
    private String originLabel;

    @Column(name = "origin_lat", nullable = false)
    private Double originLat;

    @Column(name = "origin_lng", nullable = false)
    private Double originLng;

    @Column(name = "destination_label", nullable = false, length = 300)
    private String destinationLabel;

    @Column(name = "destination_lat", nullable = false)
    private Double destinationLat;

    @Column(name = "destination_lng", nullable = false)
    private Double destinationLng;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TravelMode mode = TravelMode.CAR;

    @Enumerated(EnumType.STRING)
    @Column(name = "route_kind", nullable = false, length = 15)
    private RouteKind routeKind = RouteKind.RAPIDE;

    @Column(name = "distance_m", nullable = false)
    private Double distanceM;

    @Column(name = "planned_duration_s", nullable = false)
    private Double plannedDurationS;

    @Column(name = "travelled_m", nullable = false)
    private Double travelledM = 0.0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private TripStatus status = TripStatus.EN_COURS;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt = Instant.now();

    @Column(name = "ended_at")
    private Instant endedAt;
}
