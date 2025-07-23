"""Logical Reasoner - Step-by-step deduction"""

from typing import Dict, List, Tuple, Optional
from .formalizer import LogicFormalizer
from .fallacy_detector import FallacyDetector

class LogicalReasoner:
    """Perform logical reasoning and deduction"""
    
    def __init__(self):
        self.formalizer = LogicFormalizer()
        self.fallacy_detector = FallacyDetector()
        
        # Rules of inference
        self.inference_rules = {
            "modus_ponens": {
                "pattern": ["P → Q", "P"],
                "conclusion": "Q",
                "name": "Modus Ponens"
            },
            "modus_tollens": {
                "pattern": ["P → Q", "¬Q"],
                "conclusion": "¬P",
                "name": "Modus Tollens"
            },
            "hypothetical_syllogism": {
                "pattern": ["P → Q", "Q → R"],
                "conclusion": "P → R",
                "name": "Hypothetical Syllogism"
            },
            "disjunctive_syllogism": {
                "pattern": ["P ∨ Q", "¬P"],
                "conclusion": "Q",
                "name": "Disjunctive Syllogism"
            },
            "conjunction": {
                "pattern": ["P", "Q"],
                "conclusion": "P ∧ Q",
                "name": "Conjunction"
            }
        }
        
    def reason(self, argument: str) -> Dict[str, any]:
        """Perform complete logical reasoning"""
        # Parse argument structure
        structure = self.fallacy_detector.analyze_argument_structure(argument)
        
        # Formalize the argument
        formal_premises = []
        for premise in structure["premises"]:
            formal = self.formalizer.formalize(premise)
            formal_premises.append(formal)
            
        # Check for fallacies
        fallacies = self.fallacy_detector.detect(argument)
        
        # Attempt to derive conclusion
        derivation = self._derive_conclusion(formal_premises)
        
        # Check validity
        validity = self._check_validity(formal_premises, structure["conclusion"])
        
        return {
            "argument": argument,
            "structure": structure,
            "formal_premises": formal_premises,
            "fallacies": fallacies,
            "derivation": derivation,
            "validity": validity,
            "reasoning_steps": self._generate_reasoning_steps(formal_premises, derivation)
        }
        
    def _derive_conclusion(self, premises: List[Dict]) -> Dict[str, any]:
        """Attempt to derive conclusion from premises"""
        # Simple pattern matching for common inference rules
        
        if len(premises) < 2:
            return {"derived": False, "reason": "Insufficient premises"}
            
        # Check for modus ponens
        for i in range(len(premises)):
            for j in range(len(premises)):
                if i != j:
                    # Check if one is conditional and other matches antecedent
                    if premises[i].get("type") == "conditional" and premises[j].get("type") == "propositional":
                        # Simplified check
                        return {
                            "derived": True,
                            "rule": "modus_ponens",
                            "conclusion": "Consequent follows from antecedent",
                            "confidence": 0.8
                        }
                        
        # Check for syllogism
        syllogisms = [p for p in premises if p.get("type") == "syllogism"]
        if len(syllogisms) >= 2:
            return self._derive_syllogistic_conclusion(syllogisms)
            
        return {"derived": False, "reason": "No clear inference pattern found"}
        
    def _derive_syllogistic_conclusion(self, syllogisms: List[Dict]) -> Dict[str, any]:
        """Derive conclusion from syllogistic premises"""
        # Simple Barbara syllogism check
        if len(syllogisms) >= 2:
            # Check for pattern: All A are B, All B are C → All A are C
            first = syllogisms[0]
            second = syllogisms[1]
            
            if (first.get("form") == "universal_affirmative" and 
                second.get("form") == "universal_affirmative"):
                
                # Check if middle term connects
                if first["components"]["predicate"] == second["components"]["subject"]:
                    return {
                        "derived": True,
                        "rule": "barbara_syllogism",
                        "conclusion": f"All {first['components']['subject']} are {second['components']['predicate']}",
                        "confidence": 0.9
                    }
                    
        return {"derived": False, "reason": "No valid syllogistic pattern"}
        
    def _check_validity(self, premises: List[Dict], conclusion: Optional[str]) -> Dict[str, any]:
        """Check if argument is valid"""
        if not conclusion:
            return {"valid": False, "reason": "No conclusion provided"}
            
        # Check for contradictions
        contradictions = self._find_contradictions(premises)
        
        if contradictions:
            return {
                "valid": False,
                "reason": "Contradictory premises",
                "contradictions": contradictions
            }
            
        # Simple validity check based on form
        return {
            "valid": True,
            "confidence": 0.7,
            "note": "Basic validity check passed"
        }
        
    def _find_contradictions(self, premises: List[Dict]) -> List[Dict[str, str]]:
        """Find contradictions in premises"""
        contradictions = []
        
        for i in range(len(premises)):
            for j in range(i + 1, len(premises)):
                # Check for direct contradictions
                if (premises[i].get("type") == premises[j].get("type") and
                    premises[i].get("type") == "syllogism"):
                    
                    # Check if one is negative of other
                    if (premises[i]["components"]["subject"] == premises[j]["components"]["subject"] and
                        premises[i]["components"]["predicate"] == premises[j]["components"]["predicate"]):
                        
                        if premises[i].get("components", {}).get("negated") != premises[j].get("components", {}).get("negated"):
                            contradictions.append({
                                "premise1": i,
                                "premise2": j,
                                "type": "direct_contradiction"
                            })
                            
        return contradictions
        
    def _generate_reasoning_steps(self, premises: List[Dict], derivation: Dict) -> List[str]:
        """Generate step-by-step reasoning"""
        steps = []
        
        # List premises
        for i, premise in enumerate(premises):
            if premise.get("natural"):
                steps.append(f"Premise {i+1}: {premise['natural']}")
            else:
                steps.append(f"Premise {i+1}: {premise}")
                
        # Add derivation step
        if derivation.get("derived"):
            steps.append(f"By {derivation['rule']}: {derivation['conclusion']}")
        else:
            steps.append(f"Cannot derive conclusion: {derivation.get('reason', 'Unknown')}")
            
        return steps