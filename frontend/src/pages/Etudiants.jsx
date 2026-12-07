import CrudPage from "../components/CrudPage";
import {
  creerEtudiant,
  listerEtudiants,
  listerInscriptions,
  listerParcours,
  modifierEtudiant,
  supprimerEtudiant,
} from "../services/api";

async function listerEtudiantsAvecInscriptionsActives() {
  const [etudiants, inscriptions, parcours] = await Promise.all([
    listerEtudiants(),
    listerInscriptions(),
    listerParcours(),
  ]);
  const nomsParcours = new Map(
    parcours.map((item) => [item.id_parcours, item.nom_parcours]),
  );
  const inscriptionsParEtudiant = new Map();

  inscriptions
    .filter((inscription) => inscription.statut === "EN_COURS")
    .forEach((inscription) => {
      const inscriptionsActives =
        inscriptionsParEtudiant.get(inscription.id_etudiant) || [];
      inscriptionsActives.push({
        id_parcours: inscription.id_parcours,
        nom_parcours:
          nomsParcours.get(inscription.id_parcours) ||
          `Parcours #${inscription.id_parcours}`,
        niveau: inscription.niveau,
      });
      inscriptionsParEtudiant.set(
        inscription.id_etudiant,
        inscriptionsActives,
      );
    });

  return etudiants.map((etudiant) => ({
    ...etudiant,
    inscriptions_actives:
      inscriptionsParEtudiant.get(etudiant.id_etudiant) || [],
  }));
}

function optionsNiveaux(etudiants) {
  const niveaux = new Set(
    etudiants.flatMap((etudiant) =>
      etudiant.inscriptions_actives.map((inscription) => inscription.niveau),
    ),
  );

  return ["L1", "L2", "L3", "M1", "M2"]
    .filter((niveau) => niveaux.has(niveau))
    .map((niveau) => ({ value: niveau, label: niveau }));
}

function optionsParcours(etudiants) {
  const parcours = new Map();

  etudiants.forEach((etudiant) => {
    etudiant.inscriptions_actives.forEach((inscription) => {
      parcours.set(
        inscription.id_parcours,
        inscription.nom_parcours,
      );
    });
  });

  return [...parcours.entries()]
    .sort((a, b) => a[1].localeCompare(b[1], "fr"))
    .map(([id, nom]) => ({ value: id, label: nom }));
}

const filtres = [
  {
    cle: "niveau",
    libelle: "Niveau",
    tousLibelle: "Tous les niveaux",
    options: optionsNiveaux,
  },
  {
    cle: "id_parcours",
    libelle: "Parcours",
    tousLibelle: "Tous les parcours",
    options: optionsParcours,
  },
];

function correspondAuxFiltres(etudiant, valeurs) {
  const niveau = valeurs.niveau || "";
  const idParcours = valeurs.id_parcours || "";

  if (!niveau && !idParcours) {
    return true;
  }

  return etudiant.inscriptions_actives.some(
    (inscription) =>
      (!niveau || inscription.niveau === niveau) &&
      (!idParcours || String(inscription.id_parcours) === idParcours),
  );
}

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
      description="Gérez les étudiants sans créer de compte utilisateur. Les filtres s’appuient sur les inscriptions en cours."
      icone="utilisateurs"
      idCle="id_etudiant"
      colonnes={colonnes}
      filtres={filtres}
      correspondAuxFiltres={correspondAuxFiltres}
      champs={champs}
      searchKeys={["nom", "prenom", "matricule", "telephone", "adresse"]}
      api={{
        lister: listerEtudiantsAvecInscriptionsActives,
        creer: creerEtudiant,
        modifier: modifierEtudiant,
        supprimer: supprimerEtudiant,
      }}
    />
  );
}
