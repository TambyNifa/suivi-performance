import Icon from "./Icon";

export default function StatCard({ icone, libelle, valeur, detail, ton = "blue" }) {
  return (
    <article className={`stat-card stat-card--${ton}`}>
      <div className="stat-card__top">
        <div className="stat-card__icon">
          <Icon name={icone} size={21} />
        </div>
        <span className="stat-card__trend"> + 12 % </span>
      </div>
      <p className="stat-card__label">{libelle}</p>
      <strong className="stat-card__value">{valeur}</strong>
      <p className="stat-card__detail">{detail}</p>
    </article>
  );
}
