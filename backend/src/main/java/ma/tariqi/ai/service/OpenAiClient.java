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

/** Client de l'API OpenAI Chat Completions (avec utilisation d'outils). */
@Slf4j
@Component
public class OpenAiClient {

    private final RestClient client;
    private final AppProperties.Ai cfg;
    private final ObjectMapper mapper;

    public OpenAiClient(RestClient.Builder builder, AppProperties props, ObjectMapper mapper) {
        this.cfg = props.getIntegrations().getAi();
        this.mapper = mapper;
        this.client = builder.baseUrl("https://api.openai.com").build();
    }

    public boolean isConfigured() {
        return cfg.isConfigured();
    }

    public String model() {
        return cfg.getModel();
    }

    public JsonNode createChatCompletion(String system, ArrayNode tools, ArrayNode messages) {
        if (!isConfigured()) {
            throw ApiException.notConfigured("L'assistant IA", "OPENAI_API_KEY");
        }

        // Convertir les messages Anthropic format vers OpenAI format
        ArrayNode openAiMessages = mapper.createArrayNode();
        
        // Ajouter le message système
        ObjectNode systemMsg = mapper.createObjectNode();
        systemMsg.put("role", "system");
        systemMsg.put("content", system);
        openAiMessages.add(systemMsg);

        // Ajouter les messages utilisateur/assistant
        for (JsonNode msg : messages) {
            ObjectNode openAiMsg = mapper.createObjectNode();
            openAiMsg.put("role", msg.get("role").asText());
            
            JsonNode content = msg.get("content");
            if (content.isArray()) {
                // Prendre le premier élément texte
                for (JsonNode block : content) {
                    if (block.has("type") && "text".equals(block.get("type").asText())) {
                        openAiMsg.put("content", block.get("text").asText());
                        break;
                    }
                }
            } else {
                openAiMsg.put("content", content.asText());
            }
            
            // Gérer les tool_calls si présents
            if (msg.has("tool_calls")) {
                openAiMsg.set("tool_calls", msg.get("tool_calls"));
            }
            
            openAiMessages.add(openAiMsg);
        }

        // Convertir les outils Anthropic format vers OpenAI format
        ArrayNode openAiTools = mapper.createArrayNode();
        for (JsonNode tool : tools) {
            ObjectNode openAiTool = mapper.createObjectNode();
            openAiTool.put("type", "function");
            ObjectNode function = mapper.createObjectNode();
            function.put("name", tool.get("name").asText());
            function.put("description", tool.get("description").asText());
            function.set("parameters", tool.get("input_schema"));
            openAiTool.set("function", function);
            openAiTools.add(openAiTool);
        }

        ObjectNode body = mapper.createObjectNode();
        body.put("model", cfg.getModel());
        body.put("max_tokens", cfg.getMaxTokens());
        body.set("messages", openAiMessages);
        if (openAiTools.size() > 0) {
            body.set("tools", openAiTools);
        }

        try {
            JsonNode response = client.post().uri("/v1/chat/completions")
                    .header("Authorization", "Bearer " + cfg.getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve().body(JsonNode.class);

            // Convertir la réponse OpenAI vers le format Anthropic pour compatibilité
            return convertToAnthropicFormat(response);
        } catch (HttpStatusCodeException e) {
            log.warn("Erreur API OpenAI {} : {}", e.getStatusCode(), e.getResponseBodyAsString());
            if (e.getStatusCode().value() == 401) {
                throw ApiException.notConfigured("L'assistant IA (clé API invalide)", "OPENAI_API_KEY");
            }
            throw ApiException.upstream("d'intelligence artificielle");
        } catch (Exception e) {
            log.warn("API OpenAI injoignable : {}", e.getMessage());
            throw ApiException.upstream("d'intelligence artificielle");
        }
    }

    private JsonNode convertToAnthropicFormat(JsonNode openAiResponse) {
        ObjectNode anthropicResponse = mapper.createObjectNode();
        
        JsonNode choice = openAiResponse.get("choices").get(0);
        JsonNode message = choice.get("message");
        
        anthropicResponse.put("id", openAiResponse.get("id").asText());
        anthropicResponse.put("type", "message");
        anthropicResponse.put("role", "assistant");
        anthropicResponse.put("model", openAiResponse.get("model").asText());
        
        // Convertir le contenu
        ArrayNode content = mapper.createArrayNode();
        if (message.has("content") && message.get("content") != null && !message.get("content").isNull()) {
            ObjectNode textBlock = mapper.createObjectNode();
            textBlock.put("type", "text");
            textBlock.put("text", message.get("content").asText());
            content.add(textBlock);
        }
        
        // Convertir les tool_calls en tool_use blocks
        if (message.has("tool_calls")) {
            for (JsonNode toolCall : message.get("tool_calls")) {
                ObjectNode toolUseBlock = mapper.createObjectNode();
                toolUseBlock.put("type", "tool_use");
                toolUseBlock.put("id", toolCall.get("id").asText());
                toolUseBlock.put("name", toolCall.get("function").get("name").asText());
                try {
                    JsonNode args = mapper.readTree(toolCall.get("function").get("arguments").asText());
                    toolUseBlock.set("input", args);
                } catch (Exception e) {
                    log.warn("Impossible de parser les arguments du tool call: {}", e.getMessage());
                }
                content.add(toolUseBlock);
            }
        }
        
        anthropicResponse.set("content", content);
        
        // Déterminer le stop_reason
        String finishReason = choice.get("finish_reason").asText();
        String stopReason = switch (finishReason) {
            case "tool_calls" -> "tool_use";
            case "stop" -> "end_turn";
            case "length" -> "max_tokens";
            default -> finishReason;
        };
        anthropicResponse.put("stop_reason", stopReason);
        
        // Ajouter les tokens
        if (openAiResponse.has("usage")) {
            ObjectNode usage = mapper.createObjectNode();
            usage.put("input_tokens", openAiResponse.get("usage").get("prompt_tokens").asInt());
            usage.put("output_tokens", openAiResponse.get("usage").get("completion_tokens").asInt());
            anthropicResponse.set("usage", usage);
        }
        
        return anthropicResponse;
    }
}
