"""
Intent Classifier for QF Core Engine
Classifies queries into categories for appropriate routing
"""

import logging
from typing import Dict, List, Tuple
import re
from sentence_transformers import SentenceTransformer
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

logger = logging.getLogger(__name__)

class IntentClassifier:
    """Classifies user queries into intent categories"""
    
    def __init__(self, model=None):
        self.model = model
        
        # Define intent patterns with examples
        self.intent_patterns = {
            "math": {
                "keywords": ["calculate", "compute", "solve", "equation", "add", "subtract", 
                            "multiply", "divide", "percentage", "ratio", "convert", "how many",
                            "total", "sum", "difference", "product", "average", "mean"],
                "patterns": [
                    r'\d+\s*[\+\-\*\/\%]\s*\d+',  # Basic arithmetic
                    r'what is \d+ (plus|minus|times|divided by) \d+',
                    r'convert \d+ \w+ to \w+',  # Unit conversion
                    r'(\d+%|\d+ percent) of \d+',  # Percentage
                    r'if .* then how (much|many)',  # Word problems
                ],
                "examples": [
                    "What is 25% of 80?",
                    "Calculate 15 + 37",
                    "If I have 5 apples and buy 3 more, how many do I have?",
                    "Convert 100 miles to kilometers"
                ]
            },
            "logic": {
                "keywords": ["if", "then", "implies", "therefore", "because", "since",
                           "conclude", "deduce", "infer", "prove", "compare", "greater",
                           "less", "equal", "between"],
                "patterns": [
                    r'if .* then .*',
                    r'.* (greater|less|more|fewer) than .*',
                    r'which is (bigger|smaller|larger)',
                    r'(true|false|correct|incorrect) that',
                ],
                "examples": [
                    "If A is greater than B and B is greater than C, what about A and C?",
                    "Is it true that all birds can fly?",
                    "Which is heavier: a pound of feathers or a pound of gold?"
                ]
            },
            "common_sense": {
                "keywords": ["why", "how come", "what happens", "usually", "normally",
                           "typically", "common", "obvious", "clearly", "naturally"],
                "patterns": [
                    r'why (do|does|is|are)',
                    r'what happens (when|if)',
                    r'is it (normal|usual|common)',
                    r'can .* (do|be|have)',
                ],
                "examples": [
                    "Why is the sky blue?",
                    "What happens when ice melts?",
                    "Can fish breathe underwater?",
                    "Is it normal for cats to purr?"
                ]
            },
            "fact_retrieval": {
                "keywords": ["what", "who", "when", "where", "which", "define", "meaning",
                           "tell me about", "explain", "describe"],
                "patterns": [
                    r'(what|who|when|where|which) (is|are|was|were)',
                    r'define \w+',
                    r'tell me about',
                    r'(explain|describe) \w+',
                ],
                "examples": [
                    "What is quantum computing?",
                    "Who invented the telephone?",
                    "Define artificial intelligence",
                    "Tell me about climate change"
                ]
            },
            "how_to": {
                "keywords": ["how to", "steps", "guide", "tutorial", "instructions",
                           "procedure", "method", "way to", "tips"],
                "patterns": [
                    r'how (to|do|can)',
                    r'(steps|guide|tutorial) (to|for)',
                    r'(best|easiest|quickest) way to',
                ],
                "examples": [
                    "How to bake a cake?",
                    "Steps to learn programming",
                    "Best way to save money"
                ]
            }
        }
        
    def classify(self, query: str) -> Tuple[str, float]:
        """
        Classify the intent of a query
        Returns: (intent_type, confidence_score)
        """
        query_lower = query.lower()
        scores = {}
        
        # Check each intent category
        for intent, config in self.intent_patterns.items():
            score = 0.0
            
            # Check keywords
            keyword_matches = sum(1 for kw in config["keywords"] if kw in query_lower)
            score += keyword_matches * 0.3
            
            # Check patterns
            pattern_matches = sum(1 for pattern in config["patterns"] 
                                if re.search(pattern, query_lower))
            score += pattern_matches * 0.5
            
            # If we have sentence embeddings, check similarity to examples
            if self.model and config["examples"]:
                try:
                    query_embedding = self.model.encode([query])
                    example_embeddings = self.model.encode(config["examples"])
                    similarities = cosine_similarity(query_embedding, example_embeddings)[0]
                    max_similarity = np.max(similarities)
                    score += max_similarity * 0.2
                except:
                    pass
            
            scores[intent] = min(score, 1.0)  # Cap at 1.0
        
        # Get the highest scoring intent
        if scores:
            best_intent = max(scores.items(), key=lambda x: x[1])
            # If confidence is too low, default to fact_retrieval
            if best_intent[1] < 0.2:
                return ("fact_retrieval", 0.5)
            return best_intent
        
        return ("fact_retrieval", 0.5)  # Default
    
    def get_intent_details(self, intent: str) -> Dict:
        """Get detailed information about an intent"""
        return self.intent_patterns.get(intent, {})