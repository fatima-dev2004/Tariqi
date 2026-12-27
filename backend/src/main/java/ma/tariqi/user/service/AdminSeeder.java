package ma.tariqi.user.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ma.tariqi.common.config.AppProperties;
import ma.tariqi.user.entity.Role;
import ma.tariqi.user.entity.Utilisateur;
import ma.tariqi.user.repository.RoleRepository;
import ma.tariqi.user.repository.UtilisateurRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Crée le compte administrateur à partir de ADMIN_EMAIL / ADMIN_PASSWORD (jamais codé en dur). */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSeeder implements ApplicationRunner {

    private final AppProperties props;
    private final UtilisateurRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder encoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = props.getAdmin().getEmail();
        String password = props.getAdmin().getPassword();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.info("Aucun compte administrateur configuré (ADMIN_EMAIL / ADMIN_PASSWORD).");
            return;
        }
        if (users.existsByEmailIgnoreCase(email)) {
            return;
        }
        Utilisateur admin = new Utilisateur();
        admin.setEmail(email.toLowerCase());
        admin.setFullName(props.getAdmin().getFullName());
        admin.setPasswordHash(encoder.encode(password));
        roles.findByName(Role.USER).ifPresent(admin.getRoles()::add);
        roles.findByName(Role.MODERATOR).ifPresent(admin.getRoles()::add);
        roles.findByName(Role.ADMIN).ifPresent(admin.getRoles()::add);
        users.save(admin);
        log.info("Compte administrateur créé : {}", email);
    }
}
