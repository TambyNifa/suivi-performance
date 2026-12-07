import { useEffect, useState } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import { obtenirPage } from "./config/navigation";
import Connexion from "./pages/Connexion";
import Dashboard from "./pages/Dashboard";
import Evaluations from "./pages/Evaluations";
import Etudiants from "./pages/Etudiants";
import Inscriptions from "./pages/Inscriptions";
import Matieres from "./pages/Matieres";
import Mentions from "./pages/Mentions";
import Notes from "./pages/Notes";
import Parametres from "./pages/Parametres";
import Parcours from "./pages/Parcours";
import Predictions from "./pages/Predictions";
import Resultats from "./pages/Resultats";
import MesInformations from "./pages/MesInformations";
import Utilisateurs from "./pages/Utilisateurs";
import { connecter, deconnecter, verifierSession } from "./services/api";

const pages = {
  dashboard: Dashboard,
  mentions: Mentions,
  parcours: Parcours,
  inscriptions: Inscriptions,
  matieres: Matieres,
  evaluations: Evaluations,
  etudiants: Etudiants,
  notes: Notes,
  predictions: Predictions,
  resultats: Resultats,
  utilisateurs: Utilisateurs,
  parametres: Parametres,
  "mes-informations": MesInformations,
};

function pageDepuisHash(role) {
  const identifiant = window.location.hash.replace(/^#\/?/, "");
  const page = obtenirPage(identifiant, role);
  return page?.id || (role === "ETUDIANT" ? "mes-informations" : "dashboard");
}

export default function App() {
  const [pageActive, setPageActive] = useState("dashboard");
  const [sidebarOuverte, setSidebarOuverte] = useState(false);
  const [rechercheGlobale, setRechercheGlobale] = useState("");
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargementSession, setChargementSession] = useState(true);
  const [messageSession, setMessageSession] = useState("");
  const [erreurApplication, setErreurApplication] = useState("");

  useEffect(() => {
    verifierSession()
      .then(setUtilisateur)
      .catch(() => setUtilisateur(null))
      .finally(() => setChargementSession(false));
  }, []);

  useEffect(() => {
    const expirerSession = () => {
      setUtilisateur(null);
      setMessageSession("Votre session a expiré. Veuillez vous reconnecter.");
      window.history.replaceState(null, "", "#/connexion");
    };

    window.addEventListener("auth:expired", expirerSession);
    return () => window.removeEventListener("auth:expired", expirerSession);
  }, []);

  useEffect(() => {
    if (chargementSession) return undefined;

    if (!utilisateur) {
      if (window.location.hash !== "#/connexion") {
        window.history.replaceState(null, "", "#/connexion");
      }
      return undefined;
    }

    const gererChangement = () => {
      const page = pageDepuisHash(utilisateur.role);
      if (window.location.hash !== `#/${page}`) {
        window.history.replaceState(null, "", `#/${page}`);
      }
      setPageActive(page);
      setSidebarOuverte(false);
    };

    gererChangement();
    window.addEventListener("hashchange", gererChangement);
    return () => window.removeEventListener("hashchange", gererChangement);
  }, [utilisateur, chargementSession]);

  function selectionnerPage(identifiant) {
    const pageAutorisee = obtenirPage(identifiant, utilisateur?.role);
    if (!pageAutorisee || pageAutorisee.id !== identifiant) return;
    window.location.hash = `/${identifiant}`;
    setPageActive(identifiant);
    setSidebarOuverte(false);
  }

  async function gererConnexion(identifiants) {
    const compte = await connecter(identifiants);
    setMessageSession("");
    setUtilisateur(compte);
    const destination = compte.role === "ETUDIANT" ? "mes-informations" : "dashboard";
    window.history.replaceState(null, "", `#/${destination}`);
    setPageActive(destination);
  }

  async function gererDeconnexion() {
    try {
      await deconnecter();
    } catch (e) {
      setErreurApplication(e.message || "La déconnexion a échoué.");
      return;
    }

    setUtilisateur(null);
    setMessageSession("");
    setErreurApplication("");
    window.history.replaceState(null, "", "#/connexion");
  }

  const pageCourante = utilisateur ? obtenirPage(pageActive, utilisateur.role) : null;

  useEffect(() => {
    if (chargementSession) return;
    if (!utilisateur) {
      document.title = "Connexion | ENI — École Nationale d'Informatique";
      return;
    }
    if (pageCourante?.label) {
      document.title = `${pageCourante.label} | ENI — Suivi académique`;
    }
  }, [chargementSession, utilisateur, pageCourante?.label]);

  if (chargementSession) {
    return <main className="auth-loading" role="status">Vérification de la session...</main>;
  }

  if (!utilisateur) {
    return <Connexion onConnexion={gererConnexion} messageSession={messageSession} />;
  }

  const page = pageCourante;
  const Composant = pages[page.id];

  return (
    <div className="app">
      <a href="#contenu-principal" className="skip-link">
        Aller au contenu principal
      </a>

      <Sidebar
        pageActive={page.id}
        onSelection={selectionnerPage}
        ouverte={sidebarOuverte}
        onFermer={() => setSidebarOuverte(false)}
        role={utilisateur.role}
      />

      <div className="app__main">
        <Navbar
          titre={page.label}
          onMenu={() => setSidebarOuverte(true)}
          recherche={rechercheGlobale}
          onRecherche={setRechercheGlobale}
          utilisateur={utilisateur}
          onDeconnexion={gererDeconnexion}
        />

        <main className="app__content" id="contenu-principal" tabIndex={-1}>
          {erreurApplication && (
            <div className="alert alert--erreur" role="alert">
              {erreurApplication}
            </div>
          )}
          <Composant
            key={page.id}
            utilisateur={utilisateur}
          />
        </main>
      </div>
    </div>
  );
}
