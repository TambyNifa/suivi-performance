
from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.db.database import Base


class Inscription(Base):
    __tablename__ = "inscriptions"

    id_inscription = Column(Integer, primary_key=True, index=True)

    id_etudiant = Column(
        Integer,
        ForeignKey("etudiants.id_etudiant"),
        nullable=False
    )

    id_parcours = Column(
        Integer,
        ForeignKey("parcours.id_parcours"),
        nullable=False
    )

    annee_universitaire = Column(String(9), nullable=False)
    niveau = Column(String(2), nullable=False)
    statut = Column(String(30), nullable=False, default="EN_COURS")
    date_inscription = Column(Date, nullable=False)

    parcours = relationship("Parcours", back_populates="inscriptions")
    etudiant = relationship("Etudiant", back_populates="inscriptions")

    __table_args__ = (
        UniqueConstraint(
            "id_etudiant",
            "id_parcours",
            "annee_universitaire",
            name="uq_inscription_etudiant_parcours_annee"
        ),
        CheckConstraint(
            "niveau IN ('L1', 'L2', 'L3', 'M1', 'M2')",
            name="check_inscription_niveau",
        ),
    )
