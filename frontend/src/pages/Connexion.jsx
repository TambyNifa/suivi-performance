import { useState } from "react";

export default function Connexion({ onConnexion, messageSession }) {
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  async function soumettre(event) {
    event.preventDefault();
    setErreur("");
    setChargement(true);

    try {
      await onConnexion({ email, mot_de_passe: motDePasse });
    } catch (e) {
      setErreur(e.message || "La connexion a échoué.");
    } finally {
      setChargement(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-card__brand">
          <span className="auth-card__mark">CI</span>
          <div>
            <strong>Campus Insight</strong>
            <span>Suivi académique</span>
          </div>
        </div>

        <h1>Connexion</h1>
        <p className="auth-card__intro">Connectez-vous avec votre compte utilisateur.</p>

        {messageSession && (
          <div className="alert alert--erreur" role="alert">{messageSession}</div>
        )}
        {erreur && (
          <div className="alert alert--erreur" role="alert">{erreur}</div>
        )}

        <form className="auth-form" onSubmit={soumettre}>
          <label className="form-field">
            <span>Adresse email</span>
            <input
              type="email"
              name="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label className="form-field">
            <span>Mot de passe</span>
            <input
              type="password"
              name="mot_de_passe"
              autoComplete="current-password"
              value={motDePasse}
              onChange={(event) => setMotDePasse(event.target.value)}
              required
            />
          </label>

          <button className="button button--primary auth-form__submit" disabled={chargement}>
            {chargement ? "Connexion..." : "Se connecter"}
          </button>
        </form>
      </section>
    </main>
  );
}
