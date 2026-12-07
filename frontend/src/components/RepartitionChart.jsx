const couleurs = ["#063e1c", "#0b5d2a", "#15803d", "#22c55e", "#86efac"];

export default function RepartitionChart({ donnees = [] }) {
  const niveaux = ["L1", "L2", "L3", "M1", "M2"];
  const valeurs = niveaux.map((niveau) => ({
    niveau,
    total: donnees.filter((item) => item.niveau === niveau).length,
  }));
  const total = valeurs.reduce((somme, item) => somme + item.total, 0);

  let curseur = 0;
  const segments = valeurs.map((item, index) => {
    const debut = curseur;
    const part = total === 0 ? 0 : (item.total / total) * 100;
    curseur += part;
    return `${couleurs[index]} ${debut}% ${debut + part}%`;
  });

  const fond = total === 0 ? "#e2e8f0 0% 100%" : segments.join(", ");

  return (
    <section className="panel chart-panel">
      <div className="panel__header">
        <div>
          <h3>Répartition des étudiants</h3>
          <p>Effectifs inscrits par niveau d'étude</p>
        </div>
      </div>

      <div className="donut-layout">
        <div className="donut" style={{ background: `conic-gradient(${fond})` }}>
          <div className="donut__centre">
            <strong>{total}</strong>
            <span>étudiants</span>
          </div>
        </div>

        <ul className="donut-legend">
          {valeurs.map((item, index) => (
            <li key={item.niveau}>
              <i style={{ background: couleurs[index] }} />
              <span>{item.niveau}</span>
              <strong>{item.total}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
