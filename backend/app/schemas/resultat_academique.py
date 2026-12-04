
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ResultatAcademiqueCreate(BaseModel):
    id_inscription: int = Field(gt=0)
    semestre: Literal["S1", "S2"]

    moyenne_semestre: Decimal = Field(
        ge=0, le=20, max_digits=5, decimal_places=2
    )

    credits_obtenus: int = Field(ge=0)
    decision: str = Field(min_length=2, max_length=30)


class ResultatAcademiqueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_resultat: int
    id_inscription: int
    semestre: str
    moyenne_semestre: Decimal
    credits_obtenus: int
    decision: str
    date_calcul: datetime


class ResultatAcademiqueUpdate(BaseModel):
    moyenne_semestre: Decimal | None = Field(
        default=None, ge=0, le=20, max_digits=5, decimal_places=2
    )

    credits_obtenus: int | None = Field(default=None, ge=0)
    decision: str | None = Field(
        default=None, min_length=2, max_length=30
    )


class MatiereCalculResponse(BaseModel):
    id_matiere: int
    code_matiere: str
    nom_matiere: str
    coefficient: Decimal
    moyenne: Decimal | None
    somme_ponderations: Decimal
    evaluations_notees: int
    evaluations_totales: int
    definitive: bool
    motifs: list[str]


class ResultatSemestrielCalculResponse(BaseModel):
    id_inscription: int
    semestre: Literal["S1", "S2"]
    statut: Literal["PROVISOIRE", "DEFINITIF"]
    moyenne_semestre: Decimal | None
    matieres: list[MatiereCalculResponse]
    motifs: list[str]
