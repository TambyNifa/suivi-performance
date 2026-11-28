from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, EmailStr, Field

from app.schemas.prediction import PredictionResponse
from app.schemas.resultat_academique import ResultatAcademiqueResponse


class ConnexionRequest(BaseModel):
    email: EmailStr
    mot_de_passe: str = Field(min_length=1, max_length=128)


class EtudiantOptionResponse(BaseModel):
    id_utilisateur: int
    nom: str
    prenom: str
    matricule: str | None


class InscriptionEtudiantResponse(BaseModel):
    id_inscription: int
    parcours: str
    annee_universitaire: str
    niveau: str
    statut: str
    date_inscription: date


class NoteEtudiantResponse(BaseModel):
    id_note: int
    evaluation: str
    matiere: str
    note_obtenue: Decimal
    note_maximale: Decimal
    date_saisie: datetime


class DonneesAcademiquesResponse(BaseModel):
    inscriptions: list[InscriptionEtudiantResponse]
    notes: list[NoteEtudiantResponse]
    resultats: list[ResultatAcademiqueResponse]
    predictions: list[PredictionResponse]
