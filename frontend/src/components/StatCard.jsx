import Icon from "./Icon";

export default function StatCard({ icone, libelle, valeur, detail, badge = "ENI", ton = "green" }) {
  return (
    <article className={`stat-card stat-card--${ton}`}>
      <div className="stat-card__top">
        <div className="stat-card__icon">
          <Icon name={icone} size={21} />
        </div>
        {badge && <span className="stat-card__trend">{badge}</span>}
      </div>
      <p className="stat-card__label">{libelle}</p>
      <strong className="stat-card__value">{valeur}</strong>
      <p className="stat-card__detail">{detail}</p>
    </article>
  );
}
