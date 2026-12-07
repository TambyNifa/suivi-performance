import re
from collections import defaultdict
from collections.abc import Iterable

import pandas as pd
from sqlalchemy import text
from sqlalchemy.orm import Session


FEATURE_COLUMNS = (
    "niveau",
    "semestre",
    "historique_nombre_resultats",
    "historique_moyenne",
    "historique_derniere_moyenne",
    "historique_evolution_moyenne",
    "historique_credits",
    "historique_credits_derniers",
    "historique_taux_reussite",
)
METADATA_COLUMNS = ("id_etudiant", "periode_ordre")
YEAR_PATTERN = re.compile(r"^(\d{4})-(\d{4})$")


class DatasetPreconditionError(ValueError):
    """Raised when source data cannot safely produce labeled training rows."""


def _decision_sets(
    success_decisions: Iterable[str] | None,
    failure_decisions: Iterable[str] | None,
) -> tuple[set[str], set[str]]:
    success = {value.strip().upper() for value in (success_decisions or ()) if value.strip()}
    failure = {value.strip().upper() for value in (failure_decisions or ()) if value.strip()}
    if not success or not failure:
        raise DatasetPreconditionError(
            "Fournir explicitement les décisions de réussite et d'échec "
            "confirmées par l'établissement."
        )
    if success & failure:
        raise DatasetPreconditionError(
            "Une même décision ne peut pas représenter réussite et échec."
        )
    return success, failure


def _period_order(academic_year: str, semester: str) -> int:
    match = YEAR_PATTERN.fullmatch(academic_year.strip())
    if not match or int(match.group(2)) != int(match.group(1)) + 1:
        raise DatasetPreconditionError(
            f"Année universitaire non reconnue : {academic_year!r} "
            "(format attendu : AAAA-AAAA)."
        )
    if semester not in ("S1", "S2"):
        raise DatasetPreconditionError(f"Semestre non reconnu : {semester!r}.")
    return int(match.group(1)) * 2 + (semester == "S2")


def _features_from_history(
    history: list[dict],
    niveau: str,
    semestre: str,
    success_decisions: set[str],
) -> dict:
    previous_means = [float(item["moyenne_semestre"]) for item in history]
    previous_credits = [int(item["credits_obtenus"]) for item in history]
    previous_successes = [
        item["decision_normalisee"] in success_decisions for item in history
    ]

    return {
        "niveau": niveau,
        "semestre": semestre,
        "historique_nombre_resultats": len(history),
        "historique_moyenne": sum(previous_means) / len(history),
        "historique_derniere_moyenne": previous_means[-1],
        "historique_evolution_moyenne": (
            previous_means[-1] - previous_means[-2]
            if len(previous_means) > 1
            else 0.0
        ),
        "historique_credits": sum(previous_credits),
        "historique_credits_derniers": previous_credits[-1],
        "historique_taux_reussite": sum(previous_successes) / len(history),
    }


def build_dataset_from_records(
    records: Iterable[dict],
    success_decisions: Iterable[str] | None,
    failure_decisions: Iterable[str] | None,
) -> pd.DataFrame:
    success, failure = _decision_sets(success_decisions, failure_decisions)
    rows = list(records)
    if not rows:
        raise DatasetPreconditionError(
            "Aucun résultat définitif enregistré dans resultats_academiques."
        )

    prepared = []
    for row in rows:
        decision = (row.get("decision") or "").strip().upper()
        if decision not in success | failure:
            raise DatasetPreconditionError(
                f"Décision absente ou non configurée : {row.get('decision')!r}. "
                "Aucune décision n'est devinée."
            )
        if row.get("moyenne_semestre") is None or row.get("credits_obtenus") is None:
            raise DatasetPreconditionError(
                "Un résultat définitif ne contient pas sa moyenne ou ses crédits."
            )
        record = dict(row)
        record["decision_normalisee"] = decision
        record["periode_ordre"] = _period_order(
            record["annee_universitaire"], record["semestre"]
        )
        prepared.append(record)

    prepared.sort(
        key=lambda item: (
            item["id_etudiant"],
            item["id_parcours"],
            item["periode_ordre"],
            item["id_inscription"],
        )
    )

    histories = defaultdict(list)
    samples = []
    seen_periods = set()
    for row in prepared:
        history_key = (row["id_etudiant"], row["id_parcours"])
        period_key = (*history_key, row["periode_ordre"])
        if period_key in seen_periods:
            raise DatasetPreconditionError(
                "Plusieurs résultats existent pour le même étudiant, parcours "
                "et semestre académique ; la période doit être clarifiée."
            )
        seen_periods.add(period_key)

        history = histories[history_key]
        if history:
            sample = _features_from_history(
                history, row["niveau"], row["semestre"], success
            )
            sample.update(
                {
                    "id_etudiant": row["id_etudiant"],
                    "periode_ordre": row["periode_ordre"],
                    "cible_reussite": int(row["decision_normalisee"] in success),
                }
            )
            samples.append(sample)
        history.append(row)

    if not samples:
        raise DatasetPreconditionError(
            "Aucun étudiant n'a de résultat définitif antérieur permettant "
            "de construire des variables historiques."
        )
    return pd.DataFrame(samples, columns=(*FEATURE_COLUMNS, *METADATA_COLUMNS, "cible_reussite"))


def build_prediction_features_from_records(
    records: Iterable[dict],
    academic_year: str,
    target_semester: str,
    target_level: str,
    success_decisions: Iterable[str] | None,
    failure_decisions: Iterable[str] | None,
) -> dict:
    success, failure = _decision_sets(success_decisions, failure_decisions)
    target_order = _period_order(academic_year, target_semester)
    history = []
    seen_periods = set()

    for row in records:
        period_order = _period_order(
            row["annee_universitaire"], row["semestre"]
        )
        if period_order >= target_order:
            continue

        period_key = period_order
        if period_key in seen_periods:
            raise DatasetPreconditionError(
                "Plusieurs résultats existent pour le même étudiant, parcours "
                "et semestre académique ; la période doit être clarifiée."
            )
        seen_periods.add(period_key)

        decision = (row.get("decision") or "").strip().upper()
        if decision not in success | failure:
            raise DatasetPreconditionError(
                f"Décision absente ou non configurée : {row.get('decision')!r}. "
                "Aucune décision n'est devinée."
            )
        if row.get("moyenne_semestre") is None or row.get("credits_obtenus") is None:
            raise DatasetPreconditionError(
                "Un résultat définitif ne contient pas sa moyenne ou ses crédits."
            )

        history.append(
            {
                **row,
                "decision_normalisee": decision,
                "periode_ordre": period_order,
            }
        )

    if not history:
        raise DatasetPreconditionError(
            "Aucun résultat définitif antérieur ne permet de calculer une prédiction."
        )

    history.sort(key=lambda item: item["periode_ordre"])
    return _features_from_history(history, target_level, target_semester, success)


def build_prediction_features(
    db: Session,
    student_id: int,
    track_id: int,
    academic_year: str,
    target_semester: str,
    target_level: str,
    success_decisions: Iterable[str] | None,
    failure_decisions: Iterable[str] | None,
) -> dict:
    records = db.execute(
        text(
            """
            SELECT i.annee_universitaire, r.semestre,
                   r.moyenne_semestre, r.credits_obtenus, r.decision
            FROM resultats_academiques AS r
            JOIN inscriptions AS i ON i.id_inscription = r.id_inscription
            WHERE i.id_etudiant = :student_id
              AND i.id_parcours = :track_id
            """
        ),
        {"student_id": student_id, "track_id": track_id},
    ).mappings()

    return build_prediction_features_from_records(
        records,
        academic_year,
        target_semester,
        target_level,
        success_decisions,
        failure_decisions,
    )


def build_dataset(
    db: Session,
    success_decisions: Iterable[str] | None,
    failure_decisions: Iterable[str] | None,
) -> pd.DataFrame:
    _decision_sets(success_decisions, failure_decisions)
    records = db.execute(
        text(
            """
            SELECT i.id_etudiant, i.id_parcours, i.annee_universitaire,
                   i.niveau, r.id_inscription, r.semestre,
                   r.moyenne_semestre, r.credits_obtenus, r.decision
            FROM resultats_academiques AS r
            JOIN inscriptions AS i ON i.id_inscription = r.id_inscription
            ORDER BY i.id_etudiant, i.id_parcours, i.annee_universitaire,
                     r.semestre, r.id_inscription
            """
        )
    ).mappings()
    return build_dataset_from_records(
        records, success_decisions, failure_decisions
    )
