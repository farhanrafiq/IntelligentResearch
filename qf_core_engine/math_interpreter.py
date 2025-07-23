"""
Math Interpreter for QF Core Engine
Handles mathematical reasoning and computation
"""

import re
import logging
from typing import Dict, Any, List, Tuple, Optional
import sympy as sp
from sympy import symbols, solve, simplify, parse_expr
import math
import numexpr as ne

logger = logging.getLogger(__name__)

class MathInterpreter:
    """Interprets and solves mathematical expressions and word problems"""
    
    def __init__(self):
        # Common unit conversions
        self.unit_conversions = {
            # Length
            "meter_to_feet": 3.28084,
            "feet_to_meter": 0.3048,
            "mile_to_km": 1.60934,
            "km_to_mile": 0.621371,
            "inch_to_cm": 2.54,
            "cm_to_inch": 0.393701,
            
            # Weight
            "kg_to_pound": 2.20462,
            "pound_to_kg": 0.453592,
            "gram_to_ounce": 0.035274,
            "ounce_to_gram": 28.3495,
            
            # Temperature (special handling needed)
            "celsius_to_fahrenheit": lambda c: (c * 9/5) + 32,
            "fahrenheit_to_celsius": lambda f: (f - 32) * 5/9,
            
            # Volume
            "liter_to_gallon": 0.264172,
            "gallon_to_liter": 3.78541,
            "ml_to_cup": 0.00422675,
            "cup_to_ml": 236.588,
        }
        
        # Word problem patterns
        self.word_patterns = {
            "addition": [
                r'(\d+)\s+(?:plus|and|added to|combined with)\s+(\d+)',
                r'sum of\s+(\d+)\s+and\s+(\d+)',
                r'total of\s+(\d+)\s+and\s+(\d+)',
            ],
            "subtraction": [
                r'(\d+)\s+(?:minus|less|subtract)\s+(\d+)',
                r'difference between\s+(\d+)\s+and\s+(\d+)',
                r'(\d+)\s+take away\s+(\d+)',
            ],
            "multiplication": [
                r'(\d+)\s+(?:times|multiplied by|x)\s+(\d+)',
                r'product of\s+(\d+)\s+and\s+(\d+)',
            ],
            "division": [
                r'(\d+)\s+(?:divided by|over|÷)\s+(\d+)',
                r'quotient of\s+(\d+)\s+and\s+(\d+)',
            ],
            "percentage": [
                r'(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)',
                r'(\d+(?:\.\d+)?)\s+percent of\s+(\d+(?:\.\d+)?)',
            ]
        }
        
    def solve_math(self, query: str) -> Dict[str, Any]:
        """
        Main entry point for solving mathematical queries
        Returns: {
            'solution': computed result,
            'explanation': step-by-step explanation,
            'method': how it was solved
        }
        """
        query_lower = query.lower().strip()
        
        # Try different solving methods
        # 1. Direct arithmetic
        result = self._try_direct_arithmetic(query_lower)
        if result:
            return result
            
        # 2. Word problems
        result = self._try_word_problem(query_lower)
        if result:
            return result
            
        # 3. Percentage calculations
        result = self._try_percentage(query_lower)
        if result:
            return result
            
        # 4. Unit conversions
        result = self._try_unit_conversion(query_lower)
        if result:
            return result
            
        # 5. Algebraic expressions
        result = self._try_algebra(query_lower)
        if result:
            return result
            
        # 6. Logic/comparison
        result = self._try_comparison(query_lower)
        if result:
            return result
            
        return {
            'solution': None,
            'explanation': "I couldn't parse this as a mathematical problem.",
            'method': 'failed'
        }
    
    def _try_direct_arithmetic(self, query: str) -> Optional[Dict[str, Any]]:
        """Try to solve direct arithmetic expressions"""
        # Extract mathematical expression
        math_pattern = r'[\d\+\-\*\/\(\)\.\s%^]+'
        matches = re.findall(math_pattern, query)
        
        for match in matches:
            try:
                # Clean the expression
                expr = match.strip()
                expr = expr.replace('^', '**')  # Convert ^ to Python power operator
                expr = expr.replace('x', '*')   # Handle 'x' as multiplication
                
                # Skip if too short or just a number
                if len(expr) < 3 or not any(op in expr for op in ['+', '-', '*', '/', '**', '%']):
                    continue
                
                # Evaluate using numexpr for safety
                result = ne.evaluate(expr)
                
                return {
                    'solution': float(result),
                    'explanation': f"Calculating {match.strip()} = {result}",
                    'method': 'direct_arithmetic'
                }
            except:
                continue
        
        return None
    
    def _try_word_problem(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve word problems"""
        for operation, patterns in self.word_patterns.items():
            for pattern in patterns:
                match = re.search(pattern, query)
                if match:
                    nums = [float(g) for g in match.groups()]
                    
                    if operation == "addition":
                        result = sum(nums)
                        explanation = f"Adding {nums[0]} + {nums[1]} = {result}"
                    elif operation == "subtraction":
                        result = nums[0] - nums[1]
                        explanation = f"Subtracting {nums[1]} from {nums[0]} = {result}"
                    elif operation == "multiplication":
                        result = nums[0] * nums[1]
                        explanation = f"Multiplying {nums[0]} × {nums[1]} = {result}"
                    elif operation == "division":
                        if nums[1] == 0:
                            return {
                                'solution': "undefined",
                                'explanation': "Cannot divide by zero",
                                'method': 'word_problem_error'
                            }
                        result = nums[0] / nums[1]
                        explanation = f"Dividing {nums[0]} ÷ {nums[1]} = {result}"
                    
                    return {
                        'solution': result,
                        'explanation': explanation,
                        'method': f'word_problem_{operation}'
                    }
        
        # Try more complex word problems
        if "if" in query and ("how many" in query or "how much" in query):
            return self._solve_conditional_problem(query)
        
        return None
    
    def _try_percentage(self, query: str) -> Optional[Dict[str, Any]]:
        """Calculate percentages"""
        patterns = [
            r'(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)',
            r'(\d+(?:\.\d+)?)\s+percent of\s+(\d+(?:\.\d+)?)',
            r'what is\s+(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)',
        ]
        
        for pattern in patterns:
            match = re.search(pattern, query)
            if match:
                percent = float(match.group(1))
                value = float(match.group(2))
                result = (percent / 100) * value
                
                return {
                    'solution': result,
                    'explanation': f"{percent}% of {value} = {percent}/100 × {value} = {result}",
                    'method': 'percentage'
                }
        
        return None
    
    def _try_unit_conversion(self, query: str) -> Optional[Dict[str, Any]]:
        """Handle unit conversions"""
        pattern = r'convert\s+(\d+(?:\.\d+)?)\s+(\w+)\s+to\s+(\w+)'
        match = re.search(pattern, query)
        
        if match:
            value = float(match.group(1))
            from_unit = match.group(2).lower()
            to_unit = match.group(3).lower()
            
            # Try to find conversion
            conversion_key = f"{from_unit}_to_{to_unit}"
            if conversion_key in self.unit_conversions:
                converter = self.unit_conversions[conversion_key]
                if callable(converter):
                    result = converter(value)
                else:
                    result = value * converter
                
                return {
                    'solution': result,
                    'explanation': f"Converting {value} {from_unit} to {to_unit}: {value} × conversion factor = {result} {to_unit}",
                    'method': 'unit_conversion'
                }
        
        return None
    
    def _try_algebra(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve algebraic equations"""
        # Look for equations with variables
        equation_pattern = r'solve\s+(.+?)\s+for\s+(\w+)'
        match = re.search(equation_pattern, query)
        
        if match:
            equation_str = match.group(1)
            variable = match.group(2)
            
            try:
                # Parse the equation
                var_symbol = symbols(variable)
                
                # Handle equation format (e.g., "2x + 5 = 15")
                if '=' in equation_str:
                    left, right = equation_str.split('=')
                    equation = parse_expr(left) - parse_expr(right)
                else:
                    equation = parse_expr(equation_str)
                
                # Solve the equation
                solutions = solve(equation, var_symbol)
                
                if solutions:
                    return {
                        'solution': float(solutions[0]) if len(solutions) == 1 else [float(s) for s in solutions],
                        'explanation': f"Solving {equation_str} for {variable}: {variable} = {solutions}",
                        'method': 'algebra'
                    }
            except:
                pass
        
        return None
    
    def _try_comparison(self, query: str) -> Optional[Dict[str, Any]]:
        """Handle comparisons and logical reasoning"""
        # Simple numeric comparisons
        pattern = r'is\s+(\d+(?:\.\d+)?)\s+(greater|less|equal|bigger|smaller)\s+than\s+(\d+(?:\.\d+)?)'
        match = re.search(pattern, query)
        
        if match:
            num1 = float(match.group(1))
            comparison = match.group(2)
            num2 = float(match.group(3))
            
            if comparison in ['greater', 'bigger']:
                result = num1 > num2
                symbol = '>'
            elif comparison in ['less', 'smaller']:
                result = num1 < num2
                symbol = '<'
            else:  # equal
                result = num1 == num2
                symbol = '='
            
            return {
                'solution': result,
                'explanation': f"Comparing {num1} {symbol} {num2}: {result}",
                'method': 'comparison'
            }
        
        return None
    
    def _solve_conditional_problem(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve if-then word problems"""
        # Pattern: "If I have X and Y happens, how many/much Z?"
        patterns = [
            r'if\s+(?:i\s+)?have\s+(\d+)\s+(\w+)\s+and\s+(?:i\s+)?(?:buy|get|receive|add)\s+(\d+)\s+more',
            r'if\s+(?:i\s+)?have\s+(\d+)\s+(\w+)\s+and\s+(?:i\s+)?(?:sell|give|lose|remove)\s+(\d+)',
        ]
        
        for i, pattern in enumerate(patterns):
            match = re.search(pattern, query)
            if match:
                initial = float(match.group(1))
                item = match.group(2)
                change = float(match.group(3))
                
                if i == 0:  # Addition scenario
                    result = initial + change
                    explanation = f"Starting with {initial} {item}, adding {change} more: {initial} + {change} = {result}"
                else:  # Subtraction scenario
                    result = initial - change
                    explanation = f"Starting with {initial} {item}, removing {change}: {initial} - {change} = {result}"
                
                return {
                    'solution': result,
                    'explanation': explanation,
                    'method': 'conditional_word_problem'
                }
        
        return None