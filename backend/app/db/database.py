import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.engine import URL
from sqlalchemy.orm import declarative_base, sessionmaker

# Charger les variables du fichier .env quel que soit le dossier de lancement
load_dotenv(Path(__file__).resolve().parents[2] / ".env")

# Récupérer les paramètres de connexion
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "suivi_academique")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")

# Construire l'URL de connexion
DATABASE_URL = URL.create(
    drivername="postgresql+psycopg",
    username=DB_USER,
    password=DB_PASSWORD,
    host=DB_HOST,
    port=int(DB_PORT),
    database=DB_NAME,
)

# Créer le moteur de connexion
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

# Gestion des sessions
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)

# Base commune aux modèles SQLAlchemy
Base = declarative_base()