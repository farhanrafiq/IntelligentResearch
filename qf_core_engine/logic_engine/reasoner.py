"""
Ultra-Hyper Logical Reasoner - Main orchestrator for Q-Eli 1.0
Combines all logic modules to provide comprehensive logical reasoning
"""

from typing import Dict, List, Any, Optional, Tuple
import re
from .formalizer import LogicalFormalizer, LogicalStatement
from .evaluator import LogicalEvaluator
from .fallacy_detector import FallacyDetector
from .truth_table_solver import TruthTableSolver

class LogicalReasoner:
    """Main logical reasoning engine - Q-Eli 1.0"""
    
    def __init__(self):
        self.formalizer = LogicalFormalizer()
        self.evaluator = LogicalEvaluator()
        self.fallacy_detector = FallacyDetector()
        self.truth_solver = TruthTableSolver()
        
        # Logic problem patterns
        self.logic_patterns = {
            'syllogism': r'(all|no|some).*(are|is).*\.',
            'conditional': r'(if|when|implies|only if)',
            'validity_check': r'(valid|invalid|follows|conclude)',
            'truth_table': r'(truth table|truth value|tautology|contradiction)',
            'argument': r'(therefore|thus|hence|conclude|follows)',
            'fallacy': r'(fallacy|invalid|wrong|error in reasoning)',
            'logic_explicit': r'^(logic:|evaluate:|reason:|analyze:)',
        }
        
    def analyze(self, query: str) -> str:
        """Main entry point for logical analysis"""
        # Detect query type
        query_type = self._detect_query_type(query)
        
        # Route to appropriate handler
        if query_type == 'truth_table':
            return self._handle_truth_table_query(query)
        elif query_type == 'validity_check':
            return self._handle_validity_query(query)
        elif query_type == 'fallacy':
            return self._handle_fallacy_query(query)
        elif query_type in ['syllogism', 'conditional', 'argument']:
            return self._handle_argument_query(query)
        else:
            # General logical analysis
            return self._handle_general_logic_query(query)
            
    def _detect_query_type(self, query: str) -> str:
        """Detect the type of logical query"""
        query_lower = query.lower()
        
        # Check explicit logic marker first
        if re.search(self.logic_patterns['logic_explicit'], query_lower):
            query_lower = re.sub(self.logic_patterns['logic_explicit'], '', query_lower).strip()
            
        # Check for specific query types
        for pattern_name, pattern in self.logic_patterns.items():
            if re.search(pattern, query_lower):
                return pattern_name
                
        # Default to argument analysis
        return 'argument'
        
    def _handle_truth_table_query(self, query: str) -> str:
        """Handle truth table queries"""
        response = "## Truth Table Analysis\n\n"
        
        # Extract logical expression
        expression = self._extract_logical_expression(query)
        
        if expression:
            # Parse and solve
            propositions = self._extract_propositions(expression)
            result = self.truth_solver.solve(expression, propositions)
            
            response += f"**Expression:** {expression}\n\n"
            response += self._format_truth_table(result['truth_table'], result['variables'])
            
            # Add analysis
            analysis = result['analysis']
            response += "\n**Analysis:**\n"
            
            if analysis['tautology']:
                response += "- This is a **tautology** (always true)\n"
            elif analysis['contradiction']:
                response += "- This is a **contradiction** (always false)\n"
            elif analysis['contingent']:
                response += "- This is a **contingent** statement (sometimes true, sometimes false)\n"
                
            response += f"- The expression is **{'satisfiable' if analysis['satisfiable'] else 'unsatisfiable'}**\n"
            
            # Add step-by-step reasoning
            response += "\n**Step-by-Step Reasoning:**\n"
            response += self._generate_truth_table_steps(expression, result)
            
        else:
            response += "I couldn't extract a clear logical expression from your query. "
            response += "Please provide an expression using logical operators like AND (∧), OR (∨), NOT (¬), IMPLIES (→), or IFF (↔)."
            
        return response
        
    def _handle_validity_query(self, query: str) -> str:
        """Handle validity checking queries"""
        response = "## Validity Analysis\n\n"
        
        # Parse argument structure
        argument = self._parse_argument_from_query(query)
        
        if argument['premises'] and argument['conclusion']:
            # Check validity using truth tables
            premises_str = [self._get_text_from_statement(p) for p in argument['premises']]
            conclusion_str = self._get_text_from_statement(argument['conclusion'])
            
            validity_result = self.truth_solver.check_validity(premises_str, conclusion_str)
            
            response += f"**Argument Structure:**\n"
            for i, premise in enumerate(premises_str):
                response += f"- Premise {i+1}: {premise}\n"
            response += f"- Conclusion: {conclusion_str}\n\n"
            
            response += f"**Validity:** {'VALID ✓' if validity_result['valid'] else 'INVALID ✗'}\n\n"
            
            response += validity_result['explanation'] + "\n\n"
            
            # Add formal analysis
            evaluation = self.evaluator.evaluate(argument)
            
            if evaluation['inference_steps']:
                response += "**Inference Steps:**\n"
                for step in evaluation['inference_steps']:
                    response += f"\n**Step:** {step.rule}\n"
                    response += f"- From: {', '.join(step.from_statements)}\n"
                    response += f"- To: {step.conclusion}\n"
                    response += f"- Explanation: {step.explanation}\n"
                    
        else:
            response += "I need a clear argument structure with premises and a conclusion to check validity. "
            response += "Please format your argument with clear premises and a conclusion."
            
        return response
        
    def _handle_fallacy_query(self, query: str) -> str:
        """Handle fallacy detection queries"""
        response = "## Fallacy Analysis\n\n"
        
        # Parse argument
        argument = self._parse_argument_from_query(query)
        
        # Detect fallacies
        fallacies = self.fallacy_detector.detect_fallacies(argument)
        
        if fallacies:
            response += f"**Detected {len(fallacies)} logical fallac{'y' if len(fallacies) == 1 else 'ies'}:**\n\n"
            
            for fallacy in fallacies:
                response += f"### {fallacy.description}\n"
                response += f"- **Type:** {fallacy.type.title()} fallacy\n"
                response += f"- **Location:** {fallacy.location}\n"
                response += f"- **Explanation:** {fallacy.explanation}\n\n"
                
            # Add reasoning about why these are fallacies
            response += "**Why these are fallacies:**\n\n"
            response += self._explain_fallacies(fallacies, argument)
            
        else:
            response += "No obvious logical fallacies detected in this argument.\n\n"
            
            # Still evaluate the argument
            evaluation = self.evaluator.evaluate(argument)
            if evaluation['valid']:
                response += "The argument appears to be logically valid. "
                response += "The conclusion follows from the premises according to the rules of logic."
            else:
                response += "While no named fallacies were detected, the argument may still have logical issues. "
                response += "Consider checking the validity of the inference rules used."
                
        return response
        
    def _handle_argument_query(self, query: str) -> str:
        """Handle general argument analysis"""
        response = "## Logical Analysis\n\n"
        
        # Parse the argument
        argument = self._parse_argument_from_query(query)
        
        # Formalize the argument
        response += "**Formalized Argument:**\n"
        
        if argument['premises']:
            for i, premise in enumerate(argument['premises']):
                if isinstance(premise, LogicalStatement):
                    response += f"- Premise {i+1}: {premise.original}\n"
                    if premise.type == 'syllogism':
                        response += f"  - Form: {premise.structure}\n"
                    elif premise.type == 'conditional':
                        response += f"  - Structure: If {premise.symbols.get('P', 'P')}, then {premise.symbols.get('Q', 'Q')}\n"
                else:
                    response += f"- Premise {i+1}: {premise}\n"
                    
        if argument['conclusion']:
            conclusion = argument['conclusion']
            if isinstance(conclusion, LogicalStatement):
                response += f"- Conclusion: {conclusion.original}\n"
            else:
                response += f"- Conclusion: {conclusion}\n"
                
        response += "\n"
        
        # Evaluate the argument
        evaluation = self.evaluator.evaluate(argument)
        
        # Check for fallacies
        fallacies = self.fallacy_detector.detect_fallacies(argument)
        
        # Generate comprehensive response
        response += "**Evaluation:**\n\n"
        
        if evaluation.get('valid') is True:
            response += "✓ This argument is **VALID**. The conclusion follows necessarily from the premises.\n\n"
        elif evaluation.get('valid') is False:
            response += "✗ This argument is **INVALID**. The conclusion does not follow necessarily from the premises.\n\n"
        else:
            response += "The validity of this argument requires further analysis.\n\n"
            
        # Add step-by-step reasoning
        response += "**Step-by-Step Reasoning:**\n\n"
        response += self._generate_reasoning_steps(argument, evaluation, fallacies)
        
        # Add fallacy information if present
        if fallacies:
            response += "\n**Logical Fallacies Detected:**\n"
            for fallacy in fallacies:
                response += f"- {fallacy.description}: {fallacy.explanation}\n"
                
        return response
        
    def _handle_general_logic_query(self, query: str) -> str:
        """Handle general logical reasoning queries"""
        response = "## Logical Reasoning\n\n"
        
        # Try to extract any logical structure
        statements = self._extract_statements(query)
        
        if statements:
            response += "I'll analyze this step by step using formal logic.\n\n"
            
            # Formalize each statement
            formalized = []
            for stmt in statements:
                formal = self.formalizer.formalize(stmt)
                formalized.append(formal)
                
                response += f"**Statement:** {stmt}\n"
                response += f"- Type: {formal.type}\n"
                if formal.symbols:
                    response += f"- Symbols: {formal.symbols}\n"
                response += "\n"
                
            # Look for logical relationships
            response += "**Logical Analysis:**\n\n"
            response += self._analyze_logical_relationships(formalized)
            
        else:
            # Provide general logical reasoning help
            response += "I can help you with various types of logical reasoning:\n\n"
            response += "1. **Syllogisms**: \"All men are mortal. Socrates is a man. Therefore...\"\n"
            response += "2. **Conditional Logic**: \"If A then B. A is true. Therefore...\"\n"
            response += "3. **Truth Tables**: \"Evaluate (P ∧ Q) → R\"\n"
            response += "4. **Fallacy Detection**: \"Find the error in this reasoning...\"\n"
            response += "5. **Validity Checking**: \"Is this argument valid?...\"\n\n"
            response += "Please provide a specific logical problem or argument to analyze."
            
        return response
        
    def _parse_argument_from_query(self, query: str) -> Dict[str, Any]:
        """Parse an argument structure from a query"""
        # Split into sentences
        sentences = re.split(r'[.!?]+', query)
        sentences = [s.strip() for s in sentences if s.strip()]
        
        # Look for conclusion markers
        conclusion_markers = ['therefore', 'thus', 'hence', 'so', 'conclude', 'is']
        
        premises = []
        conclusion = None
        
        for sent in sentences:
            # Check if this is a conclusion
            is_conclusion = any(marker in sent.lower() for marker in conclusion_markers)
            
            if is_conclusion and not conclusion:
                # Clean up conclusion markers
                for marker in conclusion_markers:
                    sent = re.sub(rf'\b{marker}\b', '', sent, flags=re.IGNORECASE).strip()
                conclusion = self.formalizer.formalize(sent)
            else:
                # It's a premise
                formal = self.formalizer.formalize(sent)
                if formal:
                    premises.append(formal)
                    
        # If no explicit conclusion, last statement might be conclusion
        if not conclusion and premises:
            conclusion = premises.pop()
            
        return {
            'premises': premises,
            'conclusion': conclusion,
            'original_query': query
        }
        
    def _extract_logical_expression(self, query: str) -> Optional[str]:
        """Extract a logical expression from query"""
        # Look for expressions with logical operators
        operators = ['and', 'or', 'not', 'implies', 'iff', '∧', '∨', '¬', '→', '↔']
        
        # Find the part that looks like a logical expression
        for sent in re.split(r'[.!?]+', query):
            if any(op in sent.lower() for op in operators):
                # Clean and return
                return sent.strip().strip('"\'')
                
        return None
        
    def _extract_propositions(self, expression: str) -> Dict[str, str]:
        """Extract proposition mappings from expression"""
        # Simple extraction - map single letters to themselves
        propositions = {}
        for char in expression:
            if char.isalpha() and char.upper() not in propositions:
                propositions[char.upper()] = f"Proposition {char.upper()}"
                
        return propositions
        
    def _format_truth_table(self, truth_table: List[Dict], variables: List[str]) -> str:
        """Format truth table for display"""
        if not truth_table:
            return "No truth table generated.\n"
            
        # Create header
        header = " | ".join(variables + ["Result"])
        separator = "-" * len(header)
        
        table = f"{header}\n{separator}\n"
        
        # Add rows
        for row in truth_table:
            values = []
            for var in variables:
                values.append("T" if row[var] else "F")
            values.append("T" if row['result'] else "F")
            table += " | ".join(values) + "\n"
            
        return table
        
    def _generate_truth_table_steps(self, expression: str, result: Dict) -> str:
        """Generate step-by-step explanation of truth table evaluation"""
        steps = ""
        
        steps += f"Step 1: Identify propositions: {', '.join(result['variables'])}\n"
        steps += f"Step 2: Generate all possible truth value combinations (2^{len(result['variables'])} = {len(result['truth_table'])} rows)\n"
        steps += "Step 3: Evaluate the expression for each combination\n"
        
        # Show a few example evaluations
        if result['truth_table']:
            steps += "\nExample evaluations:\n"
            for i, row in enumerate(result['truth_table'][:2]):  # Show first 2 rows
                assignments = [f"{var}={row[var]}" for var in result['variables']]
                steps += f"- When {', '.join(assignments)}: Result = {row['result']}\n"
                
        return steps
        
    def _generate_reasoning_steps(self, argument: Dict, evaluation: Dict, fallacies: List) -> str:
        """Generate step-by-step reasoning explanation"""
        steps = ""
        
        # Start with premise analysis
        steps += "Step 1: Analyze the premises\n"
        for i, premise in enumerate(argument['premises']):
            if isinstance(premise, LogicalStatement):
                steps += f"   - Premise {i+1} is a {premise.type} statement\n"
                
        # Show logical structure
        steps += "\nStep 2: Identify the logical structure\n"
        if evaluation.get('form'):
            steps += f"   - This follows the form: {evaluation['form']}\n"
            
        # Apply inference rules
        steps += "\nStep 3: Apply rules of inference\n"
        if evaluation.get('inference_steps'):
            for step in evaluation['inference_steps']:
                steps += f"   - Using {step.rule}: {step.explanation}\n"
        else:
            steps += "   - No standard inference rules directly apply\n"
            
        # Check validity
        steps += "\nStep 4: Check validity\n"
        if evaluation.get('valid') is not None:
            if evaluation['valid']:
                steps += "   - The conclusion follows necessarily from the premises\n"
                steps += "   - In all cases where premises are true, conclusion must be true\n"
            else:
                steps += "   - The conclusion does not follow necessarily from the premises\n"
                steps += "   - There exist cases where premises are true but conclusion is false\n"
                
        # Note any fallacies
        if fallacies:
            steps += "\nStep 5: Identify logical errors\n"
            for fallacy in fallacies:
                steps += f"   - {fallacy.description} detected\n"
                
        return steps
        
    def _explain_fallacies(self, fallacies: List, argument: Dict) -> str:
        """Explain why detected patterns are fallacies"""
        explanation = ""
        
        for fallacy in fallacies:
            if fallacy.name == 'affirming_consequent':
                explanation += "**Affirming the Consequent**: Just because Q is true doesn't mean P caused it. "
                explanation += "Other factors could have led to Q. "
                explanation += "Example: 'If it rains, the ground is wet. The ground is wet. Therefore it rained.' "
                explanation += "But the ground could be wet from a sprinkler!\n\n"
                
            elif fallacy.name == 'denying_antecedent':
                explanation += "**Denying the Antecedent**: Just because P is false doesn't mean Q is false. "
                explanation += "Q might be true for other reasons. "
                explanation += "Example: 'If I study, I'll pass. I didn't study. Therefore I'll fail.' "
                explanation += "But you might pass anyway!\n\n"
                
            elif fallacy.name == 'circular_reasoning':
                explanation += "**Circular Reasoning**: The conclusion is just restating a premise. "
                explanation += "This provides no new information or proof. "
                explanation += "The argument assumes what it's trying to prove.\n\n"
                
            # Add more fallacy explanations as needed
                
        return explanation
        
    def _extract_statements(self, query: str) -> List[str]:
        """Extract individual statements from query"""
        # Split by sentence boundaries
        statements = re.split(r'[.!?]+', query)
        
        # Clean and filter
        cleaned = []
        for stmt in statements:
            stmt = stmt.strip()
            if stmt and len(stmt) > 5:  # Skip very short fragments
                cleaned.append(stmt)
                
        return cleaned
        
    def _analyze_logical_relationships(self, statements: List[LogicalStatement]) -> str:
        """Analyze relationships between logical statements"""
        analysis = ""
        
        # Look for common terms
        all_terms = set()
        for stmt in statements:
            if stmt.symbols:
                all_terms.update(stmt.symbols.values())
                
        if all_terms:
            analysis += f"Key terms identified: {', '.join(all_terms)}\n\n"
            
        # Check for logical connections
        conditionals = [s for s in statements if s.type == 'conditional']
        if conditionals:
            analysis += "Conditional relationships found:\n"
            for cond in conditionals:
                p = cond.symbols.get('P', 'P')
                q = cond.symbols.get('Q', 'Q')
                analysis += f"- If {p}, then {q}\n"
                
        # Check for syllogistic structure
        syllogisms = [s for s in statements if s.type == 'syllogism']
        if syllogisms:
            analysis += "\nSyllogistic structure detected\n"
            
        return analysis
        
    def _get_text_from_statement(self, statement: Any) -> str:
        """Get text representation of a statement"""
        if isinstance(statement, LogicalStatement):
            return statement.original
        elif isinstance(statement, dict):
            return statement.get('text', str(statement))
        else:
            return str(statement)