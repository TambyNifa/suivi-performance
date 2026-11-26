import { useEffect, useState } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import { obtenirPage } from "./config/navigation";
import Dashboard from "./pages/Dashboard";
import Evaluations from "./pages/Evaluations";
import Inscriptions from "./pages/Inscriptions";
import Matieres from "./pages/Matieres";
import Mentions from "./pages/Mentions";
import Notes from "./pages/Notes";
import Parametres from "./pages/Parametres";
import Parcours from "./pages/Parcours";
import Predictions from "./pages/Predictions";
import Utilisateurs from "./pages/Utilisateurs";

const pages = {
  dashboard: Dashboard,
  mentions: Mentions,
  parcours: Parcours,
  inscriptions: Inscriptions,
  matieres: Matieres,
  evaluations: Evaluations,
  notes: Notes,
  predictions: Predictions,
  utilisateurs: Utilisateurs,
  parametres: Parametres,
};

function pageDepuisHash() {
  const identifiant = window.location.hash.replace(/^#\/?/, "");
  return pages[identifiant] ? identifiant : "dashboard";
}

export default function App() {
  const [pageActive, setPageActive] = useState(pageDepuisHash);
  const [sidebarOuverte, setSidebarOuverte] = useState(false);
  const [rechercheGlobale, setRechercheGlobale] = useState("");

  useEffect(() => {
    const gererChangement = () => {
      setPageActive(pageDepuisHash());
      setSidebarOuverte(false);
    };

    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/dashboard");
    }

    window.addEventListener("hashchange", gererChangement);
    return () => window.removeEventListener("hashchange", gererChangement);
  }, []);

  function selectionnerPage(identifiant) {
    window.location.hash = `/${identifiant}`;
    setPageActive(identifiant);
    setSidebarOuverte(false);
  }

  const page = obtenirPage(pageActive);
  const Composant = pages[page.id];

  return (
    <div className="app">
      <Sidebar
        pageActive={page.id}
        onSelection={selectionnerPage}
        ouverte={sidebarOuverte}
        onFermer={() => setSidebarOuverte(false)}
      />

      <div className="app__main">
        <Navbar
          titre={page.label}
          onMenu={() => setSidebarOuverte(true)}
          recherche={rechercheGlobale}
          onRecherche={setRechercheGlobale}
        />

        <main className="app__content">
          <Composant key={page.id} />
        </main>
      </div>
    </div>
  );
}
