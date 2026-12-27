# TARIQI AI integration: Phase 1 and traffic data readiness

## Report classification

The repository's only report examples are five rows in `backend/scripts/demo-data.sql`, each explicitly prefixed `[DÉMO]`. They are excluded by the evaluation tool. There is no report export or reachable database in this workspace, so the number and quality of real stored reports could not be queried. The existing `signalements.category` is submitted by the reporter. `ReportService` derives severity from category when omitted, so that severity field is not an independent training label.

The working feature is a pretrained multilingual zero-shot **suggestion**, not a TARIQI-trained model. The authenticated `/api/reports/classify` endpoint sends only the description to the private Python service. The mobile user must select a category; existing report submission is unchanged. No AI severity is returned. The score is a relative NLI ranking, not calibrated confidence or measured accuracy.

To evaluate a supervised model, prepare privacy-reviewed and independently relabeled data with description, gold category, reviewed timestamp, and language/script annotation where known. Include enough examples for every category and natural variation in French, Arabic, Darija (Arabic and Latin scripts), and English. Exclude demo/duplicate records; remove personal information. The bundled evaluator requires ten examples in each class for a preliminary chronological split, but that is not a guarantee of statistical sufficiency. Report macro-F1, per-category precision/recall, confusion matrix, per-language results, calibration, and review error. Compare character n-gram TF-IDF + class-balanced LinearSVC to the multilingual NLI service on the same time-based holdout. Do not train from user-entered category as if it were an adjudicated gold label.

## Traffic history collection

Migration `V2__traffic_observation_history.sql` adds a stable segment inventory and timestamped TomTom observations. It stores provider speeds, congestion band, closure, collection timestamp, five-minute bucket, and source; database constraints reject invalid speeds and duplicate samples for a segment/bucket. The collector is **disabled by default** (`TRAFFIC_HISTORY_ENABLED=false`), has a bounded batch per run, samples the least recently observed active segments, and records only configured TomTom samples. It produces no predictions.

Before enabling collection:

1. Import an authoritative road inventory for the selected city into `traffic_road_segments`. Use a stable key such as a source identifier plus OSM way/edge ID, retain the source and a GeoJSON LineString, and use a representative point verified to resolve to that road in the traffic provider. Do not generate synthetic IDs or use demo segments.
2. Configure `TOMTOM_API_KEY` and `TRAFFIC_HISTORY_ENABLED=true`. Keep the collection interval at five minutes or set a rate consistent with provider quotas and the number of segments.
3. Check `GET /api/traffic/history/coverage` for the number of active segments, distinct segments sampled in the previous 24 hours, observation count, latest sample, and segment coverage. This endpoint is an operational coverage summary, not a forecast or a guarantee of continuous per-segment coverage.
4. Monitor gaps, provider failures, stale samples, duplicate buckets, speed validity, segment match quality, source quotas, and map-inventory changes. A segment inventory is not included with the project, so the collector remains idle until a real one is imported.

Traffic speed observations are captured when the backend polls the live provider; the timestamp is the backend's collection time, not a provider-issued historical observation time. Archived observations require TomTom contract approval and must respect its retention and redistribution terms. Preserve provider provenance and deletion/retention rules.

An LSTM is a later phase. First collect an adequate chronological history, validate segment alignment and coverage, and compare seasonal/persistence baselines. Only publish segment/route predictions after a time-based holdout evaluation shows an improvement; no prediction endpoint or mobile forecast overlay exists in this phase.

## Deployment and privacy

Compose runs the AI service on the private Compose network and persists its Hugging Face cache in a named volume. Generate a strong `AI_INTERNAL_TOKEN` and share it only between Spring Boot and that service. Do not publish the AI port. The pinned safetensors weights are about 428 MB; the initial download requires network access and the CPU inference image/dependencies need additional disk and memory. If model loading fails, suggestions return as unavailable and manual reporting remains usable. The model is MIT-licensed; review dependencies and model provenance before public deployment.
