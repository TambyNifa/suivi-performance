from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.api.dependencies import require_roles
from app.models.inscription import Inscription
from app.models.parcours import Parcours
from app.models.utilisateur import Utilisateur
from app.schemas.inscription import (
    InscriptionCreate,
    InscriptionResponse,
    InscriptionUpdate,
)

router = APIRouter(
    prefix="/inscriptions",
    tags=["Gestion des inscriptions"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)

CHAMPS_OBLIGATOIRES = (
    "id_parcours",
    "annee_universitaire",
    "niveau",
    "statut",
    "date_inscription",
)


def verifier_etudiant_existant(db: Session, etudiant_id: int):
    etudiant = db.query(Utilisateur).filter(
        Utilisateur.id_utilisateur == etudiant_id
    ).first()

    if etudiant is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'étudiant indiqué n'existe pas."
        )

    if etudiant.role != "ETUDIANT":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'utilisateur indiqué n'a pas le rôle ETUDIANT.",
        )

    return etudiant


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


def verifier_inscription_existante(
    db: Session,
    inscription_id: int,
    verrouiller: bool = False,
):
    requete = db.query(Inscription).filter(
        Inscription.id_inscription == inscription_id
    )
    if verrouiller:
        requete = requete.with_for_update()
    inscription = requete.first()

    if inscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inscription introuvable."
        )

    return inscription


def verifier_doublon(
    db: Session,
    etudiant_id: int,
    parcours_id: int,
    annee_universitaire: str,
    inscription_id: int | None = None
):
    requete = db.query(Inscription).filter(
        Inscription.id_etudiant == etudiant_id,
        Inscription.id_parcours == parcours_id,
        Inscription.annee_universitaire == annee_universitaire
    )

    if inscription_id is not None:
        requete = requete.filter(
            Inscription.id_inscription != inscription_id
        )

    if requete.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette inscription existe déjà."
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
    response_model=InscriptionResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_inscription(
    inscription_data: InscriptionCreate,
    db: Session = Depends(get_db)
):
    verifier_etudiant_existant(db, inscription_data.id_etudiant)
    verifier_parcours_existant(db, inscription_data.id_parcours)

    verifier_doublon(
        db,
        inscription_data.id_etudiant,
        inscription_data.id_parcours,
        inscription_data.annee_universitaire
    )

    nouvelle_inscription = Inscription(
        id_etudiant=inscription_data.id_etudiant,
        id_parcours=inscription_data.id_parcours,
        annee_universitaire=inscription_data.annee_universitaire,
        niveau=inscription_data.niveau,
        statut=inscription_data.statut,
        date_inscription=inscription_data.date_inscription
    )

    db.add(nouvelle_inscription)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette inscription existe déjà ou les données sont invalides."
        )

    db.refresh(nouvelle_inscription)

    return nouvelle_inscription


@router.get(
    "/",
    response_model=list[InscriptionResponse]
)
def lister_inscriptions(db: Session = Depends(get_db)):
    inscriptions = db.query(Inscription).order_by(
        Inscription.id_inscription
    ).all()

    return inscriptions


@router.get(
    "/{inscription_id}",
    response_model=InscriptionResponse
)
def obtenir_inscription(
    inscription_id: int,
    db: Session = Depends(get_db)
):
    return verifier_inscription_existante(db, inscription_id)


@router.put(
    "/{inscription_id}",
    response_model=InscriptionResponse
)
def modifier_inscription(
    inscription_id: int,
    inscription_data: InscriptionUpdate,
    db: Session = Depends(get_db)
):
    inscription = verifier_inscription_existante(
        db, inscription_id, verrouiller=True
    )

    modifications = inscription_data.model_dump(exclude_unset=True)

    verifier_valeurs_nulles(modifications)

    if "id_parcours" in modifications:
        verifier_parcours_existant(db, modifications["id_parcours"])

    parcours_id = modifications.get(
        "id_parcours",
        inscription.id_parcours
    )
    annee_universitaire = modifications.get(
        "annee_universitaire",
        inscription.annee_universitaire
    )

    verifier_doublon(
        db,
        inscription.id_etudiant,
        parcours_id,
        annee_universitaire,
        inscription_id
    )

    for champ, valeur in modifications.items():
        setattr(inscription, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le parcours indiqué n'existe pas ou les données sont invalides."
        )

    db.refresh(inscription)

    return inscription


@router.delete(
    "/{inscription_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_inscription(
    inscription_id: int,
    db: Session = Depends(get_db)
):
    inscription = verifier_inscription_existante(
        db, inscription_id, verrouiller=True
    )

    db.delete(inscription)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette inscription est référencée par d'autres données et ne peut pas être supprimée."
        )

    return None
