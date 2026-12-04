import CrudPage from "../components/CrudPage";
import { useListe } from "../hooks/useListe";
import {
  creerEvaluation,
  listerEvaluations,
  listerMatieres,
  modifierEvaluation,
  supprimerEvaluation,
} from "../services/api";

const types = ["CC", "DS", "EXAMEN", "PROJET"].map((valeur) => ({
  value: valeur,
  label: valeur,
}));

export default function Evaluations() {
  const matieres = useListe(listerMatieres);

  const optionsMatieres = matieres.donnees.map((item) => ({
    value: item.id_matiere,
    label: `${item.code_matiere} — ${item.nom_matiere}`,
  }));

  const colonnes = [
    { cle: "id_evaluation", libelle: "ID" },
    { cle: "titre", libelle: "Évaluation" },
    { cle: "type_evaluation", libelle: "Type" },
    {
      cle: "id_matiere",
      libelle: "Matière",
      rendu: (ligne) =>
        optionsMatieres.find((option) => option.value === ligne.id_matiere)?.label ||
        `#${ligne.id_matiere}`,
    },
    { cle: "date_evaluation", libelle: "Date" },
    { cle: "ponderation", libelle: "Pondération (%)" },
    { cle: "note_maximale", libelle: "Note max." },
  ];

  const champs = [
    {
      nom: "id_matiere",
      libelle: "Matière",
      type: "select",
      options: optionsMatieres,
      obligatoire: true,
      creationSeulement: true,
    },
    {
      nom: "titre",
      libelle: "Titre de l'évaluation",
      obligatoire: true,
      minLongueur: 2,
      maxLongueur: 150,
    },
    {
      nom: "type_evaluation",
      libelle: "Type d'évaluation",
      type: "select",
      options: types,
      obligatoire: true,
    },
    { nom: "date_evaluation", libelle: "Date", type: "date", obligatoire: true },
    {
      nom: "ponderation",
      libelle: "Pondération (%)",
      type: "decimal",
      step: "0.01",
      min: "0.01",
      max: "100",
      obligatoire: true,
    },
    {
      nom: "note_maximale",
      libelle: "Note maximale",
      type: "decimal",
      step: "0.01",
      min: "0.01",
      obligatoire: true,
      valeurParDefaut: "20",
    },
  ];

  return (
    <CrudPage
      titre="Évaluations"
      description="Le cumul des pondérations d'une matière ne dépasse pas 100 %. Un total inférieur à 100 % reste provisoire."
      icone="evaluations"
      idCle="id_evaluation"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["titre", "type_evaluation"]}
      api={{
        lister: listerEvaluations,
        creer: creerEvaluation,
        modifier: modifierEvaluation,
        supprimer: supprimerEvaluation,
      }}
    />
  );
}
