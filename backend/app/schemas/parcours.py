
from pydantic import BaseModel, ConfigDict, Field


class ParcoursCreate(BaseModel):
    id_mention: int = Field(gt=0)
    nom_parcours: str = Field(min_length=2, max_length=150)
    description: str | None = None


class ParcoursResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_parcours: int
    id_mention: int
    nom_parcours: str
    description: str | None


class ParcoursUpdate(BaseModel):
    id_mention: int | None = Field(default=None, gt=0)
    nom_parcours: str | None = Field(
        default=None, min_length=2, max_length=150
    )
    description: str | None = None
