"""
Reasoner - Mathematical and logical reasoning
"""

import re
import logging
from typing import Optional, Dict, Any
import sympy as sp

logger = logging.getLogger(__name__)

class Reasoner:
    """Handles mathematical and logical reasoning"""
    
    def __init__(self):
        self.math_patterns = [
            r'\b(\d+)\s*([+\-*/])\s*(\d+)\b',
            r'\bsolve\s+for\s+(\w+)',
            r'\bcalculate\b',
            r'\bevaluate\b'
        ]
        
        self.logic_patterns = [
            r'\bif\s+(.+?)\s+then\s+(.+)',
            r'\b(.+?)\s+implies\s+(.+)',
            r'\b(.+?)\s+therefore\s+(.+)'
        ]
    
    async def process(self, query: str, reasoning_type: str) -> Dict[str, Any]:
        """
        Process reasoning based on type
        
        Args:
            query: Input query
            reasoning_type: "math" or "logic"
            
        Returns:
            Reasoning result
        """
        if reasoning_type == "math":
            return await self._process_math(query)
        elif reasoning_type == "logic":
            return await self._process_logic(query)
        else:
            return {"type": "none", "result": None}
    
    async def _process_math(self, query: str) -> Dict[str, Any]:
        """Process mathematical reasoning"""
        try:
            # Try to extract mathematical expression
            # Look for basic arithmetic
            match = re.search(r'(\d+)\s*([+\-*/])\s*(\d+)', query)
            if match:
                num1, op, num2 = match.groups()
                num1, num2 = float(num1), float(num2)
                
                if op == '+':
                    result = num1 + num2
                elif op == '-':
                    result = num1 - num2
                elif op == '*':
                    result = num1 * num2
                elif op == '/':
                    result = num1 / num2 if num2 != 0 else "undefined"
                else:
                    result = None
                
                return {
                    "type": "math",
                    "expression": f"{num1} {op} {num2}",
                    "result": result,
                    "steps": [
                        f"Given: {num1} {op} {num2}",
                        f"Calculate: {result}"
                    ]
                }
            
            # Try symbolic math with SymPy
            try:
                # Clean the query for SymPy
                expr_str = query.lower()
                expr_str = re.sub(r'solve|calculate|evaluate|what is', '', expr_str)
                expr_str = expr_str.strip()
                
                # Parse and evaluate
                expr = sp.sympify(expr_str)
                result = expr.evalf()
                
                return {
                    "type": "math",
                    "expression": str(expr),
                    "result": float(result) if result.is_number else str(result),
                    "steps": [
                        f"Expression: {expr}",
                        f"Result: {result}"
                    ]
                }
                
            except:
                pass
            
            return {
                "type": "math",
                "expression": query,
                "result": None,
                "steps": ["Unable to parse mathematical expression"]
            }
            
        except Exception as e:
            logger.error(f"Math reasoning error: {str(e)}")
            return {"type": "math", "result": None, "error": str(e)}
    
    async def _process_logic(self, query: str) -> Dict[str, Any]:
        """Process logical reasoning"""
        try:
            # Check for logical patterns
            for pattern in self.logic_patterns:
                match = re.search(pattern, query, re.IGNORECASE)
                if match:
                    premise = match.group(1)
                    conclusion = match.group(2) if len(match.groups()) > 1 else ""
                    
                    return {
                        "type": "logic",
                        "premise": premise.strip(),
                        "conclusion": conclusion.strip(),
                        "inference": "modus ponens",
                        "validity": "assumed valid",
                        "steps": [
                            f"Premise: {premise}",
                            f"Conclusion: {conclusion}",
                            "Inference: Valid if premise is true"
                        ]
                    }
            
            # Check for common fallacies
            fallacies = {
                "ad hominem": r'\b(stupid|idiot|fool|moron)\b',
                "straw man": r'\b(misrepresent|distort)\b',
                "false dichotomy": r'\b(either|or)\b.*\b(only|must)\b',
                "slippery slope": r'\b(will lead to|eventually|inevitably)\b'
            }
            
            detected_fallacies = []
            for fallacy, pattern in fallacies.items():
                if re.search(pattern, query, re.IGNORECASE):
                    detected_fallacies.append(fallacy)
            
            return {
                "type": "logic",
                "premise": query,
                "conclusion": None,
                "fallacies": detected_fallacies,
                "validity": "requires analysis",
                "steps": [
                    "Analyzing logical structure",
                    f"Detected patterns: {', '.join(detected_fallacies) if detected_fallacies else 'none'}"
                ]
            }
            
        except Exception as e:
            logger.error(f"Logic reasoning error: {str(e)}")
            return {"type": "logic", "result": None, "error": str(e)}