from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from app.services.prediction_service import (
    get_cached_predictions,
    get_summary_stats,
    get_threats_data,
    get_user_aggregations
)

from app.schemas.prediction import (
    PredictionResponse,
    SummaryResponse,
    ThreatsResponse,
    UsersResponse,
    ExplanationResponse
)

from app.services.explanation_service import (
    get_user_day_explanation
)


router = APIRouter(
    prefix="/prediction",
    tags=["Prediction"]
)


@router.get(
    "/",
    response_model=PredictionResponse
)
def get_predictions(
    user: Optional[str] = Query(None, description="Optional user ID to filter predictions"),
    limit: int = Query(100, ge=1, le=10000),
    offset: int = Query(0, ge=0)
):
    try:
        df = get_cached_predictions()

        if user:
            df = df[df["user"] == user]

        threats = int((df["prediction"] == 1).sum())
        benign = int((df["prediction"] == 0).sum())

        sliced = df.iloc[offset:offset + limit]

        return {
            "total_records": len(df),
            "threats_detected": threats,
            "benign_records": benign,
            "results": sliced.to_dict(orient="records")
        }

    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction error: {str(e)}"
        )


@router.get(
    "/summary/",
    response_model=SummaryResponse
)
def get_summary():

    try:
        df = get_cached_predictions()

        return get_summary_stats(df)

    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Summary calculation error: {str(e)}"
        )


@router.get(
    "/threats/",
    response_model=ThreatsResponse
)
def get_threats(
    limit: int = Query(100, ge=1, le=10000),
    offset: int = Query(0, ge=0)
):

    try:
        df = get_cached_predictions()

        return get_threats_data(
            df,
            limit=limit,
            offset=offset
        )

    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Threats calculation error: {str(e)}"
        )


@router.get(
    "/users/",
    response_model=UsersResponse
)
def get_users(
    limit: int = Query(100, ge=1, le=10000),
    offset: int = Query(0, ge=0)
):

    try:
        df = get_cached_predictions()

        return get_user_aggregations(
            df,
            limit=limit,
            offset=offset
        )

    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"User aggregation error: {str(e)}"
        )


# =========================================================
# SHAP EXPLANATION ENDPOINT
# =========================================================

@router.get(
    "/{user}/{date}/explanation",
    response_model=ExplanationResponse
)
def get_explanation(
    user: str,
    date: str
):

    try:

        explanation = get_user_day_explanation(
            user=user,
            date=date
        )

        return explanation

    except ValueError as e:

        raise HTTPException(
            status_code=404,
            detail=str(e)
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Explanation generation failed: {str(e)}"
        )