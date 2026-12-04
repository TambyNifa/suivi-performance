from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.api.dependencies import require_roles
from app.models.matiere import Matiere
from app.models.parcours import Parcours
from app.schemas.matiere import (
    MatiereCreate,
    MatiereResponse,
    MatiereUpdate,
)

router = APIRouter(
    prefix="/matieres",
    tags=["Gestion des matières"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)

CHAMPS_OBLIGATOIRES = (
    "code_matiere",
    "nom_matiere",
    "id_parcours",
    "niveau",
    "semestre",
    "coefficient",
)


def verifier_parcours_existant(db: Session, parcours_id: int):
    parcours = db.query(Parcours).filter(
        Parcours.id_parcours == parcours_id
    ).first()

    if parcours is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le parcours indiqué n'existe pas."
        )

    return parcours


def verifier_matiere_existante(db: Session, matiere_id: int):
    matiere = db.query(Matiere).filter(
        Matiere.id_matiere == matiere_id
    ).first()

    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Matière introuvable."
        )

    return matiere


def verifier_code_unique(
    db: Session,
    code_matiere: str,
    matiere_id: int | None = None
):
    requete = db.query(Matiere).filter(
        Matiere.code_matiere == code_matiere
    )

    if matiere_id is not None:
        requete = requete.filter(Matiere.id_matiere != matiere_id)

    if requete.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce code de matière existe déjà."
        )


def verifier_valeurs_nulles(modifications: dict):
    for champ in CHAMPS_OBLIGATOIRES:
        if champ in modifications and modifications[champ] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Le champ {champ} ne peut pas être null."
            )


@router.post(
    "/",
    response_model=MatiereResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_matiere(
    matiere_data: MatiereCreate,
    db: Session = Depends(get_db)
):
    verifier_parcours_existant(db, matiere_data.id_parcours)
    verifier_code_unique(db, matiere_data.code_matiere)

    nouvelle_matiere = Matiere(
        code_matiere=matiere_data.code_matiere,
        nom_matiere=matiere_data.nom_matiere,
        id_parcours=matiere_data.id_parcours,
        niveau=matiere_data.niveau,
        semestre=matiere_data.semestre,
        coefficient=matiere_data.coefficient,
        credits=matiere_data.credits
    )

    db.add(nouvelle_matiere)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce code de matière existe déjà ou les données sont invalides."
        )

    db.refresh(nouvelle_matiere)

    return nouvelle_matiere


@router.get(
    "/",
    response_model=list[MatiereResponse]
)
def lister_matieres(db: Session = Depends(get_db)):
    matieres = db.query(Matiere).order_by(
        Matiere.id_matiere
    ).all()

    return matieres


@router.get(
    "/{matiere_id}",
    response_model=MatiereResponse
)
def obtenir_matiere(
    matiere_id: int,
    db: Session = Depends(get_db)
):
    return verifier_matiere_existante(db, matiere_id)


@router.put(
    "/{matiere_id}",
    response_model=MatiereResponse
)
def modifier_matiere(
    matiere_id: int,
    matiere_data: MatiereUpdate,
    db: Session = Depends(get_db)
):
    matiere = verifier_matiere_existante(db, matiere_id)

    modifications = matiere_data.model_dump(exclude_unset=True)

    verifier_valeurs_nulles(modifications)

    if "code_matiere" in modifications:
        verifier_code_unique(db, modifications["code_matiere"], matiere_id)

    if "id_parcours" in modifications:
        verifier_parcours_existant(db, modifications["id_parcours"])

    for champ, valeur in modifications.items():
        setattr(matiere, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le parcours indiqué n'existe pas ou les données sont invalides."
        )

    db.refresh(matiere)

    return matiere


@router.delete(
    "/{matiere_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_matiere(
    matiere_id: int,
    db: Session = Depends(get_db)
):
    matiere = verifier_matiere_existante(db, matiere_id)

    db.delete(matiere)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette matière est utilisée par des évaluations et ne peut pas être supprimée."
        )

    return None
