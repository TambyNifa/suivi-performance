
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class PredictionRequest(BaseModel):
    id_inscription: int = Field(gt=0)
    semestre_cible: Literal["S1", "S2"]


class PredictionCreate(BaseModel):
    id_etudiant: int = Field(gt=0)
    id_inscription: int = Field(gt=0)

    semestre_cible: Literal["S1", "S2"]

    algorithme: str = Field(min_length=2, max_length=100)
    version_modele: str = Field(min_length=1, max_length=50)

    classe_predite: str = Field(min_length=2, max_length=50)

    niveau_risque: Literal["FAIBLE", "MOYEN", "ELEVE"]

    probabilite: Decimal = Field(
        ge=0, le=1, max_digits=5, decimal_places=4
    )


class PredictionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_prediction: int
    id_etudiant: int
    id_inscription: int
    semestre_cible: str
    algorithme: str
    version_modele: str
    classe_predite: str
    niveau_risque: str
    probabilite: Decimal
    date_prediction: datetime
