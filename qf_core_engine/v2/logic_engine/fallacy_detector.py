"""Fallacy Detector - Identify logical fallacies"""

import re
from typing import List, Dict, Optional

class FallacyDetector:
    """Detect common logical fallacies in arguments"""
    
    def __init__(self):
        self.fallacy_patterns = {
            "ad_hominem": {
                "patterns": ["you are", "you're just", "coming from someone who", "typical of"],
                "description": "Attacking the person rather than the argument"
            },
            "straw_man": {
                "patterns": ["so you're saying", "what you're really saying", "that means"],
                "description": "Misrepresenting someone's argument"
            },
            "false_dilemma": {
                "patterns": ["either .+ or", "you're either with us or", "only two choices"],
                "description": "Presenting only two options when more exist"
            },
            "slippery_slope": {
                "patterns": ["this will lead to", "next thing you know", "before we know it"],
                "description": "Assuming one thing leads to extreme consequences"
            },
            "appeal_to_authority": {
                "patterns": ["experts say", "scientists agree", "doctors recommend"],
                "description": "Using authority as evidence without substantiation"
            },
            "bandwagon": {
                "patterns": ["everyone knows", "most people", "everybody agrees"],
                "description": "Appealing to popularity rather than logic"
            },
            "circular_reasoning": {
                "patterns": ["because it is", "the reason is that it's"],
                "description": "Using the conclusion as a premise"
            },
            "hasty_generalization": {
                "patterns": ["all", "every", "never", "always", "none"],
                "description": "Making broad claims from limited examples"
            },
            "post_hoc": {
                "patterns": ["after .+ therefore", "happened after", "caused by"],
                "description": "Assuming causation from correlation"
            },
            "appeal_to_emotion": {
                "patterns": ["think of the children", "how would you feel", "imagine if"],
                "description": "Using emotions rather than logic"
            }
        }
        
    def detect(self, argument: str) -> List[Dict[str, str]]:
        """Detect fallacies in argument"""
        detected = []
        argument_lower = argument.lower()
        
        for fallacy_name, fallacy_info in self.fallacy_patterns.items():
            for pattern in fallacy_info["patterns"]:
                if self._pattern_match(pattern, argument_lower):
                    detected.append({
                        "fallacy": fallacy_name.replace("_", " ").title(),
                        "description": fallacy_info["description"],
                        "pattern_matched": pattern,
                        "severity": self._assess_severity(fallacy_name)
                    })
                    break
                    
        # Check for specific logical errors
        detected.extend(self._check_logical_structure(argument))
        
        return detected
        
    def _pattern_match(self, pattern: str, text: str) -> bool:
        """Check if pattern matches text"""
        if ".+" in pattern:
            # It's a regex pattern
            return bool(re.search(pattern, text))
        else:
            # Simple string match
            return pattern in text
            
    def _assess_severity(self, fallacy_type: str) -> str:
        """Assess severity of fallacy"""
        severe = ["circular_reasoning", "false_dilemma", "straw_man"]
        moderate = ["ad_hominem", "slippery_slope", "hasty_generalization"]
        
        if fallacy_type in severe:
            return "severe"
        elif fallacy_type in moderate:
            return "moderate"
        else:
            return "minor"
            
    def _check_logical_structure(self, argument: str) -> List[Dict[str, str]]:
        """Check for structural logical errors"""
        errors = []
        
        # Check affirming the consequent
        if re.search(r'if .+ then .+\..+therefore', argument.lower()):
            lines = argument.split('.')
            for i in range(len(lines) - 1):
                if 'if' in lines[i] and 'then' in lines[i]:
                    if 'therefore' in lines[i + 1]:
                        # Simple check for affirming consequent
                        errors.append({
                            "fallacy": "Affirming the Consequent",
                            "description": "Inferring the antecedent from the consequent",
                            "pattern_matched": "if...then...therefore",
                            "severity": "severe"
                        })
                        
        # Check denying the antecedent
        if 'not' in argument.lower() and 'therefore' in argument.lower():
            if re.search(r'not .+ therefore not', argument.lower()):
                errors.append({
                    "fallacy": "Denying the Antecedent",
                    "description": "Inferring the negation of consequent from negation of antecedent",
                    "pattern_matched": "not...therefore not",
                    "severity": "severe"
                })
                
        return errors
        
    def analyze_argument_structure(self, argument: str) -> Dict[str, any]:
        """Analyze overall argument structure"""
        sentences = [s.strip() for s in argument.split('.') if s.strip()]
        
        structure = {
            "premises": [],
            "conclusion": None,
            "connectives": [],
            "quantifiers": []
        }
        
        # Identify conclusion indicators
        conclusion_indicators = ['therefore', 'thus', 'hence', 'so', 'consequently']
        
        for i, sentence in enumerate(sentences):
            sent_lower = sentence.lower()
            
            # Check if this is a conclusion
            if any(indicator in sent_lower for indicator in conclusion_indicators):
                structure["conclusion"] = sentence
            else:
                structure["premises"].append(sentence)
                
            # Find logical connectives
            for conn in ['and', 'or', 'if', 'then', 'not']:
                if conn in sent_lower:
                    structure["connectives"].append(conn)
                    
            # Find quantifiers
            for quant in ['all', 'some', 'no', 'every', 'any']:
                if quant in sent_lower:
                    structure["quantifiers"].append(quant)
                    
        return structure