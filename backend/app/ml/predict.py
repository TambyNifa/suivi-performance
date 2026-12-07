import json
from pathlib import Path

import joblib
import pandas as pd


def niveau_risque(probabilite_echec: float, seuil_faible: float, seuil_moyen: float) -> str:
    if not 0 <= seuil_faible < seuil_moyen <= 1:
        raise ValueError("Les seuils doivent satisfaire 0 <= faible < moyen <= 1.")
    if not 0 <= probabilite_echec <= 1:
        raise ValueError("La probabilité d'échec doit être comprise entre 0 et 1.")
    if probabilite_echec < seuil_faible:
        return "FAIBLE"
    if probabilite_echec < seuil_moyen:
        return "MOYEN"
    return "ELEVE"


def predict(features: dict, artifact_path: str | Path) -> dict:
    artifact = Path(artifact_path)
    metadata_path = artifact.with_suffix(".json")
    if not artifact.is_file() or not metadata_path.is_file():
        raise FileNotFoundError(
            "Pipeline ou métadonnées ML absents ; aucun modèle entraîné validé "
            "n'est disponible."
        )
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    if metadata.get("evaluation_fiable") is not True:
        raise ValueError("Le modèle n'a pas passé le contrôle de fiabilité.")
    model = joblib.load(artifact)
    probabilities = model.predict_proba(pd.DataFrame([features]))[0]
    success_probability = float(probabilities[list(model.classes_).index(1)])
    failure_probability = 1.0 - success_probability
    thresholds = metadata["seuils_risque"]
    return {
        "classe_predite": "REUSSITE" if success_probability >= 0.5 else "ECHEC",
        "probabilite_reussite": success_probability,
        "probabilite_echec": failure_probability,
        "niveau_risque": niveau_risque(
            failure_probability,
            thresholds["faible_max"],
            thresholds["moyen_max"],
        ),
        "algorithme": metadata["algorithme"],
        "version": metadata["version"],
    }
