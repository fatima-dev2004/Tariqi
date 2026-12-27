from pydantic import BaseModel, Field, field_validator


class ClassifyRequest(BaseModel):
    description: str = Field(min_length=3, max_length=1000)

    @field_validator("description")
    @classmethod
    def description_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("description must not be blank")
        return value.strip()


class CategoryAlternative(BaseModel):
    category: str
    categoryLabel: str
    score: float = Field(ge=0, le=1)


class ClassifyResponse(BaseModel):
    recommendedCategory: str
    categoryLabel: str
    confidence: float = Field(ge=0, le=1)
    alternatives: list[CategoryAlternative]
    modelVersion: str
    scoreMeaning: str
