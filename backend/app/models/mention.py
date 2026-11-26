from sqlalchemy import Column, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class Mention(Base):

    __tablename__ = "mentions"

    id_mention = Column(
        Integer,
        primary_key=True,
        index=True
    )

    nom_mention = Column(
        String(150),
        nullable=False,
        unique=True
    )

    description = Column(
        Text,
        nullable=True
    )

    parcours = relationship("Parcours", back_populates="mention")
