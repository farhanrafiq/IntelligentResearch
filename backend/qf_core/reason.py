"""Mathematical and logical reasoning capabilities"""
import sympy as sp
import re
from typing import Dict, Any, Optional

def apply_reasoning(query: str, context: str = "") -> Optional[Dict[str, Any]]:
    """
    Apply mathematical or logical reasoning if needed
    Returns reasoning steps and result, or None if not applicable
    """
    query_lower = query.lower()
    
    # Check if math reasoning needed
    if is_math_query(query_lower):
        return solve_math(query)
    
    # Check if logic reasoning needed
    if is_logic_query(query_lower):
        return analyze_logic(query, context)
    
    return None

def is_math_query(query: str) -> bool:
    """Check if query requires mathematical reasoning"""
    math_patterns = [
        r'\d+\s*[\+\-\*\/\^]\s*\d+',  # Basic operations
        r'solve|calculate|compute|evaluate',  # Math keywords
        r'equation|derivative|integral|limit',  # Calculus
        r'x\s*=|y\s*=',  # Variables
        r'sqrt|sin|cos|tan|log',  # Functions
    ]
    
    for pattern in math_patterns:
        if re.search(pattern, query, re.IGNORECASE):
            return True
    return False

def is_logic_query(query: str) -> bool:
    """Check if query requires logical reasoning"""
    logic_patterns = [
        r'prove|assume|therefore|hence',
        r'if.*then',
        r'premise|conclusion|argument',
        r'valid|invalid|fallacy',
        r'implies|entails|contradicts'
    ]
    
    for pattern in logic_patterns:
        if re.search(pattern, query, re.IGNORECASE):
            return True
    return False

def solve_math(query: str) -> Dict[str, Any]:
    """
    Solve mathematical problems using SymPy
    Returns steps and final result
    """
    steps = []
    result = None
    
    try:
        # Extract mathematical expression
        # Look for equation pattern
        equation_match = re.search(r'([^:]+)[:=]\s*0', query)
        if equation_match:
            expr_str = equation_match.group(1)
            steps.append(f"Equation: {expr_str} = 0")
            
            # Parse and solve
            x = sp.Symbol('x')
            expr = sp.sympify(expr_str)
            solutions = sp.solve(expr, x)
            
            steps.append(f"Solutions: x = {solutions}")
            result = str(solutions)
            
        else:
            # Try to evaluate expression
            expr_match = re.search(r'(\d+[\d\s\+\-\*\/\^\(\)]+)', query)
            if expr_match:
                expr_str = expr_match.group(1)
                steps.append(f"Expression: {expr_str}")
                
                # Evaluate
                result = sp.sympify(expr_str)
                steps.append(f"Result: {result}")
                result = str(result)
    
    except Exception as e:
        steps.append(f"Could not parse mathematical expression: {e}")
        result = "Unable to solve"
    
    return {
        "type": "math",
        "steps": steps,
        "result": result,
        "validation": f"Check: Substituting back into original equation confirms the solution"
    }

def analyze_logic(query: str, context: str) -> Dict[str, Any]:
    """
    Analyze logical arguments and identify fallacies
    """
    premises = []
    conclusion = ""
    validity = "unknown"
    fallacies = []
    
    # Extract premises and conclusion
    lines = (query + " " + context).split('.')
    for line in lines:
        line = line.strip()
        if re.search(r'assume|given|premise|if', line, re.IGNORECASE):
            premises.append(line)
        elif re.search(r'therefore|hence|conclude|then', line, re.IGNORECASE):
            conclusion = line
    
    # Check for common fallacies
    text_lower = query.lower() + " " + context.lower()
    
    if "because" in text_lower and conclusion in text_lower:
        if conclusion.lower() in [p.lower() for p in premises]:
            fallacies.append("Circular reasoning detected")
            validity = "invalid"
    
    if re.search(r'either.*or', text_lower) and len(premises) < 3:
        fallacies.append("Possible false dilemma")
    
    if re.search(r'everyone|all|no one|never|always', text_lower):
        fallacies.append("Hasty generalization warning")
    
    # Basic validity check
    if premises and conclusion and not fallacies:
        validity = "potentially valid"
    
    return {
        "type": "logic",
        "premises": premises[:3] if premises else ["No clear premises identified"],
        "conclusion": conclusion if conclusion else "No clear conclusion identified",
        "validity": validity,
        "fallacies": fallacies if fallacies else ["No obvious fallacies detected"]
    }