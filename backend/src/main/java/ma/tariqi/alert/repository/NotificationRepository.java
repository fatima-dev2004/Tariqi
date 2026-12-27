package ma.tariqi.alert.repository;

import ma.tariqi.alert.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query("select n.alerteId from Notification n where n.utilisateurId = :userId and n.readAt is not null "
            + "and n.alerteId in :alertIds")
    List<Long> findReadAlertIds(@Param("userId") Long userId, @Param("alertIds") Collection<Long> alertIds);

    @Modifying
    @Query(value = """
            INSERT INTO notifications (utilisateur_id, alerte_id, read_at, created_at)
            VALUES (:userId, :alertId, now(), now())
            ON CONFLICT (utilisateur_id, alerte_id) DO UPDATE SET read_at = COALESCE(notifications.read_at, now())
            """, nativeQuery = true)
    void markRead(@Param("userId") Long userId, @Param("alertId") Long alertId);

    @Modifying
    @Query(value = """
            INSERT INTO notifications (utilisateur_id, alerte_id, created_at)
            VALUES (:userId, :alertId, now())
            ON CONFLICT (utilisateur_id, alerte_id) DO NOTHING
            """, nativeQuery = true)
    void deliver(@Param("userId") Long userId, @Param("alertId") Long alertId);
}
