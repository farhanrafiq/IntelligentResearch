"""
FastAPI server for QF Core Engine
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import uvicorn
from datetime import datetime

from qf_core_engine import QFCoreEngine
from thinker import Thinker

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="QF Core Engine API", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the core engine
engine = QFCoreEngine()
thinker = Thinker()

# Request/Response models
class QueryRequest(BaseModel):
    query: str
    session_id: Optional[str] = None
    
class QueryResponse(BaseModel):
    answer: str
    bullets: List[str]
    sources: List[Dict[str, Any]]
    contradictions: List[Dict[str, str]]
    intent: Optional[Dict[str, Any]] = None
    timestamp: str

class FeedbackRequest(BaseModel):
    query_id: str
    feedback: str  # "positive" or "negative"
    details: Optional[str] = None

# API Routes
@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "engine": "QF Core Engine v1.0"}

@app.post("/qf-core/ask", response_model=QueryResponse)
async def ask_question(request: QueryRequest):
    """Process a query and return ChatGPT-style response with sources"""
    try:
        logger.info(f"Received query: {request.query}")
        
        # First try advanced thinking
        thinking_result = thinker.think(request.query)
        
        if thinking_result and thinking_result.get('response') and thinking_result.get('confidence', 0) > 0.8:
            # Return direct thinking result
            logger.info(f"Using thinking result with confidence {thinking_result['confidence']}")
            return QueryResponse(
                answer=thinking_result['response'],
                bullets=[f"Answered using {thinking_result.get('reasoning_type', 'reasoning')}"],
                sources=[],
                contradictions=[],
                intent=thinking_result.get('intent'),
                timestamp=str(datetime.now())
            )
        
        # Process with regular engine if thinking didn't provide high-confidence answer
        result = await engine.process_query(request.query)
        
        return QueryResponse(**result)
        
    except Exception as e:
        logger.error(f"Error processing query: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/qf-core/feedback")
async def submit_feedback(request: FeedbackRequest):
    """Submit feedback for self-learning"""
    try:
        engine.add_feedback(request.query_id, request.feedback)
        return {"status": "success", "message": "Feedback recorded"}
    except Exception as e:
        logger.error(f"Error recording feedback: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/qf-core/stats")
async def get_stats():
    """Get engine statistics"""
    return {
        "total_queries": len(engine.query_history),
        "total_feedback": len(engine.feedback_data),
        "engine_version": "1.0.0"
    }

if __name__ == "__main__":
    # Run the server
    uvicorn.run(app, host="0.0.0.0", port=8001)