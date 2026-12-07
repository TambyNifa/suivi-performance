import Icon from "./Icon";
import { groupes, navigation } from "../config/navigation";

export default function Sidebar({ pageActive, onSelection, ouverte, onFermer, role }) {
  const navigationAccessible = navigation.filter((item) => item.roles.includes(role));
  const groupesAccessibles = groupes.filter((groupe) =>
    navigationAccessible.some((item) => item.groupe === groupe),
  );

  return (
    <>
      {ouverte && <div className="sidebar-overlay" onClick={onFermer} aria-hidden="true" />}

      <aside className={`sidebar ${ouverte ? "sidebar--ouverte" : ""}`} aria-label="Menu latéral ENI">
        <div className="sidebar__brand">
          <div className="sidebar__logo sidebar__logo--eni">
            <img src="/eni-logo.jpg" alt="Logo ENI" className="sidebar__logo-img" />
          </div>
          <div className="sidebar__brand-text">
            <strong>ENI Fianarantsoa</strong>
            <span>Suivi des performances</span>
          </div>
          <button
            type="button"
            className="sidebar__close"
            onClick={onFermer}
            aria-label="Fermer le menu"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Navigation principale">
          {groupesAccessibles.map((groupe) => (
            <div className="sidebar__group" key={groupe}>
              <p className="sidebar__group-title">{groupe}</p>

              {navigationAccessible
                .filter((item) => item.groupe === groupe)
                .map((item) => {
                  const actif = pageActive === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      className={`sidebar__item ${actif ? "sidebar__item--actif" : ""}`}
                      onClick={() => onSelection(item.id)}
                      aria-current={actif ? "page" : undefined}
                    >
                      <Icon name={item.icon} size={19} />
                      <span>{item.label}</span>
                      {actif && <span className="sidebar__indicator" aria-hidden="true" />}
                    </button>
                  );
                })}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__footer-icon">
            <Icon name="database" size={18} />
          </div>
          <div>
            <strong>Université de Fianarantsoa</strong>
            <span>Année 2026 - 2027</span>
          </div>
        </div>
      </aside>
    </>
  );
}
