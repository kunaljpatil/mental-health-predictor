# Architecture notes

## Responsibility boundaries

- `api/main.py`: creates the FastAPI application and registers middleware/routes.
- `api/routes.py`: translates HTTP requests into calls to the prediction service.
- `api/schemas.py`: defines and validates the API input/output contract.
- `services/prediction_service.py`: prepares inference input, calls the fitted ML pipeline, and returns the score.
- `config.py`: centralizes filesystem paths and country grouping configuration.
- `notebooks/`: experimentation and model development; not imported by the running API.
- `artifacts/`: serialized trained model used by inference.
- `frontend/`: browser presentation and API communication.

## Dependency direction

The API route depends on the prediction service and schemas. The prediction service depends on configuration and the fitted model artifact. The model-training notebook is a development workflow and is not a runtime dependency of the API.

Keep HTTP-specific code out of the prediction service so the model can later be reused from a CLI, batch job, or another API.
