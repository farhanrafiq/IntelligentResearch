"""
Bias Detection Module - Identifies and discloses biases
"""

import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)

class BiasDetector:
    """Detects and discloses biases in sources and responses"""
    
    def __init__(self):
        self.bias_types = [
            "source_monoculture",
            "confirmation_bias",
            "selection_bias",
            "cultural_bias",
            "temporal_bias"
        ]
    
    async def detect(self, sources: List[Dict], answer: str) -> Optional[str]:
        """
        Detect biases in sources and answer
        
        Args:
            sources: List of sources used
            answer: Generated answer
            
        Returns:
            Bias disclosure statement if bias detected, None otherwise
        """
        
        # Check source diversity
        source_bias = self._check_source_diversity(sources)
        
        # Check answer bias
        answer_bias = self._check_answer_bias(answer)
        
        # Check confirmation bias
        confirmation_bias = self._check_confirmation_bias(sources, answer)
        
        # Generate disclosure if bias detected
        if source_bias or answer_bias or confirmation_bias:
            return self._generate_disclosure(source_bias, answer_bias, confirmation_bias)
        
        return None
    
    def _check_source_diversity(self, sources: List[Dict]) -> Optional[str]:
        """Check for source monoculture"""
        
        if not sources:
            return "No sources available"
        
        # Check domain diversity
        domains = set()
        for source in sources:
            domain = source.get("domain", "")
            if domain:
                # Extract base domain
                base_domain = domain.split('.')[0] if '.' in domain else domain
                domains.add(base_domain)
        
        if len(domains) == 1:
            return f"All sources from single domain: {list(domains)[0]}"
        elif len(domains) < 3 and len(sources) >= 3:
            return f"Limited source diversity: only {len(domains)} domains"
        
        return None
    
    def _check_answer_bias(self, answer: str) -> Optional[str]:
        """Check for biases in answer"""
        
        answer_lower = answer.lower()
        
        # Check for absolute statements
        absolute_terms = ["always", "never", "all", "none", "every", "no one"]
        absolute_count = sum(1 for term in absolute_terms if term in answer_lower)
        
        if absolute_count >= 3:
            return "Contains multiple absolute statements"
        
        # Check for one-sided presentation
        balance_terms = ["however", "although", "on the other hand", "alternatively"]
        has_balance = any(term in answer_lower for term in balance_terms)
        
        if len(answer) > 200 and not has_balance:
            return "May lack balanced perspective"
        
        return None
    
    def _check_confirmation_bias(self, sources: List[Dict], answer: str) -> Optional[str]:
        """Check for confirmation bias"""
        
        # Simple heuristic: check if answer cherry-picks from sources
        if not sources:
            return None
        
        # Check if answer only uses positive/negative aspects
        positive_terms = ["benefit", "advantage", "success", "positive", "good"]
        negative_terms = ["problem", "disadvantage", "failure", "negative", "bad"]
        
        answer_lower = answer.lower()
        positive_count = sum(1 for term in positive_terms if term in answer_lower)
        negative_count = sum(1 for term in negative_terms if term in answer_lower)
        
        # Check sources for balance
        source_text = " ".join(s.get("snippet", "") for s in sources).lower()
        source_positive = sum(1 for term in positive_terms if term in source_text)
        source_negative = sum(1 for term in negative_terms if term in source_text)
        
        # If sources are balanced but answer is not
        if source_positive > 0 and source_negative > 0:
            if positive_count > 0 and negative_count == 0:
                return "May emphasize only positive aspects"
            elif negative_count > 0 and positive_count == 0:
                return "May emphasize only negative aspects"
        
        return None
    
    def _generate_disclosure(
        self,
        source_bias: Optional[str],
        answer_bias: Optional[str],
        confirmation_bias: Optional[str]
    ) -> str:
        """Generate bias disclosure statement"""
        
        disclosures = []
        
        if source_bias:
            disclosures.append(source_bias)
        
        if answer_bias:
            disclosures.append(answer_bias)
        
        if confirmation_bias:
            disclosures.append(confirmation_bias)
        
        if disclosures:
            return "Note: " + "; ".join(disclosures)
        
        return None