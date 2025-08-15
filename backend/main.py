"""
Q-Eli S1 Normal Mode - Production Backend
FastAPI application with complete agent orchestration
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import asyncio
import logging
from datetime import datetime

# Import core modules
from backend.qf_core.runner import NormalModeRunner
from backend.qf_core.startup import initialize_models, health_check
from backend.jobs.scheduler import JobScheduler

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="Q-Eli S1 Normal Mode", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global instances
runner: Optional[NormalModeRunner] = None
scheduler: Optional[JobScheduler] = None

# Request/Response models
class AskRequest(BaseModel):
    query: str
    roles: Optional[List[str]] = None
    worldview: Optional[str] = None
    sliders: Optional[Dict[str, float]] = Field(default_factory=lambda: {
        "ethics": 0.5,
        "emotion": 0.5,
        "aggression": 0.3,
        "logic_depth": 0.7
    })

class AskResponse(BaseModel):
    answer: str
    bullets: List[str]
    sources: List[Dict[str, str]]
    reasoning_summary: str
    confidence: float
    replay_timeline: List[Dict[str, str]]
    bias_disclosure: Optional[str]
    used_roles: List[str]
    error: Optional[str] = None

class SaveJobRequest(BaseModel):
    query: str
    cron: str
    roles: Optional[List[str]] = None

@app.on_event("startup")
async def startup_event():
    """Initialize models and systems on startup"""
    global runner, scheduler
    
    logger.info("Initializing Q-Eli S1 Normal Mode...")
    
    # Initialize models
    await initialize_models()
    
    # Create runner instance
    runner = NormalModeRunner()
    
    # Initialize scheduler
    scheduler = JobScheduler()
    scheduler.start()
    
    logger.info("Q-Eli S1 Normal Mode ready!")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    global scheduler
    if scheduler:
        scheduler.stop()

@app.post("/qf-core/ask", response_model=AskResponse)
async def ask_endpoint(request: AskRequest):
    """
    Main endpoint for Q-Eli S1 Normal Mode
    Processes queries with agent orchestration
    """
    global runner
    
    if not runner:
        return AskResponse(
            answer="System initializing, please try again.",
            bullets=[],
            sources=[],
            reasoning_summary="System not ready",
            confidence=0.0,
            replay_timeline=[],
            bias_disclosure=None,
            used_roles=[],
            error="System not initialized"
        )
    
    try:
        # Process query through runner
        result = await runner.process(
            query=request.query,
            roles=request.roles,
            worldview=request.worldview,
            sliders=request.sliders
        )
        
        return AskResponse(**result)
        
    except Exception as e:
        logger.error(f"Error processing query: {str(e)}")
        return AskResponse(
            answer="An error occurred while processing your query.",
            bullets=[],
            sources=[],
            reasoning_summary="Processing error",
            confidence=0.0,
            replay_timeline=[{"stage": "error", "note": str(e)}],
            bias_disclosure=None,
            used_roles=[],
            error=str(e)
        )

@app.get("/qf-core/health")
async def health_endpoint():
    """Health check endpoint"""
    status = await health_check()
    return status

@app.post("/qf-core/save-job")
async def save_job_endpoint(request: SaveJobRequest):
    """Schedule a query to run periodically"""
    global scheduler
    
    if not scheduler:
        raise HTTPException(status_code=503, detail="Scheduler not initialized")
    
    job_id = scheduler.add_job(
        query=request.query,
        cron=request.cron,
        roles=request.roles
    )
    
    return {
        "job_id": job_id,
        "status": "scheduled",
        "cron": request.cron
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)