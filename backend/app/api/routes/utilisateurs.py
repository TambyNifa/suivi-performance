from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.api.dependencies import require_roles
from app.core.security import PASSWORD_HASHER
from app.models.utilisateur import Utilisateur
from app.schemas.utilisateur import (
    UtilisateurCreate,
    UtilisateurResponse,
    UtilisateurUpdate,
)

router = APIRouter(
    prefix="/utilisateurs",
    tags=["Gestion des utilisateurs"],
    dependencies=[Depends(require_roles("ADMIN"))],
)

CHAMPS_OBLIGATOIRES = ("nom", "prenom", "email", "actif")


def verifier_utilisateur_existant(db: Session, utilisateur_id: int):
    utilisateur = db.query(Utilisateur).filter(
        Utilisateur.id_utilisateur == utilisateur_id
    ).first()

    if utilisateur is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable."
        )

    return utilisateur


def verifier_email_unique(db: Session, email: str, utilisateur_id: int | None = None):
    requete = db.query(Utilisateur).filter(Utilisateur.email == email)

    if utilisateur_id is not None:
        requete = requete.filter(Utilisateur.id_utilisateur != utilisateur_id)

    if requete.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cet email est déjà utilisé."
        )


def verifier_matricule_unique(
    db: Session,
    matricule: str,
    utilisateur_id: int | None = None
):
    requete = db.query(Utilisateur).filter(Utilisateur.matricule == matricule)

    if utilisateur_id is not None:
        requete = requete.filter(Utilisateur.id_utilisateur != utilisateur_id)

    if requete.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce matricule est déjà utilisé."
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
    response_model=UtilisateurResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_utilisateur(
    utilisateur_data: UtilisateurCreate,
    db: Session = Depends(get_db)
):
    verifier_email_unique(db, utilisateur_data.email)

    if utilisateur_data.matricule:
        verifier_matricule_unique(db, utilisateur_data.matricule)

    nouvel_utilisateur = Utilisateur(
        nom=utilisateur_data.nom,
        prenom=utilisateur_data.prenom,
        email=utilisateur_data.email,
        mot_de_passe=PASSWORD_HASHER.hash(utilisateur_data.mot_de_passe),
        role=utilisateur_data.role,
        matricule=utilisateur_data.matricule,
        date_naissance=utilisateur_data.date_naissance,
        telephone=utilisateur_data.telephone
    )

    db.add(nouvel_utilisateur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cet email ou ce matricule est déjà utilisé."
        )

    db.refresh(nouvel_utilisateur)

    return nouvel_utilisateur


@router.get(
    "/",
    response_model=list[UtilisateurResponse]
)
def lister_utilisateurs(db: Session = Depends(get_db)):
    utilisateurs = db.query(Utilisateur).order_by(
        Utilisateur.id_utilisateur
    ).all()

    return utilisateurs


@router.get(
    "/{utilisateur_id}",
    response_model=UtilisateurResponse
)
def obtenir_utilisateur(
    utilisateur_id: int,
    db: Session = Depends(get_db)
):
    return verifier_utilisateur_existant(db, utilisateur_id)


@router.put(
    "/{utilisateur_id}",
    response_model=UtilisateurResponse
)
def modifier_utilisateur(
    utilisateur_id: int,
    utilisateur_data: UtilisateurUpdate,
    db: Session = Depends(get_db)
):
    utilisateur = verifier_utilisateur_existant(db, utilisateur_id)

    modifications = utilisateur_data.model_dump(exclude_unset=True)

    verifier_valeurs_nulles(modifications)

    if "email" in modifications:
        verifier_email_unique(db, modifications["email"], utilisateur_id)

    for champ, valeur in modifications.items():
        setattr(utilisateur, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cet email est déjà utilisé ou les données sont invalides."
        )

    db.refresh(utilisateur)

    return utilisateur


@router.delete(
    "/{utilisateur_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_utilisateur(
    utilisateur_id: int,
    db: Session = Depends(get_db)
):
    utilisateur = verifier_utilisateur_existant(db, utilisateur_id)

    db.delete(utilisateur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cet utilisateur est référencé par d'autres données et ne peut pas être supprimé."
        )

    return None
