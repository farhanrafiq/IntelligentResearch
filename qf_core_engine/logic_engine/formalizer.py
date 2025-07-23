"""
Formalizer - Converts natural language to formal logical expressions
Part of Q-Eli 1.0 Ultra-Hyper Logical Reasoning Module
"""

import re
from typing import Dict, List, Tuple, Optional, Any
from dataclasses import dataclass

@dataclass
class LogicalStatement:
    """Represents a formal logical statement"""
    type: str  # 'proposition', 'syllogism', 'conditional', 'quantified'
    structure: Dict[str, Any]
    symbols: Dict[str, str]  # Map symbols to natural language
    original: str

class LogicalFormalizer:
    """Converts natural language into formal logical structures"""
    
    def __init__(self):
        # Common logical patterns
        self.syllogism_patterns = [
            (r"all (\w+) are (\w+)", "universal_affirmative"),  # All A are B
            (r"no (\w+) are (\w+)", "universal_negative"),      # No A are B
            (r"some (\w+) are (\w+)", "particular_affirmative"), # Some A are B
            (r"some (\w+) are not (\w+)", "particular_negative"), # Some A are not B
        ]
        
        self.conditional_patterns = [
            (r"if (.+?)[,\s]+then (.+)", "if_then"),
            (r"(.+?) implies (.+)", "implies"),
            (r"(.+?) only if (.+)", "only_if"),
            (r"(.+?) if and only if (.+)", "iff"),
            (r"when (.+?)[,\s]+(.+)", "when_then"),
        ]
        
        self.logical_operators = {
            "and": "∧",
            "or": "∨",
            "not": "¬",
            "implies": "→",
            "iff": "↔",
            "therefore": "∴",
            "because": "∵",
        }
        
    def formalize(self, text: str) -> LogicalStatement:
        """Convert natural language text to formal logical structure"""
        text = text.lower().strip()
        
        # Check for syllogism
        syllogism = self._detect_syllogism(text)
        if syllogism:
            return syllogism
            
        # Check for conditional
        conditional = self._detect_conditional(text)
        if conditional:
            return conditional
            
        # Check for propositional logic
        proposition = self._detect_proposition(text)
        if proposition:
            return proposition
            
        # Default to simple proposition
        return self._create_simple_proposition(text)
        
    def _detect_syllogism(self, text: str) -> Optional[LogicalStatement]:
        """Detect and parse syllogistic arguments"""
        # Split into sentences
        sentences = re.split(r'[.!?]+', text)
        premises = []
        conclusion = None
        
        for sent in sentences:
            sent = sent.strip()
            if not sent:
                continue
                
            # Check if it's a conclusion marker
            if any(marker in sent for marker in ["therefore", "thus", "hence", "so"]):
                conclusion = sent
                continue
                
            # Check against syllogism patterns
            for pattern, form_type in self.syllogism_patterns:
                match = re.search(pattern, sent, re.IGNORECASE)
                if match:
                    premises.append({
                        'form': form_type,
                        'subject': match.group(1),
                        'predicate': match.group(2) if len(match.groups()) > 1 else None,
                        'text': sent
                    })
                    break
                    
        if len(premises) >= 2:
            # Extract terms
            terms = set()
            for p in premises:
                terms.add(p['subject'])
                if p['predicate']:
                    terms.add(p['predicate'])
                    
            return LogicalStatement(
                type='syllogism',
                structure={
                    'premises': premises,
                    'conclusion': conclusion,
                    'terms': list(terms)
                },
                symbols={term: term.upper() for term in terms},
                original=text
            )
            
        return None
        
    def _detect_conditional(self, text: str) -> Optional[LogicalStatement]:
        """Detect and parse conditional statements"""
        for pattern, cond_type in self.conditional_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                antecedent = match.group(1).strip()
                consequent = match.group(2).strip() if len(match.groups()) > 1 else None
                
                # Analyze structure
                structure = {
                    'type': cond_type,
                    'antecedent': antecedent,
                    'consequent': consequent,
                    'form': f"P → Q" if cond_type in ['if_then', 'implies'] else "P ↔ Q"
                }
                
                return LogicalStatement(
                    type='conditional',
                    structure=structure,
                    symbols={'P': antecedent, 'Q': consequent},
                    original=text
                )
                
        return None
        
    def _detect_proposition(self, text: str) -> Optional[LogicalStatement]:
        """Detect and parse propositional logic statements"""
        # Look for logical operators
        found_operators = []
        for word, symbol in self.logical_operators.items():
            if word in text:
                found_operators.append((word, symbol))
                
        if found_operators:
            # Parse the proposition
            parts = []
            remaining = text
            
            # Split by operators
            for op_word, op_symbol in found_operators:
                if op_word in remaining:
                    split_parts = remaining.split(op_word, 1)
                    if split_parts[0].strip():
                        parts.append(split_parts[0].strip())
                    parts.append(op_symbol)
                    remaining = split_parts[1].strip() if len(split_parts) > 1 else ""
                    
            if remaining:
                parts.append(remaining)
                
            # Create proposition structure
            propositions = {}
            prop_counter = 65  # ASCII 'A'
            
            for part in parts:
                if part not in self.logical_operators.values():
                    prop_char = chr(prop_counter)
                    propositions[prop_char] = part
                    prop_counter += 1
                    
            return LogicalStatement(
                type='proposition',
                structure={
                    'expression': parts,
                    'propositions': propositions
                },
                symbols=propositions,
                original=text
            )
            
        return None
        
    def _create_simple_proposition(self, text: str) -> LogicalStatement:
        """Create a simple proposition from text"""
        # Check if it's a question about validity
        if "is" in text and any(word in text for word in ["valid", "true", "false", "mortal", "honest"]):
            # Extract subject and predicate
            parts = text.split("is", 1)
            if len(parts) == 2:
                subject = parts[0].strip()
                predicate = parts[1].strip().rstrip("?")
                
                return LogicalStatement(
                    type='proposition',
                    structure={
                        'form': 'question',
                        'subject': subject,
                        'predicate': predicate
                    },
                    symbols={'S': subject, 'P': predicate},
                    original=text
                )
                
        return LogicalStatement(
            type='proposition',
            structure={'statement': text},
            symbols={'P': text},
            original=text
        )
        
    def extract_argument_structure(self, statements: List[str]) -> Dict[str, Any]:
        """Extract the overall argument structure from multiple statements"""
        formalized = [self.formalize(stmt) for stmt in statements]
        
        # Identify premises and conclusion
        premises = []
        conclusion = None
        
        for i, stmt in enumerate(formalized):
            if i == len(formalized) - 1:  # Last statement is often conclusion
                conclusion = stmt
            else:
                premises.append(stmt)
                
        return {
            'premises': premises,
            'conclusion': conclusion,
            'formalized_statements': formalized
        }