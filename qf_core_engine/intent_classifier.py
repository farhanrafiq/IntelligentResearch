"""
Intent Classification Module for QF Core Engine
Determines the type of query and appropriate reasoning method
"""

import re
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)

class IntentClassifier:
    """
    Classifies user queries into different intent categories
    to route them to appropriate reasoning modules.
    """
    
    def __init__(self):
        # Define patterns for different intent types
        self.math_patterns = [
            r'\d+\s*[\+\-\*\/÷×]\s*\d+',  # Basic arithmetic
            r'calculate',
            r'solve',
            r'compute',
            r'how much is',
            r'what is \d+',
            r'percentage',
            r'percent',
            r'convert.*to',
            r'if i have \d+.*how many',
            r'word problem'
        ]
        
        self.logic_patterns = [
            r'if.*then',
            r'true or false',
            r'is it true',
            r'logical',
            r'reasoning',
            r'deduce',
            r'infer',
            r'transitive',
            r'all.*are',
            r'some.*are',
            r'puzzle',
            r'riddle'
        ]
        
        self.common_sense_patterns = [
            r'why.*sky.*blue',
            r'why.*grass.*green',
            r'what happens.*when',
            r'can.*fish.*breathe',
            r'why.*fall',
            r'normal.*to',
            r'usual.*for',
            r'common.*sense',
            r'obvious'
        ]
        
        self.definition_patterns = [
            r'what is a?\s*\w+',
            r'define',
            r'definition of',
            r'meaning of',
            r'what does.*mean',
            r'explain what'
        ]
        
        self.how_to_patterns = [
            r'how to',
            r'how do i',
            r'how can i',
            r'steps to',
            r'tutorial',
            r'guide',
            r'instructions'
        ]
    
    def classify(self, query: str) -> Dict[str, Any]:
        """
        Classify the intent of a query.
        
        Args:
            query: The user's input query
            
        Returns:
            Dict containing primary_intent, confidence, and sub_intents
        """
        query_lower = query.lower()
        
        # Check each pattern type
        scores = {
            'math': self._check_patterns(query_lower, self.math_patterns),
            'logic': self._check_patterns(query_lower, self.logic_patterns),
            'common_sense': self._check_patterns(query_lower, self.common_sense_patterns),
            'definition': self._check_patterns(query_lower, self.definition_patterns),
            'how_to': self._check_patterns(query_lower, self.how_to_patterns),
            'fact_retrieval': 0.3  # Default baseline score
        }
        
        # Additional heuristics
        if any(char in query for char in ['+', '-', '*', '/', '÷', '×', '=']):
            scores['math'] += 0.5
        
        if '?' in query:
            scores['fact_retrieval'] += 0.1
        
        if 'why' in query_lower:
            scores['common_sense'] += 0.2
        
        # Find primary intent
        primary_intent = max(scores.items(), key=lambda x: x[1])
        
        # Normalize confidence
        total_score = sum(scores.values())
        confidence = primary_intent[1] / total_score if total_score > 0 else 0.5
        
        return {
            'primary_intent': primary_intent[0],
            'confidence': min(confidence, 0.95),  # Cap at 0.95
            'scores': scores,
            'query_type': self._determine_query_type(query)
        }
    
    def _check_patterns(self, query: str, patterns: list) -> float:
        """Check how many patterns match the query"""
        score = 0.0
        for pattern in patterns:
            if re.search(pattern, query, re.IGNORECASE):
                score += 1.0
        return score / len(patterns) if patterns else 0.0
    
    def _determine_query_type(self, query: str) -> str:
        """Determine if query is a question, statement, or command"""
        query = query.strip()
        
        if query.endswith('?'):
            return 'question'
        elif any(query.lower().startswith(cmd) for cmd in ['calculate', 'solve', 'convert', 'define']):
            return 'command'
        else:
            return 'statement'