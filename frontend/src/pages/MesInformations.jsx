import { useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import PageHeader from "../components/PageHeader";
import { obtenirDonneesAcademiques } from "../services/api";

const colonnesInscriptions = [
  { cle: "parcours", libelle: "Parcours" },
  { cle: "annee_universitaire", libelle: "Année universitaire" },
  { cle: "niveau", libelle: "Niveau" },
  { cle: "statut", libelle: "Statut" },
  {
    cle: "date_inscription",
    libelle: "Date d'inscription",
    rendu: (ligne) => new Date(ligne.date_inscription).toLocaleDateString("fr-FR"),
  },
];

const colonnesNotes = [
  { cle: "matiere", libelle: "Matière" },
  { cle: "evaluation", libelle: "Évaluation" },
  {
    cle: "note_obtenue",
    libelle: "Note",
    rendu: (ligne) => `${ligne.note_obtenue} / ${ligne.note_maximale}`,
  },
  {
    cle: "date_saisie",
    libelle: "Saisie le",
    rendu: (ligne) => new Date(ligne.date_saisie).toLocaleDateString("fr-FR"),
  },
];

const colonnesResultats = [
  { cle: "semestre", libelle: "Semestre" },
  { cle: "moyenne_semestre", libelle: "Moyenne" },
  { cle: "credits_obtenus", libelle: "Crédits obtenus" },
  { cle: "decision", libelle: "Décision" },
];

const colonnesPredictions = [
  { cle: "semestre_cible", libelle: "Semestre cible" },
  { cle: "classe_predite", libelle: "Classe prédite" },
  { cle: "niveau_risque", libelle: "Risque" },
  { cle: "probabilite", libelle: "Probabilité" },
  {
    cle: "date_prediction",
    libelle: "Date",
    rendu: (ligne) => new Date(ligne.date_prediction).toLocaleDateString("fr-FR"),
  },
];

export default function MesInformations({ utilisateur }) {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);

  useEffect(() => {
    let actif = true;
    obtenirDonneesAcademiques()
      .then((resultat) => {
        if (actif) setDonnees(resultat);
      })
      .catch((e) => {
        if (actif) setErreur(e.message || "Impossible de charger vos données.");
      })
      .finally(() => {
        if (actif) setChargement(false);
      });

    return () => {
      actif = false;
    };
  }, []);

  const nom = `${utilisateur.prenom} ${utilisateur.nom}`;

  return (
    <div className="page">
      <PageHeader
        titre="Mes informations académiques"
        description="Consultez vos inscriptions, notes et résultats personnels."
        icone="utilisateurs"
      />

      <section className="panel student-profile">
        <h3>Mon compte</h3>
        <p><strong>{nom}</strong> · {utilisateur.email}</p>
        <p>Matricule : {utilisateur.matricule || "Non renseigné"}</p>
      </section>

      {erreur && <div className="alert alert--erreur" role="alert">{erreur}</div>}

      <section className="student-section">
        <h3>Mes inscriptions</h3>
        <DataTable
          colonnes={colonnesInscriptions}
          donnees={donnees?.inscriptions || []}
          chargement={chargement}
          erreur={erreur}
          idCle="id_inscription"
          messageVide="Aucune inscription enregistrée."
        />
      </section>

      <section className="student-section">
        <h3>Mes notes</h3>
        <DataTable
          colonnes={colonnesNotes}
          donnees={donnees?.notes || []}
          chargement={chargement}
          erreur={erreur}
          idCle="id_note"
          messageVide="Aucune note enregistrée."
        />
      </section>

      <section className="student-section">
        <h3>Mes résultats semestriels</h3>
        <DataTable
          colonnes={colonnesResultats}
          donnees={donnees?.resultats || []}
          chargement={chargement}
          erreur={erreur}
          idCle="id_resultat"
          messageVide="Aucun résultat académique disponible."
        />
      </section>

      <section className="student-section">
        <h3>Mes prédictions</h3>
        <DataTable
          colonnes={colonnesPredictions}
          donnees={donnees?.predictions || []}
          chargement={chargement}
          erreur={erreur}
          idCle="id_prediction"
          messageVide="Aucune prédiction disponible."
        />
      </section>
    </div>
  );
}
