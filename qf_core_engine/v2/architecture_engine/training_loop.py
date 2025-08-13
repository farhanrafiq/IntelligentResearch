"""Training Loop - Self-training orchestration"""

import time
import json
from typing import Dict, List, Optional, Any
from datetime import datetime

from .memory_manager import MemoryManager
from .embedding_clusterer import EmbeddingClusterer
from .heuristic_updater import HeuristicUpdater

class TrainingLoop:
    """Orchestrate self-training cycles"""
    
    def __init__(self):
        self.memory_manager = MemoryManager()
        self.embedding_clusterer = EmbeddingClusterer()
        self.heuristic_updater = HeuristicUpdater()
        
        self.training_log = "qf_core_engine/v2/data/training_log.jsonl"
        
    def run_training_cycle(self) -> Dict[str, Any]:
        """Run complete training cycle"""
        
        start_time = time.time()
        
        # Step 1: Get recent interactions
        recent_interactions = self.memory_manager.get_recent_interactions(hours=24)
        
        if not recent_interactions:
            return {
                "status": "no_data",
                "message": "No recent interactions to train on",
                "duration": time.time() - start_time
            }
            
        # Step 2: Cluster similar queries
        clusters = self.embedding_clusterer.cluster_queries(recent_interactions)
        
        # Step 3: Get high-rated interactions
        high_rated = self.memory_manager.get_high_rated_interactions(min_score=0.8)
        
        # Step 4: Update heuristics based on patterns
        heuristic_updates = self.heuristic_updater.update_heuristics(
            clusters, high_rated, recent_interactions
        )
        
        # Step 5: Generate insights
        insights = self._generate_insights(clusters, high_rated, heuristic_updates)
        
        # Step 6: Log training results
        training_result = {
            "timestamp": datetime.now().isoformat(),
            "interactions_processed": len(recent_interactions),
            "clusters_found": len(clusters),
            "high_rated_count": len(high_rated),
            "heuristic_updates": len(heuristic_updates),
            "insights": insights,
            "duration": time.time() - start_time
        }
        
        # Save training log
        with open(self.training_log, "a") as f:
            f.write(json.dumps(training_result) + "\n")
            
        return training_result
        
    def _generate_insights(self, clusters: List[Dict], high_rated: List[Dict], 
                          heuristic_updates: List[Dict]) -> List[str]:
        """Generate actionable insights from training"""
        
        insights = []
        
        # Cluster insights
        for cluster in clusters:
            if cluster["size"] >= 3:
                pattern = cluster["pattern"]
                avg_feedback = cluster["average_feedback"]
                
                if avg_feedback >= 0.8:
                    insights.append(f"High-performing {pattern} pattern detected with {avg_feedback:.0%} satisfaction")
                elif avg_feedback < 0.5:
                    insights.append(f"Low-performing {pattern} pattern needs improvement ({avg_feedback:.0%} satisfaction)")
                    
        # Intent performance insights
        intent_performance = {}
        for interaction in high_rated:
            intent = interaction.get("metadata", {}).get("intent", "unknown")
            if intent not in intent_performance:
                intent_performance[intent] = []
            intent_performance[intent].append(interaction.get("feedback_score", 0.5))
            
        for intent, scores in intent_performance.items():
            avg_score = sum(scores) / len(scores) if scores else 0
            if avg_score >= 0.9:
                insights.append(f"{intent.capitalize()} queries performing excellently ({avg_score:.0%} positive)")
                
        # Heuristic insights
        for update in heuristic_updates:
            if update["type"] == "source_weight" and update["adjustment"] > 0.1:
                insights.append(f"Source {update['source']} reliability increased by {update['adjustment']:.0%}")
            elif update["type"] == "response_length" and update["optimal_length"]:
                insights.append(f"Optimal response length for {update['intent']}: {update['optimal_length']} chars")
                
        return insights[:5]  # Limit to top 5 insights
        
    def get_training_history(self, limit: int = 10) -> List[Dict]:
        """Get recent training history"""
        
        history = []
        
        try:
            with open(self.training_log, "r") as f:
                lines = f.readlines()
                for line in lines[-limit:]:
                    history.append(json.loads(line.strip()))
        except:
            pass
            
        return history
        
    def should_retrain(self) -> bool:
        """Determine if retraining is needed"""
        
        # Get last training time
        history = self.get_training_history(limit=1)
        
        if not history:
            return True  # Never trained
            
        last_training = history[0]
        last_timestamp = datetime.fromisoformat(last_training["timestamp"])
        hours_since = (datetime.now() - last_timestamp).total_seconds() / 3600
        
        # Retrain if:
        # 1. More than 6 hours since last training
        # 2. More than 100 new interactions
        recent_count = len(self.memory_manager.get_recent_interactions(hours=1))
        
        return hours_since > 6 or recent_count > 100