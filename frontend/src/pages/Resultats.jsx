import { useState } from "react";
import DataTable from "../components/DataTable";
import Icon from "../components/Icon";
import { useListe } from "../hooks/useListe";
import {
  calculerResultatSemestriel,
  listerEtudiants,
  listerInscriptions,
  listerParcours,
} from "../services/api";

const niveaux = ["L1", "L2", "L3", "M1", "M2"];

const colonnesMatieres = [
  { cle: "code_matiere", libelle: "Code" },
  { cle: "nom_matiere", libelle: "Matière" },
  { cle: "coefficient", libelle: "Coefficient" },
  {
    cle: "somme_ponderations",
    libelle: "Pondérations définies",
    rendu: (ligne) => `${ligne.somme_ponderations} %`,
  },
  {
    cle: "evaluations_notees",
    libelle: "Évaluations notées",
    rendu: (ligne) => `${ligne.evaluations_notees} / ${ligne.evaluations_totales}`,
  },
  {
    cle: "moyenne",
    libelle: "Moyenne / 20",
    rendu: (ligne) =>
      ligne.moyenne === null
        ? "—"
        : `${formaterMoyenne(ligne.moyenne)}${ligne.definitive ? "" : " (prov.)"}`,
  },
];

function formaterMoyenne(valeur) {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(valeur));
}

export default function Resultats() {
  const inscriptions = useListe(listerInscriptions);
  const etudiants = useListe(listerEtudiants);
  const parcours = useListe(listerParcours);
  const [idParcours, setIdParcours] = useState("");
  const [niveau, setNiveau] = useState("");
  const [inscriptionId, setInscriptionId] = useState("");
  const [semestre, setSemestre] = useState("S1");
  const [calcul, setCalcul] = useState(null);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  const niveauxDisponibles = niveaux.filter((item) =>
    inscriptions.donnees.some(
      (inscription) =>
        String(inscription.id_parcours) === idParcours &&
        inscription.niveau === item,
    ),
  );

  const optionsInscription = inscriptions.donnees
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
      const nomParcours =
        parcours.donnees.find((item) => item.id_parcours === inscription.id_parcours)
          ?.nom_parcours || `Parcours #${inscription.id_parcours}`;

      return {
        value: inscription.id_inscription,
        label: `${nom} — ${nomParcours} — ${inscription.niveau} — ${inscription.annee_universitaire}`,
      };
    });

  async function lancerCalcul(event) {
    event.preventDefault();
    setErreur("");
    setCalcul(null);
    setChargement(true);

    try {
      const resultat = await calculerResultatSemestriel(inscriptionId, semestre);
      setCalcul(resultat);
    } catch (e) {
      setErreur(e.message || "Le calcul du résultat a échoué.");
    } finally {
      setChargement(false);
    }
  }

  const erreurChargement =
    inscriptions.erreur || etudiants.erreur || parcours.erreur;

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header__intro">
          <div className="page-header__icon">
            <Icon name="evaluations" size={22} />
          </div>
          <div>
            <h2>Calcul des résultats</h2>
            <p>Prévisualisez les moyennes sans enregistrer de décision ni de crédits.</p>
          </div>
        </div>
      </header>

      {erreurChargement && (
        <div className="alert alert--erreur" role="alert">{erreurChargement}</div>
      )}
      {erreur && <div className="alert alert--erreur" role="alert">{erreur}</div>}

      <section className="panel student-profile">
        <form className="form-grid" onSubmit={lancerCalcul}>
          <label className="form-field">
            <span>Parcours</span>
            <select
              value={idParcours}
              onChange={(event) => {
                setIdParcours(event.target.value);
                setNiveau("");
                setInscriptionId("");
                setCalcul(null);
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
                setCalcul(null);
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
            <span>Inscription</span>
            <select
              value={inscriptionId}
              onChange={(event) => {
                setInscriptionId(event.target.value);
                setCalcul(null);
                setErreur("");
              }}
              disabled={!niveau || chargement || Boolean(erreurChargement)}
              required
            >
              <option value="">Sélectionner une inscription...</option>
              {optionsInscription.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Semestre</span>
            <select
              value={semestre}
              onChange={(event) => setSemestre(event.target.value)}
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
              disabled={!inscriptionId || chargement || Boolean(erreurChargement)}
            >
              {chargement ? "Calcul..." : "Calculer l'aperçu"}
            </button>
          </div>
        </form>
      </section>

      {calcul && (
        <>
          <section className="panel student-profile">
            <h3>
              {calcul.statut === "DEFINITIF"
                ? "Calcul complet — moyenne définitive"
                : "Calcul provisoire"}
            </h3>
            <p>
              Moyenne semestrielle :{" "}
              <strong>
                {calcul.moyenne_semestre === null
                  ? "indisponible"
                  : `${formaterMoyenne(calcul.moyenne_semestre)} / 20`}
              </strong>
            </p>
            <p>
              Ce calcul ne produit aucune décision d’admission et n’attribue aucun crédit.
            </p>
            {calcul.motifs.length > 0 && (
              <ul>
                {calcul.motifs.map((motif) => <li key={motif}>{motif}</li>)}
              </ul>
            )}
          </section>

          <DataTable
            colonnes={colonnesMatieres}
            donnees={calcul.matieres}
            chargement={false}
            erreur={null}
            idCle="id_matiere"
            messageVide="Aucune matière n'est associée à ce semestre."
          />
        </>
      )}
    </div>
  );
}
