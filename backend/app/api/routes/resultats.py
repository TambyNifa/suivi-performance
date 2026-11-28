from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_db, require_roles
from app.models.inscription import Inscription
from app.schemas.resultat_academique import ResultatSemestrielCalculResponse
from app.services.resultats import calculer_resultat_semestre

router = APIRouter(
    prefix="/resultats-academiques",
    tags=["Calcul des résultats académiques"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)


@router.get(
    "/inscriptions/{inscription_id}/semestres/{semestre}/calcul",
    response_model=ResultatSemestrielCalculResponse,
)
def calculer_resultat(
    inscription_id: int,
    semestre: str,
    db: Session = Depends(get_db),
):
    if semestre not in ("S1", "S2"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Le semestre doit être S1 ou S2.",
        )

    inscription = db.query(Inscription).filter(
        Inscription.id_inscription == inscription_id
    ).first()
    if inscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inscription introuvable.",
        )

    return calculer_resultat_semestre(db, inscription, semestre)
