import CrudPage from "../components/CrudPage";
import {
  creerEtudiant,
  listerEtudiants,
  modifierEtudiant,
  supprimerEtudiant,
} from "../services/api";

const colonnes = [
  { cle: "id_etudiant", libelle: "ID" },
  {
    cle: "prenom",
    libelle: "Étudiant",
    rendu: (ligne) => `${ligne.prenom || ""} ${ligne.nom || ""}`.trim() || "—",
  },
  { cle: "matricule", libelle: "Matricule" },
  { cle: "telephone", libelle: "Téléphone" },
  {
    cle: "sexe",
    libelle: "Sexe",
    rendu: (ligne) =>
      ({ M: "Masculin", F: "Féminin", AUTRE: "Autre" })[ligne.sexe] || "—",
  },
  { cle: "adresse", libelle: "Adresse" },
];

const sexes = [
  { value: "M", label: "Masculin" },
  { value: "F", label: "Féminin" },
  { value: "AUTRE", label: "Autre" },
];

const champs = [
  { nom: "nom", libelle: "Nom", obligatoire: true, minLongueur: 2, maxLongueur: 100 },
  { nom: "prenom", libelle: "Prénom", obligatoire: true, minLongueur: 2, maxLongueur: 100 },
  { nom: "matricule", libelle: "Matricule", obligatoire: true, minLongueur: 1, maxLongueur: 30 },
  { nom: "telephone", libelle: "Téléphone", type: "tel", maxLongueur: 20 },
  { nom: "sexe", libelle: "Sexe", type: "select", options: sexes },
  { nom: "adresse", libelle: "Adresse", type: "textarea", maxLongueur: 255 },
];

export default function Etudiants() {
  return (
    <CrudPage
      titre="Étudiants"
      description="Gérez les étudiants sans créer de compte utilisateur."
      icone="utilisateurs"
      idCle="id_etudiant"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["nom", "prenom", "matricule", "telephone", "adresse"]}
      api={{
        lister: listerEtudiants,
        creer: creerEtudiant,
        modifier: modifierEtudiant,
        supprimer: supprimerEtudiant,
      }}
    />
  );
}
