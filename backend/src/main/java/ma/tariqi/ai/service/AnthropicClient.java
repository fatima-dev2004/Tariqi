package ma.tariqi.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

/** Client minimal de l'API Messages d'Anthropic (avec utilisation d'outils). */
@Slf4j
@Component
public class AnthropicClient {

    private final RestClient client;
    private final AppProperties.Ai cfg;
    private final ObjectMapper mapper;

    public AnthropicClient(RestClient.Builder builder, AppProperties props, ObjectMapper mapper) {
        this.cfg = props.getIntegrations().getAi();
        this.mapper = mapper;
        this.client = builder.baseUrl(cfg.getBaseUrl()).build();
    }

    public boolean isConfigured() {
        return cfg.isConfigured();
    }

    public String model() {
        return cfg.getModel();
    }

    public JsonNode createMessage(String system, ArrayNode tools, ArrayNode messages) {
        if (!isConfigured()) {
            throw ApiException.notConfigured("L'assistant IA", "ANTHROPIC_API_KEY");
        }
        ObjectNode body = mapper.createObjectNode();
        body.put("model", cfg.getModel());
        body.put("max_tokens", cfg.getMaxTokens());
        body.put("system", system);
        body.set("tools", tools);
        body.set("messages", messages);
        try {
            return client.post().uri("/v1/messages")
                    .header("x-api-key", cfg.getApiKey())
                    .header("anthropic-version", "2023-06-01")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve().body(JsonNode.class);
        } catch (HttpStatusCodeException e) {
            log.warn("Erreur API Anthropic {} : {}", e.getStatusCode(), e.getResponseBodyAsString());
            if (e.getStatusCode().value() == 401) {
                throw ApiException.notConfigured("L'assistant IA (clé API invalide)", "ANTHROPIC_API_KEY");
            }
            throw ApiException.upstream("d'intelligence artificielle");
        } catch (Exception e) {
            log.warn("API Anthropic injoignable : {}", e.getMessage());
            throw ApiException.upstream("d'intelligence artificielle");
        }
    }
}
