import CrudPage from "../components/CrudPage";
import { useListe } from "../hooks/useListe";
import {
  creerNote,
  listerEvaluations,
  listerNotes,
  listerUtilisateurs,
  modifierNote,
  supprimerNote,
} from "../services/api";

export default function Notes() {
  const evaluations = useListe(listerEvaluations);
  const utilisateurs = useListe(listerUtilisateurs);

  const optionsEvaluations = evaluations.donnees.map((item) => ({
    value: item.id_evaluation,
    label: `${item.titre} (n°${item.id_evaluation})`,
  }));

  const optionsUtilisateurs = utilisateurs.donnees.map((item) => ({
    value: item.id_utilisateur,
    label: `${`${item.prenom || ""} ${item.nom || ""}`.trim() || `Utilisateur #${item.id_utilisateur}`} (${item.role})`,
  }));

  const colonnes = [
    { cle: "id_note", libelle: "ID" },
    {
      cle: "id_etudiant",
      libelle: "Étudiant",
      rendu: (ligne) =>
        optionsUtilisateurs.find(
          (option) => option.value === ligne.id_etudiant,
        )?.label || `#${ligne.id_etudiant}`,
    },
    {
      cle: "id_evaluation",
      libelle: "Évaluation",
      rendu: (ligne) =>
        optionsEvaluations.find((option) => option.value === ligne.id_evaluation)?.label ||
        `#${ligne.id_evaluation}`,
    },
    { cle: "note_obtenue", libelle: "Note" },
    {
      cle: "id_saisie_par",
      libelle: "Saisie par",
      rendu: (ligne) =>
        optionsUtilisateurs.find(
          (option) => option.value === ligne.id_saisie_par,
        )?.label || `#${ligne.id_saisie_par}`,
    },
    {
      cle: "date_saisie",
      libelle: "Date de saisie",
      rendu: (ligne) =>
        ligne.date_saisie
          ? new Date(ligne.date_saisie).toLocaleDateString("fr-FR")
          : "—",
    },
  ];

  const champs = [
    {
      nom: "id_evaluation",
      libelle: "Évaluation",
      type: "select",
      options: optionsEvaluations,
      obligatoire: true,
      creationSeulement: true,
    },
    {
      nom: "id_etudiant",
      libelle: "Étudiant",
      type: "select",
      options: optionsUtilisateurs,
      obligatoire: true,
      creationSeulement: true,
    },
    {
      nom: "note_obtenue",
      libelle: "Note obtenue",
      type: "decimal",
      step: "0.01",
      min: "0",
      obligatoire: true,
    },
    {
      nom: "id_saisie_par",
      libelle: "Saisie par",
      type: "select",
      options: optionsUtilisateurs,
      obligatoire: true,
      creationSeulement: true,
    },
  ];

  return (
    <CrudPage
      titre="Notes"
      description="Enregistrez et consultez les notes obtenues aux évaluations."
      icone="notes"
      idCle="id_note"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["note_obtenue"]}
      api={{
        lister: listerNotes,
        creer: creerNote,
        modifier: modifierNote,
        supprimer: supprimerNote,
      }}
    />
  );
}
