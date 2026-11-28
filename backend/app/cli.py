import argparse
from getpass import getpass

from pydantic import ValidationError

from app.core.security import PASSWORD_HASHER
from app.db.database import SessionLocal
from app.models.utilisateur import Utilisateur
from app.schemas.utilisateur import UtilisateurCreate


def creer_administrateur_initial() -> None:
    with SessionLocal() as db:
        administrateur = db.query(Utilisateur.id_utilisateur).filter(
            Utilisateur.role == "ADMIN"
        ).first()
        if administrateur:
            raise SystemExit("Un compte ADMIN existe déjà ; aucun compte n'a été créé.")

        nom = input("Nom : ").strip()
        prenom = input("Prénom : ").strip()
        email = input("Adresse email : ").strip()
        mot_de_passe = getpass("Mot de passe (8 à 128 caractères) : ")
        confirmation = getpass("Confirmer le mot de passe : ")

        if mot_de_passe != confirmation:
            raise SystemExit("Les mots de passe ne correspondent pas.")

        try:
            donnees = UtilisateurCreate(
                nom=nom,
                prenom=prenom,
                email=email,
                mot_de_passe=mot_de_passe,
                role="ADMIN",
            )
        except ValidationError as exc:
            raise SystemExit(
                "Informations invalides. Vérifiez le nom, le prénom, l'email "
                "et la longueur du mot de passe."
            ) from None

        if db.query(Utilisateur.id_utilisateur).filter(
            Utilisateur.email == donnees.email
        ).first():
            raise SystemExit("Cette adresse email est déjà utilisée.")

        db.add(
            Utilisateur(
                nom=donnees.nom,
                prenom=donnees.prenom,
                email=donnees.email,
                mot_de_passe=PASSWORD_HASHER.hash(donnees.mot_de_passe),
                role=donnees.role,
                matricule=donnees.matricule,
                date_naissance=donnees.date_naissance,
                telephone=donnees.telephone,
            )
        )
        db.commit()
        print(f"Compte ADMIN créé pour {donnees.email}.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Commandes de gestion sécurisée.")
    parser.add_argument("commande", choices=["create-admin"])
    args = parser.parse_args()

    if args.commande == "create-admin":
        creer_administrateur_initial()


if __name__ == "__main__":
    main()
