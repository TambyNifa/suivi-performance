import { useEffect, useMemo, useState } from "react";
import ActivityList from "../components/ActivityList";
import PerformanceChart from "../components/PerformanceChart";
import RepartitionChart from "../components/RepartitionChart";
import StatCard from "../components/StatCard";
import { useListe } from "../hooks/useListe";
import {
  listerInscriptions,
  listerMatieres,
  listerMentions,
  listerNotes,
  listerParcours,
  verifierBackend,
  verifierBaseDeDonnees,
} from "../services/api";

export default function Dashboard() {
  const mentions = useListe(listerMentions);
  const parcours = useListe(listerParcours);
  const inscriptions = useListe(listerInscriptions);
  const matieres = useListe(listerMatieres);
  const notes = useListe(listerNotes);
  const [apiEnLigne, setApiEnLigne] = useState(null);
  const [baseEnLigne, setBaseEnLigne] = useState(null);

  useEffect(() => {
    let actif = true;

    verifierBackend()
      .then(() => actif && setApiEnLigne(true))
      .catch(() => actif && setApiEnLigne(false));

    verifierBaseDeDonnees()
      .then(() => actif && setBaseEnLigne(true))
      .catch(() => actif && setBaseEnLigne(false));

    return () => {
      actif = false;
    };
  }, []);

  const nombreEtudiants = useMemo(
    () => new Set(inscriptions.donnees.map((item) => item.id_etudiant)).size,
    [inscriptions.donnees],
  );

  const activites = useMemo(() => {
    const evenements = [
      ...inscriptions.donnees.slice(-3).map((item) => ({
        icone: "inscriptions",
        titre: "Nouvelle inscription",
        detail: `Étudiant n°${item.id_etudiant} • parcours n°${item.id_parcours}`,
        date: item.date_inscription,
        tri: item.date_inscription,
        ton: "blue",
      })),
      ...notes.donnees.slice(-3).map((item) => ({
        icone: "notes",
        titre: "Note enregistrée",
        detail: `${item.note_obtenue} / 20 • évaluation n°${item.id_evaluation}`,
        date: item.date_saisie
          ? new Date(item.date_saisie).toLocaleDateString("fr-FR")
          : "—",
        tri: item.date_saisie ? item.date_saisie.slice(0, 10) : "",
        ton: "green",
      })),
      ...mentions.donnees.slice(-2).map((item) => ({
        icone: "mentions",
        titre: "Mention créée",
        detail: item.nom_mention,
        date: "Récent",
        tri: "",
        ton: "amber",
      })),
    ];

    return evenements
      .sort((a, b) => String(b.tri).localeCompare(String(a.tri)))
      .slice(0, 5);
  }, [inscriptions.donnees, notes.donnees, mentions.donnees]);

  return (
    <div className="page dashboard">
      <div className="dashboard-hero">
        <div>
          <p className="dashboard-hero__eyebrow">
            École Nationale d&apos;Informatique · Année universitaire 2026 - 2027
          </p>
          <h2>Vue d&apos;ensemble de la scolarité ENI</h2>
          <p>
            Suivez les effectifs, les parcours et les performances académiques
            de l&apos;Université de Fianarantsoa en temps réel.
          </p>
        </div>
        <div className="dashboard-hero__badge">
          <img
            src="/eni-logo.jpg"
            alt="Logo ENI"
            className="dashboard-hero__logo"
          />
          <div>
            <strong>ENI Fianarantsoa</strong>
            <span>Vert &amp; Blanc · 40 ans d&apos;excellence</span>
          </div>
        </div>
      </div>

      <div className="status-strip">
        <span className={`status-dot ${apiEnLigne === false ? "status-dot--off" : ""}`} />
        API {apiEnLigne === null ? "..." : apiEnLigne ? "en ligne" : "hors ligne"}
        <span className="status-separator" />
        <span className={`status-dot ${baseEnLigne === false ? "status-dot--off" : ""}`} />
        PostgreSQL {baseEnLigne === null ? "..." : baseEnLigne ? "connectée" : "indisponible"}
      </div>

      <div className="stats-grid">
        <StatCard
          icone="utilisateurs"
          libelle="Étudiants inscrits"
          valeur={nombreEtudiants}
          detail="Effectif unique suivi"
          badge="Actif"
          ton="green"
        />
        <StatCard
          icone="mentions"
          libelle="Mentions"
          valeur={mentions.donnees.length}
          detail="Mentions actives"
          badge="ENI"
          ton="forest"
        />
        <StatCard
          icone="parcours"
          libelle="Parcours"
          valeur={parcours.donnees.length}
          detail="Filières proposées"
          badge="L1 – M2"
          ton="emerald"
        />
        <StatCard
          icone="matieres"
          libelle="Matières"
          valeur={matieres.donnees.length}
          detail="Éléments constitutifs"
          badge="Maquette"
          ton="mint"
        />
      </div>

      <div className="charts-grid">
        <PerformanceChart />
        <RepartitionChart donnees={inscriptions.donnees} />
      </div>

      <ActivityList activites={activites} />
    </div>
  );
}
