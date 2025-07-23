"""
ConceptNet Common Sense Knowledge Module for QF Core Engine
Provides built-in common sense reasoning without external APIs
"""

import logging
from typing import Dict, Any, Optional, List

logger = logging.getLogger(__name__)

class ConceptNetUtils:
    """
    Provides common sense knowledge and reasoning capabilities
    using built-in knowledge base inspired by ConceptNet.
    """
    
    def __init__(self):
        logger.info("Initializing ConceptNet utilities...")
        
        # Built-in common sense knowledge base
        self.common_sense_facts = {
            "sky_blue": {
                "question_patterns": ["why sky blue", "why is the sky blue", "color of sky"],
                "response": "**Common Sense Answer:**\n\nThe sky appears blue because of **Rayleigh scattering**. When sunlight enters Earth's atmosphere, it collides with gas molecules. Blue light has a shorter wavelength and is scattered more than other colors, making the sky appear blue to our eyes.\n\n**Simple Explanation:** The air acts like a filter that spreads blue light everywhere, while letting other colors pass through more directly.",
                "confidence": 0.95
            },
            "ice_melts": {
                "question_patterns": ["what happens ice melt", "ice melting", "when ice melts"],
                "response": "**Common Sense Answer:**\n\nWhen ice melts, it turns into water. This happens when:\n- Temperature rises above 0°C (32°F)\n- Heat energy breaks the bonds holding water molecules in solid form\n- The rigid ice structure becomes liquid water\n\n**Result:** Ice → Water (phase change from solid to liquid)",
                "confidence": 0.95
            },
            "fish_breathe": {
                "question_patterns": ["can fish breathe", "fish underwater", "how fish breathe"],
                "response": "**Common Sense Answer:**\n\nYes, fish can breathe underwater! They use **gills** instead of lungs:\n- Gills extract dissolved oxygen from water\n- Water flows over the gills as fish swim or pump water\n- Oxygen passes into their bloodstream\n- Carbon dioxide is released back into the water\n\n**Note:** Fish cannot breathe air (most species) - they need water flowing over their gills.",
                "confidence": 0.9
            },
            "gravity": {
                "question_patterns": ["why things fall", "why drop", "gravity", "objects fall down"],
                "response": "**Common Sense Answer:**\n\nObjects fall because of **gravity** - Earth's gravitational force pulls everything toward its center.\n\n**Key Points:**\n- All objects with mass attract each other\n- Earth's large mass creates a strong gravitational field\n- Without support, objects accelerate downward at 9.8 m/s²\n- This is why things fall 'down' toward Earth's center",
                "confidence": 0.95
            },
            "cats_purr": {
                "question_patterns": ["normal cat purr", "why cats purr", "cat purring"],
                "response": "**Common Sense Answer:**\n\nYes, it's completely normal for cats to purr! Cats purr for several reasons:\n\n**Happy Purring:** When content, relaxed, or being petted\n**Communication:** Mother cats purr to bond with kittens\n**Self-Soothing:** Sometimes when stressed or in pain\n**Healing:** Purr vibrations (25-50 Hz) may promote bone density and healing\n\n**Fun Fact:** Domestic cats aren't the only ones - some big cats like cheetahs also purr!",
                "confidence": 0.9
            },
            "water_boils": {
                "question_patterns": ["water boils", "boiling point", "when water boil"],
                "response": "**Common Sense Answer:**\n\nWater boils at **100°C (212°F)** at sea level. When water boils:\n- Liquid water turns into steam (water vapor)\n- Bubbles form throughout the liquid\n- Temperature remains constant during boiling\n- Lower atmospheric pressure = lower boiling point (e.g., on mountains)",
                "confidence": 0.95
            },
            "plants_green": {
                "question_patterns": ["why plants green", "why leaves green", "green plants"],
                "response": "**Common Sense Answer:**\n\nPlants appear green because of **chlorophyll** - the pigment that captures light for photosynthesis.\n\n**Why Green?**\n- Chlorophyll absorbs red and blue light for energy\n- It reflects green light, which our eyes see\n- This is why most plants look green to us\n\n**Purpose:** Chlorophyll helps plants convert sunlight into food (glucose) through photosynthesis.",
                "confidence": 0.95
            }
        }
        
        # Basic definitions for common terms
        self.definitions = {
            "gravity": "The force that attracts objects with mass toward each other, especially the force that makes things fall toward Earth.",
            "photosynthesis": "The process by which plants use sunlight, water, and carbon dioxide to create oxygen and energy in the form of sugar.",
            "evaporation": "The process by which water changes from a liquid to a gas or vapor, typically due to heat.",
            "democracy": "A system of government where citizens vote to elect their leaders and have a say in how they are governed.",
            "algorithm": "A step-by-step procedure or formula for solving a problem or completing a task.",
            "ecosystem": "A community of living organisms interacting with each other and their physical environment.",
            "metabolism": "The chemical processes that occur within a living organism to maintain life.",
            "inflation": "The general increase in prices and fall in the purchasing value of money over time."
        }
        
        logger.info("ConceptNet utilities initialized with common sense knowledge base")
    
    def answer_common_sense(self, query: str) -> Optional[Dict[str, Any]]:
        """
        Answer common sense questions using built-in knowledge.
        
        Args:
            query: The user's question
            
        Returns:
            Dict with response and confidence, or None if not found
        """
        query_lower = query.lower()
        
        # Check each common sense fact
        for fact_key, fact_data in self.common_sense_facts.items():
            for pattern in fact_data["question_patterns"]:
                if pattern in query_lower:
                    return {
                        "response": fact_data["response"],
                        "confidence": fact_data["confidence"]
                    }
        
        # Check for general "what happens when" questions
        if "what happens when" in query_lower:
            return self._handle_what_happens(query)
        
        # Check for "why" questions
        if query_lower.startswith("why"):
            return self._handle_why_questions(query)
        
        return None
    
    def get_basic_definition(self, term: str) -> Optional[str]:
        """
        Get a basic definition for a term.
        
        Args:
            term: The term to define
            
        Returns:
            Definition string or None if not found
        """
        term_lower = term.lower().strip()
        
        # Check direct definitions
        if term_lower in self.definitions:
            return self.definitions[term_lower]
        
        # Check for variations
        for key, definition in self.definitions.items():
            if key in term_lower or term_lower in key:
                return definition
        
        # Common sense definitions
        if term_lower == "water":
            return "A transparent, tasteless, odorless liquid that is essential for life. Chemical formula: H2O."
        elif term_lower == "air":
            return "The invisible mixture of gases that surrounds Earth and that we breathe, consisting mainly of nitrogen (78%) and oxygen (21%)."
        elif term_lower == "fire":
            return "The rapid oxidation of a material releasing heat, light, and various reaction products. Requires fuel, oxygen, and heat to exist."
        elif term_lower == "earth":
            return "The third planet from the Sun and the only known planet to harbor life. Also refers to soil or the ground."
        
        return None
    
    def _handle_what_happens(self, query: str) -> Optional[Dict[str, Any]]:
        """Handle 'what happens when' questions"""
        query_lower = query.lower()
        
        if "water freezes" in query_lower:
            return {
                "response": "**Common Sense Answer:**\n\nWhen water freezes:\n- It turns from liquid to solid ice at 0°C (32°F)\n- Water molecules arrange into a crystalline structure\n- Volume expands by about 9% (why ice floats)\n- Movement of molecules slows dramatically\n\n**Interesting Fact:** This expansion is why water pipes can burst in winter!",
                "confidence": 0.95
            }
        
        if "mix oil and water" in query_lower:
            return {
                "response": "**Common Sense Answer:**\n\nOil and water don't mix because:\n- Water molecules are polar (have positive/negative ends)\n- Oil molecules are non-polar\n- 'Like dissolves like' - polar substances mix with polar, non-polar with non-polar\n- Oil floats on water because it's less dense\n\n**Result:** They form separate layers, with oil on top.",
                "confidence": 0.9
            }
        
        return None
    
    def _handle_why_questions(self, query: str) -> Optional[Dict[str, Any]]:
        """Handle 'why' questions with common sense answers"""
        query_lower = query.lower()
        
        if "rain" in query_lower:
            return {
                "response": "**Common Sense Answer:**\n\nRain happens through the water cycle:\n1. Water evaporates from oceans, lakes, and rivers\n2. Water vapor rises and cools in the atmosphere\n3. Cooling vapor condenses into tiny droplets forming clouds\n4. Droplets combine and grow until too heavy to float\n5. Gravity pulls them down as rain\n\n**Simple:** Water goes up as vapor, forms clouds, then falls back down!",
                "confidence": 0.9
            }
        
        if "seasons" in query_lower or "summer" in query_lower or "winter" in query_lower:
            return {
                "response": "**Common Sense Answer:**\n\nSeasons exist because:\n- Earth's axis is tilted 23.5 degrees\n- As Earth orbits the Sun, different parts receive more direct sunlight\n- Summer: Your hemisphere tilts toward the Sun (more direct light)\n- Winter: Your hemisphere tilts away from the Sun (less direct light)\n\n**Not because:** Earth is closer/farther from the Sun (common misconception)!",
                "confidence": 0.95
            }
        
        return None