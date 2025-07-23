"""Logic Formalizer - Parse logical statements"""

import re
from typing import Dict, List, Tuple, Optional

class LogicFormalizer:
    """Formalize natural language logic into symbolic form"""
    
    def __init__(self):
        self.connectives = {
            'and': '∧',
            'or': '∨',
            'not': '¬',
            'if': '→',
            'then': '→',
            'implies': '→',
            'therefore': '∴',
            'because': '∵',
            'iff': '↔',
            'if and only if': '↔'
        }
        
        self.quantifiers = {
            'all': '∀',
            'every': '∀',
            'some': '∃',
            'exists': '∃',
            'no': '¬∃',
            'none': '¬∃'
        }
        
    def formalize(self, statement: str) -> Dict[str, any]:
        """Convert natural language to formal logic"""
        statement_lower = statement.lower().strip()
        
        # Identify statement type
        if self._is_syllogism(statement_lower):
            return self._formalize_syllogism(statement_lower)
        elif self._is_conditional(statement_lower):
            return self._formalize_conditional(statement_lower)
        elif self._is_propositional(statement_lower):
            return self._formalize_propositional(statement_lower)
        else:
            return {"type": "unknown", "original": statement}
            
    def _is_syllogism(self, statement: str) -> bool:
        """Check if statement is a syllogism"""
        syllogism_patterns = [
            r'all .+ are .+',
            r'some .+ are .+',
            r'no .+ are .+',
            r'every .+ is .+'
        ]
        return any(re.search(pattern, statement) for pattern in syllogism_patterns)
        
    def _is_conditional(self, statement: str) -> bool:
        """Check if statement is conditional"""
        return 'if' in statement or 'then' in statement or 'implies' in statement
        
    def _is_propositional(self, statement: str) -> bool:
        """Check if statement has propositional connectives"""
        return any(word in statement for word in ['and', 'or', 'not'])
        
    def _formalize_syllogism(self, statement: str) -> Dict[str, any]:
        """Formalize syllogistic logic"""
        # Pattern: All X are Y
        all_pattern = re.match(r'(all|every)\s+(.+?)\s+(?:are|is)\s+(.+)', statement)
        if all_pattern:
            quantifier = '∀'
            subject = all_pattern.group(2).strip()
            predicate = all_pattern.group(3).strip()
            
            return {
                "type": "syllogism",
                "form": "universal_affirmative",
                "natural": f"All {subject} are {predicate}",
                "formal": f"∀x({subject}(x) → {predicate}(x))",
                "components": {
                    "quantifier": quantifier,
                    "subject": subject,
                    "predicate": predicate
                }
            }
            
        # Pattern: Some X are Y
        some_pattern = re.match(r'some\s+(.+?)\s+are\s+(.+)', statement)
        if some_pattern:
            subject = some_pattern.group(1).strip()
            predicate = some_pattern.group(2).strip()
            
            return {
                "type": "syllogism",
                "form": "particular_affirmative",
                "natural": f"Some {subject} are {predicate}",
                "formal": f"∃x({subject}(x) ∧ {predicate}(x))",
                "components": {
                    "quantifier": "∃",
                    "subject": subject,
                    "predicate": predicate
                }
            }
            
        # Pattern: No X are Y
        no_pattern = re.match(r'no\s+(.+?)\s+are\s+(.+)', statement)
        if no_pattern:
            subject = no_pattern.group(1).strip()
            predicate = no_pattern.group(2).strip()
            
            return {
                "type": "syllogism",
                "form": "universal_negative",
                "natural": f"No {subject} are {predicate}",
                "formal": f"∀x({subject}(x) → ¬{predicate}(x))",
                "components": {
                    "quantifier": "∀",
                    "subject": subject,
                    "predicate": predicate,
                    "negated": True
                }
            }
            
        return {"type": "syllogism", "error": "Could not parse syllogism"}
        
    def _formalize_conditional(self, statement: str) -> Dict[str, any]:
        """Formalize conditional statements"""
        # Pattern: If P then Q
        if_then = re.match(r'if\s+(.+?)\s+then\s+(.+)', statement)
        if if_then:
            antecedent = if_then.group(1).strip()
            consequent = if_then.group(2).strip()
            
            return {
                "type": "conditional",
                "form": "implication",
                "natural": f"If {antecedent} then {consequent}",
                "formal": f"P → Q",
                "components": {
                    "antecedent": antecedent,
                    "consequent": consequent,
                    "symbol": "→"
                }
            }
            
        # Pattern: P implies Q
        implies = re.match(r'(.+?)\s+implies\s+(.+)', statement)
        if implies:
            antecedent = implies.group(1).strip()
            consequent = implies.group(2).strip()
            
            return {
                "type": "conditional",
                "form": "implication",
                "natural": f"{antecedent} implies {consequent}",
                "formal": f"P → Q",
                "components": {
                    "antecedent": antecedent,
                    "consequent": consequent,
                    "symbol": "→"
                }
            }
            
        return {"type": "conditional", "error": "Could not parse conditional"}
        
    def _formalize_propositional(self, statement: str) -> Dict[str, any]:
        """Formalize propositional logic"""
        # Simple parsing for AND/OR/NOT
        components = []
        
        # Split by 'and'
        if ' and ' in statement:
            parts = statement.split(' and ')
            return {
                "type": "propositional",
                "form": "conjunction",
                "natural": statement,
                "formal": " ∧ ".join([f"P{i}" for i in range(len(parts))]),
                "components": parts,
                "connective": "∧"
            }
            
        # Split by 'or'
        if ' or ' in statement:
            parts = statement.split(' or ')
            return {
                "type": "propositional",
                "form": "disjunction",
                "natural": statement,
                "formal": " ∨ ".join([f"P{i}" for i in range(len(parts))]),
                "components": parts,
                "connective": "∨"
            }
            
        # Check for negation
        if statement.startswith('not ') or statement.startswith('it is not '):
            negated = statement.replace('not ', '').replace('it is not ', '')
            return {
                "type": "propositional",
                "form": "negation",
                "natural": statement,
                "formal": f"¬P",
                "components": [negated],
                "connective": "¬"
            }
            
        return {"type": "propositional", "natural": statement}