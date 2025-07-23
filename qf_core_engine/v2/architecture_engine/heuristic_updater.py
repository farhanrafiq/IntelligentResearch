"""Heuristic Updater - Update reasoning heuristics"""

from typing import Dict, List, Tuple
from collections import Counter, defaultdict
import statistics

class HeuristicUpdater:
    """Update heuristics based on performance patterns"""
    
    def __init__(self):
        self.current_heuristics = {
            "source_weights": {
                "wikipedia.org": 0.9,
                "arxiv.org": 0.85,
                "edu": 0.8,
                "gov": 0.8,
                "nature.com": 0.85,
                "ieee.org": 0.85,
                "default": 0.5
            },
            "response_lengths": {
                "definition": 200,
                "procedural": 500,
                "comparison": 400,
                "factual": 150,
                "analysis": 600
            },
            "confidence_thresholds": {
                "math": 0.95,
                "logic": 0.9,
                "definition": 0.8,
                "default": 0.7
            }
        }
        
    def update_heuristics(self, clusters: List[Dict], high_rated: List[Dict], 
                         all_interactions: List[Dict]) -> List[Dict]:
        """Update heuristics based on patterns"""
        
        updates = []
        
        # Update source reliability
        source_updates = self._update_source_weights(high_rated, all_interactions)
        updates.extend(source_updates)
        
        # Update optimal response lengths
        length_updates = self._update_response_lengths(high_rated)
        updates.extend(length_updates)
        
        # Update confidence thresholds
        confidence_updates = self._update_confidence_thresholds(clusters)
        updates.extend(confidence_updates)
        
        # Pattern-specific updates
        pattern_updates = self._update_pattern_heuristics(clusters)
        updates.extend(pattern_updates)
        
        return updates
        
    def _update_source_weights(self, high_rated: List[Dict], 
                              all_interactions: List[Dict]) -> List[Dict]:
        """Update source reliability weights"""
        
        updates = []
        
        # Analyze source performance
        source_scores = defaultdict(list)
        
        for interaction in all_interactions:
            sources = interaction.get("sources", [])
            feedback_score = interaction.get("feedback_score", 0.5)
            
            for source in sources:
                domain = source.get("domain", "")
                if domain:
                    source_scores[domain].append(feedback_score)
                    
        # Calculate new weights
        for domain, scores in source_scores.items():
            if len(scores) >= 5:  # Need sufficient data
                avg_score = statistics.mean(scores)
                current_weight = self._get_source_weight(domain)
                
                # Adjust weight based on performance
                adjustment = (avg_score - 0.5) * 0.2  # Scale adjustment
                new_weight = max(0.1, min(1.0, current_weight + adjustment))
                
                if abs(adjustment) > 0.05:  # Significant change
                    updates.append({
                        "type": "source_weight",
                        "source": domain,
                        "old_weight": current_weight,
                        "new_weight": new_weight,
                        "adjustment": adjustment,
                        "sample_size": len(scores)
                    })
                    
                    # Update heuristic
                    self.current_heuristics["source_weights"][domain] = new_weight
                    
        return updates
        
    def _update_response_lengths(self, high_rated: List[Dict]) -> List[Dict]:
        """Update optimal response lengths by intent"""
        
        updates = []
        
        # Group by intent
        intent_lengths = defaultdict(list)
        
        for interaction in high_rated:
            intent = interaction.get("metadata", {}).get("intent", "unknown")
            response = interaction.get("answer", "")
            intent_lengths[intent].append(len(response))
            
        # Calculate optimal lengths
        for intent, lengths in intent_lengths.items():
            if len(lengths) >= 3:
                optimal_length = int(statistics.median(lengths))
                current_length = self.current_heuristics["response_lengths"].get(intent, 300)
                
                if abs(optimal_length - current_length) > 50:
                    updates.append({
                        "type": "response_length",
                        "intent": intent,
                        "old_length": current_length,
                        "optimal_length": optimal_length,
                        "sample_size": len(lengths)
                    })
                    
                    self.current_heuristics["response_lengths"][intent] = optimal_length
                    
        return updates
        
    def _update_confidence_thresholds(self, clusters: List[Dict]) -> List[Dict]:
        """Update confidence thresholds based on cluster performance"""
        
        updates = []
        
        # Analyze confidence by intent
        intent_confidence = defaultdict(list)
        
        for cluster in clusters:
            intent = cluster.get("dominant_intent", "unknown")
            avg_feedback = cluster.get("average_feedback", 0.5)
            size = cluster.get("size", 0)
            
            if size >= 3:
                # Higher feedback should correlate with higher confidence threshold
                suggested_confidence = 0.5 + (avg_feedback * 0.5)
                intent_confidence[intent].append(suggested_confidence)
                
        # Update thresholds
        for intent, confidences in intent_confidence.items():
            if confidences:
                new_threshold = statistics.mean(confidences)
                current_threshold = self.current_heuristics["confidence_thresholds"].get(intent, 0.7)
                
                if abs(new_threshold - current_threshold) > 0.1:
                    updates.append({
                        "type": "confidence_threshold",
                        "intent": intent,
                        "old_threshold": current_threshold,
                        "new_threshold": round(new_threshold, 2)
                    })
                    
                    self.current_heuristics["confidence_thresholds"][intent] = round(new_threshold, 2)
                    
        return updates
        
    def _update_pattern_heuristics(self, clusters: List[Dict]) -> List[Dict]:
        """Update heuristics for specific query patterns"""
        
        updates = []
        
        # Analyze successful patterns
        for cluster in clusters:
            pattern = cluster.get("pattern", "")
            avg_feedback = cluster.get("average_feedback", 0.5)
            size = cluster.get("size", 0)
            
            if size >= 5 and avg_feedback >= 0.8:
                # This is a successful pattern
                common_tokens = cluster.get("common_tokens", [])
                
                updates.append({
                    "type": "successful_pattern",
                    "pattern": pattern,
                    "keywords": common_tokens,
                    "performance": avg_feedback,
                    "recommendation": f"Prioritize {pattern} with keywords: {', '.join(common_tokens[:3])}"
                })
                
        return updates
        
    def _get_source_weight(self, domain: str) -> float:
        """Get current weight for source domain"""
        
        weights = self.current_heuristics["source_weights"]
        
        # Check exact match
        if domain in weights:
            return weights[domain]
            
        # Check domain endings
        for key, weight in weights.items():
            if domain.endswith(key):
                return weight
                
        return weights["default"]
        
    def get_current_heuristics(self) -> Dict:
        """Get current heuristic values"""
        return self.current_heuristics.copy()
        
    def save_heuristics(self, filepath: str):
        """Save heuristics to file"""
        import json
        
        with open(filepath, "w") as f:
            json.dump(self.current_heuristics, f, indent=2)
            
    def load_heuristics(self, filepath: str):
        """Load heuristics from file"""
        import json
        import os
        
        if os.path.exists(filepath):
            with open(filepath, "r") as f:
                self.current_heuristics = json.load(f)