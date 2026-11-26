import CrudPage from "../components/CrudPage";
import {
  creerMention,
  listerMentions,
  modifierMention,
  supprimerMention,
} from "../services/api";

const colonnes = [
  { cle: "id_mention", libelle: "ID" },
  { cle: "nom_mention", libelle: "Nom de la mention" },
  { cle: "description", libelle: "Description" },
];

const champs = [
  {
    nom: "nom_mention",
    libelle: "Nom de la mention",
    obligatoire: true,
    minLongueur: 2,
    maxLongueur: 150,
    placeholder: "Ex. Informatique",
  },
  {
    nom: "description",
    libelle: "Description",
    type: "textarea",
    placeholder: "Description de la mention",
  },
];

export default function Mentions() {
  return (
    <CrudPage
      titre="Mentions"
      description="Gérez les mentions académiques proposées par l'établissement."
      icone="mentions"
      idCle="id_mention"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["nom_mention", "description"]}
      api={{
        lister: listerMentions,
        creer: creerMention,
        modifier: modifierMention,
        supprimer: supprimerMention,
      }}
    />
  );
}
