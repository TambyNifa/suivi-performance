
from sqlalchemy import (
    Column, Integer, String, ForeignKey,
    Numeric, DateTime, UniqueConstraint, CheckConstraint
)
from sqlalchemy.sql import func
from app.db.database import Base


class ResultatAcademique(Base):
    __tablename__ = "resultats_academiques"

    id_resultat = Column(Integer, primary_key=True, index=True)

    id_inscription = Column(
        Integer,
        ForeignKey("inscriptions.id_inscription"),
        nullable=False
    )

    semestre = Column(String(2), nullable=False)
    moyenne_semestre = Column(Numeric(5, 2), nullable=False)
    credits_obtenus = Column(Integer, nullable=False, default=0)
    decision = Column(String(30), nullable=False)

    date_calcul = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "id_inscription",
            "semestre",
            name="uq_resultat_inscription_semestre"
        ),
        CheckConstraint(
            "moyenne_semestre >= 0 AND moyenne_semestre <= 20",
            name="check_moyenne_semestre"
        ),
        CheckConstraint(
            "credits_obtenus >= 0",
            name="check_credits_obtenus"
        ),
    )
