import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../components/Icon";
import {
  creerNote,
  listerEvaluations,
  listerEtudiants,
  listerInscriptions,
  listerMatieres,
  listerNotes,
  listerParcours,
  modifierNote,
  supprimerNote,
} from "../services/api";

const LISTE_VIDE = [];

async function chargerDonneesNotes() {
  const [etudiants, inscriptions, parcours, matieres, evaluations, notes] =
    await Promise.all([
      listerEtudiants(),
      listerInscriptions(),
      listerParcours(),
      listerMatieres(),
      listerEvaluations(),
      listerNotes(),
    ]);

  return { etudiants, inscriptions, parcours, matieres, evaluations, notes };
}

function cleNote(idEvaluation, idEtudiant) {
  return `${idEvaluation}:${idEtudiant}`;
}

function messageErreur(erreur) {
  return erreur?.details?.[0] || erreur?.message || "L’opération a échoué.";
}

function useDonneesNotes() {
  const [donnees, setDonnees] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let annule = false;

    async function charger() {
      try {
        const resultat = await chargerDonneesNotes();
        if (!annule) {
          setDonnees(resultat);
        }
      } catch (e) {
        if (!annule) {
          setErreur(e.message || "Impossible de charger les données.");
        }
      } finally {
        if (!annule) {
          setChargement(false);
        }
      }
    }

    charger();
    return () => {
      annule = true;
    };
  }, []);

  return { donnees, chargement, erreur };
}

export default function Notes() {
  const { donnees, chargement, erreur } = useDonneesNotes();
  const [idParcours, setIdParcours] = useState("");
  const [niveau, setNiveau] = useState("");
  const [idEvaluation, setIdEvaluation] = useState("");
  const [brouillons, setBrouillons] = useState({});
  const [etatsCellules, setEtatsCellules] = useState({});
  const [notesModifiees, setNotesModifiees] = useState(new Map());
  const cellulesEnCours = useRef(new Set());

  const etudiants = donnees?.etudiants || LISTE_VIDE;
  const inscriptions = donnees?.inscriptions || LISTE_VIDE;
  const parcours = donnees?.parcours || LISTE_VIDE;
  const matieres = donnees?.matieres || LISTE_VIDE;
  const evaluations = donnees?.evaluations || LISTE_VIDE;
  const notes = donnees?.notes || LISTE_VIDE;

  const inscriptionsEligibles = useMemo(
    () =>
      inscriptions.filter((inscription) =>
        ["EN_COURS", "VALIDEE"].includes(inscription.statut),
      ),
    [inscriptions],
  );

  const niveauxDisponibles = useMemo(
    () =>
      [
        ...new Set(
          inscriptionsEligibles
            .filter(
              (inscription) =>
                String(inscription.id_parcours) === idParcours,
            )
            .map((inscription) => inscription.niveau),
        ),
      ].sort(),
    [idParcours, inscriptionsEligibles],
  );

  const evaluationsDisponibles = useMemo(() => {
    if (!idParcours || !niveau) {
      return [];
    }

    const idsMatieres = new Set(
      matieres
        .filter(
          (matiere) =>
            String(matiere.id_parcours) === idParcours &&
            matiere.niveau === niveau,
        )
        .map((matiere) => matiere.id_matiere),
    );

    return evaluations
      .filter((evaluation) => idsMatieres.has(evaluation.id_matiere))
      .map((evaluation) => {
        const matiere = matieres.find(
          (item) => item.id_matiere === evaluation.id_matiere,
        );

        return {
          ...evaluation,
          nom_matiere: matiere?.nom_matiere || "Matière",
        };
      })
      .sort((a, b) =>
        `${a.nom_matiere} ${a.titre}`.localeCompare(
          `${b.nom_matiere} ${b.titre}`,
          "fr",
        ),
      );
  }, [evaluations, idParcours, matieres, niveau]);

  const evaluationSelectionnee = evaluationsDisponibles.find(
    (evaluation) => String(evaluation.id_evaluation) === idEvaluation,
  );

  const etudiantsInscrits = useMemo(() => {
    if (!idParcours || !niveau) {
      return [];
    }

    return etudiants
      .filter((etudiant) =>
        inscriptionsEligibles.some(
          (inscription) =>
            inscription.id_etudiant === etudiant.id_etudiant &&
            String(inscription.id_parcours) === idParcours &&
            inscription.niveau === niveau,
        ),
      )
      .sort((a, b) =>
        `${a.nom} ${a.prenom}`.localeCompare(
          `${b.nom} ${b.prenom}`,
          "fr",
        ),
      );
  }, [etudiants, idParcours, inscriptionsEligibles, niveau]);

  const notesParCellule = useMemo(() => {
    const index = new Map(
      notes.map((note) => [
        cleNote(note.id_evaluation, note.id_etudiant),
        note,
      ]),
    );

    notesModifiees.forEach((note, key) => {
      if (note) {
        index.set(key, note);
      } else {
        index.delete(key);
      }
    });

    return index;
  }, [notes, notesModifiees]);

  function modifierEtatCellule(key, etat) {
    setEtatsCellules((precedents) => ({ ...precedents, [key]: etat }));
  }

  function modifierBrouillon(key, valeur) {
    setBrouillons((precedents) => ({ ...precedents, [key]: valeur }));
    modifierEtatCellule(key, null);
  }

  async function enregistrerNote(etudiant, noteExistante) {
    const key = cleNote(idEvaluation, etudiant.id_etudiant);
    if (cellulesEnCours.current.has(key)) {
      return;
    }

    const valeurSaisie = Object.prototype.hasOwnProperty.call(
      brouillons,
      key,
    )
      ? brouillons[key].trim()
      : String(noteExistante?.note_obtenue ?? "");

    if (!valeurSaisie) {
      if (noteExistante) {
        setBrouillons((precedents) => ({
          ...precedents,
          [key]: String(noteExistante.note_obtenue),
        }));
        modifierEtatCellule(key, {
          type: "erreur",
          message: "Utilisez le bouton de suppression pour retirer cette note.",
        });
      } else {
        setBrouillons((precedents) => {
          const suivants = { ...precedents };
          delete suivants[key];
          return suivants;
        });
        modifierEtatCellule(key, null);
      }
      return;
    }

    const valeur = Number(valeurSaisie);
    const noteMaximale = Number(evaluationSelectionnee?.note_maximale);
    if (!Number.isFinite(valeur) || valeur < 0 || valeur > noteMaximale) {
      modifierEtatCellule(key, {
        type: "erreur",
        message: `Saisissez une note entre 0 et ${noteMaximale}.`,
      });
      return;
    }

    if (
      noteExistante &&
      Number(noteExistante.note_obtenue) === valeur
    ) {
      modifierEtatCellule(key, null);
      return;
    }

    cellulesEnCours.current.add(key);
    modifierEtatCellule(key, { type: "chargement", message: "Enregistrement…" });

    try {
      const noteEnregistree = noteExistante
        ? await modifierNote(noteExistante.id_note, {
            note_obtenue: valeur,
          })
        : await creerNote({
            id_evaluation: Number(idEvaluation),
            id_etudiant: etudiant.id_etudiant,
            note_obtenue: valeur,
          });

      setNotesModifiees((precedentes) => {
        const suivantes = new Map(precedentes);
        suivantes.set(key, noteEnregistree);
        return suivantes;
      });
      setBrouillons((precedents) => ({
        ...precedents,
        [key]: String(noteEnregistree.note_obtenue),
      }));
      modifierEtatCellule(key, {
        type: "succes",
        message: "Enregistrée",
      });
    } catch (e) {
      modifierEtatCellule(key, {
        type: "erreur",
        message: messageErreur(e),
      });
    } finally {
      cellulesEnCours.current.delete(key);
    }
  }

  async function retirerNote(etudiant, note) {
    const key = cleNote(idEvaluation, etudiant.id_etudiant);
    if (cellulesEnCours.current.has(key)) {
      modifierEtatCellule(key, {
        type: "erreur",
        message: "Attendez la fin de l’enregistrement avant de supprimer.",
      });
      return;
    }

    if (!window.confirm("Voulez-vous vraiment supprimer cette note ?")) {
      return;
    }

    cellulesEnCours.current.add(key);
    modifierEtatCellule(key, { type: "chargement", message: "Suppression…" });

    try {
      await supprimerNote(note.id_note);
      setNotesModifiees((precedentes) => {
        const suivantes = new Map(precedentes);
        suivantes.set(key, null);
        return suivantes;
      });
      setBrouillons((precedents) => {
        const suivants = { ...precedents };
        delete suivants[key];
        return suivants;
      });
      modifierEtatCellule(key, {
        type: "succes",
        message: "Note supprimée",
      });
    } catch (e) {
      modifierEtatCellule(key, {
        type: "erreur",
        message: messageErreur(e),
      });
    } finally {
      cellulesEnCours.current.delete(key);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header__intro">
          <div className="page-header__icon">
            <Icon name="notes" size={22} />
          </div>
          <div>
            <h2>Notes</h2>
            <p>
              Saisissez les notes directement dans le tableau. La saisie est
              enregistrée lorsque vous quittez la cellule ou appuyez sur Entrée.
            </p>
          </div>
        </div>
      </div>

      {erreur && (
        <div className="alert alert--erreur" role="alert">
          Impossible de charger les données : {erreur}
        </div>
      )}

      <div className="crud-filters" aria-label="Filtres des notes">
        <label className="crud-filter">
          <span>Parcours</span>
          <select
            value={idParcours}
            onChange={(event) => {
              setIdParcours(event.target.value);
              setNiveau("");
              setIdEvaluation("");
            }}
            disabled={chargement || Boolean(erreur)}
          >
            <option value="">Sélectionner un parcours…</option>
            {parcours.map((item) => (
              <option key={item.id_parcours} value={item.id_parcours}>
                {item.nom_parcours}
              </option>
            ))}
          </select>
        </label>

        <label className="crud-filter">
          <span>Niveau</span>
          <select
            value={niveau}
            onChange={(event) => {
              setNiveau(event.target.value);
              setIdEvaluation("");
            }}
            disabled={!idParcours || Boolean(erreur)}
          >
            <option value="">Sélectionner un niveau…</option>
            {niveauxDisponibles.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="crud-filter">
          <span>Évaluation</span>
          <select
            value={idEvaluation}
            onChange={(event) => setIdEvaluation(event.target.value)}
            disabled={!niveau || Boolean(erreur)}
          >
            <option value="">Sélectionner une évaluation…</option>
            {evaluationsDisponibles.map((item) => (
              <option key={item.id_evaluation} value={item.id_evaluation}>
                {item.nom_matiere} — {item.titre} (sur {item.note_maximale})
              </option>
            ))}
          </select>
        </label>
      </div>

      {chargement ? (
        <section className="table-card">
          <div className="table-state">Chargement des données...</div>
        </section>
      ) : (
        <section className="table-card">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Étudiant</th>
                  <th>Matricule</th>
                  <th>
                    Note
                    {evaluationSelectionnee
                      ? ` / ${evaluationSelectionnee.note_maximale}`
                      : ""}
                  </th>
                  <th>État</th>
                </tr>
              </thead>
              <tbody>
                {!idEvaluation && (
                  <tr>
                    <td colSpan={4}>
                      <div className="table-state">
                        Sélectionnez un parcours, un niveau et une évaluation.
                      </div>
                    </td>
                  </tr>
                )}

                {idEvaluation && etudiantsInscrits.length === 0 && (
                  <tr>
                    <td colSpan={4}>
                      <div className="table-state">
                        Aucun étudiant avec une inscription en cours ou validée
                        pour ce parcours et ce niveau.
                      </div>
                    </td>
                  </tr>
                )}

                {idEvaluation &&
                  etudiantsInscrits.map((etudiant) => {
                    const key = cleNote(idEvaluation, etudiant.id_etudiant);
                    const note = notesParCellule.get(key);
                    const brouillonPresent =
                      Object.prototype.hasOwnProperty.call(brouillons, key);
                    const valeur = brouillonPresent
                      ? brouillons[key]
                      : String(note?.note_obtenue ?? "");
                    const etat = etatsCellules[key];

                    return (
                      <tr key={etudiant.id_etudiant}>
                        <td>
                          {`${etudiant.prenom || ""} ${etudiant.nom || ""}`.trim() ||
                            `Étudiant #${etudiant.id_etudiant}`}
                        </td>
                        <td>{etudiant.matricule || "—"}</td>
                        <td>
                          <div className="note-cell">
                            <input
                              className={`note-cell__input ${
                                etat?.type === "erreur"
                                  ? "note-cell__input--erreur"
                                  : ""
                              }`}
                              type="number"
                              min="0"
                              max={evaluationSelectionnee?.note_maximale}
                              step="0.01"
                              value={valeur}
                              aria-label={`Note de ${etudiant.prenom} ${etudiant.nom}`}
                              aria-invalid={etat?.type === "erreur"}
                              disabled={
                                !evaluationSelectionnee ||
                                etat?.type === "chargement"
                              }
                              onChange={(event) =>
                                modifierBrouillon(key, event.target.value)
                              }
                              onBlur={() =>
                                enregistrerNote(etudiant, note)
                              }
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  event.currentTarget.blur();
                                }
                              }}
                            />
                            {note && (
                              <button
                                className="icon-button icon-button--delete"
                                type="button"
                                aria-label={`Supprimer la note de ${etudiant.prenom} ${etudiant.nom}`}
                                title="Supprimer la note"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => retirerNote(etudiant, note)}
                              >
                                <Icon name="trash" size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`note-cell__etat note-cell__etat--${
                              etat?.type || "neutre"
                            }`}
                            role={etat?.type === "erreur" ? "alert" : "status"}
                          >
                            {etat?.message || (note ? "Enregistrée" : "À saisir")}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <div className="table-footer">
            <span>
              {idEvaluation ? etudiantsInscrits.length : 0} étudiant(s)
            </span>
            <span>
              Les notes sont enregistrées automatiquement après validation de la
              cellule.
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
