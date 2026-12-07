from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

from app.ml.data_preparation import FEATURE_COLUMNS


NUMERIC_FEATURES = tuple(
    feature for feature in FEATURE_COLUMNS if feature not in ("niveau", "semestre")
)
CATEGORICAL_FEATURES = ("niveau", "semestre")


def build_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            (
                "numeric",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="median")),
                        ("scaler", StandardScaler()),
                    ]
                ),
                NUMERIC_FEATURES,
            ),
            (
                "categorical",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        (
                            "one_hot",
                            OneHotEncoder(handle_unknown="ignore"),
                        ),
                    ]
                ),
                CATEGORICAL_FEATURES,
            ),
        ]
    )


def candidate_models() -> dict[str, Pipeline]:
    candidates = {
        "LogisticRegression": LogisticRegression(
            class_weight="balanced", max_iter=1000, random_state=42
        ),
        "DecisionTree": DecisionTreeClassifier(
            class_weight="balanced", min_samples_leaf=2, random_state=42
        ),
        "RandomForest": RandomForestClassifier(
            class_weight="balanced_subsample",
            min_samples_leaf=2,
            n_estimators=300,
            random_state=42,
        ),
    }
    return {
        name: Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", classifier),
            ]
        )
        for name, classifier in candidates.items()
    }
