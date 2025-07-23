"""Intent Classifier - Sense & tag query type"""

import re
from typing import Dict, List, Tuple

class IntentClassifier:
    """Classify user query intent: definition, math, logic, comparison, etc."""
    
    def __init__(self):
        self.patterns = {
            "definition": [
                r"^what\s+(is|are)\s+",
                r"^define\s+",
                r"^explain\s+",
                r"^describe\s+",
                r"meaning\s+of",
                r"definition\s+of"
            ],
            "math": [
                r"\d+\s*[\+\-\*/]\s*\d+",
                r"calculate",
                r"solve",
                r"percent(age)?",
                r"convert\s+\d+",
                r"how\s+much",
                r"how\s+many",
                r"\d+\s*(meters?|feet|kg|lbs?|miles?|km)"
            ],
            "logic": [
                r"if\s+.+\s+then",
                r"all\s+.+\s+are",
                r"some\s+.+\s+are", 
                r"therefore",
                r"implies",
                r"contradict",
                r"valid\s+argument",
                r"logical\s+fallacy"
            ],
            "comparison": [
                r"compare",
                r"difference\s+between",
                r"versus|vs\.?",
                r"better\s+than",
                r"pros?\s+and\s+cons?"
            ],
            "procedural": [
                r"^how\s+to\s+",
                r"^how\s+do\s+(i|you)",
                r"steps?\s+to",
                r"guide\s+to",
                r"tutorial"
            ],
            "causal": [
                r"^why\s+",
                r"reason\s+for",
                r"cause\s+of",
                r"because",
                r"leads?\s+to"
            ],
            "factual": [
                r"^when\s+",
                r"^where\s+",
                r"^who\s+",
                r"^which\s+",
                r"facts?\s+about"
            ]
        }
        
    def classify(self, query: str) -> Tuple[str, float, List[str]]:
        """
        Classify query intent
        Returns: (primary_intent, confidence, secondary_intents)
        """
        query_lower = query.lower().strip()
        scores = {}
        
        # Check each intent pattern
        for intent, patterns in self.patterns.items():
            score = 0
            for pattern in patterns:
                if re.search(pattern, query_lower):
                    score += 1
            if score > 0:
                scores[intent] = score / len(patterns)
        
        if not scores:
            # Default to factual if no patterns match
            return "factual", 0.5, []
            
        # Sort by score
        sorted_intents = sorted(scores.items(), key=lambda x: x[1], reverse=True)
        primary = sorted_intents[0][0]
        confidence = sorted_intents[0][1]
        
        # Get secondary intents with score > 0.3
        secondary = [intent for intent, score in sorted_intents[1:] if score > 0.3]
        
        return primary, confidence, secondary
        
    def extract_entities(self, query: str) -> Dict[str, List[str]]:
        """Extract key entities from query"""
        entities = {
            "numbers": re.findall(r'\b\d+(?:\.\d+)?\b', query),
            "units": re.findall(r'\b(meters?|feet|kg|lbs?|miles?|km|celsius|fahrenheit|dollars?|euros?)\b', query.lower()),
            "operators": re.findall(r'[\+\-\*/]|plus|minus|times|divided', query.lower()),
            "comparisons": re.findall(r'\b(more|less|greater|smaller|better|worse)\b', query.lower())
        }
        
        # Remove empty lists
        return {k: v for k, v in entities.items() if v}