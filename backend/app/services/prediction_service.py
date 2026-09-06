import os
import sys
import pandas as pd

# Add backend directory to Python path
BACKEND_DIR = os.path.dirname(
    os.path.dirname(
        os.path.dirname(
            os.path.abspath(__file__)
        )
    )
)

if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)


from feature_engineering import load_activity_data
from predictor import predict_user_day


PROJECT_ROOT = os.path.dirname(BACKEND_DIR)

DATA_DIR = os.path.join(
    PROJECT_ROOT,
    "insider-threat-data"
)


def run_prediction():
    """
    Load activity data, generate features,
    and run XGBoost predictions.
    """

    logon_path = os.path.join(
        DATA_DIR,
        "logon.csv"
    )

    device_path = os.path.join(
        DATA_DIR,
        "device.csv"
    )

    file_path = os.path.join(
        DATA_DIR,
        "file.csv"
    )

    email_path = os.path.join(
        DATA_DIR,
        "email.csv"
    )

    logon_df = pd.read_csv(logon_path)
    device_df = pd.read_csv(device_path)
    file_df = pd.read_csv(file_path)
    email_df = pd.read_csv(email_path)

    events_df = load_activity_data(
        logon_df,
        device_df,
        file_df,
        email_df
    )

    predictions = predict_user_day(
        events_df
    )

    return predictions