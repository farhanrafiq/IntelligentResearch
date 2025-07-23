"""Math Interpreter - Handle mathematical queries"""

import re
from typing import Dict, List, Union, Tuple

class MathInterpreter:
    """Interpret and solve mathematical expressions"""
    
    def __init__(self):
        self.operators = {
            '+': lambda x, y: x + y,
            '-': lambda x, y: x - y,
            '*': lambda x, y: x * y,
            '/': lambda x, y: x / y if y != 0 else None,
            '^': lambda x, y: x ** y,
            '%': lambda x, y: x % y if y != 0 else None
        }
        
        self.units = {
            # Length
            'meter': 1.0, 'meters': 1.0, 'm': 1.0,
            'kilometer': 1000.0, 'kilometers': 1000.0, 'km': 1000.0,
            'centimeter': 0.01, 'centimeters': 0.01, 'cm': 0.01,
            'millimeter': 0.001, 'millimeters': 0.001, 'mm': 0.001,
            'mile': 1609.34, 'miles': 1609.34,
            'yard': 0.9144, 'yards': 0.9144, 'yd': 0.9144,
            'foot': 0.3048, 'feet': 0.3048, 'ft': 0.3048,
            'inch': 0.0254, 'inches': 0.0254, 'in': 0.0254,
            
            # Weight
            'kilogram': 1.0, 'kilograms': 1.0, 'kg': 1.0,
            'gram': 0.001, 'grams': 0.001, 'g': 0.001,
            'pound': 0.453592, 'pounds': 0.453592, 'lb': 0.453592, 'lbs': 0.453592,
            'ounce': 0.0283495, 'ounces': 0.0283495, 'oz': 0.0283495,
            
            # Temperature (special handling needed)
            'celsius': 'C', 'fahrenheit': 'F', 'kelvin': 'K'
        }
        
    def interpret(self, query: str) -> Dict[str, any]:
        """Interpret mathematical query"""
        query_lower = query.lower()
        
        # Check for different math types
        if self._is_arithmetic(query_lower):
            return self._solve_arithmetic(query_lower)
        elif self._is_percentage(query_lower):
            return self._solve_percentage(query_lower)
        elif self._is_conversion(query_lower):
            return self._solve_conversion(query_lower)
        elif self._is_comparison(query_lower):
            return self._solve_comparison(query_lower)
        else:
            return {"type": "unknown", "error": "Could not interpret mathematical query"}
            
    def _is_arithmetic(self, query: str) -> bool:
        """Check if query is basic arithmetic"""
        pattern = r'\d+\s*[\+\-\*/\^%]\s*\d+'
        return bool(re.search(pattern, query))
        
    def _is_percentage(self, query: str) -> bool:
        """Check if query involves percentages"""
        return 'percent' in query or '%' in query
        
    def _is_conversion(self, query: str) -> bool:
        """Check if query is unit conversion"""
        return 'convert' in query or ' to ' in query
        
    def _is_comparison(self, query: str) -> bool:
        """Check if query is comparison"""
        return any(word in query for word in ['greater', 'less', 'more', 'fewer', 'compare'])
        
    def _solve_arithmetic(self, query: str) -> Dict[str, any]:
        """Solve arithmetic expression"""
        try:
            # Extract expression
            expr_match = re.search(r'([\d.]+)\s*([\+\-\*/\^%])\s*([\d.]+)', query)
            if not expr_match:
                return {"type": "arithmetic", "error": "Could not parse expression"}
                
            num1 = float(expr_match.group(1))
            operator = expr_match.group(2)
            num2 = float(expr_match.group(3))
            
            if operator in self.operators:
                result = self.operators[operator](num1, num2)
                if result is None:
                    return {"type": "arithmetic", "error": "Division by zero"}
                    
                return {
                    "type": "arithmetic",
                    "expression": f"{num1} {operator} {num2}",
                    "result": result,
                    "steps": [
                        f"Calculate: {num1} {operator} {num2}",
                        f"Result: {result}"
                    ]
                }
            else:
                return {"type": "arithmetic", "error": f"Unknown operator: {operator}"}
                
        except Exception as e:
            return {"type": "arithmetic", "error": str(e)}
            
    def _solve_percentage(self, query: str) -> Dict[str, any]:
        """Solve percentage problems"""
        try:
            # Pattern: X% of Y
            percent_of = re.search(r'([\d.]+)%?\s*of\s*([\d.]+)', query)
            if percent_of:
                percent = float(percent_of.group(1))
                total = float(percent_of.group(2))
                result = (percent / 100) * total
                
                return {
                    "type": "percentage",
                    "calculation": f"{percent}% of {total}",
                    "result": result,
                    "steps": [
                        f"Convert {percent}% to decimal: {percent/100}",
                        f"Multiply by {total}: {percent/100} × {total} = {result}"
                    ]
                }
                
            # Pattern: X is what percent of Y
            what_percent = re.search(r'([\d.]+)\s*is\s*what\s*percent\s*of\s*([\d.]+)', query)
            if what_percent:
                part = float(what_percent.group(1))
                whole = float(what_percent.group(2))
                percent = (part / whole) * 100
                
                return {
                    "type": "percentage",
                    "calculation": f"{part} is what percent of {whole}",
                    "result": f"{percent}%",
                    "steps": [
                        f"Divide {part} by {whole}: {part}/{whole} = {part/whole}",
                        f"Convert to percentage: {part/whole} × 100 = {percent}%"
                    ]
                }
                
            return {"type": "percentage", "error": "Could not parse percentage problem"}
            
        except Exception as e:
            return {"type": "percentage", "error": str(e)}
            
    def _solve_conversion(self, query: str) -> Dict[str, any]:
        """Solve unit conversion"""
        try:
            # Extract conversion pattern
            convert_match = re.search(r'([\d.]+)\s*(\w+)\s*(?:to|in)\s*(\w+)', query)
            if not convert_match:
                return {"type": "conversion", "error": "Could not parse conversion"}
                
            value = float(convert_match.group(1))
            from_unit = convert_match.group(2).lower()
            to_unit = convert_match.group(3).lower()
            
            # Temperature conversion
            if from_unit in ['celsius', 'c'] and to_unit in ['fahrenheit', 'f']:
                result = (value * 9/5) + 32
                return {
                    "type": "conversion",
                    "from": f"{value}°C",
                    "to": f"{result}°F",
                    "formula": "(°C × 9/5) + 32 = °F"
                }
            elif from_unit in ['fahrenheit', 'f'] and to_unit in ['celsius', 'c']:
                result = (value - 32) * 5/9
                return {
                    "type": "conversion",
                    "from": f"{value}°F",
                    "to": f"{result}°C",
                    "formula": "(°F - 32) × 5/9 = °C"
                }
                
            # Other unit conversions
            if from_unit in self.units and to_unit in self.units:
                # Convert to base unit then to target
                base_value = value * self.units[from_unit]
                result = base_value / self.units[to_unit]
                
                return {
                    "type": "conversion",
                    "from": f"{value} {from_unit}",
                    "to": f"{result} {to_unit}",
                    "steps": [
                        f"Convert {value} {from_unit} to base unit",
                        f"Convert to {to_unit}: {result}"
                    ]
                }
                
            return {"type": "conversion", "error": f"Unknown units: {from_unit} or {to_unit}"}
            
        except Exception as e:
            return {"type": "conversion", "error": str(e)}
            
    def _solve_comparison(self, query: str) -> Dict[str, any]:
        """Solve comparison problems"""
        try:
            # Extract numbers to compare
            numbers = re.findall(r'[\d.]+', query)
            if len(numbers) < 2:
                return {"type": "comparison", "error": "Need at least two numbers to compare"}
                
            nums = [float(n) for n in numbers]
            
            return {
                "type": "comparison",
                "numbers": nums,
                "maximum": max(nums),
                "minimum": min(nums),
                "difference": max(nums) - min(nums),
                "ratio": max(nums) / min(nums) if min(nums) != 0 else None
            }
            
        except Exception as e:
            return {"type": "comparison", "error": str(e)}