# TARIQI report-classification service

This service returns a **human-reviewable category suggestion**, not a trained TARIQI classifier. It runs a multilingual NLI zero-shot model and reports relative candidate scores. The score is not calibrated confidence and no TARIQI accuracy has been measured.

## Model and language limits

- Default model: `MoritzLaurer/multilingual-MiniLMv2-L6-mnli-xnli`, MIT license, pinned by `TARIQI_CLASSIFIER_MODEL_REVISION` in `app/settings.py`.
- The pinned model's safetensors weights are about 428 MB; the complete repository contains more files and the CPU inference image/dependencies add further disk use.
- Model card lists Arabic, French, and English and describes multilingual NLI/zero-shot use. Moroccan Darija is not a separately listed/evaluated language. Arabic-script Darija uses Arabic hypotheses; Latin-script text is scored with French and English hypotheses. Darija performance is exploratory and must be measured on reviewed local examples.
- Severity is deliberately not classified.
- Only the report description is sent to this service. It does not receive JWTs, user identifiers, photos, coordinates, or stored report history.

## Run

`AI_INTERNAL_TOKEN` must match the Spring Boot setting. Download/cache the model before serving production traffic. `GET /health` reports whether the model loaded; `POST /classify` requires `X-Internal-Token` and a JSON body such as `{"description":"Une voie est fermée par des travaux"}`. Do not expose port 8000 publicly.

The backend exposes the authenticated public route `POST /api/reports/classify`. Its response includes `recommendedCategory`, `confidence`, `alternatives`, `modelVersion`, and `scoreMeaning`. Existing `POST /api/reports` remains unchanged. A suggestion failure must never prevent a report from being sent after the user selects a category.

## Data and evaluation

The repository contains only five explicitly marked demo reports. They are not used for training or evaluation. No real production database was reachable during implementation.

For a local CPU environment install PyTorch first (`pip install torch==2.6.0 --index-url https://download.pytorch.org/whl/cpu`), then the evaluator dependencies (`pip install -r requirements-eval.txt`). The evaluation script requires a privacy-reviewed CSV with `description,gold_category,reviewed_at`, where `gold_category` was independently reviewed (do not copy the user-entered category blindly). An optional `language` column enables macro-F1 by language/script. It excludes demo-prefixed descriptions, requires at least ten reviewed examples in every category for a preliminary chronological holdout, and compares character n-gram TF-IDF + class-balanced LinearSVC against this multilingual zero-shot model. This minimum is only a guard against a meaningless split; it does not establish statistical sufficiency or production readiness.

Example after preparing a permitted, de-identified curated file:

```shell
python evaluate_reports.py curated_reports.csv --output metrics.json
```

No metrics are shipped because no eligible real dataset is present. Collect reviewed examples across all six categories, including French, Modern Standard Arabic, Moroccan Darija in Arabic and Latin scripts, and English. Record independent reviewer labels and reviewed timestamps; retain no unnecessary personal data. Use a later-in-time test set and report per-language/per-category macro-F1, precision, recall, confusion matrix, and calibration before claiming model quality.
