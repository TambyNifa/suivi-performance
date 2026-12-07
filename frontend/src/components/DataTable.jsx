import Icon from "./Icon";

export default function DataTable({
  colonnes,
  donnees,
  chargement,
  erreur,
  idCle = "id",
  surEditer,
  surSupprimer,
  messageVide = "Aucun enregistrement disponible.",
}) {
  const avecActions = Boolean(surEditer || surSupprimer);
  const nombreColonnes = colonnes.length + (avecActions ? 1 : 0);

  return (
    <section className="table-card">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {colonnes.map((colonne) => (
                <th scope="col" key={colonne.cle}>{colonne.libelle}</th>
              ))}
              {avecActions && <th scope="col" className="table-cell--actions">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {chargement && (
              <tr>
                <td colSpan={nombreColonnes}>
                  <div className="table-state">Chargement des données...</div>
                </td>
              </tr>
            )}

            {!chargement && erreur && (
              <tr>
                <td colSpan={nombreColonnes}>
                  <div className="table-state table-state--erreur">{erreur}</div>
                </td>
              </tr>
            )}

            {!chargement && !erreur && donnees.length === 0 && (
              <tr>
                <td colSpan={nombreColonnes}>
                  <div className="table-state">{messageVide}</div>
                </td>
              </tr>
            )}

            {!chargement &&
              !erreur &&
              donnees.map((ligne) => (
                <tr key={ligne[idCle]}>
                  {colonnes.map((colonne) => (
                    <td key={colonne.cle}>
                      {colonne.rendu
                        ? colonne.rendu(ligne)
                        : String(ligne[colonne.cle] ?? "—")}
                    </td>
                  ))}
                  {avecActions && (
                    <td className="table-cell--actions">
                      <div className="table-cell__actions">
                        {surEditer && (
                          <button
                            className="icon-button icon-button--edit"
                            onClick={() => surEditer(ligne)}
                            aria-label="Modifier"
                            title="Modifier"
                          >
                            <Icon name="edit" size={16} />
                          </button>
                        )}
                        {surSupprimer && (
                          <button
                            className="icon-button icon-button--delete"
                            onClick={() => surSupprimer(ligne)}
                            aria-label="Supprimer"
                            title="Supprimer"
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span>{donnees.length} enregistrement(s)</span>
        <span>Page 1 sur 1</span>
      </div>
    </section>
  );
}
