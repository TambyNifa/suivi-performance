const moyennes = [11.2, 12.8, 12.1, 14.6, 13.9, 15.4, 15.1, 16.3];
const objectifs = [12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5];
const mois = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"];

function points(valeurs) {
  return valeurs
    .map((valeur, index) => {
      const x = 46 + index * (548 / (valeurs.length - 1));
      const y = 190 - (valeur / 20) * 150;
      return `${x},${y}`;
    })
    .join(" ");
}

function aire(valeurs) {
  const coordonnees = points(valeurs).split(" ");
  const premier = coordonnees[0].split(",")[0];
  const dernier = coordonnees[coordonnees.length - 1].split(",")[0];
  return `M ${premier},190 L ${points(valeurs).replaceAll(" ", " L ")} L ${dernier},190 Z`;
}

export default function PerformanceChart() {
  return (
    <section className="panel chart-panel">
      <div className="panel__header">
        <div>
          <h3>Performances académiques</h3>
          <p>Évolution de la moyenne générale par semestre</p>
        </div>
        <span className="panel__tag"> 2026 - 2027 </span>
      </div>

      <div className="chart">
        <svg viewBox="0 0 620 220" role="img" aria-label="Graphique des performances académiques">
          <defs>
            <linearGradient id="remplissagePerformance" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 5, 10, 15, 20].map((valeur) => {
            const y = 190 - (valeur / 20) * 150;
            return (
              <g key={valeur}>
                <line x1="46" y1={y} x2="594" y2={y} className="chart__grid" />
                <text x="12" y={y + 4} className="chart__label">{valeur}</text>
              </g>
            );
          })}

          <path d={aire(moyennes)} fill="url(#remplissagePerformance)" />
          <polyline points={points(objectifs)} className="chart__line chart__line--objectif" />
          <polyline points={points(moyennes)} className="chart__line chart__line--principal" />

          {moyennes.map((valeur, index) => {
            const x = 46 + index * (548 / (moyennes.length - 1));
            const y = 190 - (valeur / 20) * 150;
            return <circle key={index} cx={x} cy={y} r="3.5" className="chart__point" />;
          })}

          {mois.map((moisItem, index) => (
            <text key={moisItem} x={46 + index * (548 / (mois.length - 1))} y="212" className="chart__label chart__label--x">
              {moisItem}
            </text>
          ))}
        </svg>
      </div>

      <div className="chart__legend">
        <span><i className="legende legende--principal" /> Moyenne générale</span>
        <span><i className="legende legende--objectif" /> Objectif</span>
      </div>
    </section>
  );
}
