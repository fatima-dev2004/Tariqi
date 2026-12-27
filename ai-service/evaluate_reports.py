"""Compare a supervised TF-IDF baseline with the deployed multilingual zero-shot model.

Input must be a privacy-reviewed CSV with description,gold_category,reviewed_at.
Rows tagged as demo data are always excluded. The script uses a chronological holdout.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, classification_report, f1_score
from sklearn.pipeline import make_pipeline
from sklearn.svm import LinearSVC

from app.classifier import CATEGORY_LABELS, ZeroShotReportClassifier

CATEGORIES = list(CATEGORY_LABELS)
MIN_PER_CATEGORY = 10


def load_reviewed_data(path: Path) -> pd.DataFrame:
    frame = pd.read_csv(path)
    required = {"description", "gold_category", "reviewed_at"}
    missing = required - set(frame.columns)
    if missing:
        raise ValueError(f"Missing required curated-label columns: {', '.join(sorted(missing))}")
    frame["description"] = frame["description"].fillna("").astype(str).str.strip()
    frame["gold_category"] = frame["gold_category"].fillna("").astype(str).str.upper().str.strip()
    frame["reviewed_at"] = pd.to_datetime(frame["reviewed_at"], utc=True, errors="coerce")
    demo = frame["description"].str.contains(r"\[(?:DÉMO|DEMO)\]", case=False, regex=True)
    frame = frame.loc[~demo & frame["description"].ne("") & frame["reviewed_at"].notna()]
    frame = frame.loc[frame["gold_category"].isin(CATEGORIES)].sort_values("reviewed_at")
    counts = frame["gold_category"].value_counts().reindex(CATEGORIES, fill_value=0)
    insufficient = counts[counts < MIN_PER_CATEGORY]
    if not insufficient.empty:
        detail = ", ".join(f"{key}={value}" for key, value in insufficient.items())
        raise ValueError(f"Need at least {MIN_PER_CATEGORY} reviewed examples per category for this preliminary split; {detail}")
    return frame.reset_index(drop=True)


def chronological_split(frame: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    cut = max(1, int(len(frame) * 0.8))
    train, test = frame.iloc[:cut], frame.iloc[cut:]
    absent = set(CATEGORIES) - set(train["gold_category"]) | (set(CATEGORIES) - set(test["gold_category"]))
    if absent:
        raise ValueError(f"Chronological holdout lacks categories in train or test: {', '.join(sorted(absent))}")
    return train, test


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("dataset", type=Path, help="Curated CSV; no raw production export is created by this script")
    parser.add_argument("--output", type=Path, default=Path("classification-evaluation.json"))
    args = parser.parse_args()

    frame = load_reviewed_data(args.dataset)
    train, test = chronological_split(frame)
    baseline = make_pipeline(
        TfidfVectorizer(analyzer="char", ngram_range=(2, 5), min_df=2, max_features=250_000, sublinear_tf=True),
        LinearSVC(class_weight="balanced", random_state=42),
    )
    baseline.fit(train["description"], train["gold_category"])
    gold = test["gold_category"].tolist()
    baseline_predictions = baseline.predict(test["description"])

    zero_shot = ZeroShotReportClassifier()
    zero_shot_results = [zero_shot.classify(text) for text in test["description"]]
    zero_shot_predictions = [result["recommendedCategory"] for result in zero_shot_results]

    language_metrics = {}
    if "language" in test.columns:
        for language, subset in test.assign(
            baseline_prediction=baseline_predictions,
            zero_shot_prediction=zero_shot_predictions,
        ).groupby("language", dropna=False):
            label = str(language) if pd.notna(language) else "unknown"
            language_metrics[label] = {
                "rows": len(subset),
                "tfidfMacroF1": f1_score(subset["gold_category"], subset["baseline_prediction"], average="macro"),
                "zeroShotMacroF1": f1_score(subset["gold_category"], subset["zero_shot_prediction"], average="macro"),
            }

    result = {
        "testRows": len(test),
        "testStart": test["reviewed_at"].min().isoformat(),
        "testEnd": test["reviewed_at"].max().isoformat(),
        "trainingRows": len(train),
        "classCounts": frame["gold_category"].value_counts().to_dict(),
        "languageMetrics": language_metrics,
        "limitations": "Single chronological holdout; scores are preliminary, not a production accuracy claim.",
        "tfidfLinearSVC": {
            "accuracy": accuracy_score(gold, baseline_predictions),
            "macroF1": f1_score(gold, baseline_predictions, average="macro"),
            "perCategory": classification_report(gold, baseline_predictions, labels=CATEGORIES, output_dict=True, zero_division=0),
        },
        "multilingualZeroShot": {
            "modelVersion": zero_shot_results[0]["modelVersion"],
            "accuracy": accuracy_score(gold, zero_shot_predictions),
            "macroF1": f1_score(gold, zero_shot_predictions, average="macro"),
            "perCategory": classification_report(gold, zero_shot_predictions, labels=CATEGORIES, output_dict=True, zero_division=0),
        },
    }
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({key: value for key, value in result.items() if key not in {"tfidfLinearSVC", "multilingualZeroShot"}}, ensure_ascii=False, indent=2))
    print(f"Metrics written to {args.output}")


if __name__ == "__main__":
    main()
