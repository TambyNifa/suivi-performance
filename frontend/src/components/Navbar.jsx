import Icon from "./Icon";

export default function Navbar({ titre, onMenu, recherche, onRecherche }) {
  return (
    <header className="navbar">
      <div className="navbar__left">
        <button className="navbar__menu" onClick={onMenu} aria-label="Ouvrir le menu">
          <Icon name="menu" size={22} />
        </button>
        <div>
          <p className="navbar__eyebrow"> Espace administration </p>
          <h1 className="navbar__title">{titre}</h1>
        </div>
      </div>

      <div className="navbar__right">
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

        <button className="navbar__icon-button" aria-label="Notifications">
          <Icon name="bell" size={20} />
          <span className="navbar__badge" />
        </button>

        <div className="navbar__profile">
          <div className="navbar__avatar"> SC </div>
          <div className="navbar__profile-text">
            <strong> Service scolarité </strong>
            <span> Administrateur </span>
          </div>
          <Icon name="chevron" size={16} className="navbar__chevron" />
        </div>
      </div>
    </header>
  );
}
