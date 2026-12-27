package ma.tariqi.traffic.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.traffic.dto.TrafficDtos.FlowSample;
import ma.tariqi.traffic.entity.TrafficObservation;
import ma.tariqi.traffic.repository.RoadSegmentRepository;
import ma.tariqi.traffic.repository.TrafficObservationRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "tariqi.integrations.traffic", name = "history-enabled", havingValue = "true")
public class TrafficObservationCollector {
    private static final int COLLECTION_BATCH_SIZE = 16;
    private static final int BUCKET_MINUTES = 5;

    private final RoadSegmentRepository segments;
    private final TrafficObservationRepository observations;
    private final TrafficService trafficService;
    private final AppProperties properties;

    @Scheduled(fixedDelayString = "#{${tariqi.integrations.traffic.history-interval-seconds:300} * 1000}")
    public void collectBatch() {
        if (!trafficService.isLiveConfigured()) {
            log.debug("Traffic history collection skipped: TomTom is not configured");
            return;
        }
        var candidates = segments.findCollectionCandidates(PageRequest.of(0, COLLECTION_BATCH_SIZE));
        for (var segment : candidates) {
            Instant now = Instant.now();
            Instant bucket = now.truncatedTo(ChronoUnit.MINUTES)
                    .minusSeconds((now.atZone(java.time.ZoneOffset.UTC).getMinute() % BUCKET_MINUTES) * 60L);
            if (observations.existsByRoadSegmentIdAndBucketAt(segment.getId(), bucket)) continue;
            try {
                trafficService.sampleForHistory(segment.getCenterLatitude(), segment.getCenterLongitude())
                        .filter(sample -> Double.isFinite(sample.currentSpeed()) && sample.currentSpeed() >= 0
                                && sample.currentSpeed() <= 300 && Double.isFinite(sample.freeFlowSpeed())
                                && sample.freeFlowSpeed() > 0 && sample.freeFlowSpeed() <= 300)
                        .ifPresent(sample -> save(segment, sample, bucket));
            } catch (Exception ex) {
                log.warn("Traffic observation skipped for segment {}: {}", segment.getExternalId(), ex.getMessage());
            }
        }
    }

    protected void save(ma.tariqi.traffic.entity.RoadSegment segment, FlowSample sample, Instant bucket) {
        if (observations.existsByRoadSegmentIdAndBucketAt(segment.getId(), bucket)) return;
        var observation = new TrafficObservation();
        observation.setRoadSegment(segment);
        observation.setBucketAt(bucket);
        observation.setObservedAt(Instant.now());
        observation.setCurrentSpeedKmh(sample.currentSpeed());
        observation.setFreeFlowSpeedKmh(sample.freeFlowSpeed());
        observation.setCongestionLevel(sample.level());
        observation.setRoadClosure(sample.roadClosure());
        observation.setProvider("TOMTOM");
        observations.save(observation);
    }
}
