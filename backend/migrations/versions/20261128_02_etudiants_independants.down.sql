BEGIN;

ALTER TABLE inscriptions DROP CONSTRAINT IF EXISTS inscriptions_id_etudiant_fkey;
ALTER TABLE inscriptions
    ADD CONSTRAINT inscriptions_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES utilisateurs(id_utilisateur);

ALTER TABLE notes DROP CONSTRAINT IF EXISTS notes_id_etudiant_fkey;
ALTER TABLE notes
    ADD CONSTRAINT notes_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES utilisateurs(id_utilisateur);

ALTER TABLE predictions DROP CONSTRAINT IF EXISTS predictions_id_etudiant_fkey;
ALTER TABLE predictions
    ADD CONSTRAINT predictions_id_etudiant_fkey
    FOREIGN KEY (id_etudiant) REFERENCES utilisateurs(id_utilisateur);

ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS matricule VARCHAR(30);

DROP TABLE IF EXISTS etudiants;

COMMIT;
