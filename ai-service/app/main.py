from __future__ import annotations

import hmac
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException, status
from starlette.concurrency import run_in_threadpool

from .classifier import ZeroShotReportClassifier
from .schemas import ClassifyRequest, ClassifyResponse
from .settings import INTERNAL_TOKEN, MODEL_VERSION


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.classifier = None
    app.state.load_error = None
    try:
        app.state.classifier = ZeroShotReportClassifier()
    except Exception as exc:  # service health makes startup/model-download failure explicit
        app.state.load_error = type(exc).__name__
    yield


app = FastAPI(title="TARIQI Classification Service", version="0.1.0", lifespan=lifespan)


@app.get("/health")
async def health() -> dict[str, object]:
    ready = app.state.classifier is not None
    return {
        "status": "ready" if ready else "unavailable",
        "modelLoaded": ready,
        "modelVersion": MODEL_VERSION,
        "loadError": app.state.load_error,
    }


@app.post("/classify", response_model=ClassifyResponse)
async def classify(
    request: ClassifyRequest,
    x_internal_token: str | None = Header(default=None),
) -> dict[str, object]:
    if not INTERNAL_TOKEN or not x_internal_token or not hmac.compare_digest(x_internal_token, INTERNAL_TOKEN):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid service credentials")
    classifier = app.state.classifier
    if classifier is None:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Classifier model is unavailable")
    return await run_in_threadpool(classifier.classify, request.description)
