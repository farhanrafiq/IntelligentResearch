"""
Truth Table Solver - Solves propositional logic problems using truth tables
Part of Q-Eli 1.0 Ultra-Hyper Logical Reasoning Module
"""

from typing import Dict, List, Tuple, Optional, Set
import itertools
import re

class TruthTableSolver:
    """Solves propositional logic using truth tables"""
    
    def __init__(self):
        self.operators = {
            '∧': self._and,
            '∨': self._or,
            '¬': self._not,
            '→': self._implies,
            '↔': self._iff,
            '^': self._and,  # Alternative notation
            'v': self._or,   # Alternative notation
            '~': self._not,  # Alternative notation
            '>': self._implies,  # Alternative notation
        }
        
    def solve(self, expression: str, propositions: Dict[str, str]) -> Dict[str, any]:
        """Solve a propositional logic expression using truth tables"""
        # Parse expression
        parsed = self._parse_expression(expression)
        
        # Extract variables
        variables = self._extract_variables(parsed)
        
        # Generate truth table
        truth_table = self._generate_truth_table(parsed, variables)
        
        # Analyze results
        analysis = self._analyze_truth_table(truth_table, parsed, variables)
        
        return {
            'expression': expression,
            'parsed': parsed,
            'variables': variables,
            'propositions': propositions,
            'truth_table': truth_table,
            'analysis': analysis
        }
        
    def check_validity(self, premises: List[str], conclusion: str) -> Dict[str, any]:
        """Check if an argument is valid using truth tables"""
        # Combine all expressions to find variables
        all_expressions = premises + [conclusion]
        all_variables = set()
        
        for expr in all_expressions:
            parsed = self._parse_expression(expr)
            all_variables.update(self._extract_variables(parsed))
            
        variables = sorted(list(all_variables))
        
        # Generate all possible truth value assignments
        assignments = list(itertools.product([True, False], repeat=len(variables)))
        
        valid = True
        counterexample = None
        
        for assignment in assignments:
            # Create value mapping
            values = dict(zip(variables, assignment))
            
            # Check if all premises are true
            premises_true = all(
                self._evaluate_expression(self._parse_expression(p), values)
                for p in premises
            )
            
            # If premises are true, conclusion must be true
            if premises_true:
                conclusion_value = self._evaluate_expression(
                    self._parse_expression(conclusion), values
                )
                
                if not conclusion_value:
                    valid = False
                    counterexample = values
                    break
                    
        return {
            'valid': valid,
            'counterexample': counterexample,
            'explanation': self._generate_validity_explanation(valid, counterexample)
        }
        
    def _parse_expression(self, expression: str) -> List:
        """Parse a logical expression into tokens"""
        # Tokenize the expression
        tokens = []
        current_token = ''
        
        # Add spaces around operators for easier parsing
        for op in self.operators:
            expression = expression.replace(op, f' {op} ')
            
        # Split and clean tokens
        parts = expression.split()
        
        # Process tokens
        i = 0
        while i < len(parts):
            token = parts[i].strip()
            
            if token in self.operators:
                tokens.append(('operator', token))
            elif token == '(':
                tokens.append(('lparen', '('))
            elif token == ')':
                tokens.append(('rparen', ')'))
            elif token:
                tokens.append(('variable', token))
                
            i += 1
            
        return self._parse_to_tree(tokens)
        
    def _parse_to_tree(self, tokens: List[Tuple]) -> any:
        """Convert tokens to expression tree"""
        if not tokens:
            return None
            
        # Simple recursive descent parser
        def parse_expression(tokens, index):
            # Parse OR expressions (lowest precedence)
            left, index = parse_and_expression(tokens, index)
            
            while index < len(tokens) and tokens[index][0] == 'operator' and tokens[index][1] in ['∨', 'v']:
                op = tokens[index][1]
                index += 1
                right, index = parse_and_expression(tokens, index)
                left = ('or', left, right)
                
            return left, index
            
        def parse_and_expression(tokens, index):
            # Parse AND expressions
            left, index = parse_implies_expression(tokens, index)
            
            while index < len(tokens) and tokens[index][0] == 'operator' and tokens[index][1] in ['∧', '^']:
                op = tokens[index][1]
                index += 1
                right, index = parse_implies_expression(tokens, index)
                left = ('and', left, right)
                
            return left, index
            
        def parse_implies_expression(tokens, index):
            # Parse IMPLIES expressions
            left, index = parse_iff_expression(tokens, index)
            
            while index < len(tokens) and tokens[index][0] == 'operator' and tokens[index][1] in ['→', '>']:
                op = tokens[index][1]
                index += 1
                right, index = parse_iff_expression(tokens, index)
                left = ('implies', left, right)
                
            return left, index
            
        def parse_iff_expression(tokens, index):
            # Parse IFF expressions
            left, index = parse_not_expression(tokens, index)
            
            while index < len(tokens) and tokens[index][0] == 'operator' and tokens[index][1] in ['↔']:
                op = tokens[index][1]
                index += 1
                right, index = parse_not_expression(tokens, index)
                left = ('iff', left, right)
                
            return left, index
            
        def parse_not_expression(tokens, index):
            # Parse NOT expressions
            if index < len(tokens) and tokens[index][0] == 'operator' and tokens[index][1] in ['¬', '~']:
                index += 1
                expr, index = parse_not_expression(tokens, index)
                return ('not', expr), index
                
            return parse_primary_expression(tokens, index)
            
        def parse_primary_expression(tokens, index):
            # Parse primary expressions (variables or parentheses)
            if index >= len(tokens):
                return None, index
                
            if tokens[index][0] == 'lparen':
                index += 1
                expr, index = parse_expression(tokens, index)
                if index < len(tokens) and tokens[index][0] == 'rparen':
                    index += 1
                return expr, index
                
            elif tokens[index][0] == 'variable':
                return tokens[index][1], index + 1
                
            return None, index
            
        tree, _ = parse_expression(tokens, 0)
        return tree
        
    def _extract_variables(self, parsed: any) -> List[str]:
        """Extract all variables from parsed expression"""
        variables = set()
        
        def extract(node):
            if isinstance(node, str):
                if node not in self.operators.values():
                    variables.add(node)
            elif isinstance(node, tuple):
                for child in node[1:]:
                    extract(child)
                    
        extract(parsed)
        return sorted(list(variables))
        
    def _generate_truth_table(self, parsed: any, variables: List[str]) -> List[Dict]:
        """Generate complete truth table for expression"""
        truth_table = []
        
        # Generate all possible truth value assignments
        assignments = list(itertools.product([True, False], repeat=len(variables)))
        
        for assignment in assignments:
            # Create row
            row = {}
            
            # Add variable values
            for i, var in enumerate(variables):
                row[var] = assignment[i]
                
            # Evaluate expression
            values = dict(zip(variables, assignment))
            row['result'] = self._evaluate_expression(parsed, values)
            
            truth_table.append(row)
            
        return truth_table
        
    def _evaluate_expression(self, expr: any, values: Dict[str, bool]) -> bool:
        """Evaluate expression given truth values"""
        if isinstance(expr, str):
            # Variable
            return values.get(expr, False)
            
        elif isinstance(expr, tuple):
            op = expr[0]
            
            if op == 'not':
                return not self._evaluate_expression(expr[1], values)
                
            elif op == 'and':
                return (self._evaluate_expression(expr[1], values) and 
                       self._evaluate_expression(expr[2], values))
                       
            elif op == 'or':
                return (self._evaluate_expression(expr[1], values) or 
                       self._evaluate_expression(expr[2], values))
                       
            elif op == 'implies':
                p = self._evaluate_expression(expr[1], values)
                q = self._evaluate_expression(expr[2], values)
                return not p or q  # P→Q is equivalent to ¬P∨Q
                
            elif op == 'iff':
                p = self._evaluate_expression(expr[1], values)
                q = self._evaluate_expression(expr[2], values)
                return p == q
                
        return False
        
    def _analyze_truth_table(self, truth_table: List[Dict], parsed: any, 
                           variables: List[str]) -> Dict[str, any]:
        """Analyze truth table results"""
        results = [row['result'] for row in truth_table]
        
        analysis = {
            'tautology': all(results),
            'contradiction': not any(results),
            'contingent': any(results) and not all(results),
            'satisfiable': any(results)
        }
        
        # Find satisfying assignments
        if analysis['satisfiable']:
            analysis['satisfying_assignments'] = [
                {var: row[var] for var in variables}
                for row in truth_table if row['result']
            ]
            
        # Find falsifying assignments
        if not analysis['tautology']:
            analysis['falsifying_assignments'] = [
                {var: row[var] for var in variables}
                for row in truth_table if not row['result']
            ]
            
        return analysis
        
    def _generate_validity_explanation(self, valid: bool, counterexample: Optional[Dict]) -> str:
        """Generate explanation for validity check"""
        if valid:
            return "The argument is VALID. In all cases where the premises are true, the conclusion is also true."
        else:
            explanation = "The argument is INVALID. "
            if counterexample:
                explanation += "Counterexample: When "
                conditions = [f"{var} is {'true' if val else 'false'}" 
                             for var, val in counterexample.items()]
                explanation += ", ".join(conditions)
                explanation += ", the premises are true but the conclusion is false."
            return explanation
            
    # Operator implementations
    def _and(self, a: bool, b: bool) -> bool:
        return a and b
        
    def _or(self, a: bool, b: bool) -> bool:
        return a or b
        
    def _not(self, a: bool) -> bool:
        return not a
        
    def _implies(self, a: bool, b: bool) -> bool:
        return not a or b
        
    def _iff(self, a: bool, b: bool) -> bool:
        return a == b