"""
Persona Adapter - Adapts style based on user patterns
"""

import logging
from typing import Dict, Any, List
import json
from pathlib import Path

logger = logging.getLogger(__name__)

class PersonaAdapter:
    """Adapts response style based on user patterns"""
    
    def __init__(self):
        self.user_profiles = {}
        self.profile_path = Path("backend/cognition/user_profiles.json")
        self._load_profiles()
    
    def adapt_style(self, content: str, user_id: str = "default") -> str:
        """
        Adapt content style based on user profile
        
        Args:
            content: Original content
            user_id: User identifier
            
        Returns:
            Style-adapted content
        """
        profile = self.user_profiles.get(user_id, self._get_default_profile())
        
        # Apply style preferences
        content = self._apply_style(content, profile)
        
        # Apply complexity level
        content = self._apply_complexity(content, profile)
        
        # Apply formality
        content = self._apply_formality(content, profile)
        
        return content
    
    def learn_from_feedback(self, user_id: str, accepted: bool, response: str):
        """
        Learn from user feedback on responses
        
        Args:
            user_id: User identifier
            accepted: Whether response was accepted
            response: The response text
        """
        if user_id not in self.user_profiles:
            self.user_profiles[user_id] = self._get_default_profile()
        
        profile = self.user_profiles[user_id]
        
        # Update style vectors based on feedback
        if accepted:
            # Analyze accepted response characteristics
            if len(response) < 200:
                profile["prefers_concise"] = True
            elif len(response) > 500:
                profile["prefers_detailed"] = True
            
            # Check formality
            if any(word in response.lower() for word in ["therefore", "furthermore", "moreover"]):
                profile["formality_level"] = min(profile["formality_level"] + 0.1, 1.0)
        else:
            # Adjust away from rejected style
            if profile["formality_level"] > 0.5:
                profile["formality_level"] -= 0.1
        
        self._save_profiles()
    
    def _apply_style(self, content: str, profile: Dict) -> str:
        """Apply style preferences"""
        
        if profile.get("prefers_concise"):
            # Shorten content
            sentences = content.split('. ')
            if len(sentences) > 5:
                content = '. '.join(sentences[:5]) + '.'
        elif profile.get("prefers_detailed"):
            # Ensure detail
            if len(content) < 200:
                content += "\n\nFor more comprehensive understanding, consider exploring related aspects."
        
        return content
    
    def _apply_complexity(self, content: str, profile: Dict) -> str:
        """Apply complexity level"""
        
        complexity = profile.get("complexity_level", 0.5)
        
        if complexity < 0.3:
            # Simplify language
            complex_words = {
                "utilize": "use",
                "implement": "do",
                "demonstrate": "show",
                "facilitate": "help",
                "comprehensive": "complete"
            }
            
            for complex_word, simple in complex_words.items():
                content = content.replace(complex_word, simple)
        elif complexity > 0.7:
            # Add sophistication
            simple_words = {
                "use": "utilize",
                "do": "implement",
                "show": "demonstrate",
                "help": "facilitate"
            }
            
            for simple, complex_word in simple_words.items():
                content = content.replace(f" {simple} ", f" {complex_word} ")
        
        return content
    
    def _apply_formality(self, content: str, profile: Dict) -> str:
        """Apply formality level"""
        
        formality = profile.get("formality_level", 0.5)
        
        if formality < 0.3:
            # Casual tone
            content = content.replace("Therefore,", "So,")
            content = content.replace("Furthermore,", "Also,")
            content = content.replace("It is", "It's")
        elif formality > 0.7:
            # Formal tone
            content = content.replace("So,", "Therefore,")
            content = content.replace("Also,", "Furthermore,")
            content = content.replace("It's", "It is")
        
        return content
    
    def _get_default_profile(self) -> Dict[str, Any]:
        """Get default user profile"""
        return {
            "prefers_concise": False,
            "prefers_detailed": False,
            "complexity_level": 0.5,
            "formality_level": 0.5,
            "technical_level": 0.5
        }
    
    def _load_profiles(self):
        """Load user profiles from storage"""
        if self.profile_path.exists():
            try:
                with open(self.profile_path, 'r') as f:
                    self.user_profiles = json.load(f)
            except:
                self.user_profiles = {}
    
    def _save_profiles(self):
        """Save user profiles to storage"""
        try:
            self.profile_path.parent.mkdir(exist_ok=True)
            with open(self.profile_path, 'w') as f:
                json.dump(self.user_profiles, f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save profiles: {str(e)}")