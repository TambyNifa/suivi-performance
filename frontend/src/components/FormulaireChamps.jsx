const TYPES_INPUT = {
  number: "number",
  decimal: "number",
  date: "date",
  email: "email",
  password: "password",
  tel: "tel",
};

function lireValeur(champ, brut) {
  if (brut === "") {
    return "";
  }

  if (champ.type === "select") {
    const option = (champ.options || []).find(
      (element) => String(element.value) === brut,
    );
    return option ? option.value : brut;
  }

  if (champ.type === "number") {
    return Number(brut);
  }

  return brut;
}

export default function FormulaireChamps({ champs, valeurs, onChange, mode }) {
  const champsVisibles = champs.filter((champ) => {
    if (mode === "edition") {
      return !champ.creationSeulement;
    }

    if (mode === "creation") {
      return !champ.modificationSeulement;
    }

    return true;
  });

  return (
    <div className="form-grid">
      {champsVisibles.map((champ) => {
        const valeur = valeurs[champ.nom] ?? "";
        const attributes = {
          value: valeur,
          required: Boolean(champ.obligatoire),
          onChange: (event) => onChange(champ.nom, lireValeur(champ, event.target.value)),
        };

        if (champ.type === "select") {
          return (
            <label className={`form-field ${champ.largeur || ""}`} key={champ.nom}>
              <span>
                {champ.libelle}
                {champ.obligatoire && <em> *</em>}
              </span>
              <select {...attributes}>
                <option value="">Sélectionner...</option>
                {(champ.options || []).map((option) => (
                  <option key={String(option.value)} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          );
        }

        if (champ.type === "textarea") {
          return (
            <label className={`form-field ${champ.largeur || ""}`} key={champ.nom}>
              <span>
                {champ.libelle}
                {champ.obligatoire && <em> *</em>}
              </span>
              <textarea
                rows="3"
                placeholder={champ.placeholder}
                minLength={champ.minLongueur}
                maxLength={champ.maxLongueur}
                {...attributes}
              />
            </label>
          );
        }

        return (
          <label className={`form-field ${champ.largeur || ""}`} key={champ.nom}>
            <span>
              {champ.libelle}
              {champ.obligatoire && <em> *</em>}
            </span>
            <input
              type={TYPES_INPUT[champ.type] || "text"}
              step={champ.step || (champ.type === "decimal" ? "0.01" : undefined)}
              min={champ.min}
              max={typeof champ.max === "function" ? champ.max(valeurs) : champ.max}
              pattern={champ.pattern}
              title={champ.aide}
              placeholder={champ.placeholder}
              minLength={champ.minLongueur}
              maxLength={champ.maxLongueur}
              autoComplete={champ.type === "password" ? "new-password" : undefined}
              {...attributes}
            />
          </label>
        );
      })}
    </div>
  );
}
