const API_URL = "http://localhost:8000/api/v1";

async function fetchApi(url, options = {}) {
    const response = await globalThis.fetch(url, {
        ...options,
        credentials: "include",
    });

    if (
        response.status === 401 &&
        !url.endsWith("/auth/login") &&
        !url.endsWith("/auth/me")
    ) {
        window.dispatchEvent(new Event("auth:expired"));
    }

    return response;
}

const TRADUCTIONS_ERREURS = {
    "Field required": "Champ obligatoire",
    "Input should be a valid integer": "Doit être un nombre entier",
    "Input should be a valid decimal": "Doit être un nombre décimal",
    "Input should be a valid boolean": "Doit être vrai ou faux",
    "Input should be a valid date or datetime, invalid date": "Date invalide",
    "Input should be a valid email address": "Adresse email invalide",
    "String should have at least 2 characters": "Doit contenir au moins 2 caractères",
    "String should have at most 150 characters": "Ne doit pas dépasser 150 caractères",
    "String should have at most 100 characters": "Ne doit pas dépasser 100 caractères",
    "String should have at most 50 characters": "Ne doit pas dépasser 50 caractères",
    "String should have at most 30 characters": "Ne doit pas dépasser 30 caractères",
    "String should have at most 20 characters": "Ne doit pas dépasser 20 caractères",
    "String should match pattern": "Format invalide",
    "Input should be greater than 0": "Doit être supérieur à 0",
    "Input should be greater than or equal to 0": "Doit être supérieur ou égal à 0",
    "Input should be less than or equal to 100": "Ne doit pas dépasser 100",
};

function formaterDetail(detail) {
    if (typeof detail === "string") {
        return [detail];
    }

    if (Array.isArray(detail)) {
        return detail.map((erreur) => {
            const champ = Array.isArray(erreur?.loc)
                ? erreur.loc
                    .filter((part) => !["body", "query", "path"].includes(part))
                    .join(".")
                : "";
            const message = TRADUCTIONS_ERREURS[erreur?.msg] || erreur?.msg || "Valeur invalide";

            return champ ? `${champ} : ${message}` : message;
        });
    }

    if (detail && typeof detail === "object") {
        return [detail.message || JSON.stringify(detail)];
    }

    return [];
}

async function traiterReponse(response) {
    if (!response.ok) {
        let messages = [];

        try {
            const donnees = await response.json();
            messages = formaterDetail(donnees.detail ?? donnees.message);
        } catch {
            messages = [`Erreur ${response.status} : ${response.statusText}`];
        }

        if (messages.length === 0) {
            messages = ["Erreur de communication avec le backend"];
        }

        const erreur = new Error(messages[0]);
        erreur.details = messages;
        throw erreur;
    }

    if (response.status === 204) {
        return null;
    }

    return await response.json();
}

export async function verifierBackend() {
    const response = await fetchApi(`${API_URL}/health`);
    return traiterReponse(response);
}

export async function verifierBaseDeDonnees() {
    const response = await fetchApi(`${API_URL}/db-check`);
    return traiterReponse(response);
}

export async function verifierSession() {
    const response = await fetchApi(`${API_URL}/auth/me`);
    return traiterReponse(response);
}

export async function listerEtudiants() {
    const response = await fetchApi(`${API_URL}/etudiants/`);
    return traiterReponse(response);
}

export async function creerEtudiant(donnees) {
    const response = await fetchApi(`${API_URL}/etudiants/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });
    return traiterReponse(response);
}

export async function modifierEtudiant(etudiantId, donnees) {
    const response = await fetchApi(`${API_URL}/etudiants/${etudiantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });
    return traiterReponse(response);
}

export async function supprimerEtudiant(etudiantId) {
    const response = await fetchApi(`${API_URL}/etudiants/${etudiantId}`, {
        method: "DELETE",
    });
    return traiterReponse(response);
}

export async function connecter(donnees) {
    const response = await fetchApi(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function deconnecter() {
    const response = await fetchApi(`${API_URL}/auth/logout`, {
        method: "POST",
    });

    return traiterReponse(response);
}

export async function obtenirDonneesAcademiques() {
    const response = await fetchApi(`${API_URL}/auth/me/academic`);
    return traiterReponse(response);
}

export async function listerMentions() {
    const response = await fetchApi(`${API_URL}/mentions/`);
    return traiterReponse(response);
}

export async function obtenirMention(mentionId) {
    const response = await fetchApi(`${API_URL}/mentions/${mentionId}`);
    return traiterReponse(response);
}

export async function creerMention(donnees) {
    const response = await fetchApi(`${API_URL}/mentions/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierMention(mentionId, donnees) {
    const response = await fetchApi(`${API_URL}/mentions/${mentionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerMention(mentionId) {
    const response = await fetchApi(`${API_URL}/mentions/${mentionId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listerParcours() {
    const response = await fetchApi(`${API_URL}/parcours/`);
    return traiterReponse(response);
}

export async function obtenirParcours(parcoursId) {
    const response = await fetchApi(`${API_URL}/parcours/${parcoursId}`);
    return traiterReponse(response);
}

export async function creerParcours(donnees) {
    const response = await fetchApi(`${API_URL}/parcours/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierParcours(parcoursId, donnees) {
    const response = await fetchApi(`${API_URL}/parcours/${parcoursId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerParcours(parcoursId) {
    const response = await fetchApi(`${API_URL}/parcours/${parcoursId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listerInscriptions() {
    const response = await fetchApi(`${API_URL}/inscriptions/`);
    return traiterReponse(response);
}

export async function obtenirInscription(inscriptionId) {
    const response = await fetchApi(`${API_URL}/inscriptions/${inscriptionId}`);
    return traiterReponse(response);
}

export async function creerInscription(donnees) {
    const response = await fetchApi(`${API_URL}/inscriptions/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierInscription(inscriptionId, donnees) {
    const response = await fetchApi(`${API_URL}/inscriptions/${inscriptionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerInscription(inscriptionId) {
    const response = await fetchApi(`${API_URL}/inscriptions/${inscriptionId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listerMatieres() {
    const response = await fetchApi(`${API_URL}/matieres/`);
    return traiterReponse(response);
}

export async function obtenirMatiere(matiereId) {
    const response = await fetchApi(`${API_URL}/matieres/${matiereId}`);
    return traiterReponse(response);
}

export async function creerMatiere(donnees) {
    const response = await fetchApi(`${API_URL}/matieres/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierMatiere(matiereId, donnees) {
    const response = await fetchApi(`${API_URL}/matieres/${matiereId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerMatiere(matiereId) {
    const response = await fetchApi(`${API_URL}/matieres/${matiereId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listerEvaluations() {
    const response = await fetchApi(`${API_URL}/evaluations/`);
    return traiterReponse(response);
}

export async function obtenirEvaluation(evaluationId) {
    const response = await fetchApi(`${API_URL}/evaluations/${evaluationId}`);
    return traiterReponse(response);
}

export async function creerEvaluation(donnees) {
    const response = await fetchApi(`${API_URL}/evaluations/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierEvaluation(evaluationId, donnees) {
    const response = await fetchApi(`${API_URL}/evaluations/${evaluationId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerEvaluation(evaluationId) {
    const response = await fetchApi(`${API_URL}/evaluations/${evaluationId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listerNotes() {
    const response = await fetchApi(`${API_URL}/notes/`);
    return traiterReponse(response);
}

export async function obtenirNote(noteId) {
    const response = await fetchApi(`${API_URL}/notes/${noteId}`);
    return traiterReponse(response);
}

export async function creerNote(donnees) {
    const response = await fetchApi(`${API_URL}/notes/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierNote(noteId, donnees) {
    const response = await fetchApi(`${API_URL}/notes/${noteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerNote(noteId) {
    const response = await fetchApi(`${API_URL}/notes/${noteId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listeVide() {
    return [];
}

export async function listerUtilisateurs() {
    const response = await fetchApi(`${API_URL}/utilisateurs/`);
    return traiterReponse(response);
}

export async function obtenirUtilisateur(utilisateurId) {
    const response = await fetchApi(`${API_URL}/utilisateurs/${utilisateurId}`);
    return traiterReponse(response);
}

export async function creerUtilisateur(donnees) {
    const response = await fetchApi(`${API_URL}/utilisateurs/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function modifierUtilisateur(utilisateurId, donnees) {
    const response = await fetchApi(`${API_URL}/utilisateurs/${utilisateurId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function supprimerUtilisateur(utilisateurId) {
    const response = await fetchApi(`${API_URL}/utilisateurs/${utilisateurId}`, {
        method: "DELETE",
    });

    return traiterReponse(response);
}

export async function listerPredictions() {
    const response = await fetchApi(`${API_URL}/predictions/`);
    return traiterReponse(response);
}

export async function creerPrediction(donnees) {
    const response = await fetchApi(`${API_URL}/predictions/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(donnees),
    });

    return traiterReponse(response);
}

export async function calculerResultatSemestriel(inscriptionId, semestre) {
    const response = await fetchApi(
        `${API_URL}/resultats-academiques/inscriptions/${inscriptionId}/semestres/${semestre}/calcul`,
    );
    return traiterReponse(response);
}
