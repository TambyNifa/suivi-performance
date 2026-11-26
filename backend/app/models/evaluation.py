
from sqlalchemy import (
    Column, Integer, String, Date, ForeignKey,
    Numeric, CheckConstraint
)
from app.db.database import Base


class Evaluation(Base):
    __tablename__ = "evaluations"

    id_evaluation = Column(Integer, primary_key=True, index=True)

    id_matiere = Column(
        Integer,
        ForeignKey("matieres.id_matiere"),
        nullable=False
    )

    titre = Column(String(150), nullable=False)
    type_evaluation = Column(String(50), nullable=False)
    date_evaluation = Column(Date, nullable=False)
    ponderation = Column(Numeric(5, 2), nullable=False)
    note_maximale = Column(Numeric(5, 2), nullable=False)

    __table_args__ = (
        CheckConstraint(
            "ponderation > 0 AND ponderation <= 100",
            name="check_ponderation"
        ),
        CheckConstraint(
            "note_maximale > 0",
            name="check_note_maximale"
        ),
    )
