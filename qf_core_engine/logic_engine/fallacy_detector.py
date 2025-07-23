"""
Fallacy Detector - Detects common logical fallacies in arguments
Part of Q-Eli 1.0 Ultra-Hyper Logical Reasoning Module
"""

from typing import Dict, List, Optional, Any
import re
from dataclasses import dataclass

@dataclass
class Fallacy:
    """Represents a detected logical fallacy"""
    name: str
    type: str
    description: str
    location: str
    severity: str  # 'formal' or 'informal'
    explanation: str

class FallacyDetector:
    """Detects logical fallacies in arguments"""
    
    def __init__(self):
        # Formal fallacies
        self.formal_fallacies = {
            'affirming_consequent': {
                'pattern': self._detect_affirming_consequent,
                'description': 'Affirming the Consequent',
                'explanation': 'Invalid inference from "If P then Q" and "Q" to "P"'
            },
            'denying_antecedent': {
                'pattern': self._detect_denying_antecedent,
                'description': 'Denying the Antecedent',
                'explanation': 'Invalid inference from "If P then Q" and "not P" to "not Q"'
            },
            'undistributed_middle': {
                'pattern': self._detect_undistributed_middle,
                'description': 'Undistributed Middle Term',
                'explanation': 'Middle term in syllogism not distributed in either premise'
            },
            'illicit_major': {
                'pattern': self._detect_illicit_major,
                'description': 'Illicit Major',
                'explanation': 'Major term distributed in conclusion but not in premise'
            },
            'illicit_minor': {
                'pattern': self._detect_illicit_minor,
                'description': 'Illicit Minor',
                'explanation': 'Minor term distributed in conclusion but not in premise'
            }
        }
        
        # Informal fallacies
        self.informal_fallacies = {
            'ad_hominem': {
                'keywords': ['you are', 'he is', 'she is', 'stupid', 'idiot', 'ignorant'],
                'description': 'Ad Hominem',
                'explanation': 'Attacking the person rather than their argument'
            },
            'straw_man': {
                'keywords': ['you said', 'claiming that', 'saying that', 'extreme'],
                'description': 'Straw Man',
                'explanation': 'Misrepresenting someone\'s argument to make it easier to attack'
            },
            'circular_reasoning': {
                'pattern': self._detect_circular_reasoning,
                'description': 'Circular Reasoning',
                'explanation': 'Conclusion is assumed in the premises'
            },
            'false_dilemma': {
                'keywords': ['either', 'or', 'only two', 'must choose'],
                'description': 'False Dilemma',
                'explanation': 'Presenting only two options when more exist'
            },
            'hasty_generalization': {
                'keywords': ['all', 'every', 'none', 'always', 'never', 'one example'],
                'description': 'Hasty Generalization',
                'explanation': 'Drawing broad conclusions from limited examples'
            },
            'appeal_to_authority': {
                'keywords': ['expert says', 'scientist says', 'because', 'famous'],
                'description': 'Appeal to Authority',
                'explanation': 'Using authority as evidence when they\'re not an expert on the topic'
            },
            'slippery_slope': {
                'keywords': ['will lead to', 'next thing', 'eventually', 'end up'],
                'description': 'Slippery Slope',
                'explanation': 'Claiming one event will lead to extreme consequences without justification'
            },
            'equivocation': {
                'pattern': self._detect_equivocation,
                'description': 'Equivocation',
                'explanation': 'Using the same word with different meanings in an argument'
            }
        }
        
    def detect_fallacies(self, argument: Dict[str, Any]) -> List[Fallacy]:
        """Detect all fallacies in an argument"""
        fallacies = []
        
        # Check formal fallacies
        fallacies.extend(self._check_formal_fallacies(argument))
        
        # Check informal fallacies
        fallacies.extend(self._check_informal_fallacies(argument))
        
        return fallacies
        
    def _check_formal_fallacies(self, argument: Dict[str, Any]) -> List[Fallacy]:
        """Check for formal logical fallacies"""
        detected = []
        
        for fallacy_name, fallacy_info in self.formal_fallacies.items():
            if 'pattern' in fallacy_info:
                result = fallacy_info['pattern'](argument)
                if result:
                    detected.append(Fallacy(
                        name=fallacy_name,
                        type='formal',
                        description=fallacy_info['description'],
                        location=result.get('location', 'argument structure'),
                        severity='formal',
                        explanation=fallacy_info['explanation']
                    ))
                    
        return detected
        
    def _check_informal_fallacies(self, argument: Dict[str, Any]) -> List[Fallacy]:
        """Check for informal fallacies"""
        detected = []
        
        # Get all text from argument
        text_content = self._extract_text_content(argument)
        
        for fallacy_name, fallacy_info in self.informal_fallacies.items():
            if 'keywords' in fallacy_info:
                # Check keyword-based fallacies
                for keyword in fallacy_info['keywords']:
                    if keyword.lower() in text_content.lower():
                        detected.append(Fallacy(
                            name=fallacy_name,
                            type='informal',
                            description=fallacy_info['description'],
                            location=f'text containing "{keyword}"',
                            severity='informal',
                            explanation=fallacy_info['explanation']
                        ))
                        break
                        
            elif 'pattern' in fallacy_info:
                # Check pattern-based fallacies
                result = fallacy_info['pattern'](argument, text_content)
                if result:
                    detected.append(Fallacy(
                        name=fallacy_name,
                        type='informal',
                        description=fallacy_info['description'],
                        location=result.get('location', 'argument'),
                        severity='informal',
                        explanation=fallacy_info['explanation']
                    ))
                    
        return detected
        
    def _detect_affirming_consequent(self, argument: Dict[str, Any]) -> Optional[Dict]:
        """Detect affirming the consequent fallacy"""
        # Check if argument structure matches: If P then Q, Q, therefore P
        premises = argument.get('premises', [])
        conclusion = argument.get('conclusion')
        
        if not premises or not conclusion:
            return None
            
        # Look for conditional premise
        for premise in premises:
            if hasattr(premise, 'type') and premise.type == 'conditional':
                antecedent = premise.structure.get('antecedent')
                consequent = premise.structure.get('consequent')
                
                # Check if another premise affirms consequent
                for other_premise in premises:
                    if other_premise != premise:
                        if self._matches_text(other_premise, consequent):
                            # Check if conclusion is antecedent
                            if self._matches_text(conclusion, antecedent):
                                return {'location': 'conditional argument structure'}
                                
        return None
        
    def _detect_denying_antecedent(self, argument: Dict[str, Any]) -> Optional[Dict]:
        """Detect denying the antecedent fallacy"""
        # Check if argument structure matches: If P then Q, not P, therefore not Q
        premises = argument.get('premises', [])
        conclusion = argument.get('conclusion')
        
        if not premises or not conclusion:
            return None
            
        # Look for conditional premise
        for premise in premises:
            if hasattr(premise, 'type') and premise.type == 'conditional':
                antecedent = premise.structure.get('antecedent')
                consequent = premise.structure.get('consequent')
                
                # Check if another premise denies antecedent
                for other_premise in premises:
                    if other_premise != premise:
                        if self._is_negation_of(other_premise, antecedent):
                            # Check if conclusion is negation of consequent
                            if self._is_negation_of(conclusion, consequent):
                                return {'location': 'conditional argument structure'}
                                
        return None
        
    def _detect_circular_reasoning(self, argument: Dict[str, Any], text: str) -> Optional[Dict]:
        """Detect circular reasoning"""
        # Check if conclusion appears in premises
        conclusion_text = self._get_text_from_statement(argument.get('conclusion'))
        premises_text = [self._get_text_from_statement(p) for p in argument.get('premises', [])]
        
        if conclusion_text:
            # Check for exact match
            for i, premise_text in enumerate(premises_text):
                if self._similar_statements(conclusion_text, premise_text):
                    return {'location': f'premise {i+1} and conclusion'}
                    
            # Check for synonymous statements
            conclusion_words = set(conclusion_text.lower().split())
            for i, premise_text in enumerate(premises_text):
                premise_words = set(premise_text.lower().split())
                overlap = len(conclusion_words & premise_words) / min(len(conclusion_words), len(premise_words))
                if overlap > 0.8:  # High overlap suggests circular reasoning
                    return {'location': f'premise {i+1} and conclusion (high similarity)'}
                    
        return None
        
    def _detect_equivocation(self, argument: Dict[str, Any], text: str) -> Optional[Dict]:
        """Detect equivocation (using same term with different meanings)"""
        # Extract key terms that appear multiple times
        words = re.findall(r'\b\w+\b', text.lower())
        word_contexts = {}
        
        # Build context for each word
        sentences = re.split(r'[.!?]+', text)
        for sentence in sentences:
            words_in_sentence = re.findall(r'\b\w+\b', sentence.lower())
            for word in words_in_sentence:
                if word not in word_contexts:
                    word_contexts[word] = []
                word_contexts[word].append(sentence.strip())
                
        # Check for words used in very different contexts
        for word, contexts in word_contexts.items():
            if len(contexts) >= 2 and len(word) > 3:  # Skip short words
                # Simple heuristic: if contexts are very different, might be equivocation
                if self._contexts_differ_significantly(contexts):
                    return {'location': f'term "{word}" used in different senses'}
                    
        return None
        
    def _detect_undistributed_middle(self, argument: Dict[str, Any]) -> Optional[Dict]:
        """Detect undistributed middle term in syllogism"""
        # This would require full syllogistic analysis
        # Simplified version for demonstration
        return None
        
    def _detect_illicit_major(self, argument: Dict[str, Any]) -> Optional[Dict]:
        """Detect illicit major term in syllogism"""
        # This would require full syllogistic analysis
        # Simplified version for demonstration
        return None
        
    def _detect_illicit_minor(self, argument: Dict[str, Any]) -> Optional[Dict]:
        """Detect illicit minor term in syllogism"""
        # This would require full syllogistic analysis
        # Simplified version for demonstration
        return None
        
    def _extract_text_content(self, argument: Dict[str, Any]) -> str:
        """Extract all text content from argument"""
        texts = []
        
        # Extract from premises
        for premise in argument.get('premises', []):
            texts.append(self._get_text_from_statement(premise))
            
        # Extract from conclusion
        conclusion = argument.get('conclusion')
        if conclusion:
            texts.append(self._get_text_from_statement(conclusion))
            
        return ' '.join(filter(None, texts))
        
    def _get_text_from_statement(self, statement: Any) -> str:
        """Get text representation of a statement"""
        if hasattr(statement, 'original'):
            return statement.original
        elif isinstance(statement, dict):
            return statement.get('text', str(statement))
        else:
            return str(statement)
            
    def _matches_text(self, statement: Any, text: str) -> bool:
        """Check if statement matches text"""
        stmt_text = self._get_text_from_statement(statement)
        return stmt_text.lower().strip() == text.lower().strip()
        
    def _is_negation_of(self, statement: Any, text: str) -> bool:
        """Check if statement is negation of text"""
        stmt_text = self._get_text_from_statement(statement)
        return (f"not {text}".lower() in stmt_text.lower() or
               f"no {text}".lower() in stmt_text.lower() or
               f"{text} is false".lower() in stmt_text.lower())
               
    def _similar_statements(self, text1: str, text2: str) -> bool:
        """Check if two statements are similar"""
        # Remove common words and compare
        common_words = {'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been'}
        words1 = set(text1.lower().split()) - common_words
        words2 = set(text2.lower().split()) - common_words
        
        if not words1 or not words2:
            return False
            
        overlap = len(words1 & words2) / min(len(words1), len(words2))
        return overlap > 0.7
        
    def _contexts_differ_significantly(self, contexts: List[str]) -> bool:
        """Check if contexts differ significantly (potential equivocation)"""
        # Simple heuristic: check if contexts have very different words around the term
        if len(contexts) < 2:
            return False
            
        # Extract unique words from each context
        context_words = []
        for context in contexts[:2]:  # Compare first two occurrences
            words = set(re.findall(r'\b\w+\b', context.lower()))
            context_words.append(words)
            
        # Calculate similarity
        overlap = len(context_words[0] & context_words[1])
        total = len(context_words[0] | context_words[1])
        
        if total == 0:
            return False
            
        similarity = overlap / total
        return similarity < 0.3  # Very different contexts suggest equivocation