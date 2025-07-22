"""FastAPI server for QF Core Engine"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
import logging
import uvicorn

from qf_core_engine import get_engine
from config import API_PREFIX

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="QF Core Engine API",
    description="Independent AI Engine for QuantaFONS AI - 'Every Brain. One Interface.'",
    version="1.0.0",
    docs_url=f"{API_PREFIX}/docs",
    redoc_url=f"{API_PREFIX}/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request/Response models
class AskRequest(BaseModel):
    query: str
    session_id: Optional[str] = None

class Source(BaseModel):
    url: str
    title: str
    relevance_score: float
    snippet: str

class Contradiction(BaseModel):
    statement1: str
    source1: str
    statement2: str
    source2: str
    similarity: float

class AskResponse(BaseModel):
    session_id: str
    query: str
    summary: str
    key_facts: List[str]
    sources: List[Source]
    contradictions: List[Contradiction]
    cached: bool
    confidence: float

class FeedbackRequest(BaseModel):
    session_id: str
    feedback_type: str  # 'positive' or 'negative'
    comment: Optional[str] = None

class FeedbackResponse(BaseModel):
    status: str
    message: str
    session_id: str

# Initialize engine
engine = get_engine()

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "engine": "QF Core Engine",
        "tagline": "Every Brain. One Interface.",
        "status": "operational",
        "endpoints": {
            "ask": f"{API_PREFIX}/ask",
            "feedback": f"{API_PREFIX}/feedback",
            "train": f"{API_PREFIX}/train",
            "stats": f"{API_PREFIX}/stats"
        }
    }

@app.post(f"{API_PREFIX}/ask", response_model=AskResponse)
async def ask(request: AskRequest):
    """Process a user query"""
    try:
        result = await engine.ask(
            query=request.query,
            session_id=request.session_id
        )
        return result
    except Exception as e:
        logger.error(f"Error in ask endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post(f"{API_PREFIX}/feedback", response_model=FeedbackResponse)
async def feedback(request: FeedbackRequest):
    """Submit feedback for a query response"""
    try:
        if request.feedback_type not in ['positive', 'negative']:
            raise ValueError("feedback_type must be 'positive' or 'negative'")
        
        result = engine.feedback(
            session_id=request.session_id,
            feedback_type=request.feedback_type,
            comment=request.comment
        )
        
        if 'error' in result:
            raise HTTPException(status_code=400, detail=result['error'])
        
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error in feedback endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post(f"{API_PREFIX}/train")
async def train():
    """Manually trigger training cycle"""
    try:
        result = engine.train()
        return result
    except Exception as e:
        logger.error(f"Error in train endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.get(f"{API_PREFIX}/stats")
async def stats():
    """Get engine statistics"""
    try:
        return engine.get_stats()
    except Exception as e:
        logger.error(f"Error in stats endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.on_event("startup")
async def startup_event():
    """Initialize engine on startup"""
    logger.info("QF Core Engine API starting up...")
    logger.info("No external LLMs required - fully independent AI!")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("QF Core Engine API shutting down...")

if __name__ == "__main__":
    # Run the server
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000,
        log_level="info"
    )