from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship

from app.db.database import Base


class Parcours(Base):

    __tablename__ = "parcours"

    id_parcours = Column(
        Integer,
        primary_key=True,
        index=True
    )

    id_mention = Column(
        Integer,
        ForeignKey("mentions.id_mention"),
        nullable=False
    )

    nom_parcours = Column(
        String(150),
        nullable=False
    )

    description = Column(
        Text,
        nullable=True
    )

    mention = relationship("Mention", back_populates="parcours")

    inscriptions = relationship(
        "Inscription",
        back_populates="parcours",
        passive_deletes=True
    )
