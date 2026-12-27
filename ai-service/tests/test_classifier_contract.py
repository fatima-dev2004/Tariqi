from app.classifier import CATEGORY_LABELS, prompt_languages
from app.schemas import ClassifyRequest


def test_categories_match_the_backend_report_enum():
    assert set(CATEGORY_LABELS) == {
        "ACCIDENT", "EMBOUTEILLAGE", "TRAVAUX", "ROUTE_BLOQUEE", "DANGER", "AUTRE"
    }


def test_arabic_script_uses_arabic_hypotheses():
    assert prompt_languages("حادث سير بسبب حفرة") == ("ar",)


def test_latin_text_uses_both_supported_prompt_languages():
    assert prompt_languages("Accident sur la route") == ("fr", "en")


def test_request_trims_description():
    assert ClassifyRequest(description="  Route bloquée  ").description == "Route bloquée"
