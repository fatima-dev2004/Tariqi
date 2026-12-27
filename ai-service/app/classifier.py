from __future__ import annotations

from typing import Any

from .settings import MODEL_ID, MODEL_REVISION, MODEL_VERSION

CATEGORY_LABELS = {
    "ACCIDENT": {
        "label": "Accident",
        "fr": "un accident de la route ou une collision",
        "en": "a road accident or collision",
        "ar": "حادث سير أو اصطدام",
    },
    "EMBOUTEILLAGE": {
        "label": "Embouteillage",
        "fr": "un embouteillage ou une circulation fortement ralentie",
        "en": "a traffic jam or severely slowed traffic",
        "ar": "ازدحام مروري أو بطء شديد في حركة السير",
    },
    "TRAVAUX": {
        "label": "Travaux",
        "fr": "des travaux routiers ou une voie en chantier",
        "en": "road works or a lane under construction",
        "ar": "أشغال طريق أو مسار قيد الإصلاح",
    },
    "ROUTE_BLOQUEE": {
        "label": "Route bloquée",
        "fr": "une route bloquée ou fermée à la circulation",
        "en": "a blocked or closed road",
        "ar": "طريق مغلق أو مقطوع أمام حركة المرور",
    },
    "DANGER": {
        "label": "Danger routier",
        "fr": "un danger routier, un obstacle ou un nid-de-poule",
        "en": "a road hazard, obstacle, or pothole",
        "ar": "خطر على الطريق أو عائق أو حفرة",
    },
    "AUTRE": {
        "label": "Autre",
        "fr": "un autre problème lié à la mobilité urbaine",
        "en": "another urban mobility problem",
        "ar": "مشكلة أخرى متعلقة بالتنقل الحضري",
    },
}

HYPOTHESIS_TEMPLATES = {
    "fr": "Ce signalement décrit {}.",
    "en": "This report describes {}.",
    "ar": "هذا البلاغ يصف {}.",
}


def prompt_languages(text: str) -> tuple[str, ...]:
    """Arabic script gets Arabic hypotheses; Latin text is tested in French and English.

    Latin Darija has no validated language detector/data here; both prompts are used
    as a best-effort cross-lingual comparison and must not be treated as validated.
    """
    if any("\u0600" <= char <= "\u06ff" for char in text):
        return ("ar",)
    return ("fr", "en")


class ZeroShotReportClassifier:
    def __init__(self) -> None:
        from transformers import pipeline

        self._pipeline = pipeline(
            "zero-shot-classification",
            model=MODEL_ID,
            revision=MODEL_REVISION,
            device=-1,
            use_safetensors=True,
        )

    def classify(self, text: str) -> dict[str, Any]:
        languages = prompt_languages(text)
        scores_by_category: dict[str, list[float]] = {key: [] for key in CATEGORY_LABELS}
        for language in languages:
            candidates = [CATEGORY_LABELS[key][language] for key in CATEGORY_LABELS]
            result = self._pipeline(
                text,
                candidate_labels=candidates,
                hypothesis_template=HYPOTHESIS_TEMPLATES[language],
                multi_label=False,
            )
            label_to_score = dict(zip(result["labels"], result["scores"], strict=True))
            for category, labels in CATEGORY_LABELS.items():
                scores_by_category[category].append(float(label_to_score[labels[language]]))

        # Mean the French/English hypothesis variants for Latin-script input, then
        # renormalize to a relative ranking. These are not calibrated probabilities.
        means = {key: sum(values) / len(values) for key, values in scores_by_category.items()}
        total = sum(means.values())
        normalized = {key: (value / total if total else 1 / len(means)) for key, value in means.items()}
        ranked = sorted(normalized.items(), key=lambda item: item[1], reverse=True)
        winner, score = ranked[0]
        return {
            "recommendedCategory": winner,
            "categoryLabel": CATEGORY_LABELS[winner]["label"],
            "confidence": score,
            "alternatives": [
                {
                    "category": category,
                    "categoryLabel": CATEGORY_LABELS[category]["label"],
                    "score": category_score,
                }
                for category, category_score in ranked[1:4]
            ],
            "modelVersion": MODEL_VERSION,
            "scoreMeaning": "Score NLI normalisé entre catégories, non calibré et non évalué sur TARIQI.",
        }
