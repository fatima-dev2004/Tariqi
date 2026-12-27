package ma.tariqi.common.config;

import org.springframework.boot.web.client.RestClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

/**
 * Délais réseau appliqués à tous les RestClient.Builder fournis par Spring Boot
 * (le builder est un bean "prototype" : chaque service reçoit sa propre instance).
 */
@Configuration
public class HttpClientConfig {

    @Bean
    public RestClientCustomizer timeoutCustomizer() {
        return builder -> {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(5_000);
            factory.setReadTimeout(45_000);
            builder.requestFactory(factory);
        };
    }
}
