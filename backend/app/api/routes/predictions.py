import json
import os
from decimal import Decimal
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db, require_roles
from app.ml.data_preparation import (
    DatasetPreconditionError,
    build_prediction_features,
)
from app.ml.predict import predict
from app.models.inscription import Inscription
from app.models.prediction import Prediction
from app.models.resultat_academique import ResultatAcademique
from app.schemas.prediction import PredictionRequest, PredictionResponse

router = APIRouter(
    prefix="/predictions",
    tags=["Prédictions académiques"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)

DEFAULT_MODEL_PATH = (
    Path(__file__).resolve().parents[2] / "ml" / "artifacts" / "1.0.0.joblib"
)


def _chemin_modele() -> Path:
    return Path(os.getenv("PREDICTION_MODEL_PATH", str(DEFAULT_MODEL_PATH)))


def _lire_metadonnees(chemin_modele: Path) -> dict:
    try:
        metadonnees = json.loads(
            chemin_modele.with_suffix(".json").read_text(encoding="utf-8")
        )
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Aucun modèle validé n'est installé. Entraînez un modèle fiable "
                "et configurez PREDICTION_MODEL_PATH."
            ),
        ) from exc
    except (OSError, json.JSONDecodeError) as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Les métadonnées du modèle sont absentes ou illisibles.",
        ) from exc

    if not isinstance(metadonnees, dict):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Le format des métadonnées du modèle est invalide.",
        )

    if (
        not isinstance(metadonnees.get("decisions_reussite"), list)
        or not isinstance(metadonnees.get("decisions_echec"), list)
        or not metadonnees["decisions_reussite"]
        or not metadonnees["decisions_echec"]
        or not all(
            isinstance(decision, str)
            for decision in (
                metadonnees["decisions_reussite"]
                + metadonnees["decisions_echec"]
            )
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Ce modèle ne contient pas les décisions validées nécessaires "
                "aux variables historiques. Réentraînez le modèle."
            ),
        )
    return metadonnees


@router.get("/", response_model=list[PredictionResponse])
def lister_predictions(db: Session = Depends(get_db)):
    return db.query(Prediction).order_by(
        Prediction.date_prediction.desc(),
        Prediction.id_prediction.desc(),
    ).all()


@router.post(
    "/",
    response_model=PredictionResponse,
    status_code=status.HTTP_201_CREATED,
)
def creer_prediction(
    demande: PredictionRequest,
    db: Session = Depends(get_db),
):
    inscription = db.query(Inscription).filter(
        Inscription.id_inscription == demande.id_inscription
    ).first()
    if inscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inscription introuvable.",
        )
    if inscription.statut not in ("EN_COURS", "VALIDEE"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Une prédiction est disponible seulement pour une inscription active.",
        )

    resultat_existant = db.query(ResultatAcademique).filter(
        ResultatAcademique.id_inscription == inscription.id_inscription,
        ResultatAcademique.semestre == demande.semestre_cible,
    ).first()
    if resultat_existant is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce résultat existe déjà ; une prédiction prospective n'est plus applicable.",
        )

    chemin_modele = _chemin_modele()
    metadonnees = _lire_metadonnees(chemin_modele)

    try:
        variables = build_prediction_features(
            db,
            inscription.id_etudiant,
            inscription.id_parcours,
            inscription.annee_universitaire,
            demande.semestre_cible,
            inscription.niveau,
            metadonnees["decisions_reussite"],
            metadonnees["decisions_echec"],
        )
    except DatasetPreconditionError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc

    try:
        resultat = predict(variables, chemin_modele)
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Le fichier du modèle validé est introuvable.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Le modèle ne peut pas produire une prédiction fiable : {exc}",
        ) from exc

    prediction = Prediction(
        id_etudiant=inscription.id_etudiant,
        id_inscription=inscription.id_inscription,
        semestre_cible=demande.semestre_cible,
        algorithme=resultat["algorithme"],
        version_modele=resultat["version"],
        classe_predite=resultat["classe_predite"],
        niveau_risque=resultat["niveau_risque"],
        probabilite=Decimal(str(resultat["probabilite_echec"])).quantize(
            Decimal("0.0001")
        ),
    )
    db.add(prediction)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="La prédiction n'a pas pu être enregistrée.",
        ) from exc

    db.refresh(prediction)
    return prediction
