import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import joblib
import sklearn

from app.db.database import SessionLocal
from app.ml.data_preparation import (
    FEATURE_COLUMNS,
    DatasetPreconditionError,
    build_dataset,
)
from app.ml.evaluate import EvaluationError, evaluate_candidates


def _parse_args():
    parser = argparse.ArgumentParser(
        description="Prépare et évalue un modèle académique sans inventer les labels."
    )
    parser.add_argument("--success-decisions", required=True)
    parser.add_argument("--failure-decisions", required=True)
    parser.add_argument("--version", required=True)
    parser.add_argument("--risk-low-max", type=float, required=True)
    parser.add_argument("--risk-medium-max", type=float, required=True)
    parser.add_argument(
        "--artifacts-dir",
        type=Path,
        default=Path(__file__).parent / "artifacts",
    )
    return parser.parse_args()


def main():
    args = _parse_args()
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,49}", args.version):
        raise SystemExit(
            "Version invalide : seuls lettres, chiffres, point, tiret et "
            "underscore sont autorisés (50 caractères maximum)."
        )
    if not 0 <= args.risk_low_max < args.risk_medium_max <= 1:
        raise SystemExit(
            "Seuils invalides : exiger 0 <= --risk-low-max < "
            "--risk-medium-max <= 1."
        )

    successes = [
        value.strip()
        for value in args.success_decisions.split(",")
        if value.strip()
    ]
    failures = [
        value.strip()
        for value in args.failure_decisions.split(",")
        if value.strip()
    ]
    try:
        with SessionLocal() as db:
            dataset = build_dataset(db, successes, failures)
    except DatasetPreconditionError as exc:
        raise SystemExit(f"Entraînement arrêté : {exc}") from exc

    try:
        model, report = evaluate_candidates(dataset)
    except EvaluationError as exc:
        raise SystemExit(f"Évaluation insuffisante : {exc}") from exc
    if not report["evaluation_fiable"]:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        raise SystemExit(
            "Modèle non sauvegardé : l'ensemble de test est trop petit pour "
            "le qualifier de fiable."
        )

    args.artifacts_dir.mkdir(parents=True, exist_ok=True)
    model_path = args.artifacts_dir / f"{args.version}.joblib"
    metadata_path = model_path.with_suffix(".json")
    if model_path.exists() or metadata_path.exists():
        raise SystemExit("Cette version existe déjà ; choisir une nouvelle version.")

    metadata = {
        "algorithme": report["algorithme_retenu_sur_validation"],
        "version": args.version,
        "date_entrainement": datetime.now(timezone.utc).isoformat(),
        "variables": list(FEATURE_COLUMNS),
        "decisions_reussite": sorted(successes),
        "decisions_echec": sorted(failures),
        "metriques": report,
        "evaluation_fiable": True,
        "calibration": "Sigmoid, validation croisée groupée par étudiant.",
        "seuils_risque": {
            "faible_max": args.risk_low_max,
            "moyen_max": args.risk_medium_max,
            "origine": "configuration du projet, non validée par l'université",
        },
        "version_scikit_learn": sklearn.__version__,
    }
    joblib.dump(model, model_path)
    metadata_path.write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    print(f"Modèle sauvegardé : {model_path}")


if __name__ == "__main__":
    main()
