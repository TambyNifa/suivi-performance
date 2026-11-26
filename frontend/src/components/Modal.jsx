export default function Modal({
  ouvert,
  titre,
  onFermer,
  onSubmit,
  enfants,
  children,
  libelleValider = "Enregistrer",
  desactive = false,
}) {
  if (!ouvert) {
    return null;
  }

  return (
    <div className="modal-overlay" onClick={onFermer}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <header className="modal__header">
          <h3>{titre}</h3>
          <button
            type="button"
            className="icon-button"
            onClick={onFermer}
            aria-label="Fermer"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <form onSubmit={onSubmit}>
          <div className="modal__body">{enfants ?? children}</div>
          <footer className="modal__footer">
            <button
              type="button"
              className="button button--ghost"
              onClick={onFermer}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="button button--primary"
              disabled={desactive}
            >
              {libelleValider}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
