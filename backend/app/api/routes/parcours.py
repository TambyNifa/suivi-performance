from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.api.dependencies import require_roles
from app.models.mention import Mention
from app.models.parcours import Parcours
from app.schemas.parcours import (
    ParcoursCreate,
    ParcoursResponse,
    ParcoursUpdate,
)

router = APIRouter(
    prefix="/parcours",
    tags=["Gestion des parcours"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)


def verifier_mention_existante(db: Session, mention_id: int):
    mention = db.query(Mention).filter(
        Mention.id_mention == mention_id
    ).first()

    if mention is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La mention indiquée n'existe pas."
        )

    return mention


def verifier_parcours_existant(db: Session, parcours_id: int):
    parcours = db.query(Parcours).filter(
        Parcours.id_parcours == parcours_id
    ).first()

    if parcours is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parcours introuvable."
        )

    return parcours


@router.post(
    "/",
    response_model=ParcoursResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_parcours(
    parcours_data: ParcoursCreate,
    db: Session = Depends(get_db)
):
    verifier_mention_existante(db, parcours_data.id_mention)

    parcours_existant = db.query(Parcours).filter(
        Parcours.nom_parcours == parcours_data.nom_parcours
    ).first()

    if parcours_existant:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce nom de parcours existe déjà."
        )

    nouveau_parcours = Parcours(
        id_mention=parcours_data.id_mention,
        nom_parcours=parcours_data.nom_parcours,
        description=parcours_data.description
    )

    db.add(nouveau_parcours)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La mention indiquée n'existe pas ou les données sont invalides."
        )

    db.refresh(nouveau_parcours)

    return nouveau_parcours


@router.get(
    "/",
    response_model=list[ParcoursResponse]
)
def lister_parcours(db: Session = Depends(get_db)):
    parcours = db.query(Parcours).order_by(
        Parcours.id_parcours
    ).all()

    return parcours


@router.get(
    "/{parcours_id}",
    response_model=ParcoursResponse
)
def obtenir_parcours(
    parcours_id: int,
    db: Session = Depends(get_db)
):
    return verifier_parcours_existant(db, parcours_id)


@router.put(
    "/{parcours_id}",
    response_model=ParcoursResponse
)
def modifier_parcours(
    parcours_id: int,
    parcours_data: ParcoursUpdate,
    db: Session = Depends(get_db)
):
    parcours = verifier_parcours_existant(db, parcours_id)

    modifications = parcours_data.model_dump(exclude_unset=True)

    if "nom_parcours" in modifications:
        nom = modifications["nom_parcours"]

        if nom is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Le nom du parcours ne peut pas être null."
            )

        doublon = db.query(Parcours).filter(
            Parcours.nom_parcours == nom,
            Parcours.id_parcours != parcours_id
        ).first()

        if doublon:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ce nom de parcours existe déjà."
            )

    if "id_mention" in modifications:
        id_mention = modifications["id_mention"]

        if id_mention is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="L'identifiant de la mention ne peut pas être null."
            )

        verifier_mention_existante(db, id_mention)

    for champ, valeur in modifications.items():
        setattr(parcours, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La mention indiquée n'existe pas ou les données sont invalides."
        )

    db.refresh(parcours)

    return parcours


@router.delete(
    "/{parcours_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_parcours(
    parcours_id: int,
    db: Session = Depends(get_db)
):
    parcours = verifier_parcours_existant(db, parcours_id)

    db.delete(parcours)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ce parcours est utilisé par des inscriptions et ne peut pas être supprimé."
        )

    return None
