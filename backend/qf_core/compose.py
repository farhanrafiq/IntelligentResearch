"""
Response Composer - Composes final responses based on intent
"""

import logging
from typing import Dict, List, Any, Optional

logger = logging.getLogger(__name__)

class ResponseComposer:
    """Composes responses based on intent and agent results"""
    
    def __init__(self):
        self.templates = {
            "definition": self._compose_definition,
            "analysis": self._compose_analysis,
            "creative": self._compose_creative,
            "development": self._compose_development,
            "math": self._compose_math,
            "research": self._compose_research
        }
    
    async def compose(
        self,
        query: str,
        intent: Dict[str, Any],
        agent_results: Dict[str, Any],
        sources: List[Dict[str, Any]],
        reasoning: Optional[Dict[str, Any]] = None,
        sliders: Dict[str, float] = {}
    ) -> Dict[str, Any]:
        """
        Compose final response
        
        Args:
            query: Original query
            intent: Intent analysis
            agent_results: Results from agents
            sources: Source citations
            reasoning: Reasoning results if applicable
            sliders: Ethics/emotion/aggression/logic sliders
            
        Returns:
            Composed response
        """
        intent_type = intent.get("intent_type", "research")
        
        # Select template based on intent
        composer_func = self.templates.get(intent_type, self._compose_research)
        
        # Compose using template
        composed = await composer_func(
            query, intent, agent_results, sources, reasoning, sliders
        )
        
        # Apply slider adjustments
        composed = self._apply_sliders(composed, sliders)
        
        return composed
    
    async def revise(
        self,
        original: Dict[str, Any],
        critique: Dict[str, Any],
        sources: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """Revise response based on critique"""
        
        # Add critique findings to answer
        revised_answer = original["answer"]
        
        if critique.get("gaps"):
            revised_answer += f"\n\nAdditional considerations: {', '.join(critique['gaps'])}"
        
        if critique.get("corrections"):
            revised_answer += f"\n\nCorrections: {', '.join(critique['corrections'])}"
        
        return {
            **original,
            "answer": revised_answer,
            "reasoning_summary": f"{original.get('reasoning_summary', '')} Revised based on self-critique."
        }
    
    async def _compose_definition(
        self, query: str, intent: Dict, agent_results: Dict,
        sources: List, reasoning: Optional[Dict], sliders: Dict
    ) -> Dict[str, Any]:
        """Compose definition response - answer first"""
        
        # Extract entity from query
        entity = self._extract_entity(query)
        
        # Build answer-first response
        definition = ""
        
        # Get researcher results if available
        if "researcher" in agent_results:
            facts = agent_results["researcher"].get("facts", [])
            if facts:
                definition = f"{entity} is {facts[0]}"
        
        if not definition and sources:
            # Use first source snippet as fallback
            definition = f"{entity} is {sources[0].get('snippet', 'a concept that requires further research.')}"
        
        # Add context
        context = "\n\n"
        if sources:
            context += "According to multiple sources, "
            context += " ".join([s.get("snippet", "")[:100] for s in sources[:2]])
        
        # Create bullets
        bullets = []
        if "researcher" in agent_results:
            bullets = agent_results["researcher"].get("key_points", [])[:6]
        
        if not bullets and sources:
            bullets = [s.get("snippet", "")[:80] for s in sources[:4]]
        
        return {
            "answer": definition + context,
            "bullets": bullets,
            "reasoning_summary": f"Analyzed {len(sources)} sources to define {entity}."
        }
    
    async def _compose_analysis(
        self, query: str, intent: Dict, agent_results: Dict,
        sources: List, reasoning: Optional[Dict], sliders: Dict
    ) -> Dict[str, Any]:
        """Compose analysis response"""
        
        answer = ""
        bullets = []
        
        # Combine strategist and evaluator results
        if "strategist" in agent_results:
            strategy = agent_results["strategist"]
            answer = strategy.get("analysis", "")
            bullets.extend(strategy.get("recommendations", []))
        
        if "evaluator" in agent_results:
            evaluation = agent_results["evaluator"]
            answer += f"\n\nCritical evaluation: {evaluation.get('assessment', '')}"
            bullets.extend(evaluation.get("risks", []))
        
        if not answer and "researcher" in agent_results:
            answer = agent_results["researcher"].get("summary", "Analysis in progress.")
        
        return {
            "answer": answer,
            "bullets": bullets[:6],
            "reasoning_summary": "Strategic analysis with critical evaluation."
        }
    
    async def _compose_creative(
        self, query: str, intent: Dict, agent_results: Dict,
        sources: List, reasoning: Optional[Dict], sliders: Dict
    ) -> Dict[str, Any]:
        """Compose creative response"""
        
        answer = ""
        bullets = []
        
        if "creative" in agent_results:
            creative = agent_results["creative"]
            answer = creative.get("concept", "")
            bullets = creative.get("variations", [])
        
        if "uiux" in agent_results:
            design = agent_results["uiux"]
            answer += f"\n\nDesign approach: {design.get('layout', '')}"
            bullets.extend(design.get("elements", []))
        
        return {
            "answer": answer,
            "bullets": bullets[:6],
            "reasoning_summary": "Creative concepts with design considerations."
        }
    
    async def _compose_development(
        self, query: str, intent: Dict, agent_results: Dict,
        sources: List, reasoning: Optional[Dict], sliders: Dict
    ) -> Dict[str, Any]:
        """Compose development response"""
        
        answer = ""
        bullets = []
        
        if "dev" in agent_results:
            dev = agent_results["dev"]
            answer = dev.get("implementation", "")
            
            # Include code if available
            if dev.get("code"):
                answer += f"\n\n```\n{dev['code']}\n```"
            
            bullets = dev.get("steps", [])
        
        if "evaluator" in agent_results:
            evaluation = agent_results["evaluator"]
            answer += f"\n\nCode review: {evaluation.get('review', '')}"
        
        return {
            "answer": answer,
            "bullets": bullets[:6],
            "reasoning_summary": "Technical implementation with code scaffolding."
        }
    
    async def _compose_math(
        self, query: str, intent: Dict, agent_results: Dict,
        sources: List, reasoning: Optional[Dict], sliders: Dict
    ) -> Dict[str, Any]:
        """Compose mathematical response"""
        
        answer = ""
        bullets = []
        
        if reasoning and reasoning.get("type") == "math":
            result = reasoning.get("result")
            expression = reasoning.get("expression")
            steps = reasoning.get("steps", [])
            
            answer = f"The answer is {result}.\n\nCalculation: {expression}"
            bullets = steps
        else:
            answer = "Mathematical calculation required additional context."
        
        return {
            "answer": answer,
            "bullets": bullets,
            "reasoning_summary": "Mathematical reasoning applied."
        }
    
    async def _compose_research(
        self, query: str, intent: Dict, agent_results: Dict,
        sources: List, reasoning: Optional[Dict], sliders: Dict
    ) -> Dict[str, Any]:
        """Compose research response (default)"""
        
        answer = ""
        bullets = []
        
        if "researcher" in agent_results:
            research = agent_results["researcher"]
            answer = research.get("summary", "")
            bullets = research.get("key_points", [])
        
        if not answer and sources:
            # Synthesize from sources
            answer = f"Based on {len(sources)} sources: "
            answer += " ".join([s.get("snippet", "")[:150] for s in sources[:3]])
        
        return {
            "answer": answer or "Research in progress.",
            "bullets": bullets[:6],
            "reasoning_summary": f"Researched across {len(sources)} sources."
        }
    
    def _apply_sliders(self, composed: Dict[str, Any], sliders: Dict[str, float]) -> Dict[str, Any]:
        """Apply slider adjustments to tone and style"""
        
        answer = composed.get("answer", "")
        
        # Aggression slider affects directness
        aggression = sliders.get("aggression", 0.3)
        if aggression < 0.2:
            # Very gentle
            answer = answer.replace("must", "might consider")
            answer = answer.replace("should", "could")
        elif aggression > 0.7:
            # Very direct
            answer = answer.replace("might", "must")
            answer = answer.replace("could", "should")
        
        # Emotion slider affects warmth
        emotion = sliders.get("emotion", 0.5)
        if emotion > 0.7:
            answer = f"I understand this is important. {answer}"
        
        # Logic depth affects structure
        logic_depth = sliders.get("logic_depth", 0.7)
        if logic_depth > 0.8 and composed.get("bullets"):
            # Add more structure
            answer += "\n\nLogical breakdown:\n"
            for i, bullet in enumerate(composed["bullets"][:3], 1):
                answer += f"{i}. {bullet}\n"
        
        composed["answer"] = answer
        return composed
    
    def _extract_entity(self, query: str) -> str:
        """Extract the entity being asked about"""
        
        # Remove question words
        entity = query.lower()
        for word in ["what is", "who is", "define", "explain", "describe"]:
            entity = entity.replace(word, "")
        
        entity = entity.strip().strip("?").capitalize()
        
        # Default if extraction fails
        if not entity or len(entity) < 2:
            entity = "This"
        
        return entity