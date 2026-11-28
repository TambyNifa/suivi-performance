import CrudPage from "../components/CrudPage";
import { useListe } from "../hooks/useListe";
import {
  creerInscription,
  listerInscriptions,
  listerParcours,
  listerEtudiants,
  modifierInscription,
  supprimerInscription,
} from "../services/api";

const niveaux = ["L1", "L2", "L3", "M1", "M2"].map((valeur) => ({
  value: valeur,
  label: valeur,
}));

const statuts = ["EN_COURS", "VALIDEE", "ABANDONNEE"].map((valeur) => ({
  value: valeur,
  label: valeur,
}));

export default function Inscriptions() {
  const parcours = useListe(listerParcours);
  const utilisateurs = useListe(listerEtudiants);

  const optionsParcours = parcours.donnees.map((item) => ({
    value: item.id_parcours,
    label: item.nom_parcours,
  }));

  const optionsUtilisateurs = utilisateurs.donnees.map((item) => ({
    value: item.id_utilisateur,
    label: [
      `${item.prenom || ""} ${item.nom || ""}`.trim() || `Étudiant #${item.id_utilisateur}`,
      item.matricule ? `Matricule ${item.matricule}` : "Sans matricule",
    ].join(" — "),
  }));

  const colonnes = [
    { cle: "id_inscription", libelle: "ID" },
    {
      cle: "id_etudiant",
      libelle: "Étudiant",
      rendu: (ligne) =>
        optionsUtilisateurs.find(
          (option) => option.value === ligne.id_etudiant,
        )?.label || `#${ligne.id_etudiant}`,
    },
    {
      cle: "id_parcours",
      libelle: "Parcours",
      rendu: (ligne) =>
        optionsParcours.find((option) => option.value === ligne.id_parcours)?.label ||
        `#${ligne.id_parcours}`,
    },
    { cle: "niveau", libelle: "Niveau" },
    { cle: "statut", libelle: "Statut" },
    { cle: "annee_universitaire", libelle: "Année" },
  ];

  const champs = [
    {
      nom: "id_etudiant",
      libelle: "Étudiant",
      type: "select",
      options: optionsUtilisateurs,
      obligatoire: true,
      creationSeulement: true,
    },
    {
      nom: "id_parcours",
      libelle: "Parcours",
      type: "select",
      options: optionsParcours,
      obligatoire: true,
    },
    {
      nom: "annee_universitaire",
      libelle: "Année universitaire",
      obligatoire: true,
      placeholder: "2026-2027",
      pattern: "\\d{4}-\\d{4}",
      aide: "Format attendu : AAAA-AAAA (ex. 2026-2027)",
      valeurParDefaut: "2026-2027",
    },
    {
      nom: "niveau",
      libelle: "Niveau",
      type: "select",
      options: niveaux,
      obligatoire: true,
    },
    {
      nom: "statut",
      libelle: "Statut",
      type: "select",
      options: statuts,
      obligatoire: true,
      valeurParDefaut: "EN_COURS",
    },
    {
      nom: "date_inscription",
      libelle: "Date d'inscription",
      type: "date",
      obligatoire: true,
      valeurParDefaut: "2026-09-01",
    },
  ];

  return (
    <CrudPage
      titre="Inscriptions"
      description="Suivez les inscriptions des étudiants par parcours et niveau."
      icone="inscriptions"
      idCle="id_inscription"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["niveau", "statut", "annee_universitaire"]}
      api={{
        lister: listerInscriptions,
        creer: creerInscription,
        modifier: modifierInscription,
        supprimer: supprimerInscription,
      }}
    />
  );
}
