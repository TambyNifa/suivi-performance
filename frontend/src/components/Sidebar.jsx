import Icon from "./Icon";
import { groupes, navigation } from "../config/navigation";

export default function Sidebar({ pageActive, onSelection, ouverte, onFermer }) {
  return (
    <>
      {ouverte && <div className="sidebar-overlay" onClick={onFermer} />}

      <aside className={`sidebar ${ouverte ? "sidebar--ouverte" : ""}`}>
        <div className="sidebar__brand">
          <div className="sidebar__logo">
            <Icon name="shield" size={22} />
          </div>
          <div>
            <strong> Campus Insight </strong>
            <span> Suivi académique </span>
          </div>
          <button className="sidebar__close" onClick={onFermer} aria-label="Fermer le menu">
            <Icon name="close" size={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {groupes.map((groupe) => (
            <div className="sidebar__group" key={groupe}>
              <p className="sidebar__group-title">{groupe}</p>

              {navigation
                .filter((item) => item.groupe === groupe)
                .map((item) => (
                  <button
                    key={item.id}
                    className={`sidebar__item ${pageActive === item.id ? "sidebar__item--actif" : ""}`}
                    onClick={() => onSelection(item.id)}
                  >
                    <Icon name={item.icon} size={19} />
                    <span>{item.label}</span>
                    {pageActive === item.id && <span className="sidebar__indicator" />}
                  </button>
                ))}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__footer-icon">
            <Icon name="database" size={18} />
          </div>
          <div>
            <strong> Année universitaire </strong>
            <span> 2026 - 2027 </span>
          </div>
        </div>
      </aside>
    </>
  );
}
