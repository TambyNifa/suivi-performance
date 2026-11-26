
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class EvaluationCreate(BaseModel):
    id_matiere: int = Field(gt=0)
    titre: str = Field(min_length=2, max_length=150)
    type_evaluation: str = Field(min_length=2, max_length=50)
    date_evaluation: date

    ponderation: Decimal = Field(
        gt=0, le=100, max_digits=5, decimal_places=2
    )

    note_maximale: Decimal = Field(
        gt=0, max_digits=5, decimal_places=2
    )


class EvaluationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_evaluation: int
    id_matiere: int
    titre: str
    type_evaluation: str
    date_evaluation: date
    ponderation: Decimal
    note_maximale: Decimal


class EvaluationUpdate(BaseModel):
    titre: str | None = Field(
        default=None, min_length=2, max_length=150
    )
    type_evaluation: str | None = Field(
        default=None, min_length=2, max_length=50
    )
    date_evaluation: date | None = None

    ponderation: Decimal | None = Field(
        default=None, gt=0, le=100, max_digits=5, decimal_places=2
    )

    note_maximale: Decimal | None = Field(
        default=None, gt=0, max_digits=5, decimal_places=2
    )
