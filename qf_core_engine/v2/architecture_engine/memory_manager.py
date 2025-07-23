"""Memory Manager - Store query/answer/feedback data"""

import json
import os
import time
from typing import Dict, List, Optional
from datetime import datetime

class MemoryManager:
    """Manage storage of interactions for self-training"""
    
    def __init__(self, storage_path: str = "qf_core_engine/v2/data"):
        self.storage_path = storage_path
        self.memory_file = os.path.join(storage_path, "memory.jsonl")
        self.feedback_file = os.path.join(storage_path, "feedback.jsonl")
        
        # Create storage directory if it doesn't exist
        os.makedirs(storage_path, exist_ok=True)
        
    def store_interaction(self, interaction: Dict) -> str:
        """Store query-answer interaction"""
        
        # Add metadata
        interaction_id = f"{int(time.time() * 1000)}"
        interaction["id"] = interaction_id
        interaction["timestamp"] = datetime.now().isoformat()
        
        # Write to memory file
        with open(self.memory_file, "a") as f:
            f.write(json.dumps(interaction) + "\n")
            
        return interaction_id
        
    def store_feedback(self, interaction_id: str, vote: str) -> bool:
        """Store user feedback"""
        
        feedback = {
            "interaction_id": interaction_id,
            "vote": vote,
            "timestamp": datetime.now().isoformat()
        }
        
        with open(self.feedback_file, "a") as f:
            f.write(json.dumps(feedback) + "\n")
            
        return True
        
    def get_recent_interactions(self, hours: int = 24) -> List[Dict]:
        """Get interactions from last N hours"""
        
        if not os.path.exists(self.memory_file):
            return []
            
        cutoff_time = time.time() - (hours * 3600)
        recent = []
        
        with open(self.memory_file, "r") as f:
            for line in f:
                try:
                    interaction = json.loads(line.strip())
                    # Parse timestamp
                    timestamp = datetime.fromisoformat(interaction["timestamp"]).timestamp()
                    if timestamp > cutoff_time:
                        recent.append(interaction)
                except:
                    continue
                    
        return recent
        
    def get_feedback_stats(self) -> Dict[str, int]:
        """Get feedback statistics"""
        
        if not os.path.exists(self.feedback_file):
            return {"up": 0, "down": 0}
            
        stats = {"up": 0, "down": 0}
        
        with open(self.feedback_file, "r") as f:
            for line in f:
                try:
                    feedback = json.loads(line.strip())
                    vote = feedback.get("vote", "").lower()
                    if vote in stats:
                        stats[vote] += 1
                except:
                    continue
                    
        return stats
        
    def get_interaction_by_id(self, interaction_id: str) -> Optional[Dict]:
        """Get specific interaction by ID"""
        
        if not os.path.exists(self.memory_file):
            return None
            
        with open(self.memory_file, "r") as f:
            for line in f:
                try:
                    interaction = json.loads(line.strip())
                    if interaction.get("id") == interaction_id:
                        return interaction
                except:
                    continue
                    
        return None
        
    def get_high_rated_interactions(self, min_score: float = 0.8) -> List[Dict]:
        """Get interactions with high feedback scores"""
        
        # Load all feedback
        feedback_map = {}
        if os.path.exists(self.feedback_file):
            with open(self.feedback_file, "r") as f:
                for line in f:
                    try:
                        fb = json.loads(line.strip())
                        interaction_id = fb.get("interaction_id")
                        vote = fb.get("vote", "").lower()
                        
                        if interaction_id not in feedback_map:
                            feedback_map[interaction_id] = {"up": 0, "down": 0}
                            
                        if vote in ["up", "down"]:
                            feedback_map[interaction_id][vote] += 1
                    except:
                        continue
                        
        # Calculate scores and filter
        high_rated = []
        
        for interaction_id, votes in feedback_map.items():
            total_votes = votes["up"] + votes["down"]
            if total_votes > 0:
                score = votes["up"] / total_votes
                if score >= min_score:
                    interaction = self.get_interaction_by_id(interaction_id)
                    if interaction:
                        interaction["feedback_score"] = score
                        high_rated.append(interaction)
                        
        return high_rated