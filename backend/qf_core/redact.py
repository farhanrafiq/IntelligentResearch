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
    if intent == 'definition':
        source_count = reasoning_data.get('source_count', 0) if reasoning_data else 0
        return f"Extracted definition from {source_count} authoritative sources." if source_count else "Compiled definition from available knowledge."
    elif intent == 'factual':
        return "Retrieved factual information from verified sources."
    elif intent == 'math':
        return "Applied mathematical analysis to solve the equation systematically."
    elif intent == 'logic':
        return "Analyzed the logical structure to evaluate validity and identify potential fallacies."
    elif intent == 'analysis':
        return "Synthesized multiple perspectives to provide comprehensive analysis."
    elif intent == 'research':
        source_count = reasoning_data.get('source_count', 0) if reasoning_data else 0
        if source_count > 0:
            return f"Analyzed {source_count} sources to extract relevant information and identify key patterns."
        return "Synthesized information from multiple sources to provide comprehensive insights."
    else:
        return "Processed the query to provide a relevant response."

def strip_self_intro(text: str) -> str:
    """
    Remove or rewrite opening self-introductions
    """
    if not text:
        return text
    
    # Patterns to remove entirely
    self_intro_patterns = [
        r'^(I am|I\'m|We are|Our (AI|platform)|As an AI)[^.]*\.',
        r'^(Hello|Hi),?\s+(I am|I\'m|this is)[^.]*\.',
        r'^(QuantaFONS|Q-Eli)[^.]*\.',
        r'^\s*(Let me introduce|Allow me to introduce)[^.]*\.',
        r'^(My name is|I\'m called)[^.]*\.'
    ]
    
    cleaned = text
    for pattern in self_intro_patterns:
        cleaned = re.sub(pattern, '', cleaned, flags=re.IGNORECASE | re.MULTILINE)
    
    # Remove multiple spaces and clean up
    cleaned = re.sub(r'\s+', ' ', cleaned)
    cleaned = re.sub(r'^\s+', '', cleaned)
    
    return cleaned.strip()

def enforce_answer_first(text: str, query: str, intent: str) -> str:
    """
    Ensure the first sentence directly answers the query
    """
    if not text or intent not in ['definition', 'factual']:
        return text
    
    # Extract the subject of the query
    query_lower = query.lower()
    subject_match = re.search(r'what is\s+(.+?)(\?|$)', query_lower)
    if not subject_match:
        subject_match = re.search(r'who is\s+(.+?)(\?|$)', query_lower)
    if not subject_match:
        subject_match = re.search(r'define\s+(.+?)(\?|$)', query_lower)
    
    if not subject_match:
        return text
    
    subject = subject_match.group(1).strip()
    
    # Check if the text starts with a direct answer
    text_lower = text.lower()
    if subject in text_lower[:100]:  # Check first ~100 chars
        return text
    
    # If not, prepend a direct answer
    article = 'an' if subject[0] in 'aeiou' else 'a'
    if intent == 'definition':
        if 'who' in query_lower:
            prepend = f"{subject.title()} is "
        else:
            prepend = f"{subject.title()} is {article} "
    else:
        prepend = f"The answer is: "
    
    # Only prepend if text doesn't already start with subject
    if not text_lower.startswith(subject):
        text = prepend + text[0].lower() + text[1:] if text else prepend
    
    return text