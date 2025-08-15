"""
Self-Critique Module - Reflective reasoning and improvement
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class SelfCritique:
    """Self-critique loop with max 2 passes"""
    
    def __init__(self):
        self.max_passes = 2
        self.target_confidence = 0.75
    
    async def critique(self, answer: str, sources: List[Dict]) -> Dict[str, Any]:
        """
        Perform self-critique on answer
        
        Args:
            answer: Current answer
            sources: Available sources
            
        Returns:
            Critique results with improvement suggestions
        """
        
        # Analyze answer quality
        quality_issues = self._analyze_quality(answer)
        
        # Check factual accuracy
        accuracy_issues = self._check_accuracy(answer, sources)
        
        # Identify gaps
        gaps = self._identify_gaps(answer, sources)
        
        # Generate corrections
        corrections = self._generate_corrections(quality_issues, accuracy_issues)
        
        # Determine if revision needed
        needs_revision = len(quality_issues) > 0 or len(accuracy_issues) > 0 or len(gaps) > 2
        
        return {
            "needs_revision": needs_revision,
            "quality_issues": quality_issues,
            "accuracy_issues": accuracy_issues,
            "gaps": gaps,
            "corrections": corrections,
            "improvement_suggestions": self._suggest_improvements(answer)
        }
    
    def _analyze_quality(self, answer: str) -> List[str]:
        """Analyze answer quality"""
        issues = []
        
        # Check length
        if len(answer) < 50:
            issues.append("Answer too brief")
        elif len(answer) > 1000:
            issues.append("Answer too verbose")
        
        # Check structure
        if not any(punct in answer for punct in ['.', '!', '?']):
            issues.append("Missing proper punctuation")
        
        # Check clarity
        vague_terms = ["maybe", "possibly", "might", "could be", "perhaps"]
        if any(term in answer.lower() for term in vague_terms):
            issues.append("Contains vague language")
        
        return issues
    
    def _check_accuracy(self, answer: str, sources: List[Dict]) -> List[str]:
        """Check factual accuracy against sources"""
        issues = []
        
        # Extract facts from answer
        answer_lower = answer.lower()
        
        # Check if answer contradicts sources
        for source in sources:
            snippet = source.get("snippet", "").lower()
            
            # Simple contradiction check
            if "not" in answer_lower and "not" not in snippet:
                if self._has_overlap(answer_lower, snippet):
                    issues.append(f"Potential contradiction with source")
        
        return issues[:2]
    
    def _identify_gaps(self, answer: str, sources: List[Dict]) -> List[str]:
        """Identify information gaps"""
        gaps = []
        
        # Check for missing key aspects
        key_aspects = ["definition", "example", "limitation", "benefit", "process"]
        answer_lower = answer.lower()
        
        for aspect in key_aspects:
            if aspect not in answer_lower:
                # Check if aspect is in sources
                for source in sources:
                    if aspect in source.get("snippet", "").lower():
                        gaps.append(f"Missing {aspect} from sources")
                        break
        
        return gaps[:3]
    
    def _generate_corrections(self, quality_issues: List[str], accuracy_issues: List[str]) -> List[str]:
        """Generate corrections for identified issues"""
        corrections = []
        
        for issue in quality_issues:
            if "brief" in issue:
                corrections.append("Expand answer with more detail")
            elif "verbose" in issue:
                corrections.append("Condense answer to key points")
            elif "vague" in issue:
                corrections.append("Use more precise language")
        
        for issue in accuracy_issues:
            if "contradiction" in issue:
                corrections.append("Align answer with source information")
        
        return corrections
    
    def _suggest_improvements(self, answer: str) -> List[str]:
        """Suggest improvements for answer"""
        suggestions = []
        
        # Check for citations
        if "according to" not in answer.lower() and "source" not in answer.lower():
            suggestions.append("Add source citations")
        
        # Check for examples
        if "example" not in answer.lower() and "for instance" not in answer.lower():
            suggestions.append("Include concrete examples")
        
        # Check for structure
        if "\n" not in answer:
            suggestions.append("Add paragraph breaks for readability")
        
        return suggestions[:3]
    
    def _has_overlap(self, text1: str, text2: str) -> bool:
        """Check if texts have significant overlap"""
        words1 = set(text1.split())
        words2 = set(text2.split())
        
        overlap = words1.intersection(words2)
        return len(overlap) > 5