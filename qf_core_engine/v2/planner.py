"""Response Planner - Choose answer structure"""

from typing import Dict, List, Optional

class ResponsePlanner:
    """Plan the structure and format of responses"""
    
    def __init__(self):
        self.response_templates = {
            "definition": {
                "structure": ["definition", "explanation", "examples", "related_concepts"],
                "format": "structured"
            },
            "comparison": {
                "structure": ["overview", "similarities", "differences", "summary"],
                "format": "table_or_list"
            },
            "procedural": {
                "structure": ["overview", "requirements", "steps", "tips", "warnings"],
                "format": "numbered_list"
            },
            "causal": {
                "structure": ["phenomenon", "causes", "effects", "chain_of_reasoning"],
                "format": "narrative"
            },
            "factual": {
                "structure": ["direct_answer", "context", "sources", "additional_info"],
                "format": "concise"
            },
            "math": {
                "structure": ["problem_statement", "approach", "calculation", "answer", "verification"],
                "format": "step_by_step"
            },
            "logic": {
                "structure": ["argument", "premises", "reasoning", "conclusion", "validity"],
                "format": "formal"
            },
            "analysis": {
                "structure": ["overview", "key_points", "evidence", "implications", "conclusion"],
                "format": "analytical"
            }
        }
        
    def plan_response(self, intent: str, query: str, context: Dict) -> Dict[str, any]:
        """Plan response structure based on intent and context"""
        
        # Get base template
        template = self.response_templates.get(intent, self.response_templates["factual"])
        
        # Customize based on context
        plan = {
            "intent": intent,
            "template": template["structure"],
            "format": template["format"],
            "sections": [],
            "emphasis": self._determine_emphasis(query, context),
            "length": self._determine_length(query, context)
        }
        
        # Build sections
        for section in template["structure"]:
            plan["sections"].append({
                "name": section,
                "content": self._plan_section_content(section, intent, context),
                "priority": self._get_section_priority(section, intent)
            })
            
        return plan
        
    def _determine_emphasis(self, query: str, context: Dict) -> List[str]:
        """Determine what to emphasize in response"""
        emphasis = []
        
        query_lower = query.lower()
        
        # Check for emphasis indicators
        if "important" in query_lower or "key" in query_lower:
            emphasis.append("key_points")
        if "example" in query_lower:
            emphasis.append("examples")
        if "why" in query_lower:
            emphasis.append("reasoning")
        if "how" in query_lower:
            emphasis.append("process")
        if "compare" in query_lower:
            emphasis.append("differences")
            
        # Add context-based emphasis
        if context.get("sources", []):
            emphasis.append("evidence")
        if context.get("contradictions"):
            emphasis.append("clarity")
            
        return emphasis
        
    def _determine_length(self, query: str, context: Dict) -> str:
        """Determine appropriate response length"""
        
        # Check for length indicators
        if "brief" in query.lower() or "short" in query.lower():
            return "brief"
        elif "detailed" in query.lower() or "comprehensive" in query.lower():
            return "comprehensive"
        elif "explain" in query.lower() or "describe" in query.lower():
            return "moderate"
        else:
            # Base on intent
            intent = context.get("intent", "factual")
            if intent in ["definition", "factual"]:
                return "brief"
            elif intent in ["analysis", "comparison", "procedural"]:
                return "moderate"
            else:
                return "comprehensive"
                
    def _plan_section_content(self, section: str, intent: str, context: Dict) -> Dict[str, any]:
        """Plan content for specific section"""
        
        content_plan = {
            "type": section,
            "sources_needed": False,
            "formatting": "paragraph"
        }
        
        # Section-specific planning
        if section == "definition":
            content_plan["elements"] = ["formal_definition", "plain_language"]
            content_plan["sources_needed"] = True
            
        elif section == "examples":
            content_plan["elements"] = ["concrete_examples", "counter_examples"]
            content_plan["formatting"] = "bullet_list"
            
        elif section == "steps":
            content_plan["elements"] = ["numbered_steps", "substeps", "checkpoints"]
            content_plan["formatting"] = "numbered_list"
            
        elif section == "calculation":
            content_plan["elements"] = ["formula", "substitution", "computation", "units"]
            content_plan["formatting"] = "mathematical"
            
        elif section == "evidence":
            content_plan["elements"] = ["citations", "quotes", "data"]
            content_plan["sources_needed"] = True
            
        return content_plan
        
    def _get_section_priority(self, section: str, intent: str) -> int:
        """Determine section priority (1-5, 5 highest)"""
        
        priority_map = {
            "definition": {"definition": 5, "examples": 4, "related_concepts": 2},
            "comparison": {"differences": 5, "similarities": 4, "overview": 3},
            "procedural": {"steps": 5, "requirements": 4, "warnings": 3},
            "math": {"answer": 5, "calculation": 5, "approach": 3},
            "logic": {"conclusion": 5, "validity": 5, "reasoning": 4}
        }
        
        intent_priorities = priority_map.get(intent, {})
        return intent_priorities.get(section, 3)  # Default priority 3
        
    def format_response(self, content: Dict[str, str], plan: Dict) -> str:
        """Format response according to plan"""
        
        formatted = []
        
        # Add sections by priority
        sections = sorted(plan["sections"], key=lambda x: x["priority"], reverse=True)
        
        for section in sections:
            if section["name"] in content and content[section["name"]]:
                formatted.append(self._format_section(
                    section["name"],
                    content[section["name"]],
                    section["content"]["formatting"]
                ))
                
        return "\n\n".join(formatted)
        
    def _format_section(self, name: str, content: str, formatting: str) -> str:
        """Format individual section"""
        
        # Clean section name for display
        display_name = name.replace("_", " ").title()
        
        if formatting == "bullet_list":
            lines = content.split("\n")
            return f"**{display_name}:**\n" + "\n".join(f"• {line}" for line in lines if line)
            
        elif formatting == "numbered_list":
            lines = content.split("\n")
            return f"**{display_name}:**\n" + "\n".join(f"{i+1}. {line}" for i, line in enumerate(lines) if line)
            
        elif formatting == "mathematical":
            return f"**{display_name}:**\n```\n{content}\n```"
            
        else:  # paragraph
            return f"**{display_name}:** {content}"