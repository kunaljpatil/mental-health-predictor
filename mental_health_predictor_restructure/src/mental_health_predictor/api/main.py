from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from mental_health_predictor.api.routes import router

app = FastAPI(
    title="Mental Health Score Predictor API",
    description=(
        "Educational ML application that predicts a mental health score "
        "from lifestyle, academic, and social-media usage inputs."
    ),
    version="1.0.0",
)

# Keep the current cross-origin behavior so the existing hosted frontend works.
# For a production deployment, replace ["*"] with your actual frontend origin(s).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
