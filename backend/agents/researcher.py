"""
Researcher Agent - Fact extraction and source validation
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class ResearcherAgent:
    """Research agent for fact extraction and validation"""
    
    def __init__(self):
        self.name = "researcher"
    
    async def plan(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Plan research approach"""
        return {
            "approach": "systematic",
            "focus_areas": self._identify_focus_areas(query),
            "validation_required": True
        }
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute research"""
        sources = context.get("sources", [])
        
        # Extract key facts
        facts = self._extract_facts(sources)
        
        # Identify key points
        key_points = self._identify_key_points(facts)
        
        # Generate summary
        summary = self._generate_summary(facts, key_points)
        
        # Validate findings
        validation = await self.validate(facts, sources)
        
        return await self.render({
            "facts": facts,
            "key_points": key_points,
            "summary": summary,
            "validation": validation,
            "source_count": len(sources)
        })
    
    async def validate(self, facts: List[str], sources: List[Dict]) -> Dict[str, Any]:
        """Validate research findings"""
        return {
            "credibility": self._assess_credibility(sources),
            "consistency": self._check_consistency(facts),
            "gaps": self._identify_gaps(facts)
        }
    
    async def render(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Render research results"""
        return {
            "summary": results.get("summary", ""),
            "facts": results.get("facts", [])[:5],
            "key_points": results.get("key_points", [])[:6],
            "validation": results.get("validation", {}),
            "metadata": {
                "source_count": results.get("source_count", 0),
                "credibility": results.get("validation", {}).get("credibility", "unknown")
            }
        }
    
    def _identify_focus_areas(self, query: str) -> List[str]:
        """Identify focus areas from query"""
        focus_areas = []
        
        # Simple keyword extraction
        keywords = ["what", "why", "how", "when", "where", "who"]
        for keyword in keywords:
            if keyword in query.lower():
                focus_areas.append(keyword)
        
        return focus_areas or ["general"]
    
    def _extract_facts(self, sources: List[Dict]) -> List[str]:
        """Extract facts from sources"""
        facts = []
        
        for source in sources:
            snippet = source.get("snippet", "")
            if snippet:
                # Extract sentences that look like facts
                sentences = snippet.split('.')
                for sentence in sentences[:2]:
                    if len(sentence) > 20:
                        facts.append(sentence.strip() + '.')
        
        return facts[:10]
    
    def _identify_key_points(self, facts: List[str]) -> List[str]:
        """Identify key points from facts"""
        # Simple implementation - take unique facts
        seen = set()
        key_points = []
        
        for fact in facts:
            normalized = fact.lower().strip()
            if normalized not in seen:
                seen.add(normalized)
                key_points.append(fact)
        
        return key_points[:6]
    
    def _generate_summary(self, facts: List[str], key_points: List[str]) -> str:
        """Generate research summary"""
        if not facts:
            return "No factual information found."
        
        summary = " ".join(facts[:3])
        
        if len(summary) > 500:
            summary = summary[:497] + "..."
        
        return summary
    
    def _assess_credibility(self, sources: List[Dict]) -> str:
        """Assess source credibility"""
        if not sources:
            return "low"
        
        # Check for reputable domains
        reputable_domains = ["wikipedia", "edu", "gov", "org", "arxiv", "nature", "science"]
        
        credible_count = 0
        for source in sources:
            domain = source.get("domain", "").lower()
            if any(rep in domain for rep in reputable_domains):
                credible_count += 1
        
        ratio = credible_count / len(sources)
        
        if ratio > 0.6:
            return "high"
        elif ratio > 0.3:
            return "medium"
        else:
            return "low"
    
    def _check_consistency(self, facts: List[str]) -> str:
        """Check fact consistency"""
        # Simple implementation - would use more sophisticated methods in production
        if len(facts) < 2:
            return "insufficient data"
        
        # Check for contradicting terms
        contradictions = ["not", "never", "false", "incorrect", "wrong"]
        
        has_contradiction = False
        for fact in facts:
            if any(term in fact.lower() for term in contradictions):
                has_contradiction = True
                break
        
        return "inconsistent" if has_contradiction else "consistent"
    
    def _identify_gaps(self, facts: List[str]) -> List[str]:
        """Identify information gaps"""
        gaps = []
        
        # Check what's missing
        expected_aspects = ["definition", "purpose", "method", "example", "limitation"]
        
        facts_text = " ".join(facts).lower()
        
        for aspect in expected_aspects:
            if aspect not in facts_text:
                gaps.append(f"Missing {aspect}")
        
        return gaps[:3]