import unittest

from app.ml.data_preparation import (
    DatasetPreconditionError,
    FEATURE_COLUMNS,
    build_dataset_from_records,
    build_prediction_features_from_records,
)
from app.ml.evaluate import _split_by_time_and_student, evaluate_candidates
from app.ml.predict import niveau_risque
import pandas as pd


def _result(year, semester, average, credits, decision, enrollment_id):
    return {
        "id_etudiant": 10,
        "id_parcours": 2,
        "annee_universitaire": year,
        "niveau": "L1",
        "id_inscription": enrollment_id,
        "semestre": semester,
        "moyenne_semestre": average,
        "credits_obtenus": credits,
        "decision": decision,
    }


class DatasetPreparationTests(unittest.TestCase):
    def test_features_use_only_strictly_prior_results(self):
        dataset = build_dataset_from_records(
            [
                _result("2024-2025", "S1", 15, 30, "ADMIS", 1),
                _result("2024-2025", "S2", 8, 12, "AJOURNE", 1),
                _result("2025-2026", "S1", 18, 30, "ADMIS", 2),
            ],
            success_decisions=["ADMIS"],
            failure_decisions=["AJOURNE"],
        )

        self.assertEqual(len(dataset), 2)
        second_period = dataset.iloc[0]
        self.assertEqual(second_period["historique_derniere_moyenne"], 15)
        self.assertEqual(second_period["cible_reussite"], 0)
        third_period = dataset.iloc[1]
        self.assertEqual(third_period["historique_moyenne"], 11.5)
        self.assertEqual(third_period["cible_reussite"], 1)

    def test_unknown_decision_is_not_guessed(self):
        with self.assertRaisesRegex(DatasetPreconditionError, "Aucune décision"):
            build_dataset_from_records(
                [_result("2024-2025", "S1", 12, 30, "COMPENSE", 1)],
                success_decisions=["ADMIS"],
                failure_decisions=["AJOURNE"],
            )

    def test_no_decision_mapping_stops_preparation(self):
        with self.assertRaisesRegex(DatasetPreconditionError, "explicitement"):
            build_dataset_from_records(
                [_result("2024-2025", "S1", 12, 30, "ADMIS", 1)],
                success_decisions=None,
                failure_decisions=None,
            )

    def test_prediction_features_use_only_results_before_target_period(self):
        features = build_prediction_features_from_records(
            [
                _result("2024-2025", "S1", 15, 30, "ADMIS", 1),
                _result("2024-2025", "S2", 8, 12, "AJOURNE", 1),
                _result("2025-2026", "S2", 18, 30, "ADMIS", 2),
            ],
            academic_year="2025-2026",
            target_semester="S1",
            target_level="L2",
            success_decisions=["ADMIS"],
            failure_decisions=["AJOURNE"],
        )

        self.assertEqual(features["historique_nombre_resultats"], 2)
        self.assertEqual(features["historique_moyenne"], 11.5)
        self.assertEqual(features["historique_derniere_moyenne"], 8)
        self.assertEqual(features["historique_evolution_moyenne"], -7)
        self.assertEqual(features["historique_taux_reussite"], 0.5)
        self.assertEqual(features["niveau"], "L2")
        self.assertEqual(features["semestre"], "S1")

    def test_prediction_requires_a_previous_definitive_result(self):
        with self.assertRaisesRegex(DatasetPreconditionError, "Aucun résultat"):
            build_prediction_features_from_records(
                [_result("2025-2026", "S2", 12, 30, "ADMIS", 1)],
                academic_year="2025-2026",
                target_semester="S2",
                target_level="L1",
                success_decisions=["ADMIS"],
                failure_decisions=["AJOURNE"],
            )


class RiskLevelTests(unittest.TestCase):
    def test_risk_is_derived_from_failure_probability(self):
        self.assertEqual(niveau_risque(0.1, 0.25, 0.6), "FAIBLE")
        self.assertEqual(niveau_risque(0.4, 0.25, 0.6), "MOYEN")
        self.assertEqual(niveau_risque(0.8, 0.25, 0.6), "ELEVE")

    def test_invalid_risk_thresholds_are_rejected(self):
        with self.assertRaises(ValueError):
            niveau_risque(0.5, 0.6, 0.25)


def _evaluation_dataset(student_count=50, period_count=6):
    rows = []
    for student in range(student_count):
        for period in range(period_count):
            row = {
                feature: (student + period) % 4
                for feature in FEATURE_COLUMNS
                if feature not in ("niveau", "semestre")
            }
            row.update(
                {
                    "niveau": "L1" if period < 2 else "L2",
                    "semestre": "S1" if period % 2 == 0 else "S2",
                    "id_etudiant": student,
                    "periode_ordre": period,
                    "cible_reussite": (student + period) % 2,
                }
            )
            rows.append(row)
    return pd.DataFrame(rows)


class EvaluationTests(unittest.TestCase):
    def test_chronological_split_keeps_students_disjoint(self):
        dataset = _evaluation_dataset()
        training, test, cutoff = _split_by_time_and_student(dataset)

        self.assertFalse(
            set(training["id_etudiant"]) & set(test["id_etudiant"])
        )
        self.assertLess(training["periode_ordre"].max(), cutoff)
        self.assertGreaterEqual(test["periode_ordre"].min(), cutoff)

    def test_candidate_models_are_calibrated_and_evaluated(self):
        model, report = evaluate_candidates(_evaluation_dataset())

        self.assertIn("predict_proba", dir(model))
        self.assertEqual(len(report["algorithmes_test"]), 3)
        self.assertTrue(report["probabilites_calibrees"])
        self.assertIn(
            "brier_score",
            report["algorithmes_test"]["LogisticRegression"],
        )


if __name__ == "__main__":
    unittest.main()
