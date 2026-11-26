import Icon from "./Icon";

export default function SearchBar({ valeur, onChange, placeholder = "Rechercher..." }) {
  return (
    <label className="search-bar">
      <Icon name="search" size={18} />
      <input
        type="search"
        value={valeur}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
