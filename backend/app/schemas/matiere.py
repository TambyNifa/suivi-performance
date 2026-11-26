
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class MatiereCreate(BaseModel):
    code_matiere: str = Field(min_length=2, max_length=30)
    nom_matiere: str = Field(min_length=2, max_length=150)
    id_parcours: int = Field(gt=0)

    niveau: Literal["L1", "L2", "L3", "M1", "M2"]
    semestre: Literal["S1", "S2"]

    coefficient: Decimal = Field(gt=0, max_digits=5, decimal_places=2)
    credits: int | None = Field(default=None, ge=0)


class MatiereResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_matiere: int
    code_matiere: str
    nom_matiere: str
    id_parcours: int
    niveau: str
    semestre: str
    coefficient: Decimal
    credits: int | None


class MatiereUpdate(BaseModel):
    code_matiere: str | None = Field(
        default=None, min_length=2, max_length=30
    )
    nom_matiere: str | None = Field(
        default=None, min_length=2, max_length=150
    )
    id_parcours: int | None = Field(default=None, gt=0)
    niveau: Literal["L1", "L2", "L3", "M1", "M2"] | None = None
    semestre: Literal["S1", "S2"] | None = None
    coefficient: Decimal | None = Field(
        default=None, gt=0, max_digits=5, decimal_places=2
    )
    credits: int | None = Field(default=None, ge=0)
