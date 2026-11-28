import os

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_db, require_roles
from app.core.security import (
    COOKIE_NAME,
    create_access_token,
    decode_access_token,
    verify_and_upgrade_password,
    verify_dummy_password,
)
from app.models.evaluation import Evaluation
from app.models.inscription import Inscription
from app.models.matiere import Matiere
from app.models.note import Note
from app.models.parcours import Parcours
from app.models.prediction import Prediction
from app.models.resultat_academique import ResultatAcademique
from app.models.utilisateur import Utilisateur
from app.schemas.auth import (
    ConnexionRequest,
    DonneesAcademiquesResponse,
    EtudiantOptionResponse,
)
from app.schemas.utilisateur import UtilisateurResponse

router = APIRouter(prefix="/auth", tags=["Authentification"])


def _cookie_secure() -> bool:
    return os.getenv("AUTH_COOKIE_SECURE", "false").strip().lower() in {
        "1",
        "true",
        "yes",
    }


@router.post("/login", response_model=UtilisateurResponse)
def connexion(
    donnees: ConnexionRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    utilisateur = db.query(Utilisateur).filter(
        Utilisateur.email == donnees.email
    ).first()

    if utilisateur is None or not utilisateur.actif:
        verify_dummy_password(donnees.mot_de_passe)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Adresse email ou mot de passe incorrect.",
        )

    valide, nouveau_hash = verify_and_upgrade_password(
        donnees.mot_de_passe,
        utilisateur.mot_de_passe,
    )
    if not valide:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Adresse email ou mot de passe incorrect.",
        )

    if nouveau_hash is not None:
        utilisateur.mot_de_passe = nouveau_hash
        db.commit()
        db.refresh(utilisateur)

    token, duree = create_access_token(utilisateur.id_utilisateur)
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=duree,
        httponly=True,
        secure=_cookie_secure(),
        samesite="strict",
        path="/api/v1",
    )
    return utilisateur


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def deconnexion(response: Response):
    response.delete_cookie(
        key=COOKIE_NAME,
        httponly=True,
        secure=_cookie_secure(),
        samesite="strict",
        path="/api/v1",
    )
    return None


@router.get("/me", response_model=UtilisateurResponse)
def obtenir_session(
    utilisateur: Utilisateur = Depends(get_current_user),
):
    return utilisateur


@router.get(
    "/etudiants",
    response_model=list[EtudiantOptionResponse],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)
def lister_etudiants(db: Session = Depends(get_db)):
    etudiants = (
        db.query(Utilisateur)
        .filter(Utilisateur.role == "ETUDIANT", Utilisateur.actif.is_(True))
        .with_entities(
            Utilisateur.id_utilisateur,
            Utilisateur.nom,
            Utilisateur.prenom,
            Utilisateur.matricule,
        )
        .order_by(Utilisateur.nom, Utilisateur.prenom)
        .all()
    )
    return [
        {
            "id_utilisateur": etudiant.id_utilisateur,
            "nom": etudiant.nom,
            "prenom": etudiant.prenom,
            "matricule": etudiant.matricule,
        }
        for etudiant in etudiants
    ]


@router.get("/me/academic", response_model=DonneesAcademiquesResponse)
def obtenir_donnees_academiques(
    utilisateur: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if utilisateur.role != "ETUDIANT":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cette ressource est réservée aux étudiants.",
        )

    inscriptions = (
        db.query(Inscription, Parcours.nom_parcours)
        .join(Parcours, Inscription.id_parcours == Parcours.id_parcours)
        .filter(Inscription.id_etudiant == utilisateur.id_utilisateur)
        .order_by(Inscription.annee_universitaire.desc())
        .all()
    )

    notes = (
        db.query(Note, Evaluation, Matiere)
        .join(Evaluation, Note.id_evaluation == Evaluation.id_evaluation)
        .join(Matiere, Evaluation.id_matiere == Matiere.id_matiere)
        .filter(Note.id_etudiant == utilisateur.id_utilisateur)
        .order_by(Note.date_saisie.desc())
        .all()
    )

    resultats = (
        db.query(ResultatAcademique)
        .join(
            Inscription,
            ResultatAcademique.id_inscription == Inscription.id_inscription,
        )
        .filter(Inscription.id_etudiant == utilisateur.id_utilisateur)
        .order_by(Inscription.annee_universitaire.desc())
        .all()
    )

    predictions = (
        db.query(Prediction)
        .join(
            Inscription,
            Prediction.id_inscription == Inscription.id_inscription,
        )
        .filter(Prediction.id_etudiant == utilisateur.id_utilisateur)
        .filter(Inscription.id_etudiant == utilisateur.id_utilisateur)
        .order_by(Prediction.date_prediction.desc())
        .all()
    )

    return {
        "inscriptions": [
            {
                "id_inscription": inscription.id_inscription,
                "parcours": nom_parcours,
                "annee_universitaire": inscription.annee_universitaire,
                "niveau": inscription.niveau,
                "statut": inscription.statut,
                "date_inscription": inscription.date_inscription,
            }
            for inscription, nom_parcours in inscriptions
        ],
        "notes": [
            {
                "id_note": note.id_note,
                "evaluation": evaluation.titre,
                "matiere": matiere.nom_matiere,
                "note_obtenue": note.note_obtenue,
                "note_maximale": evaluation.note_maximale,
                "date_saisie": note.date_saisie,
            }
            for note, evaluation, matiere in notes
        ],
        "resultats": resultats,
        "predictions": predictions,
    }
