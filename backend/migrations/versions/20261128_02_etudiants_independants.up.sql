BEGIN;

CREATE TABLE IF NOT EXISTS etudiants (
    id_etudiant SERIAL PRIMARY KEY,
    nom VARCHAR(100) NOT NULL,
    prenom VARCHAR(100) NOT NULL,
    matricule VARCHAR(30) NOT NULL UNIQUE
);

CREATE INDEX IF NOT EXISTS ix_etudiants_id_etudiant ON etudiants (id_etudiant);
CREATE INDEX IF NOT EXISTS ix_etudiants_matricule ON etudiants (matricule);

INSERT INTO etudiants (id_etudiant, nom, prenom, matricule)
SELECT DISTINCT ON (ids.id_etudiant)
    ids.id_etudiant,
    COALESCE(u.nom, 'Étudiant'),
    COALESCE(u.prenom, 'Sans nom'),
    COALESCE(NULLIF(u.matricule, ''), 'ETU-' || ids.id_etudiant::text)
FROM (
    SELECT id_etudiant FROM inscriptions
    UNION
    SELECT id_etudiant FROM notes
    UNION
    SELECT id_etudiant FROM predictions
    UNION
    SELECT id_utilisateur AS id_etudiant
    FROM utilisateurs
    WHERE role = 'ETUDIANT'
) ids
LEFT JOIN utilisateurs u ON u.id_utilisateur = ids.id_etudiant
ON CONFLICT (id_etudiant) DO NOTHING;

ALTER TABLE inscriptions DROP CONSTRAINT IF EXISTS inscriptions_id_etudiant_fkey;
ALTER TABLE inscriptions
    ADD CONSTRAINT inscriptions_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant);

ALTER TABLE notes DROP CONSTRAINT IF EXISTS notes_id_etudiant_fkey;
ALTER TABLE notes
    ADD CONSTRAINT notes_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant);

ALTER TABLE predictions DROP CONSTRAINT IF EXISTS predictions_id_etudiant_fkey;
ALTER TABLE predictions
    ADD CONSTRAINT predictions_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES etudiants(id_etudiant);

ALTER TABLE utilisateurs DROP COLUMN IF EXISTS matricule;

SELECT setval(
    pg_get_serial_sequence('etudiants', 'id_etudiant'),
    COALESCE((SELECT MAX(id_etudiant) FROM etudiants), 1),
    EXISTS (SELECT 1 FROM etudiants)
);

COMMIT;
