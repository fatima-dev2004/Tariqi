package ma.tariqi.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.ai.dto.AiDtos.*;
import ma.tariqi.ai.entity.ChatMessage;
import ma.tariqi.ai.entity.Conversation;
import ma.tariqi.ai.repository.ChatMessageRepository;
import ma.tariqi.ai.repository.ConversationRepository;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.security.AuthenticatedUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * Orchestration de l'Assistant Tariqi : historique de conversation, boucle d'utilisation d'outils
 * (le modèle interroge les données réelles de l'application), persistance des échanges.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {

    private static final int MAX_TOOL_ROUNDS = 5;
    private static final int HISTORY_MESSAGES = 16;
    private static final DateTimeFormatter FMT =
            DateTimeFormatter.ofPattern("EEEE d MMMM yyyy, HH:mm", Locale.FRENCH).withZone(ZoneId.of("Africa/Casablanca"));

    private final AnthropicClient anthropic;
    private final OpenAiClient openai;
    private final AiTools tools;
    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final ObjectMapper mapper;
    private final AppProperties props;

    private String getProvider() {
        return props.getIntegrations().getAi().getProvider();
    }

    private boolean isConfigured() {
        return "openai".equalsIgnoreCase(getProvider()) ? openai.isConfigured() : anthropic.isConfigured();
    }

    private String getModel() {
        return "openai".equalsIgnoreCase(getProvider()) ? openai.model() : anthropic.model();
    }

    private JsonNode callAiApi(String system, ArrayNode tools, ArrayNode messages) {
        return "openai".equalsIgnoreCase(getProvider()) 
            ? openai.createChatCompletion(system, tools, messages)
            : anthropic.createMessage(system, tools, messages);
    }

    public AiStatus status() {
        String provider = getProvider();
        String providerName = "openai".equalsIgnoreCase(provider) ? "OpenAI" : "Anthropic";
        String keyName = "openai".equalsIgnoreCase(provider) ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
        
        return isConfigured()
                ? new AiStatus(true, providerName, getModel(), "Assistant IA opérationnel.")
                : new AiStatus(false, providerName, null,
                "L'assistant IA n'est pas configuré sur le serveur (" + keyName + " manquante).");
    }

    public ChatResponse chat(AuthenticatedUser user, ChatRequest req) {
        if (!isConfigured()) {
            String keyName = "openai".equalsIgnoreCase(getProvider()) ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
            throw ApiException.notConfigured("L'assistant IA", keyName);
        }
        Conversation conv = req.conversationId() == null ? newConversation(user.id(), req.message())
                : conversations.findByIdAndUtilisateurId(req.conversationId(), user.id())
                .orElseThrow(() -> ApiException.notFound("Conversation"));

        boolean known = req.latitude() != null && req.longitude() != null;
        AiTools.Context ctx = new AiTools.Context(user,
                known ? req.latitude() : props.getCity().getLatitude(),
                known ? req.longitude() : props.getCity().getLongitude(), known);

        // Historique (texte uniquement) + nouveau message
        List<ChatMessage> history = conv.getId() == null ? List.of()
                : new ArrayList<>(messages.findByConversationIdOrderByCreatedAtDesc(conv.getId(),
                PageRequest.of(0, HISTORY_MESSAGES)));
        Collections.reverse(history);
        ArrayNode apiMessages = mapper.createArrayNode();
        for (ChatMessage m : history) {
            appendText(apiMessages, m.getRole() == ChatMessage.Role.USER ? "user" : "assistant", m.getContent());
        }
        appendText(apiMessages, "user", req.message().trim());

        List<String> toolsUsed = new ArrayList<>();
        ArrayNode attachments = mapper.createArrayNode();
        String finalText = null;
        ArrayNode toolDefs = tools.definitions();
        String system = systemPrompt(ctx);

        for (int round = 0; round <= MAX_TOOL_ROUNDS; round++) {
            JsonNode resp = callAiApi(system, toolDefs, apiMessages);
            JsonNode content = resp.path("content");
            StringBuilder text = new StringBuilder();
            List<JsonNode> toolUses = new ArrayList<>();
            for (JsonNode block : content) {
                if ("text".equals(block.path("type").asText())) {
                    text.append(block.path("text").asText());
                } else if ("tool_use".equals(block.path("type").asText())) {
                    toolUses.add(block);
                }
            }
            if (toolUses.isEmpty() || !"tool_use".equals(resp.path("stop_reason").asText()) || round == MAX_TOOL_ROUNDS) {
                finalText = text.toString().trim();
                break;
            }
            ObjectNode assistantTurn = mapper.createObjectNode();
            assistantTurn.put("role", "assistant");
            assistantTurn.set("content", content);
            apiMessages.add(assistantTurn);

            ArrayNode results = mapper.createArrayNode();
            for (JsonNode use : toolUses) {
                String name = use.path("name").asText();
                toolsUsed.add(name);
                AiTools.Result r = tools.execute(name, use.path("input"), ctx);
                if (r.attachment() != null) {
                    attachments.add(r.attachment());
                }
                ObjectNode tr = mapper.createObjectNode();
                tr.put("type", "tool_result");
                tr.put("tool_use_id", use.path("id").asText());
                tr.put("content", toJson(r.data()));
                results.add(tr);
            }
            ObjectNode userTurn = mapper.createObjectNode();
            userTurn.put("role", "user");
            userTurn.set("content", results);
            apiMessages.add(userTurn);
        }
        if (finalText == null || finalText.isBlank()) {
            finalText = "Je n'ai pas pu formuler de réponse. Pouvez-vous reformuler votre question ?";
        }

        if (conv.getId() == null) {
            conv = conversations.save(conv);
        }
        ChatMessage userMsg = save(conv, ChatMessage.Role.USER, req.message().trim(), null);
        ChatMessage reply = save(conv, ChatMessage.Role.ASSISTANT, finalText,
                attachments.isEmpty() ? null : attachments.toString());
        conv.setUpdatedAt(Instant.now());
        conversations.save(conv);
        return new ChatResponse(conv.getId(), toDto(userMsg), toDto(reply), toolsUsed);
    }

    @Transactional(readOnly = true)
    public PageResponse<ConversationDto> list(Long userId, int page) {
        return PageResponse.of(conversations.findByUtilisateurIdOrderByUpdatedAtDesc(userId,
                        PageRequest.of(Math.max(page, 0), 20)),
                c -> new ConversationDto(c.getId(), c.getTitle(), c.getCreatedAt(), c.getUpdatedAt()));
    }

    @Transactional(readOnly = true)
    public List<MessageDto> history(Long userId, Long conversationId) {
        conversations.findByIdAndUtilisateurId(conversationId, userId)
                .orElseThrow(() -> ApiException.notFound("Conversation"));
        return messages.findByConversationIdOrderByCreatedAtAsc(conversationId).stream().map(this::toDto).toList();
    }

    @Transactional
    public void delete(Long userId, Long conversationId) {
        Conversation c = conversations.findByIdAndUtilisateurId(conversationId, userId)
                .orElseThrow(() -> ApiException.notFound("Conversation"));
        conversations.delete(c);
    }

    private String systemPrompt(AiTools.Context ctx) {
        return """
                Tu es « Assistant Tariqi », l'assistant de mobilité urbaine de l'application TARIQI Smart City Mobility,
                déployée à %s (Maroc).
                Rôle : répondre aux questions sur le trafic, proposer des itinéraires, expliquer les alertes,
                trouver des parkings et donner des recommandations de déplacement.

                Règles :
                - Réponds dans la langue de l'utilisateur (français par défaut ; arabe ou darija si l'utilisateur les emploie).
                - Utilise TOUJOURS les outils pour toute information factuelle sur le trafic, les incidents, les alertes,
                  les itinéraires, les parkings ou la météo. N'invente jamais de chiffres, de durées ni d'incidents.
                - Si un outil renvoie une erreur ou indique qu'une source n'est pas configurée (ex. trafic temps réel),
                  dis-le clairement et propose ce qui est disponible (ex. signalements communautaires).
                - Les signalements sont communautaires : précise-le quand tu les cites.
                - Réponses concises, adaptées à un écran mobile (3 à 6 phrases ou une courte liste).
                - Pour la sécurité routière, ne propose jamais d'utiliser le téléphone en conduisant.

                Contexte : nous sommes le %s. Position de l'utilisateur : %s.
                """.formatted(tools.cityName(), FMT.format(Instant.now()),
                ctx.positionKnown()
                        ? String.format(Locale.ROOT, "%.5f, %.5f", ctx.latitude(), ctx.longitude())
                        : "inconnue (le centre de " + tools.cityName() + " est utilisé par défaut)");
    }

    private Conversation newConversation(Long userId, String firstMessage) {
        Conversation c = new Conversation();
        c.setUtilisateurId(userId);
        String t = firstMessage.trim().replaceAll("\\s+", " ");
        c.setTitle(t.length() > 60 ? t.substring(0, 57) + "..." : t);
        return c;
    }

    private ChatMessage save(Conversation conv, ChatMessage.Role role, String content, String attachments) {
        ChatMessage m = new ChatMessage();
        m.setConversation(conv);
        m.setRole(role);
        m.setContent(content);
        m.setAttachmentsJson(attachments);
        return messages.save(m);
    }

    private void appendText(ArrayNode arr, String role, String text) {
        // L'API exige l'alternance user/assistant : on fusionne les messages consécutifs du même rôle
        if (!arr.isEmpty() && role.equals(arr.get(arr.size() - 1).path("role").asText())
                && arr.get(arr.size() - 1).path("content").isTextual()) {
            ObjectNode last = (ObjectNode) arr.get(arr.size() - 1);
            last.put("content", last.path("content").asText() + "\n\n" + text);
            return;
        }
        ObjectNode m = mapper.createObjectNode();
        m.put("role", role);
        m.put("content", text);
        arr.add(m);
    }

    private String toJson(Object o) {
        try {
            return mapper.writeValueAsString(o);
        } catch (Exception e) {
            return "{\"error\":\"sérialisation impossible\"}";
        }
    }

    private MessageDto toDto(ChatMessage m) {
        JsonNode att = null;
        if (m.getAttachmentsJson() != null) {
            try {
                att = mapper.readTree(m.getAttachmentsJson());
            } catch (Exception ignored) {
                // pièces jointes illisibles : ignorées
            }
        }
        return new MessageDto(m.getId(), m.getRole().name(), m.getContent(), att, m.getCreatedAt());
    }
}
