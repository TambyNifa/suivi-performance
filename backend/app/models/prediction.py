
from sqlalchemy import (
    Column, Integer, String, ForeignKey,
    Numeric, DateTime, CheckConstraint
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base


class Prediction(Base):
    __tablename__ = "predictions"

    id_prediction = Column(Integer, primary_key=True, index=True)

    id_etudiant = Column(
        Integer,
        ForeignKey("etudiants.id_etudiant"),
        nullable=False
    )

    id_inscription = Column(
        Integer,
        ForeignKey("inscriptions.id_inscription"),
        nullable=False
    )

    semestre_cible = Column(String(2), nullable=False)
    algorithme = Column(String(100), nullable=False)
    version_modele = Column(String(50), nullable=False)

    classe_predite = Column(String(50), nullable=False)
    niveau_risque = Column(String(20), nullable=False)
    probabilite = Column(Numeric(5, 4), nullable=False)

    date_prediction = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    etudiant = relationship("Etudiant", back_populates="predictions")

    __table_args__ = (
        CheckConstraint(
            "probabilite >= 0 AND probabilite <= 1",
            name="check_probabilite"
        ),
    )
