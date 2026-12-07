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
      <div className="auth-shell">
        <section className="auth-showcase" aria-label="Présentation de l'ENI">
          <div className="auth-showcase__overlay" />
          <img
            src="/eni-campus.jpg"
            alt="Bâtiment de l'École Nationale d'Informatique à Fianarantsoa"
            className="auth-showcase__photo"
          />
          <div className="auth-showcase__content">
            <span className="auth-showcase__pill">Université de Fianarantsoa</span>
            <h2>École Nationale d&apos;Informatique</h2>
            <p>
              Plateforme de suivi des parcours, des évaluations et des performances
              académiques des étudiants.
            </p>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="auth-heading">
          <div className="auth-card__brand">
            <img
              src="/eni-logo.jpg"
              alt="Logo officiel de l'ENI"
              className="auth-card__logo"
            />
            <div>
              <strong>ENI Fianarantsoa</strong>
              <span>Suivi des performances académiques</span>
            </div>
          </div>

          <h1 id="auth-heading">Connexion</h1>
          <p className="auth-card__intro">
            Connectez-vous avec votre compte institutionnel.
          </p>

          {messageSession && (
            <div className="alert alert--erreur" role="alert">{messageSession}</div>
          )}
          {erreur && (
            <div className="alert alert--erreur" role="alert">{erreur}</div>
          )}

          <form className="auth-form" onSubmit={soumettre}>
            <div className="form-field">
              <label htmlFor="connexion-email">Adresse email</label>
              <input
                id="connexion-email"
                type="email"
                name="email"
                autoComplete="username"
                placeholder="prenom.nom@eni.mg"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="connexion-mdp">Mot de passe</label>
              <input
                id="connexion-mdp"
                type="password"
                name="mot_de_passe"
                autoComplete="current-password"
                value={motDePasse}
                onChange={(event) => setMotDePasse(event.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="button button--primary auth-form__submit"
              disabled={chargement}
            >
              {chargement ? "Connexion en cours..." : "Se connecter"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
