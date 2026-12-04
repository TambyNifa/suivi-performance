from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.evaluation import Evaluation
from app.models.inscription import Inscription
from app.models.matiere import Matiere
from app.models.note import Note


def calculer_resultat_semestre(
    db: Session,
    inscription: Inscription,
    semestre: str,
) -> dict:
    matieres = (
        db.query(Matiere)
        .filter(
            Matiere.id_parcours == inscription.id_parcours,
            Matiere.niveau == inscription.niveau,
            Matiere.semestre == semestre,
        )
        .order_by(Matiere.code_matiere)
        .all()
    )

    moyennes_ponderees: list[tuple[Decimal, Decimal]] = []
    details_matieres = []
    motifs_semestre = []
    toutes_matieres_definitives = bool(matieres)

    for matiere in matieres:
        evaluations = (
            db.query(Evaluation)
            .filter(Evaluation.id_matiere == matiere.id_matiere)
            .order_by(Evaluation.id_evaluation)
            .all()
        )
        evaluations_par_id = {evaluation.id_evaluation: evaluation for evaluation in evaluations}
        notes = (
            db.query(Note)
            .filter(
                Note.id_etudiant == inscription.id_etudiant,
                Note.id_evaluation.in_(evaluations_par_id.keys()),
            )
            .all()
            if evaluations
            else []
        )
        notes_par_evaluation = {
            note.id_evaluation: note for note in notes
        }

        total_ponderation = sum(
            (evaluation.ponderation for evaluation in evaluations),
            Decimal("0"),
        )
        ponderation_notees = sum(
            (
                evaluation.ponderation
                for evaluation in evaluations
                if evaluation.id_evaluation in notes_par_evaluation
            ),
            Decimal("0"),
        )
        somme_notes = sum(
            (
                (
                    notes_par_evaluation[evaluation.id_evaluation].note_obtenue
                    / evaluation.note_maximale
                    * Decimal("20")
                )
                * evaluation.ponderation
                for evaluation in evaluations
                if evaluation.id_evaluation in notes_par_evaluation
            ),
            Decimal("0"),
        )
        moyenne_matiere = (
            somme_notes / ponderation_notees
            if ponderation_notees > 0
            else None
        )

        motifs_matiere = []
        if not evaluations:
            motifs_matiere.append("Aucune évaluation n'est définie pour cette matière.")
        elif total_ponderation != Decimal("100"):
            motifs_matiere.append(
                f"Les pondérations définies totalisent {total_ponderation} % au lieu de 100 %."
            )

        evaluations_manquantes = len(evaluations) - len(notes)
        if evaluations_manquantes:
            motifs_matiere.append(
                f"{evaluations_manquantes} évaluation(s) n'a/ont pas encore de note."
            )

        definitive = (
            bool(evaluations)
            and total_ponderation == Decimal("100")
            and len(notes) == len(evaluations)
        )
        if not definitive:
            toutes_matieres_definitives = False
            motifs_semestre.extend(
                f"{matiere.code_matiere} : {motif}"
                for motif in motifs_matiere
            )

        if moyenne_matiere is not None:
            moyennes_ponderees.append((moyenne_matiere, matiere.coefficient))

        details_matieres.append(
            {
                "id_matiere": matiere.id_matiere,
                "code_matiere": matiere.code_matiere,
                "nom_matiere": matiere.nom_matiere,
                "coefficient": matiere.coefficient,
                "moyenne": moyenne_matiere,
                "somme_ponderations": total_ponderation,
                "evaluations_notees": len(notes),
                "evaluations_totales": len(evaluations),
                "definitive": definitive,
                "motifs": motifs_matiere,
            }
        )

    somme_coefficients = sum(
        (coefficient for _, coefficient in moyennes_ponderees),
        Decimal("0"),
    )
    moyenne_semestre = (
        sum(
            (moyenne * coefficient for moyenne, coefficient in moyennes_ponderees),
            Decimal("0"),
        )
        / somme_coefficients
        if somme_coefficients > 0
        else None
    )

    return {
        "id_inscription": inscription.id_inscription,
        "semestre": semestre,
        "statut": (
            "DEFINITIF"
            if toutes_matieres_definitives and moyenne_semestre is not None
            else "PROVISOIRE"
        ),
        "moyenne_semestre": moyenne_semestre,
        "matieres": details_matieres,
        "motifs": list(dict.fromkeys(motifs_semestre)),
    }
