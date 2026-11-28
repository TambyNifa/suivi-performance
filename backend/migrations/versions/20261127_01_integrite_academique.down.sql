BEGIN;

DO $rollback$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'inscriptions'::regclass
          AND conname = 'check_inscription_niveau'
          AND obj_description(oid, 'pg_constraint') = 'migration:20261127_01'
    ) THEN
        ALTER TABLE inscriptions DROP CONSTRAINT check_inscription_niveau;
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'matieres'::regclass
          AND conname = 'check_matiere_niveau'
          AND obj_description(oid, 'pg_constraint') = 'migration:20261127_01'
    ) THEN
        ALTER TABLE matieres DROP CONSTRAINT check_matiere_niveau;
    END IF;

    IF EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'matieres'::regclass
          AND conname = 'check_matiere_semestre'
          AND obj_description(oid, 'pg_constraint') = 'migration:20261127_01'
    ) THEN
        ALTER TABLE matieres DROP CONSTRAINT check_matiere_semestre;
    END IF;
END
$rollback$;

-- Les contraintes d'unicité restent en place : elles sont requises par les règles métier.

COMMIT;
