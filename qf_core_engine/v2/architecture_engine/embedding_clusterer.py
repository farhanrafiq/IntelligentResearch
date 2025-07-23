"""Embedding Clusterer - Cluster similar queries"""

from typing import List, Dict, Tuple
import numpy as np
from collections import Counter
import re

class EmbeddingClusterer:
    """Cluster queries using simple text similarity (no external models)"""
    
    def __init__(self):
        self.stop_words = {
            'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
            'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
            'to', 'was', 'will', 'with', 'what', 'when', 'where', 'who', 'why'
        }
        
    def cluster_queries(self, interactions: List[Dict]) -> List[Dict[str, any]]:
        """Cluster similar queries"""
        
        if not interactions:
            return []
            
        # Extract queries and preprocess
        queries = []
        for inter in interactions:
            query = inter.get("query", "").lower()
            tokens = self._tokenize(query)
            queries.append({
                "id": inter.get("id"),
                "query": query,
                "tokens": tokens,
                "interaction": inter
            })
            
        # Simple clustering based on common tokens
        clusters = self._simple_clustering(queries)
        
        # Analyze clusters
        cluster_analysis = []
        for cluster_id, cluster_queries in enumerate(clusters):
            if len(cluster_queries) >= 2:  # Only analyze clusters with 2+ queries
                analysis = self._analyze_cluster(cluster_queries)
                analysis["cluster_id"] = cluster_id
                cluster_analysis.append(analysis)
                
        return cluster_analysis
        
    def _tokenize(self, text: str) -> List[str]:
        """Tokenize and clean text"""
        tokens = re.findall(r'\b\w+\b', text.lower())
        return [t for t in tokens if t not in self.stop_words and len(t) > 2]
        
    def _simple_clustering(self, queries: List[Dict]) -> List[List[Dict]]:
        """Simple clustering based on token overlap"""
        
        clusters = []
        used = set()
        
        for i, q1 in enumerate(queries):
            if i in used:
                continue
                
            cluster = [q1]
            used.add(i)
            
            # Find similar queries
            for j, q2 in enumerate(queries[i+1:], i+1):
                if j not in used:
                    similarity = self._calculate_similarity(q1["tokens"], q2["tokens"])
                    if similarity > 0.5:  # Threshold
                        cluster.append(q2)
                        used.add(j)
                        
            clusters.append(cluster)
            
        return clusters
        
    def _calculate_similarity(self, tokens1: List[str], tokens2: List[str]) -> float:
        """Calculate Jaccard similarity between token sets"""
        
        if not tokens1 or not tokens2:
            return 0.0
            
        set1 = set(tokens1)
        set2 = set(tokens2)
        
        intersection = len(set1.intersection(set2))
        union = len(set1.union(set2))
        
        return intersection / union if union > 0 else 0.0
        
    def _analyze_cluster(self, cluster_queries: List[Dict]) -> Dict:
        """Analyze a cluster of queries"""
        
        # Extract common tokens
        all_tokens = []
        for q in cluster_queries:
            all_tokens.extend(q["tokens"])
            
        token_freq = Counter(all_tokens)
        common_tokens = [token for token, count in token_freq.most_common(5) 
                        if count >= len(cluster_queries) * 0.5]
        
        # Analyze intents
        intents = []
        for q in cluster_queries:
            intent = q["interaction"].get("metadata", {}).get("intent", "unknown")
            intents.append(intent)
            
        intent_freq = Counter(intents)
        
        # Calculate average feedback score
        feedback_scores = []
        for q in cluster_queries:
            score = q["interaction"].get("feedback_score", 0.5)
            feedback_scores.append(score)
            
        avg_feedback = np.mean(feedback_scores) if feedback_scores else 0.5
        
        return {
            "size": len(cluster_queries),
            "common_tokens": common_tokens,
            "dominant_intent": intent_freq.most_common(1)[0][0] if intent_freq else "unknown",
            "average_feedback": avg_feedback,
            "sample_queries": [q["query"] for q in cluster_queries[:3]],
            "pattern": self._identify_pattern(common_tokens, intent_freq.most_common(1)[0][0])
        }
        
    def _identify_pattern(self, common_tokens: List[str], intent: str) -> str:
        """Identify query pattern"""
        
        if intent == "definition" and any(t in ["what", "define"] for t in common_tokens):
            return "definitional_query"
        elif intent == "procedural" and "how" in common_tokens:
            return "how_to_query"
        elif intent == "comparison" and any(t in ["compare", "versus", "vs"] for t in common_tokens):
            return "comparison_query"
        elif intent == "math" and any(t in ["calculate", "solve"] for t in common_tokens):
            return "mathematical_query"
        else:
            return "general_query"