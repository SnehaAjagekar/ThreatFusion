from fastapi import FastAPI

app = FastAPI(title="Insider Threat Platform")


@app.get("/health")
def health_check():
    return {"status": "healthy"}