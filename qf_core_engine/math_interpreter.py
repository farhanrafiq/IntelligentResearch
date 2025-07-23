"""
Mathematical Reasoning Module for QF Core Engine
Handles arithmetic, percentages, unit conversions, and word problems
"""

import re
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

class MathInterpreter:
    """
    Interprets and solves mathematical queries without external dependencies.
    """
    
    def __init__(self):
        # Unit conversion factors
        self.conversions = {
            # Length
            'miles_to_kilometers': 1.60934,
            'kilometers_to_miles': 0.621371,
            'feet_to_meters': 0.3048,
            'meters_to_feet': 3.28084,
            'inches_to_centimeters': 2.54,
            'centimeters_to_inches': 0.393701,
            
            # Weight
            'pounds_to_kilograms': 0.453592,
            'kilograms_to_pounds': 2.20462,
            'ounces_to_grams': 28.3495,
            'grams_to_ounces': 0.035274,
            
            # Volume
            'gallons_to_liters': 3.78541,
            'liters_to_gallons': 0.264172,
            'cups_to_milliliters': 236.588,
            'milliliters_to_cups': 0.00422675,
        }
        
        # Temperature conversion functions
        self.temp_conversions = {
            'celsius_to_fahrenheit': lambda c: (c * 9/5) + 32,
            'fahrenheit_to_celsius': lambda f: (f - 32) * 5/9,
            'celsius_to_kelvin': lambda c: c + 273.15,
            'kelvin_to_celsius': lambda k: k - 273.15,
        }
    
    def solve(self, query: str) -> Optional[Dict[str, Any]]:
        """
        Solve a mathematical query.
        
        Args:
            query: The mathematical query to solve
            
        Returns:
            Dict with response and confidence, or None if cannot solve
        """
        query_lower = query.lower()
        
        # Try different solving methods
        result = None
        
        # Basic arithmetic
        result = self._solve_arithmetic(query)
        if result:
            return result
        
        # Percentages
        result = self._solve_percentage(query)
        if result:
            return result
        
        # Unit conversions
        result = self._solve_conversion(query)
        if result:
            return result
        
        # Word problems
        result = self._solve_word_problem(query)
        if result:
            return result
        
        return None
    
    def _solve_arithmetic(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve basic arithmetic operations"""
        # Pattern for arithmetic expressions
        patterns = [
            (r'(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)', 'add'),
            (r'(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)', 'subtract'),
            (r'(\d+(?:\.\d+)?)\s*\*\s*(\d+(?:\.\d+)?)', 'multiply'),
            (r'(\d+(?:\.\d+)?)\s*×\s*(\d+(?:\.\d+)?)', 'multiply'),
            (r'(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)', 'divide'),
            (r'(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)', 'divide'),
        ]
        
        for pattern, operation in patterns:
            match = re.search(pattern, query)
            if match:
                a = float(match.group(1))
                b = float(match.group(2))
                
                if operation == 'add':
                    result = a + b
                    explanation = f"{a} + {b} = {result}"
                elif operation == 'subtract':
                    result = a - b
                    explanation = f"{a} - {b} = {result}"
                elif operation == 'multiply':
                    result = a * b
                    explanation = f"{a} × {b} = {result}"
                elif operation == 'divide':
                    if b == 0:
                        return {
                            'response': "❌ Cannot divide by zero. Division by zero is undefined in mathematics.",
                            'confidence': 1.0
                        }
                    result = a / b
                    explanation = f"{a} ÷ {b} = {result}"
                
                # Format result nicely
                if result == int(result):
                    result = int(result)
                
                return {
                    'response': f"**Mathematical Solution:**\n\n{explanation}\n\nThe answer is **{result}**.",
                    'confidence': 0.95
                }
        
        return None
    
    def _solve_percentage(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve percentage calculations"""
        # Pattern: X% of Y
        pattern = r'(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)'
        match = re.search(pattern, query, re.IGNORECASE)
        
        if match:
            percent = float(match.group(1))
            value = float(match.group(2))
            result = (percent / 100) * value
            
            # Format result nicely
            if result == int(result):
                result = int(result)
            
            return {
                'response': f"""**Percentage Calculation:**

{percent}% of {value} = {percent}/100 × {value} = **{result}**

Explanation: To find a percentage of a number, convert the percentage to a decimal by dividing by 100, then multiply by the number.""",
                'confidence': 0.95
            }
        
        # Pattern: What percentage is X of Y
        pattern2 = r'what\s*percentage\s*is\s*(\d+(?:\.\d+)?)\s*of\s*(\d+(?:\.\d+)?)'
        match2 = re.search(pattern2, query, re.IGNORECASE)
        
        if match2:
            part = float(match2.group(1))
            whole = float(match2.group(2))
            if whole == 0:
                return {
                    'response': "❌ Cannot calculate percentage when the whole is zero.",
                    'confidence': 1.0
                }
            percentage = (part / whole) * 100
            
            return {
                'response': f"""**Percentage Calculation:**

{part} is **{percentage:.1f}%** of {whole}

Formula: (part ÷ whole) × 100 = ({part} ÷ {whole}) × 100 = {percentage:.1f}%""",
                'confidence': 0.95
            }
        
        return None
    
    def _solve_conversion(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve unit conversion problems"""
        pattern = r'convert\s+(\d+(?:\.\d+)?)\s+(\w+)\s+to\s+(\w+)'
        match = re.search(pattern, query, re.IGNORECASE)
        
        if match:
            value = float(match.group(1))
            from_unit = match.group(2).lower()
            to_unit = match.group(3).lower()
            
            # Check regular conversions
            conversion_key = f"{from_unit}_to_{to_unit}"
            if conversion_key in self.conversions:
                result = value * self.conversions[conversion_key]
                return {
                    'response': f"""**Unit Conversion:**

{value} {from_unit} = **{result:.2f} {to_unit}**

Conversion factor: 1 {from_unit} = {self.conversions[conversion_key]} {to_unit}""",
                    'confidence': 0.95
                }
            
            # Check temperature conversions
            if conversion_key in self.temp_conversions:
                result = self.temp_conversions[conversion_key](value)
                formula = self._get_temp_formula(conversion_key, value)
                return {
                    'response': f"""**Temperature Conversion:**

{value}° {from_unit.capitalize()} = **{result:.1f}° {to_unit.capitalize()}**

Formula: {formula}""",
                    'confidence': 0.95
                }
        
        return None
    
    def _solve_word_problem(self, query: str) -> Optional[Dict[str, Any]]:
        """Solve word problems"""
        query_lower = query.lower()
        
        # Pattern: If I have X and buy/get Y more
        add_pattern = r'if\s+(?:i\s+)?have\s+(\d+)\s+(\w+)\s+and\s+(?:i\s+)?(?:buy|get|receive|add)\s+(\d+)\s+more'
        match = re.search(add_pattern, query_lower)
        if match:
            initial = int(match.group(1))
            item = match.group(2)
            additional = int(match.group(3))
            total = initial + additional
            
            return {
                'response': f"""**Word Problem Solution:**

Starting with: {initial} {item}
Adding: {additional} more

{initial} + {additional} = **{total} {item}**

So you would have {total} {item} in total.""",
                'confidence': 0.9
            }
        
        # Pattern: If I have X and sell/give Y
        subtract_pattern = r'if\s+(?:i\s+)?have\s+(\d+)\s+(\w+)\s+and\s+(?:i\s+)?(?:sell|give|lose|remove)\s+(\d+)'
        match = re.search(subtract_pattern, query_lower)
        if match:
            initial = int(match.group(1))
            item = match.group(2)
            removed = int(match.group(3))
            remaining = initial - removed
            
            if remaining < 0:
                return {
                    'response': f"""**Word Problem Solution:**

Starting with: {initial} {item}
Trying to remove: {removed}

This is not possible! You cannot remove {removed} {item} when you only have {initial}.
You would need {removed - initial} more {item} to do this.""",
                    'confidence': 0.9
                }
            
            return {
                'response': f"""**Word Problem Solution:**

Starting with: {initial} {item}
Removing: {removed}

{initial} - {removed} = **{remaining} {item}**

So you would have {remaining} {item} left.""",
                'confidence': 0.9
            }
        
        return None
    
    def _get_temp_formula(self, conversion_key: str, value: float) -> str:
        """Get temperature conversion formula"""
        if conversion_key == 'celsius_to_fahrenheit':
            return f"({value} × 9/5) + 32"
        elif conversion_key == 'fahrenheit_to_celsius':
            return f"({value} - 32) × 5/9"
        elif conversion_key == 'celsius_to_kelvin':
            return f"{value} + 273.15"
        elif conversion_key == 'kelvin_to_celsius':
            return f"{value} - 273.15"
        return ""