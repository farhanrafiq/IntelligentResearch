"""Redaction to remove internal thoughts and chain-of-thought"""
import re

def redact_internal_thoughts(text: str) -> str:
    """
    Remove any internal thoughts or chain-of-thought from output
    """
    if not text:
        return text
    
    # Patterns to remove
    thought_patterns = [
        r'Let me think.*?\.',
        r'I need to.*?\.',
        r'First,? I.*?\.',
        r'Now I.*?\.',
        r'Hmm,.*?\.',
        r'Actually,.*?\.',
        r'Wait,.*?\.',
        r'Oh,.*?\.',
        r'Internal thought:.*?\.',
        r'Chain of thought:.*?\.',
        r'Deliberating.*?\.',
        r'Considering.*?\.'
    ]
    
    cleaned = text
    for pattern in thought_patterns:
        cleaned = re.sub(pattern, '', cleaned, flags=re.IGNORECASE)
    
    # Remove multiple spaces and clean up
    cleaned = re.sub(r'\s+', ' ', cleaned)
    cleaned = re.sub(r'\s+([.,!?])', r'\1', cleaned)
    
    return cleaned.strip()

def create_reasoning_summary(intent: str, reasoning_data: dict = None) -> str:
    """
    Create a 1-2 sentence high-level reasoning summary
    """
    if not reasoning_data:
        if intent == 'math':
            return "Applied mathematical analysis to solve the equation systematically."
        elif intent == 'logic':
            return "Analyzed the logical structure to evaluate validity and identify potential fallacies."
        elif intent == 'research':
            return "Synthesized information from multiple sources to provide comprehensive insights."
        else:
            return "Processed the query to provide a relevant response."
    
    # Custom reasoning based on data
    if reasoning_data.get('type') == 'math':
        return f"Solved the mathematical problem using algebraic methods, arriving at {reasoning_data.get('result', 'a solution')}."
    elif reasoning_data.get('type') == 'logic':
        validity = reasoning_data.get('validity', 'unknown')
        return f"Evaluated the logical argument and determined it to be {validity}."
    else:
        source_count = reasoning_data.get('source_count', 0)
        if source_count > 0:
            return f"Analyzed {source_count} sources to extract relevant information and identify key patterns."
        return "Processed available information to formulate a comprehensive response."