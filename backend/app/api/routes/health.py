from fastapi import APIRouter
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.db.database import engine

router = APIRouter()

@router.get("/db-check")
def verifier_base_de_donnees():
    try:
        with engine.connect() as connection:
            resultat = connection.execute(text("SELECT 1"))
            valeur = resultat.scalar()

        return {
            "status": "ok",
            "message": "Connexion à PostgreSQL réussie",
            "test": valeur
        }

    except Exception:
        return JSONResponse(
            status_code=503,
            content={
                "status": "error",
                "message": "Connexion à PostgreSQL échouée"
            }
        )

@router.get("/health")
def verifier_etat():
    return {
        "status": "ok",
        "message": "Le backend fonctionne correctement"
    }