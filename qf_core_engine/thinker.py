"""
Advanced Thinking and Reasoning Module for QF Core Engine
Handles intent classification, reasoning chains, and problem solving
"""

import logging
from typing import Dict, Any, Optional, List
from .intent_classifier import IntentClassifier
from .math_interpreter import MathInterpreter
from .conceptnet_utils import ConceptNetUtils

logger = logging.getLogger(__name__)

class Thinker:
    """
    The main reasoning orchestrator for QF Core Engine.
    Routes queries to appropriate reasoning modules and generates
    high-quality responses without external AI dependencies.
    """
    
    def __init__(self):
        logger.info("Initializing Thinker module...")
        self.intent_classifier = IntentClassifier()
        self.math_interpreter = MathInterpreter()
        self.concept_utils = ConceptNetUtils()
        logger.info("Thinker module initialized successfully!")
    
    def think(self, query: str) -> Dict[str, Any]:
        """
        Main thinking method that processes queries through appropriate reasoning chains.
        
        Args:
            query: The user's input query
            
        Returns:
            Dict containing response, confidence, and reasoning details
        """
        # Classify the intent
        intent = self.intent_classifier.classify(query)
        logger.info(f"Classified intent: {intent['primary_intent']} (confidence: {intent['confidence']})")
        
        response = None
        confidence = 0.0
        reasoning_chain = []
        
        # Route to appropriate reasoning module
        if intent['primary_intent'] == 'math':
            response = self._handle_math(query, intent)
        elif intent['primary_intent'] == 'logic':
            response = self._handle_logic(query)
        elif intent['primary_intent'] == 'common_sense':
            response = self._handle_common_sense(query)
        elif intent['primary_intent'] == 'definition':
            response = self._handle_definition(query)
        else:
            # Default to fact retrieval
            return {
                'response': None,
                'confidence': 0.0,
                'intent': intent,
                'requires_search': True
            }
        
        return response
    
    def _handle_math(self, query: str, intent: Dict[str, Any]) -> Dict[str, Any]:
        """Handle mathematical queries"""
        try:
            result = self.math_interpreter.solve(query)
            if result:
                return {
                    'response': result['response'],
                    'confidence': result['confidence'],
                    'intent': intent,
                    'requires_search': False,
                    'reasoning_type': 'mathematical'
                }
        except Exception as e:
            logger.error(f"Math interpretation error: {e}")
        
        return {
            'response': None,
            'confidence': 0.0,
            'intent': intent,
            'requires_search': True
        }
    
    def _handle_logic(self, query: str) -> Dict[str, Any]:
        """Handle logic puzzles and reasoning problems"""
        query_lower = query.lower()
        
        # Transitive relationships
        if 'if' in query_lower and 'than' in query_lower:
            response = self._solve_transitive_logic(query)
            if response:
                return response
        
        # Classic riddles
        if 'pound of feathers' in query_lower and 'pound of' in query_lower:
            return {
                'response': "**Logic Answer:**\n\nThey weigh **exactly the same** - one pound!\n\n**Explanation:** This is a classic riddle that plays on our intuition. While feathers are less dense than most materials (so a pound of feathers takes up more space), weight is weight. One pound = one pound, regardless of the material.\n\n**The Trick:** People often confuse weight with density. Feathers are less dense, so you need more volume of feathers to equal a pound.",
                'confidence': 0.95,
                'intent': {'primary_intent': 'logic'},
                'requires_search': False,
                'reasoning_type': 'logic_puzzle'
            }
        
        # True/false questions
        if ('true' in query_lower or 'false' in query_lower) and 'all birds' in query_lower and 'fly' in query_lower:
            return {
                'response': "**Logic Answer:** FALSE\n\nNot all birds can fly! Several bird species have lost the ability to fly through evolution:\n\n**Flightless Birds:**\n- Penguins (swim instead)\n- Ostriches (world's largest bird)\n- Emus\n- Kiwis\n- Cassowaries\n\n**Why:** These birds evolved in environments where flight wasn't necessary for survival, and developed other adaptations instead (swimming, running, etc.)",
                'confidence': 0.95,
                'intent': {'primary_intent': 'logic'},
                'requires_search': False,
                'reasoning_type': 'fact_checking'
            }
        
        return {
            'response': None,
            'confidence': 0.0,
            'intent': {'primary_intent': 'logic'},
            'requires_search': True
        }
    
    def _handle_common_sense(self, query: str) -> Dict[str, Any]:
        """Handle common sense reasoning questions"""
        # Use ConceptNet for common sense knowledge
        result = self.concept_utils.answer_common_sense(query)
        if result and result['confidence'] > 0.8:
            return {
                'response': result['response'],
                'confidence': result['confidence'],
                'intent': {'primary_intent': 'common_sense'},
                'requires_search': False,
                'reasoning_type': 'common_sense'
            }
        
        return {
            'response': None,
            'confidence': 0.0,
            'intent': {'primary_intent': 'common_sense'},
            'requires_search': True
        }
    
    def _handle_definition(self, query: str) -> Dict[str, Any]:
        """Handle definition requests"""
        # Extract what needs to be defined
        query_lower = query.lower()
        
        # Common definition patterns
        if 'what is' in query_lower:
            term = query_lower.split('what is')[-1].strip().strip('?').strip()
            # Use ConceptNet for basic definitions
            definition = self.concept_utils.get_basic_definition(term)
            if definition:
                return {
                    'response': f"**Definition of {term}:**\n\n{definition}",
                    'confidence': 0.85,
                    'intent': {'primary_intent': 'definition'},
                    'requires_search': False,
                    'reasoning_type': 'definition'
                }
        
        return {
            'response': None,
            'confidence': 0.0,
            'intent': {'primary_intent': 'definition'},
            'requires_search': True
        }
    
    def _solve_transitive_logic(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve transitive relationship problems"""
        import re
        
        pattern = r'if\s+(\w+)\s+is\s+(greater|less|bigger|smaller|more|fewer)\s+than\s+(\w+)\s+and\s+(\w+)\s+is\s+(greater|less|bigger|smaller|more|fewer)\s+than\s+(\w+)'
        match = re.search(pattern, query.lower())
        
        if match:
            a, rel1, b, b2, rel2, c = match.groups()
            
            if b.lower() == b2.lower():
                # Check if relations are in same direction
                same_direction = (rel1 == rel2) or \
                               (rel1 in ['greater', 'bigger', 'more'] and rel2 in ['greater', 'bigger', 'more']) or \
                               (rel1 in ['less', 'smaller', 'fewer'] and rel2 in ['less', 'smaller', 'fewer'])
                
                if same_direction:
                    relation = 'greater' if rel1 in ['greater', 'bigger', 'more'] else 'less'
                    response = f"""**Logic Solution:**

Given:
- {a} is {rel1} than {b}
- {b} is {rel2} than {c}

**By transitive property:** {a} is {relation} than {c}

**Explanation:** If A > B and B > C, then A > C (transitive property of inequality)"""
                    
                    return {
                        'response': response,
                        'confidence': 0.95,
                        'intent': {'primary_intent': 'logic'},
                        'requires_search': False,
                        'reasoning_type': 'transitive_logic'
                    }
        
        return None