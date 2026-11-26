import CrudPage from "../components/CrudPage";

const colonnes = [
  { cle: "id_prediction", libelle: "ID" },
  { cle: "id_etudiant", libelle: "Étudiant", rendu: (ligne) => `#${ligne.id_etudiant}` },
  { cle: "semestre_cible", libelle: "Semestre" },
  { cle: "algorithme", libelle: "Algorithme" },
  { cle: "classe_predite", libelle: "Classe prédite" },
  { cle: "niveau_risque", libelle: "Risque" },
  { cle: "probabilite", libelle: "Probabilité" },
  { cle: "date_prediction", libelle: "Date" },
];

export default function Predictions() {
  return (
    <CrudPage
      titre="Prédictions"
      description="Analysez les risques d'échec et les trajectoires académiques prédites."
      icone="predictions"
      idCle="id_prediction"
      colonnes={colonnes}
      apercu
      messageApercu="Le module de prédiction sera activé après le branchement du service d'inférence."
    />
  );
}
