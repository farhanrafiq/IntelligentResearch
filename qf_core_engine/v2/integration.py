"""Integration module for QF Core Engine v2 with Node.js backend"""

import asyncio
import json
from typing import Dict, Optional

try:
    from pipeline import QFCorePipeline
    from architecture_engine.memory_manager import MemoryManager
    from architecture_engine.training_loop import TrainingLoop
except ImportError:
    # Relative imports for when running as module
    from .pipeline import QFCorePipeline
    from .architecture_engine.memory_manager import MemoryManager
    from .architecture_engine.training_loop import TrainingLoop

# Global instances
pipeline = QFCorePipeline()
memory_manager = MemoryManager()
training_loop = TrainingLoop()

async def process_query(query: str, mode: str = "normal", context: Optional[str] = None) -> Dict:
    """Process query through QF Core Engine v2
    
    This is the main entry point for the Node.js backend
    """
    try:
        # Process through pipeline
        result = await pipeline.process(query, mode)
        
        # Store interaction for self-training
        interaction = {
            "query": query,
            "mode": mode,
            "answer": result["answer"],
            "sources": result["sources"],
            "metadata": result["metadata"]
        }
        
        interaction_id = memory_manager.store_interaction(interaction)
        result["interaction_id"] = interaction_id
        
        return result
        
    except Exception as e:
        return {
            "answer": f"An error occurred while processing your query: {str(e)}",
            "bullets": [],
            "sources": [],
            "reasoning": [f"Error: {str(e)}"],
            "contradictions": [],
            "metadata": {"error": True, "intent": "unknown"}
        }

def record_feedback(interaction_id: str, vote: str) -> bool:
    """Record user feedback for an interaction"""
    try:
        return memory_manager.store_feedback(interaction_id, vote)
    except:
        return False

def run_training_cycle() -> Dict:
    """Run a self-training cycle"""
    try:
        return training_loop.run_training_cycle()
    except Exception as e:
        return {"status": "error", "message": str(e)}

def get_training_status() -> Dict:
    """Get current training status"""
    try:
        should_retrain = training_loop.should_retrain()
        history = training_loop.get_training_history(limit=1)
        stats = memory_manager.get_feedback_stats()
        
        return {
            "should_retrain": should_retrain,
            "last_training": history[0] if history else None,
            "feedback_stats": stats,
            "total_interactions": len(memory_manager.get_recent_interactions(hours=24))
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

# Entry point for direct Python execution
if __name__ == "__main__":
    # Test the pipeline
    async def test():
        result = await process_query("What is machine learning?", mode="normal")
        print(json.dumps(result, indent=2))
        
    asyncio.run(test())