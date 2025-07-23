"""Disambiguator - Branch ambiguous terms"""

import re
from typing import List, Dict, Tuple

class Disambiguator:
    """Identify and branch ambiguous terms in queries"""
    
    def __init__(self):
        # Common ambiguous terms and their contexts
        self.ambiguous_terms = {
            "python": ["programming language", "snake", "Monty Python"],
            "java": ["programming language", "coffee", "island"],
            "apple": ["technology company", "fruit", "record label"],
            "bank": ["financial institution", "river bank", "data bank"],
            "bat": ["animal", "sports equipment", "batch file"],
            "spring": ["season", "coiled wire", "water source", "Java framework"],
            "mercury": ["planet", "element", "Roman god"],
            "hypervenom": ["Nike football boots", "fictional concept"]
        }
        
        # Context indicators
        self.context_clues = {
            "programming": ["code", "program", "software", "developer", "function", "variable"],
            "nature": ["animal", "plant", "river", "mountain", "forest", "wildlife"],
            "technology": ["computer", "phone", "app", "device", "software", "hardware"],
            "sports": ["game", "play", "team", "score", "match", "equipment"],
            "finance": ["money", "account", "loan", "investment", "payment"],
            "science": ["element", "chemical", "physics", "biology", "research"]
        }
        
    def identify_ambiguous_terms(self, query: str) -> List[Tuple[str, List[str]]]:
        """Find ambiguous terms in query"""
        query_lower = query.lower()
        found_ambiguous = []
        
        for term, meanings in self.ambiguous_terms.items():
            if term in query_lower:
                found_ambiguous.append((term, meanings))
                
        return found_ambiguous
        
    def detect_context(self, query: str) -> Dict[str, float]:
        """Detect context from query"""
        query_lower = query.lower()
        context_scores = {}
        
        for context, clues in self.context_clues.items():
            score = sum(1 for clue in clues if clue in query_lower)
            if score > 0:
                context_scores[context] = score / len(clues)
                
        return context_scores
        
    def disambiguate(self, query: str) -> Dict[str, any]:
        """
        Full disambiguation process
        Returns expanded queries for ambiguous terms
        """
        ambiguous = self.identify_ambiguous_terms(query)
        context = self.detect_context(query)
        
        if not ambiguous:
            return {
                "original_query": query,
                "is_ambiguous": False,
                "disambiguated_queries": [query],
                "context": context
            }
            
        # Generate disambiguated queries
        disambiguated = []
        
        for term, meanings in ambiguous:
            # If we have strong context, pick the most likely meaning
            if context:
                best_meaning = self._select_best_meaning(term, meanings, context)
                disambiguated.append(query.replace(term, f"{term} ({best_meaning})"))
            else:
                # Generate queries for each meaning
                for meaning in meanings[:2]:  # Limit to top 2 meanings
                    disambiguated.append(query.replace(term, f"{term} ({meaning})"))
                    
        return {
            "original_query": query,
            "is_ambiguous": True,
            "ambiguous_terms": ambiguous,
            "disambiguated_queries": disambiguated or [query],
            "context": context
        }
        
    def _select_best_meaning(self, term: str, meanings: List[str], context: Dict[str, float]) -> str:
        """Select best meaning based on context"""
        # Simple heuristic mapping
        context_meaning_map = {
            "programming": {
                "python": "programming language",
                "java": "programming language",
                "spring": "Java framework"
            },
            "technology": {
                "apple": "technology company"
            },
            "finance": {
                "bank": "financial institution"
            },
            "sports": {
                "bat": "sports equipment",
                "hypervenom": "Nike football boots"
            }
        }
        
        # Find best context
        if context:
            best_context = max(context.items(), key=lambda x: x[1])[0]
            if best_context in context_meaning_map:
                if term in context_meaning_map[best_context]:
                    return context_meaning_map[best_context][term]
                    
        # Default to first meaning
        return meanings[0]