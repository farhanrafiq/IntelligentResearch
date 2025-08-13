"""FastAPI main application for Q-Eli S1 Normal Mode"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
from qf_core import runner, startup

# Initialize FastAPI app
app = FastAPI(title="Q-Eli S1 Normal Mode", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request model
class QueryRequest(BaseModel):
    query: str

# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize models on startup"""
    try:
        startup.warmup()
    except Exception as e:
        print(f"Warning: Model warmup failed: {e}")
        print("Models will be loaded on first request")

# Health endpoint
@app.get("/qf-core/health")
async def health():
    """Health check endpoint"""
    return startup.health()

# Main ask endpoint
@app.post("/qf-core/ask")
async def ask(request: QueryRequest):
    """
    Main endpoint for Q-Eli S1 Normal Mode
    Always returns HTTP 200 with structured JSON
    """
    try:
        response = await runner.handle(request.query)
        return JSONResponse(content=response, status_code=200)
    except Exception as e:
        # Never return 500, always return structured response
        return JSONResponse(
            content={
                "answer": "An unexpected error occurred. Please try again.",
                "bullets": [],
                "sources": [],
                "reasoning_summary": "Error during processing.",
                "confidence": 0.0,
                "error": str(e)[:100]
            },
            status_code=200
        )

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler - never return 500"""
    return JSONResponse(
        content={
            "answer": "An error occurred processing your request.",
            "bullets": [],
            "sources": [],
            "reasoning_summary": "Error encountered.",
            "confidence": 0.0,
            "error": str(exc)[:100]
        },
        status_code=200
    )

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)