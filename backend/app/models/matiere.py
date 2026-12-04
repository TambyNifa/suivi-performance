
from sqlalchemy import (
    Column, Integer, String, ForeignKey, Numeric, CheckConstraint
)
from app.db.database import Base


class Matiere(Base):
    __tablename__ = "matieres"

    id_matiere = Column(Integer, primary_key=True, index=True)

    code_matiere = Column(String(30), nullable=False, unique=True)
    nom_matiere = Column(String(150), nullable=False)

    id_parcours = Column(
        Integer,
        ForeignKey("parcours.id_parcours"),
        nullable=False
    )

    niveau = Column(String(2), nullable=False)
    semestre = Column(String(2), nullable=False)
    coefficient = Column(Numeric(5, 2), nullable=False)
    credits = Column(Integer, nullable=True)

    __table_args__ = (
        CheckConstraint(
            "niveau IN ('L1', 'L2', 'L3', 'M1', 'M2')",
            name="check_matiere_niveau",
        ),
        CheckConstraint(
            "semestre IN ('S1', 'S2')",
            name="check_matiere_semestre",
        ),
        CheckConstraint(
            "coefficient > 0",
            name="check_coefficient_positif"
        ),
        CheckConstraint(
            "credits IS NULL OR credits >= 0",
            name="check_credits_positifs"
        ),
    )
