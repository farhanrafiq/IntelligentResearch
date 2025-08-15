"""
Worldview Module - Belief and perspective simulation
"""

import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class WorldviewManager:
    """Manages worldview constraints and rulesets"""
    
    def __init__(self):
        self.worldviews = {
            "scientific": {
                "require_evidence": True,
                "prefer_peer_reviewed": True,
                "skepticism_level": 0.8,
                "lexicon": ["hypothesis", "evidence", "data", "analysis", "methodology"],
                "assumptions": ["empirical validation required", "reproducibility matters"]
            },
            "business": {
                "focus_roi": True,
                "risk_averse": True,
                "prefer_case_studies": True,
                "lexicon": ["ROI", "KPI", "strategy", "competitive advantage", "market"],
                "assumptions": ["profitability drives decisions", "risk must be managed"]
            },
            "creative": {
                "embrace_unconventional": True,
                "value_originality": True,
                "flexible_constraints": True,
                "lexicon": ["innovative", "unique", "artistic", "expressive", "vision"],
                "assumptions": ["creativity trumps convention", "originality has value"]
            },
            "academic": {
                "require_citations": True,
                "formal_language": True,
                "theoretical_depth": True,
                "lexicon": ["thesis", "dissertation", "peer-reviewed", "theoretical", "framework"],
                "assumptions": ["knowledge builds on prior work", "rigor is essential"]
            },
            "pragmatic": {
                "focus_practical": True,
                "results_oriented": True,
                "efficiency_priority": True,
                "lexicon": ["practical", "efficient", "effective", "results", "outcome"],
                "assumptions": ["what works matters most", "time is valuable"]
            }
        }
        
        self.current_worldview = None
    
    def load_worldview(self, worldview_name: str) -> Dict[str, Any]:
        """
        Load a worldview configuration
        
        Args:
            worldview_name: Name of worldview to load
            
        Returns:
            Worldview configuration
        """
        if worldview_name in self.worldviews:
            self.current_worldview = self.worldviews[worldview_name]
            logger.info(f"Loaded worldview: {worldview_name}")
        else:
            logger.warning(f"Unknown worldview: {worldview_name}, using default")
            self.current_worldview = self._get_default_worldview()
        
        return self.current_worldview
    
    def apply_constraints(self, content: str) -> str:
        """
        Apply worldview constraints to content
        
        Args:
            content: Original content
            
        Returns:
            Constrained content
        """
        if not self.current_worldview:
            return content
        
        # Apply lexicon emphasis
        lexicon = self.current_worldview.get("lexicon", [])
        for term in lexicon:
            # Simple emphasis - in production would be more sophisticated
            content = content.replace(term, term)
        
        # Apply assumptions
        assumptions = self.current_worldview.get("assumptions", [])
        if assumptions and not any(assumption.lower() in content.lower() for assumption in assumptions):
            # Add assumption context
            content += f"\n\nNote: {assumptions[0]}"
        
        return content
    
    def validate_against_worldview(self, content: str) -> Dict[str, Any]:
        """
        Validate content against current worldview
        
        Args:
            content: Content to validate
            
        Returns:
            Validation results
        """
        if not self.current_worldview:
            return {"valid": True, "issues": []}
        
        issues = []
        
        # Check evidence requirement
        if self.current_worldview.get("require_evidence") and "evidence" not in content.lower():
            issues.append("Missing evidence")
        
        # Check citation requirement
        if self.current_worldview.get("require_citations") and "source" not in content.lower():
            issues.append("Missing citations")
        
        # Check formality
        if self.current_worldview.get("formal_language"):
            informal_terms = ["gonna", "wanna", "stuff", "things", "like"]
            if any(term in content.lower() for term in informal_terms):
                issues.append("Informal language detected")
        
        return {
            "valid": len(issues) == 0,
            "issues": issues
        }
    
    def _get_default_worldview(self) -> Dict[str, Any]:
        """Get default worldview"""
        return {
            "balanced": True,
            "lexicon": [],
            "assumptions": ["factual accuracy matters", "clarity is important"]
        }