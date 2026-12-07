import { useState } from "react";
import DataTable from "../components/DataTable";
import Icon from "../components/Icon";
import { useListe } from "../hooks/useListe";
import {
  creerPrediction,
  listerEtudiants,
  listerInscriptions,
  listerParcours,
  listerPredictions,
} from "../services/api";

const niveaux = ["L1", "L2", "L3", "M1", "M2"];

function formaterProbabilite(valeur) {
  return new Intl.NumberFormat("fr-FR", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(Number(valeur));
}

function formaterDate(valeur) {
  return valeur ? new Date(valeur).toLocaleString("fr-FR") : "—";
}

export default function Predictions() {
  const inscriptions = useListe(listerInscriptions);
  const etudiants = useListe(listerEtudiants);
  const parcours = useListe(listerParcours);
  const predictions = useListe(listerPredictions);
  const [idParcours, setIdParcours] = useState("");
  const [niveau, setNiveau] = useState("");
  const [inscriptionId, setInscriptionId] = useState("");
  const [semestre, setSemestre] = useState("S1");
  const [dernierePrediction, setDernierePrediction] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const inscriptionsActives = inscriptions.donnees.filter((inscription) =>
    ["EN_COURS", "VALIDEE"].includes(inscription.statut),
  );
  const niveauxDisponibles = niveaux.filter((item) =>
    inscriptionsActives.some(
      (inscription) =>
        String(inscription.id_parcours) === idParcours &&
        inscription.niveau === item,
    ),
  );
  const inscriptionsDisponibles = inscriptionsActives
    .filter(
      (inscription) =>
        String(inscription.id_parcours) === idParcours &&
        inscription.niveau === niveau,
    )
    .map((inscription) => {
      const etudiant = etudiants.donnees.find(
        (item) => item.id_etudiant === inscription.id_etudiant,
      );
      const nom = etudiant
        ? `${etudiant.prenom} ${etudiant.nom}${etudiant.matricule ? ` (${etudiant.matricule})` : ""}`
        : `Étudiant #${inscription.id_etudiant}`;

      return {
        value: inscription.id_inscription,
        label: `${nom} — ${inscription.annee_universitaire}`,
      };
    });

  const erreurChargement =
    inscriptions.erreur || etudiants.erreur || parcours.erreur;

  async function lancerPrediction(event) {
    event.preventDefault();
    setErreur("");
    setDernierePrediction(null);
    setChargement(true);

    try {
      const resultat = await creerPrediction({
        id_inscription: Number(inscriptionId),
        semestre_cible: semestre,
      });
      setDernierePrediction(resultat);
      await predictions.recharger();
    } catch (e) {
      setErreur(e.message || "La prédiction a échoué.");
    } finally {
      setChargement(false);
    }
  }

  const colonnes = [
    {
      cle: "date_prediction",
      libelle: "Date",
      rendu: (ligne) => formaterDate(ligne.date_prediction),
    },
    {
      cle: "id_etudiant",
      libelle: "Étudiant",
      rendu: (ligne) => {
        const etudiant = etudiants.donnees.find(
          (item) => item.id_etudiant === ligne.id_etudiant,
        );
        return etudiant
          ? `${etudiant.prenom} ${etudiant.nom}`
          : `Étudiant #${ligne.id_etudiant}`;
      },
    },
    {
      cle: "id_inscription",
      libelle: "Parcours / niveau",
      rendu: (ligne) => {
        const inscription = inscriptions.donnees.find(
          (item) => item.id_inscription === ligne.id_inscription,
        );
        const nomParcours = parcours.donnees.find(
          (item) => item.id_parcours === inscription?.id_parcours,
        )?.nom_parcours;

        return inscription
          ? `${nomParcours || `Parcours #${inscription.id_parcours}`} — ${inscription.niveau}`
          : `Inscription #${ligne.id_inscription}`;
      },
    },
    { cle: "semestre_cible", libelle: "Semestre" },
    { cle: "classe_predite", libelle: "Classe prédite" },
    { cle: "niveau_risque", libelle: "Risque" },
    {
      cle: "probabilite",
      libelle: "Probabilité d'échec",
      rendu: (ligne) => formaterProbabilite(ligne.probabilite),
    },
    {
      cle: "algorithme",
      libelle: "Modèle",
      rendu: (ligne) => `${ligne.algorithme} (${ligne.version_modele})`,
    },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header__intro">
          <div className="page-header__icon">
            <Icon name="predictions" size={22} />
          </div>
          <div>
            <h2>Prédictions</h2>
            <p>
              Estimez la probabilité de réussite et le risque d'échec d'un
              semestre à partir des résultats antérieurs validés de l'étudiant.
            </p>
          </div>
        </div>
      </header>

      {erreurChargement && (
        <div className="alert alert--erreur" role="alert">
          Impossible de charger les données : {erreurChargement}
        </div>
      )}
      {erreur && <div className="alert alert--erreur" role="alert">{erreur}</div>}

      <section className="panel student-profile">
        <form className="form-grid" onSubmit={lancerPrediction}>
          <label className="form-field">
            <span>Parcours</span>
            <select
              value={idParcours}
              onChange={(event) => {
                setIdParcours(event.target.value);
                setNiveau("");
                setInscriptionId("");
                setDernierePrediction(null);
                setErreur("");
              }}
              disabled={chargement || Boolean(erreurChargement)}
            >
              <option value="">Sélectionner un parcours...</option>
              {parcours.donnees.map((item) => (
                <option key={item.id_parcours} value={item.id_parcours}>
                  {item.nom_parcours}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Niveau</span>
            <select
              value={niveau}
              onChange={(event) => {
                setNiveau(event.target.value);
                setInscriptionId("");
                setDernierePrediction(null);
                setErreur("");
              }}
              disabled={!idParcours || chargement || Boolean(erreurChargement)}
            >
              <option value="">Sélectionner un niveau...</option>
              {niveauxDisponibles.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <label className="form-field form-field--large">
            <span>Étudiant inscrit</span>
            <select
              value={inscriptionId}
              onChange={(event) => {
                setInscriptionId(event.target.value);
                setDernierePrediction(null);
                setErreur("");
              }}
              disabled={!niveau || chargement || Boolean(erreurChargement)}
              required
            >
              <option value="">Sélectionner une inscription...</option>
              {inscriptionsDisponibles.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Semestre à prédire</span>
            <select
              value={semestre}
              onChange={(event) => {
                setSemestre(event.target.value);
                setDernierePrediction(null);
                setErreur("");
              }}
              disabled={chargement}
            >
              <option value="S1">S1</option>
              <option value="S2">S2</option>
            </select>
          </label>

          <div className="form-field">
            <span>&nbsp;</span>
            <button
              className="button button--primary"
              disabled={
                !inscriptionId ||
                chargement ||
                Boolean(erreurChargement) ||
                inscriptions.chargement
              }
            >
              {chargement ? "Prédiction..." : "Lancer la prédiction"}
            </button>
          </div>
        </form>
      </section>

      {dernierePrediction && (
        <section className="panel student-profile" role="status">
          <h3>Résultat de la prédiction</h3>
          <p>
            Classe estimée : <strong>{dernierePrediction.classe_predite}</strong>
          </p>
          <p>
            Risque : <strong>{dernierePrediction.niveau_risque}</strong> — probabilité
            d'échec :{" "}
            <strong>{formaterProbabilite(dernierePrediction.probabilite)}</strong>
          </p>
          <p>
            Cette estimation aide à repérer les situations nécessitant un
            accompagnement. Elle ne constitue pas une décision académique.
          </p>
        </section>
      )}

      <DataTable
        colonnes={colonnes}
        donnees={predictions.donnees}
        chargement={predictions.chargement}
        erreur={predictions.erreur}
        idCle="id_prediction"
        messageVide="Aucune prédiction enregistrée."
      />
    </div>
  );
}
