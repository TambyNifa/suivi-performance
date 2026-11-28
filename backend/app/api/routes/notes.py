from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db, require_roles
from app.models.evaluation import Evaluation
from app.models.inscription import Inscription
from app.models.matiere import Matiere
from app.models.note import Note
from app.models.utilisateur import Utilisateur
from app.schemas.note import (
    NoteCreate,
    NoteResponse,
    NoteUpdate,
)

router = APIRouter(
    prefix="/notes",
    tags=["Gestion des notes"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)


def verifier_evaluation_existante(db: Session, evaluation_id: int):
    evaluation = db.query(Evaluation).filter(
        Evaluation.id_evaluation == evaluation_id
    ).first()

    if evaluation is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'évaluation indiquée n'existe pas."
        )

    return evaluation


def verifier_utilisateur_existant(
    db: Session,
    utilisateur_id: int,
    message: str
):
    utilisateur = db.query(Utilisateur).filter(
        Utilisateur.id_utilisateur == utilisateur_id
    ).first()

    if utilisateur is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message
        )

    return utilisateur


def verifier_note_existante(db: Session, note_id: int):
    note = db.query(Note).filter(
        Note.id_note == note_id
    ).first()

    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note introuvable."
        )

    return note


def verifier_doublon(
    db: Session,
    evaluation_id: int,
    etudiant_id: int,
    note_id: int | None = None
):
    requete = db.query(Note).filter(
        Note.id_evaluation == evaluation_id,
        Note.id_etudiant == etudiant_id
    )

    if note_id is not None:
        requete = requete.filter(Note.id_note != note_id)

    if requete.first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette note existe déjà pour cet étudiant et cette évaluation."
        )


def verifier_note_maximale(note_obtenue, note_maximale):
    if note_obtenue > note_maximale:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"La note ne peut pas dépasser la note maximale ({note_maximale})."
        )


def verifier_inscription_admissible(
    db: Session,
    etudiant_id: int,
    evaluation: Evaluation,
):
    matiere = db.query(Matiere).filter(
        Matiere.id_matiere == evaluation.id_matiere
    ).first()
    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La matière associée à l'évaluation n'existe pas.",
        )

    inscription = (
        db.query(Inscription)
        .filter(
            Inscription.id_etudiant == etudiant_id,
            Inscription.id_parcours == matiere.id_parcours,
            Inscription.niveau == matiere.niveau,
            Inscription.statut.in_(("EN_COURS", "VALIDEE")),
        )
        .with_for_update()
        .first()
    )
    if inscription is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "L'étudiant doit avoir une inscription EN_COURS ou VALIDEE "
                "dans le parcours et le niveau de la matière."
            ),
        )


@router.post(
    "/",
    response_model=NoteResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_note(
    note_data: NoteCreate,
    utilisateur_connecte: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    evaluation = verifier_evaluation_existante(
        db,
        note_data.id_evaluation
    )

    verifier_utilisateur_existant(
        db,
        note_data.id_etudiant,
        "L'étudiant indiqué n'existe pas."
    )
    etudiant = db.query(Utilisateur).filter(
        Utilisateur.id_utilisateur == note_data.id_etudiant
    ).first()
    if etudiant.role != "ETUDIANT":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'utilisateur indiqué n'a pas le rôle ETUDIANT.",
        )

    verifier_inscription_admissible(
        db,
        note_data.id_etudiant,
        evaluation,
    )

    verifier_doublon(
        db,
        note_data.id_evaluation,
        note_data.id_etudiant
    )
    verifier_note_maximale(
        note_data.note_obtenue,
        evaluation.note_maximale
    )

    nouvelle_note = Note(
        id_evaluation=note_data.id_evaluation,
        id_etudiant=note_data.id_etudiant,
        note_obtenue=note_data.note_obtenue,
        id_saisie_par=utilisateur_connecte.id_utilisateur
    )

    db.add(nouvelle_note)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette note existe déjà ou les données sont invalides."
        )

    db.refresh(nouvelle_note)

    return nouvelle_note


@router.get(
    "/",
    response_model=list[NoteResponse]
)
def lister_notes(db: Session = Depends(get_db)):
    notes = db.query(Note).order_by(
        Note.id_note
    ).all()

    return notes


@router.get(
    "/{note_id}",
    response_model=NoteResponse
)
def obtenir_note(
    note_id: int,
    db: Session = Depends(get_db)
):
    return verifier_note_existante(db, note_id)


@router.put(
    "/{note_id}",
    response_model=NoteResponse
)
def modifier_note(
    note_id: int,
    note_data: NoteUpdate,
    db: Session = Depends(get_db)
):
    note = verifier_note_existante(db, note_id)

    modifications = note_data.model_dump(exclude_unset=True)

    if "note_obtenue" in modifications:
        note_obtenue = modifications["note_obtenue"]

        if note_obtenue is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail="La note obtenue ne peut pas être null."
            )

        evaluation = db.query(Evaluation).filter(
            Evaluation.id_evaluation == note.id_evaluation
        ).first()

        if evaluation is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="L'évaluation associée à cette note n'existe pas."
            )

        etudiant = db.query(Utilisateur).filter(
            Utilisateur.id_utilisateur == note.id_etudiant
        ).first()
        if etudiant is None or etudiant.role != "ETUDIANT":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="L'étudiant associé à cette note n'est plus valide.",
            )

        verifier_inscription_admissible(
            db,
            note.id_etudiant,
            evaluation,
        )

        verifier_note_maximale(
            note_obtenue,
            evaluation.note_maximale
        )

    for champ, valeur in modifications.items():
        setattr(note, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Les données de la note sont invalides."
        )

    db.refresh(note)

    return note


@router.delete(
    "/{note_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_note(
    note_id: int,
    db: Session = Depends(get_db)
):
    note = verifier_note_existante(db, note_id)

    db.delete(note)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette note est référencée par d'autres données et ne peut pas être supprimée."
        )

    return None
