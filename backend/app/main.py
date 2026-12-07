
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.db.database import Base, engine

# Import des modèles pour enregistrer les tables
from app.models.utilisateur import Utilisateur
from app.models.etudiant import Etudiant
from app.models.mention import Mention
from app.models.parcours import Parcours
from app.models.inscription import Inscription
from app.models.matiere import Matiere
from app.models.evaluation import Evaluation
from app.models.note import Note
from app.models.resultat_academique import ResultatAcademique
from app.models.prediction import Prediction

# Import des routeurs
from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.utilisateurs import router as utilisateurs_router
from app.api.routes.mentions import router as mentions_router
from app.api.routes.parcours import router as parcours_router
from app.api.routes.inscriptions import router as inscriptions_router
from app.api.routes.matieres import router as matieres_router
from app.api.routes.evaluations import router as evaluations_router
from app.api.routes.notes import router as notes_router
from app.api.routes.resultats import router as resultats_router
from app.api.routes.etudiants import router as etudiants_router
from app.api.routes.predictions import router as predictions_router


app = FastAPI(
    title="Application de suivi académique",
    description="API de suivi et de prédiction des performances académiques",
    version="1.0.0"
)


@app.exception_handler(RequestValidationError)
async def traiter_erreur_validation(
    request: Request,
    exc: RequestValidationError,
):
    erreurs = [
        {
            "loc": list(erreur.get("loc", ())),
            "msg": erreur.get("msg", "Valeur invalide"),
            "type": erreur.get("type", "value_error"),
        }
        for erreur in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": erreurs})


# Création des tables manquantes
Base.metadata.create_all(bind=engine)

print("Tables détectées :", list(Base.metadata.tables.keys()))


# Configuration CORS pour React
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Enregistrement des routeurs
app.include_router(
    health_router,
    prefix="/api/v1",
    tags=["Santé de l'API"]
)

app.include_router(
    auth_router,
    prefix="/api/v1"
)

app.include_router(
    utilisateurs_router,
    prefix="/api/v1"
)

app.include_router(
    etudiants_router,
    prefix="/api/v1"
)

app.include_router(
    mentions_router,
    prefix="/api/v1"
)

app.include_router(
    parcours_router,
    prefix="/api/v1"
)

app.include_router(
    inscriptions_router,
    prefix="/api/v1"
)

app.include_router(
    matieres_router,
    prefix="/api/v1"
)

app.include_router(
    evaluations_router,
    prefix="/api/v1"
)

app.include_router(
    notes_router,
    prefix="/api/v1"
)

app.include_router(
    resultats_router,
    prefix="/api/v1"
)

app.include_router(
    predictions_router,
    prefix="/api/v1"
)


@app.get("/")
def accueil():
    return {
        "message": "Bienvenue dans l'application de suivi académique"
    }
