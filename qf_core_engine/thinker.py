"""
Thinker Module for QF Core Engine
Main reasoning engine that orchestrates math, logic, and common sense
"""

import logging
from typing import Dict, Any, Optional, List, Tuple
import re
from datetime import datetime

from .intent_classifier import IntentClassifier
from .math_interpreter import MathInterpreter
from .conceptnet_utils import ConceptNetUtils

logger = logging.getLogger(__name__)

class Thinker:
    """
    Main reasoning engine that thinks through problems step by step
    """
    
    def __init__(self, sentence_model=None):
        self.intent_classifier = IntentClassifier(model=sentence_model)
        self.math_interpreter = MathInterpreter()
        self.conceptnet = ConceptNetUtils()
        
        # Store reasoning chains for complex problems
        self.reasoning_chains = []
        
    def think(self, query: str, cleaned_text: Optional[str] = None) -> Dict[str, Any]:
        """
        Main thinking entry point - processes query through reasoning pipeline
        
        Returns: {
            'response': str,  # Natural language response
            'reasoning': List[str],  # Step-by-step reasoning
            'confidence': float,  # Confidence in answer
            'method': str,  # How it was solved
            'data': Any  # Supporting data/calculations
        }
        """
        logger.info(f"Thinking about: {query}")
        
        # Reset reasoning chain
        self.reasoning_chains = []
        
        # Step 1: Classify intent
        intent, confidence = self.intent_classifier.classify(query)
        self._add_reasoning(f"Identified query type as '{intent}' with confidence {confidence:.2f}")
        
        # Step 2: Route to appropriate handler
        result = None
        
        if intent == "math":
            result = self._handle_math(query)
        elif intent == "logic":
            result = self._handle_logic(query)
        elif intent == "common_sense":
            result = self._handle_common_sense(query)
        elif intent == "how_to":
            result = self._handle_how_to(query, cleaned_text)
        else:  # fact_retrieval or unknown
            result = self._handle_fact_retrieval(query, cleaned_text)
        
        # Step 3: If no result from primary handler, try fallback reasoning
        if not result or result.get('confidence', 0) < 0.3:
            self._add_reasoning("Primary method unsuccessful, trying fallback reasoning")
            result = self._fallback_reasoning(query, cleaned_text)
        
        # Step 4: Format final response
        return self._format_response(result, query)
    
    def _handle_math(self, query: str) -> Dict[str, Any]:
        """Handle mathematical queries"""
        self._add_reasoning("Processing as mathematical problem")
        
        # Use math interpreter
        math_result = self.math_interpreter.solve_math(query)
        
        if math_result['solution'] is not None:
            self._add_reasoning(f"Mathematical solution found: {math_result['explanation']}")
            
            # Create natural language response
            response = self._create_math_response(query, math_result)
            
            return {
                'response': response,
                'confidence': 0.95,
                'method': math_result['method'],
                'data': math_result
            }
        
        return {'response': None, 'confidence': 0}
    
    def _handle_logic(self, query: str) -> Dict[str, Any]:
        """Handle logical reasoning queries"""
        self._add_reasoning("Processing as logical reasoning problem")
        
        # Check for transitive relationships (A > B, B > C, therefore A > C)
        transitive_result = self._check_transitive_logic(query)
        if transitive_result:
            return transitive_result
        
        # Check for logical comparisons
        comparison_result = self._check_logical_comparison(query)
        if comparison_result:
            return comparison_result
        
        # Check for true/false questions
        truth_result = self._check_truth_value(query)
        if truth_result:
            return truth_result
        
        return {'response': None, 'confidence': 0}
    
    def _handle_common_sense(self, query: str) -> Dict[str, Any]:
        """Handle common sense queries"""
        self._add_reasoning("Processing using common sense knowledge")
        
        # Use ConceptNet utilities
        cs_result = self.conceptnet.get_common_sense_answer(query)
        
        if cs_result:
            self._add_reasoning(f"Found common sense answer with confidence {cs_result['confidence']}")
            
            response = cs_result['answer']
            
            # Add related concepts for richer response
            key_concepts = self._extract_key_concepts(query)
            for concept in key_concepts:
                related = self.conceptnet.get_related_concepts(concept)
                if related:
                    response += f"\n\nRelated concepts: {', '.join(related[:5])}"
                    break
            
            return {
                'response': response,
                'confidence': cs_result['confidence'],
                'method': 'common_sense',
                'data': cs_result
            }
        
        return {'response': None, 'confidence': 0}
    
    def _handle_how_to(self, query: str, cleaned_text: Optional[str]) -> Dict[str, Any]:
        """Handle how-to queries"""
        self._add_reasoning("Processing as how-to/instructional query")
        
        # Extract the main action
        action_match = re.search(r'how (?:to|do|can I)\s+(.+?)(?:\?|$)', query.lower())
        if action_match:
            action = action_match.group(1)
            self._add_reasoning(f"Extracted action: '{action}'")
            
            # Generate structured steps (would normally search knowledge base)
            response = self._generate_how_to_response(action, cleaned_text)
            
            return {
                'response': response,
                'confidence': 0.7,
                'method': 'how_to_generation',
                'data': {'action': action}
            }
        
        return {'response': None, 'confidence': 0}
    
    def _handle_fact_retrieval(self, query: str, cleaned_text: Optional[str]) -> Dict[str, Any]:
        """Handle factual queries - use provided context if available"""
        self._add_reasoning("Processing as fact retrieval query")
        
        if cleaned_text:
            # Extract key information from cleaned text
            response = self._extract_factual_answer(query, cleaned_text)
            if response:
                return {
                    'response': response,
                    'confidence': 0.8,
                    'method': 'fact_extraction',
                    'data': {'source': 'provided_context'}
                }
        
        # If no context, provide a structured response indicating need for search
        return {
            'response': f"To answer '{query}', I would need to search for current information. Based on the query, this appears to be asking about factual information that would benefit from web search results.",
            'confidence': 0.3,
            'method': 'needs_search',
            'data': {}
        }
    
    def _check_transitive_logic(self, query: str) -> Optional[Dict[str, Any]]:
        """Check for transitive logical relationships"""
        # Pattern: If A > B and B > C, what about A and C?
        pattern = r'if\s+(\w+)\s+is\s+(greater|less|more|fewer)\s+than\s+(\w+)\s+and\s+(\w+)\s+is\s+(greater|less|more|fewer)\s+than\s+(\w+)'
        match = re.search(pattern, query.lower())
        
        if match:
            a, rel1, b, b2, rel2, c = match.groups()
            
            if b == b2:  # Ensure middle term matches
                self._add_reasoning(f"Found transitive relationship: {a} {rel1} {b} {rel2} {c}")
                
                if rel1 == rel2:  # Same relationship
                    conclusion = f"{a} is {rel1} than {c}"
                    explanation = f"By transitive property: if {a} > {b} and {b} > {c}, then {a} > {c}"
                else:
                    conclusion = "Cannot determine the relationship"
                    explanation = "The relationships are different, so we cannot apply transitivity directly"
                
                response = f"{conclusion}. {explanation}"
                
                return {
                    'response': response,
                    'confidence': 0.95,
                    'method': 'transitive_logic',
                    'data': {'relationship': 'transitive', 'terms': [a, b, c]}
                }
        
        return None
    
    def _check_logical_comparison(self, query: str) -> Optional[Dict[str, Any]]:
        """Check for logical comparisons"""
        # Use conceptnet for comparisons
        cs_result = self.conceptnet._answer_comparison(query.lower())
        if cs_result:
            return {
                'response': cs_result['answer'],
                'confidence': cs_result['confidence'],
                'method': 'logical_comparison',
                'data': cs_result
            }
        
        return None
    
    def _check_truth_value(self, query: str) -> Optional[Dict[str, Any]]:
        """Check truth value of statements"""
        if "true" in query.lower() or "false" in query.lower() or "correct" in query.lower():
            # All birds can fly?
            if "all birds" in query.lower() and "fly" in query.lower():
                response = "False. Not all birds can fly. Examples of flightless birds include penguins, ostriches, emus, and kiwis. These birds have evolved for different modes of life that don't require flight."
                
                return {
                    'response': response,
                    'confidence': 0.95,
                    'method': 'truth_evaluation',
                    'data': {'statement': 'all birds can fly', 'truth_value': False}
                }
        
        return None
    
    def _fallback_reasoning(self, query: str, cleaned_text: Optional[str]) -> Dict[str, Any]:
        """Fallback reasoning when primary methods fail"""
        self._add_reasoning("Applying general reasoning patterns")
        
        # Try to infer what the user wants
        query_lower = query.lower()
        
        # Check for implicit math
        numbers = re.findall(r'\d+(?:\.\d+)?', query)
        if len(numbers) >= 2:
            self._add_reasoning("Found numbers in query, attempting mathematical interpretation")
            math_result = self.math_interpreter.solve_math(query)
            if math_result['solution'] is not None:
                return {
                    'response': self._create_math_response(query, math_result),
                    'confidence': 0.6,
                    'method': 'implicit_math',
                    'data': math_result
                }
        
        # Check for implicit comparisons
        if any(word in query_lower for word in ['or', 'versus', 'vs', 'better', 'worse']):
            response = self._handle_comparison_reasoning(query)
            if response:
                return response
        
        # Default response
        return {
            'response': "I need more context or information to provide a complete answer to this query.",
            'confidence': 0.2,
            'method': 'insufficient_context',
            'data': {}
        }
    
    def _create_math_response(self, query: str, math_result: Dict[str, Any]) -> str:
        """Create natural language response for math results"""
        solution = math_result['solution']
        explanation = math_result['explanation']
        method = math_result['method']
        
        # Format based on method
        if method == 'percentage':
            return f"The answer is {solution}. {explanation}"
        elif method == 'unit_conversion':
            return f"The conversion result is {solution}. {explanation}"
        elif method.startswith('word_problem'):
            return f"Let me solve this step by step: {explanation}. Therefore, the answer is {solution}."
        elif method == 'comparison':
            return f"{explanation}"
        else:
            return f"The calculation gives us {solution}. {explanation}"
    
    def _generate_how_to_response(self, action: str, context: Optional[str]) -> str:
        """Generate a how-to response"""
        # This would normally use a knowledge base or context
        # For now, provide a structured template
        
        response = f"Here's a general approach to {action}:\n\n"
        response += "1. **Preparation**: Gather necessary materials and information\n"
        response += "2. **Planning**: Outline the steps you'll need to take\n"
        response += "3. **Execution**: Follow the plan step by step\n"
        response += "4. **Review**: Check your results and make adjustments as needed\n\n"
        response += "For specific steps, I would need more context about your particular situation."
        
        return response
    
    def _extract_factual_answer(self, query: str, context: str) -> Optional[str]:
        """Extract factual answer from context"""
        # Simple extraction based on query keywords
        query_words = set(query.lower().split())
        context_sentences = context.split('. ')
        
        # Find most relevant sentence
        best_sentence = None
        best_score = 0
        
        for sentence in context_sentences:
            sentence_words = set(sentence.lower().split())
            overlap = len(query_words & sentence_words)
            if overlap > best_score:
                best_score = overlap
                best_sentence = sentence
        
        if best_sentence and best_score > 2:
            return f"Based on the available information: {best_sentence}"
        
        return None
    
    def _handle_comparison_reasoning(self, query: str) -> Optional[Dict[str, Any]]:
        """Handle comparison reasoning"""
        # Extract items being compared
        items = re.findall(r'\b(\w+)\s+(?:or|versus|vs)\s+(\w+)\b', query.lower())
        
        if items:
            item1, item2 = items[0]
            response = f"Comparing {item1} and {item2} requires considering multiple factors. "
            response += f"Each has its own advantages depending on the specific context and requirements."
            
            return {
                'response': response,
                'confidence': 0.5,
                'method': 'comparison_analysis',
                'data': {'items': [item1, item2]}
            }
        
        return None
    
    def _extract_key_concepts(self, text: str) -> List[str]:
        """Extract key concepts from text"""
        # Simple noun extraction
        words = text.lower().split()
        # Filter common words
        stop_words = {'the', 'a', 'an', 'is', 'are', 'was', 'were', 'what', 'why', 'how', 'when', 'where'}
        concepts = [w for w in words if len(w) > 3 and w not in stop_words]
        return concepts[:3]  # Return top 3
    
    def _add_reasoning(self, step: str):
        """Add a reasoning step"""
        self.reasoning_chains.append(f"[{datetime.now().strftime('%H:%M:%S')}] {step}")
        logger.info(f"Reasoning: {step}")
    
    def _format_response(self, result: Dict[str, Any], original_query: str) -> Dict[str, Any]:
        """Format the final response"""
        if not result or not result.get('response'):
            result = {
                'response': f"I'm thinking about '{original_query}' but need more information to provide a complete answer.",
                'confidence': 0.1,
                'method': 'needs_more_info',
                'data': {}
            }
        
        # Add reasoning chain
        result['reasoning'] = self.reasoning_chains
        
        # Ensure response is natural and complete
        response = result['response']
        if not response.endswith('.') and not response.endswith('?') and not response.endswith('!'):
            response += '.'
        
        result['response'] = response
        
        return result