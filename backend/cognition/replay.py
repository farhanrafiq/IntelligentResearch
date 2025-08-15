"""
Replay Module - Replayable reasoning timeline (sanitized)
"""

import logging
from typing import Dict, Any, List
from datetime import datetime

logger = logging.getLogger(__name__)

class ReplayRecorder:
    """Records sanitized reasoning timeline"""
    
    def __init__(self):
        self.timeline = []
        self.recording = False
    
    def start_recording(self):
        """Start recording timeline"""
        self.timeline = []
        self.recording = True
        self.record("start", "Processing started")
    
    def record(self, stage: str, note: str):
        """
        Record a sanitized stage in timeline
        
        Args:
            stage: Stage name (search, rank, compose, etc.)
            note: Brief description (no chain-of-thought)
        """
        if not self.recording:
            return
        
        # Sanitize note - remove any chain-of-thought patterns
        sanitized_note = self._sanitize_note(note)
        
        self.timeline.append({
            "stage": stage,
            "note": sanitized_note,
            "timestamp": datetime.now().isoformat()
        })
    
    def get_timeline(self) -> List[Dict[str, str]]:
        """Get sanitized timeline"""
        return self.timeline
    
    def _sanitize_note(self, note: str) -> str:
        """
        Sanitize note to remove chain-of-thought
        
        Args:
            note: Original note
            
        Returns:
            Sanitized note
        """
        # Remove thinking patterns
        thinking_patterns = [
            "I think",
            "Let me",
            "I should",
            "First,",
            "Next,",
            "Then,",
            "I need to",
            "I will"
        ]
        
        sanitized = note
        for pattern in thinking_patterns:
            sanitized = sanitized.replace(pattern, "")
        
        # Trim and capitalize
        sanitized = sanitized.strip()
        if sanitized and not sanitized[0].isupper():
            sanitized = sanitized[0].upper() + sanitized[1:]
        
        # Keep it brief
        if len(sanitized) > 100:
            sanitized = sanitized[:97] + "..."
        
        return sanitized