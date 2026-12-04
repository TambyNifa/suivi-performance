from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_db, require_roles
from app.models.etudiant import Etudiant
from app.schemas.etudiant import EtudiantCreate, EtudiantResponse, EtudiantUpdate

router = APIRouter(
    prefix="/etudiants",
    tags=["Gestion des étudiants"],
    dependencies=[Depends(require_roles("ADMIN", "SCOLARITE"))],
)


def verifier_etudiant(db: Session, etudiant_id: int, verrouiller: bool = False):
    requete = db.query(Etudiant).filter(Etudiant.id_etudiant == etudiant_id)
    if verrouiller:
        requete = requete.with_for_update()
    etudiant = requete.first()
    if etudiant is None:
        raise HTTPException(status_code=404, detail="Étudiant introuvable.")
    return etudiant


def verifier_matricule(db: Session, matricule: str, etudiant_id: int | None = None):
    requete = db.query(Etudiant).filter(Etudiant.matricule == matricule)
    if etudiant_id is not None:
        requete = requete.filter(Etudiant.id_etudiant != etudiant_id)
    if requete.first():
        raise HTTPException(status_code=409, detail="Ce matricule est déjà utilisé.")


@router.post("/", response_model=EtudiantResponse, status_code=201)
def creer_etudiant(donnees: EtudiantCreate, db: Session = Depends(get_db)):
    verifier_matricule(db, donnees.matricule)
    etudiant = Etudiant(**donnees.model_dump())
    db.add(etudiant)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Ce matricule est déjà utilisé.")
    db.refresh(etudiant)
    return etudiant


@router.get("/", response_model=list[EtudiantResponse])
def lister_etudiants(db: Session = Depends(get_db)):
    return db.query(Etudiant).order_by(Etudiant.nom, Etudiant.prenom).all()


@router.get("/{etudiant_id}", response_model=EtudiantResponse)
def obtenir_etudiant(etudiant_id: int, db: Session = Depends(get_db)):
    return verifier_etudiant(db, etudiant_id)


@router.put("/{etudiant_id}", response_model=EtudiantResponse)
def modifier_etudiant(
    etudiant_id: int,
    donnees: EtudiantUpdate,
    db: Session = Depends(get_db),
):
    etudiant = verifier_etudiant(db, etudiant_id, verrouiller=True)
    modifications = donnees.model_dump(exclude_unset=True)
    if "matricule" in modifications and modifications["matricule"] is None:
        raise HTTPException(status_code=422, detail="Le matricule ne peut pas être null.")
    if "matricule" in modifications:
        verifier_matricule(db, modifications["matricule"], etudiant_id)
    for champ, valeur in modifications.items():
        setattr(etudiant, champ, valeur)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Ce matricule est déjà utilisé.")
    db.refresh(etudiant)
    return etudiant


@router.delete("/{etudiant_id}", status_code=204)
def supprimer_etudiant(etudiant_id: int, db: Session = Depends(get_db)):
    etudiant = verifier_etudiant(db, etudiant_id, verrouiller=True)
    db.delete(etudiant)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cet étudiant est référencé par des inscriptions ou des notes.",
        )
