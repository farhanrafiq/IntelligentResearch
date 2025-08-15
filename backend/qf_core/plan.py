"""
Intent Planner - Analyzes query intent and determines processing strategy
"""

import re
from typing import Dict, Optional, List, Any

class IntentPlanner:
    """Analyzes query intent and plans processing strategy"""
    
    def __init__(self):
        # Definition/factual intent patterns
        self.definition_patterns = [
            r'^(what|who|when|where)\s+is\b',
            r'^define\b',
            r'^(explain|describe)\b'
        ]
        
        # Math/logic patterns
        self.math_patterns = [
            r'\b(calculate|compute|solve|evaluate)\b',
            r'\b\d+[\+\-\*\/]\d+\b',
            r'\b(equation|formula|derivative|integral)\b'
        ]
        
        self.logic_patterns = [
            r'\b(if|then|therefore|because|implies)\b',
            r'\b(premise|conclusion|argument|proof)\b'
        ]
    
    async def analyze(
        self,
        query: str,
        worldview: Optional[str] = None,
        sliders: Optional[Dict[str, float]] = None
    ) -> Dict[str, Any]:
        """
        Analyze query intent and create processing plan
        """
        query_lower = query.lower()
        
        # Detect intent type
        intent_type = self._detect_intent(query_lower)
        
        # Determine retrieval requirements
        retrieval_required = True
        min_sources = 3
        search_count = 15
        
        if intent_type == "definition":
            min_sources = 3
            search_count = 20
        elif intent_type == "analysis":
            min_sources = 5
            search_count = 25
        elif intent_type == "math":
            retrieval_required = False
            min_sources = 0
        
        # Determine recommended agents
        recommended_roles = self._recommend_agents(intent_type, query_lower)
        
        # Apply worldview constraints if provided
        worldview_constraints = {}
        if worldview:
            worldview_constraints = self._load_worldview(worldview)
        
        # Apply sliders
        temperature = 0.2
        if sliders:
            # Logic depth affects temperature
            logic_depth = sliders.get("logic_depth", 0.7)
            temperature = 0.1 + (1 - logic_depth) * 0.5
        
        # Detect reasoning type
        reasoning_type = None
        if any(re.search(p, query_lower) for p in self.math_patterns):
            reasoning_type = "math"
        elif any(re.search(p, query_lower) for p in self.logic_patterns):
            reasoning_type = "logic"
        
        return {
            "intent_type": intent_type,
            "retrieval_required": retrieval_required,
            "min_sources": min_sources,
            "search_count": search_count,
            "recommended_roles": recommended_roles,
            "worldview_constraints": worldview_constraints,
            "temperature": temperature,
            "reasoning_type": reasoning_type
        }
    
    def _detect_intent(self, query_lower: str) -> str:
        """Detect the primary intent of the query"""
        
        # Check for definition/factual patterns
        for pattern in self.definition_patterns:
            if re.search(pattern, query_lower):
                return "definition"
        
        # Check for math patterns
        for pattern in self.math_patterns:
            if re.search(pattern, query_lower):
                return "math"
        
        # Check for strategic analysis keywords
        if any(word in query_lower for word in ["swot", "strategy", "analysis", "compare", "evaluate"]):
            return "analysis"
        
        # Check for creative keywords
        if any(word in query_lower for word in ["create", "design", "generate", "imagine", "concept"]):
            return "creative"
        
        # Check for development keywords
        if any(word in query_lower for word in ["code", "implement", "build", "develop", "api", "function"]):
            return "development"
        
        # Default to research
        return "research"
    
    def _recommend_agents(self, intent_type: str, query: str) -> List[str]:
        """Recommend agents based on intent"""
        
        if intent_type == "definition":
            return ["researcher"]
        elif intent_type == "analysis":
            return ["researcher", "strategist", "evaluator"]
        elif intent_type == "creative":
            return ["creative", "uiux"]
        elif intent_type == "development":
            return ["dev", "evaluator"]
        elif intent_type == "math":
            return ["researcher"]
        else:
            return ["researcher"]
    
    def _load_worldview(self, worldview: str) -> Dict[str, Any]:
        """Load worldview constraints"""
        # This would load from a configuration file in production
        worldviews = {
            "scientific": {
                "require_evidence": True,
                "prefer_peer_reviewed": True,
                "skepticism_level": 0.8
            },
            "business": {
                "focus_roi": True,
                "risk_averse": True,
                "prefer_case_studies": True
            },
            "creative": {
                "embrace_unconventional": True,
                "value_originality": True,
                "flexible_constraints": True
            }
        }
        
        return worldviews.get(worldview, {})