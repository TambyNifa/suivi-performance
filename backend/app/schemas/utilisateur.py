from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, EmailStr


class UtilisateurCreate(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    prenom: str = Field(min_length=2, max_length=100)

    email: EmailStr

    mot_de_passe: str = Field(
        min_length=8,
        max_length=128
    )

    role: Literal["ADMIN", "SCOLARITE", "ETUDIANT"]

    matricule: str | None = Field(
        default=None,
        max_length=30
    )

    date_naissance: date | None = None

    telephone: str | None = Field(
        default=None,
        max_length=20
    )


class UtilisateurResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id_utilisateur: int
    nom: str
    prenom: str
    email: EmailStr
    role: str

    matricule: str | None
    date_naissance: date | None
    telephone: str | None

    actif: bool
    date_creation: datetime


class UtilisateurUpdate(BaseModel):
    nom: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    prenom: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    email: EmailStr | None = None

    telephone: str | None = Field(
        default=None,
        max_length=20
    )

    actif: bool | None = None