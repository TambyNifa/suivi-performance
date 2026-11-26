import CrudPage from "../components/CrudPage";
import {
  creerUtilisateur,
  listerUtilisateurs,
  modifierUtilisateur,
  supprimerUtilisateur,
} from "../services/api";

const roles = ["ADMIN", "SCOLARITE", "ETUDIANT"].map((valeur) => ({
  value: valeur,
  label: valeur,
}));

const statuts = [
  { value: true, label: "Actif" },
  { value: false, label: "Inactif" },
];

const colonnes = [
  { cle: "id_utilisateur", libelle: "ID" },
  {
    cle: "nom",
    libelle: "Utilisateur",
    rendu: (ligne) => `${ligne.prenom || ""} ${ligne.nom || ""}`.trim() || "—",
  },
  { cle: "email", libelle: "Email" },
  { cle: "role", libelle: "Rôle" },
  { cle: "matricule", libelle: "Matricule" },
  {
    cle: "actif",
    libelle: "Statut",
    rendu: (ligne) => (ligne.actif ? "Actif" : "Inactif"),
  },
  {
    cle: "date_creation",
    libelle: "Créé le",
    rendu: (ligne) =>
      ligne.date_creation
        ? new Date(ligne.date_creation).toLocaleDateString("fr-FR")
        : "—",
  },
];

const champs = [
  {
    nom: "nom",
    libelle: "Nom",
    obligatoire: true,
    minLongueur: 2,
    maxLongueur: 100,
  },
  {
    nom: "prenom",
    libelle: "Prénom",
    obligatoire: true,
    minLongueur: 2,
    maxLongueur: 100,
  },
  {
    nom: "email",
    libelle: "Email",
    type: "email",
    obligatoire: true,
    placeholder: "prenom.nom@exemple.fr",
  },
  {
    nom: "mot_de_passe",
    libelle: "Mot de passe",
    type: "password",
    obligatoire: true,
    minLongueur: 8,
    maxLongueur: 128,
    creationSeulement: true,
  },
  {
    nom: "role",
    libelle: "Rôle",
    type: "select",
    options: roles,
    obligatoire: true,
    creationSeulement: true,
  },
  {
    nom: "matricule",
    libelle: "Matricule",
    maxLongueur: 30,
    creationSeulement: true,
  },
  {
    nom: "date_naissance",
    libelle: "Date de naissance",
    type: "date",
    creationSeulement: true,
  },
  {
    nom: "telephone",
    libelle: "Téléphone",
    maxLongueur: 20,
  },
  {
    nom: "actif",
    libelle: "Statut du compte",
    type: "select",
    options: statuts,
    valeurParDefaut: true,
    modificationSeulement: true,
  },
];

export default function Utilisateurs() {
  return (
    <CrudPage
      titre="Utilisateurs"
      description="Gérez les comptes et les permissions des acteurs de l'application."
      icone="utilisateurs"
      idCle="id_utilisateur"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["nom", "prenom", "email", "matricule", "role"]}
      api={{
        lister: listerUtilisateurs,
        creer: creerUtilisateur,
        modifier: modifierUtilisateur,
        supprimer: supprimerUtilisateur,
      }}
    />
  );
}
