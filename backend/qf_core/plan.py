"""Intent detection and output planning"""
from typing import Dict, Any
import re

def detect_intent(query: str) -> str:
    """
    Detect query intent: research, math, logic, or conversational
    """
    query_lower = query.lower()
    
    # Math intent
    if any(pattern in query_lower for pattern in [
        'solve', 'calculate', 'compute', 'evaluate', 'equation',
        'derivative', 'integral', 'sqrt', 'sin', 'cos'
    ]) or re.search(r'\d+\s*[\+\-\*\/\^]\s*\d+', query):
        return 'math'
    
    # Logic intent
    if any(pattern in query_lower for pattern in [
        'prove', 'assume', 'therefore', 'premise', 'conclusion',
        'valid', 'invalid', 'fallacy', 'argument'
    ]):
        return 'logic'
    
    # Conversational intent
    if len(query_lower.split()) < 4 and any(pattern in query_lower for pattern in [
        'hi', 'hello', 'hey', 'thanks', 'bye', 'how are'
    ]):
        return 'conversational'
    
    # Default to research
    return 'research'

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