"""
Evaluator - Applies rules of inference and evaluates logical arguments
Part of Q-Eli 1.0 Ultra-Hyper Logical Reasoning Module
"""

from typing import Dict, List, Tuple, Optional, Any
from dataclasses import dataclass
from .formalizer import LogicalStatement

@dataclass
class InferenceStep:
    """Represents a single inference step"""
    rule: str
    from_statements: List[str]
    conclusion: str
    valid: bool
    explanation: str

class LogicalEvaluator:
    """Evaluates logical arguments using formal rules of inference"""
    
    def __init__(self):
        # Standard rules of inference
        self.inference_rules = {
            'modus_ponens': self._modus_ponens,
            'modus_tollens': self._modus_tollens,
            'hypothetical_syllogism': self._hypothetical_syllogism,
            'disjunctive_syllogism': self._disjunctive_syllogism,
            'universal_instantiation': self._universal_instantiation,
            'universal_generalization': self._universal_generalization,
        }
        
        # Syllogistic forms
        self.valid_syllogisms = {
            'AAA-1': 'Barbara',  # All M are P, All S are M ∴ All S are P
            'EAE-1': 'Celarent', # No M are P, All S are M ∴ No S are P
            'AII-1': 'Darii',    # All M are P, Some S are M ∴ Some S are P
            'EIO-1': 'Ferio',    # No M are P, Some S are M ∴ Some S are not P
            # Add more valid forms as needed
        }
        
    def evaluate(self, argument: Dict[str, Any]) -> Dict[str, Any]:
        """Evaluate a logical argument for validity"""
        result = {
            'valid': False,
            'inference_steps': [],
            'evaluation': '',
            'fallacies': [],
            'truth_preservation': None
        }
        
        # Get premises and conclusion
        premises = argument.get('premises', [])
        conclusion = argument.get('conclusion')
        
        if not premises or not conclusion:
            result['evaluation'] = "Cannot evaluate: missing premises or conclusion"
            return result
            
        # Check for syllogism
        if all(p.type == 'syllogism' for p in premises if isinstance(p, LogicalStatement)):
            return self._evaluate_syllogism(premises, conclusion)
            
        # Check for propositional logic
        if any(p.type == 'conditional' for p in premises if isinstance(p, LogicalStatement)):
            return self._evaluate_conditional_argument(premises, conclusion)
            
        # Default evaluation
        return self._evaluate_general_argument(premises, conclusion)
        
    def _evaluate_syllogism(self, premises: List[LogicalStatement], 
                           conclusion: LogicalStatement) -> Dict[str, Any]:
        """Evaluate syllogistic arguments"""
        result = {
            'valid': False,
            'inference_steps': [],
            'evaluation': '',
            'form': '',
            'fallacies': []
        }
        
        # Extract the syllogistic form
        if len(premises) >= 2:
            major_premise = premises[0].structure
            minor_premise = premises[1].structure
            
            # Identify terms (major, minor, middle)
            terms = self._identify_syllogistic_terms(major_premise, minor_premise)
            
            if terms:
                # Check validity based on form
                form = self._get_syllogistic_form(major_premise, minor_premise)
                
                if form in self.valid_syllogisms:
                    result['valid'] = True
                    result['form'] = f"{form} ({self.valid_syllogisms[form]})"
                    result['evaluation'] = f"Valid syllogism in form {self.valid_syllogisms[form]}"
                    
                    step = InferenceStep(
                        rule='syllogistic_inference',
                        from_statements=[str(p.structure) for p in premises],
                        conclusion=str(conclusion),
                        valid=True,
                        explanation=f"By syllogistic form {form}, the conclusion follows necessarily"
                    )
                    result['inference_steps'].append(step)
                else:
                    result['evaluation'] = f"Invalid syllogistic form: {form}"
                    result['fallacies'].append('invalid_syllogism')
                    
        return result
        
    def _evaluate_conditional_argument(self, premises: List[LogicalStatement], 
                                     conclusion: LogicalStatement) -> Dict[str, Any]:
        """Evaluate arguments with conditional statements"""
        result = {
            'valid': False,
            'inference_steps': [],
            'evaluation': '',
            'fallacies': []
        }
        
        # Look for common patterns
        for premise in premises:
            if premise.type == 'conditional':
                # Check for modus ponens
                mp_result = self._check_modus_ponens(premises, premise, conclusion)
                if mp_result:
                    result.update(mp_result)
                    return result
                    
                # Check for modus tollens
                mt_result = self._check_modus_tollens(premises, premise, conclusion)
                if mt_result:
                    result.update(mt_result)
                    return result
                    
                # Check for affirming the consequent (fallacy)
                ac_result = self._check_affirming_consequent(premises, premise, conclusion)
                if ac_result:
                    result.update(ac_result)
                    return result
                    
        return result
        
    def _modus_ponens(self, p_implies_q: str, p: str) -> Optional[str]:
        """Modus Ponens: P→Q, P ∴ Q"""
        # Implementation for modus ponens
        return "Q"
        
    def _modus_tollens(self, p_implies_q: str, not_q: str) -> Optional[str]:
        """Modus Tollens: P→Q, ¬Q ∴ ¬P"""
        # Implementation for modus tollens
        return "¬P"
        
    def _hypothetical_syllogism(self, p_implies_q: str, q_implies_r: str) -> Optional[str]:
        """Hypothetical Syllogism: P→Q, Q→R ∴ P→R"""
        return "P→R"
        
    def _disjunctive_syllogism(self, p_or_q: str, not_p: str) -> Optional[str]:
        """Disjunctive Syllogism: P∨Q, ¬P ∴ Q"""
        return "Q"
        
    def _universal_instantiation(self, all_x_px: str, a: str) -> Optional[str]:
        """Universal Instantiation: ∀x P(x), a ∴ P(a)"""
        return "P(a)"
        
    def _universal_generalization(self, pa: str, arbitrary_a: bool) -> Optional[str]:
        """Universal Generalization: P(a) for arbitrary a ∴ ∀x P(x)"""
        if arbitrary_a:
            return "∀x P(x)"
        return None
        
    def _check_modus_ponens(self, premises: List[LogicalStatement], 
                           conditional: LogicalStatement, 
                           conclusion: LogicalStatement) -> Optional[Dict[str, Any]]:
        """Check if argument follows modus ponens"""
        antecedent = conditional.structure.get('antecedent')
        consequent = conditional.structure.get('consequent')
        
        # Look for premise matching antecedent
        for p in premises:
            if p != conditional and self._matches_statement(p, antecedent):
                # Check if conclusion matches consequent
                if self._matches_statement(conclusion, consequent):
                    return {
                        'valid': True,
                        'evaluation': 'Valid by Modus Ponens',
                        'inference_steps': [InferenceStep(
                            rule='modus_ponens',
                            from_statements=[f"If {antecedent}, then {consequent}", antecedent],
                            conclusion=consequent,
                            valid=True,
                            explanation="From P→Q and P, we can validly infer Q"
                        )]
                    }
        return None
        
    def _check_modus_tollens(self, premises: List[LogicalStatement], 
                            conditional: LogicalStatement, 
                            conclusion: LogicalStatement) -> Optional[Dict[str, Any]]:
        """Check if argument follows modus tollens"""
        antecedent = conditional.structure.get('antecedent')
        consequent = conditional.structure.get('consequent')
        
        # Look for negated consequent
        for p in premises:
            if p != conditional and self._is_negation(p, consequent):
                # Check if conclusion is negated antecedent
                if self._is_negation(conclusion, antecedent):
                    return {
                        'valid': True,
                        'evaluation': 'Valid by Modus Tollens',
                        'inference_steps': [InferenceStep(
                            rule='modus_tollens',
                            from_statements=[f"If {antecedent}, then {consequent}", f"Not {consequent}"],
                            conclusion=f"Not {antecedent}",
                            valid=True,
                            explanation="From P→Q and ¬Q, we can validly infer ¬P"
                        )]
                    }
        return None
        
    def _check_affirming_consequent(self, premises: List[LogicalStatement], 
                                   conditional: LogicalStatement, 
                                   conclusion: LogicalStatement) -> Optional[Dict[str, Any]]:
        """Check for affirming the consequent fallacy"""
        antecedent = conditional.structure.get('antecedent')
        consequent = conditional.structure.get('consequent')
        
        # Look for premise matching consequent
        for p in premises:
            if p != conditional and self._matches_statement(p, consequent):
                # Check if conclusion matches antecedent
                if self._matches_statement(conclusion, antecedent):
                    return {
                        'valid': False,
                        'evaluation': 'Invalid - Affirming the Consequent Fallacy',
                        'fallacies': ['affirming_the_consequent'],
                        'inference_steps': [InferenceStep(
                            rule='affirming_consequent',
                            from_statements=[f"If {antecedent}, then {consequent}", consequent],
                            conclusion=antecedent,
                            valid=False,
                            explanation="Cannot infer P from P→Q and Q. This is the fallacy of affirming the consequent."
                        )]
                    }
        return None
        
    def _identify_syllogistic_terms(self, major: Dict, minor: Dict) -> Optional[Dict[str, str]]:
        """Identify major, minor, and middle terms in a syllogism"""
        # Simple implementation - would need more sophisticated parsing
        return {
            'major': major.get('predicate'),
            'minor': minor.get('subject'),
            'middle': major.get('subject')
        }
        
    def _get_syllogistic_form(self, major: Dict, minor: Dict) -> str:
        """Get the form of a syllogism (e.g., AAA-1)"""
        # Map statement forms to letters
        form_map = {
            'universal_affirmative': 'A',
            'universal_negative': 'E',
            'particular_affirmative': 'I',
            'particular_negative': 'O'
        }
        
        major_form = form_map.get(major.get('form', ''), '?')
        minor_form = form_map.get(minor.get('form', ''), '?')
        
        # Simplified - assume figure 1 for now
        return f"{major_form}{minor_form}A-1"
        
    def _matches_statement(self, stmt1: LogicalStatement, stmt2: Any) -> bool:
        """Check if two statements match"""
        if isinstance(stmt2, str):
            return stmt1.original.lower().strip() == stmt2.lower().strip()
        return False
        
    def _is_negation(self, stmt1: LogicalStatement, stmt2: Any) -> bool:
        """Check if stmt1 is the negation of stmt2"""
        if isinstance(stmt2, str):
            return (f"not {stmt2}".lower() in stmt1.original.lower() or
                   f"¬{stmt2}".lower() in stmt1.original.lower() or
                   stmt2.lower() in stmt1.original.lower() and "false" in stmt1.original.lower())
        return False
        
    def _evaluate_general_argument(self, premises: List[LogicalStatement], 
                                 conclusion: LogicalStatement) -> Dict[str, Any]:
        """General evaluation for other argument types"""
        return {
            'valid': None,
            'evaluation': 'General argument - requires specific logical analysis',
            'inference_steps': [],
            'fallacies': []
        }