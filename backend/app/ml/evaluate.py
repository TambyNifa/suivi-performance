import math

from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit

from app.ml.data_preparation import FEATURE_COLUMNS
from app.ml.model import candidate_models


class EvaluationError(ValueError):
    """Raised when independent validation or test evaluation is not possible."""


MIN_TEST_STUDENTS = 30
MIN_TEST_PER_CLASS = 5


def _split_by_time_and_student(dataset):
    periods = sorted(dataset["periode_ordre"].unique())
    if len(periods) < 3:
        raise EvaluationError(
            "Il faut au moins trois périodes académiques pour réserver "
            "entraînement, validation et test chronologiques."
        )
    cutoff_index = max(1, math.floor(len(periods) * 0.8))
    cutoff_index = min(cutoff_index, len(periods) - 1)
    cutoff = periods[cutoff_index]

    if dataset["id_etudiant"].nunique() < 2:
        raise EvaluationError(
            "La séparation exige au moins deux étudiants indépendants."
        )
    group_split = GroupShuffleSplit(
        n_splits=1, test_size=0.2, random_state=42
    )
    train_group_indices, test_group_indices = next(
        group_split.split(dataset, groups=dataset["id_etudiant"])
    )
    train_students = set(dataset.iloc[train_group_indices]["id_etudiant"])
    test_students = set(dataset.iloc[test_group_indices]["id_etudiant"])
    train_mask = (
        (dataset["periode_ordre"] < cutoff)
        & dataset["id_etudiant"].isin(train_students)
    )
    test_mask = (
        (dataset["periode_ordre"] >= cutoff)
        & dataset["id_etudiant"].isin(test_students)
    )
    training = dataset.loc[train_mask].copy()
    test = dataset.loc[test_mask].copy()
    if training.empty or test.empty:
        raise EvaluationError(
            "La séparation chronologique sans étudiant partagé ne produit "
            "pas deux ensembles exploitables."
        )
    if set(training["id_etudiant"]) & set(test["id_etudiant"]):
        raise EvaluationError("Fuite détectée : étudiant présent dans train et test.")
    return training, test, cutoff


def _metrics(model, frame):
    features = frame.loc[:, FEATURE_COLUMNS]
    target = frame["cible_reussite"].astype(int)
    probabilities = model.predict_proba(features)[:, list(model.classes_).index(1)]
    predictions = (probabilities >= 0.5).astype(int)
    both_classes = len(set(target)) == 2
    return {
        "observations": int(len(frame)),
        "etudiants": int(frame["id_etudiant"].nunique()),
        "repartition": {
            "echec": int((target == 0).sum()),
            "reussite": int((target == 1).sum()),
        },
        "accuracy": float(accuracy_score(target, predictions)),
        "precision_reussite": float(
            precision_score(target, predictions, zero_division=0)
        ),
        "recall_reussite": float(
            recall_score(target, predictions, zero_division=0)
        ),
        "f1_reussite": float(f1_score(target, predictions, zero_division=0)),
        "matrice_confusion_labels_echec_reussite": confusion_matrix(
            target, predictions, labels=[0, 1]
        ).tolist(),
        "roc_auc": (
            float(roc_auc_score(target, probabilities)) if both_classes else None
        ),
        "brier_score": (
            float(brier_score_loss(target, probabilities)) if both_classes else None
        ),
    }


def _calibrate_by_student(model_name, frame):
    features = frame.loc[:, FEATURE_COLUMNS]
    target = frame["cible_reussite"].astype(int)
    groups = frame["id_etudiant"]
    group_count = int(groups.nunique())
    if group_count < 3:
        raise EvaluationError(
            "La calibration requiert au moins trois étudiants indépendants."
        )

    folds = list(
        GroupKFold(n_splits=min(5, group_count)).split(
            features, target, groups=groups
        )
    )
    if any(
        target.iloc[train_indices].nunique() != 2
        or target.iloc[calibration_indices].nunique() != 2
        for train_indices, calibration_indices in folds
    ):
        raise EvaluationError(
            "Les données ne permettent pas une calibration sigmoid "
            "sans mélanger les observations d'un étudiant."
        )
    calibrated = CalibratedClassifierCV(
        estimator=candidate_models()[model_name],
        method="sigmoid",
        cv=folds,
    )
    calibrated.fit(features, target)
    return calibrated


def evaluate_candidates(dataset):
    training, test, cutoff = _split_by_time_and_student(dataset)
    if training["cible_reussite"].nunique() != 2:
        raise EvaluationError(
            "L'ensemble d'entraînement doit contenir des exemples des deux classes."
        )
    if test["cible_reussite"].nunique() != 2:
        raise EvaluationError(
            "L'ensemble de test chronologique doit contenir les deux classes."
        )

    splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=7)
    try:
        fit_indices, validation_indices = next(
            splitter.split(
                training,
                training["cible_reussite"],
                groups=training["id_etudiant"],
            )
        )
    except ValueError as exc:
        raise EvaluationError(
            "Pas assez d'étudiants indépendants pour créer un ensemble de validation."
        ) from exc
    fit_frame = training.iloc[fit_indices]
    validation = training.iloc[validation_indices]
    if (
        fit_frame["cible_reussite"].nunique() != 2
        or validation["cible_reussite"].nunique() != 2
    ):
        raise EvaluationError(
            "La validation indépendante doit contenir les deux classes "
            "dans ses ensembles d'entraînement et de validation."
        )

    comparisons = {}
    for name, model in candidate_models().items():
        model.fit(fit_frame.loc[:, FEATURE_COLUMNS], fit_frame["cible_reussite"])
        comparisons[name] = _metrics(model, validation)

    selected_name = max(
        comparisons,
        key=lambda name: (
            comparisons[name]["f1_reussite"],
            comparisons[name]["roc_auc"] or 0.0,
        ),
    )
    test_comparisons = {}
    calibrated_models = {}
    for name, model in candidate_models().items():
        calibrated = _calibrate_by_student(name, training)
        calibrated_models[name] = calibrated
        test_comparisons[name] = _metrics(calibrated, test)

    selected_model = calibrated_models[selected_name]

    test_students = int(test["id_etudiant"].nunique())
    per_class = test_comparisons[selected_name]["repartition"]
    reliable = (
        test_students >= MIN_TEST_STUDENTS
        and per_class["reussite"] >= MIN_TEST_PER_CLASS
        and per_class["echec"] >= MIN_TEST_PER_CLASS
    )
    report = {
        "algorithmes_validation": comparisons,
        "algorithmes_test": test_comparisons,
        "algorithme_retenu_sur_validation": selected_name,
        "separation": {
            "periode_test_a_partir_de": int(cutoff),
            "etudiants_train": int(training["id_etudiant"].nunique()),
            "etudiants_test": test_students,
            "etudiants_communs": 0,
            "train": int(len(training)),
            "test": int(len(test)),
        },
        "evaluation_fiable": reliable,
        "probabilites_calibrees": True,
        "seuil_fiabilite": {
            "etudiants_test_minimum": MIN_TEST_STUDENTS,
            "exemples_minimum_par_classe": MIN_TEST_PER_CLASS,
        },
    }
    return selected_model, report
