"""Response Writer - Generate final prose"""

import re
from typing import Dict, List, Optional

class ResponseWriter:
    """Write fluent, natural responses"""
    
    def __init__(self):
        self.style_modes = {
            "academic": {
                "tone": "formal",
                "vocabulary": "advanced",
                "structure": "detailed"
            },
            "conversational": {
                "tone": "friendly",
                "vocabulary": "simple",
                "structure": "flowing"
            },
            "concise": {
                "tone": "direct",
                "vocabulary": "precise",
                "structure": "minimal"
            },
            "explanatory": {
                "tone": "patient",
                "vocabulary": "clear",
                "structure": "step-by-step"
            }
        }
        
    def write(self, content: Dict, plan: Dict, mode: str = "conversational") -> str:
        """Write final response"""
        
        style = self.style_modes.get(mode, self.style_modes["conversational"])
        
        # Build response based on plan
        response_parts = []
        
        # Write introduction if needed
        if plan["length"] != "brief":
            intro = self._write_introduction(content, plan, style)
            if intro:
                response_parts.append(intro)
                
        # Write main content
        for section in plan["sections"]:
            if section["name"] in content and content[section["name"]]:
                section_text = self._write_section(
                    section["name"],
                    content[section["name"]], 
                    style,
                    section["priority"]
                )
                if section_text:
                    response_parts.append(section_text)
                    
        # Write conclusion if needed
        if plan["length"] == "comprehensive":
            conclusion = self._write_conclusion(content, plan, style)
            if conclusion:
                response_parts.append(conclusion)
                
        # Join and polish
        response = self._join_sections(response_parts, style)
        response = self._polish_response(response, style)
        
        return response
        
    def _write_introduction(self, content: Dict, plan: Dict, style: Dict) -> Optional[str]:
        """Write introduction"""
        
        intent = plan["intent"]
        
        if intent == "definition":
            if style["tone"] == "formal":
                return f"To address your query, I'll provide a comprehensive definition and explanation."
            else:
                return f"Let me explain what this means."
                
        elif intent == "comparison":
            return f"I'll compare these items across several key dimensions."
            
        elif intent == "procedural":
            return f"Here's how to accomplish this task:"
            
        elif intent == "math":
            return f"Let me solve this step by step."
            
        return None
        
    def _write_section(self, section_name: str, content: any, style: Dict, priority: int) -> Optional[str]:
        """Write individual section"""
        
        if not content:
            return None
            
        # Format section name
        display_name = section_name.replace("_", " ").title()
        
        # Write based on section type
        if section_name == "definition":
            return self._write_definition(content, style)
            
        elif section_name == "examples":
            return self._write_examples(content, style)
            
        elif section_name == "steps":
            return self._write_steps(content, style)
            
        elif section_name == "calculation":
            return self._write_calculation(content, style)
            
        elif section_name == "reasoning":
            return self._write_reasoning(content, style)
            
        else:
            # Generic section writing
            if style["structure"] == "minimal":
                return content
            else:
                return f"{display_name}: {content}"
                
    def _write_definition(self, content: any, style: Dict) -> str:
        """Write definition section"""
        
        if isinstance(content, dict):
            formal = content.get("formal", "")
            simple = content.get("simple", "")
            
            if style["vocabulary"] == "advanced":
                return formal
            elif style["vocabulary"] == "simple":
                return simple
            else:
                return f"{simple} More formally, {formal.lower()}"
        else:
            return str(content)
            
    def _write_examples(self, content: any, style: Dict) -> str:
        """Write examples section"""
        
        if isinstance(content, list):
            if style["structure"] == "minimal":
                return f"Examples: {', '.join(content)}"
            else:
                intro = "For example:" if style["tone"] == "friendly" else "Examples include:"
                return f"{intro}\n" + "\n".join(f"• {ex}" for ex in content)
        else:
            return f"For example: {content}"
            
    def _write_steps(self, content: any, style: Dict) -> str:
        """Write steps section"""
        
        if isinstance(content, list):
            if style["structure"] == "minimal":
                return " → ".join(content)
            else:
                return "\n".join(f"{i+1}. {step}" for i, step in enumerate(content))
        else:
            return str(content)
            
    def _write_calculation(self, content: any, style: Dict) -> str:
        """Write calculation section"""
        
        if isinstance(content, dict):
            parts = []
            if "expression" in content:
                parts.append(f"Expression: {content['expression']}")
            if "steps" in content:
                parts.append("Steps:")
                parts.extend(f"  {step}" for step in content["steps"])
            if "result" in content:
                parts.append(f"Result: {content['result']}")
                
            return "\n".join(parts)
        else:
            return str(content)
            
    def _write_reasoning(self, content: any, style: Dict) -> str:
        """Write reasoning section"""
        
        if isinstance(content, list):
            if style["tone"] == "formal":
                return "The reasoning proceeds as follows:\n" + "\n".join(f"{i+1}. {step}" for i, step in enumerate(content))
            else:
                return "Here's the reasoning:\n" + "\n".join(f"• {step}" for step in content)
        else:
            return str(content)
            
    def _write_conclusion(self, content: Dict, plan: Dict, style: Dict) -> Optional[str]:
        """Write conclusion"""
        
        if "conclusion" in content:
            return content["conclusion"]
            
        # Generate simple conclusion based on intent
        intent = plan["intent"]
        
        if intent == "definition":
            return "This definition captures the essential characteristics of the concept."
        elif intent == "comparison":
            return "These comparisons highlight the key distinctions and similarities."
        elif intent == "procedural":
            return "Following these steps should help you achieve the desired outcome."
            
        return None
        
    def _join_sections(self, parts: List[str], style: Dict) -> str:
        """Join sections appropriately"""
        
        if style["structure"] == "flowing":
            # Add transitions
            joined = parts[0]
            transitions = ["Additionally, ", "Furthermore, ", "Moreover, ", "Finally, "]
            
            for i, part in enumerate(parts[1:]):
                if i < len(transitions):
                    joined += f"\n\n{transitions[i]}{part[0].lower()}{part[1:]}"
                else:
                    joined += f"\n\n{part}"
                    
            return joined
        else:
            return "\n\n".join(parts)
            
    def _polish_response(self, response: str, style: Dict) -> str:
        """Final polishing of response"""
        
        # Clean up spacing
        response = re.sub(r'\n{3,}', '\n\n', response)
        
        # Ensure proper sentence endings
        response = re.sub(r'([a-z])\n', r'\1.\n', response)
        
        # Style-specific adjustments
        if style["tone"] == "friendly":
            # Add engagement
            response = response.replace("You should", "You can")
            response = response.replace("It is", "It's")
            
        elif style["tone"] == "formal":
            # Formalize language
            response = response.replace("can't", "cannot")
            response = response.replace("don't", "do not")
            
        return response.strip()