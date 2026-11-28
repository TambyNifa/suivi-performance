import CrudPage from "../components/CrudPage";
import { useListe } from "../hooks/useListe";
import {
  creerNote,
  listerEvaluations,
  listerEtudiants,
  listerNotes,
  modifierNote,
  supprimerNote,
} from "../services/api";

export default function Notes() {
  const evaluations = useListe(listerEvaluations);
  const utilisateurs = useListe(listerEtudiants);

  const optionsEvaluations = evaluations.donnees.map((item) => ({
    value: item.id_evaluation,
    label: `${item.titre} (n°${item.id_evaluation})`,
    noteMaximale: item.note_maximale,
  }));

  const optionsUtilisateurs = utilisateurs.donnees.map((item) => ({
    value: item.id_utilisateur,
    label: `${`${item.prenom || ""} ${item.nom || ""}`.trim() || `Étudiant #${item.id_utilisateur}`}`,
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
    {
      cle: "note_obtenue",
      libelle: "Note",
      rendu: (ligne) => {
        const evaluation = evaluations.donnees.find(
          (item) => item.id_evaluation === ligne.id_evaluation,
        );
        return `${ligne.note_obtenue} / ${evaluation?.note_maximale ?? "?"}`;
      },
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
      max: (valeurs) =>
        optionsEvaluations.find(
          (option) => option.value === valeurs.id_evaluation,
        )?.noteMaximale,
      obligatoire: true,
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
