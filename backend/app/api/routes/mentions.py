
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.api.dependencies import require_roles
from app.models.mention import Mention
from app.schemas.mention import (
    MentionCreate,
    MentionResponse,
    MentionUpdate,
)

router = APIRouter(
    prefix="/mentions",
    tags=["Gestion des mentions"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)


# CREATE : créer une mention
@router.post(
    "/",
    response_model=MentionResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_mention(
    mention_data: MentionCreate,
    db: Session = Depends(get_db)
):
    mention_existante = db.query(Mention).filter(
        Mention.nom_mention == mention_data.nom_mention
    ).first()

    if mention_existante:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette mention existe déjà."
        )

    nouvelle_mention = Mention(
        nom_mention=mention_data.nom_mention,
        description=mention_data.description
    )

    db.add(nouvelle_mention)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette mention existe déjà."
        )

    db.refresh(nouvelle_mention)

    return nouvelle_mention


# READ : récupérer toutes les mentions
@router.get(
    "/",
    response_model=list[MentionResponse]
)
def lister_mentions(db: Session = Depends(get_db)):
    mentions = db.query(Mention).order_by(
        Mention.id_mention
    ).all()

    return mentions


# READ : récupérer une mention par son identifiant
@router.get(
    "/{mention_id}",
    response_model=MentionResponse
)
def obtenir_mention(
    mention_id: int,
    db: Session = Depends(get_db)
):
    mention = db.query(Mention).filter(
        Mention.id_mention == mention_id
    ).first()

    if mention is None:
        raise HTTPException(
            status_code=404,
            detail="Mention introuvable."
        )

    return mention


# UPDATE : modifier une mention
@router.put(
    "/{mention_id}",
    response_model=MentionResponse
)
def modifier_mention(
    mention_id: int,
    mention_data: MentionUpdate,
    db: Session = Depends(get_db)
):
    mention = db.query(Mention).filter(
        Mention.id_mention == mention_id
    ).first()

    if mention is None:
        raise HTTPException(
            status_code=404,
            detail="Mention introuvable."
        )

    modifications = mention_data.model_dump(exclude_unset=True)

    if "nom_mention" in modifications:
        nom = modifications["nom_mention"]

        if nom is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="Le nom de la mention ne peut pas être null."
            )

        doublon = db.query(Mention).filter(
            Mention.nom_mention == nom,
            Mention.id_mention != mention_id
        ).first()

        if doublon:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ce nom de mention existe déjà."
            )

    for champ, valeur in modifications.items():
        setattr(mention, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="La modification n'est pas valide."
        )

    db.refresh(mention)

    return mention


# DELETE : supprimer une mention
@router.delete(
    "/{mention_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_mention(
    mention_id: int,
    db: Session = Depends(get_db)
):
    mention = db.query(Mention).filter(
        Mention.id_mention == mention_id
    ).first()

    if mention is None:
        raise HTTPException(
            status_code=404,
            detail="Mention introuvable."
        )

    db.delete(mention)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette mention est utilisée par d'autres données et ne peut pas être supprimée."
        )

    return None
