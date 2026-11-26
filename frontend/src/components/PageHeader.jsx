import Icon from "./Icon";
import SearchBar from "./SearchBar";

export default function PageHeader({
  titre,
  description,
  icone,
  recherche,
  onRecherche,
  onAjouter,
  libelleAjouter = "Ajouter",
}) {
  return (
    <div className="page-header">
      <div className="page-header__intro">
        <div className="page-header__icon">
          <Icon name={icone} size={22} />
        </div>
        <div>
          <h2>{titre}</h2>
          <p>{description}</p>
        </div>
      </div>

      <div className="page-header__actions">
        <SearchBar valeur={recherche} onChange={onRecherche} placeholder="Rechercher un enregistrement..." />
        <button className="button button--primary" onClick={onAjouter}>
          <Icon name="plus" size={18} />
          <span>{libelleAjouter}</span>
        </button>
      </div>
    </div>
  );
}
