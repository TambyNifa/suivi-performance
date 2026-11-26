import Icon from "./Icon";

export default function ActivityList({ activites = [] }) {
  return (
    <section className="panel activity-panel">
      <div className="panel__header">
        <div>
          <h3>Dernières activités</h3>
          <p>Mouvements récents dans l'application</p>
        </div>
        <button className="link-button">Tout voir</button>
      </div>

      <ul className="activity-list">
        {activites.length === 0 && (
          <li className="activity-list__vide">Aucune activité récente.</li>
        )}

        {activites.map((activite, index) => (
          <li key={index}>
            <div className={`activity-list__icon activity-list__icon--${activite.ton || "blue"}`}>
              <Icon name={activite.icone || "activity"} size={17} />
            </div>
            <div className="activity-list__contenu">
              <strong>{activite.titre}</strong>
              <span>{activite.detail}</span>
            </div>
            <time>{activite.date}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}
