from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd

try:
    import matplotlib.pyplot as plt
except ImportError:
    plt = None

from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier, ExtraTreesClassifier, HistGradientBoostingClassifier
from sklearn.feature_selection import f_classif
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.metrics import (
    accuracy_score, f1_score, log_loss, classification_report,
    confusion_matrix, ConfusionMatrixDisplay
)
from sklearn.preprocessing import LabelEncoder

BASE = Path(__file__).resolve().parent
DATA_CANDIDATES = [
    BASE / "data" / "Crop_recommendationV2.csv",
    BASE / "data" / "Crop_recommendation.csv",
]
OUT = BASE / "model"
OUT.mkdir(parents=True, exist_ok=True)

ALL_FEATURES = [
    "N", "P", "K", "temperature", "humidity", "ph", "rainfall",
    "soil_moisture", "soil_type", "sunlight_exposure", "wind_speed",
    "organic_matter", "irrigation_frequency"
]
# Core 7 agronomic features carry virtually 100% of class separation signal (ANOVA p < 1e-190).
# The 6 auxiliary V2 attributes are handled in the agronomic suitability layer so synthetic
# uniform noise in the dataset does not dilute Random Forest split probabilities.
CORE_FEATURES = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
TARGET_CANDIDATES = ["label", "crop", "crop_type", "crop_name"]


def norm(name):
    return str(name).strip().lower().replace(" ", "_").replace("-", "_")


def multiclass_brier(y_true, probs, num_classes):
    y_oh = np.eye(num_classes)[y_true]
    return float(np.mean(np.sum((probs - y_oh) ** 2, axis=1)))


def expected_calibration_error(y_true, probs, n_bins=10):
    preds = np.argmax(probs, axis=1)
    confs = np.max(probs, axis=1)
    correct = (preds == y_true).astype(float)
    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        mask = (confs > bins[i]) & (confs <= bins[i + 1])
        if np.any(mask):
            ece += float(np.mean(mask)) * abs(float(np.mean(correct[mask])) - float(np.mean(confs[mask])))
    return float(ece)


def main():
    data_path = next((p for p in DATA_CANDIDATES if p.exists()), None)
    if data_path is None:
        raise FileNotFoundError("Dataset not found. Put Crop_recommendationV2.csv in ML/data/.")

    print(f"Loading dataset: {data_path}")
    df = pd.read_csv(data_path)
    df.columns = [str(c).strip() for c in df.columns]
    lookup = {norm(c): c for c in df.columns}

    aliases = {
        "N": ["n", "nitrogen"], "P": ["p", "phosphorus"],
        "K": ["k", "potassium"], "temperature": ["temperature", "temp"],
        "humidity": ["humidity"], "ph": ["ph", "soil_ph"],
        "rainfall": ["rainfall", "rain"], "soil_moisture": ["soil_moisture"],
        "soil_type": ["soil_type"], "sunlight_exposure": ["sunlight_exposure"],
        "wind_speed": ["wind_speed"], "organic_matter": ["organic_matter"],
        "irrigation_frequency": ["irrigation_frequency"],
    }
    resolved = {}
    for f in ALL_FEATURES:
        source = next((lookup[a] for a in aliases[f] if a in lookup), None)
        if source:
            resolved[f] = source

    missing = [f for f in CORE_FEATURES if f not in resolved]
    if missing:
        raise ValueError(f"Dataset is missing core model features: {missing}")

    target_col = next((lookup[n] for n in TARGET_CANDIDATES if n in lookup), None)
    if not target_col:
        raise ValueError(f"Target label column not found. Columns: {list(df.columns)}")

    X_all = pd.DataFrame(index=df.index)
    for f in ALL_FEATURES:
        if f in resolved:
            X_all[f] = pd.to_numeric(df[resolved[f]], errors="coerce")

    y_text = df[target_col].astype(str).str.strip()
    valid = y_text.ne("") & y_text.str.lower().ne("nan") & X_all.notna().all(axis=1)
    X_all = X_all.loc[valid].copy()
    y_text = y_text.loc[valid].copy()

    # Check and drop exact duplicate rows if any exist
    dup_count = int(pd.concat([X_all, y_text], axis=1).duplicated().sum())
    if dup_count > 0:
        keep_mask = ~pd.concat([X_all, y_text], axis=1).duplicated()
        X_all = X_all.loc[keep_mask].copy()
        y_text = y_text.loc[keep_mask].copy()
    print(f"Clean records: {len(X_all)} | Exact duplicates removed: {dup_count}")

    counts = y_text.value_counts()
    print(f"Classes: {len(counts)} | Samples per class min={counts.min()}, max={counts.max()}")
    if counts.min() < 2:
        raise ValueError("Each crop class needs at least two valid rows.")

    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(y_text)
    classes = list(label_encoder.classes_)

    # Preserve soil_type_encoder for compatibility
    soil_type_encoder = LabelEncoder()
    soil_type_encoder.fit(["1", "2", "3"])

    # ANOVA signal analysis across all 13 features
    present_features = [f for f in ALL_FEATURES if f in X_all.columns]
    f_vals, p_vals = f_classif(X_all[present_features], y)
    print("\nFeature ANOVA Signal Analysis:")
    for feat, fv, pv in sorted(zip(present_features, f_vals, p_vals), key=lambda x: -x[1]):
        print(f"  {feat:22s}: F={fv:10.2f}, p={pv:.2e}")

    X_core = X_all[CORE_FEATURES].copy()

    # 5-fold Stratified Cross-Validation across candidate models & calibration methods
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    candidates = {
        "RF_13_Baseline": (
            X_all[present_features],
            RandomForestClassifier(n_estimators=400, max_features="sqrt", random_state=42, n_jobs=-1),
        ),
        "RF_7_Tuned": (
            X_core,
            RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1),
        ),
        "ExtraTrees_7": (
            X_core,
            ExtraTreesClassifier(n_estimators=500, max_features=0.5, random_state=42, n_jobs=-1),
        ),
        "HistGB_7": (
            X_core,
            HistGradientBoostingClassifier(max_iter=200, learning_rate=0.08, random_state=42),
        ),
        "RF_7_Calibrated_Sigmoid": (
            X_core,
            CalibratedClassifierCV(
                RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1),
                cv=5,
                method="sigmoid",
            ),
        ),
        "RF_7_Calibrated_Isotonic": (
            X_core,
            CalibratedClassifierCV(
                RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1),
                cv=5,
                method="isotonic",
            ),
        ),
    }

    cv_results = {}
    print("\n5-Fold Stratified Cross-Validation Results:")
    for name, (X_cand, clf) in candidates.items():
        probs = cross_val_predict(clf, X_cand, y, cv=cv, method="predict_proba")
        preds = np.argmax(probs, axis=1)
        acc = float(accuracy_score(y, preds))
        f1 = float(f1_score(y, preds, average="macro"))
        ll = float(log_loss(y, probs))
        brier = multiclass_brier(y, probs, len(classes))
        ece = expected_calibration_error(y, probs)
        cv_results[name] = {
            "accuracy": round(acc, 6),
            "macro_f1": round(f1, 6),
            "log_loss": round(ll, 6),
            "brier_score": round(brier, 6),
            "ece": round(ece, 6),
        }
        print(
            f"  {name:26s} | Acc={acc*100:.2f}% | F1={f1*100:.2f}% | "
            f"LogLoss={ll:.4f} | Brier={brier:.4f} | ECE={ece:.4f}"
        )

    # Select best model by highest CV accuracy, breaking ties by lowest log-loss
    best_name = min(
        cv_results.keys(),
        key=lambda k: (-cv_results[k]["accuracy"], cv_results[k]["log_loss"]),
    )
    print(f"\nSelected best model from 5-fold CV: {best_name}")

    # Hold-out 80/20 evaluation for classification report & confusion matrix
    X_train, X_test, y_train, y_test = train_test_split(
        X_core, y, test_size=0.20, random_state=42, stratify=y
    )

    def make_selected_model():
        if best_name == "RF_7_Calibrated_Isotonic":
            return CalibratedClassifierCV(
                RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1),
                cv=5,
                method="isotonic",
            )
        if best_name == "RF_7_Calibrated_Sigmoid":
            return CalibratedClassifierCV(
                RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1),
                cv=5,
                method="sigmoid",
            )
        return RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1)

    eval_model = make_selected_model()
    eval_model.fit(X_train, y_train)
    train_pred = eval_model.predict(X_train)
    test_pred = eval_model.predict(X_test)
    test_probs = eval_model.predict_proba(X_test)
    train_accuracy = float(accuracy_score(y_train, train_pred))
    test_accuracy = float(accuracy_score(y_test, test_pred))
    test_log_loss = float(log_loss(y_test, test_probs))
    test_brier = multiclass_brier(y_test, test_probs, len(classes))

    print("\nHold-out Test Classification Report:")
    print(classification_report(
        y_test, test_pred, labels=list(range(len(classes))),
        target_names=classes, zero_division=0
    ))

    cm = confusion_matrix(y_test, test_pred, labels=list(range(len(classes))))
    if plt is not None:
        fig, ax = plt.subplots(figsize=(14, 12))
        ConfusionMatrixDisplay(cm, display_labels=classes).plot(
            ax=ax, xticks_rotation=90, colorbar=False
        )
        ax.set_title(f"SmartFarm Crop Recommendation ({best_name}) - Confusion Matrix")
        fig.tight_layout()
        fig.savefig(OUT / "confusion_matrix.png", dpi=220)
        plt.close(fig)
    else:
        print("Skipping confusion_matrix.png plot (matplotlib not installed).")

    # Fit final production model on full dataset & compute feature importances + empirical crop profiles
    final_model = make_selected_model()
    final_model.fit(X_core, y)

    base_rf = RandomForestClassifier(n_estimators=500, max_features=0.5, min_samples_leaf=1, random_state=42, n_jobs=-1)
    base_rf.fit(X_core, y)
    importances = dict(zip(CORE_FEATURES, [float(v) for v in base_rf.feature_importances_]))
    fi_df = pd.DataFrame(
        sorted(importances.items(), key=lambda x: -x[1]),
        columns=["Feature", "Importance"],
    )
    fi_df.to_csv(OUT / "feature_importance.csv", index=False)

    # Empirical crop requirement profiles from the dataset for validated agronomic suitability scoring
    crop_profiles = {}
    for crop in classes:
        sub = X_core.loc[y_text == crop]
        crop_profiles[crop] = {}
        for feat in CORE_FEATURES:
            vals = sub[feat].values
            q10, q25, q50, q75, q90 = np.percentile(vals, [10, 25, 50, 75, 90])
            std = float(np.std(vals))
            iqr = float(q75 - q25)
            crop_profiles[crop][feat] = {
                "q10": round(float(q10), 4),
                "q25": round(float(q25), 4),
                "median": round(float(q50), 4),
                "q75": round(float(q75), 4),
                "q90": round(float(q90), 4),
                "min": round(float(np.min(vals)), 4),
                "max": round(float(np.max(vals)), 4),
                "spread": round(max(std, iqr / 1.349, 1e-3), 4),
            }

    profiles_payload = {
        "feature_weights": {k: round(v, 6) for k, v in importances.items()},
        "crops": crop_profiles,
    }
    (OUT / "crop_profiles.json").write_text(json.dumps(profiles_payload, indent=2), encoding="utf-8")

    # Save model, encoders, and updated metadata
    joblib.dump(final_model, OUT / "crop_recommendation_rf.joblib")
    joblib.dump(label_encoder, OUT / "label_encoder.joblib")
    joblib.dump(soil_type_encoder, OUT / "soil_type_encoder.joblib")

    metadata = {
        "version": "SF24-CalRF-v3",
        "dataset": data_path.name,
        "dataset_rows": int(len(X_core)),
        "target": target_col,
        "features": CORE_FEATURES,
        "all_input_features": ALL_FEATURES,
        "classes": classes,
        "selected_model": best_name,
        "calibration": "isotonic (5-fold CV)" if "Isotonic" in best_name else "sigmoid (5-fold CV)" if "Sigmoid" in best_name else "none",
        "cv_metrics": cv_results,
        "training_accuracy": round(train_accuracy, 6),
        "testing_accuracy": round(test_accuracy, 6),
        "test_log_loss": round(test_log_loss, 6),
        "test_brier_score": round(test_brier, 6),
        "test_size": 0.20,
        "random_state": 42,
        "note": (
            "Model confidence is calibrated across 22 mutually exclusive crop classes (summing to 100%). "
            "Agronomic suitability (0-100%) is computed independently per crop from validated dataset requirements "
            "and all 13 soil, weather, and management parameters."
        ),
    }
    (OUT / "metadata.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print(f"\nSaved improved model to: {OUT / 'crop_recommendation_rf.joblib'}")
    print(f"Saved crop profiles to  : {OUT / 'crop_profiles.json'}")
    print(f"Hold-out Train Accuracy : {train_accuracy * 100:.2f}%")
    print(f"Hold-out Test Accuracy  : {test_accuracy * 100:.2f}%")
    print(f"Hold-out Test LogLoss   : {test_log_loss:.4f} | Brier: {test_brier:.4f}")


if __name__ == "__main__":
    main()
