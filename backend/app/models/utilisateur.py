from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    Date,
    DateTime,
    CheckConstraint,
)
from sqlalchemy.sql import func

from app.db.database import Base


class Utilisateur(Base):

    __tablename__ = "utilisateurs"

    id_utilisateur = Column(
        Integer,
        primary_key=True,
        index=True
    )

    nom = Column(String(100), nullable=False)

    prenom = Column(String(100), nullable=False)

    email = Column(
        String(150),
        unique=True,
        nullable=False,
        index=True
    )

    mot_de_passe = Column(String(255), nullable=False)

    role = Column(
        String(20),
        nullable=False
    )

    matricule = Column(
        String(30),
        unique=True,
        nullable=True
    )

    date_naissance = Column(Date, nullable=True)

    telephone = Column(String(20), nullable=True)

    actif = Column(Boolean, default=True, nullable=False)

    date_creation = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (
        CheckConstraint(
            "role IN ('ADMIN', 'SCOLARITE', 'ETUDIANT')",
            name="check_role_utilisateur"
        ),
    )