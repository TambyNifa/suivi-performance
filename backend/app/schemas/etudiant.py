from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class EtudiantCreate(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    prenom: str = Field(min_length=2, max_length=100)
    matricule: str = Field(min_length=1, max_length=30)
    telephone: str | None = Field(default=None, max_length=20)
    sexe: Literal["M", "F", "AUTRE"] | None = None
    adresse: str | None = Field(default=None, max_length=255)


class EtudiantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_etudiant: int
    nom: str
    prenom: str
    matricule: str
    telephone: str | None
    sexe: str | None
    adresse: str | None


class EtudiantUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=2, max_length=100)
    prenom: str | None = Field(default=None, min_length=2, max_length=100)
    matricule: str | None = Field(default=None, min_length=1, max_length=30)
    telephone: str | None = Field(default=None, max_length=20)
    sexe: Literal["M", "F", "AUTRE"] | None = None
    adresse: str | None = Field(default=None, max_length=255)
