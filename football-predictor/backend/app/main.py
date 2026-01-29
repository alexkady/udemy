from __future__ import annotations

from typing import List

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(title="Football Predictor API", version="1.0.0")


def get_model_state() -> dict:
    if not hasattr(app.state, "model_state"):
        app.state.model_state = {"trained": False, "avg_home": 0.0, "avg_away": 0.0}
    return app.state.model_state


class MatchRecord(BaseModel):
    home_goals: int = Field(..., ge=0)
    away_goals: int = Field(..., ge=0)


class TrainRequest(BaseModel):
    matches: List[MatchRecord]


class TrainResponse(BaseModel):
    trained: bool
    avg_home: float
    avg_away: float
    samples: int


class PredictRequest(BaseModel):
    home_team: str
    away_team: str


class PredictResponse(BaseModel):
    home_team: str
    away_team: str
    predicted_home_goals: float
    predicted_away_goals: float


class HealthResponse(BaseModel):
    status: str
    trained: bool


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    state = get_model_state()
    return HealthResponse(status="ok", trained=state["trained"])


@app.post("/train", response_model=TrainResponse)
def train(payload: TrainRequest) -> TrainResponse:
    if not payload.matches:
        avg_home = 0.0
        avg_away = 0.0
    else:
        avg_home = sum(match.home_goals for match in payload.matches) / len(payload.matches)
        avg_away = sum(match.away_goals for match in payload.matches) / len(payload.matches)
    state = get_model_state()
    state.update({"trained": True, "avg_home": avg_home, "avg_away": avg_away})
    return TrainResponse(
        trained=True,
        avg_home=avg_home,
        avg_away=avg_away,
        samples=len(payload.matches),
    )


@app.post("/predict", response_model=PredictResponse)
def predict(payload: PredictRequest) -> PredictResponse:
    state = get_model_state()
    avg_home = state["avg_home"]
    avg_away = state["avg_away"]
    return PredictResponse(
        home_team=payload.home_team,
        away_team=payload.away_team,
        predicted_home_goals=avg_home,
        predicted_away_goals=avg_away,
    )
