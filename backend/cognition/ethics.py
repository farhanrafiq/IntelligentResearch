"""
Ethics Module - Ethical sliders for tone and behavior
"""

import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)

class EthicsSliders:
    """Manages ethics, emotion, aggression, and logic depth sliders"""
    
    def __init__(self):
        self.default_values = {
            "ethics": 0.5,
            "emotion": 0.5,
            "aggression": 0.3,
            "logic_depth": 0.7
        }
        self.current_values = self.default_values.copy()
    
    def set_sliders(self, values: Dict[str, float]):
        """
        Set slider values
        
        Args:
            values: Dictionary of slider values (0.0 to 1.0)
        """
        for key in self.default_values:
            if key in values:
                # Clamp to valid range
                self.current_values[key] = max(0.0, min(1.0, values[key]))
    
    def apply_to_content(self, content: str) -> str:
        """
        Apply slider effects to content
        
        Args:
            content: Original content
            
        Returns:
            Modified content based on sliders
        """
        # Apply ethics slider
        content = self._apply_ethics(content)
        
        # Apply emotion slider
        content = self._apply_emotion(content)
        
        # Apply aggression slider
        content = self._apply_aggression(content)
        
        # Apply logic depth
        content = self._apply_logic_depth(content)
        
        return content
    
    def _apply_ethics(self, content: str) -> str:
        """Apply ethics slider to content"""
        ethics_level = self.current_values["ethics"]
        
        if ethics_level > 0.8:
            # High ethics - add caution
            if "recommend" in content.lower():
                content = content.replace("recommend", "cautiously recommend")
            content += "\n\nEthical consideration: Ensure all stakeholders are considered."
        elif ethics_level < 0.2:
            # Low ethics - more direct
            content = content.replace("might", "will")
            content = content.replace("could", "should")
        
        return content
    
    def _apply_emotion(self, content: str) -> str:
        """Apply emotion slider to content"""
        emotion_level = self.current_values["emotion"]
        
        if emotion_level > 0.7:
            # High emotion - add warmth
            content = f"I understand this is important to you. {content}"
            content += " I hope this helps!"
        elif emotion_level < 0.3:
            # Low emotion - clinical
            # Remove emotional phrases
            emotional_phrases = ["I understand", "I hope", "I feel", "I believe"]
            for phrase in emotional_phrases:
                content = content.replace(phrase, "")
        
        return content.strip()
    
    def _apply_aggression(self, content: str) -> str:
        """Apply aggression slider to content"""
        aggression_level = self.current_values["aggression"]
        
        if aggression_level < 0.2:
            # Very gentle
            content = content.replace("must", "might consider")
            content = content.replace("should", "could")
            content = content.replace("need to", "may want to")
        elif aggression_level > 0.7:
            # Very direct
            content = content.replace("might", "must")
            content = content.replace("could", "should")
            content = content.replace("suggest", "require")
        
        return content
    
    def _apply_logic_depth(self, content: str) -> str:
        """Apply logic depth slider to content"""
        logic_depth = self.current_values["logic_depth"]
        
        if logic_depth > 0.8:
            # High logic depth - add structure
            if "\n" not in content:
                # Add logical structure
                sentences = content.split('. ')
                if len(sentences) > 3:
                    structured = "Primary point: " + sentences[0] + ".\n\n"
                    structured += "Supporting evidence:\n"
                    for sentence in sentences[1:3]:
                        structured += f"• {sentence}\n"
                    if len(sentences) > 3:
                        structured += "\nConclusion: " + sentences[-1]
                    content = structured
        elif logic_depth < 0.3:
            # Low logic depth - simplify
            # Remove complex structures
            content = content.replace("\n\n", " ")
            content = content.replace("\n", " ")
            content = ' '.join(content.split())
        
        return content
    
    def get_guardrails(self) -> Dict[str, Any]:
        """Get current guardrails based on sliders"""
        return {
            "max_aggression": 0.9,  # Never fully aggressive
            "min_ethics": 0.1,  # Always some ethical consideration
            "emotion_range": (0.0, 1.0),
            "logic_depth_range": (0.0, 1.0),
            "current_values": self.current_values
        }