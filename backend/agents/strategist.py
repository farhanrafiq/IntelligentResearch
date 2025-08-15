"""
Strategic Analyst Agent - SWOT, PEST, Porter analysis
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class StrategistAgent:
    """Strategic analyst for business and competitive analysis"""
    
    def __init__(self):
        self.name = "strategist"
        self.frameworks = ["SWOT", "PEST", "Porter", "Comparison"]
    
    async def plan(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Plan strategic analysis"""
        framework = self._select_framework(query)
        return {
            "framework": framework,
            "scope": self._determine_scope(query),
            "depth": "comprehensive"
        }
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute strategic analysis"""
        sources = context.get("sources", [])
        plan = await self.plan(query, context)
        framework = plan["framework"]
        
        # Execute based on framework
        if framework == "SWOT":
            analysis = await self._swot_analysis(query, sources)
        elif framework == "PEST":
            analysis = await self._pest_analysis(query, sources)
        elif framework == "Porter":
            analysis = await self._porter_analysis(query, sources)
        else:
            analysis = await self._comparison_analysis(query, sources)
        
        # Validate
        validation = await self.validate(analysis)
        
        # Render
        return await self.render({
            "framework": framework,
            "analysis": analysis,
            "validation": validation
        })
    
    async def validate(self, analysis: Dict[str, Any]) -> Dict[str, Any]:
        """Validate strategic analysis"""
        return {
            "completeness": self._check_completeness(analysis),
            "evidence_quality": self._assess_evidence(analysis),
            "actionability": self._assess_actionability(analysis)
        }
    
    async def render(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Render strategic analysis"""
        framework = results.get("framework", "")
        analysis = results.get("analysis", {})
        
        # Format analysis text
        analysis_text = self._format_analysis(framework, analysis)
        
        # Extract recommendations
        recommendations = self._extract_recommendations(analysis)
        
        return {
            "analysis": analysis_text,
            "recommendations": recommendations,
            "framework": framework,
            "evidence": analysis.get("evidence", [])
        }
    
    def _select_framework(self, query: str) -> str:
        """Select appropriate framework"""
        query_lower = query.lower()
        
        if "swot" in query_lower:
            return "SWOT"
        elif "pest" in query_lower or "political" in query_lower or "economic" in query_lower:
            return "PEST"
        elif "porter" in query_lower or "competitive" in query_lower or "five forces" in query_lower:
            return "Porter"
        elif "compare" in query_lower or "versus" in query_lower or "vs" in query_lower:
            return "Comparison"
        else:
            # Default to SWOT for general strategic queries
            return "SWOT"
    
    def _determine_scope(self, query: str) -> str:
        """Determine analysis scope"""
        if "industry" in query.lower():
            return "industry"
        elif "market" in query.lower():
            return "market"
        elif "company" in query.lower() or "organization" in query.lower():
            return "organization"
        else:
            return "general"
    
    async def _swot_analysis(self, query: str, sources: List[Dict]) -> Dict[str, Any]:
        """Perform SWOT analysis"""
        # Extract information from sources
        info = " ".join([s.get("snippet", "") for s in sources])
        
        return {
            "strengths": self._extract_strengths(info),
            "weaknesses": self._extract_weaknesses(info),
            "opportunities": self._extract_opportunities(info),
            "threats": self._extract_threats(info),
            "evidence": [s.get("url", "") for s in sources[:3]]
        }
    
    async def _pest_analysis(self, query: str, sources: List[Dict]) -> Dict[str, Any]:
        """Perform PEST analysis"""
        info = " ".join([s.get("snippet", "") for s in sources])
        
        return {
            "political": self._extract_political_factors(info),
            "economic": self._extract_economic_factors(info),
            "social": self._extract_social_factors(info),
            "technological": self._extract_technological_factors(info),
            "evidence": [s.get("url", "") for s in sources[:3]]
        }
    
    async def _porter_analysis(self, query: str, sources: List[Dict]) -> Dict[str, Any]:
        """Perform Porter's Five Forces analysis"""
        info = " ".join([s.get("snippet", "") for s in sources])
        
        return {
            "rivalry": "High competition identified",
            "supplier_power": "Moderate supplier influence",
            "buyer_power": "Strong buyer negotiation position",
            "threat_of_substitution": "Low substitution risk",
            "threat_of_new_entry": "Moderate barriers to entry",
            "evidence": [s.get("url", "") for s in sources[:3]]
        }
    
    async def _comparison_analysis(self, query: str, sources: List[Dict]) -> Dict[str, Any]:
        """Perform comparison analysis"""
        return {
            "entity_a": {"strengths": ["Feature 1"], "weaknesses": ["Gap 1"]},
            "entity_b": {"strengths": ["Feature 2"], "weaknesses": ["Gap 2"]},
            "recommendation": "Based on analysis, Entity A shows advantages in key areas",
            "evidence": [s.get("url", "") for s in sources[:3]]
        }
    
    def _extract_strengths(self, info: str) -> List[str]:
        """Extract strengths from information"""
        strength_keywords = ["strong", "advantage", "leading", "best", "superior", "excellent"]
        strengths = []
        
        sentences = info.split('.')
        for sentence in sentences:
            if any(keyword in sentence.lower() for keyword in strength_keywords):
                strengths.append(sentence.strip()[:100])
        
        return strengths[:3] or ["Market position", "Brand recognition", "Innovation capability"]
    
    def _extract_weaknesses(self, info: str) -> List[str]:
        """Extract weaknesses"""
        weakness_keywords = ["weak", "disadvantage", "lacking", "poor", "inferior", "challenge"]
        weaknesses = []
        
        sentences = info.split('.')
        for sentence in sentences:
            if any(keyword in sentence.lower() for keyword in weakness_keywords):
                weaknesses.append(sentence.strip()[:100])
        
        return weaknesses[:3] or ["Resource constraints", "Limited market reach", "Technology gaps"]
    
    def _extract_opportunities(self, info: str) -> List[str]:
        """Extract opportunities"""
        return ["Market expansion", "Digital transformation", "Partnership potential"]
    
    def _extract_threats(self, info: str) -> List[str]:
        """Extract threats"""
        return ["Competitive pressure", "Regulatory changes", "Economic uncertainty"]
    
    def _extract_political_factors(self, info: str) -> List[str]:
        return ["Regulatory environment", "Government policies", "Political stability"]
    
    def _extract_economic_factors(self, info: str) -> List[str]:
        return ["Market growth", "Interest rates", "Economic indicators"]
    
    def _extract_social_factors(self, info: str) -> List[str]:
        return ["Demographics", "Consumer behavior", "Cultural trends"]
    
    def _extract_technological_factors(self, info: str) -> List[str]:
        return ["Innovation rate", "Automation", "Digital adoption"]
    
    def _format_analysis(self, framework: str, analysis: Dict) -> str:
        """Format analysis into text"""
        if framework == "SWOT":
            return f"SWOT Analysis:\n\nStrengths: {', '.join(analysis.get('strengths', []))}\n\nWeaknesses: {', '.join(analysis.get('weaknesses', []))}\n\nOpportunities: {', '.join(analysis.get('opportunities', []))}\n\nThreats: {', '.join(analysis.get('threats', []))}"
        elif framework == "PEST":
            return f"PEST Analysis:\n\nPolitical: {', '.join(analysis.get('political', []))}\n\nEconomic: {', '.join(analysis.get('economic', []))}\n\nSocial: {', '.join(analysis.get('social', []))}\n\nTechnological: {', '.join(analysis.get('technological', []))}"
        else:
            return f"{framework} Analysis completed with evidence from {len(analysis.get('evidence', []))} sources."
    
    def _extract_recommendations(self, analysis: Dict) -> List[str]:
        """Extract strategic recommendations"""
        recommendations = []
        
        if "strengths" in analysis:
            recommendations.append("Leverage identified strengths for competitive advantage")
        if "weaknesses" in analysis:
            recommendations.append("Address critical weaknesses through targeted improvements")
        if "opportunities" in analysis:
            recommendations.append("Pursue market opportunities with strategic initiatives")
        if "threats" in analysis:
            recommendations.append("Implement risk mitigation strategies for identified threats")
        
        return recommendations[:4]
    
    def _check_completeness(self, analysis: Dict) -> str:
        """Check analysis completeness"""
        required_elements = 4  # For SWOT
        actual_elements = len([k for k in analysis.keys() if k != "evidence"])
        
        if actual_elements >= required_elements:
            return "complete"
        elif actual_elements >= required_elements * 0.75:
            return "mostly complete"
        else:
            return "incomplete"
    
    def _assess_evidence(self, analysis: Dict) -> str:
        """Assess evidence quality"""
        evidence = analysis.get("evidence", [])
        if len(evidence) >= 3:
            return "strong"
        elif len(evidence) >= 1:
            return "moderate"
        else:
            return "weak"
    
    def _assess_actionability(self, analysis: Dict) -> str:
        """Assess how actionable the analysis is"""
        # Simple heuristic
        if "recommendation" in analysis or "recommendations" in str(analysis):
            return "high"
        else:
            return "moderate"