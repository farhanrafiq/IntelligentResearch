"""Intent detection and output planning"""
from typing import Dict, Any, Tuple
import re

def detect_intent(query: str) -> Tuple[str, Dict[str, Any]]:
    """
    Detect query intent with strict rules for definitions
    Returns: (intent, policy_flags)
    """
    query_lower = query.lower().strip()
    
    # CRITICAL: Definition intent triggers (must check first)
    definition_patterns = [
        r'^(what|who|when|where)\s+is\b',
        r'^define\b',
        r'^(explain|describe)\b.*\b(in brief|briefly)?$'
    ]
    
    if any(re.search(pattern, query_lower, re.IGNORECASE) for pattern in definition_patterns):
        return 'definition', {
            'temperature': 0.2,
            'retrieval_required': True,
            'min_sources': 3,
            'allow_self_reference': False,
            'output_template': 'definition'
        }
    
    # Factual intent (similar to definition but broader)
    if re.search(r'^(how much|how many|when was|where is|list)', query_lower):
        return 'factual', {
            'temperature': 0.2,
            'retrieval_required': True,
            'min_sources': 2,
            'allow_self_reference': False,
            'output_template': 'factual'
        }
    
    # Math intent
    if any(pattern in query_lower for pattern in [
        'solve', 'calculate', 'compute', 'evaluate', 'equation',
        'derivative', 'integral', 'sqrt', 'sin', 'cos'
    ]) or re.search(r'\d+\s*[\+\-\*\/\^]\s*\d+', query):
        return 'math', {
            'temperature': 0.4,
            'retrieval_required': False,
            'allow_self_reference': False,
            'output_template': 'math'
        }
    
    # Logic intent
    if any(pattern in query_lower for pattern in [
        'prove', 'assume', 'therefore', 'premise', 'conclusion',
        'valid', 'invalid', 'fallacy', 'argument'
    ]):
        return 'logic', {
            'temperature': 0.4,
            'retrieval_required': False,
            'allow_self_reference': False,
            'output_template': 'logic'
        }
    
    # Analysis/strategy intent
    if any(pattern in query_lower for pattern in [
        'analyze', 'compare', 'evaluate', 'assess', 'strategy',
        'pros and cons', 'advantages', 'disadvantages'
    ]):
        return 'analysis', {
            'temperature': 0.5,
            'retrieval_required': True,
            'min_sources': 2,
            'allow_self_reference': False,
            'output_template': 'analysis'
        }
    
    # Check for self-reference block
    allow_self_ref = any(word in query_lower for word in [
        'quantafons', 'q-eli', 'about you', 'what can you do',
        'your capabilities', 'who are you'
    ])
    
    # Conversational intent
    if len(query_lower.split()) < 4 and any(pattern in query_lower for pattern in [
        'hi', 'hello', 'hey', 'thanks', 'bye', 'how are'
    ]):
        return 'conversational', {
            'temperature': 0.7,
            'retrieval_required': False,
            'allow_self_reference': allow_self_ref,
            'output_template': 'conversational'
        }
    
    # Default to research
    return 'research', {
        'temperature': 0.5,
        'retrieval_required': True,
        'min_sources': 3,
        'allow_self_reference': allow_self_ref,
        'output_template': 'research'
    }

def get_output_template(intent: str) -> Dict[str, Any]:
    """
    Get output template based on intent
    """
    templates = {
        'research': {
            'format': 'comprehensive',
            'sections': ['answer', 'bullets', 'sources'],
            'style': 'informative'
        },
        'math': {
            'format': 'step-by-step',
            'sections': ['steps', 'result', 'validation'],
            'style': 'precise'
        },
        'logic': {
            'format': 'structured',
            'sections': ['premises', 'inference', 'conclusion'],
            'style': 'analytical'
        },
        'conversational': {
            'format': 'brief',
            'sections': ['response'],
            'style': 'friendly'
        }
    }
    
    return templates.get(intent, templates['research'])