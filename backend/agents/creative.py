"""
Creative Director Agent - Creative concepts and narratives
"""

import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)

class CreativeAgent:
    """Creative director for concepts and narratives"""
    
    def __init__(self):
        self.name = "creative"
    
    async def plan(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Plan creative approach"""
        return {
            "style": self._determine_style(query),
            "tone": self._determine_tone(query),
            "approach": "innovative"
        }
    
    async def execute(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """Execute creative generation"""
        
        plan = await self.plan(query, context)
        
        # Generate concepts
        concepts = self._generate_concepts(query, plan)
        
        # Create narratives
        narratives = self._create_narratives(concepts)
        
        # Generate variations
        variations = self._generate_variations(concepts[0] if concepts else "")
        
        # Brand guardrails
        guardrails = self._define_guardrails(query)
        
        # Validate
        validation = await self.validate(concepts, narratives)
        
        return await self.render({
            "concepts": concepts,
            "narratives": narratives,
            "variations": variations,
            "guardrails": guardrails,
            "validation": validation,
            "style": plan["style"],
            "tone": plan["tone"]
        })
    
    async def validate(self, concepts: List[str], narratives: List[str]) -> Dict[str, Any]:
        """Validate creative output"""
        return {
            "originality": self._assess_originality(concepts),
            "coherence": len(narratives) > 0,
            "brand_alignment": True
        }
    
    async def render(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Render creative results"""
        
        # Format main concept
        concept_text = self._format_concept(results)
        
        return {
            "concept": concept_text,
            "concepts": results.get("concepts", [])[:3],
            "variations": results.get("variations", [])[:4],
            "narrative": results.get("narratives", [""])[0],
            "guardrails": results.get("guardrails", [])[:3],
            "style_guide": self._create_style_guide(results)
        }
    
    def _determine_style(self, query: str) -> str:
        """Determine creative style"""
        query_lower = query.lower()
        
        if "modern" in query_lower:
            return "modern"
        elif "classic" in query_lower:
            return "classic"
        elif "minimalist" in query_lower:
            return "minimalist"
        elif "bold" in query_lower:
            return "bold"
        elif "playful" in query_lower:
            return "playful"
        else:
            return "contemporary"
    
    def _determine_tone(self, query: str) -> str:
        """Determine creative tone"""
        query_lower = query.lower()
        
        if "professional" in query_lower:
            return "professional"
        elif "casual" in query_lower:
            return "casual"
        elif "friendly" in query_lower:
            return "friendly"
        elif "serious" in query_lower:
            return "serious"
        elif "energetic" in query_lower:
            return "energetic"
        else:
            return "balanced"
    
    def _generate_concepts(self, query: str, plan: Dict) -> List[str]:
        """Generate creative concepts"""
        
        style = plan.get("style", "contemporary")
        tone = plan.get("tone", "balanced")
        
        concepts = []
        
        # Generate based on query context
        if "brand" in query.lower():
            concepts = [
                f"A {style} brand identity that communicates trust and innovation",
                f"Visual language combining {tone} messaging with bold aesthetics",
                f"Narrative-driven approach emphasizing human connection"
            ]
        elif "campaign" in query.lower():
            concepts = [
                f"Multi-channel campaign with {style} visuals and {tone} voice",
                f"Story-centric approach featuring authentic experiences",
                f"Interactive engagement strategy with social amplification"
            ]
        elif "design" in query.lower():
            concepts = [
                f"{style.capitalize()} design system with flexible components",
                f"User-centric interface emphasizing clarity and delight",
                f"Adaptive visual framework for cross-platform consistency"
            ]
        else:
            concepts = [
                f"Innovative {style} concept with {tone} execution",
                f"Creative solution balancing form and function",
                f"Original approach emphasizing uniqueness and impact"
            ]
        
        return concepts
    
    def _create_narratives(self, concepts: List[str]) -> List[str]:
        """Create narratives for concepts"""
        
        narratives = []
        
        for concept in concepts[:2]:
            narrative = f"Imagine {concept.lower()}. "
            narrative += "This approach transforms the conventional into the extraordinary, "
            narrative += "creating memorable experiences that resonate with audiences. "
            narrative += "Through thoughtful execution and attention to detail, "
            narrative += "we craft solutions that not only meet objectives but exceed expectations."
            
            narratives.append(narrative)
        
        return narratives
    
    def _generate_variations(self, base_concept: str) -> List[str]:
        """Generate concept variations"""
        
        if not base_concept:
            base_concept = "creative solution"
        
        variations = [
            f"Minimal: Strip down to essential elements for maximum clarity",
            f"Bold: Amplify key features with dramatic visual impact",
            f"Refined: Polish details for sophisticated execution",
            f"Experimental: Push boundaries with unconventional approaches"
        ]
        
        return variations
    
    def _define_guardrails(self, query: str) -> List[str]:
        """Define brand guardrails"""
        
        return [
            "Maintain consistent visual language across all touchpoints",
            "Ensure messaging aligns with brand values and voice",
            "Respect cultural sensitivities and inclusivity standards",
            "Balance creativity with usability and accessibility",
            "Protect brand equity while allowing for innovation"
        ]
    
    def _assess_originality(self, concepts: List[str]) -> str:
        """Assess concept originality"""
        
        # Simple heuristic - check for unique terms
        unique_terms = ["innovative", "transform", "unconventional", "original", "unique"]
        
        originality_score = 0
        for concept in concepts:
            for term in unique_terms:
                if term in concept.lower():
                    originality_score += 1
        
        if originality_score >= 3:
            return "high"
        elif originality_score >= 1:
            return "moderate"
        else:
            return "standard"
    
    def _format_concept(self, results: Dict) -> str:
        """Format main concept"""
        
        concepts = results.get("concepts", [])
        if not concepts:
            return "Creative concept in development"
        
        style = results.get("style", "contemporary")
        tone = results.get("tone", "balanced")
        
        return f"{concepts[0]} Executed in a {style} style with {tone} tone."
    
    def _create_style_guide(self, results: Dict) -> str:
        """Create style guide"""
        
        style = results.get("style", "contemporary")
        tone = results.get("tone", "balanced")
        
        guide = f"Style Guide:\n\n"
        guide += f"Visual Style: {style.capitalize()}\n"
        guide += f"Tone of Voice: {tone.capitalize()}\n"
        guide += f"Key Principles:\n"
        guide += f"• Clarity and purpose in every element\n"
        guide += f"• Consistency across all applications\n"
        guide += f"• Flexibility for various contexts\n"
        guide += f"• Authenticity in execution"
        
        return guide