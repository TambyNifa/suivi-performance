import CrudPage from "../components/CrudPage";
import { useListe } from "../hooks/useListe";
import {
  creerParcours,
  listerMentions,
  listerParcours,
  modifierParcours,
  supprimerParcours,
} from "../services/api";

export default function Parcours() {
  const mentions = useListe(listerMentions);

  const optionsMentions = mentions.donnees.map((item) => ({
    value: item.id_mention,
    label: item.nom_mention,
  }));

  const colonnes = [
    { cle: "id_parcours", libelle: "ID" },
    { cle: "nom_parcours", libelle: "Nom du parcours" },
    {
      cle: "id_mention",
      libelle: "Mention",
      rendu: (ligne) =>
        optionsMentions.find((option) => option.value === ligne.id_mention)?.label ||
        `#${ligne.id_mention}`,
    },
    { cle: "description", libelle: "Description" },
  ];

  const champs = [
    {
      nom: "id_mention",
      libelle: "Mention associée",
      type: "select",
      options: optionsMentions,
      obligatoire: true,
    },
    {
      nom: "nom_parcours",
      libelle: "Nom du parcours",
      obligatoire: true,
      minLongueur: 2,
      maxLongueur: 150,
    },
    { nom: "description", libelle: "Description", type: "textarea" },
  ];

  return (
    <CrudPage
      titre="Parcours"
      description="Organisez les filières rattachées à chaque mention."
      icone="parcours"
      idCle="id_parcours"
      colonnes={colonnes}
      champs={champs}
      searchKeys={["nom_parcours", "description"]}
      api={{
        lister: listerParcours,
        creer: creerParcours,
        modifier: modifierParcours,
        supprimer: supprimerParcours,
      }}
    />
  );
}
