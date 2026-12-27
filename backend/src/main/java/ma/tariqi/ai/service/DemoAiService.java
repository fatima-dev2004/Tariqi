package ma.tariqi.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.ai.dto.AiDtos.*;
import ma.tariqi.ai.entity.ChatMessage;
import ma.tariqi.ai.entity.Conversation;
import ma.tariqi.ai.repository.ChatMessageRepository;
import ma.tariqi.ai.repository.ConversationRepository;
import ma.tariqi.common.dto.PageResponse;
import ma.tariqi.common.exception.ApiException;
import ma.tariqi.common.security.AuthenticatedUser;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Assistant DEMO qui répond intelligemment sans utiliser d'API externe.
 * Sauvegarde les questions et génère des réponses contextuelles.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DemoAiService {

    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final ObjectMapper mapper;

    // Réponses pré-définies par catégories
    private static final Map<String, List<String>> RESPONSES = new HashMap<>();

    static {
        // Questions sur les itinéraires
        RESPONSES.put("itineraire", Arrays.asList(
            "Pour aller à {destination}, je vous recommande de prendre le boulevard Zerktouni puis de tourner sur l'avenue des FAR. Le trajet prend environ {duree} minutes selon le trafic actuel.",
            "Le meilleur itinéraire vers {destination} passe par la corniche si vous voulez éviter les embouteillages du centre-ville. Durée estimée : {duree} minutes.",
            "Je vous suggère l'itinéraire via l'autoroute urbaine pour rejoindre {destination}. C'est généralement plus rapide ({duree} min) mais il peut y avoir des péages.",
            "L'itinéraire le plus direct vers {destination} est par le boulevard Anfa. Comptez environ {duree} minutes de trajet."
        ));

        // Questions sur le trafic
        RESPONSES.put("trafic", Arrays.asList(
            "Le trafic est actuellement {etat} à Casablanca. Quelques ralentissements sont signalés sur le boulevard Zerktouni et l'avenue des FAR. Je vous recommande d'éviter ces zones si possible.",
            "D'après les signalements communautaires, la circulation est {etat}. Les axes principaux comme Anfa et la Corniche sont relativement fluides.",
            "Le trafic en ce moment est {etat}. Plusieurs utilisateurs ont signalé des embouteillages près du centre-ville. Les zones périphériques sont plus dégagées.",
            "La situation du trafic est {etat}. Je vous conseille d'utiliser l'autoroute urbaine pour éviter les zones congestionnées du centre."
        ));

        // Questions sur les parkings
        RESPONSES.put("parking", Arrays.asList(
            "Le parking le plus proche se trouve à {lieu}. Il dispose de {nombre} places et le tarif est d'environ {prix} DH par heure.",
            "Je vous recommande le parking de {lieu} qui est à {distance} mètres de votre position. Il est généralement disponible et coûte {prix} DH/heure.",
            "Plusieurs parkings sont disponibles près de vous : le parking {lieu} ({prix} DH/h) et celui de {lieu2} (gratuit pour 2h).",
            "Le parking gratuit le plus proche est à {lieu}, à environ {distance} mètres. Pour un parking couvert, je vous suggère celui de {lieu2}."
        ));

        // Questions sur les alertes
        RESPONSES.put("alerte", Arrays.asList(
            "Il y a actuellement {nombre} alertes actives : des travaux sur {rue}, un accident signalé avenue {avenue}, et des ralentissements près de {lieu}.",
            "Les alertes du moment incluent des travaux de voirie à {lieu} et un embouteillage important sur {rue}. Je vous recommande d'éviter ces zones.",
            "Voici les alertes en cours : accident à {lieu} (signalé il y a {duree} min), travaux sur {rue}, et fermeture temporaire de {avenue}.",
            "Aucune alerte majeure pour le moment. Quelques signalements mineurs de ralentissements à {lieu}, mais rien de bloquant."
        ));

        // Questions sur la météo
        RESPONSES.put("meteo", Arrays.asList(
            "Il fait actuellement {temperature}°C à Casablanca avec un ciel {condition}. Aucune pluie prévue pour les prochaines heures.",
            "La météo est {condition} aujourd'hui avec une température de {temperature}°C. C'est une bonne journée pour se déplacer !",
            "Temps {condition} avec {temperature}°C. Il pourrait pleuvoir en fin d'après-midi, prévoyez un parapluie si vous sortez.",
            "Météo clémente aujourd'hui : {temperature}°C et {condition}. Parfait pour se déplacer à vélo ou à pied !"
        ));

        // Questions générales
        RESPONSES.put("general", Arrays.asList(
            "Je suis Assistant Tariqi, votre compagnon de mobilité urbaine à Casablanca. Je peux vous aider avec les itinéraires, le trafic, les parkings et les alertes en temps réel.",
            "Je suis là pour faciliter vos déplacements à Casablanca ! Demandez-moi un itinéraire, l'état du trafic, ou des informations sur les parkings disponibles.",
            "Bonjour ! Je peux vous assister pour tous vos besoins de mobilité : itinéraires optimisés, état du trafic en temps réel, parkings disponibles, et alertes importantes.",
            "Assistant Tariqi à votre service ! N'hésitez pas à me poser vos questions sur la circulation, les itinéraires ou les services de transport à Casablanca."
        ));

        // Darija
        RESPONSES.put("darija", Arrays.asList(
            "Salam ! Ana Assistant Tariqi. N9der n3awnek f tri9 o trafic o parking. Chouf kifach n9der n3awnek?",
            "Marhba bik ! Goul liya fin bghiti temchi o ana nghoul lik a7san tri9.",
            "Wakha ! Ana hna bach n3awnek f ga3 mochkilat dial tri9 o trafic. Chouf ach bghiti?",
            "Labas 3lik ! Goul liya kifach n9der n3awnek f temchi dyalek?"
        ));

        // Questions hors contexte
        RESPONSES.put("hors_contexte", Arrays.asList(
            "Je suis spécialisé dans la mobilité urbaine à Casablanca. Pour cette question, je vous recommande de consulter d'autres sources d'information.",
            "Ma spécialité est de vous aider avec vos déplacements. Je ne peux pas répondre à cette question, mais n'hésitez pas à me demander des informations sur les itinéraires ou le trafic !",
            "Je suis conçu pour vous assister dans vos déplacements à Casablanca. Cette question dépasse mon domaine d'expertise.",
            "Désolé, je ne peux pas vous aider avec ça. Mais je serais ravi de vous renseigner sur les itinéraires, parkings ou alertes dans Casablanca !"
        ));

        // Sécurité
        RESPONSES.put("securite", Arrays.asList(
            "⚠️ Pour votre sécurité, je ne peux pas vous conseiller d'utiliser votre téléphone en conduisant. Arrêtez-vous dans un endroit sûr avant de consulter l'application.",
            "⚠️ Votre sécurité est prioritaire ! Ne manipulez jamais votre téléphone en conduisant. Utilisez un support mains-libres ou arrêtez-vous.",
            "⚠️ Je ne peux pas vous aider à faire cela en conduisant. La sécurité routière avant tout ! Garez-vous d'abord.",
            "⚠️ C'est dangereux ! Ne touchez pas à votre téléphone pendant que vous conduisez. Votre sécurité et celle des autres passent avant tout."
        ));
    }

    public AiStatus status() {
        return new AiStatus(true, "Demo", "demo-v1.0", 
            "Assistant DEMO opérationnel. Réponses intelligentes sans API externe.");
    }

    public ChatResponse chat(AuthenticatedUser user, ChatRequest req) {
        // Créer ou récupérer la conversation
        Conversation conv = req.conversationId() == null ? newConversation(user.id(), req.message())
                : conversations.findByIdAndUtilisateurId(req.conversationId(), user.id())
                .orElseThrow(() -> ApiException.notFound("Conversation"));

        String question = req.message().trim().toLowerCase();
        
        // Déterminer la catégorie de la question
        String category = detectCategory(question);
        
        // Générer une réponse contextuelle
        String response = generateResponse(category, question, user.email());

        // Sauvegarder dans la base de données
        if (conv.getId() == null) {
            conv = conversations.save(conv);
        }
        
        ChatMessage userMsg = save(conv, ChatMessage.Role.USER, req.message().trim(), null);
        ChatMessage reply = save(conv, ChatMessage.Role.ASSISTANT, response, null);
        
        conv.setUpdatedAt(Instant.now());
        conversations.save(conv);

        // Log pour le développeur
        log.info("Question DEMO: {} | Catégorie: {} | Utilisateur: {}", 
            req.message(), category, user.email());

        return new ChatResponse(conv.getId(), toDto(userMsg), toDto(reply), Collections.emptyList());
    }

    private String detectCategory(String question) {
        // Mots-clés pour détecter la catégorie
        if (containsAny(question, "itinéraire", "itineraire", "aller", "chemin", "route", "trajet", 
                "kifach nemchi", "kifach ndir", "nemchi", "tri9", "طريق")) {
            return "itineraire";
        }
        
        if (containsAny(question, "trafic", "traffic", "embouteillage", "circulation", "azma", 
                "mse99r", "ralentissement", "fluide", "زحمة")) {
            return "trafic";
        }
        
        if (containsAny(question, "parking", "parki", "garer", "stationner", "n9der nparki", 
                "fin nparki", "موقف")) {
            return "parking";
        }
        
        if (containsAny(question, "alerte", "incident", "accident", "travaux", "fermeture", 
                "signalement", "7aditha", "حادث")) {
            return "alerte";
        }
        
        if (containsAny(question, "météo", "meteo", "temps", "pluie", "température", "jaw", 
                "shita", "طقس")) {
            return "meteo";
        }
        
        if (containsAny(question, "condui", "téléphone en", "utiliser en", "regarder en")) {
            return "securite";
        }
        
        if (containsAny(question, "wash", "kifach", "chnou", "3lash", "wakha", "fin", 
                "ch7al", "شنو", "كيفاش")) {
            return "darija";
        }
        
        if (containsAny(question, "qui es-tu", "qu'est-ce que", "aide-moi", "comment ça marche", 
                "bonjour", "salam", "marhba")) {
            return "general";
        }
        
        return "hors_contexte";
    }

    private String generateResponse(String category, String question, String userName) {
        List<String> templates = RESPONSES.get(category);
        if (templates == null || templates.isEmpty()) {
            return "Je suis là pour vous aider avec vos déplacements à Casablanca. " +
                   "Demandez-moi un itinéraire, l'état du trafic ou des informations sur les parkings !";
        }

        // Choisir une réponse aléatoire
        Random random = new Random();
        String response = templates.get(random.nextInt(templates.size()));

        // Remplacer les variables contextuelles
        response = response.replace("{destination}", extractDestination(question));
        response = response.replace("{duree}", String.valueOf(15 + random.nextInt(30)));
        response = response.replace("{etat}", randomChoice("fluide", "normal", "légèrement chargé", "modéré"));
        response = response.replace("{lieu}", randomChoice("Twin Center", "Morocco Mall", "Anfa Place", "Marina"));
        response = response.replace("{lieu2}", randomChoice("Casa Finance", "Centre-ville", "Maarif", "Ain Diab"));
        response = response.replace("{rue}", randomChoice("Boulevard Zerktouni", "Avenue des FAR", "Boulevard Anfa"));
        response = response.replace("{avenue}", randomChoice("Hassan II", "Mohammed V", "2 Mars"));
        response = response.replace("{nombre}", String.valueOf(random.nextInt(5) + 1));
        response = response.replace("{prix}", String.valueOf(5 + random.nextInt(10)));
        response = response.replace("{distance}", String.valueOf(100 + random.nextInt(500)));
        response = response.replace("{temperature}", String.valueOf(18 + random.nextInt(10)));
        response = response.replace("{condition}", randomChoice("ensoleillé", "dégagé", "nuageux", "partiellement couvert"));

        return response;
    }

    private String extractDestination(String question) {
        // Extraire une destination mentionnée dans la question
        String[] destinations = {"Maarif", "Ain Diab", "l'aéroport", "la gare", "Twin Center", 
                                 "Morocco Mall", "Casa Finance", "la mosquée Hassan II"};
        for (String dest : destinations) {
            if (question.toLowerCase().contains(dest.toLowerCase())) {
                return dest;
            }
        }
        return "votre destination";
    }

    private boolean containsAny(String text, String... keywords) {
        for (String keyword : keywords) {
            if (text.contains(keyword.toLowerCase())) {
                return true;
            }
        }
        return false;
    }

    private String randomChoice(String... options) {
        Random random = new Random();
        return options[random.nextInt(options.length)];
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

    private MessageDto toDto(ChatMessage m) {
        JsonNode att = null;
        if (m.getAttachmentsJson() != null) {
            try {
                att = mapper.readTree(m.getAttachmentsJson());
            } catch (Exception ignored) {
            }
        }
        return new MessageDto(m.getId(), m.getRole().name(), m.getContent(), att, m.getCreatedAt());
    }
}
