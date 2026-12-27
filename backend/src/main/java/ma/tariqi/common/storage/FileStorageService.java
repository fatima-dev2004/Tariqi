package ma.tariqi.common.storage;

import ma.tariqi.common.config.AppProperties;
import ma.tariqi.common.exception.ApiException;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

/** Stockage local des photos (signalements, avatars). Les noms sont générés côté serveur. */
@Service
public class FileStorageService {

    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", ".jpg", "image/png", ".png", "image/webp", ".webp", "image/heic", ".heic");

    private final Path root;
    private final AppProperties props;

    public FileStorageService(AppProperties props) throws IOException {
        this.props = props;
        this.root = Path.of(props.getStorage().getUploadDir()).toAbsolutePath().normalize();
        Files.createDirectories(root);
    }

    /** Enregistre une image et renvoie son nom de fichier. */
    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("FILE_EMPTY", "Le fichier est vide.");
        }
        String ext = ALLOWED.get(file.getContentType());
        if (ext == null) {
            throw ApiException.badRequest("FILE_TYPE", "Format d'image non supporté (JPEG, PNG, WEBP ou HEIC).");
        }
        String name = UUID.randomUUID() + ext;
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, root.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("Impossible d'enregistrer le fichier", e);
        }
        return name;
    }

    public Resource load(String name) {
        Path file = root.resolve(name).normalize();
        if (!file.startsWith(root) || !Files.exists(file)) {
            throw ApiException.notFound("Fichier");
        }
        try {
            return new UrlResource(file.toUri());
        } catch (MalformedURLException e) {
            throw ApiException.notFound("Fichier");
        }
    }

    public String publicUrl(String name) {
        if (name == null) {
            return null;
        }
        return props.getPublicBaseUrl().replaceAll("/+$", "") + "/api/files/" + name;
    }
}
