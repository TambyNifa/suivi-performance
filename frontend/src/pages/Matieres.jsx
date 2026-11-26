import CrudPage from "../components/CrudPage";
import { useListe } from "../hooks/useListe";
import {
  creerMatiere,
  listerMatieres,
  listerParcours,
  modifierMatiere,
  supprimerMatiere,
} from "../services/api";

const niveaux = ["L1", "L2", "L3", "M1", "M2"].map((valeur) => ({
  value: valeur,
  label: valeur,
}));

const semestres = ["S1", "S2"].map((valeur) => ({ value: valeur, label: valeur }));

export default function Matieres() {
  const parcours = useListe(listerParcours);

  const optionsParcours = parcours.donnees.map((item) => ({
    value: item.id_parcours,
    label: item.nom_parcours,
  }));

  const colonnes = [
    { cle: "code_matiere", libelle: "Code" },
    { cle: "nom_matiere", libelle: "Matière" },
    {
      cle: "id_parcours",
      libelle: "Parcours",
      rendu: (ligne) =>
        optionsParcours.find((option) => option.value === ligne.id_parcours)?.label ||
        `#${ligne.id_parcours}`,
    },
    { cle: "niveau", libelle: "Niveau" },
    { cle: "semestre", libelle: "Semestre" },
    { cle: "coefficient", libelle: "Coef." },
    { cle: "credits", libelle: "Crédits" },
  ];

  const champs = [
    {
      nom: "code_matiere",
      libelle: "Code de la matière",
      obligatoire: true,
      minLongueur: 2,
      maxLongueur: 30,
      placeholder: "INFO101",
    },
    {
      nom: "nom_matiere",
      libelle: "Nom de la matière",
      obligatoire: true,
      minLongueur: 2,
      maxLongueur: 150,
    },
    {
      nom: "id_parcours",
      libelle: "Parcours",
      type: "select",
      options: optionsParcours,
      obligatoire: true,
    },
    { nom: "niveau", libelle: "Niveau", type: "select", options: niveaux, obligatoire: true },
    { nom: "semestre", libelle: "Semestre", type: "select", options: semestres, obligatoire: true },
    {
      nom: "coefficient",
      libelle: "Coefficient",
      type: "decimal",
      step: "0.01",
      min: "0.01",
      obligatoire: true,
    },
    { nom: "credits", libelle: "Crédits", type: "number", min: 0 },
  ];

  return (
    <CrudPage
      titre="Matières"
      description="Gérez les unités d'enseignement et leurs coefficients."
      icone="matieres"
      idCle="id_matiere"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["code_matiere", "nom_matiere", "niveau", "semestre"]}
      api={{
        lister: listerMatieres,
        creer: creerMatiere,
        modifier: modifierMatiere,
        supprimer: supprimerMatiere,
      }}
    />
  );
}
