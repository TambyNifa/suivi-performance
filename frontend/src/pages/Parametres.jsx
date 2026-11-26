import CrudPage from "../components/CrudPage";

const colonnes = [
  { cle: "parametre", libelle: "Paramètre" },
  { cle: "valeur", libelle: "Valeur" },
  { cle: "description", libelle: "Description" },
];

export default function Parametres() {
  return (
    <CrudPage
      titre="Paramètres"
      description="Configurez les informations générales et les préférences de l'application."
      icone="parametres"
      idCle="parametre"
      colonnes={colonnes}
      apercu
      messageApercu="La configuration persistante sera disponible prochainement."
    />
  );
}
