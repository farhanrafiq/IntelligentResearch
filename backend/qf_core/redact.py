"""
Redactor - Strips self-introduction and enforces answer-first
"""

import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)

class Redactor:
    """Redacts self-introduction and enforces answer-first policy"""
    
    def __init__(self):
        # Patterns to remove
        self.self_intro_patterns = [
            r'^I am [^.]+\.',
            r'^We are [^.]+\.',
            r'^As an? AI[^.]+\.',
            r'^QuantaFONS[^.]+\.',
            r'^Q-Eli[^.]+\.',
            r'^This platform[^.]+\.',
            r'^Our system[^.]+\.',
            r'^Hello[,!]\s*I[^.]+\.',
            r'^Hi[,!]\s*I[^.]+\.',
        ]
        
        # Patterns that indicate meandering starts
        self.meandering_patterns = [
            r'^(Well|So|Now|Actually|Basically|You see)[,\s]',
            r'^Let me (explain|tell you|help you understand)',
            r'^To answer your question',
            r'^That\'s an? (good|great|interesting) question',
        ]
    
    async def redact(self, text: str, intent: str) -> str:
        """
        Redact text and enforce policies
        
        Args:
            text: Original text
            intent: Intent type (definition, analysis, etc.)
            
        Returns:
            Redacted text
        """
        # Strip self-introduction
        text = self.strip_self_intro(text)
        
        # Enforce answer-first for definitions
        if intent == "definition":
            text = self.enforce_answer_first(text)
        
        # Clean up any remaining issues
        text = self.clean_text(text)
        
        return text
    
    def strip_self_intro(self, text: str) -> str:
        """Remove self-introduction patterns"""
        
        lines = text.split('\n')
        cleaned_lines = []
        
        for line in lines:
            line_stripped = line.strip()
            
            # Check if line starts with self-intro pattern
            is_self_intro = False
            for pattern in self.self_intro_patterns:
                if re.match(pattern, line_stripped, re.IGNORECASE):
                    is_self_intro = True
                    # Try to salvage the rest of the line
                    match = re.match(pattern, line_stripped, re.IGNORECASE)
                    if match:
                        remainder = line_stripped[match.end():].strip()
                        if remainder:
                            line_stripped = remainder
                        else:
                            break
                    break
            
            if not is_self_intro or line_stripped:
                cleaned_lines.append(line_stripped)
        
        return '\n'.join(cleaned_lines)
    
    def enforce_answer_first(self, text: str) -> str:
        """Ensure answer comes first for definition queries"""
        
        # Check if text starts with meandering
        first_sentence = text.split('.')[0] if '.' in text else text
        
        for pattern in self.meandering_patterns:
            if re.match(pattern, first_sentence, re.IGNORECASE):
                # Remove meandering start
                text = re.sub(pattern, '', text, count=1, flags=re.IGNORECASE)
                break
        
        # Ensure it starts with the actual answer
        if not self._starts_with_definition(text):
            # Try to find the definition in the text
            definition = self._extract_definition(text)
            if definition:
                # Move definition to the front
                text = definition + "\n\n" + text.replace(definition, "")
        
        return text.strip()
    
    def clean_text(self, text: str) -> str:
        """Final cleanup of text"""
        
        # Remove multiple spaces
        text = re.sub(r'\s+', ' ', text)
        
        # Remove multiple newlines
        text = re.sub(r'\n{3,}', '\n\n', text)
        
        # Ensure proper sentence ending
        if text and not text[-1] in '.!?':
            text += '.'
        
        return text.strip()
    
    def _starts_with_definition(self, text: str) -> bool:
        """Check if text starts with a definition"""
        
        # Patterns that indicate a definition start
        definition_starts = [
            r'^[A-Z][^.]+\s+is\s+',
            r'^[A-Z][^.]+\s+are\s+',
            r'^[A-Z][^.]+\s+refers to\s+',
            r'^[A-Z][^.]+\s+means\s+',
            r'^[A-Z][^.]+\s+describes\s+',
        ]
        
        first_sentence = text.split('.')[0] if '.' in text else text
        
        for pattern in definition_starts:
            if re.match(pattern, first_sentence):
                return True
        
        return False
    
    def _extract_definition(self, text: str) -> Optional[str]:
        """Try to extract a definition from the text"""
        
        # Look for sentences with "is" that might be definitions
        sentences = text.split('.')
        
        for sentence in sentences:
            if ' is ' in sentence or ' are ' in sentence:
                # Check if it looks like a definition
                if not any(word in sentence.lower() for word in ['i am', 'we are', 'this is', 'that is']):
                    return sentence.strip() + '.'
        
        return None