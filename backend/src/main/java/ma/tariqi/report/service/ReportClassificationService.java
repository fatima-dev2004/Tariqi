package ma.tariqi.report.service;

import lombok.RequiredArgsConstructor;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.report.dto.ReportClassificationDtos.ClassificationRequest;
import ma.tariqi.report.dto.ReportClassificationDtos.ClassificationResponse;
import ma.tariqi.report.entity.ReportCategory;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.http.client.JdkClientHttpRequestFactory;

import java.net.http.HttpClient;
import java.time.Duration;

@Service
@RequiredArgsConstructor
public class ReportClassificationService {
    private final RestClient.Builder restClientBuilder;
    private final AppProperties properties;

    public ClassificationResponse classify(ClassificationRequest request) {
        var config = properties.getIntegrations().getClassification();
        if (config.getUrl() == null || config.getUrl().isBlank()
                || config.getInternalToken() == null || config.getInternalToken().isBlank()) {
            throw ApiException.notConfigured("Le service de suggestion de catégorie", "AI_CLASSIFICATION_URL/AI_INTERNAL_TOKEN");
        }
        try {
            Duration timeout = Duration.ofSeconds(Math.max(1, config.getTimeoutSeconds()));
            var requestFactory = new JdkClientHttpRequestFactory(
                    HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).connectTimeout(timeout).build());
            requestFactory.setReadTimeout(timeout);
            ClassificationResponse result = restClientBuilder.clone().baseUrl(config.getUrl())
                    .requestFactory(requestFactory).build()
                    .post().uri("/classify")
                    .header("X-Internal-Token", config.getInternalToken())
                    .header(HttpHeaders.CONTENT_TYPE, "application/json")
                    .body(request)
                    .retrieve().body(ClassificationResponse.class);
            if (result == null || !validCategory(result.recommendedCategory()) || result.alternatives() == null
                    || !Double.isFinite(result.confidence()) || result.confidence() < 0 || result.confidence() > 1
                    || result.alternatives().stream().anyMatch(a -> a == null || !validCategory(a.category())
                    || !Double.isFinite(a.score()) || a.score() < 0 || a.score() > 1)) {
                throw ApiException.upstream("classification IA");
            }
            return result;
        } catch (RestClientException ex) {
            throw ApiException.upstream("classification IA");
        }
    }

    private static boolean validCategory(String category) {
        if (category == null) return false;
        try {
            ReportCategory.valueOf(category);
            return true;
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
