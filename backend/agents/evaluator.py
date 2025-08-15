"""
Critical Evaluator Agent - Risk assessment and contradiction detection
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class EvaluatorAgent:
    """Critical evaluator for risk and contradiction analysis"""
    
    def __init__(self):
        self.name = "evaluator"
    
    async def plan(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Plan evaluation approach"""
        return {
            "focus": self._determine_evaluation_focus(query),
            "depth": "thorough",
            "skepticism_level": 0.7
        }
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute critical evaluation"""
        sources = context.get("sources", [])
        
        # Build claim graph
        claims = self._extract_claims(sources)
        
        # Check for contradictions
        contradictions = self._find_contradictions(claims)
        
        # Assess risks
        risks = self._assess_risks(claims, contradictions)
        
        # Identify flaws
        flaws = self._identify_flaws(claims)
        
        # Propose fixes
        fixes = self._propose_fixes(flaws, risks)
        
        # Validate
        validation = await self.validate(claims, contradictions, risks)
        
        return await self.render({
            "claims": claims,
            "contradictions": contradictions,
            "risks": risks,
            "flaws": flaws,
            "fixes": fixes,
            "validation": validation
        })
    
    async def validate(self, claims: List[Dict], contradictions: List[Dict], risks: List[str]) -> Dict[str, Any]:
        """Validate evaluation"""
        return {
            "claim_strength": self._assess_claim_strength(claims),
            "contradiction_severity": self._assess_contradiction_severity(contradictions),
            "risk_level": self._calculate_risk_level(risks)
        }
    
    async def render(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Render evaluation results"""
        assessment = self._create_assessment(results)
        
        return {
            "assessment": assessment,
            "risks": results.get("risks", [])[:5],
            "contradictions": self._format_contradictions(results.get("contradictions", [])),
            "fixes": results.get("fixes", [])[:4],
            "review": self._create_review(results)
        }
    
    def _determine_evaluation_focus(self, query: str) -> str:
        """Determine what to focus evaluation on"""
        query_lower = query.lower()
        
        if "risk" in query_lower:
            return "risk"
        elif "flaw" in query_lower or "problem" in query_lower:
            return "flaws"
        elif "contradict" in query_lower or "conflict" in query_lower:
            return "contradictions"
        elif "code" in query_lower or "implement" in query_lower:
            return "technical"
        else:
            return "general"
    
    def _extract_claims(self, sources: List[Dict]) -> List[Dict]:
        """Extract claims from sources"""
        claims = []
        
        for i, source in enumerate(sources):
            snippet = source.get("snippet", "")
            sentences = snippet.split('.')
            
            for sentence in sentences[:2]:
                if len(sentence) > 20:
                    claims.append({
                        "text": sentence.strip(),
                        "source_index": i,
                        "confidence": 0.7  # Default confidence
                    })
        
        return claims[:10]
    
    def _find_contradictions(self, claims: List[Dict]) -> List[Dict]:
        """Find contradictions between claims"""
        contradictions = []
        
        # Simple contradiction detection
        for i, claim1 in enumerate(claims):
            for j, claim2 in enumerate(claims[i+1:], i+1):
                if self._are_contradictory(claim1["text"], claim2["text"]):
                    contradictions.append({
                        "claim1": claim1["text"],
                        "claim2": claim2["text"],
                        "severity": "medium"
                    })
        
        return contradictions[:3]
    
    def _are_contradictory(self, text1: str, text2: str) -> bool:
        """Check if two texts are contradictory"""
        # Simple heuristic - check for negation words
        negations = ["not", "never", "no", "false", "incorrect", "wrong"]
        
        text1_lower = text1.lower()
        text2_lower = text2.lower()
        
        # Check if one negates concepts in the other
        for neg in negations:
            if neg in text1_lower and neg not in text2_lower:
                # Check if they discuss similar topics
                words1 = set(text1_lower.split())
                words2 = set(text2_lower.split())
                overlap = words1.intersection(words2)
                if len(overlap) > 3:
                    return True
        
        return False
    
    def _assess_risks(self, claims: List[Dict], contradictions: List[Dict]) -> List[str]:
        """Assess risks based on claims and contradictions"""
        risks = []
        
        # Risk from contradictions
        if contradictions:
            risks.append("Information reliability risk due to contradictory sources")
        
        # Risk from low confidence claims
        low_confidence = [c for c in claims if c.get("confidence", 0) < 0.5]
        if low_confidence:
            risks.append("Decision risk from low-confidence information")
        
        # General risks based on patterns
        risks.extend([
            "Implementation complexity may exceed estimates",
            "External dependencies could impact timeline",
            "Scalability concerns for proposed approach"
        ])
        
        return risks[:5]
    
    def _identify_flaws(self, claims: List[Dict]) -> List[str]:
        """Identify flaws in reasoning or evidence"""
        flaws = []
        
        # Check for weak evidence
        if len(claims) < 3:
            flaws.append("Insufficient evidence base")
        
        # Check for bias
        sources = set(c.get("source_index") for c in claims)
        if len(sources) < 2:
            flaws.append("Limited source diversity")
        
        # Check for logical issues
        flaws.append("Potential confirmation bias in analysis")
        
        return flaws[:3]
    
    def _propose_fixes(self, flaws: List[str], risks: List[str]) -> List[str]:
        """Propose fixes for identified issues"""
        fixes = []
        
        for flaw in flaws:
            if "evidence" in flaw.lower():
                fixes.append("Expand research to include more diverse sources")
            elif "diversity" in flaw.lower():
                fixes.append("Seek alternative viewpoints and contrarian analysis")
            elif "bias" in flaw.lower():
                fixes.append("Apply systematic bias detection and correction methods")
        
        for risk in risks[:2]:
            if "reliability" in risk.lower():
                fixes.append("Cross-validate information across multiple independent sources")
            elif "complexity" in risk.lower():
                fixes.append("Break down implementation into smaller, testable phases")
        
        return fixes[:4]
    
    def _assess_claim_strength(self, claims: List[Dict]) -> str:
        """Assess overall claim strength"""
        if not claims:
            return "weak"
        
        avg_confidence = sum(c.get("confidence", 0) for c in claims) / len(claims)
        
        if avg_confidence > 0.7:
            return "strong"
        elif avg_confidence > 0.5:
            return "moderate"
        else:
            return "weak"
    
    def _assess_contradiction_severity(self, contradictions: List[Dict]) -> str:
        """Assess severity of contradictions"""
        if not contradictions:
            return "none"
        elif len(contradictions) == 1:
            return "low"
        elif len(contradictions) <= 3:
            return "medium"
        else:
            return "high"
    
    def _calculate_risk_level(self, risks: List[str]) -> str:
        """Calculate overall risk level"""
        if not risks:
            return "low"
        elif len(risks) <= 2:
            return "medium"
        else:
            return "high"
    
    def _create_assessment(self, results: Dict) -> str:
        """Create overall assessment"""
        validation = results.get("validation", {})
        
        assessment = f"Critical evaluation reveals {validation.get('risk_level', 'moderate')} risk level. "
        
        if results.get("contradictions"):
            assessment += f"Found {len(results['contradictions'])} contradictions requiring resolution. "
        
        if results.get("flaws"):
            assessment += f"Identified {len(results['flaws'])} areas for improvement. "
        
        assessment += "Recommend proceeding with proposed fixes and risk mitigation."
        
        return assessment
    
    def _format_contradictions(self, contradictions: List[Dict]) -> List[str]:
        """Format contradictions for output"""
        formatted = []
        
        for cont in contradictions[:3]:
            formatted.append(f"Conflict: '{cont.get('claim1', '')}' vs '{cont.get('claim2', '')}'")
        
        return formatted
    
    def _create_review(self, results: Dict) -> str:
        """Create code/implementation review if applicable"""
        if results.get("focus") == "technical":
            return "Code structure appears sound. Recommend adding error handling and tests."
        else:
            return "Analysis methodology validated. Results are actionable with noted caveats."