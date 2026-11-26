
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class InscriptionCreate(BaseModel):
    id_etudiant: int = Field(gt=0)
    id_parcours: int = Field(gt=0)

    annee_universitaire: str = Field(
        pattern=r"^\d{4}-\d{4}$"
    )

    niveau: Literal["L1", "L2", "L3", "M1", "M2"]
    statut: str = Field(default="EN_COURS", max_length=30)
    date_inscription: date


class InscriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_inscription: int
    id_etudiant: int
    id_parcours: int
    annee_universitaire: str
    niveau: str
    statut: str
    date_inscription: date


class InscriptionUpdate(BaseModel):
    id_parcours: int | None = Field(default=None, gt=0)
    annee_universitaire: str | None = Field(
        default=None, pattern=r"^\d{4}-\d{4}$"
    )
    niveau: Literal["L1", "L2", "L3", "M1", "M2"] | None = None
    statut: str | None = Field(default=None, max_length=30)
    date_inscription: date | None = None
