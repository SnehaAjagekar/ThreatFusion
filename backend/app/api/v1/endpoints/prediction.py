
from fastapi import APIRouter, HTTPException

from app.services.prediction_service import run_prediction
from app.schemas.prediction import PredictionResponse


router = APIRouter(
    prefix="/prediction",
    tags=["Prediction"]
)


@router.get(
    "/",
    response_model=PredictionResponse
)
def get_predictions(
    limit: int = 100,
    offset: int = 0
):

    try:

        predictions = run_prediction()

        threats = int(
            (predictions["prediction"] == 1).sum()
        )

        benign = int(
            (predictions["prediction"] == 0).sum()
        )

        # Slice results for response performance
        sliced_results = predictions.iloc[offset: offset + limit].copy() if limit > 0 else predictions.copy()

        sliced_results["date"] = (
            sliced_results["date"]
            .astype(str)
        )

        return {
            "total_records": len(predictions),
            "threats_detected": threats,
            "benign_records": benign,
            "results": sliced_results.to_dict(
                orient="records"
            )
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

