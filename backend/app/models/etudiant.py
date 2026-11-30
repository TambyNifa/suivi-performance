from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.db.database import Base


class Etudiant(Base):
    __tablename__ = "etudiants"

    id_etudiant = Column(Integer, primary_key=True, index=True)
    nom = Column(String(100), nullable=False)
    prenom = Column(String(100), nullable=False)
    matricule = Column(String(30), unique=True, nullable=False, index=True)
    telephone = Column(String(20), nullable=True)
    sexe = Column(String(20), nullable=True)
    adresse = Column(String(255), nullable=True)

    inscriptions = relationship("Inscription", back_populates="etudiant")
    notes = relationship("Note", back_populates="etudiant")
    predictions = relationship("Prediction", back_populates="etudiant")
