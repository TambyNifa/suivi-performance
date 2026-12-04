from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db
from app.api.dependencies import require_roles
from app.models.evaluation import Evaluation
from app.models.matiere import Matiere
from app.models.note import Note
from app.schemas.evaluation import (
    EvaluationCreate,
    EvaluationResponse,
    EvaluationUpdate,
)

router = APIRouter(
    prefix="/evaluations",
    tags=["Gestion des évaluations"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)

CHAMPS_OBLIGATOIRES = (
    "titre",
    "type_evaluation",
    "date_evaluation",
    "ponderation",
    "note_maximale",
)


def verifier_matiere_existante(db: Session, matiere_id: int):
    matiere = db.query(Matiere).filter(
        Matiere.id_matiere == matiere_id
    ).first()

    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La matière indiquée n'existe pas."
        )

    return matiere


def total_ponderations(
    db: Session,
    matiere_id: int,
    evaluation_id_exclue: int | None = None,
) -> Decimal:
    requete = db.query(Evaluation.ponderation).filter(
        Evaluation.id_matiere == matiere_id
    )
    if evaluation_id_exclue is not None:
        requete = requete.filter(
            Evaluation.id_evaluation != evaluation_id_exclue
        )
    return sum((ligne[0] for ligne in requete.all()), Decimal("0"))


def verifier_evaluation_existante(db: Session, evaluation_id: int):
    evaluation = db.query(Evaluation).filter(
        Evaluation.id_evaluation == evaluation_id
    ).first()

    if evaluation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Évaluation introuvable."
        )

    return evaluation


def verifier_valeurs_nulles(modifications: dict):
    for champ in CHAMPS_OBLIGATOIRES:
        if champ in modifications and modifications[champ] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"Le champ {champ} ne peut pas être null."
            )


@router.post(
    "/",
    response_model=EvaluationResponse,
    status_code=status.HTTP_201_CREATED
)
def creer_evaluation(
    evaluation_data: EvaluationCreate,
    db: Session = Depends(get_db)
):
    matiere = db.query(Matiere).filter(
        Matiere.id_matiere == evaluation_data.id_matiere
    ).with_for_update().first()
    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La matière indiquée n'existe pas."
        )

    ponderation_existante = total_ponderations(db, matiere.id_matiere)
    if ponderation_existante + evaluation_data.ponderation > Decimal("100"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=(
                "La somme des pondérations des évaluations de cette matière "
                "et de ce semestre ne peut pas dépasser 100 %."
            ),
        )

    nouvelle_evaluation = Evaluation(
        id_matiere=evaluation_data.id_matiere,
        titre=evaluation_data.titre,
        type_evaluation=evaluation_data.type_evaluation,
        date_evaluation=evaluation_data.date_evaluation,
        ponderation=evaluation_data.ponderation,
        note_maximale=evaluation_data.note_maximale
    )

    db.add(nouvelle_evaluation)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La matière indiquée n'existe pas ou les données sont invalides."
        )

    db.refresh(nouvelle_evaluation)

    return nouvelle_evaluation


@router.get(
    "/",
    response_model=list[EvaluationResponse]
)
def lister_evaluations(db: Session = Depends(get_db)):
    evaluations = db.query(Evaluation).order_by(
        Evaluation.id_evaluation
    ).all()

    return evaluations


@router.get(
    "/{evaluation_id}",
    response_model=EvaluationResponse
)
def obtenir_evaluation(
    evaluation_id: int,
    db: Session = Depends(get_db)
):
    return verifier_evaluation_existante(db, evaluation_id)


@router.put(
    "/{evaluation_id}",
    response_model=EvaluationResponse
)
def modifier_evaluation(
    evaluation_id: int,
    evaluation_data: EvaluationUpdate,
    db: Session = Depends(get_db)
):
    evaluation = verifier_evaluation_existante(db, evaluation_id)

    modifications = evaluation_data.model_dump(exclude_unset=True)

    verifier_valeurs_nulles(modifications)

    if "note_maximale" in modifications:
        nouvelle_maximale = modifications["note_maximale"]

        note_depassante = db.query(Note).filter(
            Note.id_evaluation == evaluation_id,
            Note.note_obtenue > nouvelle_maximale
        ).first()

        if note_depassante:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Des notes existantes dépassent la nouvelle note maximale."
            )

    if "ponderation" in modifications:
        matiere = db.query(Matiere).filter(
            Matiere.id_matiere == evaluation.id_matiere
        ).with_for_update().first()
        if matiere is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La matière associée à cette évaluation n'existe pas."
            )

        autres_ponderations = total_ponderations(
            db,
            matiere.id_matiere,
            evaluation_id_exclue=evaluation_id,
        )
        total_demande = autres_ponderations + modifications["ponderation"]
        total_actuel = autres_ponderations + evaluation.ponderation
        reduction_d_un_plan_invalide = (
            total_actuel > Decimal("100")
            and total_demande < total_actuel
        )
        if total_demande > Decimal("100") and not reduction_d_un_plan_invalide:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=(
                    "La somme des pondérations des évaluations de cette matière "
                    "et de ce semestre ne peut pas dépasser 100 %."
                ),
            )

    for champ, valeur in modifications.items():
        setattr(evaluation, champ, valeur)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Les données de l'évaluation sont invalides."
        )

    db.refresh(evaluation)

    return evaluation


@router.delete(
    "/{evaluation_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
def supprimer_evaluation(
    evaluation_id: int,
    db: Session = Depends(get_db)
):
    evaluation = verifier_evaluation_existante(db, evaluation_id)

    db.delete(evaluation)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cette évaluation est utilisée par des notes et ne peut pas être supprimée."
        )

    return None
