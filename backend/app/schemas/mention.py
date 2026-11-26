from pydantic import BaseModel, ConfigDict, Field


# Schema pour la creation d'une mention
class MentionCreate(BaseModel):
    nom_mention: str = Field(
        min_length=2,
        max_length=150
    )

    description: str | None = None


# Schema pour afficher une mention
class MentionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_mention: int
    nom_mention: str
    description: str | None


# Schema pour modifier une mention
class MentionUpdate(BaseModel):
    nom_mention: str | None = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    description: str | None = None