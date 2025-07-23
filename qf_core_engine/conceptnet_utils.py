"""
ConceptNet Utilities for QF Core Engine
Provides common sense knowledge and reasoning
"""

import logging
import re
from typing import Dict, List, Any, Optional, Tuple
import json

logger = logging.getLogger(__name__)

class ConceptNetUtils:
    """
    Utilities for common sense reasoning using built-in knowledge
    Note: This is a lightweight implementation without external API calls
    """
    
    def __init__(self):
        # Built-in common sense knowledge base
        self.common_sense_facts = {
            "sky": {
                "color": "blue",
                "reason": "Rayleigh scattering of sunlight by air molecules",
                "related": ["atmosphere", "light", "scattering"]
            },
            "water": {
                "state_changes": {
                    "freeze": {"temp": 0, "unit": "celsius", "result": "ice"},
                    "boil": {"temp": 100, "unit": "celsius", "result": "steam"}
                },
                "properties": ["liquid", "transparent", "essential for life"]
            },
            "ice": {
                "properties": ["solid", "cold", "floats on water"],
                "melts_to": "water",
                "temperature": "below 0°C"
            },
            "fire": {
                "properties": ["hot", "burns", "produces light"],
                "needs": ["oxygen", "fuel", "heat"],
                "produces": ["heat", "light", "smoke", "carbon dioxide"]
            },
            "gravity": {
                "effect": "pulls objects toward Earth",
                "causes": ["objects fall", "weight", "tides"],
                "discovered_by": "Isaac Newton"
            }
        }
        
        # Common sense relationships
        self.relationships = {
            "is_a": {
                "dog": ["animal", "mammal", "pet"],
                "cat": ["animal", "mammal", "pet"],
                "bird": ["animal", "vertebrate"],
                "car": ["vehicle", "machine"],
                "apple": ["fruit", "food"],
                "water": ["liquid", "substance", "compound"]
            },
            "can": {
                "fish": ["swim", "breathe underwater"],
                "birds": ["fly", "sing", "build nests"],
                "dogs": ["bark", "run", "smell well"],
                "cats": ["meow", "climb", "see in dark"],
                "humans": ["think", "speak", "use tools"]
            },
            "has": {
                "bird": ["wings", "feathers", "beak"],
                "dog": ["tail", "fur", "four legs"],
                "car": ["wheels", "engine", "seats"],
                "tree": ["leaves", "branches", "roots"]
            },
            "found_in": {
                "fish": ["water", "ocean", "river", "aquarium"],
                "bird": ["sky", "tree", "nest"],
                "tree": ["forest", "park", "garden"]
            }
        }
        
        # Physical properties and laws
        self.physical_laws = {
            "heavier_sinks": "Objects denser than water sink, less dense objects float",
            "heat_rises": "Hot air is less dense and rises above cold air",
            "opposites_attract": "In magnetism, opposite poles attract",
            "action_reaction": "Every action has an equal and opposite reaction"
        }
        
        # Common comparisons
        self.comparisons = {
            "size": {
                "elephant": 100,
                "human": 10,
                "dog": 5,
                "cat": 3,
                "mouse": 1
            },
            "speed": {
                "cheetah": 100,
                "car": 80,
                "human_run": 15,
                "human_walk": 5,
                "snail": 0.03
            },
            "intelligence": {
                "human": 100,
                "dolphin": 80,
                "chimpanzee": 75,
                "dog": 50,
                "cat": 40
            }
        }
        
    def get_common_sense_answer(self, query: str) -> Optional[Dict[str, Any]]:
        """
        Try to answer a query using common sense knowledge
        """
        query_lower = query.lower()
        
        # Check for "why" questions
        if "why" in query_lower:
            return self._answer_why_question(query_lower)
        
        # Check for "what happens" questions
        if "what happens" in query_lower:
            return self._answer_what_happens(query_lower)
        
        # Check for "can X do Y" questions
        if "can" in query_lower:
            return self._answer_can_question(query_lower)
        
        # Check for property questions
        if any(word in query_lower for word in ["is", "are", "does", "do"]):
            return self._answer_property_question(query_lower)
        
        # Check for comparison questions
        if any(word in query_lower for word in ["bigger", "smaller", "faster", "slower", "heavier", "lighter"]):
            return self._answer_comparison(query_lower)
        
        return None
    
    def _answer_why_question(self, query: str) -> Optional[Dict[str, Any]]:
        """Answer 'why' questions using knowledge base"""
        # Sky color
        if "sky" in query and ("blue" in query or "color" in query):
            fact = self.common_sense_facts["sky"]
            return {
                "answer": f"The sky appears blue because of {fact['reason']}",
                "confidence": 0.9,
                "source": "common_sense"
            }
        
        # Gravity
        if any(word in query for word in ["fall", "gravity", "drop"]):
            return {
                "answer": "Objects fall because gravity pulls them toward Earth. This is a fundamental force of nature discovered by Isaac Newton.",
                "confidence": 0.95,
                "source": "common_sense"
            }
        
        return None
    
    def _answer_what_happens(self, query: str) -> Optional[Dict[str, Any]]:
        """Answer 'what happens when' questions"""
        # Ice melting
        if "ice" in query and "melt" in query:
            return {
                "answer": "When ice melts, it turns into water. This happens when the temperature rises above 0°C (32°F).",
                "confidence": 0.95,
                "source": "common_sense"
            }
        
        # Water freezing
        if "water" in query and "freeze" in query:
            return {
                "answer": "When water freezes, it turns into ice. This happens when the temperature drops below 0°C (32°F).",
                "confidence": 0.95,
                "source": "common_sense"
            }
        
        # Water boiling
        if "water" in query and "boil" in query:
            return {
                "answer": "When water boils, it turns into steam (water vapor). This happens at 100°C (212°F) at sea level.",
                "confidence": 0.95,
                "source": "common_sense"
            }
        
        return None
    
    def _answer_can_question(self, query: str) -> Optional[Dict[str, Any]]:
        """Answer 'can X do Y' questions"""
        for subject, abilities in self.relationships["can"].items():
            if subject in query:
                for ability in abilities:
                    if ability.replace(" ", "") in query.replace(" ", ""):
                        return {
                            "answer": f"Yes, {subject}s can {ability}. This is a natural ability of {subject}s.",
                            "confidence": 0.9,
                            "source": "common_sense"
                        }
                
                # Check for things they can't do
                if "fly" in query and subject in ["fish", "dogs", "cats"]:
                    return {
                        "answer": f"No, {subject}s cannot fly. They don't have wings or the necessary body structure for flight.",
                        "confidence": 0.9,
                        "source": "common_sense"
                    }
        
        return None
    
    def _answer_property_question(self, query: str) -> Optional[Dict[str, Any]]:
        """Answer questions about properties"""
        # Check for color questions
        if "color" in query and "sky" in query:
            return {
                "answer": "The sky is typically blue during a clear day.",
                "confidence": 0.95,
                "source": "common_sense"
            }
        
        # Normal/usual questions
        if "normal" in query or "usual" in query:
            if "cat" in query and "purr" in query:
                return {
                    "answer": "Yes, it's normal for cats to purr. Cats purr when they're content, but also sometimes when stressed or in pain.",
                    "confidence": 0.9,
                    "source": "common_sense"
                }
        
        return None
    
    def _answer_comparison(self, query: str) -> Optional[Dict[str, Any]]:
        """Answer comparison questions"""
        # Size comparisons
        subjects = []
        for category, items in self.comparisons.items():
            for item in items:
                if item in query:
                    subjects.append((item, items[item], category))
        
        if len(subjects) >= 2:
            subj1, val1, cat1 = subjects[0]
            subj2, val2, cat2 = subjects[1]
            
            if cat1 == cat2:  # Same category comparison
                if "bigger" in query or "larger" in query:
                    bigger = subj1 if val1 > val2 else subj2
                    return {
                        "answer": f"{bigger.capitalize()} is bigger/larger.",
                        "confidence": 0.85,
                        "source": "common_sense"
                    }
                elif "smaller" in query:
                    smaller = subj1 if val1 < val2 else subj2
                    return {
                        "answer": f"{smaller.capitalize()} is smaller.",
                        "confidence": 0.85,
                        "source": "common_sense"
                    }
        
        # Weight comparisons for classic riddles
        if "pound of feathers" in query and "pound of gold" in query:
            return {
                "answer": "They weigh the same - one pound. This is a classic riddle. A pound is a pound regardless of the material.",
                "confidence": 0.95,
                "source": "common_sense"
            }
        
        return None
    
    def infer_missing_context(self, query: str, context: Dict[str, Any]) -> Dict[str, Any]:
        """
        Use common sense to fill in missing context
        """
        enhanced_context = context.copy()
        
        # If talking about temperature without unit, assume Celsius in most contexts
        if "temperature" in query.lower() and "unit" not in enhanced_context:
            enhanced_context["assumed_unit"] = "celsius"
            enhanced_context["assumption"] = "Assuming Celsius for temperature"
        
        # If talking about distance without unit, infer from context
        if any(word in query.lower() for word in ["distance", "far", "near"]):
            if "city" in query.lower() or "country" in query.lower():
                enhanced_context["assumed_distance_unit"] = "kilometers"
            elif "room" in query.lower() or "table" in query.lower():
                enhanced_context["assumed_distance_unit"] = "meters"
        
        return enhanced_context
    
    def get_related_concepts(self, concept: str) -> List[str]:
        """Get concepts related to the given one"""
        concept_lower = concept.lower()
        related = []
        
        # Check direct knowledge
        if concept_lower in self.common_sense_facts:
            fact = self.common_sense_facts[concept_lower]
            if "related" in fact:
                related.extend(fact["related"])
        
        # Check relationships
        for rel_type, relationships in self.relationships.items():
            if concept_lower in relationships:
                related.extend(relationships[concept_lower])
        
        # Check if concept appears in values
        for rel_type, relationships in self.relationships.items():
            for key, values in relationships.items():
                if concept_lower in [v.lower() for v in values]:
                    related.append(key)
        
        return list(set(related))  # Remove duplicates