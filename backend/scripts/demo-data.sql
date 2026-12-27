-- =====================================================================
-- Données de DÉMONSTRATION (facultatives) pour la soutenance.
-- Elles sont explicitement marquées « [DÉMO] » : ce ne sont pas des incidents réels.
-- Prérequis : au moins un utilisateur inscrit (l'auteur sera le premier compte).
-- Exécution : psql -U tariqi -d tariqi -f scripts/demo-data.sql
-- Suppression : DELETE FROM signalements WHERE description LIKE '[DÉMO]%';
-- =====================================================================
INSERT INTO signalements (auteur_id, category, description, address, severity, status, confirmations, latitude, longitude, expires_at)
SELECT u.id, v.category, '[DÉMO] ' || v.description, v.address, v.severity, v.status, v.conf, v.lat, v.lng, now() + interval '12 hours'
FROM (SELECT id FROM utilisateurs ORDER BY id LIMIT 1) u,
(VALUES
  ('ACCIDENT',      'Collision entre deux véhicules, voie de droite occupée', 'Boulevard d''Anfa',          'ELEVEE',  'VALIDE',     3, 33.5866, -7.6325),
  ('EMBOUTEILLAGE', 'Circulation très ralentie aux heures de pointe',          'Boulevard Zerktouni',        'MOYENNE', 'EN_ATTENTE', 1, 33.5862, -7.6232),
  ('TRAVAUX',       'Travaux de voirie, une voie fermée',                      'Boulevard Mohammed V',       'FAIBLE',  'EN_COURS',   2, 33.5948, -7.6115),
  ('ROUTE_BLOQUEE', 'Route fermée pour événement',                             'Corniche Ain Diab',          'ELEVEE',  'VALIDE',     4, 33.5935, -7.6705),
  ('DANGER',        'Nid-de-poule profond',                                     'Rue Ibnou Mounir, Maârif',   'MOYENNE', 'EN_ATTENTE', 0, 33.5795, -7.6355)
) AS v(category, description, address, severity, status, conf, lat, lng);

INSERT INTO alertes (type, title, message, severity, address, radius_m, signalement_id, latitude, longitude, expires_at)
SELECT CASE s.category WHEN 'ROUTE_BLOQUEE' THEN 'ROUTE_BLOQUEE' WHEN 'TRAVAUX' THEN 'TRAVAUX' ELSE 'ACCIDENT' END,
       '[DÉMO] ' || initcap(replace(lower(s.category), '_', ' ')) || ' - ' || s.address,
       s.description, s.severity, s.address, 3000, s.id, s.latitude, s.longitude, s.expires_at
FROM signalements s
WHERE s.description LIKE '[DÉMO]%' AND s.status IN ('VALIDE', 'EN_COURS')
ON CONFLICT DO NOTHING;
