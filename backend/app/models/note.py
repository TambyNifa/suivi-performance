
from sqlalchemy import (
    Column, Integer, ForeignKey, Numeric,
    DateTime, UniqueConstraint, CheckConstraint
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base


class Note(Base):
    __tablename__ = "notes"

    id_note = Column(Integer, primary_key=True, index=True)

    id_evaluation = Column(
        Integer,
        ForeignKey("evaluations.id_evaluation"),
        nullable=False
    )

    id_etudiant = Column(
        Integer,
        ForeignKey("etudiants.id_etudiant"),
        nullable=False
    )

    note_obtenue = Column(Numeric(5, 2), nullable=False)

    id_saisie_par = Column(
        Integer,
        ForeignKey("utilisateurs.id_utilisateur"),
        nullable=False
    )

    date_saisie = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    etudiant = relationship("Etudiant", back_populates="notes")

    __table_args__ = (
        UniqueConstraint(
            "id_evaluation",
            "id_etudiant",
            name="uq_note_evaluation_etudiant"
        ),
        CheckConstraint(
            "note_obtenue >= 0",
            name="check_note_non_negative"
        ),
    )
