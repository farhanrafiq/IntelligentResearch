"""FastAPI routes for QF Core Engine v2"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional
import uvicorn
import asyncio

from .pipeline import QFCorePipeline

app = FastAPI(title="QF Core Engine v2", version="2.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize pipeline
pipeline = QFCorePipeline()

class AskRequest(BaseModel):
    query: str
    mode: str = "normal"
    context: Optional[str] = None
    
class AskResponse(BaseModel):
    answer: str
    bullets: List[str]
    sources: List[Dict]
    reasoning: List[str]
    contradictions: List[Dict]
    metadata: Dict

class FeedbackRequest(BaseModel):
    id: str
    vote: str  # "up" or "down"
    
@app.post("/qf-core/ask", response_model=AskResponse)
async def ask(request: AskRequest):
    """Process query through QF Core Engine v2"""
    try:
        result = await pipeline.process(request.query, request.mode)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
        
@app.post("/qf-core/feedback")
async def feedback(request: FeedbackRequest):
    """Record user feedback for self-training"""
    # This would be connected to the architecture engine
    return {"status": "recorded", "id": request.id}
    
@app.get("/qf-core/retrain")
async def retrain():
    """Trigger manual retraining cycle"""
    # This would trigger the architecture engine training
    return {"status": "training initiated"}
    
@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "engine": "QF Core v2"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8001)