import Icon from "./Icon";

export default function Navbar({ titre, onMenu, recherche, onRecherche, utilisateur, onDeconnexion }) {
  const nom = `${utilisateur?.prenom || ""} ${utilisateur?.nom || ""}`.trim();
  const initiales = `${utilisateur?.prenom?.[0] || ""}${utilisateur?.nom?.[0] || ""}` || "U";

  return (
    <header className="navbar">
      <div className="navbar__left">
        <button type="button" className="navbar__menu" onClick={onMenu} aria-label="Ouvrir le menu">
          <Icon name="menu" size={22} />
        </button>
        <div>
          <p className="navbar__eyebrow">
            {utilisateur?.role === "ETUDIANT" ? "ENI · Espace étudiant" : "ENI · Espace de gestion"}
          </p>
          <h1 className="navbar__title">{titre}</h1>
        </div>
      </div>

      <div className="navbar__right">
        {utilisateur?.role !== "ETUDIANT" && (
          <label className="navbar__search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={recherche}
              onChange={(event) => onRecherche(event.target.value)}
              placeholder="Rechercher..."
              aria-label="Recherche globale"
            />
            <kbd>Ctrl K</kbd>
          </label>
        )}

        <button type="button" className="navbar__icon-button" aria-label="Notifications">
          <Icon name="bell" size={20} />
          <span className="navbar__badge" aria-hidden="true" />
        </button>

        <div className="navbar__profile">
          <div className="navbar__avatar" aria-hidden="true">{initiales.toUpperCase()}</div>
          <div className="navbar__profile-text">
            <strong>{nom || utilisateur?.email}</strong>
            <span>{utilisateur?.role}</span>
          </div>
        </div>
        <button className="button button--ghost" type="button" onClick={onDeconnexion}>
          Déconnexion
        </button>
      </div>
    </header>
  );
}
