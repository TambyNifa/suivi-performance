
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class NoteCreate(BaseModel):
    id_evaluation: int = Field(gt=0)
    id_etudiant: int = Field(gt=0)
    id_saisie_par: int = Field(gt=0)

    note_obtenue: Decimal = Field(
        ge=0, max_digits=5, decimal_places=2
    )


class NoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_note: int
    id_evaluation: int
    id_etudiant: int
    note_obtenue: Decimal
    id_saisie_par: int
    date_saisie: datetime


class NoteUpdate(BaseModel):
    note_obtenue: Decimal | None = Field(
        default=None, ge=0, max_digits=5, decimal_places=2
    )
