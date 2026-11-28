BEGIN;

DO $migration$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM inscriptions
        GROUP BY id_etudiant, id_parcours, annee_universitaire
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Migration 20261127_01 annulée : doublons inscription/étudiant/parcours/année à examiner.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM notes
        GROUP BY id_evaluation, id_etudiant
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION
            'Migration 20261127_01 annulée : doublons de notes pour un étudiant et une évaluation à examiner.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM inscriptions i
        JOIN utilisateurs u ON u.id_utilisateur = i.id_etudiant
        WHERE u.role <> 'ETUDIANT'
    ) THEN
        RAISE EXCEPTION
            'Migration 20261127_01 annulée : inscriptions liées à un compte qui n''a pas le rôle ETUDIANT.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM evaluations
        GROUP BY id_matiere
        HAVING SUM(ponderation) > 100
    ) THEN
        RAISE EXCEPTION
            'Migration 20261127_01 annulée : une ou plusieurs matières dépassent 100 % de pondération.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM notes n
        JOIN evaluations e ON e.id_evaluation = n.id_evaluation
        WHERE n.note_obtenue < 0 OR n.note_obtenue > e.note_maximale
    ) THEN
        RAISE EXCEPTION
            'Migration 20261127_01 annulée : des notes sont négatives ou dépassent la note maximale.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM inscriptions
        WHERE niveau NOT IN ('L1', 'L2', 'L3', 'M1', 'M2')
    ) OR EXISTS (
        SELECT 1
        FROM matieres
        WHERE niveau NOT IN ('L1', 'L2', 'L3', 'M1', 'M2')
           OR semestre NOT IN ('S1', 'S2')
    ) THEN
        RAISE EXCEPTION
            'Migration 20261127_01 annulée : niveaux ou semestres existants hors des valeurs autorisées; corriger explicitement avant reprise.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'inscriptions'::regclass
          AND conname = 'uq_inscription_etudiant_parcours_annee'
    ) THEN
        ALTER TABLE inscriptions
            ADD CONSTRAINT uq_inscription_etudiant_parcours_annee
            UNIQUE (id_etudiant, id_parcours, annee_universitaire);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'notes'::regclass
          AND conname = 'uq_note_evaluation_etudiant'
    ) THEN
        ALTER TABLE notes
            ADD CONSTRAINT uq_note_evaluation_etudiant
            UNIQUE (id_evaluation, id_etudiant);
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'inscriptions'::regclass
          AND conname = 'check_inscription_niveau'
    ) THEN
        ALTER TABLE inscriptions
            ADD CONSTRAINT check_inscription_niveau
            CHECK (niveau IN ('L1', 'L2', 'L3', 'M1', 'M2'));
        COMMENT ON CONSTRAINT check_inscription_niveau ON inscriptions
            IS 'migration:20261127_01';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'matieres'::regclass
          AND conname = 'check_matiere_niveau'
    ) THEN
        ALTER TABLE matieres
            ADD CONSTRAINT check_matiere_niveau
            CHECK (niveau IN ('L1', 'L2', 'L3', 'M1', 'M2'));
        COMMENT ON CONSTRAINT check_matiere_niveau ON matieres
            IS 'migration:20261127_01';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'matieres'::regclass
          AND conname = 'check_matiere_semestre'
    ) THEN
        ALTER TABLE matieres
            ADD CONSTRAINT check_matiere_semestre
            CHECK (semestre IN ('S1', 'S2'));
        COMMENT ON CONSTRAINT check_matiere_semestre ON matieres
            IS 'migration:20261127_01';
    END IF;
END
$migration$;

COMMIT;
