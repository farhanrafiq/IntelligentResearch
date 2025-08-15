"""
Startup - Model initialization and health checks
"""

import logging
import asyncio
from typing import Dict, Any

logger = logging.getLogger(__name__)

# Global model cache
models_loaded = False

async def initialize_models():
    """Initialize all required models and systems"""
    global models_loaded
    
    if models_loaded:
        return
    
    logger.info("Initializing Q-Eli S1 models...")
    
    try:
        # Initialize components (in production, this would load actual models)
        # For now, we're using lightweight alternatives
        
        # Verify imports
        import duckduckgo_search
        import httpx
        import trafilatura
        import bs4
        import sklearn
        import sympy
        import numpy
        
        logger.info("Core dependencies verified")
        
        # Warm up search
        from backend.qf_core.search import WebSearcher
        searcher = WebSearcher()
        
        # Test search capability
        test_results = await searcher.search("test", max_results=1)
        logger.info(f"Search test: {'OK' if test_results else 'FAILED'}")
        
        models_loaded = True
        logger.info("Q-Eli S1 models initialized successfully")
        
    except Exception as e:
        logger.error(f"Failed to initialize models: {str(e)}")
        raise

async def health_check() -> Dict[str, Any]:
    """Perform health check on all systems"""
    
    status = {
        "status": "ok",
        "retriever": "unknown",
        "summarizer": "unknown",
        "reasoner": "unknown",
        "agents": []
    }
    
    try:
        # Check retriever (search)
        from backend.qf_core.search import WebSearcher
        searcher = WebSearcher()
        status["retriever"] = "ok"
    except:
        status["retriever"] = "error"
    
    try:
        # Check summarizer
        from backend.qf_core.summarize import Summarizer
        summarizer = Summarizer()
        status["summarizer"] = "ok"
    except:
        status["summarizer"] = "error"
    
    try:
        # Check reasoner
        from backend.qf_core.reason import Reasoner
        reasoner = Reasoner()
        status["reasoner"] = "ok"
    except:
        status["reasoner"] = "error"
    
    # Check agents
    agent_list = ["researcher", "strategist", "evaluator", "uiux", "dev", "creative"]
    for agent in agent_list:
        try:
            # Just check if agent can be imported
            if agent == "researcher":
                from backend.agents.researcher import ResearcherAgent
            elif agent == "strategist":
                from backend.agents.strategist import StrategistAgent
            elif agent == "evaluator":
                from backend.agents.evaluator import EvaluatorAgent
            elif agent == "uiux":
                from backend.agents.uiux import UIUXAgent
            elif agent == "dev":
                from backend.agents.dev import DeveloperAgent
            elif agent == "creative":
                from backend.agents.creative import CreativeAgent
            
            status["agents"].append(agent)
        except:
            pass
    
    # Overall status
    if status["retriever"] == "error" or status["summarizer"] == "error" or status["reasoner"] == "error":
        status["status"] = "degraded"
    
    if not status["agents"]:
        status["status"] = "error"
    
    return status